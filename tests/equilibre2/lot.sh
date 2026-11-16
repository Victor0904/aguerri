#!/bin/sh
# sh tests/equilibre2/lot.sh <tag> [decalage] [mode=AG] [essais=3] [evals=1500] : recherche A (+G/B/S) pour 3, 4, 5 emplacements en parallèle, puis résumé
cd /home/claude/aguerri/jeu
TAG=$1; DEC=${2:-0}; MODE=${3:-AG}; ESS=${4:-3}; EV=${5:-1500}
for nb in 3 4 5; do echo $nb; done | ESSAIS=$ESS MODE=$MODE xargs -P2 -I{} node tests/equilibre2/opt.js {} $TAG $EV 10 $DEC 150 > /tmp/lot_$TAG.log 2>&1
node tests/equilibre2/resume.js $TAG > /tmp/lot_$TAG.txt
echo FINI >> /tmp/lot_$TAG.txt
