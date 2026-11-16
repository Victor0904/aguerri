# Aguerri : contre-visite de l'interface

Méthode : Playwright Chrome tactile (`channel='chrome'`), `dist/index.html`, personnage neuf et personnage rang S (40 objets, guilde, 3 ventes d'enchères, 4 préréglages, objectifs en cours), à 390 × 844 et 360 × 640. Scripts dans `tests/contre_ui/` (`s1.py`…`s5.py`, `full.py` = première session, `mesure.py` + `mes.js` = mesures sur 18 écrans et leurs onglets, `feat*.py` = nouvelles fonctions, `agg.py` = agrégation), captures dans `tests/contre_ui/captures/` (planches `mm_*.png`, `m_f390_*.png`). Rien modifié ailleurs. Je n'ai pas relu la première revue avant d'avoir joué la session. Je n'ai pas utilisé les conclusions de `tests/finition/`.
Légende : **[mesuré]** = chiffre relevé dans le DOM ou les pixels ; **[vu]** = constaté sur capture ; **[avis]** = mon opinion.
Limites : la séance de forge est jouée par appui long (événements tactiles CDP), mais seul le mini-jeu de force a été joué à la main ; les cinq autres sont testés seulement dans leur fiche. Les mesures de contraste sont faites sur les écrans (pixels, texte masqué), pas dans les fenêtres modales ni dans le combat. Polices de secours à l'écran, ignorées.

## Verdict en cinq lignes

1. Gros progrès réels et mesurés : zéro cible sous 44 px, zéro texte sous 12 px, couleurs de qualité lisibles, toasts rangés, profil replié (3 744 → 2 092 px), états vides avec action, gains visibles (5,00 → 5,18, « Encore 0,82 pour atteindre 6 »). Le guide en 5 étapes est court, bien dit, et il aide.
2. Le guide a créé un défaut : à l'étape 3 il décale la carte de la tour, et le bouton « Combattre » qu'il demande d'appuyer sort de l'écran (14 px visibles à 390 × 844, 211 px sous la barre à 360 × 640) [mesuré].
3. Le guide s'arrête avant l'équipement : le premier combat donne un objet (« Camail rouillé »), personne ne dit de le porter. Il envoie aussi sur le profil (étape 2) sans y rester [vu].
4. Les nouveaux écrans sont utiles mais mal placés ou peu visibles : programme du jour caché dans « Objectifs », conditions de lancer sans affordance, préréglages placés avant les compétences équipées. Les écrans-fleuves persistent (coffre 5 800 à 6 500 px, enchères 5 200 à 5 900, lexique déplié 6 500+).
5. Prêt pour un test fermé avec des joueurs bienveillants, après trois corrections courtes (bouton de combat visible, étape « équipe-le », noms tronqués dans le combat). Pas prêt pour un public froid.

## 1. Première session (jouée au toucher)

Parcours 390 × 844 complet, 360 × 640 jusqu'à la séance (§ « Appuis » plus bas). Captures `a1_*`, `a2_*`, `a3_*`, `f_390_*`, `a5_*`.

| Étape | Constat | Guide : aide ou gêne ? |
|---|---|---|
| Accueil, création | Inchangés, bons. Grand portrait de Nain désormais distinct [vu] ; la vignette « Nain » reste le même visage que « Humain » [vu]. | n/a |
| Chambre | Carte « Guide · étape 1 sur 5 » + bouton d'or « S'entraîner » mis en avant, « Le reste » en grille 3 × 3 dessous. Je sais quoi faire en 3 s. | Aide nettement. |
| Entraînement + fiche | Cartes avec valeur, « Gain 100 % », bouton « ? ». La fiche de séance fait 5 paragraphes (~85 mots). À 360 × 640 le pied de fenêtre recouvre la ligne « Coût » (contenu 587 px pour 550) [mesuré]. | Aide, mais bavard. |
| Séance | Joue très bien : consigne, « Raté », cœurs, bulle d'aide sur la barre dorée (fermable). | Aide. |
| Fin de séance | « Séance terminée / Dernier niveau réussi 1 / Le niveau 2, affiché en haut, n'a pas été terminé / Points du niveau réussi +0,18 / Part du jour × 100 % / 5,00 → 5,18 / Ce qui aurait donné plus (2 paragraphes) / avertissement 50 % ». Environ 90 mots avant les deux boutons. L'en-tête derrière affiche encore « Niveau 2 » [vu]. | Contenu juste mais trop bavard pour une première fois. |
| Retour | « +0,2 » flottant sur la carte, étape 2 annoncée. Mais la carte affiche 5,2 et la fiche disait +0,18 : trois arrondis différents [vu]. | Aide. |
| Étape 2 « Voir mon profil » | Arrive sur le profil (2 092 px) sans guide ; rien ne dit ce qu'il faut y regarder. Il faut revenir à la chambre pour l'étape 3. | Gêne légère, étape de remplissage [avis]. |
| Tour | **Le bouton « Combattre » est hors de l'écran** (voir § 3). La carte d'ennemi est lisible (« Il encaisse beaucoup et frappe lentement »). | Gêne. |
| Combat | « Mana » est maintenant légendé. Un seul combat ×1 dure 46 à 62 s. Pas de guide pendant le combat : les nombres, « Brisé », « Combo ! ×4,2 » ne sont pas expliqués sur place (les mots sont dans le lexique). | Neutre. |
| Fin de combat | Bon : « Victoire », butin, objectif de rang suivant (« 30,1 / 90 »). Sept actions en dessous. « Estimer ce duel sur 20 combats » est en jaune foncé sur parchemin, presque illisible [vu : `f_390_fin_combat_bas.png`]. | Neutre. |
| Analyse | « Cale Cri de guerre sur tes combos… Mesuré sur 16 combats : dégâts +3 %, **victoires 16 → 15 sur 16** » : le conseil numéro 1 baisse les victoires, sans l'expliquer [vu]. Onglets coupés (« Défense », « Chronologie ») [vu]. | Utile mais dense. |
| Compétences (étape 4) | Arrive sur « Réglages : aucun chargé, Vide Réglage 1 … 6 » : six cases vides avant les trois compétences équipées qui sont plus bas. | Gêne [avis]. |
| Repos (étape 5) | Très clair : durée, énergie au réveil, bonus. Puis « Guide terminé » avec « Compris ». | Aide. |

**Où l'on ne sait toujours pas quoi faire** : (1) après le premier butin, que faire de l'objet ; (2) sur la tour à 360 × 640, où est le bouton ; (3) sur Compétences, par quoi commencer (six cases « Vide » en tête).
**Mots non expliqués sur place** : « Brisé », « combo », « priorité » dans la fiche de compétence (soulignés en pointillés dans certains textes, pas dans les étiquettes ni dans les puces « Pose Brisé / Combo »), « Tirage » dans la liste de butin du combat de tour (non souligné).
**Trop de texte** [avis] : fiche de séance, fin de séance, carte « Objectif » de la chambre (3 paragraphes, ~60 mots, dont « Le rang C débloque : … » tronquée par « … »). Les textes du guide eux-mêmes (une phrase + une aide) sont bien calibrés.
**Retour d'action manquant** : aucun majeur. Toasts bien placés (« Réglage 1 chargé », « 8 objets communs démantelés : 28 fragments »).

### Appuis (depuis la chambre ; guide terminé)
| Action | Avant | Maintenant [mesuré] |
|---|---|---|
| Lancer une séance | 3 | 3 (S'entraîner, carte, Commencer) ; rejouer : 1 |
| Lancer un combat de tour | 2 | 2 (La tour, Combattre), mais défilement obligatoire pour un novice avec le guide ; enchaîner : « Étage suivant » ramène à la tour puis « Combattre » = 2 (inchangé) |
| Équiper un objet | 3 | 3 par l'emplacement (Équipement, emplacement, Équiper) ; 4 par le coffre (Équipement, Coffre, objet, Équiper) |
| Régler un timer | 2 | 2 (Compétences, Timer) pour la première compétence ; « Mes timers » de la tour mène à Compétences. Charger un préréglage : 1 |

## 2. Suivi des problèmes de la première revue

| # | Problème | État | Preuve |
|---|---|---|---|
| B1 | Aucun onboarding, vocabulaire | **Corrigé, avec un effet secondaire** | Guide 5 étapes (`f_390_*`), lexique 4 catégories repliées, mots pointillés touchables. Effet secondaire : « Combattre » hors écran (§3-1) ; équipement absent du guide. |
| B2 | Progression invisible | **Corrigé** | « 5,00 → 5,18 (+0,18) », « Encore 0,82 pour atteindre 6 », « +0,2 » animé, « environ 62 séances » (`a3_390_fin_seance.png`, `a4_390_retour_a.png`). Reste F1. |
| G1 | Cibles < 44 px | **Corrigé** | 0 cible < 44 px sur 18 écrans + onglets × 2 états × 2 tailles (mesure DOM ; test de sanité : un bouton piège de 30 px est bien détecté). Exception : mots du lexique dans une phrase, 16 à 22 px de haut (≈ 8 par écran de chambre). |
| G2 | Texte < 13 px, 9,5 px du profil | **Corrigé** | 0 texte < 12 px ; 0 libellé court entre 12 et 12,5 px sur les mêmes écrans. Je n'ai pas exigé 13 px. |
| G3 | Couleurs de qualité, Mythique = rouge | **Corrigé** | Noms d'objets sur parchemin : aucune valeur sous 4,5:1 (pixels, boutique, coffre, forge, enchères, fiche) ; Mythique en magenta distinct du rouge d'alerte (`mm_eq.png`). Non mesuré sur fond sombre (aucun nom d'objet n'y apparaît dans mes écrans). |
| G4 | Éléments coupés / sous la barre | **Partiel** | Corrigé : « Personnages » (bas 755 < barre 779), filtres d'enchères repliés (1ʳᵉ annonce visible dès 290 px). Non corrigé : onglets de l'analyse toujours coupés (« Défense », « Chronologie ») à 390 ; onglets Boutique/Mystère collés à 360. |
| G5 | Titre écrasé par l'or | **Partiel** | « Compétences », « Équipement » entiers aux deux tailles ; « Hôtel des ventes » reste sur deux lignes à 360 (`mm_360.png`). |
| G6 | Toasts | **Corrigé** | Toast ancré en bas au-dessus de la barre, ne recouvre plus titre ni or (`ft_390_forge_dem.png`). |
| G7 | Écrans trop longs | **Partiel** | Profil replié : 3 744 → 2 092 px (ouvert 4 095 à 4 895). Compétences rang S : 3 627 (inchangé). Coffre 40 objets : 5 532 → 5 796 (390) / 6 461 (360) ; enchères : 4 957 → 5 214 / 5 859 (plus long). |
| G8 | Visionneuse de combat | **Non corrigé** (sauf légende Mana) | « Rôdeur des ca… » toujours tronqué ; journal en une ligne tronquée (« …1920 dé… ») ; à 5 compétences les pastilles sont tronquées (« Brise-g… », « Coup d… », sw 104 pour cw 59) (`ft_390_combat_s.png`). Chevauchement des nombres : non revérifié. |
| G9 | États vides en impasse | **Corrigé** | Emplacement vide, coffre vide : « Chercher en boutique » + « Monter dans la tour » ; emplacement vide avec objets : liste « Dans le coffre » avec « Équiper » (`mm_cr.png`, `mm_ft1.png`). |
| G10 | Jargon dans l'analyse | **Partiel** | Ajout de « Chance », « Meilleur réglage » avec phrase d'explication. Mais les mots « combo », « Brisé », « à vide » du conseil ne sont pas touchables dans le texte du conseil [vu], et le conseil à « victoires 16 → 15 » reste incompréhensible. |
| F1 | Format des nombres | **Partiel** | « 5,0 » cohérent partout ; mais 5,2 / +0,2 / +0,18 pour le même gain. |
| F2 | « Rejouer » sur 2 lignes, « Niveau 2 » | **Corrigé** | « Rejouer (gain 50 %) » tient sur une ligne ; texte explique « Le niveau 2… n'a pas été terminé » (l'en-tête affiche toujours 2). |
| F3 | Cartes de hauteurs inégales | **Corrigé** | Cartes alignées (`a2_390_entrainement.png`). |
| F4 | Sous-titre sur image | **Corrigé** | Aucun contraste < 4,5 mesuré sur les en-têtes. |
| F5 | Barres vides noires | **Partiel** | Gravure dorée visible sur les cartes et objectifs ; le rail reste très sombre [vu]. |
| F6 | « Recevoir » grisé sans raison | **Corrigé** | Quêtes : « 0 sur 3 » + bouton d'action (« S'entraîner », « Aller à la tour ») (`mm_cr.png`). |
| F7 | Réglages (engrenage 40 px) | **Corrigé** | Pastille « Réglages » avec libellé, 44 px. |
| F8 | Fin de combat, 5 boutons de poids égal | **Non corrigé** | Sept actions (S'entraîner, Estimer, Étage suivant, Retour à la tour, Revoir, Journal, Analyser) ; « Analyser le combat » reste le dernier et le plus sombre. |
| F9 | Nain / Humain, icônes plates | **Partiel** | Grand portrait de Nain distinct ; vignette de race identique à Humain. Icônes inchangées. |

Autres points du §3 de la première revue : barre bleue non légendée → **corrigé** (« Mana ») ; comparaison avec l'objet porté → **corrigé** (« Par rapport à … : +8 Force… ») ; filtres d'enchères avant la première annonce → **corrigé** ; durée du combat ×1 (46 à 62 s, seulement ×2 et Passer) → **non corrigé** ; onglets d'analyse qui masquent le contenu → **non vérifié** ; appui long des ± de timer non découvrable, frise collée au réglage → **non vérifiés**.

**Décompte (21 problèmes numérotés B1 à F9) : 12 corrigés (dont 1 avec effet secondaire : B1), 7 partiels, 2 non corrigés.**

## 3. Nouveaux problèmes

### Bloquant
Aucun. Pas d'erreur console sur toutes les sessions, pas de débordement horizontal de page, aucun cul-de-sac observé.

### Gênant

1. **« Combattre » hors écran quand le guide l'exige.** Tour, étape 3 du guide. Mesuré : bouton top 765 / bas 817 pour une barre à 779 (390 × 844) ; top 786 pour une barre à 575 (360 × 640) (`feat4.py`, `ft_360_tour_g3.png`, `mm_360.png`). Le guide dit « Lance le combat de l'étage affiché » alors que le bouton n'est pas visible ; rien n'indique de défiler. Proposition : dans l'étape 3, replier la carte de guide en une ligne sur la tour, ou ancrer « Combattre » dans une barre fixe au-dessus de la barre du bas, ou défiler automatiquement jusqu'à la carte de l'ennemi.
2. **Le guide oublie l'équipement.** Après le premier combat l'objet est « ajouté à ton coffre » ; aucune étape ni pastille ne dit de le porter (le badge « 2 » d'Objectifs est la seule marque). Proposition : étape 4 bis « Équipe ton objet » (une pastille sur « Équipement » + feuille de l'emplacement avec « Équiper » en or).
3. **Étape 2 « Voir mon profil » : étape de remplissage** qui amène sur un écran de 2 000 px sans guide (« profil ouvert » suffit à valider). Proposition : la remplacer par l'étape équipement, ou garder la consigne affichée sur le profil (« Regarde ton total vers le rang C »).
4. **Compétences : préréglages avant les compétences.** Neuf : six cases « Vide Réglage 1…6 » en tête, les trois compétences équipées passent sous la ligne de flottaison à 360 × 640 (`m_f390_c.png`). Proposition : « Équipées » d'abord, préréglages dans une section repliée « Mes réglages ».
5. **Programme du jour : mal placé et peu clair.** Il vit dans Objectifs > Semaine, alors que l'effet est le « Gain 150 % / 70 % » sur l'écran Entraînement, qui ne dit ni d'où il vient ni comment le changer (seul le « ? » en parle). Libellé « Intelligence : gains ×1,5 / Force : gains ×0,7 ». Après appui sur « Programme 2 », l'état choisi est peu lisible (deux cartes aux bords dorés) [vu `ft_390_prog2.png`]. Proposition : déplacer le choix sur l'Entraînement (bandeau « Aujourd'hui : Force à l'honneur ») avec « À l'honneur » / « Fatiguée » en toutes lettres, état choisi coché.
6. **Condition de lancer sans affordance.** `<summary>` en flex : aucun chevron ni marqueur (list-style « disclosure-open » mais pas rendu). On lit « Condition de lancer : aucune » comme une étiquette ; en l'ouvrant : 15 conditions bien conçues (« Il est Brisé », « Ma vie sous 30 % », « Après Frappe lourde ») (`ft_390_cond_ouverte.png`). Proposition : chevron + libellé « Ajouter une condition ».
7. **Combat : noms tronqués.** Ennemi (« Rôdeur des ca… ») et pastilles de compétences à 5 emplacements (« Brise-g… », « Frappe… », « Coup d… ») ; la barre de vie du joueur chevauche « +273 » de régénération [vu]. Proposition : nom sur deux lignes ou 12 px, pastilles avec icône + nom court, régénération en infobulle.
8. **Écrans-fleuves persistants** [mesuré, rang S] : coffre 5 796 (390) / 6 461 (360) ; Hôtel des ventes 5 214 / 5 859 ; lexique déplié 6 541 / 6 872 ; hauts faits 3 998 (jusqu'à 5 362 déplié) ; compétences 3 627 / 3 742 (frise comprise 4 676). Proposition : coffre en grille d'icônes + détail au toucher ; hauts faits repliés par catégorie (déjà accordéons, mais Recevoir/Accompli détaillés partout) ; lexique en recherche.
9. **Fenêtres dont le pied recouvre le contenu.** Fiche de séance à 360 × 640 (contenu 587 / fenêtre 550) ; fiche d'objet du coffre : « Mettre aux enchères » à moitié sous « Vendre / Équiper » ; achat mystère : barre d'achat recouvre l'explication [vu `mm_ft1.png`]. Proposition : marge basse = hauteur du pied fixe + 16 px.
10. **Contrastes faibles sur quelques éléments** [mesuré, pixels] : préréglages non sélectionnés « Réglage 1 / 5 compét. » 1,9 à 2,2:1 (ce sont des boutons actifs) ; puce « Bonus » blanc sur or 2,3:1 ; puce « Défense » 3,0:1 ; étiquettes d'emplacements vides du profil (« Arme », « Casque »…) 2,5:1 ; « Tout récupérer » 3,7:1 ; bouton « Puissance 38, plus faible » vert 4,0:1 ; « Énergie : 100 sur 100 » de la tour 3,7:1. Proposition : texte clair sur fond plus sombre pour les préréglages et puces, vert plus foncé.
11. **Fin de combat : action principale incertaine.** Sept boutons, « Estimer ce duel » en lien jaune illisible, « Analyser le combat » en bas et sombre. Proposition : « Étage suivant » (or) + « Retour à la tour » ; « Analyser », « Revoir », « Journal », « Estimer » dans un bloc replié « Comprendre ce combat ».
12. **Conseil d'analyse qui dégrade le résultat.** « victoires 16 → 15 sur 16 » avec « dégâts +3 % » présenté comme conseil n°1 (`f_390_analyse.png`). Proposition : ne montrer que les conseils qui ne baissent pas les victoires, ou le dire (« un peu plus de dégâts, un peu moins sûr »).

### Finition
- **Trop de texte** [avis] : fin de séance (~90 mots) et fiche de séance (~85 mots) ; viser 35 mots avec « Voir le détail ». Carte « Objectif » de la chambre : 3 paragraphes ; garder la barre et une phrase.
- **Mots touchables dans la phrase** : 8 par chambre, 16 à 22 px de haut (exception acceptée), mais plusieurs sont collés sur une même ligne ; risque de faux appuis [avis].
- **Chambre** : deux boutons « S'entraîner » (principal + carte Objectif) ; « Profil » et « Objectifs » partagent la même étoile.
- **Navigation** : « Entraînement » touche les bords à 360 ; onglets « Boutique » et « Mystère » collés ; filtres d'enchères qui défilent sans indice (2 rangées mesurées).
- **Analyse** : onglets coupés des deux côtés sans indice de défilement.
- **Nombres** : 5,2 / +0,2 / +0,18 pour un même gain.
- **Démantèlement des communs** : un appui, aucune confirmation, aucun retour en arrière (confirmation présente à partir d'Épique) ; acceptable pour des communs [avis].
- **Rythme** : « il te manque 60 points, soit environ 62 séances » (rang C), « 83 séances » (rang SS) : honnête mais décourageant à lire dès la première minute [avis].

## 4. Nouveaux écrans et fonctions

| Fonction | À quoi ça sert, se comprend ? | Placement | Cohérence |
|---|---|---|---|
| Objectifs > Semaine | Six objectifs, trois paliers, « versé en fin de semaine » : clair. Bouton « Recevoir » seulement sur l'accompli. | Bon : dans « Le reste », badge de nombre. | Même carte parchemin que Quêtes. |
| Objectifs > Hauts faits | « 10 hauts faits sur 38 », paliers par catégorie : clair. | Idem. | 4 000 px (rang S) ; « Accompli » placé avant « Recevoir » : lecture bizarre. |
| Programme du jour | Concept compris seulement avec le « ? » ; libellés techniques. | **Mauvais** (§3-5). | Incohérent avec la pastille « Gain 150 % » de l'Entraînement. |
| Lexique | Utile, bien rangé (4 catégories : Progression, Combat, Tour et arène, Équipement), accessible depuis Réglages et la chambre. | Bon. | Les mots-bulles « ? » dans la phrase sont une bonne idée. |
| Forge avec fragments | Fragments (400), coût en or + fragments, « 7 → 8 », « Les effets spéciaux ne changent pas » : lisible. | Bon. | La forge démantèle et améliore dans le même écran : densité forte. |
| Démantèlement | Un bouton (« Démanteler les 8 objets communs ») ; confirmation sur Épique+ ; toast chiffré. | Bon. | Cohérent. |
| Objets mystère | Prix par qualité, « C'est un pari : en moyenne l'objet se revend à environ 80 % du prix », fiche d'ouverture avec comparaison et « Encore un ». Très honnête. | Bon (5ᵉ onglet). | Barre d'achat fixe recouvre le texte explicatif (§3-9). |
| Comparer deux réglages | A et B, adversaire, nombre de combats, intervalle de confiance, « Écart non significatif… » : compréhensible pour un joueur motivé. Écran de 1 182 px à chips toutes pareilles. | Bon (bouton sous la frise). | Trop de puces de même poids [avis]. |
| Recherche du meilleur réglage | « 268 réglages essayés… une recherche courte ne prouve pas… » : honnête, mais l'écran du premier combat affiche « Pas de meilleur réglage trouvé » en conseil n°2 sans bénéfice. | Dans l'analyse : bon. | Voir §3-12. |
| Préréglages | 6 cases, charger = 1 appui, renommer, vider, « Pour la tour / pour l'arène / pour la défense » : puissant. | **Mauvais** pour un novice (§3-4). | Cohérent. |
| Conditions sur compétences | 15 conditions claires, phrase d'aide. | Enfouies (§3-6). | Cohérent. |
| Indicateur de chance | « Chance : moyenne / favorable… 4 sur 11 coups (attendus : 2) » + phrase d'explication : bon. | Bon. | Un peu long en fin de combat (répété, avec « Estimer »). |
| « À vide » | Légende de la frise, glossaire (« lancer à vide »), compteur « Lancers à vide » : compris. | Bon. | Un mot à rapprocher de « Brisé » dans la bulle. |

## 5. Régressions (ce qui marchait avant et marche moins bien)

1. **Combattre n'est plus visible à l'arrivée sur la tour** quand le guide est affiché (était visible, `1_17_tour.png`). [mesuré]
2. **Coffre et enchères plus longs** : 5 532 → 5 796 px (390), 4 957 → 5 214 px (enchères) [mesuré, rang S].
3. **Compétences** : les préréglages ajoutés repoussent les compétences équipées sous le pli (360 × 640) [vu].
4. **Appuis** : aucun appui en plus pour séance, combat, équipement (par emplacement) ou timer. Équiper depuis le coffre = 4 appuis [mesuré].
5. **Sections repliées** : aucune ne cache l'essentiel (profil : caractéristiques ouvertes ; filtres d'enchères : repliés, la première annonce passe devant). Sauf : le programme du jour est derrière Objectifs (§3-5).
6. **Fin de combat** : de cinq boutons à sept [vu].

## 6. Mesures globales

Total sur 18 écrans (+ 33 onglets) × neuf/rang S × 390/360 :
- Cibles < 44 px : **0** (hors mots du lexique en phrase).
- Textes < 12 px : **0**.
- Débordement horizontal de page : **0**. Rangées qui défilent sans indice : 2 (filtres d'enchères).
- Troncature par ellipse ou coupe : 1 en dehors du combat (« Coup de bouclier » 169 / 167 px, rang S, 360) ; en combat : 5 pastilles + nom d'ennemi.
- Éléments recouverts par la barre du bas : 0 (le dernier bouton de chaque écran est au-dessus de la barre). Recouverts par un bouton fixe dans une fenêtre : 2 (fiche du coffre, achat mystère).
- Contrastes : noms de qualité ≥ 4,5:1 sur parchemin ; secondaires faibles listés §3-10.
- Hauteurs (neuf, rang S, 390) : chambre 1 285 / 1 114 ; profil replié 2 092 / 2 513 ; tour 779 / 812 ; compétences 2 429 / 3 627 ; objectifs 1 887 / 1 925 ; hauts faits 989 / 3 998 ; équipement 1 218 / 1 471 ; enchères 5 214 / 5 284 ; coffre (rang S) 5 796 ; forge (rang S) 4 189.

## 7. Ce qui est réussi

- Le guide : une consigne, un bouton qui brille, une étape qui se valide toute seule, un message de fin qui s'efface. Le texte du guide est court.
- La fin de séance chiffrée (« Au niveau 6, tu aurais gagné +1,2 au lieu de +0,18 ») : rare et motivant.
- Le repos (durée, énergie au réveil, bonus) et l'objectif de rang exprimé en séances.
- Les raisons de blocage affichées, la comparaison avec l'objet porté, les couleurs de qualité enfin lisibles avec un Mythique magenta.
- Objets mystère, comparaison et recherche de réglages : honnêtes sur le hasard et la marge d'erreur.
- Lexique repliable, mots soulignés touchables, états vides avec action, quêtes avec bouton d'action.
- Aucune erreur console, aucun débordement de page aux deux tailles.

## 8. Est-ce prêt à être montré à des joueurs ?

**Pas encore à un public froid ; oui, à un test fermé de quelques joueurs, après trois corrections courtes.**
[Mesuré] Plus aucune cible ou texte sous les planchers, pas d'erreur, parcours courts. [Avis] La première session fonctionne et le guide fait son travail sur 4 étapes sur 5, mais l'étape 3 (la tour) casse la confiance à 360 × 640 : le joueur est invité à combattre sans voir le bouton, et il n'est jamais invité à équiper son premier objet. Avant de montrer : (1) rendre « Combattre » visible dans l'étape 3 ; (2) ajouter l'étape « équipe ton objet » ; (3) corriger les noms tronqués du combat. Ensuite, regarder trois joueurs réels jouer 10 minutes sans rien dire. Les écrans-fleuves, le contraste des puces et les nouveaux écrans avancés (préréglages, conditions, programme du jour) peuvent attendre après ce test.
