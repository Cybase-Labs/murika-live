# Malware prevention safeguards

Each developer must run `npm run security:install-hooks` once per clone with Node 22 installed. The local pre-commit hook inspects the actual Git index, not the working files. The pre-push hook checks incoming commits, including a payload introduced and deleted before the tip. New branches are compared to the fetched origin default branch. Fetch before pushing if the remote baseline is unavailable.

Run `npm run security:test`, `npm run security:staged`, and `npm run security:source` manually. Git snapshots are read as data with Git plumbing and Node built-ins; the scan does not install dependencies or execute candidate app/config files. Known loaders, suspicious obfuscation, disguised fonts, tracked secrets, automatic editor tasks, symlinks/submodules, and generated dependency trees are rejected.

GitHub Source integrity and Dependency audit jobs run on pushes and pull requests. Deployment workflows have an explicit security prerequisite before image builds or server commands, in addition to the Docker source gate. High/critical npm advisories fail the audit. Audits do not prove packages are malware-free; review dependency/lockfile changes and keep credentials out of source.

## GitHub enforcement

Protect main/master with required pull requests, at least one independent approval, stale-review dismissal, required up-to-date Source integrity and Dependency audit checks, administrator enforcement, and no force pushes/deletions. Without server-side branch rules, a local hook can be bypassed with --no-verify and an attacker can change in-repository checks. Review workflow, hook, security-tooling, package/lockfile and build-config changes especially carefully; assign trusted CODEOWNERS when the maintainers are selected. Revoke compromised repository credentials and use 2FA.

Local hook installation does not transfer through Git; each clone must install them. No scanner guarantees detection of every new or obfuscated payload, compromised dependency, or stolen-account action. Historical infected commits remain in this repository; do not execute them. Repository cleanup does not certify previously affected hosts.

Start new feature work from the cleaned default branch. Do not merge old infected branch history into it; migrate needed changes through a reviewed clean patch instead. Hooks remember the Node executable for GUI Git clients; rerun installation after changing Node versions.

The installer copies reviewed hook/guard code into private Git metadata and activates that trusted copy. Branch changes cannot replace it automatically. Only install or refresh hooks from a reviewed clean default branch; rerun installation after reviewing security tooling updates.

The pre-push guard rejects non-fast-forward updates to existing branches, including rewinds and divergent replacements requested with --force or --force-with-lease. Normal fast-forward updates and new branches remain allowed. This is local enforcement; GitHub-side enforcement requires supported branch protection/rulesets. Branch deletion and tag changes are separate policies.

The same ancestry check runs for branch-push CI events, stopping deployment after a history rewrite if the security workflow is intact. It does not apply the push-ancestry rule to pull requests, where divergence from the target is normal. This CI gate cannot undo or prevent the GitHub ref update itself.
