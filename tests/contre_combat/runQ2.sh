#!/bin/bash
cd /home/claude/aguerri/jeu/tests/contre_combat
while ! grep -q FINI data/runA.log; do sleep 10; done
node q1.js > data/q1.log 2>&1 &
for niv in 1 10; do for nb in 3 4 5; do echo "$nb $niv"; done; done | xargs -P 2 -L 1 bash -c 'node q2.js $0 $1' > data/runQ2.log 2>&1
echo FINI >> data/runQ2.log
