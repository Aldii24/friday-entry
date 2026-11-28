# Dropframe

[![Black Friday deal finder bounty](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Dropframe live rank](https://make.fun/badge/black-friday-deal-finder-01/Aldii24/friday-entry/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Dropframe live reward](https://make.fun/badge/black-friday-deal-finder-01/Aldii24/friday-entry/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

Built for the [Black Friday deal finder bounty on make.fun](https://make.fun/bounty/black-friday-deal-finder-01).

A Black Friday price index for PC games in the US. The November 28, 2026 edition contains 110 games, 161 discounted offers and 22 regular-price comparisons across Steam, GOG, Epic Games Store and WinGameStore. Each offer links to its store and shows the time it was checked.

Open [the site](app/index.html) in a browser. Search by title, store or genre, combine filters, inspect a game's price report and bookmark games on the device. The app works offline. An internet connection is needed to visit an external store or historical source.

## Price evidence

Store offers use integer US cents. The discount uses the regular price displayed by the same store. A report includes the checked sellers for that edition and any claim deadline captured for its cheapest offer. Comparisons exclude similarly named releases with different contents, including the original Resident Evil releases sold by GOG and the Steam remakes.

105 reports include IsThereAnyDeal's US tracked low, its recorded date where available, and monthly observations from June through November. The historical source is linked in each of those reports. Five games have store quotes only because the tracker pointed to a different Steam app ID or the edition had changed. The price guide in the app describes each verdict and the ranking.

The illustrations are original pixel landscapes. The local Barlow Condensed font is licensed under the SIL Open Font License. The license is included in [app/FONT-LICENSE.txt](app/FONT-LICENSE.txt).

## Reproduce the entry

The site and four browser screenshots are checked into this repository. With Node.js 22.18 or later, run the following in PowerShell to package the app, screenshots and dossier.

```powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path (Get-Location) 'out'
node main.ts
```

The entrypoint uses the competition's unchanged dossier builder. The output contains the static site in `app/`, the four screenshots in `screenshots/` and `dossier.json`.
