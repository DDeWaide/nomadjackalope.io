#!/bin/bash
cd /home/claude/krampus/v2
while pgrep -f "render.py village 76" >/dev/null; do sleep 5; done
for i in 1 0 2 3 4 5 6 7; do [ -f out/done_$i ] || { nice -n 8 /home/claude/bl/bin/python gen/render.py room$i 88 6 -12 12 -6.7 8.3 > out/r$i.log 2>&1 && touch out/done_$i; }; done
echo ALLDONE
