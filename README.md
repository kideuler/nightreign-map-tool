# Nightreign Seed Finder

A single-page tool that identifies which Elden Ring Nightreign map seed you are on. You pick your Nightlord, the map (a Shifting Earth or the Great Hollow) and your spawn point, then answer a few icon questions. The page then shows the full map for that seed.

It covers 520 seeds:

| Seeds | What they are |
| --- | --- |
| 000–319 | The base game: 8 Nightlords × 40 patterns on Limveld |
| 1000–1079 | The base Nightlords' Depth of Night patterns: 5 each on Limveld with no Shifting Earth, and 5 each on the Great Hollow |
| 1080–1139 | Harmonia: 20 on Limveld with no Shifting Earth, 5 on each Shifting Earth, 20 on the Great Hollow |
| 1140–1199 | Straghess: the same split as Harmonia |

Once the seed is known, the page can also plan a route for Day 1 and Day 2 on Limveld from your Nightfarer, relics and how you handle each boss (see [Route planner](#route-planner)).

Seed numbering and the base game's map data come from [thefifthmatt's Nightreign maps](https://thefifthmatt.github.io/nightreign/). The DLC patterns were read from that site's pattern images: place names by text recognition, and icons, carts, merchants and red markers by matching them against the images. The Great Hollow map image was rebuilt from the same images with the markers removed, and the Village, Marsh and cart icons were cut from them.

## Layout

| Path | What it is |
| --- | --- |
| `nightreign-seed-finder/index.html` | The page: styles, the seed engine (`window.NRF`), the route planner (`window.NRR`) and the UI, all inline |
| `nightreign-seed-finder/data.js` | Seed table and map geometry (`window.NR`) |
| `nightreign-seed-finder/relics.js` | Relic effects for the loadout picker (`window.NR_RELICS`) |
| `nightreign-seed-finder/maps/` | Base map for each Shifting Earth, plus picker thumbnails |
| `nightreign-seed-finder/icons/` | Map icons used for markers and answer buttons |
| `tools/test_engine.js` | Runs the engine against all 520 seeds |
| `tools/test_route.js` | Plans every Limveld seed with four loadouts and checks each plan |
| `tools/build_relics.py` | Builds `relics.js` from the Nightreign wiki's effects page |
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

## Route planner

The planner covers Limveld only, including its DLC seeds. On the Great Hollow the page shows the map and its facts without a route.

The page has three tabs: **Seed** (the finder and the route), **Loadout** and **Bosses**. On desktop they share the column beside the map; on phones each tab has the page to itself and the tab bar stays at the top.

- **Loadout**: your Nightfarer, team size (Solo, Duo or Trio) and the effects on your relics. Relics are saved per Nightfarer, so switching Nightfarer brings back that Nightfarer's relics.
- **Bosses**: how bold to be with fights overall (Bold, Balanced or Safe), plus your own setting for any of the 84 bosses the planner routes to. Each boss shows the level the planner fights it at; − and + move that a level earlier or later (up to 4), and **Avoid** keeps it off the route unless the route would fall short of levels without it. These settings are about you as a player, so every Nightfarer shares them.

Both tabs are saved in the browser and used for every run until you change them. When a seed is found, their footer button plans its route (or plans it again after a change). Otherwise planning only starts when you press **Plan day 1 and day 2** on the seed's result card.

The plan lists each day's stops in order, with the in-game time you arrive and your level. The route is drawn on the map, and a Day 1 / Day 2 toggle sits under the seed number. Tap a stop to jump to it on the map.

What the planner takes into account:

- **Travel time.** Each leg costs the straight-line distance between two places at a running pace that allows for detours (crossing the whole map takes a little over 3 minutes), plus a few seconds per stop and the time to clear each place. The walk from the last stop into the night circle counts too. Cliffs, water and spirit springs aren't modelled.
- **The opening.** Day 1 starts by killing the enemies around your landing spot until you reach Lv 2, which takes about 30 seconds for a trio and a little longer for a smaller team.
- **Difficulty.** Each fight has an effort rating and a minimum level. Fights against red-marker bosses are rated a step harder. The castle, the Shifting Earth area, Bell Bearing Hunter and Ancestor Spirit wait for day 2 unless you reach Lv 9 on day 1 (or, for those two bosses, unless you set them earlier on the Bosses tab). **Bold** takes medium and hard fights a level earlier, and **Safe** waits a level longer. Your per-boss settings apply on top.
- **The Night's Tide.** A stop has to finish before the Tide reaches it, and each day has to end inside the night circle by 14:00.
- **Levels.** Runes count toward levels using the game's level costs. A day that ends below Lv 7 (Night 1) or Lv 12 (Night 2) is marked down for each level short.
- **Stonesword Keys.** Evergaols need a key. The planner counts the starting-key relic, the chance of a key from Fort and Great Church chests and from caravan camps, and the key a Township merchant sells. You can hold at most two.
- **Relics that change the route.** The relics it uses are: starting Stonesword Key, max FP per Sorcerer's Rise, attack per evergaol boss, and the Deep relic bonuses for Forts, Great Churches, Great Encampments and Ruins. It also counts rune gain up or down and shop discounts. Every other effect is saved with the loadout but doesn't change the plan.
- **Your Nightfarer and Nightlord.** Rises matter more to casters. Forts and Great Churches matter more to Nightfarers who use staves and seals. Places that drop gear of the element the Nightlord is weak to rank higher. Harmonia's and Straghess's weaknesses aren't known yet, so no place gets that bonus against them.

Planning runs in a Web Worker, falling back to the main thread where workers aren't available, and takes about 0.1 s per seed on a laptop.

All of this is an estimate. Fight lengths, travel speed, the circle sizes, loot values and key chances are tuning numbers kept at the top of the planner in `index.html`. The runes and difficulty for the DLC's Villages and Marshes are estimates too, set in line with Ruins and Encampments until real numbers are published. Map events, mines, merchants and buried treasure aren't planned.

Sources:

- Boss runes and effort ratings: eip.gg's [location boss](https://eip.gg/nightreign/guides/location-bosses/), [field boss](https://eip.gg/nightreign/guides/field-bosses/) and [evergaol boss](https://eip.gg/nightreign/guides/evergaol-bosses/) guides.
- Level costs, the Night's Tide timing, Stonesword Key sources, Sorcerer's Rises, Townships and the relic effects list: the [Elden Ring wiki's Nightreign pages](https://eldenring.wiki.gg/wiki/Nightreign:Effects) (CC BY-SA).
- Day 1 versus day 2 order: [DBLTap's point-of-interest guide](https://www.dbltap.com/guides/elden-ring-nightreign-poi-guide-best-order), and the day length from [Mobalytics](https://mobalytics.gg/elden-ring-nightreign/guides/day-length).

### Checking the planner

```bash
node tools/test_route.js
```

The script plans all 440 Limveld seeds for four loadouts, one of them with personal boss settings. It also checks that no Great Hollow seed gets a route. It checks that day 1 opens by clearing the spawn to Lv 2, no place is visited twice, arrival times match the travel model, every fight meets its level requirement, every evergaol has a key, and each day reaches its circle by 14:00. It prints the average stops per day, the levels at each night, the planning time and how often a boss marked Avoid was still fought. It takes about three minutes.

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

The live page is at **https://kideuler.github.io/nightreign-map-tool/**. A link to a specific seed looks like `https://kideuler.github.io/nightreign-map-tool/#seed-025`, or `#seed-1006` for a DLC seed.

`.github/workflows/pages.yml` runs on every push to `main`. It runs the engine and route planner tests, builds the site with `tools/build_site.py`, then deploys it to GitHub Pages. The build wraps `index.html` in a full HTML document and copies `data.js`, `relics.js`, `maps/` and `icons/` next to it. You can also start it by hand from the Actions tab (**Run workflow**).

To build the same site locally:

```bash
python3 tools/build_site.py
```

The output goes to `_site/`, which git ignores.

One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
