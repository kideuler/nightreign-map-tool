"""Build the static site for GitHub Pages.

index.html is written as an artifact body (no <html>/<head>/<body>). This wraps it
in a full document, moving its leading <title>/<meta>/<link> tags into <head>, and
copies the page's assets next to it.

Usage: python3 tools/build_site.py [out_dir]   (default: _site)
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "nightreign-seed-finder"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site"
ASSETS = ["data.js", "relics.js", "maps", "icons"]

body = (SRC / "index.html").read_text(encoding="utf-8")

# Leading head-only tags (and blank lines between them) go into <head>.
lead = re.match(r"(?:\s*<(?:title>[^<]*</title|meta\b[^>]*|link\b[^>]*)>)+\s*", body)
head_tags, body = (lead.group(0).strip(), body[lead.end():]) if lead else ("", body)
if "<title>" not in head_tags:
    sys.exit("build_site: index.html must start with its <title>")

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Find your Elden Ring Nightreign map seed in a few taps: pick the Nightlord, Shifting Earth and spawn, answer an icon question, and see the full map.">
<link rel="icon" href="icons/castle.webp" type="image/webp">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="theme-color" content="#0b0e16">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Seed Finder">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
{head_tags}
<style>:root{{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0;font:14px system-ui,sans-serif}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
</head>
<body>
{body.rstrip()}
</body>
</html>
"""

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
(OUT / "index.html").write_text(page, encoding="utf-8")
(OUT / ".nojekyll").write_text("")
for name in ASSETS:
    src = SRC / name
    (shutil.copytree if src.is_dir() else shutil.copy2)(src, OUT / name)

missing = [ref for ref in re.findall(r'(?:src|href)="((?:maps|icons)/[^"$]+|data\.js|relics\.js)"', page)
           if not (OUT / ref).exists()]
if missing:
    sys.exit(f"build_site: missing assets {missing}")
print(f"build_site: wrote {OUT}")
