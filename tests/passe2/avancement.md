# Avancement seconde passe (mis à jour 2026-11-15)

Vérifié dans le code : node --check OK sur src/*.js, build OK, aucune modification à moitié écrite.

## A (interface)
- A1 Combattre visible : FAIT. Barre collante (ecrans_tour.js). Mesure (tour_bouton.py) : 390 haut 695/bas 747 (barre 779), 360 haut 491/bas 543 (barre 575), avec et sans guidage. Avant : 360 haut 616 > barre 575.
- A2 Guide : FAIT. 5 étapes, « Équipe l'objet que tu viens de gagner » (passe si rien à porter), plus de « Voir mon profil ». Bandeau sur l'écran équipement. Test : etape_equip.py, guide_ui.py.
- A3 Combat (noms, pastilles, fin à 3 actions + « Plus ») : FAIT.
- A4 Compétences : FAIT (équipées + frise d'abord, préréglages repliés « Mes réglages », chevron condition, programme du jour sur l'entraînement/objectifs via AG.programmeCarte, liste paginée par 4). Hauteur rang S 390 : 3627 avant, 4631 après (plus long : frise, prévisions et préréglages ajoutés) ; à revérifier après passage de la liste à 4.
- A5 Écrans-fleuves : PARTIEL. Pagination 12 + « Afficher la suite (N restants) » : fait. Hauts faits : sections fermées, « Tout recevoir », reçus en fin : fait (3998 -> 1051 à 390). Coffre 1918/2125 et enchères 1287/1435 inchangés (rien déplié, déjà courts) ; filtres par défaut non changés ; lexique par groupes déjà repliés (844/640).
- A6 Contrastes : PARTIEL. Corrigés : puces chip/préréglages/comparer (fond opaque), étiquettes d'emplacements vides, pastille de famille Bonus/Défense, puces +/− des objets. Restent mesurés bas : boutons +1/+5 mystère désactivés (exemptés), « Réglages rangés » en tête de section (probable artefact de mesure). Pieds de modales : structure corps défilant/pied fait ; non remesuré à 360x640.
- A7 Textes réduits (fin de séance, fiche, carte Objectif) : FAIT.
- A8 G4, G5, G7, G8, G10, F1, F5, F8, F9 : A FAIRE (non traités, hors cible).

## B (outils)
- B1 Préréglages explicites : FAIT.
- B2 Garde de réentrance : FAIT. double_appui.py : un seul effet sur tour, arène, boss de guilde, boutique (renouveler, acheter), mystère, forge, enchères (tout récupérer) ; avant : 2 effets. Faire l'offre, achat immédiat, mise en vente, Défier (guerre), Encore un : gardés par ui.verrouiller mais non couverts par le test.
- B3 Frise multi-graines : FAIT.
- B4 Analyse : FAIT (conseil seulement si +10 % de victoires sur 24 graines neuves ; sinon retiré ; « pas encore comparé » avec bouton « Chercher un meilleur réglage »). tests/analyse.js OK.
- B5 Avertissement réglages mauvais : FAIT.
- B6 Réveil en un appui : FAIT.

## C
- Textes lus dans les règles (AG.valeurs), lexique complété : FAIT. DEV.md mis à jour (sous-section « Composants et conventions de la seconde passe » dans §8).

## Tests adaptés
guide_ui.py, combat_ui.py mis à jour. competences_ui, analyse_ui, fin_analyse : OK. tout.sh : à lancer par le coordinateur.
