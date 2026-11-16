'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Activate Node 22 before installing these hooks.');
const gitDirectory = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: root, encoding: 'utf8' }).trim();
const policyDirectory = path.join(gitDirectory, 'murika-security');
const hooksDirectory = path.join(policyDirectory, 'hooks');
const previous = spawnSync('git', ['config', '--local', '--get', 'core.hooksPath'], { cwd: root, encoding: 'utf8' });
if (previous.status !== 0 && previous.status !== 1) throw new Error('Could not read Git hook configuration.');
const configured = previous.stdout.trim();
if (configured && configured !== '.githooks' && configured !== hooksDirectory) throw new Error(`Existing custom hook path ${configured}; integrate the security hooks there before replacing it.`);
fs.mkdirSync(hooksDirectory, { recursive: true, mode: 0o700 });
for (const name of ['check-source-integrity.cjs', 'check-git-integrity.cjs']) fs.copyFileSync(path.join(__dirname, name), path.join(policyDirectory, name));
for (const name of ['pre-commit', 'pre-push']) {
  const destination = path.join(hooksDirectory, name);
  fs.copyFileSync(path.join(root, '.githooks', name), destination);
  fs.chmodSync(destination, 0o755);
}
execFileSync('git', ['config', '--local', 'core.hooksPath', hooksDirectory], { cwd: root });
execFileSync('git', ['config', '--local', 'murika.securityNode', process.execPath], { cwd: root });
console.log('Trusted security pre-commit and pre-push hooks installed in private Git metadata for this checkout.');
