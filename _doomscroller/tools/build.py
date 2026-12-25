#!/usr/bin/env python3
"""Build the Doomscroller page: engine modules + pictures + sound.

Usage: build.py <out dir> [--dev]
Writes <out dir>/index.html and <out dir>/a/<name>.<hash>.<ext>. Pictures come from art/out/*.png (with *.json for
sheets) and are stored as lossless WebP; sounds come from audio/out/*.mp3. File names carry a hash of their content,
so a changed picture or sound is never served from an old cache.
--dev: a module with a syntax error is replaced by its last good copy, so several people can work at once.
"""
import hashlib
import io
import json
import os
import pathlib
import shutil
import subprocess
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = pathlib.Path("/tmp/ds_webp_cache")
GOOD = pathlib.Path("/tmp/ds_last_good")

# The page starts like any HTML page; build_site_page.py swaps this part for the site's own. The search line is for claude.ai's artifact list.
TOP = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
SEARCH = ('<meta name="claude:search" content="Doomscroller, a pixel-art news game played in the browser. Each episode takes one real, strange headline; a sleepless man in a tin-foil hat '
          'gets it wrong through three short levels (side-scroller, falling feed, stamp desk, radio dial, lift, boss). Then the game shows which parts were true, with sources. '
          'Looks like a glowing old monitor on a dark desk.">\n')

CHECK = r"""
const fs = require('fs');
const files = JSON.parse(process.argv[1]);
const bad = {};
for (const f of files) { try { new Function(fs.readFileSync(f, 'utf8')); } catch (e) { bad[f] = String(e.message); } }
console.log(JSON.stringify(bad));
"""


def digest(b):
    return hashlib.sha256(b).hexdigest()[:8]


def there(p):
    return p.exists() and p.stat().st_size > 0


def put(dst, write):
    """Nobody may ever see half a file: several builds run at the same time and share the picture cache."""
    tmp = dst.with_name(f".{dst.name}.{os.getpid()}.tmp")
    write(tmp)
    os.replace(tmp, dst)


def pack_art(out):
    art = {}
    CACHE.mkdir(parents=True, exist_ok=True)
    for p in sorted((ROOT / "art" / "out").glob("*.png")):
        raw = p.read_bytes()
        h = digest(raw)
        c = CACHE / f"{p.stem}.{h}.webp"
        im = Image.open(io.BytesIO(raw))
        if not there(c):
            put(c, lambda t: im.save(t, "WEBP", lossless=True, quality=90, method=5, exact=False))
        rel = f"a/{p.stem}.{h}.webp"
        dst = out / rel
        if not there(dst):
            put(dst, lambda t: shutil.copyfile(c, t))
        w, hh = im.size
        entry = {"u": rel, "w": w, "h": hh}
        meta = p.with_suffix(".json")
        if meta.exists():
            entry["m"] = json.loads(meta.read_text(encoding="utf-8"))
        art[p.stem] = entry
    return art


def pack_audio(out):
    files = {}
    for p in sorted((ROOT / "audio" / "out").glob("*.mp3")):
        h = digest(p.read_bytes())
        rel = f"a/{p.stem}.{h}{p.suffix}"
        dst = out / rel
        if not there(dst):
            put(dst, lambda t: shutil.copyfile(p, t))
        files[p.name] = rel
    return files


def modules(dev):
    mods = sorted((ROOT / "engine" / "src").glob("*.js"))
    res = subprocess.run(["node", "-e", CHECK, json.dumps([str(m) for m in mods])], capture_output=True, text=True)
    bad = json.loads(res.stdout or "{}")
    out = []
    for m in mods:
        text = m.read_text(encoding="utf-8")
        if str(m) in bad:
            print(f"SYNTAX ERROR in {m.name}: {bad[str(m)]}")
            old = GOOD / m.name
            if not dev or not old.exists():
                sys.exit(1)
            print(f"  using the last good copy of {m.name}")
            text = old.read_text(encoding="utf-8")
        elif dev:
            GOOD.mkdir(parents=True, exist_ok=True)
            put(GOOD / m.name, lambda t: t.write_text(text, encoding="utf-8"))
        out.append((m.name, text))
    return out


def main():
    out = pathlib.Path(sys.argv[1])
    dev = "--dev" in sys.argv
    (out / "a").mkdir(parents=True, exist_ok=True)
    manifest = {"files": pack_audio(out), "art": pack_art(out)}
    keep = {pathlib.Path(v).name for v in manifest["files"].values()} | {pathlib.Path(v["u"]).name for v in manifest["art"].values()}
    for p in (out / "a").iterdir():
        if p.name not in keep:
            p.unlink()
    mods = modules(dev)
    js = "// ==== 00_manifest.js (written by tools/build.py) ====\nconst MANIFEST = " + json.dumps(manifest, separators=(",", ":")) + ";\n"
    js += "".join(f"// ==== {n} ====\n{t if t.endswith(chr(10)) else t + chr(10)}" for n, t in mods)
    head = (ROOT / "engine" / "page_head.html").read_text(encoding="utf-8")
    tail = (ROOT / "engine" / "page_tail.html").read_text(encoding="utf-8")
    bundle = "(function () {\n'use strict';\n" + js + "\n})();\n"
    tmp = out / ".bundle.js"
    tmp.write_text(bundle, encoding="utf-8")
    r = subprocess.run(["node", "--check", str(tmp)], capture_output=True, text=True)
    tmp.unlink()
    if r.returncode:
        print("BUNDLE ERROR (often the same name declared in two modules):\n" + r.stderr[:1200])
        sys.exit(1)
    head = head.replace("<title>Doomscroller</title>\n", "<title>Doomscroller</title>\n" + SEARCH, 1).replace("</style>\n", "</style>\n</head>\n<body>\n", 1)
    page = TOP + head + "<script>\n(function () {\n'use strict';\n" + js + tail
    (out / "index.html").write_text(page, encoding="utf-8")
    size = sum(p.stat().st_size for p in (out / "a").iterdir())
    print(f"built {out / 'index.html'} ({len(page.encode()):,} bytes), {len(manifest['art'])} pictures and {len(manifest['files'])} sounds in a/ ({size:,} bytes)")


if __name__ == "__main__":
    main()
