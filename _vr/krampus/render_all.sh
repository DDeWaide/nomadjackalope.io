#!/bin/bash
# Renders every side view that bake.py uses. About 95 minutes on 2 shared CPU cores. One view of the village at a time: with two views in one
# run Blender keeps both and needs more than 5 GB.
cd /home/claude/work-kn
P="nice -n 10 venv/bin/python"; mkdir -p out
$P rview.py village F:76:1:pos > out/q_villageF.log 2>&1
$P rview.py village L:44:12 > out/q_villageL.log 2>&1
$P rview.py village R:34:8 > out/q_villageR.log 2>&1
$P rview.py village T:26:6 > out/q_villageT.log 2>&1
for i in 0 1 2 3 4 5 6 7; do $P rview.py room$i F:88:1:pos L:32:8 R:32:8 > out/q_room$i.log 2>&1; $P rview.py roomb$i F:88:1:pos > out/q_roomb$i.log 2>&1; done
$P rview.py villageb F:76:1:pos > out/q_villageb.log 2>&1
$P rview.py villageb L:24:6 >> out/q_villageb.log 2>&1
$P leaf.py > out/q_leaf.log 2>&1 && venv/bin/python gen/leaf_pack.py
