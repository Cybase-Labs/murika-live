import { execFileSync } from "node:child_process";

const runGit = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const trackedFiles = runGit("ls-files").split("\n").filter(Boolean);
const allowedEnvironmentFiles = /(^|\/)\.env(?:\.[^/]+)?\.example$/;
const forbiddenEnvironmentFiles = trackedFiles.filter(
  (file) => /(^|\/)\.env(?:\.|$)/.test(file) && !allowedEnvironmentFiles.test(file),
);
const forbiddenKeyFiles = trackedFiles.filter((file) =>
  /(^|\/)(?:id_(?:rsa|dsa|ecdsa|ed25519)|[^/]+\.(?:pem|key|p12|pfx|jks|keystore))$/i.test(file),
);

const failures = [];
if (forbiddenEnvironmentFiles.length) {
  failures.push(`Tracked environment files are forbidden:\n${forbiddenEnvironmentFiles.join("\n")}`);
}
if (forbiddenKeyFiles.length) {
  failures.push(`Tracked private-key or credential files are forbidden:\n${forbiddenKeyFiles.join("\n")}`);
}

const sensitiveScripts = new Set([
  "preinstall", "install", "postinstall", "prepare",
  "prestart", "start", "poststart", "dev", "build",
]);
const suspiciousCommand =
  /(?:\bcurl\b|\bwget\b|powershell|pwsh|\beval\b|child_process|(?:^|\s)(?:sh|bash|zsh|cmd)(?:\s|$)|(?:\/tmp|%TEMP%|\\Temp\\)|base64|node\s+(?:api\.js|init)(?:\s|$))/i;

const readPackage = (revision) => {
  try {
    return JSON.parse(runGit("show", `${revision}:package.json`));
  } catch {
    return null;
  }
};

const head = process.env.HEAD_SHA || "HEAD";
const baseCandidate = process.env.BASE_SHA;
const base = baseCandidate && !/^0+$/.test(baseCandidate) ? baseCandidate : `${head}^`;
const beforePackage = readPackage(base);
const before = beforePackage?.scripts || {};
const after = readPackage(head)?.scripts || {};

for (const name of sensitiveScripts) {
  if (before[name] === after[name]) continue;
  const command = after[name] || "";
  // A force-push can make github.event.before unreachable. In that case, still
  // inspect every current command for dangerous behavior, but do not classify
  // ordinary existing lifecycle scripts as newly added.
  const newlyAddedLifecycle =
    beforePackage && /^(?:pre|post)?(?:install|start)$|^prepare$/.test(name) && !before[name];
  if (newlyAddedLifecycle || suspiciousCommand.test(command)) {
    failures.push(`Suspicious package.json script change: ${name}`);
  }
}

if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exit(1);
}

console.log("Repository policy checks passed.");
