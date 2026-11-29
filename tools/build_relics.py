"""Build nightreign-seed-finder/relics.js, the relic-effect list the loadout picker searches.

Source: the "Relic Effects" section of the Nightreign wiki's effects page, as raw wikitext:

    curl -s 'https://eldenring.wiki.gg/wiki/Nightreign:Effects?action=raw' -o effects.txt
    python3 tools/build_relics.py effects.txt nightreign-seed-finder/relics.js

Rows that pack several effects into one name are split into the names the game shows:
"Vigor +1/+2/+3" becomes Vigor +1, +2 and +3, and "Magic/Fire/Lightning/Holy Attack Up +0/+1/+2"
becomes twelve names (+0 is the plain name). Templates such as "[Weapon Class]" stay as written.
DLC Nightfarers (Scholar, Undertaker) are left out, since the finder covers the base game only.
"""
import json
import re
import sys

SLASH_GROUPS = [  # longest first, so "Fire/Magic/Lightning/Holy/Shield" wins over its prefix
    "Poison/Rot/Blood Loss/Frost/Sleep/Madness/Death Blight",
    "Fire/Magic/Lightning/Holy/Shield",
    "Magic/Fire/Lightning/Holy",
    "Fire/Magic/Lightning/Holy",
    "Sorceries/Incantations",
]
TAB_GROUP = {
    "Weapon Class Specific": "Weapon class", "Starting Skill": "Starting skill",
    "Starting Imbuement": "Starting imbuement", "Starting Armaments (Spell)": "Starting spell",
    "Attributes": "Attributes", "Attack Power": "Attack power", "Character Skills/Ultimate Arts": "Skills and Arts",
    "Sorceries/Incantations": "Sorceries and incantations", "Damage Negation & Status Resistance": "Defense",
    "Restoration": "Restoration", "Actions": "Actions", "Starting Item": "Starting items",
    "Environment": "Map and shops", "Team Members": "Team",
}
NIGHTFARERS = ["Wylder", "Guardian", "Ironeye", "Duchess", "Raider", "Revenant", "Recluse", "Executor"]
DLC = {"Scholar", "Undertaker"}


def clean(s):
    s = re.sub(r"\[\[File:[^\]]*\]\]", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\{\{(?:Yes|No)\}\}", "", s)
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"'''?", "", s)
    s = re.sub(r'style="[^"]*"\|', "", s)
    return re.sub(r"\s+", " ", s).strip()


def rows(text):
    lines = text.splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith("== Relic Effects =="))
    section = tab = cur = None
    for l in lines[start + 1:]:
        if l.startswith("==") and not l.startswith("==="):
            if cur and cur["cells"]:
                yield cur
            break  # the next top-level section
        if l.startswith("==="):
            section = l.strip("= ").strip()
            continue
        m = re.match(r"^\|-\|(.+?)=\s*$", l)
        if m:
            tab = m.group(1).strip()
            continue
        if l.startswith("|-") or l.startswith("|}"):
            if cur and cur["cells"]:
                yield cur
            cur = {"section": section, "tab": tab, "cells": []}
            continue
        if l.startswith("!") or l.startswith("{|") or cur is None:
            continue
        if l.startswith("|"):
            cur["cells"].append(clean(l[1:]))
        elif cur["cells"]:
            cur["cells"][-1] = (cur["cells"][-1] + " " + clean(l)).strip()


def expand(name):
    for g in SLASH_GROUPS:
        if g in name:
            return [n for part in g.split("/") for n in expand(name.replace(g, part, 1))]
    m = re.match(r"^(.*) \+(\d)((?:/\+\d)+)$", name)
    if m:
        tiers = [m.group(2)] + re.findall(r"\d", m.group(3))
        return [m.group(1) if t == "0" else f"{m.group(1)} +{t}" for t in tiers]
    return [name]


def main(src, out):
    groups, entries, seen = [], [], set()
    for r in rows(open(src, encoding="utf-8").read()):
        name, notes = r["cells"][0], (r["cells"][-1] if len(r["cells"]) > 3 else "")
        if not name or r["tab"] in DLC:
            continue
        if r["section"] == "Character Specific Relics":
            group, who = "Nightfarer", r["tab"]
            if who not in NIGHTFARERS:
                continue
            name = re.sub(r"^\[" + re.escape(who) + r"\]\s*", "", name)  # the picker shows whose it is
        elif r["section"] == "Relic Demerit Effects":
            group, who = "Curses (Deep relics)", ""
        else:
            group, who = TAB_GROUP.get(r["tab"], r["tab"]), ""
        deep = 1 if ("Deep Relic exclusive" in notes or "(Deep Relic)" in name) else 0
        if group not in groups:
            groups.append(group)
        for n in expand(name):
            key = (n, who)
            if key in seen:
                continue
            seen.add(key)
            entries.append([n, groups.index(group), who, deep])
    body = ",\n".join("  " + json.dumps(e, ensure_ascii=False) for e in entries)
    js = (
        "/* Relic effects for the loadout picker: [name, group index, Nightfarer ('' = anyone), Deep-relic only].\n"
        "   Built by tools/build_relics.py from https://eldenring.wiki.gg/wiki/Nightreign:Effects (CC BY-SA). */\n"
        f"window.NR_RELICS = {{\n groups: {json.dumps(groups, ensure_ascii=False)},\n list: [\n{body}\n ]\n}};\n"
    )
    open(out, "w", encoding="utf-8").write(js)
    print(f"build_relics: {len(entries)} effects in {len(groups)} groups -> {out}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
