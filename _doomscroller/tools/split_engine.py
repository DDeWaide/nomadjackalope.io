#!/usr/bin/env python3
"""Split the built Doomscroller HTML into page parts and engine modules.

Usage: split_engine.py <built index.html> <out dir>
Writes: page_head.html (markup up to <script>), src/NN_name.js, page_tail.html
"""
import pathlib
import re
import sys

src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[2])
(out / "src").mkdir(parents=True, exist_ok=True)

open_tag = "<script>\n(function () {\n'use strict';\n"
i = src.index(open_tag)
head, rest = src[:i], src[i + len(open_tag):]
close = "\n})();\n</script>"
j = rest.rindex(close)
body, tail = rest[:j], rest[j:]

parts = re.split(r"(?m)^(// ==== [0-9]+[a-z]?_[a-z0-9_]+\.js ====)\n", body)
assert parts[0].strip() == "", repr(parts[0][:80])
for k in range(1, len(parts), 2):
    marker, code = parts[k], parts[k + 1]
    name = re.search(r"([0-9]+[a-z]?_[a-z0-9_]+\.js)", marker).group(1)
    (out / "src" / name).write_text(code, encoding="utf-8")
(out / "page_head.html").write_text(head, encoding="utf-8")
(out / "page_tail.html").write_text(tail, encoding="utf-8")
print("modules:", len(parts) // 2)
