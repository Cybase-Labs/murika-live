'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { inspect } = require('./check-source-integrity.cjs');
const hex = /^[0-9a-f]{40}$/i;
const zero = /^0{40}$/;
const git = (root, args, options = {}) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024, ...options });
const contentNeeded = name => /\.(?:[cm]?[jt]s|tsx|jsx|json|ya?ml|sh|woff2?|ttf|otf)$/.test(name.toLowerCase()) || ['Dockerfile', '.gitignore'].includes(name.split('/').at(-1));

function inspectGit(root, revision) {
  if (revision !== undefined && !hex.test(revision)) throw new Error('Expected a full commit SHA.');
  const rows = git(root, revision ? ['ls-tree', '-rz', revision] : ['ls-files', '--stage', '-z']).toString().split('\0').filter(Boolean);
  const entries = rows.map(row => {
    const tab = row.indexOf('\t'); const name = row.slice(tab + 1); const fields = row.slice(0, tab).split(' ');
    if (!revision && fields[2] !== '0') throw new Error('Resolve index conflicts before committing.');
    return { name, mode: fields[0], sha: revision ? fields[2] : fields[1] };
  });
  const ids = [...new Set(entries.filter(e => ['100644', '100755'].includes(e.mode) && contentNeeded(e.name)).map(e => e.sha))];
  const buffer = ids.length ? git(root, ['cat-file', '--batch'], { input: ids.join('\n') + '\n' }) : Buffer.alloc(0);
  const blobs = new Map(); let offset = 0;
  for (const id of ids) {
    const end = buffer.indexOf(10, offset); const [sha, type, length] = buffer.subarray(offset, end).toString().split(' '); const size = Number(length);
    if (sha !== id || type !== 'blob' || !Number.isSafeInteger(size)) throw new Error('Invalid Git object response.');
    offset = end + 1; blobs.set(id, buffer.subarray(offset, offset + size)); offset += size + 1;
  }
  const byName = new Map(entries.map(e => [e.name, e]));
  return inspect(root, { files: entries.map(e => e.name), modes: Object.fromEntries(entries.map(e => [e.name, e.mode])), read: name => {
    const value = blobs.get(byName.get(name)?.sha); if (!value) throw new Error(`Missing snapshot content: ${name}`); return value;
  } });
}

function inspectRange(root, base, head, exclude) {
  if (!hex.test(head) || (base && !hex.test(base)) || (exclude && !hex.test(exclude))) throw new Error('Expected full commit SHAs.');
  const skipPublished = exclude && exclude !== head ? ['--not', exclude] : [];
  const revisions = base && base !== head ? git(root, ['rev-list', '--reverse', `${base}..${head}`, ...skipPublished]).toString().trim().split('\n').filter(Boolean) : [];
  if (!revisions.includes(head)) revisions.push(head);
  return revisions.flatMap(sha => inspectGit(root, sha).map(f => `${sha.slice(0, 12)}:${f}`));
}

function publishedTip(root) {
  try { return baseline(root); } catch { return null; }
}

function baseline(root) {
  for (const ref of ['refs/remotes/origin/HEAD', 'refs/remotes/origin/main', 'refs/remotes/origin/master']) {
    try { const sha = git(root, ['rev-parse', '--verify', ref], { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim(); if (hex.test(sha)) return sha; } catch {}
  }
  throw new Error('Fetch the default branch before publishing a new branch.');
}

function inspectBranchUpdate(root, remoteRef, remote, local) {
  if (!hex.test(remote) || !hex.test(local)) throw new Error('Expected full commit SHAs.');
  try { git(root, ['merge-base', '--is-ancestor', remote, local]); }
  catch (error) {
    if (error.status === 1) return [`${remoteRef}: non-fast-forward update blocked; force-pushing branch history is forbidden`];
    throw new Error('Cannot verify remote branch history. Fetch the remote and retry.');
  }
  return [];
}

function inspectPush(root, input) {
  const published = publishedTip(root);
  return input.trim().split('\n').filter(Boolean).flatMap(line => {
    const [, local, remoteRef, remote] = line.trim().split(/\s+/);
    if (!hex.test(local || '') || !hex.test(remote || '')) throw new Error('Invalid pre-push input.');
    if (zero.test(local)) return [];
    if (!zero.test(remote) && remoteRef.startsWith('refs/heads/')) {
      const findings = inspectBranchUpdate(root, remoteRef, remote, local);
      if (findings.length) return findings;
    }
    return inspectRange(root, zero.test(remote) ? baseline(root) : remote, local, published);
  });
}

if (require.main === module) {
  try {
    const root = git(process.cwd(), ['rev-parse', '--show-toplevel']).toString().trim(); let findings;
    if (process.argv[2] === '--staged') findings = inspectGit(root);
    else if (process.argv[2] === '--pre-push') findings = inspectPush(root, fs.readFileSync(0, 'utf8'));
    else if (process.argv[2] === '--ci') {
      const head = process.env.HEAD_SHA || git(root, ['rev-parse', 'HEAD']).toString().trim();
      const base = process.env.BASE_SHA;
      const ref = process.env.GITHUB_REF || '';
      findings = process.env.GITHUB_EVENT_NAME === 'push' && ref.startsWith('refs/heads/') && base && !zero.test(base) ? inspectBranchUpdate(root, ref, base, head) : [];
      if (!findings.length) findings = inspectRange(root, base && !zero.test(base) ? base : baseline(root), head, publishedTip(root));
    } else throw new Error('Use --staged, --pre-push, or --ci.');
    if (findings.length) { console.error(findings.join('\n')); process.exitCode = 1; }
    else console.log('Git snapshot integrity checks passed.');
  } catch (error) { console.error(`Security check could not complete: ${error.message}`); process.exitCode = 1; }
}
module.exports = { inspectGit, inspectRange, inspectPush };
