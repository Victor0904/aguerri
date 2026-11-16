#!/bin/sh
# sh tests/equilibre2/cycle.sh <tag> [decalage] : ajuste les défauts (coefficients), puis mesure les réglés (recherche à chaud)
cd /home/claude/aguerri/jeu
OUT=$(node tests/equilibre2/fit_defauts.js 6 60 1 | tail -1)
node tests/equilibre2/appliquer_coefs.js "$OUT" > /dev/null
echo "$OUT" > /tmp/coefs_$1.txt
sh tests/equilibre2/lot.sh $1 ${2:-0} AG 1 1000
