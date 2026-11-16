# Aguerri : contre-visite de la progression et de l'économie

Relecteur : concepteur de jeux (progression, économie, rétention), extérieur à la première revue et aux corrections. Rien n'a été modifié dans `src/`, `dist/`, `img/`, `build.py` ni dans les tests existants. Tous mes scripts et résultats sont dans `jeu/tests/contre_gestion/` (voir §11).

## 1. Verdict en cinq lignes

1. Les corrections marchent là où on pouvait les mesurer : plus de mur de 22 à 42 jours avant le rang S (pire cas 8 à 10 jours contre 38 à 42), le social vit (48 personnages qui progressent, 4 rivaux ou plus à tout moment, boss de guilde vaincu 5 à 6 semaines sur 8,5), le rejeu du boss n'est plus la routine dominante, l'absence ne coûte presque rien.
2. Le problème « pas de vrais choix » n'est que partiellement réglé : le programme du jour est décoratif (écart de 1,7 % entre les deux programmes, 0,4 % de stats au bout de 30 jours), la régénération d'énergie ne vaut que +40 points par jour, et l'entraînement équilibré reste obligatoire (se limiter aux 2 stats de classe : −61 % de stats à J30).
3. Deux vraies failles : (a) le « pardon » d'une horloge avancée de plus de 7 jours offre 10 jours de progression par tour d'horloge sans coût réel (mesuré : 30 → 195 → 350 points de stats en 2 heures de temps réel), et reculer l'horloge pendant un repos donne une énergie de −2 650 ; (b) les épreuves SS et plus restent un mur pour un joueur de niveau moyen 7 à 9 (19 tentatives attendues pour SS, 89 pour SSS, mur de 94 jours mesuré sur 200 jours).
4. L'or à haut rang reste le point faible : 45 à 87 % de l'or dépensé part dans des puits qui rendent moins de 0,1 % de caractéristiques par 1 000 or, et l'acharné tire 61 à 66 % de son or des enchères (7 à 12 k par jour) sans rien d'utile à acheter ; deux des trois objectifs « non atteints » des développeurs (butin porté, or à haut rang) le restent, le troisième (mur de 9 jours) est atteint avant S seulement.
5. Les bons joueurs (niveau 11) finissent maintenant le jeu en 89 à 171 jours (jamais avant) alors que les joueurs moyens s'arrêtent à S ou SS pour 100 jours et plus : la fin est bimodale, et le contenu après l'étage 100 (une marche tous les 4 à 5 jours) n'est qu'une prolongation.

## 2. Méthode, tailles d'échantillon, hypothèses

MESURÉ = sorti de mes simulations avec les vraies règles. OPINION = mon jugement de concepteur. Les propositions chiffrées n'ont pas été retestées dans le jeu (interdiction de modifier).

- Règles chargées sous Node (`global.window = global`, fichiers dans l'ordre de `build.py`, `Date.now` remplacé par une horloge simulée, `AG.sauver` neutralisé). Combats : `AG.combat.simuler` (vrais combats : tour, arène, boss de guilde, épreuves jouées par tirage). `dist/index.html` est identique octet pour octet à la construction depuis `src/` (vérifié), donc les règles testées sont celles du jeu livré.
- **Campagne principale** : 3 profils × 2 niveaux de jeu × **20 graines** × 60 jours = 120 parties « après ». Même chose pour « avant » : 120 parties lancées sur la copie complète des anciennes sources (`sauvegarde_avant_corrections/src`, combat, tour, état, social, objets d'avant). Mon simulateur d'« avant » reproduit la première revue (régulier 7 : A J33 contre J36 à la première revue, murs 26 jours médians contre 15 à 28), donc le « avant → après » compare des politiques identiques.
- Profils : occasionnel = 1 visite de 10 min à 19 h ; régulier = 3 visites (7 h 30, 12 h 30, 19 h 30) de 10 min au plus, nuit de 8 h ; acharné = 6 visites de 15 min, siestes d'une heure entre les visites, enchères, guerre et boss de guilde. Niveau aux mini-jeux : tirage normal arrondi, moyen 7 ± 2, bon 11 ± 2, indépendant à chaque séance et à chaque manche d'épreuve.
- Durées supposées (identiques à la première revue) : séance 85 s, combat 30 s, arène 35 s, boss de guilde 40 s, manche d'épreuve 85 s. Le temps de jeu est donc une estimation à ±30 %.
- Politique du joueur (mon code, indépendant de `bilan.js` et `sim.js` de la première revue) : toujours la stat au meilleur gain, choix du programme du jour qui maximise le gain, 10 énergie gardés pour la tour si l'étage suivant est jouable (estimé à 40 % de victoire ou plus sur 8 combats), arène selon le profil, rejeu du meilleur étage (≥ 75 % de victoire estimé), équipement et dépenses classés par « valeur par or » (heuristique brute) avec repli sur « tout ce qui est positif quand l'or est trois fois le prix ». **Les stocks d'or à J60 dépendent donc de cette politique de dépense** : j'ai complété par une mesure directe de la valeur de l'or (§6).
- Bug de mon simulateur corrigé en cours de route : le choix du programme du jour était ignoré les jours où le compteur de la veille n'était pas remis à zéro. Corrigé, campagne « après » relancée en entier (les chiffres du rapport sont ceux de la version corrigée).
- Limites : pas de fatigue ni d'apprentissage du joueur (niveau fixe sur 60 jours), un seul personnage de classe guerrier pour la campagne (autres classes testées à part), bots lus dans leur état déterministe, pas de vrais joueurs (`AG.store.nuage` absent).

## 3. Progression : avant → après (médianes, 20 graines par cas, 60 jours)

« n/20 » : nombre de parties qui atteignent le jalon (médiane calculée sur celles-là).

### 3.1 Jours pour atteindre les jalons

| Profil / niveau | Rang C | Rang B | Rang A | Rang S | Rang SS | Étage 10 | Étage 30 | Étage 50 |
|---|---|---|---|---|---|---|---|---|
| Occasionnel 7 | J7 → **J6** | J15 → J15 | J34 (16/20) → **J30** | J55 (1/20) → **J51** | jamais → jamais | J7 → J9 | J23 → J25 | jamais → **J58** (18/20) |
| Occasionnel 11 | J5 → J5 | J10 → J10 | J19 → J18 | J31 → J30 | J49 (19/20) → J47 | J7 → J9 | J21 → J24 | J41 → J38 |
| Régulier 7 | J5 → J4 | J12 → J10 | J33 (19/20) → **J21** | J49 (5/20) → **J37** | jamais → J59 (4/20) | J4 → J3 | J18 → J15 | J53 (5/20) → **J39** |
| Régulier 11 | J3 → J3 | J7 → J7 | J14 → J12 | J24 → J21 | J40 → J33 | J3 → J3 | J12 → J10 | J32 → J25 |
| Acharné 7 | J4 → J4 | J8 → J8 | J18 → J16 | J37 (17/20) → **J29** | jamais → **J49** | J3 → J3 | J13 → J13 | J39 (17/20) → **J31** |
| Acharné 11 | J3 → J3 | J5 → J5 | J10 → J10 | J17 → J17 | J27 → J27 | J2 → J2 | J8 → J8 | J22 → J20 |

À J60, médiane du total de caractéristiques / étage / rang (0 = D … 5 = SS) :

| Profil / niveau | Total | Étage | Rang |
|---|---|---|---|
| Occasionnel 7 | 604 → 638 | 40 → 52 | 3 → 4 |
| Occasionnel 11 | 959 → 996 | 60 → 67 | 5 → 5 |
| Régulier 7 | 755 → 837 | 40 → 58 | 3 → 4 |
| Régulier 11 | 1 167 → 1 274 | 60 → 78 | 5 → 6 |
| Acharné 7 | 931 → 945 | 50 → 68 | 4 → 5 |
| Acharné 11 | 1 435 → 1 455 | 70 → 80 | 6 → 7 |

MESURÉ. Le gain est surtout pour les joueurs de niveau 7 (régulier 7 : +20 étages à J60). Le départ des joueurs de niveau 11 ne change pas (c'était déjà rapide). **Régression légère pour l'occasionnel** : étage 10 en J9 au lieu de J7 et étage 30 en J25 au lieu de J23 (le boss de l'étage 10 et la tour réétalonnée sont plus coriaces pour 10 minutes par jour) ; je la juge faible.

### 3.2 Plus long mur et temps de jeu

Mur = nombre de jours consécutifs sans nouvel étage ni nouveau rang (définition demandée).

| Profil / niveau | Mur max médian (pire des 20) avant → après | Avant le rang S : médian (pire) avant → après | Temps de jeu (min/jour) avant → après |
|---|---|---|---|
| Occasionnel 7 | 22 (38) → **4 (8)** | 22 (38) → **4 (8)** | 10 → 10 |
| Occasionnel 11 | 8 (19) → 3 (6) | 2 (5) → 1 (2) | 10 → 10 |
| Régulier 7 | 26 (42) → **9 (14)** | 26 (42) → **4 (10)** | 16 → 19 |
| Régulier 11 | 14 (20) → 6 (10) | 3 (6) → 2 (2) | 16 → 19 |
| Acharné 7 | 24 (38) → **7 (14)** | 16 (38) → 2 (4) | 41 → 38 |
| Acharné 11 | 16 (18) → 13 (17) | 3 (4) → 1 (2) | 37 → 37 |

MESURÉ. Nombre moyen de jours « sans progrès visible » par partie (régulier 7) : 40,6 → 29,8 ; durée du mur le plus long (régulier 7, toutes parties) : 42 → 14 jours. Échecs d'épreuve cumulés en 60 jours (médiane) : occasionnel 7 : 21 → 6 ; régulier 7 : 33 → 12 ; acharné 7 : 177 → 20 ; régulier 11 : 10 → 3.

**Objectif des développeurs « mur de 9 jours dans le pire cas »** : atteint avant le rang S (pire cas 8 pour l'occasionnel 7, 10 pour le régulier 7, 4 pour l'acharné 7). Non atteint sur la partie complète : pire cas 14 jours (régulier 7, acharné 7), 17 jours (acharné 11). Causes des murs de 7 jours et plus après correction (médiane par cause dominante) : régulier 7 : 18 murs sur 20 sont des épreuves (rang S vers SS), acharné 11 : 20 sur 20 sont des murs de rang où les caractéristiques manquent (SS et SSS), le joueur gagne alors 17 à 18 points de stats par jour (donc de la progression visible) ; régulier 7 : 10 points par jour. Ces murs de « grind de caractéristiques » sont moins graves que des murs d'échecs d'épreuve mais comptent dans la définition demandée.

### 3.3 Trajectoires (médianes)

| Jour | Occ. 7 total / rang / étage | Rég. 7 | Rég. 11 | Acharné 11 |
|---|---|---|---|---|
| 1 | 39 / D / 2 | 43 / D / 4 | 50 / D / 4 | 56 / D / 8 |
| 7 | 112 / C / 8 | 143 / C / 19 | 204 / B / 26 | 246 / B / 29 |
| 14 | 192 / C / 17 | 257 / B / 29 | 381 / A / 38 | 453 / A / 44 |
| 28 | 348 / B / 35 | 464 / A / 45 | 701 / S / 55 | 821 / SS / 63 |
| 42 | 488 / A / 44 | 643 / S / 53 | 981 / SS / 67 | 1 132 / SSS / 75 |
| 60 | 646 / S / 53 | 839 / S / 58 | 1 284 / SSS / 78 | 1 449 / SSSS / 80 |

(Rang affiché = lettre atteinte à ce jour.)

### 3.4 Or : gagné, dépensé, en stock à J60 (médianes, avant → après)

| Profil / niveau | Gagné | Dépensé | Stock J60 |
|---|---|---|---|
| Occasionnel 7 | 42 k → 54 k | 39 k → 52 k | 2,4 k → 1,4 k |
| Occasionnel 11 | 67 k → 74 k | 62 k → 72 k | 3,3 k → 2,4 k |
| Régulier 7 | 42 k → 76 k | 41 k → 74 k | 0,9 k → 2,3 k |
| Régulier 11 | 73 k → 121 k | 71 k → 119 k | 2,5 k → 1,5 k |
| Acharné 7 | 173 k → 359 k | 163 k → 345 k | 8,7 k → 13,6 k |
| Acharné 11 | 262 k → 541 k | 249 k → 514 k | 12,1 k → 21,1 k |

Le revenu double environ pour le régulier et l'acharné (voir §7 pour les sources). Le stock à J60 est bas mais c'est un effet de ma politique de dépense ; le vrai indicateur est la valeur de ce qu'on achète (§7).

## 4. Suivi de la première revue : P1 à P8 et les huit propositions

| # | Problème (première revue) | Verdict | Mesure |
|---|---|---|---|
| P1 | Pas de choix dans la boucle, un optimum unique | **Partiellement corrigé** | Régénération 3/h jusqu'à 40 : +36 à +40 énergie par jour pour qui revient 3 fois (§5.1). Programme du jour : écart moyen de 1,7 % entre les deux programmes, 0 jour sur 60 avec écart de plus de 10 %, politique « meilleur » 494 contre « pire » 496 et « au hasard » 491 de total à J30 (régulier 7, 12 graines) ; occasionnel 367 contre 362. Se limiter aux 2 stats de classe : −61 % (193 contre 491), stat au hasard −15 %. L'optimum « équilibré » est intact, les siestes dominent encore (§5.1). |
| P2 | Murs de 13 à 28 jours (niveau 7) | **Corrigé jusqu'au rang S, non corrigé au-delà** | Voir §3.2. Mais SS et plus restent un mur pour les niveaux 7 à 9 (§5.2). |
| P3 | Rétention après la 4e à 6e semaine | **Partiellement corrigé** | Objectifs de la semaine et hauts faits : 18 à 20 % de l'or pour l'occasionnel et le régulier (4 à 5 % pour l'acharné), 18 à 30 objets reçus en 60 jours. Mais les joueurs de niveau 11 finissent maintenant (étage 100 : J89 acharné, J121 régulier, J171 occasionnel) et ceux de niveau 7 n'iront jamais au-delà de SS/SSS en 200 jours. |
| P4 | Social statique | **Corrigé** | Les 48 personnages bougent (§8) ; le joueur est 8e à 21e du classement des rangs à J60 selon le profil ; boss de guilde vaincu 5 à 6 semaines sur 8,5 avec la prime. Défaut nouveau : PV du boss indexés sur le joueur (§5.8). |
| P5 | Butin inutile et forge morte | **Partiellement corrigé** | Butin porté à la réception : 26 % (médiane des profils, de 22 à 30 %) contre 29 % avant (14 à 38 %) : **inchangé**. Forge et relance désormais utilisées (79 à 100 niveaux de forge pour le régulier, 13 à 18 pour l'acharné qui revend plutôt), démantèlement 41 à 63 objets, qualité maximale portée à J60 : 2 à 3 (jamais Mythique). Objectif des développeurs « butin porté à 29 % » : non atteint (mesuré 22 à 30 %, médiane 26). La première revue constatait 0 forge ; mon propre simulateur « avant » forge parfois (repli sur l'or dormant), la comparaison de la forge dépend de la politique. |
| P6 | Or sans usage à partir de A | **Corrigé mais a créé un autre problème** | Sorts jusqu'au niveau 20, relance, forge, mystère absorbent l'or, mais rendent très peu (§7) ; la « boutique de prestige » proposée n'existe pas. |
| P7 | Rejeu du boss, routine dominante | **Corrigé** | Part du rejeu dans l'or : occasionnel 7 21 % → 6 %, régulier 1 % → 0 %, acharné 11 22 % → 11 %. Rejeu optimal : 9 à 48 or par énergie (étages 20 à 80) contre 29 à 101 pour une première victoire (§5.7). |
| P8 | Lisibilité des épreuves | **Corrigé** | `R.resumeEpreuve` et l'écran d'épreuve affichent niveau exigé, meilleur niveau, part des derniers résultats qui l'atteignent, probabilité estimée et prochain cran d'aide. Réserve : un joueur ne sait pas que l'aide plafonne à −2 et que sur SS la probabilité d'une tentative reste de 0,1 % à 6,5 % à niveau 7. |

| Proposition de la première revue | Verdict | Mesure |
|---|---|---|
| 1. Assouplir les épreuves (−1 niveau, aide après 5 échecs) | **Corrigé (au-delà de la proposition)** | Seuils [5,6,7,8,10,11,13,14] (−1 dès A) + aide de −1 après 2 échecs et −2 après 4 ; échecs cumulés 21 → 6 (occ. 7) |
| 2. Bots vivants (+0,6 à 1 %/jour) | **Corrigé** | Taux 0 à 2,4 %/jour selon le rythme (§8) |
| 3. Boss de guilde vaincable | **Corrigé** | 5 à 6 primes sur 8,5 semaines ; PV 843 000 (J30, régulier 11) |
| 4. Régénération lente (1 point par 6 min, plafond 100) | **Partiellement** | Mise en œuvre bien plus faible : 3 par heure, plafond 40 |
| 5. Biais de butin et forge repensée | **Partiellement** | Forge/fragments/relance : oui. Butin porté 45 à 60 % visé : 26 % mesuré |
| 6. Objectifs hebdomadaires | **Corrigé** | §5.6 |
| 7. Sorts 10 à 15 et boutique de prestige | **Partiellement** | Sorts à 20 : oui, boutique de prestige : non |
| 8. Plafond ou rotation du rejeu | **Corrigé** | Décroissance par étage et par jour, étage du jour |

## 5. Failles et effets pervers testés (rendements mesurés)

### 5.1 Énergie : régénération, visites, siestes

MESURÉ (`f_horloge_energie.js`, `f_energie_sim.js`, 10 graines, 30 jours, régulier).
- Régénération éveillé : 3 par heure, 0 → 40 en 13,3 h, aucun gain au-dessus de 40. Calcul paresseux à la lecture : **laisser le jeu ouvert ne rapporte rien de plus** et ne perd rien. Visites toutes les 10 minutes pendant 16 h : exactement 48 énergie dépensée, pas d'arrondi exploitable.
- Effet réel : trois visites de 10 min valent 478 (niveau 7) et 728 (niveau 11) de total à J30, contre 358 et 541 pour une seule visite, mais ce rapport vient surtout du temps (19 contre 10 min/jour). Neuf visites de 5 minutes sans sieste : 460 / 693, soit 4 % de moins que trois visites de 10 minutes : **au-delà de 3 visites, plus de visites n'apportent rien** (le plafond de 40 est vite atteint).
- **La sieste d'une heure rend 12,5 d'énergie, soit 4,2 fois la régénération éveillée (3).** Trois visites avec une sieste à chaque visite : total J30 578 contre 478 (+21 %), 485 séances contre 291 (+67 %), pour 30 au lieu de 19 minutes par jour. Même +21 % au niveau 11 (882 contre 728). L'astuce signalée à la première revue est toujours la meilleure source d'énergie par heure d'horloge. Je la juge acceptable (elle coûte du temps de jeu : 36 points de stats par heure de jeu contre 48) mais elle n'est expliquée nulle part et contredit la lecture « le sommeil est la nuit ».
- OPINION : proposition : rendre 12,5/h seulement à partir de 4 h de repos, et 6/h en dessous (une sieste d'1 h rend 6, une nuit de 8 h rend toujours 100), ce qui ramène la sieste à 2 fois la régénération éveillée.

### 5.2 Aide aux épreuves : échouer exprès

MESURÉ (calcul exact, `f_epreuve.js`, vérifié dans `R.seuilEpreuve`). Tentatives attendues pour réussir (1 tentative par repos complet) et probabilité d'une tentative (3 manches de suite) :

| Rang visé | Niveau 7 : P(1 tentative) → après 4 échecs | Tentatives attendues avec aide (sans aide) | Niveau 9 | Niveau 11 |
|---|---|---|---|---|
| B | 46 % → 89 % | 1,9 (2,2) | 1,1 | 1,0 |
| A | 22 % → 72 % | 3,0 (4,7) | 1,4 | 1,0 |
| S | 6,5 % → 46 % | 4,7 (15,5) | 1,9 | 1,1 |
| SS | 0,1 % → 6,5 % | **19,1 (319)** | 4,7 | 1,9 |
| SSS | 0,0 % → 1,2 % | **88,9 (395)** | 7,9 | 3,0 |
| SSSS | 0,0 % | 395 | 88,9 | 7,9 |
| SSSS+ | 0,0 % | 400 | 320 | 19,1 |

- **Échouer exprès n'est jamais rentable** : volontairement 4 échecs puis tentative à seuil −2 coûte 4 + 1/p repos, toujours supérieur ou égal à l'espérance honnête (SS à niveau 7 : 19,5 contre 19,1). Abandonner compte comme un échec (texte de l'écran), mais comme chaque tentative est gratuite, il n'y a rien à gagner à tricher. Bon point.
- **Problème restant (gravité haute)** : l'aide (−2 au plus, plancher 4) ne suffit pas à SS et plus pour les niveaux 7 à 9. Mesuré à l'horizon de 200 jours (6 graines) : régulier 7 atteint S en J35, SS en J62, SSS en J165 seulement dans 3 cas sur 6, jamais SSSS ; mur de 94 jours (médiane, pire 130) ; occasionnel 7 atteint SS en J86.
- Proposition (OPINION, non retestée) : seuils base [5,6,7,8,9,10,11,12] et aide à trois crans [2,4,6] jusqu'à −3 (plancher 4). Calcul : SS pour un niveau 7 passerait de 19 à environ 3 à 4 tentatives, SSS de 89 à environ 10, SSSS+ resterait un vrai objectif (niveau 9 ou plus).

### 5.3 Programme du jour

MESURÉ (`f_programme.js`, 12 graines, 30 jours). Total à J30, régulier 7 : meilleur choix 494, hasard 491, toujours le premier 493, pire choix 496. Niveau 11 : 745 / 743 / 740 / 743. Occasionnel 7 : 367 / 366 / 366 / 362. Le choix optimal est « la stat à l'honneur est la plus basse » dans 90 % des cas, donc une règle simple le résout. Effet maximal mesuré 1,5 %. Conclusion : le programme est un **faux choix** (il ne change aucune décision réelle car l'ordre glouton entraîne déjà toutes les stats). OPINION : le rendre décisif : honneur ×2 sur une seule stat de combat (par exemple +20 % de dégâts de cette stat en tour ce jour-là) ou un programme « intensif » (énergie ×1,5, gain ×1,4), sinon le supprimer pour alléger l'écran.

### 5.4 Démantèlement, forge, relance

MESURÉ (`f_forge.js`, `f_fragments.js`, `f_mystere.js`).
- Forge complète 0 → 5 d'un Épique de niveau 40 : 3 771 or + 142 fragments pour +30 % de ses bonus ; un objet de même qualité démantelé rend 61 fragments (2,3 objets pour une forge complète). Revente : la forge investie ne revient qu'à 42 % (60 % de la dépense entre dans la valeur marchande × 0,7).
- **Fragments, coût caché** : un fragment coûte 77 or si on achète des Communs de niveau 40 pour les démanteler, mais **14 à 17 or via des objets mystère de niveau 1** (Épique : 690 or pour 49 fragments), contre 120 à 170 or via des mystères de niveau maximum. Les fragments sont fongibles entre niveaux (un Commun rend 3,5 à 3,8 fragments au niveau 10, 40 ou 70). La contrainte « il faut sacrifier des objets » est donc contournable pour environ 2 300 or de mystères de niveau 1 par objet Épique forgé. Pas de gain d'or, seulement un coût réduit de 60 % sur la forge : gravité faible.
- Relance du tirage (garde le meilleur des deux, +50 % de prix à chaque relance) sur un Épique de niveau 40 (400 objets) : tirage médian 49 → 61 (1 relance), 69 (3), 75 (5), 79 (8), 83 (12). P(tirage ≥ 90) : 4 % / 7 % / 9 % / 13 % / 21 % ; P(tirage 100) : 1 à 6 %. Coût cumulé : 0,3 / 1,2 / 2,7 / 6 / 12 fois le prix de l'objet. Mythique niveau 40 : P(≥ 90) = 0 % jusqu'à 8 relances, 2 % à 12 relances. **Objet parfait : pas trop facile**, plutôt trop cher.
- Boucle « acheter → relancer → revendre » : résultat moyen par objet Épique niveau 40 : −1 411 or (0 relance, aux enchères à 0,70 V), −2 438 (1), −7 781 (3), −17 164 (5). Jamais rentable. Mon acharné relance 213 fois en 60 jours (308 k or) par pur repli de dépense : sans relance il gagne **plus** d'or (+105 k) pour la même puissance (3 527 contre 3 516).
- Mystère : valeur moyenne reçue 79 à 86 % du prix, meilleur cas ×2,1 à ×2,2 (Épique, Légendaire) mais ×1,1 seulement au Mythique (aucun jackpot au sommet) ; revente PNJ 24 à 26 % du prix ; revente aux enchères 57 à 64 % du prix (8 h, mise à 0,5 V, achat immédiat V, dépôt et taxe de 8 % déduits). Même conclusion que la première revue : aucune boucle rentable.

### 5.5 Mystère + démantèlement + enchères

Pas de boucle : un mystère revendu perd 36 à 43 % (enchères) ou 74 à 76 % (PNJ) ; démantelé il ne rend que des fragments, jamais d'or.

### 5.6 Objectifs de la semaine et hauts faits

MESURÉ (`f_objectifs.js`, 8 graines).
- Or maximal théorique des six objectifs d'une semaine : 400 × (1 + rang) / 1 : D 400, B 1 200, S 2 000, SSSS+ 3 600 (plus 4 objets ou mystères). 38 hauts faits pour 17 700 or au total (rangs : 6 120, tour : 3 340).
- Parts mesurées de l'or total : occasionnel 7 19 %, occasionnel 11 20 %, régulier 7 18 %, régulier 11 18 %, acharné 5 %. Les développeurs visaient « un quart du revenu d'une semaine normale pour tous les paliers » : c'est cohérent (18 à 20 % mesuré avec une réclamation systématique). Pas excessif ; c'est un revenu **plat**, indépendant de l'effort, qui pèse un cinquième du revenu d'un casual.
- Triche : démantèlement de 10 Communs de niveau 1 (mystère) coûte 600 or net (21 fragments rendus, valeur 285 or) pour 450 or de récompense au rang S : gain de l'ordre de 165 or par semaine. Négligeable. L'objectif « repos » exige 6 nuits de 4 h par semaine (pas de triche à bas coût sauf par l'horloge, §5.11).

### 5.7 Étage du jour ×3 et rejeu

MESURÉ (`f_rejeu.js`). Pour 100 énergie de rejeux optimaux répartis sur tous les étages : 892 or (étage max 20), 2 012 (40), 3 309 (60), 4 792 (80), soit 9, 20, 33 et 48 or par énergie, contre 29, 53, 77 et 101 or par énergie pour une première victoire à l'étage suivant. Le rejeu rapporte donc au plus la moitié d'une première victoire. L'étage du jour (2 à 9 étages sous le plus haut) : ses trois premiers combats rapportent 424 or (médiane, étage max 50) soit 28 or par énergie ; un boss tombe sur cet étage dans environ 10 % des jours. Le plus haut étage change d'un étage chaque fois qu'on en franchit un, donc l'étage du jour se déplace : le bonus est re-tiré, mais seulement une fois par étage franchi. **Pas de faille.**

### 5.8 Boss de guilde

MESURÉ (`f_boss.js`). Régulier et acharné : 4 à 7 primes sur 8,5 semaines (médiane 5 à 6) ; occasionnel qui attaque chaque jour : 6 (5 à 7). La prime à 3 attaques ou plus : or 150 × (1 + rang)^1,5 (1 680 au rang S) et un objet Épique.
- **Effet pervers** : les PV sont fixés à la première consultation de la semaine avec le combattant du moment (`_pvBoss`) : 0,88 × (dégâts simulés des membres + 7 fois les dégâts du joueur). Le joueur y contribue pour environ la moitié des PV ; le boss ne devient donc pas plus dur quand on progresse, il suit le joueur. Manipulable : première consultation sans équipement 599 600 (−25 %), sans sorts 557 900 (−30 %), sans rien 530 200 (−33 %) contre 797 000 en pleine forme. Le chronomètre « tombe vers le sixième jour » est tenu par construction.
- Proposition : fixer les PV de la semaine à partir de la puissance médiane des membres (sans le joueur) multipliée par 7 × (1 + 0,6 pour le joueur « standard » du rang) : valeur à recaler, environ 650 000 PV en rang S selon mes mesures de la première revue.

### 5.9 Compétences niveau 20

MESURÉ (`f_comp20.js`, personnage de rang SS, 4 classes, 600 combats par cas). Passer tous les sorts équipés de 10 à 20 : dégâts contre le mannequin ×1,24 à ×1,27 ; victoires contre l'étage 69 : guerrier 31 % → 82 %, mage 70 % → 97 %, assassin 56 % → 97 %, paladin 65 % → 98 % ; équivalent à +6 à +8 % de caractéristiques. Coût : 234 000 or (sort d'ordre 1) à 351 000 or (ordre 6) pour passer **un** sort de 10 à 20 (de 1 à 10 : 9 000 or). L'acharné 11 le plus riche atteint le niveau 12 à J55. **Puissance démesurée ? Non** : c'est un puits de fin de jeu, trop cher pour être atteint en 60 jours, avec un effet de +6 à +8 %. Défauts : (a) l'indicateur `puissance` ignore les niveaux au-delà de 10 (2 312 pour niveau 10 comme pour 20, `combat.js:741`) ; (b) les bots et le boss de guilde plafonnent leurs sorts à 9 ou 10 (`social.js:36,282`), les vrais joueurs distants sont ramenés à 10 (`social.js:111`) : un défenseur à niveau 20 serait affaibli dans l'arène des autres. Arène contre un bot de puissance affichée proche : 0 % → 5 % (Clothilde, 2 293 contre 2 226 affichés) : la puissance affichée ne dit rien au-dessus du niveau 10.

### 5.10 Décalage de 8 étages du rang exigé (`DECAL_RANG`)

MESURÉ (`f_decalage.js`).
- Étages par rang exigé : D 18, C 10, B 10, A 10, S 10, SS 10, SSS 10, **SSSS 2** (étages 79 et 80), SSSS+ 20. Le rang des objets (`O.rangDeNiv`) reste découpé par dizaines : le rang exigé diffère du rang des objets de même niveau pour **56 étages sur 100**.
- Butin : le niveau de l'objet est borné au rang exigé, donc **huit étages sur dix lâchent des objets de niveau gelé** (niveau 10 aux étages 11 à 18, 20 aux étages 21 à 28, 30 aux étages 29 à 38, 40 aux étages 39 à 48…). Le niveau saute de 9 d'un coup au premier étage du rang suivant. Boutique et mystère suivent l'ancien découpage (rang C : objets jusqu'au niveau 20 pour des étages ouverts jusqu'à 28), donc le butin des étages 21 à 28 n'apporte pas de niveau de plus que la boutique du rang C. Gravité faible à moyenne (effet sur le moment de butin, voir P5).
- Textes : voir §9.

### 5.11 Horloge

MESURÉ (`f_horloge_energie.js`).
- Avance de moins de 7 jours puis recul : l'horloge du jeu reste figée à la plus haute heure vue (reculer de 9 h puis attendre 5 h réelles : énergie 0, aucun gain, coût réel pour le tricheur). Bon.
- **Faille 1 (gravité haute)** : une avance de **plus de 7 jours** est « pardonnée » (`AG.maintenant`, `e.vu = n`). Jouer 10 jours simulés (avancer l'heure d'un jour à la fois, entraîner, dormir), puis remettre l'heure : le jeu revient à l'heure réelle, **tout est gardé** (total de caractéristiques 30 → 195), et on recommence : deuxième série 195 → 350, soit 10 jours de progression par tour d'horloge, sans aucun coût en temps réel. Le « pardon » rend la triche gratuite alors que sans lui elle coûterait des jours d'attente. Aucun serveur ne peut l'empêcher, mais la règle d'ouverture est inutile pour le joueur honnête (un appareil resté 8 jours en avance est un cas rare) et très utile pour le tricheur.
- **Faille 2 (bug)** : un repos commencé « dans le futur » puis un recul d'horloge de plus de 7 jours donne `ecoule` = −216 h ; un réveil anticipé calcule `heures` = −216 et **énergie −2 650** (aucune borne). Le personnage ne peut plus agir pendant des jours.
- Proposition (OPINION) : (1) remplacer le pardon par « une fois tous les 30 jours » (compteur dans l'état) ; (2) borner `heures` du réveil à `[0, repos.heures]` ; (3) borner l'énergie à `[0, 100]` dans le setter.

### 5.12 Rattrapage d'absence

MESURÉ (`f_absence.js`, régulier, 12 graines, 60 jours, total de stats à J60 ; référence : jouer tous les jours).

| Scénario | Jours joués | Total J60 (niveau 7) | Total J60 (niveau 11) | Points gagnés par jour joué |
|---|---|---|---|---|
| Tous les jours | 60 | 835 (100 %) | 1 290 (100 %) | 13,4 / 21,0 |
| Absence de 3 jours à J20 | 57 | 807 (97 %) | 1 239 (96 %) | 13,6 / 21,2 |
| Absence de 7 jours | 53 | 767 (92 %) | 1 168 (91 %) | 13,9 / 21,5 |
| Absence de 14 jours | 46 | 690 (83 %) | 1 053 (82 %) | 14,3 / 22,2 |
| Un jour sur 2 | 30 | 492 (59 %) | 741 (57 %) | 15,4 / 23,7 |
| Un jour sur 3 | 20 | 347 (42 %) | 525 (41 %) | 15,8 / 24,8 |
| Un jour sur 7 | 9 | 176 (21 %) | 253 (20 %) | 16,2 / 24,8 |

Une absence de 3 jours coûte 3 % (sans accueil ce serait 6 à 7 %) : l'accueil rend environ la moitié de la perte ; s'absenter exprès ne rapporte jamais (un jour sur 7 donne 21 % du total pour 15 % des jours joués : +20 % par jour joué, principalement à cause des rendements décroissants des stats). **Corrigé et sans effet pervers.**

### 5.13 Autres effets notés

- Boutique : une relance de boutique coûte 30 × (1 + rang)² (270 au rang B, 1 080 au rang SS). Une amélioration d'au moins 3 % d'un emplacement apparaît dans 12 à 77 % des boutiques du jour selon l'état (médiane 30 %), coût moyen pour en trouver une par relances 600 à 4 200 or : la boutique n'est pas morte, mais sa valeur par or est faible (§7).
- Arène : voir §8.

## 6. Économie de l'or après corrections

### 6.1 Sources et puits (moyennes sur 20 graines, 60 jours)

| | Occ. 7 | Régulier 11 | Acharné 11 |
|---|---|---|---|
| Première victoire de tour | 26 % | 25 % | 6 % |
| Quêtes | 26 % | 18 % | 5 % |
| Objectifs et hauts faits | 20 % | 18 % | 5 % |
| Guilde (bilan + prime du boss) | 7 % | 19 % | 5 % |
| Prime de rang | 8 % | 12 % | 3 % |
| Rejeu de tour | 6 % | 0 % | 10 % |
| Arène | 5 % | 4 % | 3 % |
| Enchères (ventes nettes) | 0 % | 0 % | **64 %** |
| Puits : forge | 34 % | 51 % | 0 % |
| Puits : sorts | 32 % | 29 % | 27 % |
| Puits : relance | 31 % | 17 % | **60 %** |
| Puits : boutique + mystère | 2 % | 3 % | 11 % |

Par rang (médiane des parties) : gain par jour du régulier 11 : rangs D à B 1 292, A à S 1 807, SS et plus 2 459 ; acharné 11 : 2 990, 6 711, 11 830 (dont 61 à 66 % d'enchères à partir de A). Dépense ≈ 96 à 100 % du gain à tous les rangs : **le joueur ne bute jamais sur l'or**.

### 6.2 Meilleur usage de 1 000 or (`eco.js`)

Méthode : états réels de parties (régulier 11 jours 12, 25, 40, 55 ; acharné 11 jours 15, 35, 55 ; occasionnel 7 jours 10, 30, 50), 800 combats appariés contre l'étage où la victoire est à peu près à 55 %, pente mesurée avec +3 % de caractéristiques, gains exprimés en % de caractéristiques équivalent. Paquets de 3 niveaux ou de 3 relances pour réduire le bruit. Précision environ ±0,3 % de caractéristiques par ligne (donc les petits chiffres sont indicatifs).

| Usage | Rang B (J12-J15) | Rangs S, SS (J25-J40) | Rang SSS (J55) |
|---|---|---|---|
| Forge, +3 niveaux sur chaque objet porté (or seul) | 0,5 à 0,9 % pour 1 000 or | 0,0 à 0,17 % | 0,13 à 0,21 % |
| Sorts, +3 niveaux sur chaque sort équipé | 0,11 % | 0,03 à 0,07 % | 0,01 à 0,06 % |
| Objet mystère de niveau maximum (Épique) | 0,19 à 0,24 % | 0,05 à 0,15 % | 0,04 à 0,33 % |
| 3 relances par objet porté | 0,04 % | −0,02 à 0,00 % | 0,00 à 0,02 % |
| Boutique | gain très variable : aucun objet ou 1,2 % pour 1 000 or quand une amélioration existe | idem | idem |

En points de caractéristiques, 1 000 or valent donc 0 à 4 points (une séance en rapporte 0,8 à 1,5). **Seule la forge des premiers rangs est très rentable** : occasionnel 7 au jour 10 : 13,3 % par 1 000 or (19 points) car la règle « +1 point minimum par niveau de forge » domine sur les petits objets (jusqu'au rang C). Au-delà de A, aucun puits ne dépasse 0,35 % par 1 000 or.

Part de l'or dépensée dans des puits qui rendent moins de 0,1 % par 1 000 or (sorts de niveau 9 et plus, relances) : occasionnel 7 63 %, régulier 7 55 %, régulier 11 45 %, acharné 11 87 %. **Question 4 : les joueurs manquent d'or au début (oui : 300 à 900 or par jour au rang D, tout dépensé en sorts et en forge qui rapportent beaucoup, bon état de tension) et n'en ont pas trop à la fin au sens du stock** (1,4 à 2,6 k à J60 pour l'occasionnel et le régulier), **mais l'or n'a presque plus de valeur de puissance à partir de A**, et l'acharné dispose d'un flux de 7 à 12 k par jour qu'il ne peut convertir en rien d'utile.

OPINION, propositions : (a) un puits « prestige » à partir de S : trois reliques de +1 % de toutes les caractéristiques à 20 k, 60 k et 150 k (au rang S, SS, SSS) ; (b) ramener la croissance du coût des sorts de 1,3 à 1,2 par niveau (234 000 → environ 143 000 or pour passer un sort de 10 à 20) pour que le niveau 20 devienne un objectif de 100 jours pour l'acharné ; (c) enchères : taxe de 8 % → 12 % au-delà du rang SS pour réduire le flux de 7 k à 12 k/jour.

## 7. Social simulé (`social_bots.js`, campagne)

MESURÉ.
- Les 48 personnages : totaux au jour 0 de 30 à 2 171 (médiane 314) ; J60 : 45 à 3 000 (médiane 530) ; J120 : médiane 811. Rythmes : 7 « stagnants » (15 %, aucun progrès jamais), 14 lents (facteur 1,23 à J60), 19 réguliers (1,57), 7 rapides (2,18), 1 fusée (4,11). Les 10 meilleurs bots gagnent environ 7 points de caractéristiques par jour à J60 (un acharné de niveau 11 : 17 à 18).
- Défaut de long terme : croissance proportionnelle sans freinage jusqu'au plafond de 3 000 : 1 personnage plafonné à J60, 5 à J120, **25 sur 48 à J365** (le classement du haut s'aplatit) ; 7 personnages ne bougent jamais.
- Position du joueur dans le classement des rangs (sur 49), médiane : occasionnel 7 : 48 (J1), 38 (J10), 27 (J30), 21 (J60) ; régulier 11 : 47, 29, 16, 10 ; acharné 11 : 47, 25, 14, 8. Avant : 15e à 2e.
- **Rivaux** (personnages à ±25 % de mon total), de J5 à J60 : minimum 4 (occasionnel 7), 5 à 6 pour les autres ; jamais moins de 3 un seul jour ; 5 à 10 en médiane. Le joueur garde donc des rivaux proches du jour 1 au jour 60 dans les six cas. Adversaires dont la puissance est à 106 % de la mienne ou moins : au moins 1 à J1 et 14 à 44 ensuite, jamais zéro.
- **Débutant en arène** : personnage neuf (total 30) : sur 5 adversaires proposés, un seul est battable (« Eudes », bot immobile à 30 points : 43 % de victoires sans séance, 100 % après 5 séances) ; fin du jour 1 (12 séances de niveau 7, total 43) : Eudes 100 %, Aliénor 23 %, les trois autres de rang C à 0 %. Faisable mais **fragile** (un seul adversaire sûr, 3 attaques par jour contre le même). Proposition : ajouter deux débutants de totaux 35 et 55 (stagnants jusqu'à J10).
- Guilde et arène : bilan hebdomadaire de guilde et saison toujours en jeu ; points d'arène du joueur 6e à 27e selon le profil. Pas de tension excessive (2 à 5 victoires par jour).

## 8. Boucle quotidienne

MESURÉ et OPINION.
- **Vrais choix aujourd'hui** : (1) quand dormir et combien (la sieste vaut +21 %) ; (2) où mettre ses derniers points d'énergie : tour (première victoire ≈ 2 fois mieux en or), arène (indifférente en progression : « jamais d'arène » coûte 0,6 % de stats), rejeu ; (3) sorts contre forge contre mystère (rendements très différents, §6.2, mais rien ne l'explique au joueur) ; (4) enchères ou démantèlement pour l'équipement inutile ; (5) la gestion de la guilde. Un vrai choix de progression, il n'y en a pas : équilibrer les six stats reste obligatoire (spécialisation −61 %, hasard −15 %).
- **Raison de revenir dans la journée** : oui mais faible : +36 à +40 énergie pour 3 visites ; neuf visites de 5 minutes ne valent pas mieux que 3. **Demain** : bonus de repos, quêtes, objectifs, boss de guilde quotidien (une attaque par jour), rattrapage d'absence. **La semaine prochaine** : 6 objectifs à 3 paliers (reset hebdomadaire, versement automatique du reste), semaine de guilde, saison de 4 semaines. Bon maillage.
- **Que fait un rang SS au jour 60** (occasionnel 11, SS au J47, total 1 000 à J60) : 5 séances par jour (environ 1,2 point chacune), 3 à 4 étages en dizaine de jours au prix des épreuves du rang SSS à 1 080 de total ; quêtes, objectif de la semaine, boss, arène sans enjeu. Il gagne 14 points de stats par jour et attend un seuil de total (1 080) puis l'épreuve SSS (niveau 11, aide −2 → 9) qu'il réussit en 3 tentatives. C'est un joueur qui attend, avec des routines réussies mais sans décision.
- **Fin de jeu mesurée** (6 graines, 200 jours) : régulier 11 : SSSS J76, SSSS+ J117, étage 100 J121 ; occasionnel 11 : étage 100 J171 ; acharné 11 : étage 100 J89 ; ensuite la tour continue (étage 117 à J200 pour le régulier 11 : une marche tous les 4 à 5 jours, 4,8 points de stats par jour). Régulier 7 : S J35, SS J62, SSS J165 (3 cas sur 6), jamais SSSS. Occasionnel 7 : SSS J152 (4 sur 6). Avant : seul un expert de niveau 14 finissait.

## 9. Incohérences entre règles, textes et code

TROUVÉ par lecture du code et des données :
1. `glossaire.js:23` (mot « énergie ») : « Elle remonte en dormant : 12,5 points par heure » : la régénération éveillée (3 par heure jusqu'à 40) n'est écrite nulle part dans les écrans, le glossaire ni le guide ; le joueur ne peut pas la connaître (aucune lecture de `AG.REGEN` dans `ecrans_*.js`, `glossaire.js`, `app.js`).
2. `ecrans_tour.js:156` : « Un repos en rend 12 par heure » : la règle est 12,5.
3. `glossaire.js:56` (mot « étage ») : « étages 1 à 10 au rang D, 11 à 20 au rang C… » : réel, D 1 à 18, C 19 à 28, B 29 à 38, A 39 à 48, S 49 à 58, SS 59 à 68, SSS 69 à 78, SSSS 79 à 80, SSSS+ 81 et plus.
4. `DEV.md` §5 (`AG.tour.rangRequis`) et `objets.js:128` : même découpage par dizaines obsolète ; `DEV.md` §4 et §5 : « 10 niveaux d'amélioration », `nivMax: 10` alors que `NIV_MAX` est 20 (le §11 dit juste) ; `DEV.md` §11 : « ecrans_profil.js l'affiche encore tel quel » alors que `ecrans_profil.js:153` lit `R.seuilEpreuve`.
5. Niveau des sorts : `puissance` ignore les niveaux 11 à 20 (`combat.js:741`), bots et boss plafonnés à 9 ou 10, joueurs distants ramenés à 10 (§5.9).
6. Rang exigé et rang des objets désalignés sur 56 étages ; `social.js` fixe l'étage des bots par rang continu × 10 (ancien découpage) : un bot de rang C affiche l'étage 10 à 19 alors que le rang C ouvre les étages 19 à 28.
7. Constantes mortes : aucune au sens strict (toutes les constantes définies sont lues). Paramètres neutralisés : `FORGE_FIXE = 0` et `FRAG_PART_VENTE = 1` (`objets.js:36,37`), `AG.MAX_PERSOS` n'est lu qu'à des endroits d'affichage. `AG.NIVEAU_EPREUVE` sert de base pour `seuilEpreuve` : légitime.
8. Cohérence interne vérifiée : `R.seuilEpreuve` et le texte « Aide : 2 niveaux en moins (10 au départ), après N échecs » correspondent ; les mots du glossaire « programme du jour » et « part du jour » lisent `AG.PROGRAMME` ; les parts du jour 100/50/25/10/1 % du glossaire correspondent à `AG.PARTS_JOUR`.

## 10. Problèmes restants classés par gravité

| # | Gravité | Problème | Mesure | Proposition (valeurs) |
|---|---|---|---|---|
| 1 | Haute | Horloge : pardon d'une avance > 7 jours = 10 jours de progression gratuits par tour d'horloge ; énergie −2 650 en reculant pendant un repos | §5.11 | Pardon une fois par 30 jours ; borner `heures` du réveil à `[0, repos.heures]` ; borner l'énergie à `[0, 100]` |
| 2 | Haute | Épreuves SS et plus quasi infranchissables aux niveaux 7 à 9 | SS : 19 tentatives, SSS : 89 (niveau 7) ; mur de 94 jours | Seuils [5,6,7,8,9,10,11,12] et aide à 3 crans [2,4,6], −3 au plus |
| 3 | Haute | Or à haut rang : 45 à 87 % de l'or part dans des puits à moins de 0,1 % par 1 000 or ; 66 % de l'or de l'acharné vient des enchères | §6 | Reliques de prestige (20 k, 60 k, 150 k pour +1 % chacune) ; croissance du coût des sorts 1,3 → 1,2 ; taxe d'enchères 12 % au-delà de SS |
| 4 | Moyenne | Faux choix : programme du jour (≤ 1,5 % d'effet), build équilibré obligatoire | §5.3, §8 | Honneur ×2 et fatigue ×0,5, ou programme « intensif » ; ou suppression |
| 5 | Moyenne | Butin porté à la réception : 26 % (non amélioré) ; niveau de butin gelé sur 8 étages sur 10 | §4 (P5), §5.10 | `BIAIS_SLOT` 0,7 → 0,9 et qualité minimale égale à la qualité portée avec une chance de 50 % pour l'emplacement visé ; lever le plafond de niveau du butin à rang exigé + 10 |
| 6 | Moyenne | Sieste d'1 h = 4,2 fois la régénération éveillée (+21 % de stats, +67 % de séances) | §5.1 | 6 par heure sous 4 h de repos, 12,5 par heure au-delà |
| 7 | Moyenne | Boss de guilde : PV indexés sur le joueur, manipulables de 25 à 33 % | §5.8 | PV fixés par les membres (hors joueur) + part standard du rang |
| 8 | Moyenne | Textes faux ou muets : énergie (12,5 sans la régénération), « étages 1 à 10… », « 12 par heure » | §9 | Réécrire trois textes et DEV.md §4, §5, §11 |
| 9 | Basse | Bots : 7 immobiles, 25 sur 48 plafonnés à 3 000 à J365 ; débutant avec un seul adversaire sûr | §7 | Croissance freinée par un facteur (1 − total/3 000) ; deux débutants de plus |
| 10 | Basse | Puissance affichée sans les niveaux 11 à 20 ; bots et boss à niveau ≤ 10 | §5.9 | `borner(niv, 1, 20)` à `combat.js:741`, bots avec `min(20, 1 + 2 × rang)` |
| 11 | Basse | Fin de jeu bimodale (J89 à J171 contre jamais) et contenu après l'étage 100 mince | §8 | Au-delà : saisons de la tour (récompense mensuelle) |
| 12 | Basse | Fragments quasi gratuits via mystères de niveau 1 (14 à 17 or) | §5.4 | Fragments rendus par un objet mystère ÷ 3 si niveau < niveau max − 10 |
| 13 | Basse | Régression légère du début de tour pour l'occasionnel (étage 10 en J9 contre J7) | §3.1 | Étage 10 : −5 % de PV du boss |

## 11. Ce qui est réussi

- Les murs d'épreuve d'avant S ont presque disparu et l'aide est impossible à exploiter (échouer exprès ne rapporte jamais) : très bon dosage pour le rang C à S.
- Le social est vivant et crédible sur 60 jours : rivaux proches, classement mobile, boss de guilde vaincu avec une prime, bilans hebdomadaires.
- Le rejeu est désamorcé proprement (décroissance par étage et par jour) et l'étage du jour rend le rejeu ludique sans le rendre dominant.
- Le rattrapage d'absence est généreux sans être exploitable (3 jours perdus : −3 % de stats).
- Les objectifs de la semaine sont bien dosés (18 à 20 % de l'or, 18 à 30 objets en 60 jours) et donnent un cap d'une semaine ; les hauts faits sont variés et peu exploitables.
- Aucune boucle de création d'or dans la forge, la relance, le mystère et les enchères ; la relance à prix croissant empêche l'objet parfait ; le niveau 20 des sorts est un puits cohérent (+6 à +8 % pour 234 000 à 351 000 or par sort).
- La forge des premiers rangs est une vraie décision économique (jusqu'à 13 % de puissance par 1 000 or au rang C), exactement ce que devait être « l'or rare au début ».
- Le fichier `dist/index.html` est à jour de `src/`.

## 12. Fichiers

Scripts (dans `jeu/tests/contre_gestion/`) : `charge.js` (chargement et horloge), `sim.js` (simulateur, option `AVANT=1`), `campagne.js` (60 ou 200 jours), `tableaux.js` et `analyse.js` (tables, murs, trajectoires, or, social), `f_horloge_energie.js`, `f_energie_sim.js`, `f_epreuve.js`, `f_programme.js`, `f_forge.js`, `f_fragments.js`, `f_mystere.js`, `f_objectifs.js`, `f_rejeu.js`, `f_absence.js`, `f_boss.js`, `f_comp20.js`, `f_decalage.js`, `f_boutique.js`, `f_choix.js`, `exp_relance_boucle.js`, `eco.js`, `social_bots.js`. Résultats bruts : `resultats/camp_*.json` (après), `resultats/avant_*.json` (avant), `resultats/camp_*_hz.json` (horizon 200 jours), tables texte `tab_*.txt`, `murs_*.txt`, `or_*.txt`, `social_apres.txt`, `traj_*.txt`, `eco_*.txt`, `comp20.txt`.

Relancer : `node campagne.js regulier 7 20 60` (ou `AVANT=1 node campagne.js …`), puis `node tableaux.js` et `node analyse.js murs|traj|social|or`.
