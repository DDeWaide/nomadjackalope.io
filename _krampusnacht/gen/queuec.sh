#!/bin/bash
cd /home/claude/krampus/v2
while [ ! -f out/bdone_7 ]; do sleep 5; done
P=/home/claude/bl/bin/python
for i in 0 1 2 3; do [ -f out/cdone_v$i ] || { KBOX=/home/claude/krampus/v2/out/villageb_box.json:$i $P gen/render.py villagec_$i 54 12 -26 26 -13.5 19.5 > out/vc$i.log 2>&1 && touch out/cdone_v$i; }; done
for r in 0 2 3 4 6 7; do for i in 0 1; do [ -f out/roomc${r}_$i.json ] && [ ! -f out/cdone_$r$i ] && { KBOX=/home/claude/krampus/v2/out/roomb${r}_box.json:$i $P gen/render.py roomc${r}_$i 88 10 -12 12 -6.7 8.3 > out/rc$r$i.log 2>&1 && touch out/cdone_$r$i; }; done; done
echo ALLDONE
