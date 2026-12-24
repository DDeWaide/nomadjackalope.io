#!/bin/bash
cd "$(dirname "$0")"; { cat src/00_shell.html; for f in 01_core 02_stage 03_effects 04_figures 05_props 05b_wreck 06_sound 07_game 07b_board 08_main; do echo "<script>"; cat src/$f.js; echo "</script>"; done; echo "</body>"; echo "</html>"; } > page/index.html; for f in src/*.js; do node --check $f || echo BAD $f; done; wc -c page/index.html
