# Avancement seconde passe : règles et failles

Vérifié dans le code le 15/11 : node --check OK, build OK, horloge/mystere/encheres/objets/social OK. tests/tout.sh non relancé (consigne). Un essai antérieur a signalé « À VOIR ecrans_to code=1 » (écran tour, hors de mes fichiers, non rejoué).

1. Horloge : FAIT (AG.horloge, pardon 7 j une fois par 30 j, énergie/repos bornés, tests/horloge.js 7,4 M vérifications).
2. Sieste 1 h : FAIT. Énergie par durée 1..8 h : 5/12/20/30/42/56/75/100 ; Bien reposé dès 4 h (+5 %/h, max 40 %), un par jour.
3. PV boss de guilde : FAIT (personnage standard du rang ; tests/social.js).
4. Fragments : FAIT (unité fixe FRAG_U, niveau d'objet = étage).
5. Épreuves SS+ : FAIT. Niveaux [C5,B6,A7,S8,SS9,SSS10,SSSS12,SSSS+13], aide -1/-2/-4/-6 après 1/2/4/6 échecs. Mur d'épreuve niveau 7 : pire 10-11 j (jusqu'à SSS).
6. Or de haut rang : FAIT (5 reliques 20k..400k, +1,5 % chacune ; coût des sorts +20 %/niveau après 10).
7. Programme du jour : PARTIEL. Trois natures (étude/combat/repos) ; le meilleur choix varie (régulier: repos +3 % ; acharné/occasionnel: étude +1 à +3 %) mais l'écart reste de 3 à 5 % du total à 30 j.
8. Butin : FAIT, porté ou utile 59-77 % (acharné 38-40 %).
9. Compétences 11-20 dans la puissance, bots, boss : FAIT.
10. Social : FAIT (48 bots progressent, pas de plafond, >= 2 adversaires à portée sur 3).
11. Régression J9 : diagnostiquée, pas un bug de règles.
12. Fin de jeu 200 j : mesuré. Niveau 7 reste 53-80 j à S-SS (avant : 100+) ; SSSS+ non atteint en 200 j au niveau 7.
13. DEV.md : FAIT.
