# Source integrity

Run `node scripts/security/check-source-integrity.cjs` and `node --test scripts/security/check-source-integrity.test.cjs`. These checks use only Node built-ins and run before Docker dependency installation, before npm development/build commands, and in CI on every branch.

The November 2026 cleanup removes the root init download-and-execute loader, package script invocations, and appended PostCSS/Webpack payloads. The checks reject these entry points, disguised font executables, automatic editor tasks, and tracked environment/key files. They are a regression guard, not a general antivirus product.

Application source and branch-specific deployment configuration are preserved. Dependencies are locked; frontend logging patches target the patched Next.js version, and Excel exports use the official vendored SheetJS release. Legitimate referenced frontend fonts are restored from the sibling repository.

Historical infected commits remain in Git. The repository cleanup does not establish that a previously affected host is clean; investigate prior execution and rotate any exposed credentials from a trusted environment.
