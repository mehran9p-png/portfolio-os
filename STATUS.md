# Portfolio OS 3.3.0 verification

Local release checks use synthetic profiles, local fixtures and mocked service responses. The packaged public JSON is separately checked for schema compliance. Reproduction commands and environment variables are in DEVELOPMENT.md.

| Check | Scope |
| --- | --- |
| Node | Ledger and analytics, date handling, custody, backup validation, encryption, mocked network readers, RPC locking and the examples in tests/core/maintenance.test.js |
| Pytest, Ruff, pipeline.validate | Public feeds, failure and timestamp handling, outlier rejection, schema validation, file allowlist, workflow pins and the configuration inventory |
| tests/ui/browser.cjs | Chromium on loopback, 19 routes in two themes at widths 340, 390, 768 and 1366, profile actions and offline reload |
| tests/ui/maintenance.cjs | Two tabs sharing IndexedDB, stale form rejection, history, raw recovery, reset, encrypted interchange with the supplied previous source tree, stale balances, goals and service worker update |

See the numbered Persian changelog and the accompanying test log for results. The tests use generated records. They do not establish support for every historical or malformed backup. Additional fields, invalid cash transfer prices and credential-bearing RPC addresses fail validation. An older backup can be decrypted with its original password. Creating a new encrypted file requires a strong password.

No live wallet or provider calls, hosted workflows, GitHub Pages deployment or actual notifications were tested for this release. Browser coverage is limited to local Chromium. Private storage remains dependent on browser retention and free space. Wallet coverage depends on provider history and reviewed activities. No signing or order submission is implemented.
