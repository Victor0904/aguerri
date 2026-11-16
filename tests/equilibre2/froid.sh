#!/bin/sh
# sh tests/equilibre2/froid.sh <tag> [decalages="0 1 2"] : recherche à froid légère (400 évaluations, 8 graines, 1 essai : outil d'origine) pour 3, 4, 5 empl.
cd /home/claude/aguerri/jeu
TAG=$1; DECS=${2:-"0 1 2"}
for d in $DECS; do for nb in 3 4 5; do echo "$nb $d"; done; done | FROID=1 MODE=AG xargs -P2 -L1 sh -c 'node tests/equilibre2/opt.js $0 '$TAG'f$1 400 8 $1 100' > /tmp/froid_$TAG.log 2>&1
for d in $DECS; do echo "--- décalage $d"; node tests/equilibre2/resume.js ${TAG}f$d | grep -v "absentes"; done > /tmp/froid_$TAG.txt
echo FINI >> /tmp/froid_$TAG.txt
