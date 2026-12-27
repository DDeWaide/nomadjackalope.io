#!/bin/sh
# Bakes the whole store.   sh _shelflife/bake/store/all.sh [WORK]        only the geometry again (after a change of LAY or of shell.mjs / shop.mjs):  node build.mjs WORK && python3 floor.py WORK && node ktx.mjs WORK a ../../../shelflife/data/surf_a.ktx2
set -e; cd "$(dirname "$0")"; W=${1:-/tmp/store/surf}; D=../../../shelflife/data; PK=${FITOUT:-/home/claude/dl/x_fitout-assets-1.2.0/package}; mkdir -p $W ${W}_scan
node scan_dump.mjs $PK ${W}_scan; python3 surf.py $W ${W}_scan; python3 trim.py $W; python3 wear.py $W; python3 papers.py $W; node scans.mjs $PK $W; python3 -I scans.py $W
python3 dummies.py $W; node dummies.mjs $W; node build.mjs $W; python3 floor.py $W; nice -n 10 node ktx.mjs $W a $D/surf_a.ktx2; nice -n 10 node ktx.mjs $W n $D/surf_n.ktx2
