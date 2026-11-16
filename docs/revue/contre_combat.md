# Contre-revue du combat : suivi de la première revue (revue/combat.md)

Méthode : moteur rejoué en Node (`AG.combat.simuler`, ~0,08 ms/combat), graines jamais vues pour toute validation, UI testée avec Playwright (mobile 390x844). Scripts et données : `jeu/tests/contre_combat/` (lib.js, phA, q1..q8, data/*.json). Réglages « A » = ma meilleure recherche (recuit, 3000 évaluations, 2-3 relances), validée sur 100 graines neuves par cellule. Les chiffres sont des taux de victoire sauf mention.

## Verdict

Les outils promis ont été livrés et sont honnêtes : comparateur, conditions sur les consommateurs, analyse/recherche, préréglages, indicateur de chance. Le réglage compte désormais moins qu'avant, mais il compte encore beaucoup (~7 % des stats). En revanche l'équilibrage entre classes n'est pas corrigé : à réglages optimisés, les duels vont jusqu'à 95-99 %, et le niveau de compétence casse l'équilibre calibré au niveau 1. Les conseils de la tour sont globalement inoffensifs mais presque inutiles (gain moyen +1 point). Le hasard n'a pas diminué.

## 1. Les 5 problèmes majeurs

1. **Réglage laissé sur la table, fausse assurance : partiellement corrigé.**
   - Niveau 1, 3/4/5 emplacements, contre le champ d'entraînement : défaut 49 %, mon meilleur 79/81/91 % (84 % global). Sur champ jamais vu : défaut 40, A 74.
   - Équivalent en stats du réglage (r50) : ≈0,933, soit ≈6,7 % (0,906-0,962 selon la classe). Annoncé par l'équipe : 7,4 %. Avant : 11 %. Niveau 10 : r50 0,909 (0,873 à 5 emplacements), donc l'écart se rouvre avec le niveau.
   - Mon « meilleur » était de 96 % dans la première revue, 84 % ici (recherche plus légère, donc borne basse) : la marge a clairement baissé.
   - Mauvais réglages toujours très punitifs (3/4/5 emplacements) : ordre inversé 48/44/38 %, minuteurs de 30 s 1/1/2 %, consommateur sans poseur 8/8/10 %, minuteurs désynchronisés 14/15/19 %. Le jeu ne signale pas ces cas.
2. **Course aux armements sans outils : partiellement corrigé.** Les outils existent, mais les réglages optimisés ne sont pas à l'équilibre : deux recherches indépendantes ne partagent que ~56 % de leurs compétences (Jaccard), et la méta change d'une recherche à l'autre. Une meilleure réponse (B) à la méta A renverse les classements (à 5 emplacements B contre B : 16/39/77/71/60/37, pire duel 97 %).
3. **Diversité et classes inégales : non corrigé.**
   - Matrices par défaut (niveau 1) : globaux 46-57 %, pire duel 69-71 % (paladin>guerrier). Acceptable.
   - Matrices A contre A (guerrier/assassin/archer/barde/mage/paladin), niveau 1 : 3 empl. 81/51/46/40/50/32, pire duel 95 % (assassin>paladin, 8 duels ≥70 %) ; 4 empl. 61/42/47/46/72/32, pire 88 % ; 5 empl. 33/30/42/69/86/40, pire 99 % (barde>guerrier, 12 duels ≥70 %, 4 ≥90 %). À 5 emplacements le guerrier perd 1/3/17 % contre barde/mage/paladin.
   - Niveau 10 : même par défaut, 5 emplacements donne 33/69/43/63/44/47 avec pire duel 86 % (barde>mage). En A : 49/29/28/71/81/42, pire duel 100 %, 13 duels ≥70 %. L'équilibre n'a été calibré qu'au niveau 1.
   - Diversité : seulement 54 compétences sur 72 apparaissent dans les meilleurs réglages. Jamais utilisées : cri de guerre, exécution, écrasement, point faible, estocade, poudre aveuglante, œil de faucon, trait explosif, braise attisée, flèche de silence, complainte, boule de feu, barrière arcanique, déflagration, mot de silence, surcharge, imposition des mains, aura de dévotion. Les combos de base (assassin point faible+estocade, mage boule de feu+déflagration) ne sont pas retenus : l'on conseille à l'utilisateur des combos que l'optimum ignore. Les compétences de silence ont disparu (le nerf a marché). Les conditions n'apparaissent que dans 51/233 emplacements.
4. **Conseils de la tour faux : corrigé en sécurité, faible en utilité.** Sur 60 conseils de boss (6 classes x 10 boss) : 11 neutres, 49 prescriptifs ; 6 améliorent de plus de 3 points, 42 sont stables, 1 dégrade (barde étage 40 : 97->90, conseil de silence). Gain moyen +1 point. Cas réels : guerrier boss 80 56->65, guerrier 50 88->95, paladin 50 80->85.
   - Cause : le joueur de référence gagne déjà 96 % des boss avec ses réglages par défaut (ordre inversé 92 %). Seuls 7 couples classe/boss sont sous 90 %, surtout dizaines 40, 50 et 80 (guerrier boss 80 : 56 % ; paladin boss 50 : 78 %). Les ordinaires sont à 94-100 %. La tour de référence est donc trop facile pour valider quoi que ce soit : rien ne différencie un joueur réglé d'un joueur non réglé, sauf quelques boss.
   - Test calibré (12 cas où le joueur démarre à ~45 %, q5b) : conseils appliqués à la lettre 46->56 en moyenne ; outil de recherche 46->84 (valeur réelle sur graines neuves) ; ma propre recherche 92. Cas sans progrès : mage boss 60 (outil 44->44 alors que je trouve 87), archer duel barde (51->57 contre 83 pour moi), assassin boss 40 (76 annoncé / 67 réel contre 80). Les conseils disent « Pas de défaut visible, mais pas comparé » dans 6 cas sur 12 alors que 4 d'entre eux étaient améliorables de +40 à +50 points : le texte est rassurant à tort.
5. **Hasard et lisibilité : indicateur corrigé, hasard inchangé.**
   - Part de combats « à l'envers » (15 duels, 400 combats) : tout 41,1 % (avant 39,4), sans crits 23,9 (16,2), sans esquives 24,0 (22,5), sans les deux 9,4 (4,8), sans les quatre sources 4,8 (1,0). Largeur 25->75 % : ≈7,7 points de stats (avant 4,5-9,8). Aucune réduction réelle.
   - L'indicateur de chance est utile : sur 3600 combats, favorable 88 % de victoires (197 combats), neutre 52 % (3196), défavorable 10 % (207). Écart-type de z 0,62 (<1, conservateur). Léger optimisme : coups critiques réels 21,6 % contre 22,55 % attendus ; esquives 8,3 % contre 9,5 %. Journal et moteur concordent (25632 vs 25662 critiques).

## 2. Les 8 propositions de la première revue

| # | Proposition | État | Preuve |
|---|---|---|---|
| 1 | Comparer sur N combats | Corrigé | Couverture de l'IC à 95 % : 93-96,5 % (n=20 et 100). Écart nul : faux positifs 0,75 % (n=20) et 4,75 % (n=100). Mauvais signe ≈0. Écart fort (22,7 pts) détecté 39 % à n=20, 95 % à n=100 : honnête mais lent à n=20. |
| 2 | Condition sur les consommateurs | Corrigé | Conditions état/pv/advpv/incante/étourdi/après/vide. La recherche sans conditions fait 78/80/84 contre 79/81/91 avec : utiles surtout à 5 emplacements. |
| 3 | Analyse honnête / recherche légère | Largement corrigé | Recherche 0,2-0,9 s en Node, 0,5 s en UI (259 évaluations). Annonce « après » légèrement optimiste (biais de sélection : 86 annoncé contre 84 réel en moyenne) mais jamais aberrante, sauf assassin boss 40 (76/67) et archer duel barde (57/62 mais seulement 62 vs 83 possible). « Essayer » ne consomme rien ; « L'adopter » demande confirmation. |
| 4 | Préréglages | Corrigé, avec un piège | Rangement, assignation tour/attaque/défense, rechargement : OK, et les combats utilisent bien le préréglage désigné. Piège : le préréglage chargé est « vivant », donc modifier l'écrase en silence ; il manque « Enregistrer sous ». |
| 5 | Indicateur de chance | Corrigé | Voir problème 5. |
| 6 | Frise contre l'adversaire choisi | Partiel | Une seule graine (4242) : lancers prévus écartés de ±1-2 de la moyenne réelle (mage contre mannequin 6/7/7/3/4 prévu, 8,2/7,6/6,6/2,0/2,8 réel). Contre « Étage 96 », elle dit « Jamais lancée en 90 s (mana insuffisant ?) » pour 3 compétences alors que le combat dure quelques secondes : trompeur. La légende reste « Prévision sur un mannequin ». Section « Prévisions et mana » repliée par défaut : l'outil est caché. |
| 7 | Valeurs estimées | Partiel | Une seule graine (777). Erreurs de 10 à 65 % avec fausse précision : trait de givre 1331 (réel 1503), foudre 2787 (3614), déflagration 2601 (2035), trait explosif 2201 (1332), tir chargé 3880 (4956). Écarts entre compétences mal restitués : foudre/déflagration affichés 2787/2601 (quasi égaux) contre 3614/2035 en réalité. Défense et soins : « effet faible ou indirect ». Ignore les combos que la compétence permet. |
| 8 | Rééquilibrage | Non corrigé | Voir problème 3 : pires duels 95-99 % à réglages optimisés, dérive avec le niveau. |

## 3. Autres vérifications

- **Descriptions de compétences : exactes** à 0,1-0,2 % près (facteurs de dégâts aux niveaux 1 et 10, durées, étourdissements, silences, vol de mana 8/7/7 -> 12/10/10, boucliers, soin 1218 au niveau 1). États : Sonné x1,30, Enflammé soins x0,40, Gelé -25 %, danse x2,0, hymne x1,25 conformes. Petits écarts : consommer Brisé ajoute +12 % non annoncé (texte 538 %, réel ≈603 %) ; Colère divine n'indique pas que Sonné s'empile ; la réduction de soins -60 % d'Enflammé n'est dans aucun texte ; la règle « un consommateur attend jusqu'à 4 s un poseur » contredit le glossaire « part dès qu'elle est prête ».
- **Cas dégénérés** : combats par défaut 9-60 s, quasi jamais de limite de temps. Avec A, 0 % de limite de temps mais des combats très courts : 5,5 % sous 5 s à 4 empl., 8,8 % à 5 empl. (minimum 0,6-1,5 s). Exemple : guerrier contre archer fini en 1,5 s (Marque + Coup de maître + Tir chargé = 5554 dégâts critiques, puis Riposte de fer renvoie 7776). Blocage par soin : paladin soin/bouclier à 5 empl. contre guerrier, 99 % des combats vont à la limite de 90 s (92,5 % de victoires au pourcentage de vie) ; paladin contre paladin 100 %.
- **Quitter un combat (tour, arène, boss de guilde)** : récompense acquise exactement une fois dans tous les scénarios (normal, retour, rechargement, double toucher, retour navigateur, « Revoir » deux fois). Quêtes et objectifs incrémentés une fois. Mannequin sans effet. Réserve : deux `click()` synchrones sur « Combattre » lancent deux combats payés (pas de garde de réentrance, peu réaliste au doigt). Après rechargement, le résultat est acquis mais non vu. Aucune erreur console.
- **Recherche UI** : la recherche utilise `advpv 0,35` que les puces ne proposent pas (0,25/0,4) ; l'opération « cond » des gestes bascule silencieusement les minuteurs en auto.
- **Non fait** : chronométrage UI avec CPU x4 (q5_recherche.py), ablation par compétence complète (seuls guerrier et assassin à 5 emplacements terminés : retirer une compétence coûte jusqu'à 12 points, certaines améliorent le résultat), niveaux 5 et 20 pour la matrice par défaut.

## 4. Recommandations

1. Rendre la tour de référence plus difficile (viser 60-70 % pour un joueur non réglé) ; sinon rien n'est mesurable.
2. Remplacer « Pas de défaut visible » par un test chiffré, ou lancer la recherche automatiquement.
3. Rééquilibrer en visant les réglages optimisés et par niveau (1, 10, 20), pas seulement les valeurs par défaut ; plafonner l'éclatement (archer) et le blocage par soin (paladin, minuterie de limite ou usure).
4. Frise et valeurs estimées : moyenne sur 20-30 graines ou intervalle affiché ; corriger la légende et le cas « jamais lancée ».
5. Préréglages : ajouter « Enregistrer sous », ou une indication « vivant ».
6. Garde de réentrance sur « Combattre ».
