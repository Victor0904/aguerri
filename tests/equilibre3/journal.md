# Journal d'équilibrage (equilibre3)

Outils (tests/equilibre3/) : `lib3.js` (matrices, durées ; variables d'essai `RJ` pour R.* et `COEFS` pour les coefficients de classe), `quick.js` (matrices des réglages A du contre-visiteur, niveaux 1 et 10),
`opt3.js` + `lancer_A.sh` (recherche A : chaque classe contre le champ des défauts, à chaud), `mat3.js` (A contre A, durées, temps limite), `fit_A.js` (ajustement des coefficients de classe par emplacements sur la matrice A),
`niveaux.js` (défauts aux niveaux 1, 10, 20), `stall.js` (blocage par le soin), `hasard3.js` (protocole q4 de la contre-visite), `gain3.js` (gain r50), `conseils3.js` / `verif_conseils3.js` (conseils de boss).
Les sources d'avant sont dans /tmp/base (copie faite au début) ; protocole « avant » = mêmes scripts lancés sur cette copie.

## État de départ (moteur avant ce lot)
- Défauts (150 graines, 3/4/5 empl., totaux 60/300/1000/2000) : 44,1–59,7 % global, pire duel 74 % (assassin>mage).
- Réglages A du contre-visiteur rejoués : niv. 1 durée moy 18,7/14,8/15,2 s, 3,8 % (4 empl.) et 6,7 % (5 empl.) des combats < 5 s, minimum 1,1 s ; niv. 10 jusqu'à 40,5 % < 5 s.
- Blocage : paladin tout soins/boucliers contre guerrier 100 % au temps limite, contre assassin 46 %, miroir 100 %.
- Niveaux (défauts, total 600) : niv. 10 classes 26–74 %, pire duel 94 % ; niv. 20 classes 24–88 %, pire duel 100 %.
- Hasard (q4) : à l'envers 41,1 %, largeur 25->75 % 7,76 pts ; (equilibre2/hasard.js) 9,12 pts.

## Itération 1 : amortisseur (GARDÉE)
Plafond de perte de vie : sur 3 s glissantes, nul ne perd plus de 45 % de sa vie maximale (le surplus est absorbé ; le journal le dit une fois par rafale). Deux fenêtres de 3 s ne peuvent pas totaliser 100 % : aucun combat ne finit avant 6 s (en pratique plus de 7,5 s). Les ripostes, épines et brûlures passent par le même plafond. Essais de 35 % / 30 % / 25 % : les durées minimales montent (10–12 s) mais les classes à rafale s'effondrent (0 % global) sans nouvelle recherche ; 45 % retenu.
Résultat : < 6 s : 0 sur ~16 000 combats par matrice (avant 3,8–8,8 %).

## Itération 2 : épuisement (GARDÉE)
Après USURE_DEBUT secondes, dégâts +USURE_DEGATS/s et soins/boucliers −USURE_SOINS/s, des deux côtés. 45 s / 4 % / 3 % : cassait le blocage contre le guerrier mais le miroir paladin tout-soins restait à 64–76 % de temps limite ; 35 s / 8 % / 5 % : 0 % mais trop tôt (combats normaux jusqu'à 50 s touchés) ; 40 s / 6 % / 4 % retenu : paladin tout soins contre chaque classe et en miroir, niveaux 1/10/20 : 0 % de temps limite (avant 100 %). Mannequin exclu.
Au temps limite (90 s, désormais théorique) le vainqueur est celui qui a gardé la plus grande part de sa vie ; égalité : plus de dégâts infligés, puis tirage. Juste parce que l'épuisement est symétrique et que les soins sont éteints vers 65 s.

## Itération 3 : niveaux de compétence (GARDÉE)
Cause du dérapage : toutes les valeurs d'une compétence montaient de 5 %/niveau, pas la vie ni les coups de base, donc les classes riches en compétences et les bonus de chance (esquive, critique) s'envolaient (niv. 10 : 26–74 %, niv. 20 : 24–88 %).
Correctif : (a) croissance unique plus petite (R.NIV = 0,017/niveau pour dégâts, soins, boucliers, bonus et malus en %) ; (b) la progression moyenne des compétences équipées (maîtrise G) est reportée sur la vie et les coups de base, donc à niveaux égaux l'équilibre est celui du niveau 1 ; (c) critique/esquive/précision (points de chance) montent plus lentement (R.NIV_POINTS = 0,006), car leur effet est plus que proportionnel : avec NIV_POINTS = NIV, l'assassin gagnait 10 points au niv. 20.
Mesure (défauts, total 600, 150 graines) : niv. 1 : 42–60 %, pire duel 80 % ; niv. 10 : 43–58 %, pire 76 % ; niv. 20 : 42–59 %, pire 77 %.

## Itération 4 : hasard (GARDÉE)
Esquive partielle (une esquive laisse passer 50 % des dégâts, sans critique ; les effets de la compétence s'appliquent) et critique ×2,0 au lieu de ×2,2 (R.EFFLEURE, R.CRIT_MULT). Protocole q4 (200 graines × 2, 6 duels + 15 paires) : largeur 25->75 % 7,78 -> 6,03 pts (−22 %), 10->90 % 15,56 -> 12,05 ; « à l'envers » 40,3 % -> 23,1 %.
Essais : EFFLEURE 0,4 seul : 6,99 ; 0,5 + CRIT 1,9 : 5,80 ; 0,5 + CRIT 1,7 : 5,21 (trop déterministe : les duels à 100 % se multiplient). Contrepartie : moins de hasard rend les écarts de puissance plus décisifs (un écart de 12 % de puissance fait passer de 25 à 75 %).

## Itération 5 : coefficients de classe par nombre d'emplacements (GARDÉE)
CLASSES[c].coefs = { 3: [dégâts, vie], 4: [...], 5: [...] } (nombre de compétences équipées, 3 à 5 ; coefDeg/coefPv restent le repli). Ajustés par fit_A.js sur la matrice A contre A (recherche à chaud 800–1000 évaluations par classe et emplacement, 100 graines par case) : un pas η=0,6 oscillait (archer 13 % -> 83 %), η=0,2 puis 0,15 converge : classes 43–60 % sur les itérations 2 à 7 (départ 10–97 %).
Constat : même à globaux plats, 13 à 16 duels sur 45 restent ≥ 75 % (bruit de la recherche ± 15 points d'une itération à l'autre, et structure pierre-feuille-ciseaux : paladin et mage/barde, riposte de fer contre l'ouverture de l'assassin, ouverture marteau de justice + colère divine). Essai mana (MANA0 90, REGEN0 3,6) : 17–23 duels ≥ 75 %, pas mieux : ANNULÉ. Valeurs écrites dans src/combat.js (coefs_fit3.json, itération 7).

## Itération 6 : défauts contre réglages A (GARDÉE, compromis)
Les coefficients de l'itération 5 (équilibre A) cassaient les défauts (5,9–85,8 %) ; fit_ordre_defauts.js (composition/ordre, 2 tours) ne suffit pas (20–77 %). fit_joint.js : descente de coordonnées sur les 36 coefficients, coût = défauts (priorité, totaux 60/300/1000/2000, 3/4/5 empl.) + 0,1 à 0,5 × coût A sur les réglages A gelés (A3_fit3). Après 3 passes : défauts 45,8–55,5 % global, pire duel 78,0 % (150 graines, base de equilibre.js classes) ; le coût A gelé monte légèrement (0,27 -> 0,53) : l'équilibre des réglages optimisés est le prix de la contrainte stricte sur les défauts. Valeurs dans src/combat.js (data/coefs_joint.json), compositions par défaut réécrites dans src/competences.js.

Mesure A contre A avec les coefficients finals (tag fin1, recherche chaude 1500, matrice 200 graines, base 41000000) : classes 5 à 89 % globaux, pire duel 100 %, 21 duels > 80 %, 27 duels >= 75 %, moins de 6 s : 0 %, temps limite : 0 %. Objectif 2 NON atteint : la recherche A exploite des réglages hors défauts (archer/assassin contre barde à 5 emplacements, mage à 3). Le compromis retenu privilégie les défauts (objectif 4) ; une nouvelle itération des coefficients A casserait les défauts.

## Tour (dernier chantier)
- etalonner_tour.js 100 ecrire, PLANCHER 0,25 / PLAFOND +5 pts (l'ancien plancher 36 % forçait la moyenne à 0,90 à 1,00 à cause de l'écart entre classes de 0,2 à 1,00 contre l'ennemi de la tour). Résultat GARDÉ : étages ordinaires 0,85 à 0,92 (cible 0,85), boss 0,72 (étage 10) ; écart entre classes inchangé (limite : ennemis génériques).
- Conseils de boss : conseils3.js 1500 évaluations / 300 graines, seuil 8 pts : 38 conseils précis sur 60 (boss x classe) écrits dans src/tour.js (ecrire_precis.js). Conseil général supprimé pour les boss (3 baisses mesurées : archer 100, barde 50, barde 90). verif_conseils3.js 200 graines : 0 baisse, gain moyen +21,2 pts, 36 hausses > 8 pts.
- CONSEILS_OK régénéré (conseils_tour.js 60 ecrire) : 91 sur 510.
- Simulation de progression (contre_gestion/campagne.js regulier 7, 8 graines, 200 jours) : avant, murs de 13 à 42 jours à l'étage 30 à 50 ; après, étages 62 à 76 : murs de 9 à 17 jours ; murs de 28 à 81 jours à l'étage 78 et 80 causés par l'épreuve de rang SSSS / SSSS+ (mini-jeux niveau 7), hors périmètre combat. Objectif 7 (mur <= 8 jours) NON atteint.
- tour_marge.js : x1 (joueur équilibré sans équipement) moyenne 0,33, 254 couples sous 15 % (avant 0,68 / 1) ; x1,15 moyenne 0,96, 1 couple. Le joueur de référence (30/10, +10 %) est calibré à 85 %.
