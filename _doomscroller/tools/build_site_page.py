#!/usr/bin/env python3
"""Turn the Doomscroller artifact HTML into the standalone page for
nomadjackalope.io/doomscroller/.

Usage: build_site_page.py <build dir> <output dir> [fontsource extract root]
<build dir> is what tools/build.py wrote: index.html and the a/ folder with pictures and sound, which is
copied over as it is. The fonts are copied only if the output dir does not have them yet.

What changes from the artifact build (the game code itself is untouched):
  - a real <head>: title, description, canonical, theme colors, share-preview tags
  - fonts served from the site instead of Google Fonts (same families, so the CSS is unchanged)
  - safe-area padding on all four sides for notched phones held sideways
  - source links in the notes open in a new tab so a run is not lost
  - the copied result line ends with the game's URL
  - a one-line "Made by NomadJackalope" footer linking home
"""
import pathlib
import re
import shutil
import sys

SITE = "https://nomadjackalope.io"
PAGE = SITE + "/doomscroller/"
TITLE = "Doomscroller: today's news, badly understood"
DESC = ("One real headline. One man in a foil hat. Three short levels at 3 a.m. "
        "Then the game tells you which parts were true. Free, in your browser.")

FONTS = [
    # (family, weight, file name in @fontsource package, package dir)
    ("VT323", 400, "vt323-latin-400-normal.woff2", "x-fontsource-vt323-5.3.0"),
    ("IBM Plex Mono", 400, "ibm-plex-mono-latin-400-normal.woff2", "x-fontsource-ibm-plex-mono-5.3.0"),
    ("IBM Plex Mono", 600, "ibm-plex-mono-latin-600-normal.woff2", "x-fontsource-ibm-plex-mono-5.3.0"),
]


def replace_once(text, old, new, label):
    n = text.count(old)
    if n != 1:
        sys.exit(f"build: expected exactly one '{label}', found {n}")
    return text.replace(old, new, 1)


def main():
    built, out_dir = (pathlib.Path(a) for a in sys.argv[1:3])
    src_path = built / "index.html" if built.is_dir() else built
    fonts_root = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else None
    src = src_path.read_text(encoding="utf-8")

    # 1. Drop the artifact viewer's generic shell; keep everything from the game's own markup on.
    start = src.find("<title>Doomscroller</title>")
    if start < 0:
        sys.exit("build: could not find the game's <title>")
    body = src[start:]
    body = replace_once(body, "<title>Doomscroller</title>\n", "", "title")
    body = re.sub(r'<meta name="claude:search"[^>]*>\n', "", body, count=1)            # only for claude.ai
    body = body.replace("</style>\n</head>\n<body>\n", "</style>\n", 1)               # the head below brings its own
    body, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^"]*">\n', "", body, count=1)
    if n != 1:
        sys.exit("build: Google Fonts link not found")

    m = re.match(r"\s*(<style>.*?</style>)\s*", body, re.S)
    if not m:
        sys.exit("build: game stylesheet not found")
    game_css, rest = m.group(1), body[m.end():]
    rest, n = re.subn(r"\s*</body></html>\s*$", "\n", rest)
    if n != 1:
        sys.exit("build: closing tags not found")

    # 2. Page furniture tweaks.
    # static links open in a new tab; the notes are drawn by the engine, which sets the same attributes itself
    rest = re.sub(r'<a href="(https?://)', r'<a target="_blank" rel="noopener" href="\1', rest)
    if "target: '_blank'" not in rest:
        sys.exit("build: the notes renderer no longer opens story links in a new tab")
    rest = replace_once(
        rest,
        "  </section>",
        '    <p class="studio">Made by <a href="/">NomadJackalope</a>. '
        "No cookies: your best scores and the facts you find stay on this device, star ratings are pooled "
        "as a count and a total for each episode, and visits are counted with GoatCounter.</p>\n  </section>",
        "notes section end",
    )
    rest = replace_once(
        rest,
        "if (wrap && out) { out.value = text; wrap.hidden = false; }",
        "if (wrap && out) { out.value = text + ' | " + PAGE + "'; wrap.hidden = false; }",
        "result line hook",
    )

    # 3. Fonts: copy the three files the page uses, plus the license they ship under.
    fonts_out = out_dir / "fonts"
    have = all((fonts_out / f[2]).exists() for f in FONTS) and (fonts_out / "OFL.txt").exists()
    if not have and fonts_root is None:
        sys.exit("build: fonts missing in the output dir; pass the @fontsource extract root (npm pack @fontsource/vt323@5.3.0 @fontsource/ibm-plex-mono@5.3.0)")
    fonts_out.mkdir(parents=True, exist_ok=True)
    licenses = []
    for family, weight, fname, pkg in ([] if have else FONTS):
        shutil.copyfile(fonts_root / pkg / "package" / "files" / fname, fonts_out / fname)
        lic = (fonts_root / pkg / "package" / "LICENSE").read_text(encoding="utf-8")
        if lic not in licenses:
            licenses.append(lic)
    if not have:
        (fonts_out / "OFL.txt").write_text(
            "Fonts in this folder: VT323 and IBM Plex Mono, both under the SIL Open Font License 1.1.\n\n"
            + "\n\n----\n\n".join(licenses),
            encoding="utf-8",
        )
    font_faces = "\n".join(
        f'@font-face {{ font-family: "{fam}"; font-style: normal; font-weight: {w}; font-display: swap; '
        f'src: url("/doomscroller/fonts/{fn}") format("woff2"); }}'
        for fam, w, fn, _ in FONTS
    )

    head = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{PAGE}">
<meta name="theme-color" content="#14121f">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NomadJackalope">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{PAGE}">
<meta property="og:image" content="{PAGE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Pixel art: a sleepless man in a tin-foil hat and bathrobe hunched over a glowing old monitor at 3 a.m., under the word Doomscroller">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/doomscroller/icon.png">
<link rel="apple-touch-icon" href="/doomscroller/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Doomscroller">
<link rel="preload" href="/doomscroller/fonts/vt323-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/doomscroller/fonts/ibm-plex-mono-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>
{font_faces}
:root {{ padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px); }}
html {{ scroll-padding-top: env(safe-area-inset-top, 0px); }}
img {{ max-width: 100%; }}
[hidden]:not([hidden=until-found i]) {{ display: none !important; }}
.printout .studio {{ margin-top: var(--line); }}
</style>
{game_css}
<script src="/stats.js" async></script>
</head>
<body>
"""
    page = head + rest.lstrip("\n") + "</body>\n</html>\n"
    if "fonts.googleapis.com" in page:
        sys.exit("build: Google Fonts reference survived")
    out_dir.mkdir(parents=True, exist_ok=True)
    if (src_path.parent / "a").is_dir():                  # pictures and sound, named by content hash
        shutil.rmtree(out_dir / "a", ignore_errors=True)
        shutil.copytree(src_path.parent / "a", out_dir / "a")
    (out_dir / "index.html").write_text(page, encoding="utf-8")
    print(f"wrote {out_dir / 'index.html'} ({len(page.encode('utf-8')):,} bytes)")


if __name__ == "__main__":
    main()
