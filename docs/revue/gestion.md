# Aguerri : revue critique de la gestion du jeu

Périmètre : progression, boucle quotidienne, économie, équipement, social simulé, rangs, rétention. Aucune modification du code du jeu. Scripts et résultats dans `jeu/tests/revue_gestion/` (`campagne.js`, `sim.js`, `exp_*.js`, `resultats/campagne.json`).

## 1. Verdict en cinq lignes

1. Le jeu est vite lisible et agréable les 3 à 7 premiers jours (rang C en 3 à 7 jours, étage 10 en 3 à 5 jours), puis la progression visible dépend presque uniquement du niveau moyen aux mini-jeux : un joueur moyen (niveau 7) bute sur des murs de 13 à 28 jours, un bon joueur (niveau 11) n'en a presque pas.
2. La boucle quotidienne n'offre quasiment aucun choix : l'énergie ne revient que par le sommeil et le plafond de stats est 40 × niveau de mini-jeu, donc « s'entraîner équilibré, puis grimper la tour » est l'optimum dominant. Revenir plusieurs fois par jour n'apporte rien tant qu'on ne dort pas.
3. L'économie est saine (pas de fabrique d'or) mais plate : l'or finit en sorts et achats de boutique, la forge n'est jamais rentable, 75 % du butin n'est jamais porté, et l'or n'est un but dans aucun palier.
4. Le social est un décor : les 48 personnages sont statiques (rien ne change en 40 jours simulés), le joueur est 2e à 15e au classement à J60 sans jamais être inquiété, la guilde ne donne qu'un bonus de +6 à +10 % et un boss hebdomadaire sans enjeu.
5. Le jeu ne tient pas 8 semaines : les joueurs de niveau 11 atteignent SS vers J42 à J53 et n'ont plus d'objectif moyen terme ; la fin (étage 100, SSSS+) n'est atteinte en 300 jours que par un joueur expert (niveau 14).

## 2. Hypothèses de simulation (à lire avant les chiffres)

- Les règles sont les vraies : les fichiers `src/` sont chargés dans Node, l'horloge est simulée (reset du jour à 4 h), `AG.combat.simuler` est le vrai combat. Rien n'est réimplémenté sauf la politique du joueur.
- Profils : occasionnel = 10 min/jour, 1 visite ; régulier = 3 visites/jour, dort la nuit, 15 à 19 min/jour ; acharné = 18 séances/jour, optimise (arène, enchères, quêtes, boss de guilde), 36 à 46 min/jour.
- Niveau aux mini-jeux : tirage normal 7 ± 2 (moyen) ou 11 ± 2 (bon), 9 graines par cas, valeurs données = médianes. Le simulateur ne modélise pas la fatigue, l'ennui, ni l'apprentissage (sauf test à part « +0,04 niveau/jour »).
- Durées supposées par action (séance 85 s, combat 30 s, arène 35 s, boutique 25 s...). Le temps de jeu est donc une estimation à ±30 %.
- Politique d'équipement : le joueur porte le meilleur objet, achète en boutique sous un seuil de rentabilité, forge uniquement si le gain est ≥ 3. Un humain ferait mieux ou pire ; l'ordre d'entraînement « glouton » (la stat la plus basse d'abord) est supposé.
- Les « points équivalents » (valeur en stats d'un achat) sont estimés par bissection sur le taux de victoire contre des étages de tour (250 graines x 3 étages) : bruités à ±10 %.
- Bots : lus tels que le jeu les génère. Le classement est celui de la session simulée.
- Le « fini » est défini par étage 100 et rang SSSS+. Les 300 jours d'horizon n'ont que 3 graines : ordre de grandeur seulement.

Légende : MESURÉ = sorti des simulations ; OPINION = jugement de concepteur.

## 3. Progression des trois profils (MESURÉ)

### 3.1 Jours pour atteindre les jalons (médiane)

| Profil / niveau | Rang C | Rang B | Rang A | Rang S | Étage 10 | Étage 30 | Étage 50 | Étage 100 |
|---|---|---|---|---|---|---|---|---|
| Occasionnel 7 | J7 | J16 | J43 | J57 (1 cas sur 9) | J5 | J25 | jamais | jamais |
| Occasionnel 11 | J5 | J11 | J21 | J33 | J4 | J17 | J43 | jamais |
| Régulier 7 | J5 | J11 | J36 | J48 (2 cas) | J4 | J19 | J52 (2 cas) | jamais |
| Régulier 11 | J3 | J7 | J15 | J25 | J3 | J13 | J34 | jamais |
| Acharné 7 | J4 | J8 | J17 | J38 | J3 | J12 | J40 | jamais |
| Acharné 11 | J3 | J5 | J10 | J18 | J2 | J8 | J22 | jamais |

SS : occasionnel 11 J53, régulier 11 J42, acharné 11 J28 ; jamais en 60 jours pour les autres. SSS : acharné 11 vers J50.

### 3.2 Occasionnel (10 min/jour), niveau 7 puis 11

| Jour | Total 7 | Rang | Étage | Puissance | Total 11 | Rang | Étage | Puissance |
|---|---|---|---|---|---|---|---|---|
| 1 | 38 | D | 4 | 50 | 45 | D | 2 | 56 |
| 3 | 62 | D | 8 | 85 | 80 | D | 8 | 107 |
| 7 | 102 | C | 12 | 145 | 144 | C | 17 | 196 |
| 14 | 178 | C | 20 | 259 | 250 | B | 27 | 392 |
| 28 | 318 | B | 30 | 540 | 471 | A | 40 | 825 |
| 42 | 420 | B | 30 | 753 | 669 | S | 49 | 1 295 |
| 60 | 563 | A | 40 | 1 091 | 904 | SS | 59 | 1 899 |

Cumul 60 j (niv. 7 / niv. 11) : 280 / 296 séances, 170 / 169 combats de tour, 42 / 44 combats d'arène, 10,1 h / 10,2 h de jeu. Or gagné : 68 k / 90 k.

### 3.3 Régulier (3 visites, dort la nuit, 15 à 19 min/jour)

| Jour | Total 7 | Rang | Étage | Puissance | Total 11 | Rang | Étage | Puissance |
|---|---|---|---|---|---|---|---|---|
| 1 | 41 | D | 4 | 55 | 46 | D | 4 | 62 |
| 3 | 70 | D | 8 | 98 | 92 | C | 10 | 126 |
| 7 | 131 | C | 16 | 183 | 181 | B | 20 | 274 |
| 14 | 225 | B | 26 | 371 | 325 | B | 30 | 526 |
| 28 | 399 | B | 30 | 688 | 592 | S | 46 | 1 141 |
| 42 | 555 | A | 40 | 1 045 | 828 | SS | 55 | 1 699 |
| 60 | 722 | A | 40 | 1 407 | 1 097 | SS | 60 | 2 421 |

Cumul 60 j : 432 séances, 186 à 190 combats de tour, 146 à 150 combats d'arène, 15,6 à 16,2 h. Or gagné : 86 k / 127 k.

### 3.4 Acharné (18 séances/jour, 36 à 46 min/jour)

| Jour | Total 7 | Rang | Étage | Puissance | Total 11 | Rang | Étage | Puissance |
|---|---|---|---|---|---|---|---|---|
| 1 | 46 | D | 6 | 66 | 56 | D | 6 | 76 |
| 3 | 88 | D | 10 | 132 | 119 | C | 16 | 171 |
| 7 | 170 | C | 20 | 260 | 245 | B | 28 | 393 |
| 14 | 300 | B | 30 | 510 | 451 | A | 40 | 802 |
| 28 | 534 | A | 40 | 999 | 809 | SS | 58 | 1 715 |
| 42 | 725 | S | 50 | 1 599 | 1 119 | SS | 60 | 2 491 |
| 60 | 932 | S | 50 | 2 083 | 1 439 | SSS | 70 | 3 358 |

Cumul 60 j : 1 080 séances, 269 à 277 combats de tour, 260 à 269 d'arène, 38 à 41 h. Or gagné : 236 k / 359 k.

### 3.5 Constats sur les courbes

MESURÉ
- Le départ est très rapide : 38 à 56 points de stats le jour 1, rang C en 3 à 7 jours. Le facteur 2,2 entre l'occasionnel et l'acharné au jour 60 (563 contre 932 à niveau 7) montre que 4 fois plus de temps ne donne que 1,7 fois plus de stats : le plafond 40 × niveau borne tout le monde.
- Le niveau aux mini-jeux compte plus que le temps : l'occasionnel de niveau 11 (904 à J60) dépasse le régulier de niveau 7 (722) qui joue 60 % de temps en plus.
- Murs (jours consécutifs sans nouvel étage, cause « rang », c'est-à-dire épreuve non réussie) : occasionnel 7 : 9 à 15 jours vers l'étage 30 puis 13 à 15 jours vers l'étage 40 ; régulier 7 : 15 à 28 jours à l'étage 30 puis 22 à 28 jours à l'étage 40 ; acharné 7 : 13 à 27 jours à l'étage 40, 11 à 26 jours à l'étage 50. Même les bons joueurs ont 7 à 18 jours de blocage aux étages 50, 60 et 70.
- Les murs viennent de la barrière de rang (étages 30, 40, 50, 60, 70), pas de la puissance : les murs de puissance durent 4 jours.
- Passages trop rapides : de J1 à J7, un joueur de niveau 11 passe D, C, B (régulier) ; l'acharné de niveau 11 est déjà rang A au jour 10.
- Jeu « fini » (horizon 300 jours, 3 graines) : régulier 7 = rang S à J75, jamais SS, étage 50 à J300 ; régulier 11 = SSS à J64, étage 70 à J300, jamais SSSS ; acharné 11 = SSSS à J140, étage 80 ; seul l'expert (niveau 14 ± 1,5) atteint SSSS+ (régulier J111, acharné J65) et l'étage 100 (J114 régulier, J67 acharné). L'ajout d'un apprentissage de +0,04 niveau/jour décale ces dates d'environ un tiers.

## 4. Boucle quotidienne

### 4.1 Ce que permettent 10 minutes (MESURÉ)

- 5 séances d'entraînement, 2 à 4 combats de tour, 0 à 2 combats d'arène en moyenne : 10 minutes remplissent l'énergie de 100 (séance 10, combat 5), pas plus.
- Comme l'énergie ne revient que pendant le sommeil (12,5 par heure, plafond 100), une session de 10 minutes épuise la journée. Le régulier (3 visites) et l'occasionnel (1 visite) ont presque la même progression de stats par séance : régulier 7 = 432 séances contre 280, mais cela vient du bonus de repos et d'un niveau d'énergie rechargé après chaque nuit, pas du nombre de visites.
- L'acharné fait 18 séances/jour parce qu'il s'endort plusieurs fois (siestes d'une heure) : l'astuce est efficace mais n'est annoncée nulle part (OPINION : c'est un contournement du système plutôt qu'une mécanique voulue).

### 4.2 Choix d'optimisation (OPINION appuyée sur la simulation)

- Découpage des journées 100 / 50 / 25 / 10 / 1 % : très lisible, mais le seul choix réel est « quel mini-jeu ». Le gain est `0,2 × (niveau + 0,5·prog − stat/40)` : il pousse mécaniquement à entraîner la stat la plus basse. L'ordre « glouton » est donc dominant et le build équilibré bat le build spécialisé en combat (prérequis qui pénalisent la spécialisation).
- Les seuls vrais arbitrages (or contre énergie : rejouer l'étage boss ou l'arène) ne se posent qu'à l'acharné.
- Le repos réel de 1 à 8 h : plaisir pour le joueur qui dort (bonus de repos 5 % par heure jusqu'à 40 %, énergie rechargée) ; punition pour celui qui joue en soirée (2 h d'attente = 25 d'énergie). Comme une sieste d'une heure suffit pour retenter une épreuve, la contrainte est contournable à coût quasi nul : ce n'est ni un plaisir ni un vrai coût (OPINION).

### 4.3 Raisons de revenir (OPINION)

- Plusieurs fois par jour : peu, puisque l'énergie ne revient pas. Les quêtes quotidiennes (21 % de l'or de l'occasionnel) et la boutique donnent des raisons de passer, pas de rester.
- Demain : correct (bonus de repos, quêtes, reset à 4 h, guilde hebdomadaire), mais sans série ni récompense croissante.
- Absence de 3 jours (MESURÉ, `variantes.js`, absence à partir du J20, total de stats au J30 : occasionnel 332 contre 300, régulier 412 contre 382, acharné 560 contre 512). Aucune stat n'est perdue : l'absence coûte environ 3 jours de progression (-8 à -10 %), et 7 jours coûtent -20 à -23 %. Retour sans punition, mais sans accueil ni rattrapage (OPINION : un cadeau de retour serait bienvenu).
- Variantes de jeu (MESURÉ, total à J30, régulier niveau 7, référence 409) : stat au hasard 351 (-14 %) ; seulement les 2 stats de classe 200 (-51 %) ; que du combat 30 ; pas de bonus de repos 313 (-23 %) ; sans guilde 365 (-11 %). Occasionnel : 5 min/jour 124 contre 322 à 10 min et 456 à 20 min. L'écart entre bon et mauvais choix d'entraînement est donc réel (le choix de stats a un effet), mais l'optimum glouton reste évident.

## 5. Économie de l'or

### 5.1 Sources et puits à 60 jours (MESURÉ, régulier)

| | Niveau 7 | Niveau 11 |
|---|---|---|
| Rejeu du boss de tour | 30,4 k (35 %) | 34,3 k (27 %) |
| Quêtes | 17,7 k (21 %) | 21,5 k (17 %) |
| Première victoire de tour | 9,9 k (12 %) | 19,1 k (15 %) |
| Vente en boutique | 12,3 k (14 %) | 27,7 k (22 %) |
| Guilde (bilan hebdo) | 7,5 k (9 %) | 7,9 k (6 %) |
| Arène (victoires + saison) | 5,3 k (7 %) | 7,8 k (7 %) |
| Prime de rang | 2,6 k (3 %) | 8,9 k (7 %) |
| Total gagné | 85,8 k | 127,1 k |
| Puits : sorts | 32,8 k | 38,4 k |
| Puits : boutique | 24,9 k | 43,4 k |
| Puits : mystère | 17,4 k | 39,0 k |
| Puits : forge | 1,9 k | 1,8 k |

Autres profils : occasionnel 68 k / 90 k gagnés ; acharné 236 k / 359 k (49 à 55 % provenant de ventes aux enchères, voir 5.3).

- Constat : le gain moyen est de 1 000 à 2 400 or par jour pour 15 min de jeu, et presque tout est dépensé (dépensé = 90 à 96 % du gagné). Le stock reste bas (4 k à 9 k à J60) pour les profils réguliers ; il monte à 34 k pour l'acharné de niveau 11, qui n'a plus rien à acheter.
- La rareté existe donc en rang D à B (le joueur choisit), puis l'or perd son rôle : à partir de A/S, les sorts sont au maximum (niveau 9 à 10) et la boutique n'offre rien de mieux que le butin (OPINION).

### 5.2 Meilleur usage de 1 000 or (MESURÉ, points équivalents de stats)

- Les sorts rapportent le plus par or tant que leur niveau est bas ; la boutique de qualité haute rapporte plus que la qualité basse, mais devient inutile quand le butin la remplace (acheter après le rang C est rarement rentable : 14 à 29 objets achetés mais le butin est porté 13 à 17 fois).
- Or par énergie : l'étage boss en rejeu est la meilleure source (loin devant la tour normale et l'arène) ; c'est ce qui explique que le « rejeu de tour » représente 19 à 37 % de tous les revenus.
- OPINION : le rejeu du boss devient la routine dominante. Il faudrait que l'étage boss ait une rotation ou un plafond journalier pour qu'il reste une décision.

### 5.3 Failles testées (MESURÉ)

| Test | Résultat | Gravité |
|---|---|---|
| Achat boutique puis revente au PNJ | Boutique rachète à environ 24 % du prix : perte de 76 % | Aucune |
| Objet mystère revendu au PNJ | Valeur/prix = 0,80 ; revente PNJ 0,24 : perte nette importante | Aucune |
| Objet mystère revendu aux acheteurs simulés des enchères | Revente à 0,54 à 0,65 de sa valeur ; coût moyen 0,80 : perte de 20 à 30 % du prix payé | Aucune |
| Forge puis vente | Gain jamais positif aux seuils de rentabilité testés ; 0 forge dans les 54 parties | Aucune (mais forge inutile) |
| Boutique vers enchères (arbitrage) | Meilleur réglage de vente : prix de départ 0,5 V, durée 8 h, achat immédiat V ; net 0,66 à 0,83 V contre 0,30 V au PNJ. Pas de bénéfice net par rapport au prix d'achat de la boutique | Faible |
| « Sniping » du marché (acheter sous la valeur) | Marge mineure, de l'ordre de 10 à 20 % sur quelques objets par jour, bornée par l'énergie et le temps | Faible |
| Falsification de l'horloge de l'appareil | Possible (rien côté serveur : `AG.store.nuage` absent), donne énergie et repos | Moyenne (OPINION : c'est un jeu solo, mais le classement en pâtit) |
| 123 k d'or enchères pour l'acharné | Pas une faille : revente d'équipement remplacé (95 ventes, 214 k de valeur, 154 k récupérés, soit 0,72 V) | Aucune |

Conclusion : aucun moteur à créer de l'or. La seule revente rentable est celle de l'équipement remplacé, qui est le comportement voulu. En revanche, les enchères sont le meilleur marché pour revendre : le PNJ rachète à 0,30 V, les enchères à 0,66 à 0,83 V ; un joueur qui n'utilise pas les enchères perd la moitié de la valeur de son butin (OPINION : bien, mais pas assez expliqué).

## 6. Équipement (MESURÉ)

- Butin : environ 37 à 71 objets obtenus en 60 jours, dont seulement 8 à 17 sont portés (soit 20 à 30 %). 70 à 80 % du butin est inutile à court terme ; il finit en vente au PNJ (11 à 28 k d'or de « vente boutique »).
- Qualités à J60 sur les 7 emplacements : surtout 2 et 3 (valeurs entières du jeu), jamais de haute qualité. Les qualités élevées ne sont pas atteignables dans 60 jours, même pour l'acharné (2 partout pour le niveau 11).
- Prérequis de stats : peu gênants (les objets achetés sont portés à 100 % : 14, 18, 22, 29 portés sur autant d'achetés). Ils gênent plutôt le butin aléatoire (portés 20 à 35 %).
- Forge : 0 forge en 54 parties. Le coût dépasse toujours le gain (OPINION : mécanique morte, ou à rendre rentable ; ma politique ne forge que si le gain est supérieur à 3 points, donc ce chiffre dépend de ce seuil).
- Boutique après rang C : achats encore faits, mais le butin plus l'amélioration de niveau d'objet (niveaux 30 à 70) fait le travail ; la boutique reste utile surtout pour combler les emplacements vides.
- Objets mystère : 2 à 11 portés sur 8 à 35 achetés ; ils servent surtout de loterie, et leur revente couvre 54 à 65 % du prix.

## 7. Social simulé (MESURÉ)

- Les 48 personnages : 17 en rang D, 7 en C, 3 en B, 7 en A, 8 en S, 4 en SS, 1 en SSS, 1 en SSSS+. Leurs points d'arène vont de 1 003 à 2 339 ; le meilleur a 2 892 de puissance.
- Ils sont statiques : leurs points, puissance, total et étage sont identiques après 40 jours de jeu simulés. Ils ne progressent pas, ne changent pas de ligue, ne dépassent jamais le joueur.
- Position du joueur au classement des rangs (sur 49) : occasionnel 7 : 48e (J1) puis 29e (J10), 22e (J30), 15e (J60) ; occasionnel 11 : 4e à J60 ; régulier 11 : 3e à J60 ; acharné 11 : 2e dès J30 puis à J60 ; acharné 7 : 7e à J60.
- Bots battus (sur 48) : de 2 à 9 le premier jour, 21 à 31 au jour 10, 40 à 48 au jour 60. Le joueur de niveau 11 a battu tout le monde à J30 et n'a plus d'adversaire.
- Arène : 2 à 5 victoires par jour, presque 0 défaite (OPINION : pas de tension). Les adversaires proposés sont adaptés au classement mais figés ; la saison rapporte 1,5 k à 3,9 k d'or.
- Guilde (La Compagnie de Braise etc., niveaux 4 à 7 pour les bots) : bonus de niveau 5 = +6,25 % d'entraînement et de repos, +9,4 % d'or de tour ; niveau 8 = +10 % / +10 % / +15 %. Le bilan hebdomadaire vaut 3,8 k à 14,3 k d'or sur 60 jours (4 à 9 % du revenu).
- Boss de guilde hebdomadaire : 897 000 PV ; le joueur de rang A inflige 11 800 par attaque (1,3 %), soit environ 549 or pour 7 attaques. Avec la participation des 48 bots, le boss est à 74 % de vie à mi-semaine et 53 % en fin de semaine : il n'est donc jamais vaincu. Le joueur n'a ni l'envie ni la possibilité de changer ce résultat (OPINION : participation purement décorative).
- Enchères : 48 vendeurs simulés fournissent un marché crédible (prix cohérents avec la valeur), c'est la partie sociale la plus vivante.
- Verdict (OPINION) : crédible les deux premières semaines, plat ensuite. Le joueur de niveau 11 est dans le top 3 dès J30 : le classement ne le motive plus.

## 8. Rangs et épreuves

MESURÉ
- Épreuves : 3 mini-jeux à niveau requis [5, 6, 8, 9, 11, 12, 14, 15] selon le rang, relance illimitée après un repos complet (une sieste d'une heure suffit). Abandonner compte comme un échec.
- Échecs d'épreuve cumulés en 60 jours : occasionnel 7 = 17,6, régulier 7 = 32, acharné 7 = 163,7 (!), contre 2,2 / 6,9 / 24,4 pour le niveau 11. Un joueur de niveau 7 échoue en moyenne 18 à 164 fois : l'épreuve n'est pas un « moment », c'est un grind contre le hasard.
- Les rangs ouvrent des étages de tour (30, 40, 50, 60, 70) ; ils ouvrent aussi les primes de rang (2 à 14 k d'or).

OPINION
- Le passage de rang est un événement net pour le joueur de niveau 11 (rang en 3 à 11 jours pour C et B), mais il devient une répétition de tentatives pour le joueur de niveau 7. Il manque une récompense visuelle ou un contenu nouveau à chaque rang : à partir de B, le changement de rang ne débloque que des étages et de l'or.
- Les exigences sont claires (mini-jeux et niveaux affichés) mais la probabilité de réussite ne l'est pas : le joueur ne sait pas s'il lui manque 1 niveau ou 3.

## 9. Problèmes classés par gravité

### P1 (critique) : pas de choix dans la boucle, un optimum unique
- Mesure : build équilibré glouton dominant ; occasionnel et régulier progressent presque pareil par séance ; l'énergie ne revient que par le sommeil, donc les visites multiples ne servent à rien sauf à l'acharné qui dort plusieurs fois.
- Pourquoi ça gêne : après la première semaine, chaque jour est identique ; aucune décision à expliquer, à débattre ou à regretter.
- Proposition : (a) ajouter une régénération d'énergie lente en jeu (par exemple 1 point toutes les 6 minutes, plafond 100, qui rend 4 visites utiles) ; (b) rendre les gains non linéaires par stat : bonus de spécialisation de +10 % sur une stat « de classe » choisie au rang C ; (c) deux classes d'entraînement par jour au choix (intensif : +25 % de gain, coût énergie x1,5 ; léger : coût x0,5).

### P2 (critique) : murs de 13 à 28 jours pour les joueurs de niveau 7
- Mesure : occasionnel 7 bloqué 9 à 15 jours aux étages 30 et 40 ; régulier 7 bloqué 15 à 28 jours à l'étage 30 puis 22 à 28 jours à l'étage 40 ; acharné 7 : 163 échecs d'épreuve en 60 jours.
- Pourquoi : le joueur ne voit plus de progression visible ; il abandonne ou il a l'impression que le jeu est « trop dur pour lui ».
- Proposition : abaisser le niveau requis des épreuves de rang B, A, S de 1 (de [8,9,11] à [7,8,10]) et ajouter une « aide d'épreuve » après 5 échecs consécutifs (-1 niveau requis pour 24 h) ; ajouter un contenu parallèle de rang (quête de rang, arène de ligue, boss d'événement) pour qu'un mur de rang ne bloque pas toute la journée.

### P3 (grave) : rétention au-delà de la 4e à 6e semaine
- Mesure : niveau 11 atteint SS en J28 (acharné), J42 (régulier), J53 (occasionnel) ; au jour 60, régulier 11 est 3e au classement et à l'étage 60 (palier de rang).
- Pourquoi : plus d'objectif moyen terme visible ; l'or s'accumule (34 k pour l'acharné) sans usage.
- Proposition : (a) saisons de 4 semaines avec classement remis à zéro et récompense cosmétique ; (b) paliers visibles de 7 jours (« total +60 », « étage +3 ») avec récompense ; (c) objet « prestige » achetable seulement à partir de S (prix 10 à 30 k) pour absorber l'or.

### P4 (grave) : social statique
- Mesure : 48 bots identiques à J1 et J40 (comparaison exacte de leurs valeurs) ; le joueur de niveau 11 bat 40 à 48 bots à J60 et est 2e à 4e du classement ; boss de guilde jamais tué (53 % de PV en fin de semaine).
- Pourquoi : sentiment de partie solo déguisé ; le classement ne bouge plus.
- Proposition : faire progresser les bots chaque jour (par exemple +0,6 à +1 % de stats par jour selon leur rang, avec des ratés), faire monter 1 ou 2 bots de manière visible chaque semaine, rendre le boss de guilde vaincable (897 000 PV à 650 000 pour 48 participants + joueur) avec une récompense collective.

### P5 (significatif) : butin inutile et forge morte
- Mesure : 75 % du butin non porté (8 à 17 portés sur 37 à 71), 0 forge en 54 parties, qualités hautes jamais atteintes.
- Pourquoi : ouvrir un coffre ne fait plus plaisir ; le « moment de butin » perd sa valeur.
- Proposition : biais de butin vers l'emplacement le plus faible du joueur (60 % de chance), forge à 30 à 40 % du prix actuel avec garantie de +1 qualité, recyclage des objets inutiles en fragments pour la forge.

### P6 (significatif) : or sans usage à partir de A
- Mesure : acharné 11 finit avec 34 k d'or ; les sorts sont à leur niveau maximum (9 à 10) ; la boutique n'apporte plus de gain.
- Proposition : sorts jusqu'au niveau 15 avec coûts croissants (2 à 20 k) ; boutique de prestige .

### P7 (modéré) : boss en rejeu comme routine dominante
- Mesure : le rejeu de tour représente 19 à 37 % de l'or et est la meilleure source par énergie.
- Proposition : plafonner le rejeu à 5 par jour ou faire tourner le boss « du jour » avec des bonus variables.

### P8 (modéré) : lisibilité des épreuves
- Mesure : 18 à 164 échecs par partie pour le niveau 7, aucune estimation de chance de réussite affichée.
- Proposition : afficher « niveau requis / niveau actuel » et la probabilité de réussite estimée avant la tentative.

## 10. Au plus huit ajouts ou changements, classés par effet/effort

1. Assouplir les épreuves (P2) : -1 niveau requis pour B, A, S et aide après 5 échecs. Effet : supprime les murs de 13 à 28 jours. Effort : une table de constantes.
2. Rendre les bots vivants (P4) : progression quotidienne +0,6 à +1 %. Effet : classement mobile pendant 60 jours. Effort : faible (tirage à partir du jour).
3. Boss de guilde vaincable (P4) : PV de 897 000 à environ 650 000. Effet : objectif hebdomadaire réel. Effort : une constante.
4. Régénération d'énergie lente (P1) : +1 énergie toutes les 6 min. Effet : 4 visites par jour deviennent utiles (régulier à 432 séances sur 60 j avec un seul sommeil). Effort : moyen.
5. Biais de butin et forge repensée (P5). Effet : 25 % du butin porté deviendrait 45 à 60 %. Effort : moyen.
6. Objectifs hebdomadaires visibles (P3) : paliers de 7 jours. Effet : un objectif moyen terme. Effort : moyen.
7. Sorts niveau 10 à 15 et boutique de prestige (P6) : absorbe 30 k et plus d'or. Effort : moyen.
8. Plafond ou rotation du boss en rejeu (P7) : désamorce la routine dominante. Effort : faible.

## 11. Ce qui est réussi

- Le début de jeu : en 3 à 7 jours on atteint C et l'étage 10, boucle de 10 minutes très claire.
- La formule de gain, qui pousse à équilibrer (avantage naturel au joueur qui diversifie) sans règle supplémentaire.
- La robustesse économique : aucune faille créant de l'or, revente PNJ pénalisante, enchères avec un marché plausible.
- L'absence de pénalité d'absence : un retour après trois jours ne coûte rien.
- Les enchères comme marché secondaire (revente à 0,66 à 0,83 de la valeur contre 0,30 au PNJ).
- La séparation joueurs débutants / experts : le niveau des mini-jeux donne un vrai plafond (240 x niveau) et récompense l'apprentissage.

## 12. Séparer mesure et opinion

- MESURÉ : tout ce qui est chiffré (sections 3, 5, 6, 7 et 8) provient de `resultats/campagne.json` et des scripts `exp_*.js` ; relançable avec `node campagne.js 9 60` puis `node tableaux.js`.
- OPINION : les phrases marquées OPINION, les gravités, les propositions et leurs valeurs ; les valeurs proposées (par exemple -1 niveau, +0,6 à +1 %/jour, 650 000 PV) n'ont pas été retestées dans le jeu (la consigne était de ne rien modifier).
- Limites : joueurs simulés sans fatigue, durées d'action estimées, 9 graines par cas (3 pour l'horizon de 300 jours), bots lus d'un seul tirage, taux de victoire des « points équivalents » bruité.
- Note technique : `tableaux.js` affiche des fractions « 9/7 » pour les cas atteints ; il faut lire « atteint dans tous les cas simulés » (artefact d'affichage, pas de perte de données).
