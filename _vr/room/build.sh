#!/bin/bash
# builds the whole room again. ./build.sh [draft|fine]
set -e; cd "$(dirname "$0")"; PY=${PY:-python3}; export PYTHONDONTWRITEBYTECODE=1 ROOM_WORK=${ROOM_WORK:-/home/claude/work-room/bake/}; mkdir -p "$ROOM_WORK"; P="nice -n 15 $PY"
case "$1" in
  draft) A="res=1024 aa=1"; N="res=1024 aa=1"; L="res=512 spp=10"; I="res=512 spp=10";;
  fine) A="res=2048 aa=3"; N="res=2048 aa=2"; L="res=1536 spp=40"; I="res=1024 spp=24";;     # for a fast machine; never run in full so far
  *) A="res=2048 aa=2"; N="res=2048 aa=1"; L="res=1024 spp=14"; LS="res=1024 spp=16"; I="res=768 spp=12";;          # what is on the site
esac
$P bake.py geo
$P bake.py near A $A; $P bake.py shell A $A; $P bake.py near N $N
$P bake.py near Lc Lo $L; $P bake.py shell L0 L ${LS:-$L}; $P bake.py near Li $I
$P extras.py det pan env win
$P ship.py
