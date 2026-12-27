#!/bin/sh
# the whole way: sizes, places, pictures, pages, textures. LAB=/tmp/lab. needs fonts in $LAB/fonts/x (npm pack @fontsource/NAME, one folder each) and basis_universal's basisu in $LAB/bu/bin
cd "$(dirname "$0")"; : ${LAB:=/tmp/lab}; export LAB; O=../../../shelflife/data; L=${LEVEL:-1}
node dump.mjs $LAB/cat.json && python3 layout.py && python3 bake.py || exit 1
for n in 0 1 2; do nice -n 5 $LAB/bu/bin/basisu -ktx2 -uastc -uastc_level $L $RDO -y_flip -mipmap -file $LAB/page$n.png -output_file $LAB/labels$n.ktx2 | grep size; done
mv $LAB/labels0.ktx2 $LAB/labels1.ktx2 $LAB/labels2.ktx2 $O/ && cp $LAB/labels.json $O/labels.json && echo placed
