# Nightreign Seed Finder

A single-page tool that identifies which Elden Ring Nightreign map seed you are on. You pick your Nightlord, the map (a Shifting Earth or the Great Hollow) and your spawn point, then answer a few icon questions. The page then shows the full map for that seed. Over the map it shows what the Nightlord is weak to and, when the run has a special event, a banner naming it. Merchants are marked too: the Scale-Bearing Merchant where the seed puts it, and a green purse beside each fort, main camp, township and the castle, which always have ordinary merchants.

It covers 520 seeds:

| Seeds | What they are |
| --- | --- |
| 000–319 | The base game: 8 Nightlords × 40 patterns on Limveld |
| 1000–1079 | The base Nightlords' Depth of Night patterns: 5 each on Limveld with no Shifting Earth, and 5 each on the Great Hollow |
| 1080–1139 | Harmonia: 20 on Limveld with no Shifting Earth, 5 on each Shifting Earth, 20 on the Great Hollow |
| 1140–1199 | Straghess: the same split as Harmonia |

Seed numbering and the base game's map data come from [thefifthmatt's Nightreign maps](https://thefifthmatt.github.io/nightreign/). The DLC patterns were read from that site's pattern images: place names by text recognition, and icons, carts, merchants and red markers by matching them against the images. The Great Hollow map image was rebuilt from the same images with the markers removed, and the Village, Marsh and cart icons were cut from them.

Nightlord weaknesses come from the damage and status tables on the [Elden Ring wiki](https://eldenring.wiki.gg/wiki/Nightreign:Nightlord). The wiki's pages disagree on the sign of the Balancers' (Harmonia's) damage numbers, so the page only gives their low Sleep resistance.

Ordinary merchants come from the same wiki's [Locations](https://eldenring.wiki.gg/wiki/Nightreign:Locations), [Fort](https://eldenring.wiki.gg/wiki/Nightreign:Fort) and [Township](https://eldenring.wiki.gg/wiki/Nightreign:Township) pages: every fort and main camp has one, every township has its own merchant, and the castle has two. The pages don't say exactly where each one stands, so the purse sits beside the place. Neither the Great Hollow's places nor the Shifting Earth areas get one, since no source covers them.

## Layout

| Path | What it is |
| --- | --- |
| `nightreign-seed-finder/index.html` | The page: styles, the seed engine (`window.NRF`) and the UI, all inline |
| `nightreign-seed-finder/data.js` | Seed table and map geometry (`window.NR`) |
| `nightreign-seed-finder/maps/` | Base map for each Shifting Earth, plus picker thumbnails |
| `nightreign-seed-finder/icons/` | Map icons used for markers and answer buttons |
| `tools/test_engine.js` | Runs the engine against all 520 seeds |
| `tools/build_site.py` | Builds the GitHub Pages site into `_site/` |
| `tools/build_preview.py` | Wraps `index.html` in a full HTML document for local viewing |

`index.html` is written as a Claude artifact body, without `<html>`, `<head>` or `<body>` tags. The artifact host adds those when it publishes the page.

## Depth of Night and the Great Hollow

- **Depth of Night.** The pill in the Nightlord box switches it on and the page remembers it. It adds the base Nightlords' Depth of Night patterns (1000–1079), which never turn up otherwise. It also offers **Unknown** as a Nightlord, for runs where the Nightlord is hidden. Picking a base Nightlord on the Great Hollow switches it on, since that's the only way they appear there. A link to one of those seeds switches it on for that visit only.
- **Great Hollow questions.** Instead of Limveld's bases, the finder asks about the four sites that hold a church, a Sorcerer's Rise or nothing, then about the twelve spots where a cart can stand.
- **Great Hollow map.** It shows the fixed forts, great churches, ruins and churches, the 24 boss spots, carts and the merchant. It also shows the three night bosses listed at each keep, and a red diamond on the keep where the day 2 circle closes. Night 2 is always fought at the central Night Arena.
- **Ties.** With the Nightlord hidden or the spawn unknown, two or three Great Hollow patterns can put exactly the same icons on the in-game map. The card then lists them with what tells them apart, such as the night 1 boss and its circle, or the merchant.

## Checking the engine

```bash
node tools/test_engine.js
```

The script runs every seed through the questions, as a player would answer them, with:

- spawn known or unknown
- the first question skipped
- Depth of Night on
- the Nightlord hidden

It prints how many questions each seed needs on each map and fails on any seed it can't find. Expected results:

| Run | Limveld (440 seeds) | Great Hollow (80 seeds) |
| --- | --- | --- |
| Spawn known | 122 need no question, 310 one, 8 two | 8 need none, 36 one, 24 two, 12 three |
| Spawn unknown | At most three | At most five; 1132 and 1133 end in a tie |
| Nightlord hidden, spawn known | One to three | Up to five; 14 end in a tie of two |
| Nightlord hidden, spawn unknown | Two to five | Up to seven; 32 end in a tie of two or three |

Ties only happen on the Great Hollow. The page lists the tied seeds with what tells them apart.

## Viewing locally

```bash
python3 tools/build_preview.py nightreign-seed-finder/index.html nightreign-seed-finder/preview.html
```

```bash
cd nightreign-seed-finder && python3 -m http.server 8000
```

Then open http://localhost:8000/preview.html.

## Publishing

The live page is at **https://kideuler.github.io/nightreign-map-tool/**. A link to a specific seed looks like `https://kideuler.github.io/nightreign-map-tool/#seed-025`, or `#seed-1006` for a DLC seed.

`.github/workflows/pages.yml` runs on every push to `main`. It runs the engine test, builds the site with `tools/build_site.py`, then deploys it to GitHub Pages. The build wraps `index.html` in a full HTML document and copies `data.js`, `maps/` and `icons/` next to it. You can also start it by hand from the Actions tab (**Run workflow**).

To build the same site locally:

```bash
python3 tools/build_site.py
```

The output goes to `_site/`, which git ignores.

One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
