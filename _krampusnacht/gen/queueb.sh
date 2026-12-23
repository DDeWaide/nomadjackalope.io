#!/bin/bash
cd /home/claude/krampus/v2
[ -f out/bdone_v ] || { nice -n 5 /home/claude/bl/bin/python gen/render.py villageb 54 10 -26 26 -13.5 19.5 > out/vb.log 2>&1 && touch out/bdone_v; }
for i in 1 0 2 3 4 5 6 7; do [ -f out/bdone_$i ] || { nice -n 5 /home/claude/bl/bin/python gen/render.py roomb$i 88 6 -12 12 -6.7 8.3 > out/rb$i.log 2>&1 && touch out/bdone_$i; }; done
echo ALLDONE
