#!/bin/bash
# copies the scripts and the adapter's parts into the repo folder _vr/krampus/
W=/home/claude/work-kn; K=/home/claude/nomadjackalope.io/_vr/krampus; mkdir -p $K/{src,gen,dev}
cp $W/src/30_kn_*.js $K/src/; cp $W/gen/{record.js,low.js,bake.py,peaks.py,leaf_pack.py} $K/gen/; cp $W/{rview.py,leaf.py,vkn.py,views.json,setup.sh,render_all.sh,bake_all.sh} $K/
cp $W/dev/{lab.py,serve.py,build_dev.py,publish.sh,bot.py,wreck.py,warm.py,point.py,most.py,spike.py,cmp.py,emu_kn.py,emu_fight.js,to_repo.sh} $K/dev/; cp $W/README.md $K/README.md; find $K -type f | sort
