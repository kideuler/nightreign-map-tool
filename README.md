# Nightreign Seed Finder

A single-page tool that identifies which Elden Ring Nightreign map seed you are on. It covers the base game only: 8 Nightlords × 40 patterns, seeds 000–319. You pick your Nightlord, the Shifting Earth and your spawn point, then answer at most one or two icon questions. The page then shows the full map for that seed.

Once the seed is known, the page can also plan a route for Day 1 and Day 2 from your Nightfarer and relics (see [Route planner](#route-planner)).

Map data, map images and seed numbering come from [thefifthmatt's Nightreign maps](https://thefifthmatt.github.io/nightreign/).

## Layout

| Path | What it is |
| --- | --- |
| `nightreign-seed-finder/index.html` | The page: styles, the seed engine (`window.NRF`), the route planner (`window.NRR`) and the UI, all inline |
| `nightreign-seed-finder/data.js` | Seed table and map geometry (`window.NR`) |
| `nightreign-seed-finder/relics.js` | Relic effects for the loadout picker (`window.NR_RELICS`) |
| `nightreign-seed-finder/maps/` | Base map for each Shifting Earth, plus picker thumbnails |
| `nightreign-seed-finder/icons/` | Map icons used for markers and answer buttons |
| `tools/test_engine.js` | Runs the engine against all 320 seeds |
| `tools/test_route.js` | Plans every seed with three loadouts and checks each plan |
| `tools/build_relics.py` | Builds `relics.js` from the Nightreign wiki's effects page |
| `tools/build_site.py` | Builds the GitHub Pages site into `_site/` |
| `tools/build_preview.py` | Wraps `index.html` in a full HTML document for local viewing |

`index.html` is written as a Claude artifact body, without `<html>`, `<head>` or `<body>` tags. The artifact host adds those when it publishes the page.

## Checking the engine

```bash
node tools/test_engine.js
```

The script prints how many questions each seed needs and lists any failures. Expected result: with spawn known, 97 seeds need no question, 221 need one and 2 need two. With spawn unknown, every seed needs at most three.

## Route planner

The seed's result card has a **Route for days 1 and 2** section. Your loadout is the Nightfarer, team size (Solo, Duo or Trio), how bold to be with fights, and the effects on your relics. Change it any time, before or after the seed is found, from the **Nightfarer and relics** row under the Shifting Earth picker, or with **Edit loadout** in the route section. The page saves it in the browser and uses it for every run until you change it. Relics are saved per Nightfarer, so switching Nightfarer brings back that Nightfarer's relics. Planning only starts when you press **Plan day 1 and day 2**.

The plan lists each day's stops in order, with the in-game time you arrive and your level. The route is drawn on the map, and a Day 1 / Day 2 toggle sits under the seed number. Tap a stop to jump to it on the map.

What the planner takes into account:

- **Difficulty.** Each fight has an effort rating and a minimum level. Fights against red-marker bosses are rated a step harder. The castle, the Shifting Earth area, Bell Bearing Hunter and Ancestor Spirit wait for day 2 unless you reach Lv 9 on day 1. **Bold** takes medium and hard fights a level earlier, and **Safe** waits a level longer.
- **The Night's Tide.** A stop has to finish before the Tide reaches it, and each day has to end inside the night circle by 14:00.
- **Levels.** Runes count toward levels using the game's level costs. A day that ends below Lv 7 (Night 1) or Lv 12 (Night 2) is marked down for each level short.
- **Stonesword Keys.** Evergaols need a key. The planner counts the starting-key relic, the chance of a key from Fort and Great Church chests and from caravan camps, and the key a Township merchant sells. You can hold at most two.
- **Relics that change the route.** The relics it uses are: starting Stonesword Key, max FP per Sorcerer's Rise, attack per evergaol boss, and the Deep relic bonuses for Forts, Great Churches, Great Encampments and Ruins. It also counts rune gain up or down and shop discounts. Every other effect is saved with the loadout but doesn't change the plan.
- **Your Nightfarer and Nightlord.** Rises matter more to casters. Forts and Great Churches matter more to Nightfarers who use staves and seals. Places that drop gear of the element the Nightlord is weak to rank higher.

Planning runs in a Web Worker, falling back to the main thread where workers aren't available, and takes about 0.1 s per seed on a laptop.

All of this is an estimate. Fight lengths, travel speed, the circle sizes, loot values and key chances are tuning numbers kept at the top of the planner in `index.html`. Map events, mines, merchants and buried treasure aren't planned.

Sources:

- Boss runes and effort ratings: eip.gg's [location boss](https://eip.gg/nightreign/guides/location-bosses/), [field boss](https://eip.gg/nightreign/guides/field-bosses/) and [evergaol boss](https://eip.gg/nightreign/guides/evergaol-bosses/) guides.
- Level costs, the Night's Tide timing, Stonesword Key sources, Sorcerer's Rises, Townships and the relic effects list: the [Elden Ring wiki's Nightreign pages](https://eldenring.wiki.gg/wiki/Nightreign:Effects) (CC BY-SA).
- Day 1 versus day 2 order: [DBLTap's point-of-interest guide](https://www.dbltap.com/guides/elden-ring-nightreign-poi-guide-best-order), and the day length from [Mobalytics](https://mobalytics.gg/elden-ring-nightreign/guides/day-length).

### Checking the planner

```bash
node tools/test_route.js
```

The script plans all 320 seeds for three loadouts. It checks that no place is visited twice, arrival times match the travel model, every fight meets its level requirement, every evergaol has a key, and each day reaches its circle by 14:00. It prints the average stops per day, the levels at each night and the planning time. It takes about a minute and a half.

### Updating the relic list

```bash
curl -s 'https://eldenring.wiki.gg/wiki/Nightreign:Effects?action=raw' -o effects.txt
```

```bash
python3 tools/build_relics.py effects.txt nightreign-seed-finder/relics.js
```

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

`.github/workflows/pages.yml` runs on every push to `main`. It runs the engine and route planner tests, builds the site with `tools/build_site.py`, then deploys it to GitHub Pages. The build wraps `index.html` in a full HTML document and copies `data.js`, `relics.js`, `maps/` and `icons/` next to it. You can also start it by hand from the Actions tab (**Run workflow**).

To build the same site locally:

```bash
python3 tools/build_site.py
```

The output goes to `_site/`, which git ignores.

One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
