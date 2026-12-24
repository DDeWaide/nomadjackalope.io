#!/bin/bash
# Puts the adapter and its data files into the repo: _vr/src/30_kn.js and vr/kn/. Everything is written under a temporary name first and
# renamed at the end. Refuses when 30_kn.js in the repo was changed by hand since the last time: bring that change into src/ first.
set -e
W=/home/claude/work-kn; R=/home/claude/nomadjackalope.io; A=$R/_vr/src/30_kn.js; L=$W/dev/last_published.sha1
D=$(cat $W/src/30_kn_*.js | grep -oE 'function [A-Za-z_][A-Za-z0-9_]*' | sort | uniq -d); [ -z "$D" ] || { echo "declared twice: $D"; exit 1; }
cat $W/src/30_kn_*.js > $W/dev/30_kn.js.tmp; node -e "new Function('return async function(){'+require('fs').readFileSync('$W/dev/30_kn.js.tmp','utf8')+'}')"
H=$(sha1sum < $A | cut -c1-40); N=$(sha1sum < $W/dev/30_kn.js.tmp | cut -c1-40)
if [ "$H" != "$N" ] && [ "$H" != "$(cat $L 2>/dev/null)" ] && [ "$1" != "--over" ]; then echo "30_kn.js in the repo was changed by someone else. Bring the change into src/, then run this again (or --over)."; diff <(tr ';' '\n' < $W/dev/30_kn.js.tmp) <(tr ';' '\n' < $A) | head -20; exit 1; fi
mkdir -p $R/vr/kn; for f in $W/site/vr/kn/*; do b=$(basename $f); cmp -s $f $R/vr/kn/$b || cp $f $R/vr/kn/.$b.tmp; done; cp $W/dev/30_kn.js.tmp $A.tmp
for f in $R/vr/kn/.*.tmp; do [ -e "$f" ] || continue; b=$(basename "$f" .tmp); mv "$f" "$R/vr/kn/${b#.}"; echo "new: ${b#.}"; done; mv $A.tmp $A; echo "$N" > $L
ls -la $R/vr/kn | awk '{s+=$5} END {print "vr/kn bytes", s}'
