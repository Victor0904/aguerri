# Aguerri — notes de développement

Jeu web RPG en français, pensé pour le téléphone tenu à la verticale (390 × 844 de référence, largeur 320 à 430), jouable aussi sur ordinateur.
Le joueur entraîne son personnage par six mini-jeux, puis l'envoie dans des combats automatiques (tour, arène).
Tout tourne dans le navigateur : pas de serveur, pas de bibliothèque externe, pas de module ES.

## 1. Organisation

```
jeu/
  DEV.md            ce fichier
  src/style.css     charte et composants (variables CSS)
  src/base.js       socle : AG.util, AG.el, AG.son, AG.jeux (registre + HUD)
  src/jeux/<id>.js  un fichier par mini-jeu
  src/combat.js     moteur de combat + compétences + tour (AG.combat, AG.competences, AG.tour)
  src/objets.js     équipement, butin, boutique, forge (AG.objets)
  src/glossaire.js  glossaire, AG.ui.terme (mots touchables), écran lexique
  src/*.js          état, écrans (écrits ensuite)
  img/              images (ne pas en ajouter)
  tests/            scripts d'essai
  essai_jeu.html    banc d'essai d'un mini-jeu ; tests/essai.py le pilote
```

Règles communes :
- Un fichier = une IIFE `(function(){ 'use strict'; var AG = window.AG; ... })();` qui n'ajoute rien d'autre à `window`.
- JavaScript moderne autorisé (const/let, fonctions fléchées, async, classes), mais pas d'`import`, pas de dépendance, pas de `fetch`, pas d'`alert/confirm/prompt`.
- Identifiants et textes en français. Textes affichés : phrases courtes, casse de phrase, nombres à la française (`AG.util.fmt`, `AG.util.dec`).
- N'écrivez que vos propres fichiers. Ne modifiez pas `base.js`, `style.css` ni les fichiers des autres ; s'il manque quelque chose, contournez-le dans votre fichier et signalez-le dans votre compte rendu.
- Chaque fichier doit pouvoir se charger seul après `base.js` sans erreur dans la console.

## 2. Socle (`src/base.js`)

- `AG.util.rng(graine)` → fonction `() => [0,1[` reproductible. **Tout aléa de jeu passe par elle** (jamais `Math.random` dans une logique qui doit être rejouable).
- `AG.util.graine()`, `hash(texte)`, `borner(v,a,b)`, `entier(rnd,a,b)`, `choisir(tab,rnd)`, `melanger(tab,rnd)`, `fmt(n)`, `dec(n,d)`, `duree(ms)`, `copie(o)`, `id()`.
- `AG.el(tag, {class, style, on:{click:fn}, text, html, ...attributs}, ...enfants)` crée un élément ; `AG.ajouter(parent, enfant)`, `AG.vider(noeud)`.
- `AG.son.init()` (à appeler dans un geste), `AG.son.bip(freq, duree, forme, volume, quand)`, `AG.son.jouer('clic'|'ok'|'parfait'|'rate'|'niveau'|'fin'|'coup'|'or')`, `AG.son.temps()` (horloge audio en secondes, `null` sans son). Le jeu doit rester jouable sans son.

## 3. Charte visuelle (`src/style.css`)

Univers médiéval, « enluminure et feu de torche » : fond de pierre sombre, parchemin pour ce qui se lit, bois pour les panneaux, or pour l'action principale, fer pour les actions secondaires.

- Variables : `--nuit #17121C`, `--nuit2`, `--encre #2B1D14` (texte sur parchemin), `--encre2`, `--ivoire #F6E8C8` (texte sur fond sombre), `--ivoire2`, `--or #FFD469`, `--or2 #D9A236`, `--or3`, `--or4`, `--rouge`, `--rouge2`, `--vert`, `--bleu`, `--violet`, `--orange`, `--f-titre` (Grenze Gotisch, titres et gros chiffres), `--f-texte` (Alegreya Sans), et une couleur par caractéristique `--c-force`, `--c-precision`, `--c-intelligence`, `--c-reflexes`, `--c-endurance`, `--c-memoire`.
- Classes : `.parch` (panneau parchemin), `.bois` (panneau bois), `.or` / `.fer` (boutons, avec `.btn`, `.btn.petit`, `.btn.large`), `.titre .t1/.t2/.t3`, `.gotique`, `.doux`, `.jauge` + `.verte/.doree/.rouge/.bleue` contenant un `<i style="width:..%">`, `.ligne`, `.col`, `.entre`, `.grandir`, `.grille2/3/4`, `.tete` (portrait rond), `.etiquette`, `.onglets`, `.choisi`, `.q0`…`.q4` (définissent `--q`, couleur de qualité d'objet).
- Pas d'émoji, pas de dégradé violet « IA », pas de coins très arrondis : rayon 10 px au plus pour les panneaux.
- Cibles tactiles d'au moins 44 px. Tout doit se jouer au pouce, d'une main.
- Finition (novembre). Planchers : aucune cible tactile sous 44 × 44 px (plancher global en CSS, exceptions : mots du glossaire dans une phrase), aucun texte sous 12 px, texte courant 14 px au moins, étiquettes 12,5 px au moins. Mesure : `tests/finition/cibles.py`, `textes.py`, `debords.py`, `hauteurs.py`, `contrastes.py`, `acces.py` (arguments `[neuf|rangS|tous] [390|360|tous] [écrans]`) ; la liste doit rester vide.
- Noms d'objet : jamais de couleur de qualité en dur. Écrire `class: ui.qual(objet)` (classes `.nq .q0…q4`) ; la teinte est choisie selon le fond (clair sur bois ou nuit, foncée sur parchemin) et tient 4,5:1. Le Mythique est rose, distinct du rouge d'erreur.
- Composants (`app.js`) à utiliser plutôt que du style en ligne : `ui.bouton(texte, {style:'or'|'fer', danger, raison, aria})` (un bouton désactivé affiche toujours sa raison), `ui.section(id, titre, corps, {resume, ouvert, matiere})` (section repliable fermée par défaut, état gardé pendant la visite), `ui.paginer(id, liste, rendre, pas)`, `ui.defile(noeud)` (rangée horizontale avec fondu de bord), `ui.vide(texte, {bouton})` (état vide : une phrase et le bouton pour avancer), `ui.pastille(n)`, `ui.prix(n)`, `ui.onglets(liste, actif, fn, {defile})`. Classes : `.t-carte` (titre de carte), `.raison`, `.etat-vide`, `.pastille-n`, `.prix`, `.sec*`, `.defile`. L'or ne sert qu'aux actions principales, aux prix et aux gains.
- Accessibilité : anneau de focus visible (`:focus-visible`), `aria-label` sur tout bouton sans texte, animations d'entrée coupées sous `prefers-reduced-motion`, mise en page testée à 300 px de large (texte zoomé à 120 % sur 360 px) sans débordement de page.

## 4. Mini-jeux (`src/jeux/<id>.js`)

Six mini-jeux, un par caractéristique :

| id | caractéristique (`stat`) | principe |
|---|---|---|
| `rythme` | `precision` | taper des notes en cadence ; le tempo accélère à chaque niveau |
| `force` | `force` | charger une jauge et relâcher au bon moment pour frapper ; la fenêtre se resserre |
| `reflexion` | `intelligence` | casse-têtes courts (suites logiques, runes à ordonner) en temps limité |
| `reaction` | `reflexes` | toucher ou esquiver des cibles qui surgissent ; les délais raccourcissent |
| `endurance` | `endurance` | maintenir une jauge d'équilibre le plus longtemps possible malgré les perturbations |
| `memoire` | `memoire` | reproduire des séquences de symboles de plus en plus longues |

### Contrat

```js
AG.jeux.definir({
  id: 'rythme',
  stat: 'precision',
  nom: 'Jeu de rythme',
  resume: 'Tape les notes en cadence.',               // une ligne, affichée dans la liste
  regles: ['Touche chaque note quand elle atteint la ligne.', 'Trois notes manquées et la séance s\'arrête.'],  // 2 à 4 phrases, affichées avant de commencer
  lancer(zone, opts) { /* ... */ return { arreter() { /* tout stopper et nettoyer */ } }; }
});
```

- `zone` : un `<div class="jeu-zone">` vide, positionné (`position:relative`), qui occupe toute la place sous le bandeau commun. Sa taille varie (environ 390 × 640 sur téléphone) : lisez `zone.clientWidth/clientHeight` et gérez le redimensionnement (`ResizeObserver` ou calcul en pourcentages). `touch-action:none` y est déjà posé.
- `opts.graine` : entier ; tout l'aléa en dérive (`AG.util.rng(opts.graine)`).
- `opts.hud` : bandeau commun déjà affiché au-dessus de la zone. `hud.niveau(n)`, `hud.temps(fraction restante 0..1)`, `hud.vies(n, max)` (seulement si le jeu a des vies), `hud.score(texte court)`, `hud.message(texte, 'bon'|'mauvais')` (flash central), `await hud.decompte()` (3-2-1 dans la zone). Le jeu **ne redessine pas** de niveau ni de chronomètre : il utilise le bandeau.
- `opts.seuil` : présent pendant une épreuve de rang (niveau à atteindre) ; le jeu n'a rien de spécial à faire, le bandeau l'affiche.
- `opts.surFin(resultat)` : à appeler **une seule fois** quand la séance se termine. `resultat = { niveau, progression, details }` où `niveau` est le **dernier niveau entièrement réussi** (entier, 0 si le niveau 1 a échoué), `progression` la part accomplie du niveau suivant (0..1) et `details` un objet libre (précision moyenne, meilleure série…) dont les clés sont affichables.
- `arreter()` : appelé si le joueur quitte ; arrête minuteries, `requestAnimationFrame`, écouteurs et sons, sans appeler `surFin`.
- Le cadre appelle `lancer` juste après un toucher sur « Commencer » (le son est donc déjà débloqué). Le jeu commence par `await opts.hud.decompte()` puis démarre.

### Déroulement et difficulté

- Une séance dure **75 secondes au plus** (60 à 75 s de jeu effectif). Elle s'arrête plus tôt sur échec (vies épuisées, jauge tombée…).
- **20 niveaux** de difficulté croissante, enchaînés sans pause (un flash `hud.message('Niveau 4')` et `AG.son.jouer('niveau')` suffisent). `hud.niveau(n)` montre le niveau en cours.
- Étalonnage commun aux six jeux, indispensable car le gain de caractéristique dépend du niveau atteint : un joueur qui découvre le jeu atteint le **niveau 4 à 6** ; un joueur appliqué, **8 à 10** ; un très bon joueur, **12 à 14** ; au-delà de 16, c'est exceptionnel ; le niveau 20 doit être presque inatteignable. La durée ne doit pas plafonner le niveau trop bas : un joueur parfait doit pouvoir atteindre au moins le niveau 16 dans le temps imparti.
- Compréhensible en cinq secondes, sans lire : la zone doit montrer clairement quoi toucher et quand. Retour immédiat à chaque action (visuel + son `ok`/`parfait`/`rate`).
- Entrées : `pointerdown/pointermove/pointerup` (doigt et souris). Sur ordinateur, ajoutez la barre d'espace ou les flèches si cela a du sens. Jamais de survol obligatoire.
- 60 images par seconde ; `requestAnimationFrame` avec un pas de temps réel (`performance.now()`), pas de logique liée à la fréquence d'affichage. Le rythme se cale sur `AG.son.temps()` quand il existe, sinon sur `performance.now()`.
- Dessin : DOM/CSS, SVG en ligne ou `<canvas>` (prenez en compte `devicePixelRatio`). Aucune image externe. CSS propre au jeu injectée par le fichier dans une balise `<style>` avec des classes préfixées (`.jr-…` pour rythme, `.jf-…` force, `.jx-…` reflexion, `.ja-…` reaction, `.je-…` endurance, `.jm-…` memoire).
- Habillage dans la charte : objets de jeu en or, bois, parchemin, fer, pierre ; runes, cibles de paille, enclume, sablier… Lisible sur fond de pierre sombre.

### Essai

`python3 tests/essai.py <id>` ouvre `essai_jeu.html?jeu=<id>` dans Chrome sans écran (390 × 844, tactile), touche « Commencer », enregistre des captures dans `tests/captures/` et affiche les erreurs de console et le résultat final. Copiez ce script en `tests/essai_<id>.py` pour y ajouter vos propres gestes (un joueur automatique est le meilleur moyen de vérifier la progression des niveaux et le résultat). Regardez vos captures : le jeu doit être beau et lisible, pas seulement fonctionner.

## 5. Combat (`src/combat.js`)

Duel automatique à un contre un, 90 secondes au plus ; au-delà, le combattant qui a gardé la plus grande part de ses points de vie gagne. Le moteur est une **fonction pure** (ni DOM, ni horloge, ni `Math.random`) pour être rejoué à l'identique et simulé en masse sous Node (`node tests/…js` après avoir fait `global.window = global` et chargé `base.js`).

### Caractéristiques

`force` (dégâts physiques), `precision` (chances de toucher, coups critiques), `intelligence` (dégâts magiques, puissance des soins), `reflexes` (esquive, vitesse d'attaque), `endurance` (points de vie, résistance), `memoire` (mana, temps de recharge).
Un personnage neuf a 5 partout (total 30). Totaux attendus par rang : D 30–90, C 90–180, B 180–330, A 330–530, S 530–780, SS 780–1080, SSS 1080–1430, SSSS 1430–1830, SSSS+ 1830 et plus. Les formules doivent rester saines de 5 à 600 par caractéristique.

### Classes

| id | nom | caractéristiques principales | style |
|---|---|---|---|
| `guerrier` | Guerrier | force, endurance | mêlée robuste, encaisse et use l'adversaire |
| `assassin` | Assassin | force, reflexes | dégâts en rafale, esquive, fragile |
| `archer` | Archer | precision, reflexes | distance, critiques, attaques rapides |
| `barde` | Barde | precision, memoire | bonus et malus, prépare les combos |
| `mage` | Mage | intelligence, memoire | gros sorts à long temps de recharge |
| `paladin` | Paladin | intelligence, endurance | soins et boucliers, combats longs |

Douze compétences par classe (72 en tout) : 3 connues au départ, puis une par boss des étages 10 à 90 (12 à l'étage 90). Chaque compétence a un coût en mana, un temps de recharge, 20 niveaux d'amélioration (`nivMax` 20 ; au-delà du niveau 10, le coût monte de 20 % par niveau). Mécanismes du moteur au-delà des états : incantation (interrompue par un étourdissement), riposte préparée, prochain critique amplifié, fenêtre de bonus (après un critique, adversaire étourdi), cumul par lancer d'une autre compétence, prolongation d'un état, changement de nature selon l'état, vol de mana, silence, purification, sacrifice de vie. `AG.competences.embleme(id, taille)` donne l'emblème SVG, `AG.competences.liens(id)` les liens poser/consommer de la classe, `AG.competences.famille(id)` la famille (attaque, magie, bonus, malus, défense, soin). États posés sur l'adversaire : `marque` (Marqué), `gele` (Gelé), `brise` (Brisé), `enflamme` (Enflammé) ; certaines compétences les posent, d'autres les consomment pour un effet renforcé. Chaque classe doit avoir au moins un enchaînement poser → consommer qui récompense un bon réglage des timers.

### Contrat

```js
// Combattant (entrée)
{
  nom: 'Ysolde',
  cls: 'guerrier',
  stats: { force: 12, precision: 8, intelligence: 5, reflexes: 9, endurance: 14, memoire: 6 },   // valeurs effectives, équipement compris
  competences: [                                   // 0 à 5 compétences équipées
    { id: 'brise_garde', niv: 1, mode: 'auto', prio: 1 },                       // part dès que possible ; prio 1 = d'abord
    { id: 'cri_de_guerre', niv: 2, mode: 'timer', debut: 3, intervalle: 20 }    // premier lancer à 3 s, puis toutes les 20 s ; si impossible à l'instant prévu, part dès que possible
  ],
  effets: [ { id: 'vol_vie', val: 0.05 } ],        // effets spéciaux d'équipement (liste ci-dessous)
  mods: { pv: 1, degats: 1 },                      // optionnel : multiplicateurs (ennemis, boss)
  mecanique: { type: 'bouclier_periodique', intervalle: 10, duree: 3 }   // optionnel : mécanique d'ennemi ou de boss
}

AG.combat.simuler(a, b, graine) -> {
  vainqueur: 'a' | 'b', duree: 57.4, fin: 'ko' | 'temps',
  a: { pvMax, pvFin, manaMax, degats, soins }, b: { ... },
  evts: [ {                       // triés par t croissant
    t: 3.5, src: 'a' | 'b',
    type: 'attaque' | 'competence' | 'esquive' | 'etat' | 'fin_etat' | 'soin' | 'bouclier' | 'mecanique' | 'ko' | 'temps',
    comp: 'brise_garde',          // si type 'competence'
    deg: 124, crit: true,         // dégâts infligés à l'adversaire, s'il y en a
    soin: 80,                     // soin reçu par src, s'il y en a
    etat: 'brise', consomme: 'brise',   // état posé / état consommé
    pv: { a: 1512, b: 984 }, bouclier: { a: 0, b: 150 }, mana: { a: 40, b: 12 },   // situation APRÈS l'événement
    txt: 'Brise-garde consomme Brisé : 124 dégâts'       // phrase pour le journal de combat
  } ]
}

AG.combat.derive(combattant) -> { pvMax, manaMax, regenMana, intervalleAttaque, degatsAttaque, critique, esquive, toucher, ... }  // pour l'affichage
AG.combat.puissance(combattant) -> entier      // indicateur global (classements, choix d'adversaire)
AG.combat.ETATS = { marque: { nom: 'Marqué', couleur: '#…' }, gele: …, brise: …, enflamme: … }
AG.combat.CLASSES = { guerrier: { nom: 'Guerrier', stats: ['force','endurance'], style: '…' }, … }

AG.competences.liste -> { id: { id, nom, cls, ordre (1..12), type: 'attaque'|'defense'|'soin'|'bonus'|'malus', icone, mana, recharge, pose: etat|null, consomme: etat|null, nivMax: 20 } }
AG.competences.deClasse(cls) -> les 12 définitions dans l'ordre de déblocage (les 3 premières sont connues au départ)
AG.competences.description(id, niv) -> phrase avec les valeurs chiffrées du niveau
AG.competences.coutAmelioration(id, nivActuel) -> pièces d'or (null au niveau max)
AG.competences.configParDefaut(cls, nbEmplacements) -> tableau `competences` raisonnable en mode auto

AG.tour.MAX = 100
AG.tour.etage(n) -> { n, nom, boss, section: 'Les caves', sprite, teinte, conseil, combattant, recompense: { or, butin: { chance, qualiteMin, qualiteMax }, debloque: true|false }, rangRequis }
AG.tour.rangRequis(n) -> 0..8        // rang à posséder : étages 1–18 rang D (0), 19–28 C, 29–38 B, 39–48 A, 49–58 S, 59–68 SS, 69–78 SSS, 79–80 SSSS, 81 et plus SSSS+ ; décalage `DECAL_RANG` = 8 ; au-delà de 100 la tour continue à l'infini
AG.tour.mannequin() -> combattant d'essai (énormément de points de vie, n'attaque pas)
```

`icone` : un nom parmi `epee`, `dague`, `arc`, `luth`, `baton`, `marteau`, `bouclier`, `coeur`, `flamme`, `givre`, `cible`, `fissure`, `eclair`, `cri`, `ombre`, `etoile`, `sablier`, `poison`.
`sprite` : `humain-f`, `humain-h`, `elfe-f`, `elfe-h`, `nain-f`, `nain-h`, `orc-f`, `orc-h`, `minotaure-f`, `minotaure-h`, `revenant-f`, `revenant-h` ou `garde` (soldat en armure noircie au grand bouclier). `teinte` : chaîne de filtre CSS (`'hue-rotate(40deg) saturate(1.2)'`) ou `null`, pour varier les ennemis.

Effets spéciaux d'équipement que le moteur doit appliquer (`effets: [{id, val}]`) :
- mineurs : `vol_vie` (part des dégâts d'attaque rendue en vie), `epines` (part des dégâts reçus renvoyée), `mana_plus` (mana max +val), `regen_pv` (val points de vie par seconde), `critique_plus` (+val de chance de critique, 0.05 = 5 points), `esquive_plus` (+val d'esquive), `hate` (+val de vitesse d'attaque) ;
- majeurs : `premiere_gratuite` (la première compétence du combat ne coûte pas de mana), `degats_marque`, `degats_gele`, `degats_brise`, `degats_enflamme` (+val de dégâts contre une cible dans cet état), `second_souffle` (une fois par combat, sous 30 % de vie, rend val × vie max), `ouverture` (la première attaque inflige × val), `recharge_moins` (temps de recharge −val), `bouclier_initial` (commence avec un bouclier de val × vie max).

### Réglages, conditions, recherche, comparaison (novembre)

- **Conditions en automatique** : chaque compétence équipée peut porter `cond` (facultatif) : `{t:'etat', v:'marque'|'gele'|'brise'|'enflamme'}` (seulement si l'adversaire est dans cet état), `{t:'pv', v:0.5}` (ma vie sous 50 %), `{t:'advpv', v:0.35}` (sa vie sous 35 %), `{t:'incante'}`, `{t:'etourdi'}`, `{t:'apres', v:id}` (garder pour après telle compétence), `{t:'vide'}` (lancer même sans l'état à consommer). Sans condition, un consommateur n'est pas lancé « à vide » si une compétence qui pose l'état est équipée et disponible dans `R.ATTENTE_POSEUR` (4 s) ; de même pour une compétence qui exige un adversaire étourdi. Les timers ne changent pas : ils passent avant les compétences automatiques.
- **Chance** : `res.chance = { a, b }` (coups, critiques, critiques attendus, tentatives, esquives, esquives attendues) ; `AG.analyse.chance(res)` en tire un verdict (favorable, moyen, défavorable). L'écart-type d'un critique est le principal facteur de hasard (`CRIT_MULT 1.8`).
- **Recherche** `AG.analyse.chercher(a, b, options)` : recuit simulé sur l'ordre, les premiers lancers, les intervalles, les conditions et le choix des compétences connues ; graines de recherche, de sélection et de validation toujours distinctes ; renvoie un contrôle `{progres, fini, pas(ms), finir(), arreter(), resultat}` (tranches de 20 ms, jamais bloquant). Rien n'est appliqué sans l'accord du joueur (`AG.regles.adopterReglage`). `AG.analyse.estimer(a, b, n)` donne le taux de victoire d'un duel avec sa marge d'erreur.
- **Comparaison** `AG.comparer` (`src/comparer.js`) : deux réglages, mêmes graines, N combats contre un adversaire de référence (mannequin, étage suivant, boss déjà rencontrés, adversaire d'arène, autre classe à caractéristiques égales) ; intervalle de confiance apparié toujours affiché, « écart non significatif » sinon.
- **Réglages nommés** : `p.comps.presets` (6 emplacements `{nom, liste}`), `p.comps.actif` (réglage chargé, mis à jour à chaque modification), `p.comps.usage = {tour, attaque, defense}` (emplacement désigné). `R.combattant(p, {usage})` choisit la liste selon l'usage (ou selon l'écran courant : `tour`, `arene`/`guilde`) ; la défense reste `p.comps.defense`.
- **Conseils d'étage** (`src/tour.js`) : chaque conseil a ses « gestes » (`AG.tour.appliquerGestes`), vérifiés par `node tests/conseils_tour.js [graines] [ecrire]` : un conseil n'est montré à une classe que s'il ne fait pas baisser son taux de victoire (liste entre `/*CONSEILS_OK*/` et `/*FIN*/`), sinon constat neutre. À relancer après tout changement d'équilibrage ou d'étalonnage.
- Outils d'équilibrage : `tests/equilibre_opt.js` (défauts, réglages cherchés A puis B, couverture, gain en équivalent de caractéristiques, ajustement des coefficients de classe `coefDeg`/`coefPv`), `tests/revue_combat/` (scripts du relecteur).

## 6. Équipement (`src/objets.js`)

Sept emplacements : `arme`, `casque`, `armure`, `gants`, `bottes`, `anneau`, `amulette`. Cinq qualités : 0 Commun (1 bonus, aucun effet), 1 Rare (2 bonus), 2 Épique (2 bonus + 1 effet mineur), 3 Légendaire (3 bonus + 1 effet majeur), 4 Mythique (3 bonus + 1 majeur + 1 mineur). Chaque objet exige un rang minimum (0 = D … 8 = SSSS+). L'équipement complète l'entraînement sans le remplacer : un jeu complet de 7 objets communs du rang du personnage vaut environ 8 % de ses caractéristiques, un jeu mythique forgé au maximum environ 30 %.

```js
objet = { id: 'o_k3f9', nom: 'Lame du couchant', slot: 'arme', qualite: 2, rang: 1, niv: 0, bonus: { force: 6, reflexes: 3 }, effets: [ { id: 'vol_vie', val: 0.05 } ], prix: 240 }

AG.objets.SLOTS, AG.objets.NOMS_SLOT = { arme: 'Arme', … }
AG.objets.QUALITES = [ { nom: 'Commun', couleur: '#…' }, … ]
AG.objets.generer({ rang, qualite, slot, graine }) -> objet      // qualite et slot facultatifs (tirés au sort) ; reproductible pour une graine
AG.objets.bonus(objet) -> { stat: valeur }                        // bonus effectifs, forge comprise
AG.objets.cumul(listeObjets) -> { bonus: { stat: total }, effets: [ { id, val } ] }   // effets de même id additionnés
AG.objets.lignes(objet) -> ['+6 Force', '+3 Réflexes', 'Vol de vie : 5 % des dégâts rendus en vie']
AG.objets.texteEffet({ id, val }) -> phrase
AG.objets.prixVente(objet) -> or
AG.objets.NIV_MAX = 5 ; AG.objets.coutForge(objet) -> or | null ; AG.objets.fragmentsForge(objet) -> fragments | null ; AG.objets.forger(objet) -> objet (niv + 1, modifie et renvoie)
AG.objets.fragmentsDe(objet) -> fragments obtenus en le démantelant ; AG.objets.coutRelance(objet) -> or ; AG.objets.relancer(objet) -> { ameliore, avant, apres, relances }
AG.objets.butin({ etage, boss, rang, graine }) -> objet | null   // tirage après une victoire dans la tour ; un boss donne toujours un objet, de qualité Rare au moins
AG.objets.boutique(jour, rang, graine) -> 6 objets               // stock du jour ('2026-11-13'), reproductible
AG.objets.icone(slot) -> chaîne SVG (viewBox 0 0 24 24, traits en currentColor)
AG.objets.NOMS_STAT = { force: 'Force', precision: 'Précision', intelligence: 'Intelligence', reflexes: 'Réflexes', endurance: 'Endurance', memoire: 'Mémoire' }
```

Économie de référence : victoire d'un étage n (première fois) ≈ 20 + 6 × n pièces d'or ; un objet commun de rang D ≈ 60 pièces, mythique de rang SSSS+ ≈ 60 000.

Objets mystère (onglet « Mystère » de l'équipement ; `R.prixMystere(p, niv, qualite)`, `R.acheterMystere(p, niv, qualite)` → `{ok, raison, objet, prix, monte, valeur}`, `R.limitesMystere(p)`, `AG.objets.tirerMystere`) : le joueur choisit un niveau d'objet (1 à étage maximal + 5, borné par son rang) et une qualité payée (Légendaire dès le rang B, Mythique dès le rang S). Prix = 125 % de la valeur moyenne de ce qu'on peut obtenir = base du niveau × multiplicateur de qualité (celui de la boutique), mélangé à 12 % avec la qualité du dessus (chance de montée d'un cran, nulle au Mythique et si la qualité du dessus est fermée au rang), avec une décote jusqu'à 20 % pour les niveaux 3 à 23. On reçoit un objet d'emplacement et de type au hasard, de qualité payée (ou une de plus), de niveau choisi ± 2 (resserré près de 1 et près du maximum) : en moyenne `valeur` ≈ 80 % du prix, avec un meilleur cas de 1,3 à 7 fois la mise. Tirage reproductible de graine `hash(graine de l'état, AG.etat.mystere.n)` ; le compteur avance avec le paiement, l'or est débité et l'objet ajouté au coffre dans la même opération, puis `AG.sauver()`. `AG.etat.mystere = {n, hist}` (5 derniers achats) ; toléré absent. Simulation : `node tests/mystere.js`.

## 7. État et règles (`src/etat.js`)

Ordre de chargement : `base.js`, `combat.js`, `competences.js`, `tour.js`, `objets.js`, `etat.js`, `app.js`, `glossaire.js`, `social.js`, `objectifs.js`, `ecrans_*.js` (dont `ecrans_objectifs.js`), `jeux/*.js`. `python3 build.py` assemble tout dans `dist/index.html` (CSS et JS en ligne, images dans `dist/img/`). `python3 tests/fumee.py chambre,tour,…` ouvre le jeu assemblé, crée un personnage, visite les écrans cités, capture dans `tests/captures/app_<ecran>.png` et affiche les erreurs de console.

- `AG.etat` : `{ or, coffre: [objets], persos: [...], actif, amis, guilde, boutique, reglages, graine, guide }`. `guide` (facultatif, toléré absent) : avancement du guide du débutant `{ etape, masque, fini, force, vuProfil, vuComp, dormi, base, dernier }` (voir `AG.guide`, §8) ; une ancienne sauvegarde d'un joueur déjà avancé reçoit `{ fini: true }`. L'or et le coffre sont communs aux personnages. **Après toute modification, appeler `AG.sauver()`.**
- `AG.perso()` : personnage actif `{ id, nom, race, sexe ('f'|'h'), cls, rang (0..8), stats: {force…}, energie (0..100), repos, bonusRepos, equip: {arme: objet|null, …}, comps: { niv: {idComp: niveau}, equipees: [{id, mode, prio, debut, intervalle}], defense: null | [même forme] }, tour: { max }, arene: { points, journal, … }, suivi }`.
- `AG.sprite(p)` → `'orc-h'` ; `AG.titrePerso(p)` → « Guerrière humaine » ; `AG.STATS`, `AG.NOMS_STAT`, `AG.RANGS`, `AG.CLASSES`, `AG.RACES`, `AG.COUT_COMBAT` (5), `AG.LIGUES`, `AG.jour()`, `AG.semaine()`.
- `AG.regles` (R) :
  - `R.statsEff(p)` → `{stats, bonus, effets}` ; `R.combattant(p, {defense})` → combattant pour `AG.combat.simuler` ; `R.puissance(p)`.
  - `R.emplacements(p)` (3, 4 au rang B, 5 au rang S) ; `R.connues(p)` → définitions des compétences débloquées ; `R.nivComp(p, id)` ; `R.validerComps(p, liste)` ; `R.configDefaut(p)` ; `R.ameliorerComp(p, id)` → booléen (paie l'or).
  - `R.peutAgir(p, cout)` ; `R.depenser(p, cout)` → false si le personnage dort ou manque d'énergie (ne sauvegarde pas : appeler `AG.sauver()`).
  - Tour : `R.blocageEtage(p, n)` → null ou raison ; `R.finEtage(p, etage, resultat, graine)` → `{gagne, premiere, or, objet, debloque}` (règle or, butin, progression, quêtes ; le joueur est le combattant `a`).
  - Objets : `R.equiper(p, objet)` (depuis le coffre ; refuse si `objet.rang > p.rang`), `R.retirer(p, slot)`, `R.vendre(objet)` → or reçu, `R.boutique(p)` → stock du jour (tableau), `R.acheter(objet)`, `R.forger(objet)` (objet du coffre ou porté) → booléens.
  - `R.bonusGuilde()` → `{entrainement, repos, orTour}` ; `R.contribuer(points)`.
- `AG.quetes.signal(p, type, n)` : types `seance`, `tour`, `arene`, `niveau`, `repos`, `boss`.
- `AG.store.nuage` (`'actif'` si la sauvegarde en ligne fonctionne), `AG.store.uid`, `AG.store.publier(collection, donnees)`, `AG.store.lister(collection)` (documents partagés entre joueurs ; voir `social.js`).

## 8. Interface (`src/app.js`)

- Écrans : `AG.ecran('tour', { nav: 'tour' | null, rendre(racine, params), quitter(), tic() })`. `racine` est un `<main class="ecran">` vide en colonne flex qui défile ; `nav` est l'onglet allumé de la barre du bas (`chambre`, `entrainement`, `tour`, `arene`, `guilde`) ou `null` pour la cacher ; `tic()` est appelé chaque seconde ; `quitter()` à la sortie (arrêter minuteries et animations).
- `AG.aller(id, params, {racine, remplacer})`, `AG.retour()`, `AG.rafraichir()` (redessine l'écran courant en gardant le défilement ; les `params` sont conservés, on peut y ranger l'état local de l'écran, par exemple l'onglet choisi).
- `AG.ui` : `icone(nom, taille, couleur)` (noms dans `AG.ICONES` : navigation, `fermer`, `coche`, `plus`, `cadenas`, `horloge`, `coffre`, `forge`, `boutique`, `rejouer`, `lecture`, `avance`, `passer`, `mannequin`, et toutes les icônes de compétences), `bouton(texte, {style:'or'|'fer', petit, large, surClic, desactive, icone})`, `entete(titre, {retour: true, droite: noeud, sous: texte})`, `jauge(val, max, 'verte'|'doree'|'rouge'|'bleue')`, `portrait(sprite, taille)`, `blason(rang, taille)`, `bourse()` (or du joueur), `prix(n)`, `onglets([{id, texte}], actif, surChoix)`, `modale({titre, corps, actions: [{texte, style, surClic, garder, desactive}], fermable})` → `{fermer()}`, `confirmer(texte, surOui, {titre, oui})`, `toast(texte)`, `ligne(libelle, valeur)`, `avisSommeil(p)` (bandeau si le personnage dort, sinon null : `AG.ajouter(racine, ui.avisSommeil(p))`).
- **Mots de jeu : `AG.ui.terme(mot, libelle)`** (`src/glossaire.js`). Rend un `<span>` souligné en pointillés qui, touché, ouvre la définition du mot dans une petite bulle (avec un lien « Tout le lexique »). `mot` est cherché dans `AG.glossaire` sans tenir compte des accents ni de la casse ; `libelle` (facultatif) est le texte affiché, par exemple `ui.terme('part du jour', 'Gain 100 %')`. Mot inconnu : simple texte. À employer **à la première apparition d'un mot de jeu dans un écran** (une fois par écran suffit, pas à chaque ligne), dans les textes, titres et libellés de lignes (`AG.el('span', null, ui.terme('mana'), ' : 40')`), mais pas à l'intérieur d'un bouton d'action (le toucher ouvre la bulle, pas l'action). `AG.ui.texteT('Ton {mana} baisse, {recharge|ta recharge}.')` renvoie un tableau de nœuds à passer à `AG.el`/`AG.ajouter` (`{mot}` ou `{mot|libellé}`). Pour ajouter un mot : une entrée dans `D` de `glossaire.js` (`'clé': ['Nom affiché', 'Une ou deux phrases.']`) et, si on veut qu'il figure au lexique, dans `GROUPES`. `AG.glossaire.chercher(mot)` → `{mot, def}` ; l'écran `lexique` (`AG.aller('lexique', {mot})`) liste tout, accessible depuis les réglages et la chambre.
- **Nombres de progression** : une caractéristique et un gain de caractéristique s'affichent partout avec deux décimales et une virgule, par le formateur unique `AG.ui.stat(x, signe)` (« 55,20 », « +0,18 »). Ne jamais arrondir à l'entier une valeur qui progresse par centièmes ; seuls les totaux de rang et les prérequis d'objet restent entiers.
- **Rang** (`AG.rang`, dans `ecrans_base.js`) : `AG.rang.debloque(r)` → phrases de ce que débloque le rang r (étages de la tour, équipement, emplacement de compétence, objet mystère, prime), `AG.rang.phrase(p)` → « Total de tes caractéristiques : 30 sur 90 pour tenter l'épreuve du rang C » (nœuds, avec mots touchables), `AG.rang.carte(p, {compact, sansBouton, liste})` → carte « Objectif » (jauge, phrase, nombre de séances estimé). Elle est affichée dans la chambre, sur l'écran de l'épreuve et, ajoutée automatiquement par un crochet sur `AG.combatUI.jouer`, à la fin de tout combat gagné (hors mannequin).
- **Guide du débutant** (`AG.guide`, dans `ecrans_base.js` ; état `AG.etat.guide`) : cinq étapes (s'entraîner, comprendre le gain via le profil, premier combat de tour, compétences, dormir), une consigne à la fois, jamais bloquantes, déduites des actes du joueur (`p.suivi.seances/combats` comparés à `guide.base`, écrans visités via le crochet de `AG.aller`, `AG.guide.noterSommeil()`). `AG.guide.bandeau('chambre'|'entrainement')` → bandeau ou null, `AG.guide.cible()` → `'entrainer'|'profil'|'tour'|'competences'|'dormir'|null` (l'élément correspondant reçoit la classe `.mise-en-avant`, utilisable ailleurs), `AG.guide.masquer()/afficher()/relancer()` (réglages). Jamais montré à un personnage de rang C ou plus, ou ayant passé l'étage 3 ou fait 12 séances (sauf relance volontaire). Un écran qui ajoute une étape ou une cible modifie `ETAPES`.
- `AG.ui.toast(texte)` : un seul toast à la fois (le nouveau remplace l'ancien), ancré en bas au-dessus de la barre de navigation, 2,5 s, fermé au toucher. `ui.modale` : les boutons d'`actions` (classe `.actions`) restent collés en bas de la fenêtre quand le texte dépasse ; autre contenu collant : ajouter la classe `actions`.
- Images : `AG.img.tete(sprite)` (portrait rond 160 px), `AG.img.buste(sprite)` (512 px), `AG.img.corps(sprite)` (personnage en pied détouré, 760 px de haut, tourné vers la droite : retourner l'adversaire avec `transform: scaleX(-1)`), `AG.img.stat(stat|'or'|'energie')`, `AG.img.decor('chambre'|'chambre_nuit'|'combat'|'entrainement'|'arene'|'guilde'|'tour'|'dragon')`. Le sprite `garde` n'a pas de buste (`tete` et `corps` seulement).
- Maquettes de référence (mise en page et ton à reprendre, images à remplacer par celles du jeu) : `/home/claude/aguerri/project/Combat.dc.html`, `Timers.dc.html`, `Tour.dc.html`, `Arene.dc.html`, `Guilde.dc.html`, `Classements.dc.html`. Écrans déjà écrits à imiter pour le style de code : `src/ecrans_base.js`.

### Composants et conventions de la seconde passe (novembre)
- `ui.verrouiller(delai)` / `ui.garde(fn)` : garde de réentrance globale (600 ms). Toute action qui lance un combat ou qui paie commence par `if (!ui.verrouiller()) return;` (ou est enveloppée par `ui.garde`) : deux `click()` synchrones ne produisent qu'une action. Test : `tests/passe2/double_appui.py` (compte les appels aux fonctions d'effet).
- `ui.plus(libelle, corps, {ouvert, classe})` : dépliant discret pour l'accessoire (fin de combat : « Plus » ; bilan : « Voir le détail » ; fiche de séance : « Règles du jeu et repère »).
- `ui.modale` : le corps défile (`.modale-corps`), le pied d'actions reste visible (`.pied`) ; option `colonne` pour empiler les boutons. `ui.paginer` : 12 lignes puis « Afficher la suite (N restants) ».
- `AG.valeurs` (`src/glossaire.js`) : toutes les valeurs de règles citées dans les textes (régénération, repos, bonus, étages par rang, emplacements, Sonné, forge) sont LUES dans les règles ; ne jamais écrire un chiffre en dur dans un texte. Le lexique y puise ses définitions (fonctions paresseuses).
- `AG.programmeCarte(p)` : carte du programme du jour (choix, « à l'honneur » / « fatigué »), utilisée par l'entraînement et par les objectifs.
- Guide : 5 étapes (séance, tour, équiper l'objet gagné [passe s'il n'y a rien à porter], compétences, dormir) ; il n'envoie plus au profil. Bandeau aussi sur l'écran d'équipement.
- Tour : le bouton « Combattre » vit dans une barre collante en bas de l'écran (toujours visible, aux deux tailles).
- Préréglages (compétences) : explicites. « Enregistrer » / « Enregistrer sous… », badge « modifié, non enregistré », confirmation avant de charger un autre préréglage si des modifications ne sont pas enregistrées. `R.majPreset` n'est plus appelé par l'écran.
- Fin de combat : trois actions visibles (principale, « Analyser le combat », retour), le reste sous « Plus ». Frise et valeurs estimées : moyenne de 12 combats simulés, valeurs arrondies (« environ 900 »).
- Analyse : un conseil n'est montré que s'il est vérifié en taux de victoire sur 24 combats neufs (écart d'au moins 10 %) ; sans conseil, la recherche d'un meilleur réglage est proposée comme action principale.

## 9. Visionneuse de combat (`src/ecrans_combat.js`)

Tous les combats (tour, arène, guilde, mannequin) passent par elle :

```js
AG.combatUI.jouer({
  titre: 'Tour, étage 23',
  a: combattant, b: combattant,                 // a = le joueur, à gauche ; b = l'adversaire, à droite
  spriteA: 'humain-f', spriteB: 'garde', teinteB: null,
  decor: 'combat',                              // ou 'arene', 'guilde'
  graine: 12345,                                // facultatif (tirée au sort sinon)
  resultat: null,                               // facultatif : résultat déjà simulé à rejouer tel quel
  surFin(resultat, graine) { return { lignes: [noeuds…], actions: [{ texte, style, surClic }] }; }   // appelé UNE SEULE FOIS, dès la simulation (avant l'écran) : les gains sont donc acquis même si le joueur quitte en cours de route ou recharge, et « Revoir le combat » ne rejoue que l'animation ; son retour remplit le panneau de fin sous « Victoire » / « Défaite »
});
```

Elle ouvre l'écran `combat` (barre du bas cachée), simule avec `AG.combat.simuler`, puis rejoue la chronologie : vitesse ×1 ou ×2, bouton « Passer », barres de vie et de mana, états posés, dégâts qui s'envolent, rangée des compétences du joueur avec leur prochain déclenchement, frise de 90 secondes, journal des derniers événements. À la fin : panneau « Victoire » ou « Défaite », contenu fourni par `surFin`, bouton « Revoir le combat », et par défaut un bouton « Continuer » qui fait `AG.retour()`.

Ajouts de novembre : `AG.analyse.ouvrir({resultat, a, b, titre, vue, usage})` (`vue` = options du combat, pour « Essayer ce réglage » ; `usage` = 'tour' ou 'attaque') ; « À vide » flotte sur l'adversaire quand un consommateur part sans état ; les chiffres flottants choisissent leur position pour ne pas se recouvrir ; la barre de mana porte sa légende ; le panneau de fin affiche l'indicateur de chance et, à la demande, l'estimation du duel sur 20 combats ; l'écran `competences` propose les réglages nommés, les conditions, l'adversaire de référence de la frise, la valeur estimée de chaque compétence et l'accès à `comparer`.

## 10. Travail à plusieurs sur les mêmes fichiers (corrections de novembre)

Plusieurs développeurs corrigent le jeu en même temps. Règles :
- chacun ne touche qu'aux fichiers et aux fonctions de son lot ; pour un fichier partagé, uniquement des modifications ciblées (remplacement d'un passage précis), jamais de réécriture du fichier entier ;
- relire le passage juste avant de le modifier : un autre développeur a pu changer le fichier entre-temps ; si une modification échoue parce que le texte a changé, relire et recommencer, ne jamais écraser ;
- tout nouveau champ de l'état est facultatif et toléré absent (anciennes sauvegardes) ;
- `python3 build.py` puis `node --check` sur chaque fichier modifié avant de rendre ; ne pas laisser le jeu cassé entre deux étapes ;
- une copie des sources d'avant les corrections est dans /home/claude/aguerri/sauvegarde_avant_corrections/ (lecture seule).

## 11. Progression et économie (revue de gestion)

Outils : `tests/revue_gestion/` (simulateur `sim.js`, comparaison `bilan.js` [graines] [jours] [profils] [niveaux] `--json`, `eco.js`, `captures_ui.py`). `AVANT=1` charge les sources de `sauvegarde_avant_corrections/`.

Nouveaux champs d'état, tous facultatifs et tolérés absents : `AG.etat.vu` (dernière date vue, horloge monotone), `AG.etat.fragments`, `p.visite {jour, serie, retour}`, `p.progChoix {jour, idx}`, `p.energieT`, `p.epreuve.echecs`, `p.meilleur`, `p.histNiv`, `p.tour.rej`, `p.obj` (objectifs), `guilde.bossN`, `bossPv`, `bossPrime`, `dernierBilan`.

- Horloge : `AG.horloge(porteur, n)` (porteur = `AG.etat` ou l'état des enchères) donne un temps de jeu monotone : un retard est ignoré, une avance de plus de 7 jours est pardonnée une fois par 30 jours (`AG.HORLOGE` : pardon, intervalle, plafond) ; un retour à l'heure normale ne bloque jamais (décalage `dec` en journées entières). L'énergie reste dans [0, max], les heures de repos dans [0, durée choisie], le rattrapage d'absence (`p.accueilJ`) ne se rejoue qu'une fois par `AG.ACCUEIL_INTERVALLE` = 30 jours ; un saut de N jours ne rapporte jamais plus qu'une attente honnête. Essais : `node tests/horloge.js`. `AG.jour`, `AG.semaine`, repos, quêtes, parts du jour, régénération et enchères l'utilisent. Ne jamais appeler `Date.now()` pour une règle de jeu.
- Énergie hors sommeil : `AG.REGEN` = 3 par heure, jusqu'à 40. Sommeil : `AG.REPOS.energie` rend [1 h, 2 h, … 8 h] = 5, 12, 20, 30, 42, 56, 75, 100 points (rendement croissant) ; « Bien reposé » à partir de 4 h (`AG.REPOS.bien` : +5 % par heure, 40 % au plus), un seul bonus par jour. `p.energie` est une propriété calculée (getter paresseux depuis `p.energieT`) ; `lierEnergie(p)` est appelé à la création et à la normalisation. Le sommeil reste la seule source de « Bien reposé » et rend bien plus.
- Programme du jour : `R.programmes(p)` (deux choix tirés de la date), `R.programme(p)`, `R.choisirProgramme(p, idx)` (avant la première séance du jour). `AG.PROGRAMME` : honneur x1,5, étude x1,5 (gain de caractéristiques), combat x1,5 (or de la tour), repos (énergie : deux fois, plafond 60) ; les deux choix proposés sont de nature différente (`AG.TYPES_PROGRAMME`), `R.coefProgramme`, `R.coefOrTour`. Écran : `blocProgramme` (ecrans_objectifs.js).
- Retour après absence : `R.visite(p)` (3 jours ou plus : Bien reposé de 10 % par jour manqué, 35 % au plus, marqué `retour`, et énergie pleine ; un sommeil ne le remplace pas par un moindre bonus).
- Épreuve : `AG.NIVEAU_EPREUVE`, `AG.NIVEAU_EPREUVE = [0,5,6,7,8,9,10,12,13]` (niveau du mini-jeu par rang visé : C 5, B 6, A 7, S 8, SS 9, SSS 10, SSSS 12, SSSS+ 13), `AG.EPREUVE_AIDE = [1, 2, 4, 6]` (un niveau de moins après 1, 2, 4 puis 6 échecs, jamais sous 4), `R.seuilEpreuve(p)`, `R.resumeEpreuve(p)` (règles en clair pour l'écran). Les écrans lisent `R.seuilEpreuve`, pas `AG.NIVEAU_EPREUVE` .
- Tour : `AG.REJEU` (un étage déjà vaincu rapporte 25 % de sa première récompense, puis 60, 35, 20, 10 % de cela, par jour et par étage ; plancher 5 %) ; `R.etageDuJour(p)` (récompense x3, trois fois par jour) ; `R.recompenseEtage(p, n)`. Le butin est orienté (`R.profilButin`) : emplacements faibles ou vides, affinités de classe.
- Reliques (prestige, rang A et plus) : `AG.RELIQUES` (5 reliques, 20 000 à 400 000 or, +1,5 % de caractéristiques chacune, 7,5 % au plus), `R.acheterRelique`, `R.bonusReliques`, appliquées par `R.statsEff` ; bloc `blocReliques` dans ecrans_objets.js.
- Butin : le niveau d'un objet tombé à l'étage N vaut N (le rang requis le plafonne mais ne le réduit plus) ; fragments : unité fixe `FRAG_U` (objets.js), un objet de niveau élevé exige des fragments de même valeur.
- Forge : coût en or et en fragments (`R.demanteler(objet)` donne des fragments, `R.fragments()`), relance du tirage (`R.relancer`), boutique renouvelable (`R.relancerBoutique`).
- Compétences : niveau maximal 20 (`NIV_MAX` dans competences.js) ; au-delà de 10, le coût monte de 20 % par niveau ; les niveaux 11 à 20 comptent dans la puissance affichée, les 48 personnages gérés et le boss.
- Social : les 48 bots progressent chaque jour de façon déterministe (`So.bots()`, rythmes `RYTHMES`, aucun plafond commun, même les « stagnants » avancent lentement ; un débutant a au moins 2 adversaires à sa portée sur 3 pendant ses 30 premiers combats, `So.aPortee`) ; boss de guilde (points de vie calculés sur un personnage standard du rang, non manipulables : `So._pvBoss`) avec prime (`So.primeBoss`, `So.verifierBoss`).
- Objectifs : `AG.objectifs` (`semaine(p)`, `reclamer`, `reclamerTout`, `hautsFaits`, `aRecuperer`, `signal(p, type, n)`) ; les événements viennent de `AG.quetes.signal` et de `etat.js`. Écran `objectifs`, accessible depuis la chambre.

## 12. Serveur du jeu (comptes, sauvegarde, anti-triche)

Le jeu tourne dans l'artefact Claude ou derrière son propre serveur (`serveur/`, Node sans dépendance, SQLite intégré). Le navigateur ne voit
qu'une seule interface, `AG.store` (src/etat.js) : `initNuage`, `pousser`, `publier(collection, donnees)`, `lister(collection)`.
`AG.store.mode` vaut `'artefact'` ou `'serveur'` ; `AG.store.nuage` vaut `'attente'`, `'actif'`, `'absent'` ou `'deconnecte'`
(serveur joignable, personne de connecté). Tout nouveau besoin de données partagées passe par ces quatre fonctions, jamais par un appel direct.

- **Routes** (`serveur/index.js`) : `/api/moi`, `/api/inscription`, `/api/connexion`, `/api/deconnexion`, `/api/mot-de-passe`, `/api/compte`,
  `/api/sauvegarde` (GET, PUT), `/api/partage/<arene|journal|encheres>` (GET, PUT), `/api/admin/controles`.
  Toute écriture exige l'en-tête `X-Aguerri: 1` et la même origine.
- **Écrans** : `src/ecrans_compte.js` (écran `compte`, `AG.blocCompte()` dans les réglages). Ils n'apparaissent qu'en mode serveur.
- **Règles côté serveur** : `serveur/regles.js` charge les fichiers de `src/` sans écran. Une règle modifiée dans `src/` l'est donc aussi
  pour le contrôle : relancer `node tests/serveur/honnetes.js` après tout changement de progression (gains, énergie, récompenses, objets),
  car une règle plus généreuse peut rapprocher un joueur honnête des bornes de `serveur/controle.js`.
- **Contrôle** (`serveur/controle.js`) : bornes dans `B`, mesurées par `tests/serveur/honnetes.js` (aucune alerte tolérée) et
  `tests/serveur/tricheurs.js`. Une sauvegarde n'est jamais refusée ; les anomalies vont dans la table `controles`.
- **Nouvelle collection partagée** : l'ajouter à `COLLECTIONS` et à `recevoirPartage` (serveur/index.js), et la déclarer dans l'artefact.

## 13. Les Profondeurs (`src/profondeurs.js`, `src/ecrans_profondeurs.js`)

Descente à étapes sous la tour (ouverte après l'étage 5) : portes à choisir, vie gardée d'un combat à l'autre, une bénédiction parmi trois après chaque
victoire, résonances à 3 et 5 bénédictions d'une famille, feu de camp, autel (pactes), colporteur, gardien toutes les cinq profondeurs.

- **Règles** dans `profondeurs.js` (chargé aussi par le serveur), sans écran. Actions : `descendre(p, libre)`, `preparer(p, i)` puis `finCombat(p, porte, resultat)`,
  `franchir(p, i)`, `benir`, `relancer`, `dormir`, `veiller`, `sceller`, `acheter`, `quitterEtal`, `remonter`. L'état est dans `p.prof` (facultatif) :
  `run.ph` dit la phase, `run.ch` ce qui est proposé. Tout est tiré de `run.g` : recharger ne change rien.
- **Moteur** : `combattant.pvDebut` (part de vie, 0 à 1) fait commencer un combat blessé ; les résultats portent `a.pvDebut` et `b.pvDebut`.
- **Difficulté** : l'adversaire est l'écho d'un étage déjà atteint. Sa vie et ses coups sont calés par simulation contre un personnage de référence
  (`ETALON`), puis grandissent à chaque profondeur (`croissance`). Mesure : `node tests/profondeurs.js [N] [cas]`. Repères : équipement Rare et jeu réfléchi,
  11 à 13 profondeurs ; choix au hasard, 7 ; sans équipement, 6 à 8 ; Légendaire, 17 à 19.
- **Économie** : une descente récompensée par jour (10 énergie), les autres sans gain. `tests/contre_gestion/sim.js` en joue une par jour
  (`cfg.sansProfondeurs` l'enlève) : l'or total monte d'environ un tiers chez les joueurs avancés, l'étage et le rang ne bougent pas.
- **Écran** : classes `gf-*`. Parcours : `python3 tests/profondeurs_ui.py [largeur] [hauteur]`.

## 14. Décors d'ambiance (`src/decors.js`)

`AG.decors.LISTE` décrit une ambiance par section de la tour, plus les Profondeurs et les lieux fixes (`lieu_arene`…) : un fond peint existant, un étalonnage
(filtre CSS), un voile de lumière, des silhouettes SVG et des particules. Aucune image nouvelle : le poids ne bouge pas.
La visionneuse prend `ambiance: AG.decors.deEtage(n)` (à défaut, `decor`). Un écran pose un décor avec `AG.decors.calques(id, classeDuFond)`.
Règle de lumière : ambiance froide ou sombre, un seul foyer chaud ; pas de néon.

## 15. Musique et vibrations (`src/musique.js`)

Pièces modales écrites en notes (`chant`, `accords`) et jouées par des instruments de synthèse à travers le contexte de `AG.son` ; aucun fichier son.
`AG.musique.pourEcran(id)` donne la pièce d'un écran (`null` : silence, `undefined` : ne rien changer) ; la visionneuse joue `o.musique` (`'combat'` ou `'boss'`).
Silence pendant les mini-jeux et quand la page est cachée. Réglages facultatifs : `reglages.musique`, `volMusique`, `volSons`, `vibrations` ;
après un changement, appeler `AG.musique.appliquer()`. `AG.vibrer(motif)` est sans effet si l'appareil ne vibre pas ou si le joueur l'a coupé.
Mesure des niveaux : `python3 tests/musique.py [dossier]` (écrit aussi les pièces en .wav).

## 16. Bestiaire, étoiles et récit (`src/bestiaire.js`, `src/ecrans_bestiaire.js`)

- **Étoiles** : trois par étage de 1 à 100 (vaincre ; garder la moitié de sa vie ; finir en `duree(n, classe)` secondes), cumulées d'un combat à l'autre.
  `R.finEtage` appelle `AG.bestiaire.noter` et renvoie `etoiles: { masque, nouvelles }`. État facultatif : `p.tour.et` (un chiffre 0 à 7 par étage).
  Une ancienne sauvegarde vaut une étoile par étage vaincu. Mesure des seuils : `node tests/etoiles.js` (environ 4 % de triples au premier passage, 45 % à
  1,2 fois le total attendu, 85 % à 1,5 fois ; les classes lentes ont plus de temps, `RYTHME`).
- **Paliers** : à 15 et 30 étoiles d'une section, `recevoir(p, section, palier)` (or et fragments, puis or et objet Épique ou mieux ; voir `recompense`).
  Reçus dans `p.tour.rs`. Le serveur vérifie que les étoiles existent et ajoute l'or des paliers à sa borne (`serveur/controle.js`).
- **Récit** : `SECTIONS[s]` = `recit` (arrivée), `avant` (réplique du boss, montrée dans la fiche et au début du combat par `o.replique`), `apres` (bilan de
  la première victoire). `p.tour.lu` = nombre de chapitres lus. `B.lore(n)` : portrait de chaque adversaire.
- **Interface** : `ui.etoiles(masque, taille, nouvelles)`, `ui.conditionsEtoiles(n, masque, classe)`. Écran `bestiaire`, paramètre `section` (0 à 9), classes `bt-*`.
- Essais : `node tests/bestiaire.js`, `python3 tests/bestiaire_ui.py [largeur] [hauteur]`.

## 17. Équipement en silhouette et confort

- **Onglet « Porté »** : personnage en pied, sept emplacements (`.ob-cel`, un `aria-label` « Casque : nom »), même feuille qu'avant (`feuilleSlot`).
  `R.mieuxPour(p, slot)` renvoie `{ objet, gain }` ou `null` d'après `R.puissance` (calcul direct, moins d'une milliseconde pour quarante objets) ;
  `R.equiperAuMieux(p)` les porte. La puissance compte chaque effet d'objet pour la même valeur : un joueur averti peut faire mieux à la main.
- **Vitesse de combat** retenue dans `reglages.vitesse` (1 ou 2).
- **Enchaînement** : après une première victoire, « Combattre l'étage N » lance le combat suivant ; avant un boss, sans énergie ou pendant le guide, on
  repasse par la tour (« Étage suivant »).
- Mesures de finition (`tests/finition/`) : `lib.py` parcourt aussi le bestiaire et une descente entière, phase par phase.
- Essai : `python3 tests/confort_ui.py [largeur] [hauteur]`.

## 18. Hors ligne (`serveur/hors_ligne.js`)

Seulement derrière le serveur du jeu, en contexte sûr (HTTPS ou localhost) ; l'artefact n'est pas concerné. `/sw.js` est fabriqué par le serveur avec
l'empreinte de chaque image : la page passe par le réseau d'abord, les images par leur copie, `/api` n'est jamais touché.
`AG.store.horsLigne` est vrai quand le serveur ne répond pas ; la partie vit alors dans la copie de l'appareil. `AG.demarrer` se reconnecte à l'événement
`online` (et toutes les 30 secondes) : la partie la plus récente (`maj`) l'emporte, comme à l'ouverture. `AG.store.confirmer()` dit si le serveur a bien
reçu la partie : à appeler avant d'effacer la copie locale. Essai, serveur réellement arrêté : `python3 tests/serveur/hors_ligne.py`.
