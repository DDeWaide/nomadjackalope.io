#!/bin/bash
cd "$(dirname "$0")"; { cat src/00_shell.html; for f in src/0[1-8]_*.js; do echo "<script>"; cat $f; echo "</script>"; done; echo "</body></html>"; } > index.html; wc -c index.html
