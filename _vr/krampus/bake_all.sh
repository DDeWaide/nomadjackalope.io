#!/bin/bash
# Light shapes and pages for all places, then the mountains. About 6 minutes. Writes site/vr/kn/
cd /home/claude/work-kn
for i in 0 1 2 3 4 5 6 7; do node --max-old-space-size=6000 gen/low.js room$i && RHO=60 venv/bin/python gen/bake.py room$i > out/bake_room$i.log 2>&1 && echo "room$i ok" || echo "room$i FAILED, see out/bake_room$i.log"; done
node --max-old-space-size=9000 gen/low.js village && RHO=38 venv/bin/python gen/bake.py village > out/bake_village.log 2>&1 && echo "village ok" || echo "village FAILED, see out/bake_village.log"
venv/bin/python gen/peaks.py | tail -1
