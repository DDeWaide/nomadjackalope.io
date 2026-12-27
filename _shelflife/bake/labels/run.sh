#!/bin/sh
# the whole way: sizes, places, pictures, pages, textures. LAB=/tmp/lab. needs fonts in $LAB/fonts/x (npm pack @fontsource/NAME, one folder each) and basis_universal's basisu in $LAB/bu/bin
# MORE=2 two more pages, LEVEL=0 quick textures, NOPLACE=1 leaves the game's data alone
cd "$(dirname "$0")"; : ${LAB:=/tmp/lab}; export LAB; O=../../../shelflife/data; L=${LEVEL:-1}
rm -f $LAB/page?.png $LAB/labels?.ktx2; node dump.mjs $LAB/cat.json && python3 layout.py && python3 bake.py || exit 1
for f in $LAB/page?.png; do n=$(basename $f .png | tr -d page); nice -n 5 $LAB/bu/bin/basisu -ktx2 -uastc -uastc_level $L -y_flip -mipmap -file $f -output_file $LAB/labels$n.ktx2 | grep -i "size\|error"; [ -s $LAB/labels$n.ktx2 ] || exit 1; done
[ -n "$NOPLACE" ] && exit 0
# the pictures for the thing in the hand
nice -n 5 python3 bake.py --hi | tail -2 && mkdir -p $O/hi && for f in $LAB/hi/*.webp; do cmp -s $f $O/hi/$(basename $f) || { cp $f $O/hi/.new && mv $O/hi/.new $O/hi/$(basename $f); }; done; sed -i 's/"hi":0/"hi":1/' $LAB/labels.json
for f in $LAB/labels?.ktx2; do cp $f $O/$(basename $f).new; done; cp $LAB/labels.json $O/labels.json.new
for f in $O/labels?.ktx2.new $O/labels.json.new; do mv $f ${f%.new}; done; rm -f $LAB/labels?.ktx2; echo placed
