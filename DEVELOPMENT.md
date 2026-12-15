# Portfolio OS 3.1

A Persian, right-to-left personal finance PWA with no client dependencies. The repository root is directly servable. No package install, transpilation or build is required to use the site. Version 3 has its own IndexedDB database. The previous application and its data remain separate.

## Open or publish

On Windows extract the archive and run Start.cmd with Python 3 installed. The launcher can also use the existing Codex Python runtime on this computer. Open http://127.0.0.1:8083/ and keep the server running. Alternatively run python -m http.server 8083 --bind 127.0.0.1 from the extracted root. Opening HTML directly with file URLs cannot run module imports or the service worker.

For GitHub Pages push the contents of the source directory to main, including .github and .nojekyll. Select Settings → Pages → GitHub Actions. Run CI, then Pages. The workflow copies static files without compiling code. Enable Actions write access to the public data jobs if allowed by your branch rules. The site-only archive can also be hosted directly as static files. It contains no scheduler. The packaged quotes reflect the time of collection. No GitHub publication, private account connection or live financial transaction is performed by setup.

## First use

1. The first screen is an isolated synthetic example. Choose the top start-personal button to leave it. Reopening demo never clears the personal account.
2. Open Settings from the top bar. Open the public price panel to inspect the last successful fetch and enter missing quotes. The fx and usdtIrt rates are toman per dollar and per tether. GOLD18 is toman per gram. EMAMI is toman per coin. TEDPIX is the index level. Public crypto quotes are in USD.
3. Create cash, bank and brokerage accounts. Supply a starting date and cash balance. Add manual positions with symbol, quantity, average cost and quote currency. Enter only positions outside monitored wallets. Use separate identifiers for unrelated symbols. For Tehran stocks use toman prices, sector, yesterday's quote, estimated exit fee and expected dividend per share.
4. Add public wallets with the correct network and role. Watched wallets stay outside totals. Sync is manual. Never enter private keys or seed phrases. Providers see the IP and address. Optional custom RPC URLs must be HTTPS. Never embed credentials in URLs. A compatible endpoint can use an optional encrypted X-API-Key from Settings.
5. Enter same-currency events against accounts. A transfer requires different accounts in the same currency. For cash-only movements use unit price one. Record a loan liability and separately record the associated disbursement if it is not included in the opening account balance. Use the installment button for exact scheduled amounts.
6. Use the dashboard and reports after recording prices and flows. Reports print from the browser. Edit scenario assumptions in the treasury, goals, risk and opportunity sections. Results are hypothetical estimates. No orders are transmitted.

## Backup

Use Settings to export JSON. A nonempty password enables PBKDF2-SHA256 with 600,000 iterations and AES-256-GCM. Blank passwords produce readable JSON. Imports replace the current v3 account after validation and retain up to eight local restore points. The demo has no access to personal restore actions. CSV is a ledger interchange format with stable IDs, Gregorian ISO dates and decimal strings. Import into the same account and asset structure. Repeated event IDs are skipped. Do not edit identifiers in spreadsheets. Clearing browser data or changing the origin can make local records unavailable. Keep encrypted copies separately.

## Maintenance

The snapshot workflow runs every six hours. pipeline.public retrieves public quotes, maintains data/market.json and merges up to 400 source observations on initial backfill. The older public snapshot job supplies signal files. The news workflow runs every three hours. Each refresh triggers Pages publication. Missing quotes retain their old time or stay unpriced. Inspect the sources panel and Actions results before relying on any value.

Run python -m pip install -r requirements.txt once for Python 3.12 development. Run python -m pytest -q, python -m ruff check -q, python -m pipeline.validate and node --test --test-reporter=dot with Node 22+. These checks use synthetic data and mocked providers. After editing static modules update the cache version and precache list in sw.js. Public JSON refreshes independently.

See [STATUS.md](STATUS.md), [implementation decisions](docs/DECISIONS.md) and [verification limits](docs/OPEN_ITEMS.md). Local Vazirmatn is distributed with [its OFL license](assets/fonts/OFL.txt). Iranian rates and daily history include data from [NerkhAra](https://nerkhara.com/en/api/).

## Updated market and wallet features

From the Tehran stock page choose Add symbol, select an available symbol, enter your own quantity and cost basis, then save. Prices are fetched with python -m pipeline.tehran after the public quote job. The feed includes the last transaction and yesterday's close. Retrieval time is shown when the exchange does not report a valid event date. TEDPIX is an index, not a balance. Use manual quotes for unsupported instruments.

Open wallet activity to review transfers before using performance metrics. Additional Solana details can be retrieved on demand. The ERC-4626 check only calls read methods for an eligible receipt token. Check its underlying address before entering a price. The receipt is revalued in place. EVM NFT collection floor estimates use public collection addresses, never wallet credentials.

This version keeps the v3 IndexedDB database when served from the same origin and path. Keep a separate encrypted backup before changing hosts. See STATUS.md for observed results and scope.

## Release 3.2 UI checks

With Node 22+, Playwright available as test tooling and Edge installed, run node tests/ui/browser.cjs . ui-shots. The first argument can instead point to the extracted Pages package. TEST_CHANNEL selects an installed Chromium channel. This is a development check only. No runtime library is loaded by the UI. See README.md for Persian installation steps.
