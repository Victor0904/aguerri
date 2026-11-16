#!/bin/bash
# lance la recherche A pour toutes les classes et emplacements : ./lancer_A.sh <tag> [niv=1] [evals=1200] [graine=1] [froid=0]
cd /home/claude/aguerri/jeu/tests/equilibre3
tag=$1; niv=${2:-1}; evals=${3:-1200}; graine=${4:-1}; froid=${5:-0}
for nb in 3 4 5; do for c in guerrier assassin archer barde mage paladin; do echo "$tag $c $nb $niv $evals $graine $froid"; done; done | xargs -P 2 -L 1 node opt3.js > data/log_$tag.txt 2>&1
echo FINI >> data/log_$tag.txt
