#!/bin/bash
# Lance tous les parcours avec une limite de temps ; affiche la dernière ligne utile de chacun.
cd "$(dirname "$0")/.."
for t in choix "fumee chambre,entrainement,tour,arene,guilde,competences,equipement,encheres,objectifs,lexique,classements,amis,profil,quetes,repos,reglages,persos" guide_ui bout_en_bout essai_sauvegarde creation_petit guilde_e2e ecrans_to encheres_ui mystere_ui combat_ui combat_anim competences_ui analyse_ui fin_analyse profil_ui images_e2e combat_quitter combat_vide combat_nouveau profondeurs_ui bestiaire_ui confort_ui musique revue_moi/robustesse; do
  set -- $t; nom=$1; shift
  f=tests/$nom.py; [ -f "$f" ] || { echo "ABSENT   $nom"; continue; }
  timeout 420 python3 $f "$@" > /tmp/t_$(basename $nom).txt 2>&1; code=$?
  err=$(grep -c -E "ÉCHEC|ECHEC|DÉFAUT |DES ÉCHECS|Traceback|EXC " /tmp/t_$(basename $nom).txt)
  errs=$(grep -E "^erreurs|erreurs console|erreurs \[" /tmp/t_$(basename $nom).txt | grep -v "\[\]" | head -2 | cut -c1-200)
  printf "%-8s %-16s code=%s signaux=%s %s | %s\n" "$([ $code -eq 0 ] && [ $err -eq 0 ] && [ -z "$errs" ] && echo OK || echo "À VOIR")" "$(basename $nom)" "$code" "$err" "$errs" "$(tail -1 /tmp/t_$(basename $nom).txt | cut -c1-110)"
done
