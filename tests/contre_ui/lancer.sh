#!/bin/bash
cd /home/claude/aguerri/jeu/tests/contre_ui
G=$1; 
for e in neuf rangS; do for t in "390 844" "360 640"; do
 timeout 290 python3 -W ignore mesure.py $e $t $G > log_${e}_${t% *}_${G//,/_}.txt 2>&1 &
done; done; wait
