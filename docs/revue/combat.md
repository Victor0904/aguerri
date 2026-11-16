# Aguerri : revue critique du système de combat

Méthode : moteur `AG.combat.simuler` exécuté tel quel (graines contrôlées, ~0,06 ms par combat, ~17 000 combats/s/cœur). Scripts dans `jeu/tests/revue_combat/`, résultats bruts dans `data/`, captures dans `captures/`. Rien n'a été modifié dans `src/`, `dist/`, `img/`, `build.py` (la variante « consommateur conditionnel » est une copie, `combat_condition.js`).

Convention : **[M]** = mesuré (avec taille d'échantillon), **[O]** = opinion.

## Verdict en cinq lignes

1. Le réglage compte énormément [M] : réglage trouvé 96 % de victoires contre le réglage par défaut (51 % en moyenne), soit environ +45 points, l'équivalent de +11 % de caractéristiques.
2. Mais l'outil et le jeu ne le disent pas : l'analyse atteint environ un tiers du potentiel (56 → 68 % contre 92 % atteignables), et affiche parfois « Réglage propre » alors que +30 points existent [M].
3. Le méta est une course aux armements : réglé contre réglé, on retombe à 23-68 % et un réglage pensé pour le mauvais adversaire fait 47 % contre 78 % pour le bon [M]. Le joueur n'a aucun moyen de comparer deux réglages sur N combats.
4. Sous optimisation la diversité s'effondre : 21 compétences sur 72 ne sont jamais utilisées, silence et vol de mana sont obligatoires, le guerrier est structurellement faible (14-43 % global) [M].
5. Le hasard d'un combat (critiques surtout) pèse autant qu'un réglage, et les combos ratés sont muets dans le visualiseur [M] ; l'interface de réglage elle-même est soignée [O].

## 1. Le réglage compte-t-il ? (Q1)

Conditions : stats totales 300 (le moteur est invariant d'échelle : résultats identiques à 300/1000/2000), adversaires = champ des 6 classes en réglage par défaut. Combats : 1200 par cellule de réglage (100 graines x 6 adversaires x 2 côtés), 600 pour les mauvais réglages, 150 réglages aléatoires x 96 combats, 720 par cellule de stats. Recherche : recuit simulé / recherche locale (choix, ordre, mode, minuteurs), graines d'entraînement, de sélection et de test disjointes.

| Réglage (victoires contre champ par défaut) | 3 empl. | 4 empl. | 5 empl. |
|---|---|---|---|
| Défaut | ~51 % (47-56) | ~51 % | ~51 % |
| Ordre inversé (moy.) | 53 % | 46 % | 29 % |
| Minuteurs 30 s | 5-7 % | | |
| Consommateur sans poseur | 21-29 % | | |
| Minuteurs désynchronisés | 27-40 % | | |
| Plausible aléatoire (150 réglages) | médiane 35 %, p10 6 %, p90 66 %, max ~80 % | | |
| Meilleur trouvé (6 premières compétences) | 88 % | 86 % | 72 % |
| Meilleur trouvé (pool 12) | 96 % en moyenne (91-100) | | |

Remarques [M] : le réglage par défaut de l'assassin est battu par son propre ordre inversé (assassin 63/74/60 contre 50/50/55 ; archer à 3 empl. 56 contre 47). Avec seulement les 6 premières compétences, mage et archer à 5 emplacements plafonnent à 56 % et 54 %, le barde monte à 95 %.

### Réglage contre caractéristiques

| Multiplicateur de stats | Défaut | Réglé |
|---|---|---|
| x0,8 | | 6 % |
| x0,9 | 4 % | 59 % |
| x1,0 | 51 % | 96 % |
| x1,05 | 80 % | |
| x1,1 | 95 % | |
| x1,2 | 100 % | |

Le réglage compense en moyenne **11 % de stats** (r50 = 0,886). Par classe : barde 15,5-16,9 %, paladin 16,4-17,3, archer 11,9-13,2, assassin 10,4-12,2, mage 11,0-11,2, guerrier 7,8-11,1. Les rangs de la tour dont le plancher équivaut à 11 % de stats : D 1,0 ; C 1,5 ; B 1,7 ; A 2,1 ; S 2,6 ; SS 3,1 ; SSS 3,5 ; SSSS 4,0.

Comparaison avec le niveau de compétence (réglage par défaut, contre champ niv 1) : niv 1 49 %, niv 3 63 %, niv 5 73 %, niv 10 90 %. Le levier gratuit « réglage » vaut donc autour de 10 niveaux de compétence [M].

Les tests du dépôt (`timers.js`, `pente.js`, `constructions.js`) donnent des écarts de 3 à 38 points, « inversé 46 % contre 50 % », dispersion max 13 points : ils sous-estiment le levier car ils ne testent que des constructions raisonnables [M].

Le gain est relatif à l'adversaire : réglage A (contre défauts) face aux cinq autres A à 5 empl. : 23 à 68 % (guerrier 23, paladin 48, mage 49, barde 65, archer 68) ; les défauts contre le méta font 2-8 % ; un réglage B (meilleure réponse) fait 34-82 % contre le méta. Aucun équilibre après 2 tours [M].

Généralisation (A, 5 empl., étages 41-100, 40 combats par classe x étage) : ennemis normaux 87 → 99 %, boss 70 → 97 %. Le gain apparaît pour tous les types de mécaniques [M].

## 2. Profondeur (Q2)

Dépendance à l'adversaire (5 empl., 200 combats par cellule) [M] :

| | Moyenne |
|---|---|
| Réglage générique | 66,6 % |
| Spécialisé contre l'adversaire réel | 77,7 % |
| Spécialisé pour un autre adversaire | 47,4 % |

Par classe, générique → spécialisé : guerrier 35 → 69 (contre le mage 6 → 85), paladin 66 → 82, barde 82 → 91, archer 76 → 84, assassin 65 → 64, mage 75 → 77. Les 6 spécialisations d'une classe utilisent 3 à 6 jeux de compétences distincts : il y a de la profondeur réelle, pas de build dominant unique, mais de nombreux réglages sur un plateau.

Valeur marginale d'une compétence interdite (5 empl., 720 combats contre méta + défauts, bruit ±4) [M] :

| Catégorie | Compétences (écart de victoires) |
|---|---|
| Indispensables (<= -10) | siphon arcanique -29, flèche de silence -26, rafale de lames -25, refrain moqueur -19, sceau du croisé -19, flèche enflammée -14, choc thermique -13 |
| Utiles (-5 à -10) | vol d'énergie -10, lame aiguisée -9, pas de l'ombre -8, coup de maître -8, riposte de fer -7, météore -6 |
| Jamais choisies (0 sur ~19 meilleurs réglages par classe) | 21 sur 72 : cri de guerre, coup de bouclier, exécution, écrasement, danse des lames, coupe-gorge, frénésie, marque du chasseur, tir chargé, volée, oeil de faucon, trait explosif, hymne de vaillance, chant ardent, finale flamboyante, ballade prolongée, lance de glace, barrière arcanique, foudre, mot de silence, châtiment |

Environ 30 compétences sont rares (<= 2 sur 19). Les compétences tardives (7-12) dominent. Les consommateurs « de base » (poseur puis consommateur simple) sont absents : les imposer coûte assassin -16, archer -12, mage -7, paladin -6, barde -3, guerrier +1 [M].

Nouvelles mécaniques [M] : silence = seule la flèche de silence (6,5 s) est obligatoire, dissonance et mot de silence (3 s) ne sont jamais choisis ; vol de mana = siphon obligatoire, harmonie volée optionnelle ; incantation : météore -6, blizzard 0, prière +8 ; riposte : riposte de fer -7, égide +8 ; critique prêt -8/-9 ; « selon » (choc thermique -13, charge brutale 16/19) fort ; cumuls, fenêtres, purification, sacrifice : optionnels ou rares. [O] Le déni (silence, drain de mana) domine parce que les compétences sont l'essentiel des dégâts : l'attaque de base ne vaut que ~40 % de la puissance, « sans aucune compétence » gagne 0 %.

## 3. Équilibre entre classes (Q3)

Victoires moyennes de chaque classe contre les 5 autres (guerrier / assassin / archer / barde / mage / paladin), 300 stats, 5 empl. sauf mention. [M]

| Configuration | G | As | Ar | Ba | Ma | Pa | Pire duel | Duels >= 70 % | >= 80 % |
|---|---|---|---|---|---|---|---|---|---|
| Défaut 3 empl. | 48 | 49 | 51 | 49 | 47 | 56 | 71 | 1 | 0 |
| Défaut 4 empl. | 47 | 47 | 46 | 57 | 51 | 52 | 78 (barde>paladin) | 4 | 0 |
| Défaut 5 empl. | 54 | 51 | 51 | 49 | 43 | 52 | 73 | 1 | 0 |
| Réglé A 3 empl. | 43 | 36 | 58 | 44 | 35 | 84 | 93 | 6 | 3 |
| Réglé A 4 empl. | 42 | 45 | 55 | 51 | 43 | 65 | 96 | 6 | 2 |
| Réglé A 5 empl. | 22 | 51 | 67 | 66 | 49 | 46 | 92 (mage>guerrier) | 7 | 3 |
| Réglé B 5 empl. | 14 | 43 | 73 | 54 | 57 | 60 | 97 (barde>guerrier) | 8 | 4 |

Par défaut l'équilibre est bon (44-56 % global, 0 duel à 80 %). Les matrices varient beaucoup avec le nombre d'emplacements (paladin contre guerrier : 46 % à 3 empl., 74 % à 4, 61 % à 5). Sous optimisation, il apparaît 2 à 4 duels à sens unique (>= 80 %) sur 15, et le guerrier devient la classe sacrifiée (D de base 62,6 contre 76-88 pour les autres). Archer, paladin, barde sont récompensés. [O] Un joueur qui règle bien un guerrier face à un mage ne peut pas gagner : le jeu récompense le réglage mais pas toutes les classes de la même façon.

## 4. Chance et lisibilité (Q4)

Largeur de hasard d'un duel (réglages par défaut, 6 duels, 400 combats par point) : passer de 25 % à 75 % de victoires demande 4,5-9,8 points de stats, de 10 % à 90 % : 10-17,5. Un réglage vaut ~11 % de stats : **le hasard d'un seul combat a la même ampleur que la valeur du réglage** [M].

Ablation (15 paires, 300 combats chacune ; taux moyen du résultat minoritaire) [M] :

| Sources de hasard actives | Résultat minoritaire | Paires tranchées |
|---|---|---|
| Tout | 39,4 % | 0 |
| Sans forme du jour | 38,0 | |
| Sans variation +-25 % | 38,2 | |
| Sans critiques | 16,2 | 8 |
| Sans esquives | 22,5 | 4 |
| Sans critiques ni esquives | 4,8 | 14 |
| Sans les quatre | 1,0 | 15 |

Les critiques dominent, puis les esquives ; forme du jour et variation sont négligeables. Corrélation avec la victoire : critiques 0,53-0,63, esquives 0,38-0,44, forme du jour 0,11-0,21. Duel serré guerrier/mage (A gagne 44 %) : A gagne 81 % avec plus de critiques contre 25 % avec moins (1500 combats).

Séries de 50 graines : duel serré, durée 23-46 s (médiane 39,7 s), vie restante du vainqueur médiane 12 % ; duel déséquilibré (82 %), 40-69 s ; duels réglés 15-44 s (médiane ~27-30 s). Environ 4 % des combats par défaut à 4 emplacements finissent au délai maximum. [M] Environ 91 % des combats à 3 empl. durent 25-70 s.

Lisibilité [M/O] : l'écran d'analyse (onglet Chronologie) permet de comprendre une défaite (« Coup chargé encaissé », « Châtiment lancée à vide »), c'est un point fort. En revanche il affiche le nombre de critiques sans indicateur « chance par rapport à l'attendu », et dans le visualiseur un combo raté (Déflagration sans Enflammé : 89 dégâts au lieu de 3126) est silencieux : le journal dit seulement « lance Déflagration : 89 dégâts » alors qu'un combo réussi déclenche « Combo x3,4 » en grand (captures `montage_rv_combo` et `montage_rv_vide` vues).

## 5. La tour comme banc d'essai (Q5)

Joueur de référence (`AG.tour.reference`, stats x1,1), 6 classes x 10 boss, moyennes sur les classes [M] :

| Variante | Victoires |
|---|---|
| Défaut | 76 % (4-100) |
| Ordre inversé | 64 % |
| +10 % de stats | 98 % |
| +20 % de stats | 100 % |
| Réglé contre le boss | 98 % |
| Réglé pour le boss sans sa mécanique, joué sur le boss | 95 % |
| Réglé, minuteurs décalés de +2 s | 92 % |

Le réglage équivaut ici à ~8 % de stats (r50 0,959 → 0,882). L'ajustement propre à la mécanique du boss ne vaut que +3 points : l'essentiel du gain est générique (alignement des combos). Boss par boss, défaut / réglé : 10 : 81/90 ; 20 : 82/99 ; 30 : 78/100 ; 40 : 81/98 ; 50 : 70/96 ; 60 : 80/98 ; 70 : 76/98 ; 80 : 64/100 ; 90 : 77/99 ; 100 : 71/100.

Trois boss en détail [M] : boss 80 (soins du boss) est la vraie exception : paladin 4 % par défaut, 100 % réglé, 15 % si les minuteurs sont décalés ; l'analyse trouve « Interromps ses soins ». Boss 20 et 60 se passent surtout par le réglage générique.

Conseils de la tour appliqués à la lettre (ma lecture, moyenne sur les classes, 300 graines) :

| Boss | Défaut | Conseil de la tour | Conseil de l'analyse | Trouvé par recherche |
|---|---|---|---|---|
| 20 | 82 | 79 (guerrier 93 → 49) | 86 | 99 |
| 60 | 80 | 77 (inapplicable pour archer et barde, sans étourdissement ni défense) | 82 | 98 |
| 80 | 64 | 93 (paladin 4 → 95, assassin 45 → 100) | 78 | 100 |

Le conseil de la tour (« garde tes gros coups pour 14 s ») et l'analyse (Frappe lourde en minuteur 1,5/11) donnent des horloges opposées pour le boss 20 [M]. Pour l'assassin au boss 80 l'analyse dit « il manquait de la puissance » alors qu'un simple minuteur donne 100 %.

## 6. Outillage (Q6)

**Écran de compétences** [M/O] : réussi (voir section « Ce qui est réussi »). Manques : choix de l'adversaire (mannequin seulement), aucun chiffre de dégâts absolu, aucun outil de comparaison. Un combo de mage demande ~9 appuis.

**Frise de 90 s contre un vrai combat** (60 combats réels par cas) [M] : erreur sur le nombre de lancers 0,29 pour ~3 lancers ; premier lancer +-0,3 s (minuteurs : 0,22 lancer, 1,7 s) ; taux de combo prédit 46 % contre 41 % réel en moyenne, mais par compétence l'erreur moyenne est ~22 points et atteint 55. La frise ignore silence et étourdissements de l'adversaire et ne déclenche jamais les soins automatiques (l'écran le dit).

**Conseils de l'analyse appliqués à la lettre** (300 graines fraîches par cas, niveau recalé pour une base de 20-65 %) [M] :

| Série | Cas | Mieux / neutre / pire | Gain moyen |
|---|---|---|---|
| 1 (bases hautes) | 9 conseils | 7 / 2 / 0 | +8,9 |
| 2 (niveau recalé) | 7 conseils | 6 / 1 / 0 | +22 (ex. +39, +28, +36, +20) |

Sur 12 cas : base 56,0 %, après conseil 67,9 %, potentiel trouvé par recherche 92,4 % (le conseil capte environ un tiers). 6 cas sur 12 n'ont aucun conseil actionnable alors que +32 points sont atteignables. Textes faux ou vagues : « Réglage propre : 4 combos sur 4 » (mage 57 → 84 possible), « Le réglage ne cache pas de gros défaut : monte tes caractéristiques » (paladin contre boss 60 : 100 % possible), « Pas de meilleur réglage trouvé » (assassin 63 → 98). Le conseil n'est pas stable d'une graine à l'autre (réanalyses faisant passer 92 → 82 et 85 → 81) et sa vérification n'utilise que 16 graines fixes. Une recherche légère (300 évaluations, 12 graines, ~0,35 s en Node) atteint 90,7 % contre 92,4 % pour la recherche complète.

Captures regardées : `comp_0`, `comp_s0`, `comp_s1`, `montage_rv_combo`, `montage_rv_vide`, `an1_0_Résumé`, `an1_1_Compétences`, `an1_2_Chronologie`.

## 7. Changements proposés (8 au plus, classés effet/effort)

| # | Changement | Mesure qui le justifie | Effort |
|---|---|---|---|
| 1 | Bouton « Comparer sur N combats » (100-200) contre un adversaire ou boss choisi | 20 combats détectent un écart >= 20 pts dans 91-100 % des cas mais seulement 54-63 % pour 2-7 pts ; 200 combats = ~12 ms ; adaptation = +11 / -19 pts | Faible |
| 2 | Condition sur les consommateurs en auto (« seulement si l'adversaire a l'état ») | Copie patchée, défauts contre champ défaut, 100 graines : 50,9 → 63,8 % (3 empl.), 50,2 → 75,5 % (4), 49,5 → 63,1 % (5), sans minuteur | Moyen |
| 3 | Analyse honnête : supprimer « Réglage propre » faux, ajouter une recherche légère (~0,4 s) | 56 % → 68 % (conseil actuel) contre 91 % (recherche légère) | Moyen |
| 4 | Plusieurs préréglages sauvegardés par classe | Générique 66,6 % ; spécialisé 77,7 % ; mauvais adversaire 47,4 % | Faible |
| 5 | Indicateur de chance dans l'analyse (critiques et esquives par rapport à l'attendu) | Critiques favorables : 81 % contre 25 % de victoire sur un duel serré | Faible |
| 6 | Frise contre un adversaire ou un boss choisi, avec superposition des mécaniques | Erreur de combo ~22 pts (jusqu'à 55) ; décalage de minuteurs : moyenne -6 pts, jusqu'à -85 | Moyen/élevé |
| 7 | Valeur estimée (dégâts par mana, dégâts attendus) sur les cartes de compétence | Écart de -29 pour le siphon contre ~0 pour d'autres, invisible pour le joueur ; 21 compétences jamais utilisées | Moyen |
| 8 | Rééquilibrage ponctuel : silence 6,5 s contre 3 s, siphon, multiplicateurs des consommateurs de base, 21 compétences mortes, guerrier, ordre par défaut de l'assassin | Sections 2-3 | Variable |

## Problèmes classés par gravité

**1. Le réglage par défaut et l'outil d'analyse laissent ~45 pts (≈ 11 % de stats) sur la table, avec une fausse assurance.** Mesuré : 51 % → 96 % ; l'analyse capte 56 → 68 % sur 92 % atteignables, et dit « Réglage propre » dans des cas à +27 pts. Conséquence pour le joueur : il croit être optimal et cherche des stats, alors que 10 niveaux de compétence équivalent à un réglage. Propositions 1, 3, 4.

**2. Course aux armements sans outils pour la mener.** Mesuré : réglé contre réglé 23-68 %, mauvais adversaire 47 % contre 78 %, aucun équilibre après 2 tours. Le joueur doit deviner et n'a que la frise contre mannequin. Propositions 1, 4, 6.

**3. Diversité pauvre et classes inégales sous optimisation.** Mesuré : 21/72 compétences jamais utilisées, silence et siphon obligatoires, combos de base pièges, guerrier 14-43 % global, duels à sens unique à 92-97 %. Propositions 2, 7, 8.

**4. Conseils de la tour parfois faux et en désaccord avec l'analyse.** Mesuré : guerrier boss 20 de 93 à 49 % en suivant le conseil, deux classes sans application possible au boss 60, horloges opposées. Le mur de soins du boss 80 est une vraie exception bien traitée par la recherche. Propositions 3, 6.

**5. Hasard et lisibilité.** Mesuré : un combat vaut ±3-5 % de stats de hasard (critiques en tête), les combos ratés sont muets, aucune indication « tu as été malchanceux ». Le joueur peut mal attribuer une défaite à son réglage. Propositions 5 et 1.

## Ce qui est réussi

- Écran de compétences : pas de 0,5 s, frise avec combo / à vide / état / recharge, alertes, étiquette « Combo », bloc mana, liens entre cartes (« Pose Gelé (5 s) → consommé par Lance de glace ») [vu sur captures].
- Animation « Combo x3,4 » : lisible et gratifiante [vu].
- Onglet Chronologie de l'analyse : permet vraiment de comprendre une défaite [vu].
- Conseils de l'analyse quand ils existent : corrects et généralisables (16 cas, 0 néfaste, +22 pts en moyenne sur la série recalée) [M].
- Moteur déterministe et reproductible, rapide ; équilibre par défaut serré (44-56 %) ; durées de combat raisonnables [M].
- Levier de réglage gratuit aussi fort que 10 niveaux de compétence : la profondeur existe, il faut surtout la rendre découvrable [M/O].
- La tour fournit un conseil par étage [vu].

## Limites

Les « meilleurs réglages » viennent d'une recherche automatisée ; ils majorent ce qu'un humain atteint. Les bruits : +-4 pts pour les valeurs marginales, ~1,5 pt pour 1200 combats. L'ablation de hasard décale les moyennes et mesure donc une incertitude, pas un équilibre exact. Les « conseils de la tour appliqués à la lettre » reposent sur ma lecture du texte. Les opinions sont signalées [O].
