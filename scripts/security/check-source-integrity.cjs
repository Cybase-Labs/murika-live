'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ignored = new Set(['.git', 'node_modules', '.next', '.nx', 'dist', 'out', 'coverage', '.cache']);
function walk(root, prefix = '') {
  return fs.readdirSync(path.join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name)) return [];
    const name = path.posix.join(prefix, entry.name);
    return entry.isDirectory() ? walk(root, name) : [name];
  });
}

function inspect(root, snapshot) {
  let files = snapshot?.files;
  const read = snapshot?.read || ((name) => fs.readFileSync(path.join(root, name)));
  // Git checks tracked files; Docker source contexts have no Git metadata.
  if (!files && fs.existsSync(path.join(root, '.git'))) {
    files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  } else if (!files) files = walk(root);
  const failures = [];
  const reject = (name, reason) => failures.push(`${name}: ${reason}`);
  for (const name of files) {
    const lower = name.toLowerCase();
    const basename = path.posix.basename(lower);
    if (/(?:^|\/)(?:node_modules|\.next)\//.test(lower)) reject(name, 'generated dependency/build files must not be tracked');
    if (lower === 'init' || lower === 'api.js' || /\.(?:orc|lkf|lfk)$/.test(lower)) reject(name, 'known loader path');
    if ((basename === '.env' || basename.startsWith('.env.')) && !/^\.env(?:\..+)?\.example$/.test(basename)) reject(name, 'tracked environment file');
    if (/(?:^|\/)(?:id_(?:rsa|ed25519|ecdsa|dsa)|[^/]+\.(?:pem|key|p12|pfx|jks|keystore))$/i.test(name)) reject(name, 'private key or credential container');
    if (/\/fonts\//.test('/' + lower) && !/\.(?:eot|ttf|otf|woff2?|svg|css|scss|map|md|json|txt)$/.test(lower)) reject(name, 'executable or unknown file in fonts');
    const full = path.join(root, name);
    if (!snapshot && !fs.existsSync(full)) continue;
    if (snapshot ? !['100644', '100755'].includes(snapshot.modes[name]) : fs.lstatSync(full).isSymbolicLink()) { reject(name, 'symlink or submodule requires review'); continue; }
    if (/\/fonts\//.test('/' + lower) && /\.(?:woff2?|ttf|otf)$/.test(lower)) {
      const signature = read(name).subarray(0, 4).toString('hex');
      const allowed = lower.endsWith('.woff2') ? ['774f4632'] : lower.endsWith('.woff') ? ['774f4646'] : ['00010000', '4f54544f', '74727565'];
      if (!allowed.includes(signature)) reject(name, 'font extension does not match binary signature');
    }
    if (!/\.(?:[cm]?js|[cm]?ts|tsx|jsx|json|ya?ml|sh|mjs|cjs)$/.test(lower) && !['dockerfile', '.gitignore'].includes(basename)) continue;
    const text = read(name).toString('utf8');
    if (/\b_0x[\da-f]{4,}\b/i.test(text)) reject(name, 'obfuscated JavaScript identifier requires review');
    if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(text)) reject(name, 'dynamic code execution requires review');
    if (/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/.test(text)) reject(name, 'private key material');
    if (basename === 'package.json') {
      let pkg;
      try { pkg = JSON.parse(text); } catch { reject(name, 'invalid JSON'); continue; }
      for (const [key, command] of Object.entries(pkg.scripts || {})) {
        if (/\bnode\s+(?:--[\w-]+(?:=\S+)?\s+)*(?:-e|--eval|-p|--print)(?:\s|=)/.test(command)) reject(name, `inline Node code in script ${key} requires review`);
        if (/\bnode\s+(?:\.\/)?init\b|\bnode\s+[^\r\n]*fonts\/|\b(?:curl|wget)\b[^\r\n]*\|\s*(?:sh|bash|node)|\b(?:powershell|pwsh)\b|\beval\s*\(|\bbase64\s+(?:-d|--decode)/i.test(command)) reject(name, `blocked command in script ${key}`);
      }
    }
    if (/(?:^|\/)(?:postcss|webpack|next|tailwind|jest|eslint)\.config\.[cm]?[jt]s$/.test(lower) || /webpack\.config\.[cm]?js$/.test(lower)) {
      if (/_0x[\da-f]{4,}|\bsplitLane\s*\(|\bpeel\s*\(|\beval\s*\(|\bnew\s+Function\b|\[\s*['"]constructor['"]\s*\]|child_process|\b(?:execSync|spawnSync|spawn|exec)\s*\(|TextDecoder|Uint8Array|X-Payload-B64|\/0x\/(?:cls|ls)|\(\s*global\s*,\s*require\s*\)/i.test(text)) reject(name, 'executable or obfuscated build configuration');
    }
    if (lower === '.vscode/tasks.json' && /['"]runOn['"]\s*:\s*['"]folderOpen['"]/.test(text)) reject(name, 'automatic folder-open task');
    if (lower === '.vscode/settings.json' && /['"]task\.allowAutomaticTasks['"]\s*:\s*true/.test(text)) reject(name, 'automatic editor tasks enabled');
  }
  const text = files.includes('.gitignore') ? read('.gitignore').toString('utf8') : '';
  for (const rule of [/^\.env\s*$/m, /^\.env\.\*\s*$/m, /^!\.env\.example\s*$/m]) if (!rule.test(text)) reject('.gitignore', 'missing environment-file protection');
  return [...new Set(failures)];
}

if (require.main === module) {
  const failures = inspect(process.cwd());
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
  else console.log('Source integrity checks passed.');
}
module.exports = { inspect };
