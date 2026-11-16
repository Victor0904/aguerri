#!/bin/sh
cd /home/claude/aguerri/jeu/tests/revue_combat
while [ $(ls data/A_*.json 2>/dev/null | wc -l) -lt 36 ]; do sleep 5; done
sleep 3
(for nb in 5 4 3; do for c in guerrier assassin archer barde mage paladin; do echo "$c $nb"; done; done) | xargs -P2 -L1 node chercher_B.js >> data/logB.txt 2>&1
for n in 10 20 30 40 50 60 70 80 90 100; do echo $n; done | xargs -P2 -L1 node q5_boss.js >> data/logQ5.txt 2>&1
(for c in guerrier assassin archer barde mage paladin; do echo "$c 5"; done) | xargs -P2 -L1 node chercher_C.js >> data/logC.txt 2>&1
node q4_hasard.js > data/logQ4.txt 2>&1
node analyse1.js > data/logQ1.txt 2>&1
node q6_analyse.js > data/logQ6.txt 2>&1
(for c in guerrier assassin archer barde mage paladin; do echo "$c 5"; done) | xargs -P2 -L1 node chercher_D.js >> data/logD.txt 2>&1
echo FINI > data/PIPE_OK
