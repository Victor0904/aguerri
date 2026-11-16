# Journal d'équilibrage (equilibre2)

Protocole de mesure (tests/equilibre2/) :
- `opt.js <nb> <tag> [evals=400] [graines=8] [décalage=0] [nMat=100]` : recherche A (chaque classe contre le champ des défauts, `AG.analyse.chercher`), matrice A (nMat×2 combats par case, total 300), puis B (réponse au méta A), gain r50 (MODE=ABG), spécialisés (S, couverture). `décalage` change toutes les graines (recherche et évaluation) = graines neuves.
- `resume.js <tag>` : taux globaux, pire duel, duels >85 %, gain r50, couverture.
- `hasard.js [combats]` : largeur de hasard (méthode du relecteur : 25→75 % et 10→90 % sur 6 duels de défauts à 4 emplacements).
- Défauts : `node tests/equilibre.js classes 150 60,300,1000,2000 3,4,5`.

Sources de départ sauvegardées dans /home/claude/aguerri/base_avant/ (src, data).

## État de départ (mesuré, moteur d'origine)
- Défauts : 44,7 à 55,3 % global, pire duel 72,0 % (assassin>guerrier, total 1000, 5 empl.). 150 graines × 2 côtés par case.
- Classes optimisées (recherche A 400 évaluations × 8 graines, matrice 100 graines × 2 côtés) : 3 empl. 36-65 %, pire duel 86 % ; 4 empl. 8-74 %, pire 100 % (mage>paladin) ; 5 empl. 18-81 %, pire 99 % (assassin>paladin).
- Gain r50 (rapport de caractéristiques où le réglé A gagne 50 % contre le champ défaut) : 3 empl. 2,0 %, 4 empl. 3,7 %, 5 empl. 4,2 % ; moyenne 3,3 % (la mesure `equilibre_opt.js gain` donne 4,4 %).
- Couverture (A+B, 3 à 5 empl.) : 55/72.
- Hasard : largeur 25→75 % = 8,09 points de caractéristiques, 10→90 % = 16,87 (400 combats par point).

## Itération 1 : hasard (tirage lissé des critiques et des esquives, variance des dégâts)
- Mécanisme : critiques et esquives tirés par « distribution pseudo-aléatoire » (la chance monte à chaque échec depuis le dernier succès, constante C calée pour que la fréquence moyenne reste p), `R.LISSAGE = 1`. Même moyenne qu'un tirage indépendant, séries extrêmes bien plus rares. Variation des dégâts ±25 % → ±18 %.
- Résultat : largeur 25→75 % 8,09 → 6,46 (−20 %), 10→90 % 16,87 → 13,44 (−20 %). Critiques et déterminisme par graine conservés.
- Effet de bord : défauts 38,9-57,3 % global, pire duel 81,7 % (assassin>guerrier) : les classes à esquive/critique perdent ou gagnent à la baisse de variance -> les défauts seront rééquilibrés en fin de parcours (coefDeg/coefPv) une fois les compétences stabilisées.

## Méthode : bibliothèque de réglages (recherche « à chaud »)
La recherche A (400 évaluations, 1 essai) est très bruitée à 4-5 emplacements (le paladin tombe à 55 % ou monte à 98 % selon la graine de recherche ; mêmes compétences, mêmes valeurs). Pour comparer des moteurs, `opt.js` repart désormais des meilleurs réglages connus (data/biblio.json, alimentée par toutes les recherches précédentes, réévalués sur le moteur courant) et les affine. Cela donne un « meilleur réglage connu » qui ne régresse pas d'une itération à l'autre. `FROID=1` désactive ce mode (recherche à froid, comme l'outil d'origine). Les validations finales se font à froid avec graines neuves (décalage ≥ 1).

## Itération 2 : mécanismes (Sonné, anti-soin, vol de mana) et compétences mortes
- Sonné : un adversaire étourdi subit +30 % de dégâts (`R.SONNE`). Donne une valeur au « étourdir puis frapper » (coup de bouclier, foudre, marteau de justice, colère divine, charge brutale) et au cond. `etourdi`, que seul un joueur règle.
- Enflammé : −50 % de soins reçus (`R.ANTISOIN`), contre-jeu aux builds de soin pour guerrier (entaille ardente), archer (flèche enflammée), barde (chant ardent), mage (boule de feu, météore) ; le paladin se purge (lumière purificatrice).
- Vol de mana : siphon 12→8, vol d'énergie 10→7, harmonie volée 10→7 ; flèche de silence 3,5→2,5 s, dissonance 3→2,5 s.
- Compétences mortes revalorisées : coup de bouclier, écrasement, charge brutale, sacrifice de sang, rage croissante (guerrier) ; poudre aveuglante, danse des lames, frénésie (assassin) ; volée, tir de précision, flèche de silence, trait explosif (archer) ; complainte, chant ardent, finale flamboyante, ballade prolongée, dissonance (barde) ; boule de feu, barrière arcanique, déflagration, foudre (mage) ; égide réfléchissante (paladin).
- Premier essai de défenses plus fortes (+40 % boucliers/soins) : le paladin devient intouchable (100 % contre guerrier à 3 et 4 empl.) ; deuxième essai (+17 à 25 %) : conservé.
- Constat avec la bibliothèque : le paladin 3 empl. (marteau de justice + colère divine + égide) et le guerrier 4 empl. (coup de bouclier + sacrifice de sang) deviennent dominants après les revalorisations + Sonné ; l'assassin, l'archer et le mage sont en retrait en moyenne -> itération 3.

## Itérations 3 à 6 : valeurs des compétences, défauts, coefficients de classe
- Itérations successives de valeurs (liste dans le rapport final : brise-garde, frappe lourde, coup de bouclier, estocade, tir chargé, tir de précision, météore, blizzard, chatiment/verdict/sceau du paladin, etc.), chacune mesurée avec la bibliothèque (opt.js, MODE=ABGS) puis, pour les retenues, à froid avec graines neuves.
- Les réglages optimisés restent bruités : la recherche froide légère varie de 10 à 15 points de taux global d'une graine de recherche à l'autre pour un même moteur (voir « Méthode »). Les chiffres finaux sont donnés dans les deux régimes.
- Défauts : nouveaux outils `fit_defauts.js` (coefficients de classe coefDeg/coefPv, coût à zone morte 45–55 %), `fit_ordre_defauts.js` (composition et ordre des compétences par défaut, avec la règle « un consommateur de marque/gel/brisure ne passe pas avant son poseur »), écrits dans `DEFAUTS` de src/competences.js (`configParDefaut` les lit ; les ennemis de la tour et le joueur de référence utilisent la même fonction, donc restent cohérents).
- Défauts finaux : voir mesure dans le rapport (44,1 à 59,7 % global, pire duel 74 % ; la cible 44–57 n'est pas entièrement tenue : le paladin à 3 emplacements dépasse 57 % à trois totaux).

## Tour (objectif 6)
- Étalonnage : `etalonner_tour.js` vise désormais aussi la pire classe : plancher de 30 % de victoires à ×1 (caractéristiques de référence exactes) au prix d'un taux moyen relevé de 45 points au plus (PLAFOND). `tour_marge.js` compte les couples sous 15 % (avant : 30 couples sous 10 %).
- Murs : le rang était exigé dès le premier étage d'une section (étage 21, 31, 41, 51), si bien que le joueur attendait l'épreuve de rang à l'étage 20, 30, 40, 50 pendant 10 à 17 jours. `rangRequis` décale maintenant l'exigence de 8 étages (`DECAL_RANG`) : le joueur monte à la force de ses caractéristiques pendant qu'il prépare l'épreuve. Mur maximal (profil régulier niveau 7, 4 graines × 60 jours) : 19 -> 7 jours (pire graine 12). Niveau 11 : étage 50 au jour 26 contre 28 avant (pas plus rapide de plus de 20 %). Acharné niveau 11 : jour 20 contre 21.
- Texte `RG.debloque` (ecrans_base.js, interdit) code en dur « étages r*10+1 à r*10+10 » : à adapter (voir rapport).

## Mesures finales (moteur et tour finaux)
- Défauts (150 graines, totaux 60/300/1000/2000, 3/4/5 empl.) : 44,1 à 59,7 % global (cible 44-57 : non tenue, paladin 3 empl. à 56-60 % à trois totaux), pire duel 74 % (assassin>mage).
- Hasard, à défauts identiques : 25->75 % 10,70 -> 9,12 pts (-15 %), 10->90 % 21,18 -> 15,98 (-25 %). (Valeur absolue du départ : 8,09 avec les anciens défauts.)
- Optimisé, protocole chaud (bibliothèque + 1000 éval., graines neuves décalage 3, matrice 150×2) : A 4 empl. 40-61 % pire duel 71 % ; 3 empl. 28-81 %, 5 empl. 8-72 %, pire duels 94-100 % (paladin 5 empl. écrasé). Gain r50 : 6,2 / 7,1 / 8,8 % (moyenne 7,4 %). Couverture 71/72 (seul « écrasement » absent).
- Optimisé, protocole froid léger (400 éval., 8 graines, décalages 1 et 2) : matrices 10-82 %, pire duel 88-97 %, gain r50 4,2 et 5,1 %. La variance de la recherche froide domine.
- Conseils de la tour revalidés (150 graines) : 92 conseils×classes vérifiés sur 510 (94 au départ).
