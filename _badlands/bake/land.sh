#!/bin/sh
# The land, from the public maps to what the page loads, in the order the steps need one another. About thirteen minutes; the first step fetches 660 MB once and keeps them
#   sh _badlands/bake/land.sh           then   python3 _badlands/build.py
set -e; cd "$(dirname "$0")/../.."; B=_badlands/bake
python3 $B/00_air.py fetch | grep -v kept || true
[ -f _badlands/data/far.npy ] || python3 $B/01_dem.py
for s in ${LAND:-00_air 02_relief 03_maps 05_erode 04_places 12_patches 12_water 12_trees 10_hare 11_spires}; do echo "== $s"; python3 $B/$s.py; done
