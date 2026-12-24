#!/bin/bash
# puts the working state of the adapter and its data files into the repo
set -e
W=/home/claude/work-kn; R=/home/claude/nomadjackalope.io
cat $W/src/30_kn_*.js > /tmp/30_kn.js && node -e "
const fs=require('fs');const s=fs.readFileSync('/tmp/30_kn.js','utf8'); new Function('return async function(){'+s+'}');" && cp /tmp/30_kn.js $R/_vr/src/30_kn.js
mkdir -p $R/vr/kn && cp $W/site/vr/kn/* $R/vr/kn/ && ls -la $R/vr/kn | awk '{s+=$5} END {print "vr/kn bytes", s}'
