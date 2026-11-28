# Nightreign Seed Finder

A single-page tool that identifies which Elden Ring Nightreign map seed you are on. It covers the base game only: 8 Nightlords × 40 patterns, seeds 000–319. You pick your Nightlord, the Shifting Earth and your spawn point, then answer at most one or two icon questions. The page then shows the full map for that seed.

Map data, map images and seed numbering come from [thefifthmatt's Nightreign maps](https://thefifthmatt.github.io/nightreign/).

## Layout

| Path | What it is |
| --- | --- |
| `nightreign-seed-finder/index.html` | The page: styles, the seed engine (`window.NRF`) and the UI, all inline |
| `nightreign-seed-finder/data.js` | Seed table and map geometry (`window.NR`) |
| `nightreign-seed-finder/maps/` | Base map for each Shifting Earth, plus picker thumbnails |
| `nightreign-seed-finder/icons/` | Map icons used for markers and answer buttons |
| `tools/test_engine.js` | Runs the engine against all 320 seeds |
| `tools/build_site.py` | Builds the GitHub Pages site into `_site/` |
| `tools/build_preview.py` | Wraps `index.html` in a full HTML document for local viewing |

`index.html` is written as a Claude artifact body, without `<html>`, `<head>` or `<body>` tags. The artifact host adds those when it publishes the page.

## Checking the engine

```bash
node tools/test_engine.js
```

The script prints how many questions each seed needs and lists any failures. Expected result: with spawn known, 97 seeds need no question, 221 need one and 2 need two. With spawn unknown, every seed needs at most three.

## Viewing locally

```bash
python3 tools/build_preview.py nightreign-seed-finder/index.html nightreign-seed-finder/preview.html
```

```bash
cd nightreign-seed-finder && python3 -m http.server 8000
```

Then open http://localhost:8000/preview.html.

## Publishing

The live page is at **https://kideuler.github.io/nightreign-map-tool/**. A link to a specific seed looks like `https://kideuler.github.io/nightreign-map-tool/#seed-025`.

`.github/workflows/pages.yml` runs on every push to `main`. It runs the engine test, builds the site with `tools/build_site.py`, then deploys it to GitHub Pages. The build wraps `index.html` in a full HTML document and copies `data.js`, `maps/` and `icons/` next to it. You can also start it by hand from the Actions tab (**Run workflow**).

To build the same site locally:

```bash
python3 tools/build_site.py
```

The output goes to `_site/`, which git ignores.

One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
