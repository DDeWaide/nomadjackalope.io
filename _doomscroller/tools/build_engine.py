#!/usr/bin/env python3
"""Rebuild the single-file Doomscroller page from page parts and engine modules.

Usage: build_engine.py <work dir> <out index.html>
Modules in <work dir>/src are concatenated in file-name order.
"""
import pathlib
import sys

work = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
head = (work / "page_head.html").read_text(encoding="utf-8")
tail = (work / "page_tail.html").read_text(encoding="utf-8")
mods = sorted((work / "src").glob("*.js"))
body = "".join(f"// ==== {m.name} ====\n" + m.read_text(encoding="utf-8") for m in mods)
page = head + "<script>\n(function () {\n'use strict';\n" + body + tail
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, encoding="utf-8")
print(f"wrote {out} ({len(page.encode('utf-8')):,} bytes, {len(mods)} modules)")
