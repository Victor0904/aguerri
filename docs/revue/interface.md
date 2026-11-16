# Aguerri : revue critique de l'interface (designer de jeux mobiles)

Méthode : Playwright Chrome tactile. Première session réelle à 390 × 844 (vraies pressions, captures `tests/revue_ui/captures/1_*.png`), puis tour de 18 écrans + 5 onglets d'équipement en personnage neuf et en personnage rang S (40 objets) à 390 × 844 et 360 × 640 (`t_<état>_<taille>_<écran>.png`, planches `mA`…`mK.png`, mesures `mesures_*.json`). Scripts dans `tests/revue_ui/`. Rien n'a été modifié ailleurs.
Légende : **[mesuré]** = chiffre relevé dans le DOM/pixels ; **[vu]** = constaté sur capture ; **[avis]** = mon opinion.
Limites : un seul combat/séance rejoués plusieurs fois, bot de vente non simulé (pas de vente de joueur dans la base factice), polices de secours à l'écran.

## Verdict

1. L'identité médiévale est réussie sur les écrans « vitrine » (accueil, chambre, tour, combat) : images peintes, or/bois/parchemin, titres gothiques, cohérents.
2. Le cœur du jeu (séance de mini-jeu, combat, analyse) est lisible, avec de bons retours, et les parcours courants sont courts (2 à 3 appuis).
3. Le point faible n'est pas le style mais l'accueil du novice : aucun fil conducteur, un vocabulaire de jeu (Brisé, combo, à vide, tirage, mana, priorité) jamais défini, et une progression (+0,18 sur 5) invisible.
4. Les écrans « de gestion » (équipement, enchères, profil de 3 700 px, compétences de 3 000 px) sont denses, avec des cibles de 40 px, du texte de 12 px, des couleurs de qualité sous le contraste utile et des chevauchements en 360 × 640.
5. Prototype avancé et solide, à finir par un onboarding, un glossaire, un passage de finition sur les petits écrans et une règle unique pour les retours (toasts, états désactivés).

## 1. Parcours de la première session (390 × 844)

| Étape | Capture | Observation |
|---|---|---|
| Accueil | 1_01 | Excellent : une image, un titre, une phrase, un bouton. |
| Création | 1_02, 1_03 | Clair, bouton collé en bas. Le portrait « Nain » ressemble à « Humain » (même visage roux, mini-vignettes). |
| Chambre | 1_04 | Aucune consigne sur quoi faire d'abord. « Rang C », « caractéristiques », « Épreuve » non expliqués. Bouton « Personnages » coupé par la barre. |
| Entraînement | 1_05 | Le chiffre « 5 » sur chaque carte n'est pas libellé. « Gain 100 % » n'est expliqué que par un paragraphe sous les cartes. |
| Fenêtre de séance | 1_06 | Très bonne fiche (règle, coût, part du gain). |
| Séance | 1_08 → 1_14 | Consigne « Maintiens appuyé », retour « Raté / Trop faible », « Relâche dans l'or ! » : très bien. Barre dorée du haut non expliquée. |
| Fin de séance | 1_14 | Gain +0,18 sur une stat de 5 : le joueur ne voit presque rien progresser. « Rejouer (50 %) » passe sur deux lignes. Derrière la fenêtre l'en-tête affiche « Niveau 2 » alors que la fenêtre dit « Niveau atteint 1 ». |
| Retour | 1_15 | Retour à la salle ; les cartes affichent toujours « 5 » (arrondi) : seule la pastille « Gain 50 % » prouve que quelque chose s'est passé. |
| Tour | 1_17 | Belle mise en scène. « Mes timers » et « pose ton état en priorité 1, consomme-le en priorité 2 » n'ont aucun sens pour un débutant. |
| Combat | 1_18_00…13 | Compréhensible (voir §3). Dure 44 à 52 s à ×1 avec un joueur neuf. |
| Fin | 1_20_fin_b | Bon écran de victoire. Pas d'indication de progression (niveau, objectif suivant). |
| Analyse | 1_21 | Utile et rare dans un jeu mobile, mais jargon dense. |

**Moments où l'on ne sait pas quoi faire / où un mot manque** : la chambre (quoi faire d'abord ?), « Épreuve du rang C 30/90 » (30 de quoi ?), le « 5 » des cartes, « Gain 100 % », « Mes timers », « Brisé », « combo », « mana » (jamais défini ; la barre bleue sous la vie n'a pas de légende), « tirage 50 % » (partout dans objets/enchères, jamais expliqué), « priorité 1 sur 3 ».

**Appuis [mesuré, depuis la Chambre]** :
- lancer une séance : 3 (S'entraîner, carte, Commencer), puis tenir/relâcher. Rejouer : 1.
- lancer un combat de tour : 2 (Tour, Combattre). Enchaîner : « Étage suivant » (qui ramène à la tour, ne lance pas) puis « Combattre » = 2 par combat.
- équiper un objet : 3 (Équipement, emplacement, Équiper).
- régler un timer : 2 pour afficher les réglages (Compétences, Timer), puis ± par pas de 0,5 s ; l'appui long répète (16,5 → 11,0 s en 1,5 s) mais rien ne l'indique. Depuis la tour : « Mes timers » (2 appuis au total).

## 2. Problèmes classés

### Bloquant (pour un nouveau joueur ; rien ne plante, aucune erreur console relevée)

**B1. Aucun onboarding, vocabulaire non défini.** Écrans : chambre, entraînement, tour, compétences, objets, enchères. Observé : [vu] 1_04 : la chambre propose 9 boutons sans priorité ; [vu] 1_17 : conseil de l'ennemi en jargon. Pourquoi : un joueur qui ne sait pas que « entraîner → gagner des points de caractéristiques → ouvrir l'épreuve de rang → monter dans la tour » est la boucle quitte le jeu en deux minutes. Proposition : (a) un bandeau d'objectif unique en chambre (« Prochain pas : fais une séance de Force ») qui change selon l'état ; (b) une pastille « ? » ouvrant un glossaire de 10 entrées (Brisé, combo, à vide, mana, tirage, priorité, rang, timer…), et des mots cliquables dans l'analyse et les conseils.

**B2. La progression de l'entraînement est invisible.** Écrans : séance (fin), entraînement, chambre. Observé : [mesuré] séance complète = +0,18 ; les cartes affichent « 5 » avant et après (1_15) ; la chambre affiche « 30/90 » sans suite. Pourquoi : la récompense de la boucle principale doit se sentir. Proposition : animer « 5,00 → 5,18 » sur la carte au retour, afficher la décimale (ou une mini-jauge de stat) sur les cartes, ajouter « il reste N séances pour l'épreuve » dans la chambre.

### Gênant

**G1. Cibles tactiles sous 44 px alors que la charte les exige.** [mesuré] Beaucoup de boutons à 40 px : Acheter (enchères et boutique), Recevoir (quêtes), Attaquer (arène), Rejoindre, onglets des classements/arène/enchères/compétences, durées de repos (1 h…8 h), Chercher, Activé, Tout effacer. « Supprimer » (persos) = 64 × 28 px, lien souligné collé à une carte. Les trois lignes de la frise dans `competences` = 320 × 24 px. La barre du bas : 50 px (correct). Proposition : un `min-height:44px` global sur `.btn`, `.onglets button`, agrandir « Supprimer » en vrai bouton secondaire.

**G2. Texte trop petit.** [mesuré] 12 px pour les libellés de la barre du bas, de « Gain 100 % », des emplacements d'équipement, des noms de compétences équipées ; 11,5 px (compétences/guilde, rang S) ; 10 px pour les pastilles de rang de classement (« SSSS+ ») ; **9,5 px dans le profil**. Contrastes [mesuré] corrects pour le texte courant (5,4 à 9,7 : encre sur parchemin 6,1 ; ivoire sur bois 8,1 ; bouton or 7,3 ; pastille verte 5,7). Proposition : plancher à 13 px, rang de classement dans une pastille plus grande ou lisible en clair (« Rang SS »).

**G3. Couleurs de qualité sous le contraste sur parchemin, et Mythique = couleur d'erreur.** [mesuré, fond estimé #E3CCA0] Commun #7F776B, Rare #3874E0, Épique #9457E0, Légendaire #B26606, Mythique #D93D2F : toutes entre 2,8 et 2,9:1 sur parchemin (2,1 sur parchemin plus foncé). Le Commun gris est visiblement le plus faible (4_03, 4_02). [vu] Le rouge Mythique est quasi identique au rouge « Requiert Force 91 » et aux messages d'impossibilité (mG.png). Proposition : sur parchemin, assombrir les 5 teintes (~4,5:1) ou mettre un liseré/pastille de qualité et garder le nom en encre ; donner au Mythique une teinte distincte du rouge d'alerte (magenta/or rouge).

**G4. Éléments tronqués ou cachés sous le bas de l'écran.** [vu] 390 × 844 : le bouton « Personnages » de la chambre est coupé par la barre (1_04) ; à 360 × 640 « Hôtel des ventes » est rogné (mI.png) et la chambre déborde de 164 px [mesuré 575/739]. Les filtres d'enchères (Casque, Armure, Épique…) sortent à droite sans indice de défilement (5_01, mD.png). Les onglets de l'analyse coupent « Défense » et cachent « Chronologie » (1_21). Proposition : marge basse = hauteur de barre + 16 px partout ; dégradé/flèche de bord sur les rangées défilantes ; onglets de l'analyse sur deux rangées ou en icônes.

**G5. Titre écrasé par le compteur d'or à 360 px.** [vu] « Compétences » et « Équipement » tronqués (mJ.png), « Hôtel des ventes » sur deux lignes dès 390 px (5_01). Proposition : réduire le titre à 22 px, passer l'or sous le titre ou en pastille compacte.

**G6. Toasts qui recouvrent l'en-tête et ne se rangent pas.** [vu] 4_03 : « Cervelière équipée » écrase le titre et l'or ; 5_04/5_06 : le toast d'offre reste sur trois écrans/onglets (il se superpose à « Hôtel des ventes »). Proposition : toast ancré en bas au-dessus de la barre, 2,5 s, fermeture au tap, remplaçant le précédent.

**G7. Écrans trop longs.** [mesuré] profil 3 744 px (≈ 4,4 écrans), compétences 3 036 à 3 604 px, coffre 5 532 px (40 objets), enchères 4 957 px, classements 2 641 px. Le profil répète six fois « Aujourd'hui : 0 séance, la prochaine compte pour 100 % ». Proposition : profil en deux onglets (Identité / Caractéristiques) avec la ligne de séance condensée (« 100 % »), liste de compétences en accordéon, coffre en grille d'icônes avec détail au tap.

**G8. Texte superposé dans la visionneuse de combat.** [vu] 1_18_05 : « Combo ! », « −226 » et « −48 » se chevauchent au même endroit ; nom de l'ennemi tronqué (« Rôdeur des ca… ») sur toutes les captures ; le journal bas n'affiche qu'une ligne tronquée par entrée. Proposition : décaler les nombres selon leur type (dégâts au-dessus de la cible, bannière « Combo » au centre ~0,4 s en décalé), nom d'ennemi sur deux lignes ou taille réduite.

**G9. États vides en impasse.** [vu] 4_01 : appuyer sur un emplacement vide sans objet en coffre ouvre une feuille « Aucun objet de ce type » sans action. Le coffre vide et la forge vide, eux, proposent « Voir la boutique » (mE.png) : à harmoniser. Proposition : même bouton « Chercher en boutique / Monter dans la tour » dans la feuille d'emplacement vide.

**G10. Jargon dense dans l'analyse.** [vu] 1_21 : « Cale Frappe lourde sur Brise-garde… 3 lancers à vide sur 7… Mana gaspillé… ». Le contenu est excellent (conseil chiffré et simulé : « +8 % dégâts, victoires 15 → 16 sur 16 ») mais illisible sans glossaire. Incohérence de couleur : « Mana gaspillé » 1 en vert, 179 en noir.

### Finition

- **F1.** Format des nombres : « Force : 5,0 » (fiche) vs « 5 » (carte) vs « 5,00 » (fin de séance) ; « Étage 48 sur 100 » (tour) vs « Étage 47 » (profil).
- **F2.** Fin de séance : « Rejouer (50 %) » sur deux lignes ; en-tête « Niveau 2 » incohérent avec la fenêtre.
- **F3.** Cartes d'entraînement de hauteur inégale (110 / 127 px).
- **F4.** Sous-titres sur image d'en-tête (entraînement, arène) : contraste mesuré correct (6,5) mais lisibilité fragile selon la zone de l'image ; ajouter un voile dégradé fixe.
- **F5.** Barre de progression vide = noir pur (quêtes, épreuve) : manque de contour/gravure pour qu'elle se lise comme une jauge.
- **F6.** « Recevoir » grisé sur les quêtes sans dire pourquoi (le progrès « 0 sur 8 » suffit, mais un libellé « 0/8 » dans le bouton serait plus clair).
- **F7.** Écran « Réglages » très vide, avec le bouton « Tout effacer » pleine largeur (confirmation présente : bien) ; le bouton d'accès aux réglages (engrenage 40 px) est petit et sans étiquette visible.
- **F8.** Dans la fin de combat, 5 boutons de poids presque égal ; « Analyser » mérite d'être plus visible que « Journal complet ».
- **F9.** Portraits de race : Nain proche d'Humain ; les icônes de ressources (pièce, potion) sont vectorielles plates alors que le reste est peint.

## 3. Écrans complexes

**competences** (3_01–3_04) : le réglage Automatique/Timer est bien segmenté, les boutons ± font 44 px, la frise de combat (rangées Lancer/Recharge/Combo/À vide/État posé) est un très bon outil. Défauts : légende en micro-symboles, rangées de 24 px, pas de saisie directe ni de glissement pour poser un timer sur la frise, appui long non découvrable, 12 compétences en liste verticale (3 000+ px). Priorité 1/2/3 réglée par deux flèches (44 px) sans aperçu du résultat avant de regarder la frise 400 px plus bas : l'aperçu de la frise devrait être collé sous le réglage (sticky).

**combat** (1_18_xx) : on comprend l'essentiel (barres de vie, compte à rebours, vignettes de compétences « dans 2 s / lancé / prêt », frise des lancers, journal, nombres flottants, trait de projectile). Défauts : barre bleue non légendée, chevauchement de textes (G8), journal en une ligne, fond de scène identique à chaque combat. À ×1 : 44 à 52 s sans action possible ; seuls ×2 et Passer sont proposés.

**analyse** (1_21) : onglets sticky qui masquent le contenu en défilant (bandeau de 130 px), cartes dépliables bien conçues, tableau « Toi contre lui » clair. Voir G4 et G10.

**equipement** : onglets Porté/Coffre/Forge/Boutique/Mystère à 44 px mais très serrés (« Boutique Mystère » sans séparation) ; feuille d'emplacement très bien (raison de blocage affichée : « Équiper impossible », « Requiert Précision 7 (tu as 5) »). Manques : pas de comparaison avec l'objet porté (flèches ±), « Tirage » inexpliqué, lignes de coffre de 4 à 5 lignes de texte (mG.png), 7 emplacements vides de 83 px = 580 px de scroll pour rien. Mystère : barre d'achat collée en bas avec raison du refus en rouge (« Il te manque 930 pièces d'or ») : bien, mais elle recouvre le texte explicatif.

**encheres** : parcours complet (fiche, offre minimale, offre, Mes offres, Vendre, À récupérer) fonctionnel, retours clairs (« Tu es en tête », or bloqué affiché). Défauts : trois niveaux de filtres + tri avant la première annonce (la première vente n'apparaît qu'à 430 px sur 844), puces coupées, toast (G6), « Tirage 50 % » partout, 6 objets listés en Vendre avec « Valeur estimée » sans tri. Sans joueur réel, l'écran affiche « 0 vente de joueur » : bon état vide.

## 4. Identité visuelle

[avis] Ce qui tient : fonds peints (taverne, forge, tour, arène), portraits ronds à liseré or, grands titres gothiques dorés, boutons or / fer, parchemin pour lire et bois pour agir. Les images d'objets sont bien mises en valeur sur la boutique et les enchères (cartes sur parchemin, icône à liseré de qualité).
Ce qui fait « prototype » : (1) la barre du bas et la grille de la chambre en icônes filaires fines, qui ne parlent pas le même langage que les icônes peintes de l'entraînement ; (2) les emplacements vides d'équipement en pointillés génériques ; (3) les tableaux de stats du profil et de l'analyse, très « appli de gestion » ; (4) les onglets à plat sans matière ; (5) pastilles de métadonnées en chiffres (« Niv. 14 · tirage 48 % · Gants ») répétées partout ; (6) aucun effet de matière sur les jauges ; (7) animation d'entrée d'écran quasi nulle. Les portraits des ennemis ne sont visibles que dans le combat, la tour et l'arène : sur les cartes de la tour ils sont petits (60 px) alors que ce sont de belles illustrations. Les écrans secondaires (classements, amis, réglages) retombent sur briques sombres + parchemin sans image de tête, donc plus pauvres que les écrans principaux.

## 5. À ne pas casser

- L'accueil (1_01) et la création (1_02) : sobres et efficaces.
- La fiche de séance avant de commencer (1_06) et le retour immédiat dans les mini-jeux (« Raté / Trop faible », « Relâche dans l'or ! »).
- La tour en étages empilés (1_17), le bouton or « Combattre » dominant la carte de l'ennemi, la ligne « Butin possible ».
- L'écran de victoire (1_20_fin_b) et « Revoir le combat ».
- L'analyse avec conseil chiffré et mesuré sur 16 combats.
- Les raisons de blocage affichées en clair (équipement, achat).
- Fenêtres de confirmation pour supprimer / tout effacer.
- Barre du bas à 5 entrées, onglet actif doré, bouton retour 44 px cohérent d'un écran à l'autre.
- Mesuré : aucune erreur console, aucun débordement horizontal (390 et 360), contrastes de texte courant corrects.

## 6. Les dix améliorations à faire d'abord

1. Bandeau « prochain pas » en chambre + écrans d'état vide guidés (petit à moyen).
2. Glossaire « ? » + infobulles sur Brisé, combo, à vide, mana, tirage, priorité, rang (moyen).
3. Montrer la progression : « 5,00 → 5,18 » animé, décimale sur les cartes, objectif de l'épreuve exprimé en séances (petit).
4. Plancher de cibles à 44 px et de texte à 13 px ; agrandir « Supprimer », le bouton réglages, les rangées de la frise (petit).
5. Reprendre les couleurs de qualité sur parchemin (liseré + nom plus foncé) et séparer le Mythique du rouge d'alerte (petit).
6. Réparer le bas d'écran et le 360 × 640 : marge sous la barre, titre/or sans collision, chambre en grille 2 × 4 plus compacte (petit à moyen).
7. Toasts ancrés en bas, courts, uniques ; états vides d'emplacement avec action (petit).
8. Visionneuse de combat : décaler les nombres flottants, légender la barre bleue (mana), nom d'ennemi sur deux lignes (moyen).
9. Raccourcir les écrans-fleuves : profil en onglets, coffre en grille d'icônes, filtres d'enchères repliables avec la première annonce visible (gros).
10. Unifier l'iconographie (barre du bas et grille de la chambre peintes comme l'entraînement) et ajouter une image de tête aux écrans secondaires (gros).
