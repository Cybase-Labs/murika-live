'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync, spawnSync } = require('node:child_process');
const { inspectGit, inspectRange, inspectPush } = require('./check-git-integrity.cjs');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'murika-git-guard-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q', '--initial-branch=main'); git('config', 'user.name', 'Security Test'); git('config', 'user.email', 'test@example.invalid');
  const write = (name, text) => { const p = path.join(root, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  const commit = message => { git('add', '-A'); git('commit', '-qm', message); return git('rev-parse', 'HEAD'); };
  write('.gitignore', '.env\n.env.*\n!.env.example\n'); write('package.json', '{"scripts":{"build":"next build"}}');
  const base = commit('safe baseline'); git('update-ref', 'refs/remotes/origin/main', base); git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  return { root, git, write, commit, base };
}
test('scans staged package scripts even if the working file is cleaned afterward', t => {
  const f = fixture(t); f.write('package.json', '{"scripts":{"build":"node init && next build"}}'); f.git('add', 'package.json');
  f.write('package.json', '{"scripts":{"build":"next build"}}');
  assert.match(inspectGit(f.root).join('\n'), /blocked command/);
});
test('detects staged payloads deleted from disk before committing', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); f.git('add', 'init'); fs.unlinkSync(path.join(f.root, 'init'));
  assert.match(inspectGit(f.root).join('\n'), /known loader path/);
});
test('checks snapshot build configuration and disguised font content', t => {
  const f = fixture(t); f.write('postcss.config.mjs', 'export default {}; function splitLane() {}'); f.write('public/fonts/icon.woff2', 'inert JavaScript fixture');
  f.git('add', '-A'); const output = inspectGit(f.root).join('\n');
  assert.match(output, /obfuscated build configuration/); assert.match(output, /binary signature/);
});
test('catches a payload added then deleted inside an incoming commit range', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); const bad = f.commit('introduce fixture');
  fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('remove fixture');
  assert.deepEqual(inspectGit(f.root, head), []);
  assert.match(inspectRange(f.root, f.base, head).join('\n'), new RegExp(bad.slice(0, 12) + ':init'));
});
test('permits cleanup when compromised history is already in the base', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); const bad = f.commit('historical fixture');
  fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('cleanup'); assert.deepEqual(inspectRange(f.root, bad, head), []);
});
test('ignores payload commits already published on the default branch', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); const bad = f.commit('introduce fixture');
  f.git('update-ref', 'refs/remotes/origin/main', bad);
  fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('cleanup');
  assert.deepEqual(inspectPush(f.root, `refs/heads/dev ${head} refs/heads/dev ${f.base}\n`), []);
});
test('still flags new payloads not yet on the default branch', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); f.commit('introduce fixture');
  fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('cleanup');
  assert.match(inspectPush(f.root, `refs/heads/dev ${head} refs/heads/dev ${f.base}\n`).join('\n'), /known loader path/);
});
test('new-branch pushes inspect all commits since the fetched default branch', t => {
  const f = fixture(t); f.write('init', 'inert fixture'); f.commit('introduce fixture'); fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('hide fixture');
  assert.match(inspectPush(f.root, `refs/heads/feature ${head} refs/heads/feature ${'0'.repeat(40)}\n`).join('\n'), /known loader path/);
});
test('allows clean staged changes and clean pushes; deletions do not publish code', t => {
  const f = fixture(t); f.write('README.md', 'safe documentation'); const head = f.commit('safe change');
  assert.deepEqual(inspectGit(f.root), []); assert.deepEqual(inspectPush(f.root, `refs/heads/main ${head} refs/heads/main ${f.base}\n`), []);
  assert.deepEqual(inspectPush(f.root, `(delete) ${'0'.repeat(40)} refs/heads/feature ${head}\n`), []);
});

function hookFixture(t) {
  const f = fixture(t);
  for (const name of ['check-source-integrity.cjs', 'check-git-integrity.cjs']) {
    f.write('scripts/security/' + name, fs.readFileSync(path.join(__dirname, name)));
    f.write('.git/murika-security/' + name, fs.readFileSync(path.join(__dirname, name)));
  }
  for (const name of ['pre-commit', 'pre-push']) f.write('.git/murika-security/hooks/' + name, fs.readFileSync(path.resolve(__dirname, '../../.githooks', name)));
  const hooks = path.join(f.root, '.git/murika-security/hooks');
  for (const name of ['pre-commit', 'pre-push']) fs.chmodSync(path.join(hooks, name), 0o755);
  f.git('config', 'murika.securityNode', process.execPath);
  return { ...f, hooks };
}
test('the real pre-commit hook prevents committing a staged loader', t => {
  const f = hookFixture(t); f.write('init', 'inert fixture'); f.git('add', 'init'); fs.unlinkSync(path.join(f.root, 'init'));
  const result = spawnSync('git', ['-C', f.root, '-c', 'core.hooksPath=' + f.hooks, 'commit', '-m', 'must be rejected'], { encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /known loader path/); assert.equal(f.git('rev-parse', 'HEAD'), f.base);
});
test('the real pre-push hook rejects a deleted-at-tip payload before network publication', t => {
  const f = hookFixture(t); f.write('init', 'inert fixture'); f.commit('introduce fixture'); fs.unlinkSync(path.join(f.root, 'init')); const head = f.commit('hide fixture');
  const result = spawnSync('/bin/sh', [path.join(f.hooks, 'pre-push')], { cwd: f.root, input: `refs/heads/feature ${head} refs/heads/feature ${'0'.repeat(40)}\n`, encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /known loader path/);
});

test('working-tree edits cannot replace an already installed trusted guard', t => {
  const f = hookFixture(t); f.write('init', 'inert fixture'); f.git('add', 'init');
  f.write('scripts/security/check-git-integrity.cjs', 'process.exit(0);');
  f.write('.githooks/pre-commit', '#!/bin/sh\nexit 0\n');
  const result = spawnSync('git', ['-C', f.root, '-c', 'core.hooksPath=' + f.hooks, 'commit', '-m', 'must be rejected'], { encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /known loader path/); assert.equal(f.git('rev-parse', 'HEAD'), f.base);
});

test('rejects clean branch rewinds and divergent history replacements', t => {
  const f = fixture(t); f.write('README.md', 'published change'); const remote = f.commit('published change');
  const tree = f.git('rev-parse', f.base + '^{tree}'); const replacement = f.git('commit-tree', tree, '-p', f.base, '-m', 'alternative clean history');
  for (const local of [f.base, replacement]) {
    assert.match(inspectPush(f.root, `refs/heads/main ${local} refs/heads/main ${remote}\n`).join('\n'), /non-fast-forward update blocked/);
  }
  assert.deepEqual(inspectPush(f.root, `refs/heads/main ${remote} refs/heads/main ${f.base}\n`), []);
});

test('the installed pre-push hook blocks a history rewrite before publication', t => {
  const f = hookFixture(t); f.write('README.md', 'published change'); const remote = f.commit('published change');
  const result = spawnSync('/bin/sh', [path.join(f.hooks, 'pre-push')], { cwd: f.root, input: `refs/heads/main ${f.base} refs/heads/main ${remote}\n`, encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /non-fast-forward update blocked/);
});

test('CI rejects a forced branch update before deployment', t => {
  const f = fixture(t); f.write('README.md', 'published change'); const remote = f.commit('published change');
  const result = spawnSync(process.execPath, [path.join(__dirname, 'check-git-integrity.cjs'), '--ci'], { cwd: f.root, encoding: 'utf8', env: { ...process.env, GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/main', BASE_SHA: remote, HEAD_SHA: f.base } });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /non-fast-forward update blocked/);
});

test('PR checks allow a clean feature branch that diverged from its base', t => {
  const f = fixture(t); f.write('README.md', 'base branch change'); const base = f.commit('base advances');
  const feature = f.git('commit-tree', f.git('rev-parse', f.base + '^{tree}'), '-p', f.base, '-m', 'feature');
  const result = spawnSync(process.execPath, [path.join(__dirname, 'check-git-integrity.cjs'), '--ci'], { cwd: f.root, encoding: 'utf8', env: { ...process.env, GITHUB_EVENT_NAME: 'pull_request', GITHUB_REF: 'refs/pull/1/merge', BASE_SHA: base, HEAD_SHA: feature } });
  assert.equal(result.status, 0, result.stderr);
});
