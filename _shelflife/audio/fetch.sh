#!/bin/bash
# Gets the recordings that sounds.py and music.py use:   bash _shelflife/audio/fetch.sh DIR      (about 4 GB, all of it CC0; the licences are in each collection)
set -e; mkdir -p "$1"; cd "$1"; export GIT_LFS_SKIP_SMUDGE=1
get() { d=$2; [ -d "$d" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$1.git" "$d"; shift 2; (cd "$d"; git sparse-checkout set --no-cone "$@"; git checkout -q); }
[ -d esc ] || git clone -q --depth 1 https://github.com/karolpiczak/ESC-50.git esc
get RezAIT00/rezsfx rezsfx '/packs/field/' '/packs/game/' '/tools/field/' '/SOURCES.md'
get Robj1925/free-sfx-library free-sfx-library '/LICENSE*' '/licenses/lavender-cc0-sounds/' '/sounds/lavender-cc0-sounds/BB_Retail*/' '/sounds/lavender-cc0-sounds/bb - *' '/sounds/lavender-cc0-sounds/Micro Pack*'
get EternityForest/Free-SFX Free-SFX '/Freesound/' '/Owlish/' '/LICENSE'
for n in "" -2 -3 -6 -8 -9 -10 -11 -12; do get "zuujis-cc0/opengameart-sound-effect$n" "opengameart-sound-effect$n" '/README.md' '/LICENSE' '/chips-bag-sounds/' '/general-household-sound-effects/' '/glass-bottle-open-close/' '/light-switch*/' '/teapot-sounds/' '/crunch-sounds-*/' '/sick-noises/' '/7-eating-crunches/' '/shovel-sound/' '/sow-seeds/' '/digging-underground/' '/various-paper-sound-effects/' '/tree-creaking/' '/scissors/' '/amb-morning*/' '/sound-effects-pack/' '/liquid-bottle-drink-set/' '/squeaky-rat/' '/8-wet-squish-slurp-impacts/' '/mouse-imitation/' '/heartbeat-sounds/' '/break-pumpkin/' '/steam-release-sounds/' '/spring-sounds/' '/dripping-water-loop/' '/creaky-door*/' '/iron-door/' '/cat-purr-meow/' '/crunchy-bite/'; done
get sgossner/VSCO-2-CE vsco '/Strings/Harp/' '/Strings/Cello Section/susvib/' '/Strings/Viola Section/susvib/' '/Strings/Violin Section/susVib/' '/Strings/Solo Contrabass/SusVib/' '/Strings/Cello Section/trem/' '/Woodwinds/Flute/expvib/' '/Woodwinds/Clarinet/susLong/' '/Keys/Upright Piano/' '/Percussion/Glock/' '/Percussion/Marimba/' '/Percussion/Timpani/'
