#!/bin/bash
cd /home/claude/aguerri/jeu/tests/contre_combat
for niv in 1 10; do for nb in 3 4 5; do for c in guerrier assassin archer barde mage paladin; do echo "$c $nb $niv"; done; done; done | xargs -P 2 -L 1 bash -c 'node phA.js $0 $1 $2' > data/runA.log 2>&1
echo FINI >> data/runA.log
