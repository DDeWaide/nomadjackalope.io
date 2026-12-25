#!/bin/bash
# Makes a work folder to change the VR village in: ./setup.sh [FOLDER], default /home/claude/work-kn. Needs node and Python 3.13.
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); W=${1:-/home/claude/work-kn}; mkdir -p "$W"/{out,shots,site/vr/kn,krampus/src,krampus/v2/{gen,out,page}}
cp -r "$R"/_vr/krampus/{src,gen,dev,rview.py,leaf.py,vkn.py,views.json,render_all.sh,bake_all.sh} "$W"/; cp "$R"/vr/kn/* "$W"/site/vr/kn/
cp "$R"/_krampusnacht/gen/* "$W"/krampus/v2/gen/; cp "$W"/krampus/v2/gen/v1_core.js "$W"/krampus/src/01_core.js; sed -i "s#/home/claude/krampus/#$W/krampus/#g" "$W"/krampus/v2/gen/*
grep -rlE '/home/claude/(work-kn|nomadjackalope.io)' "$W"/{gen,dev,rview.py,leaf.py,render_all.sh,bake_all.sh} | xargs sed -i "s#/home/claude/nomadjackalope.io#$R#g; s#/home/claude/work-kn#$W#g"
(cd "$W"/krampus && npm init -y > /dev/null && npm i three@0.160.0 > /dev/null)
python3.13 -m venv "$W"/venv && "$W"/venv/bin/pip install -q bpy==5.3.1 numpy scipy numba opencv-python-headless OpenEXR pillow
cat "$W"/src/30_kn_*.js | sha1sum | cut -c1-40 > "$W"/dev/last_published.sha1 # so that publish.sh notices when someone has edited the joined file
cd "$W"/krampus/v2; node gen/village.js; cp out/village.json out/village_final.json; node gen/rooms.js; "$W"/venv/bin/python gen/noise.py
echo "ready: $W. Next: render_all.sh (only when a model changed), bake_all.sh, python3 dev/serve.py &, python3 dev/build_dev.py"
