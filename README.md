# Dropframe

[![Make.fun Black Friday deal finder bounty](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Aldii24/friday-entry rank](https://make.fun/badge/black-friday-deal-finder-01/Aldii24/friday-entry/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Aldii24/friday-entry reward](https://make.fun/badge/black-friday-deal-finder-01/Aldii24/friday-entry/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

Dropframe is an offline PC game sale index for Black Friday weekend. Its November 28, 2026 US snapshot covers 110 games and 183 quotes from Steam, GOG, Epic and WinGameStore. Open `app/index.html` directly or serve `app/` as the root of any static server. Store and price-history links open online. [Make.fun bounty](https://make.fun/bounty/black-friday-deal-finder-01)

Search by title or edition, choose a category and seller, and order the results by price, discount or title. Stars keep games in the current browser’s local storage. The index shows the lowest checked price for each game. Selecting a seller switches the price, regular price, discount, check time and verdict to that seller. The price report lists every checked quote for the edition, including full-price comparisons and recorded offer end times.

## Reading the evidence

The local classic script `app/deals.js` is generated data. An import outside this repository joined the prior research files `verified.json` and `history-us.json` by game ID and checked the edition names. The quote check times span 15:59–16:03 UTC on November 28. Prices are integer US cents. The archived US store responses support the sale and regular price, currency and product link for each quote. WinGameStore’s observation times come from the prior research’s quote ledger.

105 games have matching IsThereAnyDeal US histories. Their reports show the tracked low and its recorded date alongside six monthly lows. Zero represents a free offer. A dash marks a month without an observation. “Near tracked low” means the selected quote is above the tracked low by at most 10%. A tracked low applies across the tracker’s covered US sellers.

Fallout: New Vegas and Dishonored have no matching US series in the archive. The available histories for The Witcher 3 Remastered, Sea of Thieves: 2026 Edition and Crimson Desert Enhanced name different editions. These five reports use only the checked seller’s current and regular prices. Prices and availability may have changed since the snapshot.

## Package

Use Node 22.18 or later. In PowerShell, from this directory:

```powershell
$env:MAKEFUN_OUTPUT_DIR = 'out'
node main.ts
```

The packager copies the static app and browser captures and writes the canonical `dossier.json` with the kit’s `vendor/makefun-frontend.ts`. The grader uses `/output`.

The original Dropframe pixel landscapes accompany the project under its [MIT license](LICENSE). Barlow Condensed is bundled under its [SIL Open Font License](app/FONT-LICENSE.txt).
