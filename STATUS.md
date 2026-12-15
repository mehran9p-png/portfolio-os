# Portfolio OS 3.2 verification

Local release on 2026-12-15. The v2 checkout was left intact. Status describes demonstrated scope, not future provider guarantees. Partial items have working fallbacks. See docs/OPEN_ITEMS.md for integration boundaries.

## Local checks

- [PASS] Node unit tests covering fixed-scale math, ledger, goals, TWR, XIRR, risk, installments, cash flows, allocation, wallet adapters, encryption and CSV.
- [PASS] Pytest public pipeline fixtures, schema and privacy audit, source failures and fallback behavior. Ruff passed.
- [PASS] Served the static root under /app/ in a clean Edge profile. All 19 routes opened at 1366, 768, 390 and 340 CSS pixels in light and dark themes, with no external requests during demo or uncaught page errors.
- [PASS] Created an account, asset, loan and ledger event, exported and restored JSON, reloaded offline and invoked undo. Browser checks used only synthetic records.
- [UNVERIFIED] Real production Pages and scheduled Actions. The static root works without a build tool.

## Feature inventory

| Area | State | Tested scope and limitations |
| --- | --- | --- |
| Persian RTL, local font, digit preferences, Jalali dates | PASS | Local Vazirmatn, calendar selectors and conversion including month ends. Some machine-readable fields retain ISO or Latin digits. |
| Static PWA | PASS | Relative paths, service worker, offline profile reload and web manifest. |
| Demo and Settings | PASS | Isolated sample and personal profile. Settings links to owner records, rates, units, credentials and recovery. |
| Storage and data transfer | PASS | IndexedDB, eight restore points, JSON, encrypted backup, CSV ledger and report export. |
| Wallet networks | PASS / PARTIAL | All 11 native balance endpoints returned data for public test addresses. Browser CORS, provider uptime and arbitrary custom chains are not guaranteed. |
| Token inventory and quarantine | PARTIAL | Blockscout, Routescan fallback on Ethereum and Avalanche, SPL, TRC20 and TON metadata when present. Unknown raw amounts are marked. |
| NFTs and DeFi | PARTIAL | EVM collection floor lookups, TON NFTs, ERC-4626 conversion on demand, manual fallback. Not all protocols or collections are covered. |
| Activity and changes | PARTIAL | Transaction feed, pagination, review, incoming and outgoing TON messages, jettons, recent and on-demand Solana transaction detail. Missing legs and unreviewed changes are possible. |
| Stock desk | PASS / PARTIAL | TSETMC returned 406 equity records and TEDPIX. The stock picker was exercised with a real public quote and synthetic ownership. Daily observations start at retrieval. Older data and unsupported funds require manual entry. |
| Cash and valuables | PASS | Toman, USD and USDT, bank and brokerage, physical gold, melted gold, coins, gold funds and generic holdings. Some instruments require manual rates. |
| Loans | PASS | Amortization, due calendar, paid and remaining, financed purchase value, nominal payoff and cash runway. |
| Budget and forecast | PASS | Monthly category caps, recurring plan, upcoming dues and 12 Jalali months. Recurrence forecasts do not auto-post ledger entries. |
| Public quotes and freshness | PARTIAL | Public and manual quotes, market history and freshness by source. Provider retrieval time is not a guaranteed trade time. |
| Dashboard | PASS | Gross and net, dual indexed IRT and USD wealth, allocation groups, target gaps, action prompts and returns. |
| Performance | PARTIAL | Wallet flow recognition uses reviewed activity and matching quantity changes. Unresolved movements interrupt return reporting. No assumption of complete historical wallet data. |
| Rebalance | PASS | Editable targets, tolerance, fee-adjusted sales and buys, surplus cash and copyable plan. No trade submission. |
| Treasury | PASS | Editable opportunity cost, three tiers, risk presets, horizon and staged entry. |
| Screener and radar | PASS | Weighted editable scores, three levels from highs and averages, BTC, ETH, SOL and local tether when data permits. |
| Risk lab | PASS | Five shock presets, concentration, rolling correlations, volatility and seeded Monte Carlo. |
| Goals | PASS | Deadline, independence progress, monthly saving estimate and three scenario ETAs within the chosen horizon. |
| Alerts, news and reporting | PASS | In-app review items, upcoming dues, source warnings, price thresholds, activity, news and printable trailing 7/30 day reports. |
| Ledger | PARTIAL | Same-currency transfers, fees, gas, purchases, sales, loans, income, expenses, DPS, interest and reviewed chain records. Cash and position aliases require manual reconciliation. |

## Source results

Live public probes confirmed NerkhAra, Nobitex, CoinGecko, TSETMC and TEDPIX responses. Native balance calls used public reference accounts, never the owner’s private addresses. Routescan returned Avalanche holdings and transfers and Ethereum holdings. A public NFT contract lookup returned the CoinGecko USD floor.

[UNVERIFIED] End-to-end private account histories, all collections, live ERC-4626 vaults, exchange and chain-specific coverage, actual optional credentials, GitHub Pages and hosted Actions. See docs/OPEN_ITEMS.md.

## Post-interruption regression checks
- A boot failure in the sample initializer was fixed and covered by an offline test that constructs the synthetic profile and checks 366 valuations.
- The demo was opened in a fresh browser session on desktop and mobile. The personal profile flow also exercised stock selection, account, asset, loan and event entry, offline reload, backup and undo.
- Tests cover chain position conflicts, unmatched movements, same-transaction token legs, Solana fee separation, aborted TON activity, ERC-4626 read-only calls at a fixed block, collection matching and stale quote retention.
- No repository publication, real portfolio entry or signature was required.
