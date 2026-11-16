/* Aguerri — équipement : génération d'objets, noms, forge, prix, butin de la tour, boutique (AG.objets).
   Fonctions pures : ni DOM, ni horloge, ni Math.random ; tout aléa vient de la graine passée (AG.util.rng). */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;

  // ---------- tables de base
  var SLOTS = ['arme', 'casque', 'armure', 'gants', 'bottes', 'anneau', 'amulette'];
  var STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];
  var NOMS_SLOT = { arme: 'Arme', casque: 'Casque', armure: 'Armure', gants: 'Gants', bottes: 'Bottes', anneau: 'Anneau', amulette: 'Amulette' };
  var NOMS_STAT = { force: 'Force', precision: 'Précision', intelligence: 'Intelligence', reflexes: 'Réflexes', endurance: 'Endurance', memoire: 'Mémoire' };
  /* Couleurs de luminance moyenne : contraste d'environ 3:1 sur le parchemin comme sur la pierre sombre (texte gras ou icône). */
  var QUALITES = [
    { nom: 'Commun', couleur: '#7F776B' },
    { nom: 'Rare', couleur: '#3874E0' },
    { nom: 'Épique', couleur: '#9457E0' },
    { nom: 'Légendaire', couleur: '#B26606' },
    { nom: 'Mythique', couleur: '#D93D2F' }
  ];
  var NIV_MAX = 5;

  /* Échelle de puissance. MILIEU = milieu de la fourchette de total de caractéristiques du rang (D … SSSS+).
     PART = part de ce total apportée par un jeu complet de 7 objets de la qualité, non forgés. */
  var MILIEU = [60, 135, 255, 430, 655, 930, 1255, 1630, 2055];
  var PART = [0.08, 0.12, 0.16, 0.21, 0.25];
  var NB_BONUS = [1, 2, 2, 3, 3];
  var POIDS_SLOT = { arme: 1.25, casque: 1, armure: 1.15, gants: 0.9, bottes: 0.9, anneau: 0.9, amulette: 0.9 };   // somme 7
  /* Forge : +6 % du total des bonus par niveau (soit +30 % au niveau 5), et au moins FORGE_MIN point par niveau
     pour qu'aucun niveau payé ne reste sans effet visible. Sur les petits objets (moins de 25 points, soit tout ce qui est
     sous le rang S) ce minimum pèse plus que les 6 % ; c'est le coût, à plancher élevé, qui tient la forge à sa place.
     Coût du niveau n -> n+1 : FORGE_COUT[n] × (FORGE_PRIX × prix + FORGE_FIXE + FORGE_RANG × base du rang). */
  var FORGE_PART = 0.06, FORGE_MIN = 1;
  /* Coût en or du niveau n -> n+1 : FORGE_COUT[n] × (FORGE_PRIX × prix + FORGE_RANG × base du niveau d'objet), soit environ le quart de l'ancien prix.
     Il faut aussi des fragments (FORGE_FRAG × FORGE_COUT[n] × prix / unité de fragment), obtenus en démantelant des objets (R.demanteler) : un objet démantelé
     donne FRAG_PART_VENTE × son prix de vente / unité. La forge d'un objet au maximum coûte donc à peu près l'équivalent en fragments d'un à deux objets de même qualité. */
  var FORGE_COUT = [1, 1.4, 1.9, 2.5, 3.2], FORGE_PRIX = 0.045, FORGE_FIXE = 0, FORGE_RANG = 0.55;
  var FRAG_UNITE = 0.08, FRAG_PART_VENTE = 1, FORGE_FRAG = 0.07;
  /* Fragments : unité FIXE de 6 or de valeur de revente par fragment, à tous les niveaux. Un objet démantelé rend prixVente / 6 (donc son niveau et sa qualité comptent),
     et la forge demande FORGE_FRAG × FORGE_COUT × prix / 6 : un objet de niveau 60 demande des dizaines de fois plus de fragments qu'un objet de niveau 1, et un objet de niveau 1
     en rend autant de fois moins. Le coût en or d'un fragment est donc le même à tous les niveaux (environ 20 or acheté en boutique, plus avec la marge d'un objet mystère). */
  var FRAG_U = 6;
  /* Relance du tirage (forge avancée) : 30 % du prix théorique, +50 % à chaque relance de l'objet. */
  var RELANCE_PART = 0.3, RELANCE_PLUS = 0.5;
  /* Butin adapté : part des objets du butin dont l'emplacement est tiré parmi les emplacements faibles du joueur, et part dont le type va avec sa classe. */
  var BIAIS_SLOT = 0.9, BIAIS_TYPE = 0.8, QUALITE_PORTEE = 0.5;   // emplacement visé : la qualité est tirée deux fois, la meilleure est gardée
  /* Prix : base du rang (calée sur l'or d'une victoire, 53 + 60 × rang au milieu du rang) × multiplicateur de qualité. */
  var MULT_PRIX = [1, 6.6, 16, 40, 99.5];
  var PRIX_SLOT = { arme: 1.12, casque: 1, armure: 1.07, gants: 0.95, bottes: 0.95, anneau: 0.95, amulette: 0.96 };
  var PART_VENTE = 0.3, PART_VENTE_FORGE = 0.15;
  var QUALITE_LIBRE = [58, 28, 10, 3.2, 0.8];   // tirage de generer() sans qualité imposée

  /* Les bonus secondaires suivent plus souvent les paires de caractéristiques des classes. */
  var SYNERGIE = {
    force: ['endurance', 'reflexes'], precision: ['reflexes', 'memoire'], intelligence: ['memoire', 'endurance'],
    reflexes: ['force', 'precision'], endurance: ['force', 'intelligence'], memoire: ['precision', 'intelligence']
  };

  /* Effets spéciaux (identifiants de DEV.md, section 5). val = base + pas × rang + jeu × aléa, arrondi au pas `arr`.
     Valeurs étalonnées sur le moteur de combat (tests/objets_combat.js) : un effet vaut de 0,5 à 2 % de caractéristiques,
     les 14 effets d'un jeu mythique une dizaine de points, à tous les rangs.
     Chaque effet n'existe que sur un à quatre emplacements, ce qui borne son cumul sur un jeu complet
     (`ouverture` et `premiere_gratuite`, qui ne s'additionnent pas avec sens, sur un seul). */
  var EFFETS = {
    premiere_gratuite: { type: 'majeur', nom: 'Prélude', fixe: 1 },
    ouverture: { type: 'majeur', nom: 'Ouverture', base: 2, pas: 0.06, jeu: 0.2, arr: 0.1 },
    degats_marque: { type: 'majeur', nom: 'Traque', base: 0.08, pas: 0.006, jeu: 0.02, arr: 0.01 },
    degats_gele: { type: 'majeur', nom: 'Givre mordant', base: 0.08, pas: 0.006, jeu: 0.02, arr: 0.01 },
    degats_brise: { type: 'majeur', nom: 'Démolition', base: 0.08, pas: 0.006, jeu: 0.02, arr: 0.01 },
    degats_enflamme: { type: 'majeur', nom: 'Attise-braise', base: 0.08, pas: 0.006, jeu: 0.02, arr: 0.01 },
    second_souffle: { type: 'majeur', nom: 'Second souffle', base: 0.05, pas: 0.003, jeu: 0.015, arr: 0.005 },
    recharge_moins: { type: 'majeur', nom: 'Célérité', base: 0.05, pas: 0.005, jeu: 0.01, arr: 0.005 },
    bouclier_initial: { type: 'majeur', nom: 'Rempart', base: 0.05, pas: 0.003, jeu: 0.015, arr: 0.005 },
    vol_vie: { type: 'mineur', nom: 'Vol de vie', base: 0.025, pas: 0.0025, jeu: 0.01, arr: 0.005 },
    epines: { type: 'mineur', nom: 'Épines', base: 0.03, pas: 0.0025, jeu: 0.01, arr: 0.005 },
    mana_plus: { type: 'mineur', nom: 'Réserve de mana', base: 10, pas: 1.25, jeu: 3, arr: 1 },       // le mana max du moteur va de 60 à 140 à tout rang
    regen_pv: { type: 'mineur', nom: 'Régénération', echelle: 1 / 60, arr: 1 },                        // environ 0,07 % de la vie max par seconde
    critique_plus: { type: 'mineur', nom: 'Coup critique', base: 0.02, pas: 0.0025, jeu: 0.01, arr: 0.005 },
    esquive_plus: { type: 'mineur', nom: 'Esquive', base: 0.015, pas: 0.002, jeu: 0.01, arr: 0.005 },
    hate: { type: 'mineur', nom: 'Hâte', base: 0.03, pas: 0.003, jeu: 0.01, arr: 0.005 }
  };
  var ORDRE_EFFETS = Object.keys(EFFETS);
  var MINEURS = {
    arme: ['vol_vie', 'critique_plus', 'hate'],
    casque: ['mana_plus', 'epines', 'regen_pv'],
    armure: ['epines', 'regen_pv'],
    gants: ['critique_plus', 'hate', 'vol_vie'],
    bottes: ['esquive_plus', 'hate', 'regen_pv'],
    anneau: ['critique_plus', 'mana_plus', 'vol_vie', 'esquive_plus'],
    amulette: ['mana_plus', 'regen_pv', 'esquive_plus', 'epines']
  };
  var MAJEURS = {
    arme: ['ouverture', 'degats_marque', 'degats_gele', 'degats_brise', 'degats_enflamme'],
    casque: ['bouclier_initial', 'degats_marque'],
    armure: ['bouclier_initial', 'second_souffle'],
    gants: ['degats_brise', 'degats_gele', 'degats_enflamme'],
    bottes: ['second_souffle', 'recharge_moins'],
    anneau: ['recharge_moins', 'degats_gele', 'degats_enflamme'],
    amulette: ['premiere_gratuite', 'recharge_moins']
  };

  // ---------- outils
  function borneEntier(v, a, b, defaut) {
    v = Math.floor(Number(v));
    if (!isFinite(v)) return defaut;
    return v < a ? a : v > b ? b : v;
  }
  function graineDe(g) {
    if (typeof g === 'number' && isFinite(g)) return g >>> 0;
    return g == null ? 1 : U.hash(String(g));
  }
  function tirerPoids(rnd, poids) {
    var total = 0, i, x;
    for (i = 0; i < poids.length; i++) total += poids[i];
    x = rnd() * total;
    for (i = 0; i < poids.length; i++) { x -= poids[i]; if (x < 0) return i; }
    for (i = poids.length - 1; i >= 0; i--) if (poids[i] > 0) return i;
    return 0;
  }
  function tirer(rnd, tab) { return tab[Math.floor(rnd() * tab.length)]; }
  function net(x) { return Math.round(x * 10000) / 10000; }
  /** Arrondi « de marchand » : au 5 près sous 500, au 10 sous 2 000, au 50 sous 10 000, au 100 sous 50 000, au 500 au-delà. */
  function joli(x) {
    var pas = x < 500 ? 5 : x < 2000 ? 10 : x < 10000 ? 50 : x < 50000 ? 100 : 500;
    return Math.max(pas, Math.round(x / pas) * pas);
  }
  function baseRang(rang) { return 60 + 68 * rang; }
  function rangEtage(n) { return Math.min(8, Math.max(0, Math.floor((n - 1) / 10))); }


  // ---------- niveau d'objet et fourchettes de tirage
  /* Niveau d'objet `niv` : l'étage de la tour où l'objet tombe (1 à 100, et au-delà au rang SSSS+, car la tour continue).
     `rang` s'en déduit comme AG.tour.rangRequis (étages 1 à 10 -> 0, 11 à 20 -> 1, … 81 et plus -> 8).
     Puissance de référence : le total de caractéristiques d'un personnage au même niveau. Dans un rang, il monte de façon
     continue entre les bornes de DEV.md (D 30–90, C 90–180 …) : la moyenne sur les dix niveaux d'un rang redonne MILIEU. */
  var BAS = [30, 90, 180, 330, 530, 780, 1080, 1430, 1830];
  var HAUT = [90, 180, 330, 530, 780, 1080, 1430, 1830, 2280];
  function rangDeNiv(niv) { return Math.min(8, Math.max(0, Math.floor((niv - 1) / 10))); }
  function totalRef(niv) {
    niv = Math.max(1, niv);
    var r = rangDeNiv(niv), t = (niv - 1 - 10 * r + 0.5) / 10;
    return BAS[r] + (HAUT[r] - BAS[r]) * t;   // au rang 8, t dépasse 1 après le niveau 90 : la progression continue
  }
  /** « Rang continu » : vaut le rang en moyenne sur les dix niveaux de ce rang. */
  function xNiv(niv) { return (Math.max(1, niv) - 5.5) / 10; }
  function baseNiv(niv) { return 60 + 68 * xNiv(niv); }

  /* Largeur relative des fourchettes (demi-largeur : ±10 % veut dire de 90 à 110 % de la valeur de base).
     Par qualité : ±10 % (commun), 14, 18, 24, ±30 % (mythique). Le niveau l'élargit un peu (de ×0,85 au niveau 1 à ×1,15 au
     niveau 100, et au-delà) car un tirage vaut plus là où les valeurs sont grandes, avec un plafond par qualité
     (12, 18, 24, 32, 40 %) pour qu'un tirage haut-de-gamme reste possible mais jamais absurde. La moyenne ne bouge pas. */
  var LARGEUR = [0.10, 0.14, 0.18, 0.24, 0.30], PLAFOND = [0.12, 0.18, 0.24, 0.32, 0.40];
  function largeur(q, niv) { return Math.min(PLAFOND[q], LARGEUR[q] * (0.85 + 0.003 * Math.max(1, niv))); }
  /* Un cran de plus ou de moins sur le nombre de bonus (le budget total ne change pas : il est seulement réparti autrement). */
  var NB_MOINS = [0, 0.10, 0.12, 0.12, 0.12], NB_PLUS = [0.10, 0.12, 0.12, 0.12, 0.10], NB_MAX = 4;
  var PARTS = [null, [1], [0.6, 0.4], [0.46, 0.32, 0.22], [0.36, 0.28, 0.22, 0.14]];
  var DEMI_MIN = 0.75;   // les bonus d'au moins 2 points ont toujours ±0,75 de jeu : l'entier ne masque pas la fourchette
  var POIDS_EFFET = 0.2;  // poids d'un effet dans l'indice de tirage, en part du total des bonus

  /** Fourchette entière [min, max] d'un bonus de valeur de base `base`. */
  function plageBonus(base, w) {
    var demi = base >= 2 ? Math.max(base * w, DEMI_MIN) : base * w;
    var lo = Math.max(1, Math.floor(base - demi + 1e-9)), hi = Math.max(lo, Math.ceil(base + demi - 1e-9));
    return [lo, hi, demi];
  }
  function tirerBonus(rnd, base, pl) {
    var x = base - pl[2] + 2 * pl[2] * rnd(), f = Math.floor(x), v = f + (rnd() < x - f ? 1 : 0);   // arrondi tiré au sort : la moyenne reste juste
    return Math.min(pl[1], Math.max(pl[0], v));
  }
  /** Fourchette [min, max] de la valeur d'un effet spécial pour une qualité et un niveau d'objet. */
  function plageEffet(id, q, niv) {
    var d = EFFETS[id];
    if (!d) return [0, 0];
    if (d.fixe != null) return [d.fixe, d.fixe];
    var c = d.echelle ? totalRef(niv) * d.echelle : d.base + d.pas * xNiv(niv) + d.jeu * 0.5, w = largeur(q, niv);
    var lo = c * (1 - w), hi = c * (1 + w), arr = d.arr || 0.0001;
    lo = Math.max(arr, Math.round(lo / arr) * arr); hi = Math.max(lo, Math.round(hi / arr) * arr);
    return [net(lo), net(hi)];
  }
  function tirerEffet(rnd, liste, q, niv) {
    var id = tirer(rnd, liste), d = EFFETS[id], pl = plageEffet(id, q, niv), alea = rnd(), val = pl[0] + (pl[1] - pl[0]) * alea;
    if (d.arr) val = Math.round(val / d.arr) * d.arr;
    return { id: id, val: net(Math.min(pl[1], Math.max(pl[0], val))), min: pl[0], max: pl[1] };
  }
  function pos(v, lo, hi) { return hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) : 0.5; }
  /** Indice de tirage de 0 à 100 : où tombent les valeurs dans leurs fourchettes (moyenne pondérée par l'importance de chaque ligne).
     50 = tirage moyen ; les parties sans fourchette réelle (valeur unique) ne comptent pas. */
  function indice(o) {
    var cles = Object.keys((o && o.bonus) || {}), pl = (o && o.plage) || {}, somme = 0, tot = 0, ref = 0, num = 0;
    cles.forEach(function (k) { if (pl[k]) ref += (pl[k][0] + pl[k][1]) / 2; });
    cles.forEach(function (k) {
      if (!pl[k] || !(pl[k][1] > pl[k][0])) return;
      var w = (pl[k][0] + pl[k][1]) / 2; num += w * pos(o.bonus[k], pl[k][0], pl[k][1]); tot += w;
    });
    ((o && o.effets) || []).forEach(function (e) {
      if (e.min == null || !(e.max > e.min)) return;
      var w = POIDS_EFFET * ref; num += w * pos(e.val, e.min, e.max); tot += w;
    });
    somme = tot > 0 ? num / tot : 0.5;
    return Math.round(100 * somme);
  }

  // ---------- prérequis
  /* Un prérequis vaut une part de la caractéristique moyenne attendue au niveau de l'objet (totalRef / 6), tirée dans une fourchette
     qui monte avec la qualité. Rare : une caractéristique (3 fois sur 4) ; Épique et mieux : deux. Jamais moins de 6 (un personnage neuf a 5). */
  var REQ_PART = [null, [0.60, 0.72], [0.66, 0.80], [0.72, 0.86], [0.78, 0.90]];
  var REQ_MIN = 6;
  function tirerRequis(rnd, q, niv, stats, aff) {
    var req = {};
    if (q < 1) return req;
    var nb = q === 1 ? (rnd() < 0.75 ? 1 : 0) : 2, pr = REQ_PART[q], moy = totalRef(niv) / 6;
    var choix = [], autres = STATS.filter(function (s) { return stats.indexOf(s) < 0; }).sort(function (a, b) { return aff[STATS.indexOf(b)] - aff[STATS.indexOf(a)]; });
    if (nb >= 1) choix.push(stats[0]);
    if (nb >= 2) {
      var seconds = stats.length > 1 ? stats.slice(1, 3) : autres.slice(0, 1);
      choix.push(seconds[Math.floor(rnd() * seconds.length)]);
    }
    choix.forEach(function (s) { req[s] = Math.max(REQ_MIN, Math.round((pr[0] + (pr[1] - pr[0]) * rnd()) * moy)); });
    return req;
  }
  // ---------- noms
  /* Adjectif : [masc. sing., fém. sing., masc. plur., fém. plur.] ; les formes régulières sont déduites. */
  function A(ms, fs, mp, fp) {
    fs = fs || (/e$/.test(ms) ? ms : ms + 'e');
    mp = mp || (/[sx]$/.test(ms) ? ms : ms + 's');
    return [ms, fs, mp, fp || fs + 's'];
  }
  function AX(racine) { return A(racine + 'eux', racine + 'euse', racine + 'eux', racine + 'euses'); }   // noueux, poussiéreux…
  function AL(racine) { return A(racine + 'al', racine + 'ale', racine + 'aux', racine + 'ales'); }       // royal, ancestral…
  function AE(racine) { return A(racine + 'el', racine + 'elle', racine + 'els', racine + 'elles'); }     // éternel…
  var INV = function (t) { return [t, t, t, t]; };
  var GENRES = { m: 0, f: 1, mp: 2, fp: 3 };
  var GROSSIER = A('grossier', 'grossière', 'grossiers', 'grossières');


  /* Types d'objets : identifiant stable `type` (pour l'image, le nom, le genre grammatical), matière (pour les adjectifs d'usure),
     affinités de caractéristiques propres au type (poids de tirage des bonus), qualités possibles (min, max). */
  var CODES = { f: 'force', p: 'precision', i: 'intelligence', r: 'reflexes', e: 'endurance', m: 'memoire' };
  var TYPES = {}, TYPES_PAR_SLOT = {};
  SLOTS.forEach(function (s) { TYPES_PAR_SLOT[s] = []; });
  function poidsDe(chaine) {
    var w = STATS.map(function () { return 0.3; });
    chaine.split(' ').forEach(function (t) { w[STATS.indexOf(CODES[t.charAt(0)])] = parseFloat(t.slice(1)); });
    return w;
  }
  function T(slot, type, nom, genre, cat, affinites, qmin, qmax) {
    var d = { type: type, slot: slot, nom: nom, genre: genre, cat: cat, aff: poidsDe(affinites), qmin: qmin || 0, qmax: qmax == null ? 4 : qmax };
    TYPES[type] = d; TYPES_PAR_SLOT[slot].push(d);
  }
  // armes
  T('arme', 'epee', 'Épée', 'f', 'lame', 'f6 r2 p1.5 e1');
  T('arme', 'lame', 'Lame', 'f', 'lame', 'f4 r4 p2');
  T('arme', 'glaive', 'Glaive', 'm', 'lame', 'f5 e2 r1.5');
  T('arme', 'espadon', 'Espadon', 'm', 'lame', 'f7 e2 p0.6', 1);
  T('arme', 'claymore', 'Claymore', 'f', 'lame', 'f6 e3 r1', 1);
  T('arme', 'hache', 'Hache', 'f', 'lame', 'f7 e2 p1');
  T('arme', 'masse', 'Masse', 'f', 'cont', 'f6 e3 i0.5');
  T('arme', 'marteau', 'Marteau', 'm', 'cont', 'f6 e3 p1');
  T('arme', 'marteau_guerre', 'Marteau de guerre', 'm', 'cont', 'f7 e3 p0.6', 1);
  T('arme', 'fleau', 'Fléau', 'm', 'cont', 'f5 r3 p2');
  T('arme', 'gourdin', 'Gourdin', 'm', 'bois', 'f5 e3', 0, 1);
  T('arme', 'massue', 'Massue', 'f', 'bois', 'f6 e3', 0, 1);
  T('arme', 'maillet', 'Maillet', 'm', 'bois', 'f4 e3 i2', 0, 2);
  T('arme', 'hallebarde', 'Hallebarde', 'f', 'lame', 'f5 p3 e2', 1);
  T('arme', 'lance', 'Lance', 'f', 'bois', 'p4 f4 e2');
  T('arme', 'pique', 'Pique', 'f', 'bois', 'e4 f3 p3');
  T('arme', 'epieu', 'Épieu', 'm', 'bois', 'p4 f3 r2');
  T('arme', 'javelot', 'Javelot', 'm', 'bois', 'p5 f2 r2');
  T('arme', 'arc', 'Arc', 'm', 'bois', 'p7 r3 m1.5');
  T('arme', 'arbalete', 'Arbalète', 'f', 'bois', 'p7 f2 m1.5 e1');
  T('arme', 'fronde', 'Fronde', 'f', 'tissu', 'p5 r3', 0, 2);
  T('arme', 'sarbacane', 'Sarbacane', 'f', 'bois', 'p5 r3 m1', 0, 2);
  T('arme', 'baton', 'Bâton', 'm', 'bois', 'i5 m3 e2');
  T('arme', 'sceptre', 'Sceptre', 'm', 'cont', 'i6 m3', 1);
  T('arme', 'baguette', 'Baguette', 'f', 'bois', 'i5 m3 p1');
  T('arme', 'grimoire', 'Grimoire', 'm', 'livre', 'i7 m4');
  T('arme', 'orbe', 'Orbe', 'm', 'bijou', 'i6 m2', 1);
  T('arme', 'crosse', 'Crosse', 'f', 'bois', 'i4 e3 m2');
  T('arme', 'dague', 'Dague', 'f', 'lame', 'r5 p3 f1');
  T('arme', 'rapiere', 'Rapière', 'f', 'lame', 'r5 p3 f2');
  T('arme', 'stylet', 'Stylet', 'm', 'lame', 'r4 p4');
  T('arme', 'sabre', 'Sabre', 'm', 'lame', 'r4 f3 p2');
  T('arme', 'coutelas', 'Coutelas', 'm', 'lame', 'r4 f3', 0, 2);
  T('arme', 'poignard', 'Poignard', 'm', 'lame', 'r5 p2 f1');
  T('arme', 'serpe', 'Serpe', 'f', 'lame', 'r3 f3', 0, 1);
  T('arme', 'luth', 'Luth', 'm', 'instr', 'p4 m5 i1');
  T('arme', 'lyre', 'Lyre', 'f', 'instr', 'm5 i3 p1.5');
  T('arme', 'harpe', 'Harpe', 'f', 'instr', 'm5 i3 e1');
  T('arme', 'vielle', 'Vielle', 'f', 'instr', 'm4 e2 r1');
  T('arme', 'flute', 'Flûte', 'f', 'instr', 'm4 p3 r2');
  T('arme', 'codex', 'Codex', 'm', 'livre', 'm5 i4');
  T('arme', 'cor', 'Cor', 'm', 'instr', 'm4 e3 f1.5');
  // casques
  T('casque', 'heaume', 'Heaume', 'm', 'metal', 'e4 f3 p1');
  T('casque', 'casque', 'Casque', 'm', 'metal', 'e4 p2 f2');
  T('casque', 'bassinet', 'Bassinet', 'm', 'metal', 'e4 f2 p1', 1);
  T('casque', 'armet', 'Armet', 'm', 'metal', 'e5 f2', 1);
  T('casque', 'barbute', 'Barbute', 'f', 'metal', 'e4 f3 p1');
  T('casque', 'chapel', 'Chapel', 'm', 'metal', 'e3 f2 p1', 0, 2);
  T('casque', 'cerveliere', 'Cervelière', 'f', 'metal', 'e3 r3 p1');
  T('casque', 'camail', 'Camail', 'm', 'metal', 'e5 r2');
  T('casque', 'capuche', 'Capuche', 'f', 'tissu', 'r4 p3 m2 i1');
  T('casque', 'capuchon', 'Capuchon', 'm', 'tissu', 'r3 p3 i2 m2');
  T('casque', 'chaperon', 'Chaperon', 'm', 'tissu', 'm4 i3 p1.5');
  T('casque', 'coiffe', 'Coiffe', 'f', 'tissu', 'i4 m4', 0, 2);
  T('casque', 'calotte', 'Calotte', 'f', 'tissu', 'i3 m4', 0, 1);
  T('casque', 'bandeau', 'Bandeau', 'm', 'tissu', 'r3 p3 m2', 0, 2);
  T('casque', 'masque', 'Masque', 'm', 'metal', 'p4 r4 m1');
  T('casque', 'diademe', 'Diadème', 'm', 'bijou', 'i5 m4', 2);
  T('casque', 'tiare', 'Tiare', 'f', 'bijou', 'i6 m4', 2);
  T('casque', 'couronne', 'Couronne', 'f', 'bijou', 'f2 p2 i3 r2 e3 m3', 3);
  // armures
  T('armure', 'armure', 'Armure', 'f', 'metal', 'e5 f4 r0.6');
  T('armure', 'cuirasse', 'Cuirasse', 'f', 'metal', 'e6 f3');
  T('armure', 'haubert', 'Haubert', 'm', 'metal', 'e5 f3 r1');
  T('armure', 'plastron', 'Plastron', 'm', 'metal', 'e4 f4 p1');
  T('armure', 'brigandine', 'Brigandine', 'f', 'metal', 'r3 p3 e3');
  T('armure', 'harnois', 'Harnois', 'm', 'metal', 'e6 f4', 1);
  T('armure', 'broigne', 'Broigne', 'f', 'metal', 'e4 f3', 0, 2);
  T('armure', 'cotte_mailles', 'Cotte de mailles', 'f', 'metal', 'e5 f3 r1');
  T('armure', 'tunique', 'Tunique', 'f', 'tissu', 'r3 p3 i2 m2');
  T('armure', 'robe', 'Robe', 'f', 'tissu', 'i5 m4 e1');
  T('armure', 'manteau', 'Manteau', 'm', 'tissu', 'i3 m3 r3');
  T('armure', 'pourpoint', 'Pourpoint', 'm', 'tissu', 'p3 r3 e2');
  T('armure', 'gambison', 'Gambison', 'm', 'tissu', 'e5 f2', 0, 2);
  T('armure', 'justaucorps', 'Justaucorps', 'm', 'tissu', 'r4 p3 e1');
  T('armure', 'mante', 'Mante', 'f', 'tissu', 'm4 i4 e1');
  T('armure', 'surcot', 'Surcot', 'm', 'tissu', 'e3 f2 m2 i2 r2 p2');
  // gants
  T('gants', 'gants', 'Gants', 'mp', 'tissu', 'f3 p3 r3 i1.5 e1.5 m1.5');
  T('gants', 'gantelets', 'Gantelets', 'mp', 'metal', 'f4 e3 p1');
  T('gants', 'mitaines', 'Mitaines', 'fp', 'tissu', 'r3 p3 m2', 0, 2);
  T('gants', 'moufles', 'Moufles', 'fp', 'tissu', 'e4 f2', 0, 1);
  T('gants', 'brassards', 'Brassards', 'mp', 'metal', 'p3 r3 f3');
  T('gants', 'manchettes', 'Manchettes', 'fp', 'tissu', 'i4 m4');
  T('gants', 'cestes', 'Cestes', 'mp', 'tissu', 'f5 r3 p1');
  T('gants', 'mitons', 'Mitons', 'mp', 'metal', 'e3 f4 p1');
  T('gants', 'bracelets', 'Bracelets', 'mp', 'bijou', 'i4 m4 p1.5', 1);
  // bottes
  T('bottes', 'bottes', 'Bottes', 'fp', 'chauss', 'r4 e3 f1.5 p1');
  T('bottes', 'bottines', 'Bottines', 'fp', 'chauss', 'r4 p3 e1');
  T('bottes', 'sandales', 'Sandales', 'fp', 'chauss', 'r4 i2 m2');
  T('bottes', 'souliers', 'Souliers', 'mp', 'chauss', 'i3 m3 p3 r1.5');
  T('bottes', 'jambieres', 'Jambières', 'fp', 'metal', 'e5 f3 r1');
  T('bottes', 'solerets', 'Solerets', 'mp', 'metal', 'f4 e4 r1', 1);
  T('bottes', 'greves', 'Grèves', 'fp', 'metal', 'e5 f3');
  T('bottes', 'brodequins', 'Brodequins', 'mp', 'chauss', 'r3 e4 f1');
  T('bottes', 'sabots', 'Sabots', 'mp', 'bois', 'e5 f2', 0, 1);
  T('bottes', 'chausses', 'Chausses', 'fp', 'tissu', 'r3 e3 m1', 0, 1);
  T('bottes', 'poulaines', 'Poulaines', 'fp', 'chauss', 'm3 i3 p2 r1.5');
  T('bottes', 'cuissardes', 'Cuissardes', 'fp', 'chauss', 'e4 r3 f1');
  T('bottes', 'mocassins', 'Mocassins', 'mp', 'chauss', 'r5 p2', 0, 2);
  // anneaux
  T('anneau', 'anneau', 'Anneau', 'm', 'bijou', 'f2 p2 i3 r2 e1 m3');
  T('anneau', 'bague', 'Bague', 'f', 'bijou', 'f2 p2 i3 r2 e1 m3');
  T('anneau', 'chevaliere', 'Chevalière', 'f', 'bijou', 'f4 e3 i1');
  T('anneau', 'jonc', 'Jonc', 'm', 'bijou', 'r4 p3 f2');
  T('anneau', 'sceau', 'Sceau', 'm', 'bijou', 'i5 m4 e1', 1);
  T('anneau', 'alliance', 'Alliance', 'f', 'bijou', 'e3 m3 i3');
  T('anneau', 'solitaire', 'Solitaire', 'm', 'bijou', 'i4 p3 m3', 1);
  T('anneau', 'torsade', 'Torsade', 'f', 'bijou', 'r3 f3 p3');
  T('anneau', 'annelet', 'Annelet', 'm', 'bijou', 'f2 p2 i2 r2 e2 m2', 0, 1);
  // amulettes
  T('amulette', 'amulette', 'Amulette', 'f', 'bijou', 'i4 m5 e2 f1 p1 r1');
  T('amulette', 'pendentif', 'Pendentif', 'm', 'bijou', 'm4 i3 e1.5');
  T('amulette', 'talisman', 'Talisman', 'm', 'bijou', 'i5 m4 r1');
  T('amulette', 'medaillon', 'Médaillon', 'm', 'bijou', 'm4 e3 i2');
  T('amulette', 'collier', 'Collier', 'm', 'bijou', 'e3 m3 i3 f2');
  T('amulette', 'torque', 'Torque', 'm', 'bijou', 'f3 e4 r2', 1);
  T('amulette', 'breloque', 'Breloque', 'f', 'bijou', 'r3 p3 m3', 0, 1);
  T('amulette', 'charme', 'Charme', 'm', 'bijou', 'm3 i3 r3');
  T('amulette', 'scapulaire', 'Scapulaire', 'm', 'tissu', 'e3 m3 i2', 0, 2);
  T('amulette', 'phylactere', 'Phylactère', 'm', 'bijou', 'i6 m4', 2);
  T('amulette', 'pendeloque', 'Pendeloque', 'f', 'bijou', 'p3 r3 m3');
  T('amulette', 'fetiche', 'Fétiche', 'm', 'bijou', 'f3 e3 r2', 0, 2);
  T('amulette', 'relique', 'Relique', 'f', 'bijou', 'e3 i4 m4', 2);
  var TYPE_DEFAUT = { arme: 'lame', casque: 'casque', armure: 'armure', gants: 'gants', bottes: 'bottes', anneau: 'anneau', amulette: 'amulette' };
  /* Objets communs : adjectifs d'usure et matières selon ce dont l'objet est fait. */
  var ADJ_HUMBLES = {
    lame: [A('ébréché'), A('émoussé'), A('rouillé'), A('terni'), A('entaillé'), A('tordu'), A('usé'), A('mal affûté')],
    cont: [A('cabossé'), A('rouillé'), A('terni'), A('usé'), GROSSIER, A('fêlé'), A('bosselé'), A('mal équilibré')],
    bois: [AX('nou'), A('fendu'), A('vermoulu'), A('tordu'), A('moussu'), GROSSIER, A('usé'), A('brut'), A('mal dégrossi')],
    livre: [A('écorné'), A('jauni'), A('taché'), AX('poussiér'), A('délavé'), A('moisi'), A('usé'), A('rongé'), A('froissé'), A('mal relié')],
    instr: [A('désaccordé'), A('fêlé'), AX('poussiér'), A('éraflé'), A('usé'), A('rafistolé'), A('grinçant'), A('fatigué')],
    metal: [A('cabossé'), A('rouillé'), A('terni'), A('bosselé'), A('usé'), GROSSIER, A('rafistolé'), A('fêlé'), A('mal ajusté'), A('dépareillé')],
    tissu: [A('usé'), A('rapiécé'), A('élimé'), A('râpé'), A('défraîchi'), A('troué'), A('délavé'), A('raccommodé'), AX('poussiér'), A('fripé'), A('décousu')],
    chauss: [A('usé'), A('rapiécé'), A('crotté'), AX('bou'), A('éculé'), A('troué'), AX('poussiér'), A('ressemelé'), A('défraîchi'), A('fatigué')],
    bijou: [A('terni'), A('rayé'), A('cabossé'), A('modeste'), A('simple'), A('fêlé'), A('usé'), A('tordu'), A('banal'), A('ordinaire'), INV('sans éclat')]
  };
  var MATIERES = {
    lame: ['de fer', 'de bronze', 'de fer noirci'],
    cont: ['de fer', 'de bronze', 'de fer noirci'],
    metal: ['de fer', 'de bronze', 'de fer noirci'],
    bois: ['de frêne', 'de noisetier', 'de hêtre', 'de saule', 'd\'if', 'de châtaignier'],
    livre: ['de vélin', 'de parchemin'],
    instr: ['de buis', 'd\'érable', 'de merisier', 'de poirier'],
    tissu: ['de laine', 'de lin', 'de chanvre', 'de toile', 'de feutre', 'de cuir'],
    chauss: ['de cuir', 'de feutre', 'de toile', 'de corde'],
    bijou: ['de cuivre', 'd\'étain', 'de laiton', 'd\'os', 'de corne', 'de verre', 'de bois', 'de plomb']
  };
  var HUMBLES_STAT = {
    force: ['de bûcheron', 'de forgeron', 'de débardeur', 'de carrier', 'de lutteur', 'de manœuvre', 'de bagarreur', 'de tonnelier', 'de maréchal-ferrant'],
    precision: ['de braconnier', 'de chasseur', 'de trappeur', 'de garde-chasse', 'd\'oiseleur', 'de pisteur', 'de guetteur', 'de fauconnier'],
    intelligence: ['d\'apprenti', 'de novice', 'd\'écolier', 'de clerc', 'd\'herboriste', 'de rebouteux', 'de copiste', 'd\'étudiant'],
    reflexes: ['de coursier', 'de tire-laine', 'de saltimbanque', 'de messager', 'de jongleur', 'de galopin', 'de maraudeur', 'de monte-en-l\'air'],
    endurance: ['de milicien', 'de laboureur', 'de pèlerin', 'de mineur', 'de muletier', 'de terrassier', 'de portefaix', 'de garde'],
    memoire: ['de ménestrel', 'de scribe', 'de conteur', 'de colporteur', 'de troubadour', 'de crieur', 'de bedeau', 'de trouvère']
  };
  var HUMBLES_MELEE = ['de soudard', 'de bagarreur', 'de milicien', 'de brigand', 'de garde', 'de reître', 'de fier-à-bras', 'de spadassin',
    'de coupe-jarret', 'de sergent', 'de mercenaire', 'de bûcheron', 'de forgeron'];
  var HUMBLES = ['de recrue', 'de fortune', 'd\'écuyer', 'de vagabond', 'de voyageur', 'de paysan', 'de seconde main', 'de la milice', 'du marché',
    'de brocante', 'de quatre sous', 'du grenier', 'de famille', 'd\'emprunt', 'de rechange', 'de village', 'de la caserne', 'du bourg', 'de foire',
    'de mercenaire', 'de bivouac', 'd\'aventurier', 'de débutant', 'du fossé'];

  /* Rare et au-delà : compléments liés à la caractéristique, au décor, à l'effet spécial. */
  var COMPL_STAT = {
    force: ['du taureau', 'de l\'ours', 'du colosse', 'du bélier', 'de la forge', 'du sanglier', 'de l\'ogre', 'du fendeur', 'de l\'enclume', 'du brise-roc',
      'de la poigne de fer', 'du géant', 'de l\'aurochs', 'du lion', 'du bras fort', 'du brise-échine', 'du minotaure', 'du cogneur', 'de l\'étau', 'du roc fendu'],
    precision: ['du faucon', 'du guetteur', 'de l\'aiguille', 'de l\'épervier', 'de la mire', 'du tireur', 'de l\'œil juste', 'du héron', 'du fil droit',
      'de la vigie', 'de l\'aigle', 'du trait sûr', 'de la main sûre', 'du busard', 'du coup net', 'du martin-pêcheur', 'de l\'orfèvre', 'de l\'horloger', 'du pas compté', 'de la cible'],
    intelligence: ['du sage', 'des arcanes', 'de l\'érudit', 'du hibou', 'de l\'alchimiste', 'du savoir', 'des astres', 'de l\'oracle', 'du devin',
      'de l\'énigme', 'du corbeau', 'de la chouette', 'des sortilèges', 'du mage gris', 'de l\'esprit vif', 'du clair esprit', 'du stratège', 'de l\'astronome', 'des runes', 'du philosophe'],
    reflexes: ['du vent', 'du renard', 'de l\'éclair', 'du chat', 'de l\'hirondelle', 'du lièvre', 'du vif-argent', 'de la belette', 'du funambule',
      'du furet', 'de la brise', 'du martinet', 'de la mangouste', 'du voltigeur', 'de l\'instant', 'du pied léger', 'du lézard', 'de la libellule', 'du saut de carpe', 'de la vipère'],
    endurance: ['du roc', 'du rempart', 'du vétéran', 'du chêne', 'de la montagne', 'du bastion', 'de la tortue', 'du bœuf', 'de la sentinelle',
      'du granit', 'de l\'if', 'du pilier', 'de la muraille', 'du vieux mur', 'de la souche', 'du long siège', 'de la borne', 'de l\'ancre', 'du marcheur', 'de la forteresse'],
    memoire: ['des anciens', 'du conteur', 'des échos', 'du souvenir', 'de l\'archiviste', 'des aïeux', 'du chroniqueur', 'des jours passés',
      'de la veillée', 'des mille récits', 'du scribe', 'du refrain', 'des noms perdus', 'de l\'aède', 'du passé', 'de la longue mémoire', 'de la bibliothèque', 'du vieux chant', 'des saisons', 'de l\'héritage']
  };
  var COMPL_DECOR = ['du couchant', 'de l\'aube', 'des cendres', 'du crépuscule', 'de la brume', 'du guet', 'du veilleur', 'de minuit', 'de l\'orage',
    'des marais', 'du val perdu', 'de la lande', 'des hautes tours', 'du vieux pont', 'de la croisée', 'du fleuve noir', 'des corbeaux',
    'de la pleine lune', 'du solstice', 'des sept collines', 'du pèlerin', 'de l\'exilé', 'du chevalier errant', 'de la frontière', 'du premier gel',
    'des moissons', 'du bois dormant', 'de la rosée', 'du grand chemin', 'des hautes herbes', 'du dernier feu', 'de la tour', 'du ponant', 'du levant',
    'de l\'équinoxe', 'des longues veilles', 'du serment', 'de la garde de nuit', 'de l\'étoile du berger', 'des brumes du nord', 'du gué', 'des genêts', 'de la combe', 'du moulin',
    'des trois rivières', 'du col venteux', 'de la haute garde', 'du matin gris', 'des feux de veille', 'de la Saint-Jean', 'du lac noir', 'des landes grises',
    'de la marche', 'du puits aux fées'];
  var COMPL_EFFET = {
    vol_vie: ['de la sangsue', 'de la soif', 'du vampire', 'de la morsure', 'de la goule', 'de la lamproie', 'de l\'assoiffé', 'de la chauve-souris', 'du sang versé'],
    epines: ['des ronces', 'du hérisson', 'de l\'églantier', 'du roncier', 'des orties', 'du porc-épic', 'de l\'aubépine', 'du chardon', 'des épines'],
    mana_plus: ['de la source', 'du puits', 'de la fontaine', 'de la marée', 'de la nappe profonde', 'du lac', 'de l\'onde', 'de la citerne', 'du flot'],
    regen_pv: ['du printemps', 'de la sève', 'du lierre', 'du renouveau', 'de la salamandre', 'du bourgeon', 'de la mousse', 'du saule', 'de la repousse'],
    critique_plus: ['du lynx', 'de l\'œil vif', 'du coup juste', 'de la faille', 'du point faible', 'du scorpion', 'de la guêpe', 'du frelon', 'de l\'estocade'],
    esquive_plus: ['de l\'ombre', 'du feu follet', 'de l\'anguille', 'du mirage', 'de la fumée', 'du reflet', 'du spectre', 'de la feinte', 'du papillon'],
    hate: ['de la bourrasque', 'du colibri', 'de la rafale', 'du torrent', 'de la hâte', 'du galop', 'de la tempête', 'du tourbillon', 'de la cavalcade'],
    premiere_gratuite: ['du prélude', 'de l\'élan', 'du premier vers', 'de l\'étincelle', 'de l\'aubade', 'du don', 'de la première note', 'du premier souffle'],
    degats_marque: ['du traqueur', 'de la meute', 'du limier', 'de la curée', 'de la proie', 'du pisteur', 'de la traque', 'du chasseur de primes'],
    degats_gele: ['du givre', 'de l\'hiver', 'du blizzard', 'de la banquise', 'du grand froid', 'de la congère', 'des neiges', 'du verglas', 'de l\'hiver sans fin'],
    degats_brise: ['du fracas', 'du briseur', 'de la brèche', 'du casse-garde', 'de la fêlure', 'du marteleur', 'de l\'éboulis', 'de la ruine', 'du démolisseur'],
    degats_enflamme: ['des braises', 'du brasier', 'de la fournaise', 'du tison', 'de l\'incendie', 'des flammes', 'du feu grégeois', 'du bûcher', 'de la cendre chaude'],
    second_souffle: ['du phénix', 'du revenant', 'du second souffle', 'du sursaut', 'de la dernière chance', 'du survivant', 'de l\'acharné', 'du retour'],
    ouverture: ['de l\'embuscade', 'du premier sang', 'du guet-apens', 'de la foudre', 'de l\'assaut', 'du premier coup', 'de la charge', 'du coup de tonnerre'],
    recharge_moins: ['du sablier', 'de la clepsydre', 'de la célérité', 'du temps volé', 'de l\'heure pressée', 'du carillon', 'du temps court'],
    bouclier_initial: ['du rempart', 'du bastion', 'de la tortue', 'du pavois', 'de l\'égide', 'de la herse', 'du donjon', 'de la palissade', 'de la carapace']
  };
  var FIGURES = ['du dernier roi', 'de la reine sans nom', 'du roi foudroyé', 'du dragon endormi', 'des rois oubliés', 'du premier forgeron',
    'de la dame des brumes', 'du serment brisé', 'de l\'empereur muet', 'des sept veilleurs', 'du géant de pierre', 'de la sorcière blanche',
    'du chevalier sans visage', 'du soleil noir', 'de la dernière aube', 'du trône vide', 'du vieux monde', 'des temps premiers', 'du jugement',
    'de la tour sans cime', 'du centième étage', 'du gardien de la tour', 'de l\'archimage', 'du champion des arènes', 'des héros tombés',
    'de la garde d\'honneur', 'du roi sous la colline', 'de l\'aube des âges', 'du dernier rempart', 'de la longue nuit', 'du grand veneur',
    'des neuf serments', 'de la couronne perdue', 'du loup blanc', 'du cerf d\'argent', 'de la reine des cendres'];
  var MYTHES = ['d\'Ysolde la Juste', 'de Galdric le Borgne', 'du roi Aldémar', 'de dame Hermance', 'de Tancrède l\'Ancien', 'd\'Othon le Sourd',
    'de Brunissende', 'de la reine Mélisende', 'd\'Aymeric le Preux', 'de Sigebert', 'd\'Azalaïs', 'du vieux Gontran', 'de frère Anselme',
    'd\'Isaure aux mains d\'or', 'de Bérenger le Grand', 'de Mahaut la Rouge', 'du premier matin', 'de la fin des temps', 'de l\'aube du monde',
    'du dernier soleil', 'des étoiles mortes', 'de l\'éternité', 'du ciel fendu', 'de la nuit première', 'des mille victoires', 'du sommet de la tour',
    'du maître de la tour', 'des dieux endormis', 'du premier serment', 'de l\'âge d\'or', 'de Guilhem le Hardi', 'd\'Odile la Sage', 'de Lothaire',
    'd\'Ermengarde', 'de Foulques le Noir', 'de Rixende', 'd\'Enguerrand le Téméraire', 'de sœur Aldegonde', 'du chevalier Hugon', 'de la première étoile',
    'du monde naissant', 'des cieux brisés', 'de la flamme première', 'du temps arrêté', 'de la tour achevée', 'du cent unième étage', 'de l\'aube sans fin'];
  var ADJ_NOBLES = [
    null, null,
    [A('runique'), A('enchanté'), A('ensorcelé'), A('béni'), A('ouvragé'), A('antique'), A('oublié'), A('hanté'), A('fidèle'), A('étrange'),
      AX('préci'), A('vénérable'), A('secret', 'secrète', 'secrets', 'secrètes'), A('consacré'), A('éprouvé'), A('insolite')],
    [AL('ancestr'), AL('roy'), A('sacré'), AX('glori'), A('flamboyant'), A('étincelant'), A('redoutable'), AL('impéri'), A('héroïque'), A('souverain'),
      AL('magistr'), A('vénéré'), A('sans pareil', 'sans pareille', 'sans pareils', 'sans pareilles'), AX('fabul'), A('illustre'), AX('prodigi'),
      A('resplendissant')],
    [AE('étern'), A('céleste'), AE('immort'), AL('primordi'), A('divin'), A('suprême'), AE('origin'), AL('astr'), A('immaculé'), A('ultime'),
      A('sublime'), A('inaltérable'), A('séculaire'), AL('sidér'), AX('radi'), INV('sans âge')]
  ];
  /* Chance d'adjectif quand le complément est propre à la qualité ; il est imposé quand le complément vient d'une réserve plus modeste. */
  var CHANCE_ADJ = [0, 0, 0.35, 0.42, 0.45];
  /* Couples adjectif / complément qui se répètent ou se contredisent (« ancestral des anciens », « royal du roi », « originel de la fin des temps »). */
  var HEURTS = [
    [/^(ancestr|antique|vénérable|séculaire|sans âge)/, /ancien|aïeux|vieux|vieil|passé|âge|temps/i],
    [/^(roya|impéri|souverain)/, /\b(roi|rois|reine|empereur|couronne|trône)\b/i],
    [/^(origin|primordi)/, /fin des temps|dernier|dernière|premier|première|naissant/i],
    [/^(étern|immort|sans âge|séculaire)/, /éternité|sans fin|mort|temps/i],
    [/^(céleste|astra|sidér|radi)/, /étoile|soleil|cieux|ciel|astres|lune/i]
  ];
  function heurt(adj, compl) { return HEURTS.some(function (h) { return h[0].test(adj) && h[1].test(compl); }); }

  function racines(texte) {
    return texte.toLowerCase().split(/[^a-zàâäçéèêëîïôöùûüœ]+/).filter(function (m) { return m.length >= 3; })
      .map(function (m) { return m.length >= 5 ? m.slice(0, 5) : m; });
  }
  /** Vrai si deux morceaux du nom reprennent le même mot (« Chevalière du chevalier errant », « Marteau du marteleur »). */
  function redite(a, b) {
    var ra = racines(a), rb = racines(b);
    for (var i = 0; i < ra.length; i++) if (rb.indexOf(ra[i]) >= 0) return true;
    return false;
  }
  function tirerSans(rnd, tab, autre) {
    var c = tirer(rnd, tab);
    for (var i = 0; i < 4 && redite(autre, c); i++) c = tirer(rnd, tab);
    return c;
  }
  function nommer(rnd, def, qualite, stats, effets) {
    var mot = def.nom, g = GENRES[def.genre], cat = def.cat, slot = def.slot;
    var adj = '', compl = '', x = rnd(), impose = false, propre = null, i, a;
    if (qualite === 0) {
      var metiers = slot === 'arme' && stats[0] === 'force' && (cat === 'lame' || cat === 'cont') ? HUMBLES_MELEE : HUMBLES_STAT[stats[0]];
      if (x < 0.30) adj = tirer(rnd, ADJ_HUMBLES[cat])[g];
      else if (x < 0.52) compl = tirerSans(rnd, metiers, mot);
      else if (x < 0.70) compl = tirerSans(rnd, HUMBLES, mot);
      else if (x < 0.82) compl = tirerSans(rnd, MATIERES[cat], mot);
      else { adj = tirer(rnd, ADJ_HUMBLES[cat])[g]; compl = tirerSans(rnd, rnd() < 0.5 ? metiers : HUMBLES, mot); }
      return mot + (adj ? ' ' + adj : '') + (compl ? ' ' + compl : '');
    }
    if (qualite === 1) {
      compl = tirerSans(rnd, x < 0.35 ? COMPL_STAT[stats[0]] : x < 0.55 ? COMPL_STAT[stats[1] || stats[0]] : COMPL_DECOR, mot);
      return mot + ' ' + compl;
    }
    if (qualite === 2) {
      propre = COMPL_EFFET[effets[0].id]; impose = x >= 0.5;
      compl = tirerSans(rnd, x < 0.5 ? propre : x < 0.72 ? COMPL_STAT[stats[0]] : COMPL_DECOR, mot);
    } else if (qualite === 3) {
      propre = FIGURES; impose = x >= 0.87;
      compl = tirerSans(rnd, x < 0.45 ? COMPL_EFFET[effets[0].id] : x < 0.87 ? FIGURES : COMPL_STAT[stats[0]], mot);
    } else {
      propre = MYTHES; impose = x < 0.48;
      compl = tirerSans(rnd, x < 0.36 ? COMPL_EFFET[effets[0].id] : x < 0.48 ? COMPL_EFFET[effets[1].id] : MYTHES, mot);
    }
    if (impose || rnd() < CHANCE_ADJ[qualite]) {
      for (i = 0; i < 8 && !adj; i++) {
        a = tirer(rnd, ADJ_NOBLES[qualite])[g];
        if (!redite(a, compl) && !redite(a, mot) && !heurt(a, compl) && (mot + a + compl).length <= (impose ? 38 : 33)) adj = a;
      }
      if (impose && !adj) compl = tirerSans(rnd, propre, mot);   // pas d'adjectif possible : complément propre à la qualité
    }
    return mot + (adj ? ' ' + adj : '') + ' ' + compl;
  }


  // ---------- génération
  function tirerStats(rnd, aff, nb) {
    var poids = aff.slice(), choisies = [], i;
    for (i = 0; i < nb; i++) {
      var k = tirerPoids(rnd, poids);
      choisies.push(STATS[k]); poids[k] = 0;
      if (i === 0) SYNERGIE[STATS[k]].forEach(function (s) { poids[STATS.indexOf(s)] *= 2; });
    }
    return choisies;
  }
  /** Prix théorique : base du niveau × qualité × emplacement × facteur de tirage (0,5 à 1,7 ; 1 pour un tirage moyen, convexe en haut). */
  function facteurTirage(t) {
    t = Math.min(1, Math.max(0, t / 100));
    return 0.5 + t + 2 * Math.pow(Math.max(0, t - 0.7), 2);
  }
  function prixTheorique(o) {
    return joli(baseNiv(o.niv) * MULT_PRIX[borneEntier(o.qualite, 0, 4, 0)] * (PRIX_SLOT[o.slot] || 1) * facteurTirage(o.tirage == null ? 50 : o.tirage));
  }
  /** generer({ niv, rang, qualite, slot, type, graine }) -> objet. Tout est facultatif ; même graine, même objet.
     Avec `niv`, le rang s'en déduit (et `rang`, s'il est donné en plus, le plafonne : le niveau fixe la puissance, `rang` seul fixe le rang exigé) ;
     sans `niv`, `rang` donne le rang et un niveau est tiré dans sa fourchette. */
  function generer(o) {
    o = o || {};
    var g = graineDe(o.graine), rnd = U.rng(U.hash('objet|' + g));
    var qTiree = tirerPoids(rnd, QUALITE_LIBRE), sTire = SLOTS[Math.floor(rnd() * SLOTS.length)], nTire = rnd();
    var qualite = o.qualite == null ? qTiree : borneEntier(o.qualite, 0, 4, qTiree);
    var slot = SLOTS.indexOf(o.slot) >= 0 ? o.slot : sTire, niv, rang;
    if (o.niv != null && isFinite(Number(o.niv))) {
      niv = Math.max(1, Math.floor(Number(o.niv))); rang = rangDeNiv(niv);
      if (o.rang != null && isFinite(Number(o.rang))) rang = Math.min(rang, borneEntier(o.rang, 0, 8, rang));   // rang exigé plafonné (butin de la tour : le rang exigé de l'étage)
    }
    else { rang = borneEntier(o.rang, 0, 8, 0); niv = rang * 10 + 1 + Math.floor(nTire * 10); }
    var permis = TYPES_PAR_SLOT[slot].filter(function (d) { return qualite >= d.qmin && qualite <= d.qmax; });
    var dTire = tirer(rnd, permis), def = o.type && TYPES[o.type] && TYPES[o.type].slot === slot ? TYPES[o.type] : dTire;
    var budget = PART[qualite] * totalRef(niv) / 7 * POIDS_SLOT[slot], nb = NB_BONUS[qualite], x = rnd();
    if (x < NB_MOINS[qualite] && nb > 1) nb--;
    else if (x > 1 - NB_PLUS[qualite] && nb < NB_MAX && budget >= 1.5 * (nb + 1)) nb++;
    var stats = tirerStats(rnd, def.aff, nb), w = largeur(qualite, niv), parts = PARTS[nb], i;
    var tires = stats.map(function (s, k) {
      var base = parts[k] * budget, pl = plageBonus(base, w);
      return { s: s, v: tirerBonus(rnd, base, pl), pl: pl };
    }).sort(function (a, b) { return b.v - a.v; });
    var bonus = {}, plage = {}, effets = [];
    tires.forEach(function (t) { bonus[t.s] = t.v; plage[t.s] = [t.pl[0], t.pl[1]]; });
    stats = tires.map(function (t) { return t.s; });
    if (qualite >= 3) effets.push(tirerEffet(rnd, MAJEURS[slot], qualite, niv));
    if (qualite === 2 || qualite === 4) effets.push(tirerEffet(rnd, MINEURS[slot], qualite, niv));
    var requis = tirerRequis(rnd, qualite, niv, stats, def.aff);
    var obj = {
      id: 'o_' + U.hash('id|' + g + '|' + niv + '|' + qualite + '|' + slot).toString(36),
      nom: nommer(rnd, def, qualite, stats, effets),
      type: def.type, slot: slot, qualite: qualite, rang: rang, niv: niv, forge: 0,
      bonus: bonus, plage: plage, effets: effets, requis: requis, tirage: 50, prix: 0
    };
    obj.tirage = indice(obj);
    obj.prix = prixTheorique(obj);
    return obj;
  }

  // ---------- anciens objets : complétés à la volée, sans toucher à leurs bonus
  function deviner(o) {
    var liste = TYPES_PAR_SLOT[o.slot], nom = String(o.nom || '').toLowerCase(), meilleur = null;
    if (!liste) return null;
    liste.forEach(function (d) {
      var n = d.nom.toLowerCase();
      if ((nom === n || nom.indexOf(n + ' ') === 0) && (!meilleur || n.length > meilleur.nom.length)) meilleur = d;
    });
    return (meilleur || TYPES[TYPE_DEFAUT[o.slot]]).type;
  }
  /** Complète un objet d'un ancien format (sans type, niv de niveau d'objet, prérequis ni fourchettes) ; idempotent, ne change ni les bonus ni les effets.
     Dans l'ancien format, `niv` était le niveau de forge : il passe dans `forge`. */
  function completer(o) {
    if (!o || typeof o !== 'object' || !TYPES_PAR_SLOT[o.slot]) return o;
    if (!o.type || !TYPES[o.type]) {
      o.forge = borneEntier(o.niv, 0, NIV_MAX, 0); o.niv = null;
      o.type = deviner(o);
    }
    o.forge = borneEntier(o.forge, 0, NIV_MAX, 0);
    o.qualite = borneEntier(o.qualite, 0, 4, 0);
    if (!(Number(o.niv) >= 1)) {
      o.rang = borneEntier(o.rang, 0, 8, 0); o.niv = o.rang * 10 + 5;
    } else o.niv = Math.floor(Number(o.niv));
    o.rang = o.rang == null ? rangDeNiv(o.niv) : borneEntier(o.rang, 0, 8, rangDeNiv(o.niv));
    if (!o.bonus) o.bonus = {};
    if (!o.effets) o.effets = [];
    if (!o.requis || typeof o.requis !== 'object') o.requis = {};
    if (!o.plage || typeof o.plage !== 'object') {
      // fourchette de référence : celle qu'aurait un objet neuf de même niveau, qualité et emplacement ; la valeur reste telle quelle
      var cles = Object.keys(o.bonus).sort(function (a, b) { return o.bonus[b] - o.bonus[a]; }), nb = Math.min(NB_MAX, Math.max(1, cles.length));
      var budget = PART[o.qualite] * totalRef(o.niv) / 7 * (POIDS_SLOT[o.slot] || 1), w = largeur(o.qualite, o.niv);
      o.plage = {};
      cles.forEach(function (k, i) { var pl = plageBonus((PARTS[nb][i] || 0.15) * budget, w); o.plage[k] = [Math.min(pl[0], o.bonus[k]), Math.max(pl[1], o.bonus[k])]; });   // la valeur reste dans sa fourchette
    }
    o.effets.forEach(function (e) {
      if (e && e.min == null && EFFETS[e.id]) { var pl = plageEffet(e.id, o.qualite, o.niv); e.min = Math.min(pl[0], e.val); e.max = Math.max(pl[1], e.val); }
    });
    if (typeof o.tirage !== 'number') o.tirage = indice(o);
    return o;
  }
  function niveauForge(o) { return o && o.type ? borneEntier(o.forge, 0, NIV_MAX, 0) : borneEntier(o && o.niv, 0, NIV_MAX, 0); }

  // ---------- prérequis
  function nomRang(r) { return (AG.RANGS && AG.RANGS[r]) || ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'][r]; }
  /** texteRequis(stat, requis, actuel) -> « Requiert Force 85, tu as 62 » (sans `actuel` : « Requiert Force 85 ») ; stat 'rang' : « Rang B requis ». */
  function texteRequis(stat, requis, actuel) {
    if (stat === 'rang') return 'Rang ' + nomRang(requis) + ' requis';
    return 'Requiert ' + (NOMS_STAT[stat] || stat) + ' ' + U.fmt(requis) + (actuel == null ? '' : ', tu as ' + U.fmt(actuel));
  }
  /** peutPorter(objet, perso) -> { ok, manque: [ { stat, requis, actuel } ] }. Caractéristiques de base du personnage (sans équipement) et rang ;
     le manque de rang est signalé par stat 'rang'. */
  function peutPorter(objet, perso) {
    var manque = [], req = (objet && objet.requis) || {}, st = (perso && perso.stats) || {};
    if (objet && perso && objet.rang > perso.rang) manque.push({ stat: 'rang', requis: objet.rang, actuel: perso.rang });
    STATS.forEach(function (s) {
      if (req[s] > 0 && !((Number(st[s]) || 0) >= req[s])) manque.push({ stat: s, requis: req[s], actuel: Number(st[s]) || 0 });
    });
    return { ok: manque.length === 0, manque: manque };
  }
  // ---------- bonus effectifs, cumul, textes
  function totalForge(somme, niv) { return Math.max(somme + niv * FORGE_MIN, Math.round(somme * (1 + FORGE_PART * niv))); }
  /** Bonus effectifs, forge comprise. Les points de forge vont, un par un, à la caractéristique la plus en retard sur sa part. */
  function bonusEff(objet) {
    var base = (objet && objet.bonus) || {}, cles = Object.keys(base), niv = niveauForge(objet), res = {}, somme = 0;
    cles.forEach(function (k) { res[k] = base[k]; somme += base[k]; });
    if (!niv || !(somme > 0)) return res;
    var acquis = somme;
    for (var n = 1; n <= niv; n++) {
      var cible = totalForge(somme, n);
      while (acquis < cible) {
        var mieux = cles[0], retard = -Infinity;
        for (var i = 0; i < cles.length; i++) {
          var r = base[cles[i]] / somme * cible - res[cles[i]];
          if (r > retard + 1e-9) { retard = r; mieux = cles[i]; }
        }
        res[mieux]++; acquis++;
      }
    }
    return res;
  }
  /** cumul(liste) -> { bonus: { les six caractéristiques }, effets: [ { id, val } ] } ; effets de même id additionnés. */
  function cumul(liste) {
    var bonus = {}, sommes = {}, effets = [];
    STATS.forEach(function (s) { bonus[s] = 0; });
    if (liste && !Array.isArray(liste)) liste = Object.keys(liste).map(function (k) { return liste[k]; });
    (liste || []).forEach(function (o) {
      if (!o) return;
      var b = bonusEff(o);
      for (var k in b) bonus[k] = (bonus[k] || 0) + b[k];
      (o.effets || []).forEach(function (e) { if (e && e.id) sommes[e.id] = (sommes[e.id] || 0) + (Number(e.val) || 0); });
    });
    ORDRE_EFFETS.concat(Object.keys(sommes).filter(function (id) { return !EFFETS[id]; })).forEach(function (id) {
      if (sommes[id] != null) effets.push({ id: id, val: net(sommes[id]) });
    });
    return { bonus: bonus, effets: effets };
  }
  function pct(v) {
    var n = Math.round(v * 1000) / 10;
    return (n % 1 === 0 ? String(n) : U.dec(n, 1)) + ' %';
  }
  /** texteEffet({ id, val }) -> phrase avec les chiffres (« Vol de vie : 5 % des dégâts rendus en vie »). */
  function texteEffet(e) {
    var d = e && EFFETS[e.id], v = e ? Number(e.val) || 0 : 0, t;
    if (!d) return e && e.id ? String(e.id) + ' : ' + v : '';
    switch (e.id) {
      case 'vol_vie': t = pct(v) + ' des dégâts rendus en vie'; break;
      case 'epines': t = pct(v) + ' des dégâts reçus renvoyés à l\'adversaire'; break;
      case 'mana_plus': t = '+' + U.fmt(v) + ' de mana maximum'; break;
      case 'regen_pv': t = '+' + (v % 1 === 0 ? U.fmt(v) : U.dec(v, 1)) + (v < 2 ? ' point de vie par seconde' : ' points de vie par seconde'); break;
      case 'critique_plus': t = '+' + pct(v) + ' de chances de critique'; break;
      case 'esquive_plus': t = '+' + pct(v) + ' de chances d\'esquiver'; break;
      case 'hate': t = '+' + pct(v) + ' de vitesse d\'attaque'; break;
      case 'premiere_gratuite': t = 'la première compétence du combat ne coûte pas de mana'; break;
      case 'degats_marque': t = '+' + pct(v) + ' de dégâts contre une cible marquée'; break;
      case 'degats_gele': t = '+' + pct(v) + ' de dégâts contre une cible gelée'; break;
      case 'degats_brise': t = '+' + pct(v) + ' de dégâts contre une cible brisée'; break;
      case 'degats_enflamme': t = '+' + pct(v) + ' de dégâts contre une cible enflammée'; break;
      case 'second_souffle': t = 'une fois par combat, sous 30 % de vie, rend ' + pct(v) + ' de la vie maximale'; break;
      case 'ouverture': t = 'la première attaque inflige ' + (Math.round(v * 10) % 10 === 0 ? String(Math.round(v)) : U.dec(v, 1)) + ' fois ses dégâts'; break;
      case 'recharge_moins': t = 'temps de recharge réduits de ' + pct(v); break;
      default: t = 'commence le combat avec un bouclier de ' + pct(v) + ' de la vie maximale';   // bouclier_initial
    }
    return d.nom + ' : ' + t;
  }
  function nombreTexte(id, v) {
    if (id === 'mana_plus' || id === 'regen_pv') return v % 1 === 0 ? U.fmt(v) : U.dec(v, 1);
    if (id === 'ouverture') return Math.round(v * 10) % 10 === 0 ? String(Math.round(v)) : U.dec(v, 1);
    var n = Math.round(v * 1000) / 10;
    return n % 1 === 0 ? String(n) : U.dec(n, 1);
  }
  /** Fourchette d'un effet en texte (« 4 à 6 % », « 18 à 26 », « 2 à 2,5 »), ou '' s'il n'y a pas de tirage. */
  function plageEffetTexte(e) {
    if (!e || e.min == null || !(e.max > e.min)) return '';
    var pc = !(e.id === 'mana_plus' || e.id === 'regen_pv' || e.id === 'ouverture');
    return nombreTexte(e.id, e.min) + ' à ' + nombreTexte(e.id, e.max) + (pc ? ' %' : '');
  }
  function listeRequis(objet) {
    var req = (objet && objet.requis) || {};
    return STATS.filter(function (s) { return req[s] > 0; }).map(function (s) { return { stat: s, nom: NOMS_STAT[s], requis: req[s] }; });
  }
  /** lignes(objet, opts) -> ['+14 Force (11 à 17)', '+6 Endurance (4 à 8)', 'Vol de vie : 5 % des dégâts rendus en vie', 'Requiert Force 85, Endurance 60', 'Tirage 87 %'].
     Les bonus d'abord (du plus fort au plus faible), puis les effets. opts.court : sans fourchettes, sans prérequis ni tirage (ancien format). */
  function lignes(objet, opts) {
    completer(objet);
    var court = !!(opts && opts.court), b = bonusEff(objet), pl = (objet && objet.plage) || {}, forge = niveauForge(objet);
    var l = Object.keys(b).sort(function (x, y) { return b[y] - b[x]; }).map(function (k) {
      var t = '+' + U.fmt(b[k]) + ' ' + (NOMS_STAT[k] || k);
      if (!court && pl[k]) t += ' (' + (pl[k][0] === pl[k][1] ? U.fmt(pl[k][0]) : pl[k][0] + ' à ' + pl[k][1]) + (forge ? ', forgé' : '') + ')';
      return t;
    });
    ((objet && objet.effets) || []).forEach(function (e) { l.push(texteEffet(e)); });
    if (!court && objet) {
      var rq = listeRequis(objet);
      if (rq.length) l.push('Requiert ' + rq.map(function (r) { return r.nom + ' ' + U.fmt(r.requis); }).join(', '));
      l.push('Tirage ' + (objet.tirage == null ? 50 : objet.tirage) + ' %');
    }
    return l;
  }
  /** detail(objet) -> structure prête à afficher : type, niveau, forge, tirage, bonus [{ stat, nom, val, base, min, max }], effets [{ id, nom, type, val, min, max, plage, texte }], requis [{ stat, nom, requis }]. */
  function detail(objet) {
    completer(objet);
    var b = bonusEff(objet), pl = objet.plage || {}, def = TYPES[objet.type];
    return {
      type: objet.type, nomType: def ? def.nom : '', niv: objet.niv, rang: objet.rang, forge: niveauForge(objet), tirage: objet.tirage,
      bonus: Object.keys(b).sort(function (x, y) { return b[y] - b[x]; }).map(function (k) {
        return { stat: k, nom: NOMS_STAT[k] || k, val: b[k], base: objet.bonus[k], min: pl[k] ? pl[k][0] : null, max: pl[k] ? pl[k][1] : null };
      }),
      effets: (objet.effets || []).map(function (e) {
        var d = EFFETS[e.id] || {};
        return { id: e.id, nom: d.nom || e.id, type: d.type, val: e.val, min: e.min, max: e.max, plage: plageEffetTexte(e), texte: texteEffet(e) };
      }),
      requis: listeRequis(objet)
    };
  }

  // ---------- prix et forge
  function baseDe(objet) { return baseNiv(objet && objet.niv >= 1 ? objet.niv : (borneEntier(objet && objet.rang, 0, 8, 0) * 10 + 5)); }
  function prixAchat(objet) {
    var p = Number(objet && objet.prix);
    if (p > 0) return p;
    completer(objet);
    return prixTheorique(objet);
  }
  function coutNiveau(objet, n) {
    return joli(FORGE_COUT[n] * (FORGE_PRIX * prixAchat(objet) + FORGE_FIXE + FORGE_RANG * baseDe(objet)));
  }
  /** Unité de fragment : fixe, 6 or de valeur de revente (la même à tous les niveaux). */
  function uniteFragment() { return FRAG_U; }
  /** Fragments obtenus en démantelant l'objet (au moins 1) : sa valeur de revente rapportée à l'unité, donc proportionnelle à son niveau et à sa qualité. */
  function fragmentsDe(objet) {
    completer(objet);
    return Math.max(1, Math.round(FRAG_PART_VENTE * prixVente(objet) / FRAG_U));
  }
  /** Fragments du prochain niveau de forge, ou null au niveau maximum. */
  function fragmentsForge(objet) {
    completer(objet);
    var forge = niveauForge(objet);
    return objet && forge < NIV_MAX ? Math.max(1, Math.round(FORGE_FRAG * FORGE_COUT[forge] * prixAchat(objet) / FRAG_U)) : null;
  }
  function depenseForge(objet) {
    var forge = niveauForge(objet), tot = 0;
    for (var n = 0; n < forge; n++) tot += coutNiveau(objet, n);
    return tot;
  }
  /** Coût du prochain niveau de forge, ou null au niveau maximum. */
  function coutForge(objet) {
    completer(objet);
    var forge = niveauForge(objet);
    return objet && forge < NIV_MAX ? coutNiveau(objet, forge) : null;
  }
  /** Forge d'un niveau (modifie et renvoie l'objet) ; sans effet au niveau maximum. Le niveau de forge est `forge` (0 à NIV_MAX) ; `niv` est le niveau d'objet. */
  function forger(objet) {
    completer(objet);
    var forge = niveauForge(objet);
    objet.forge = forge < NIV_MAX ? forge + 1 : NIV_MAX;
    return objet;
  }
  /** Prix de la prochaine relance du tirage de l'objet (30 % du prix théorique, +50 % à chaque relance déjà faite), ou null sans objet. */
  function coutRelance(objet) {
    if (!objet || typeof objet !== 'object') return null;
    completer(objet);
    return joli(RELANCE_PART * prixTheorique(objet) * (1 + RELANCE_PLUS * (objet.relances | 0)));
  }
  /** Relance du tirage : de nouvelles valeurs sont tirées dans les mêmes fourchettes (bonus et effets) ; l'objet garde les meilleures des deux versions (indice de tirage).
     Modifie l'objet. -> { ameliore, avant, apres, relances } (avant et apres : indices de tirage de 0 à 100). Reproductible : même objet, même nombre de relances, même résultat. */
  function relancer(objet) {
    completer(objet);
    var n = objet.relances | 0, rnd = U.rng(U.hash('relance|' + objet.id + '|' + n)), avant = objet.tirage, nb = {}, ne;
    Object.keys(objet.bonus).forEach(function (k) {
      var pl = objet.plage[k];
      if (!pl) { nb[k] = objet.bonus[k]; return; }
      nb[k] = tirerBonus(rnd, (pl[0] + pl[1]) / 2, [pl[0], pl[1], Math.max(0.01, (pl[1] - pl[0]) / 2)]);
    });
    ne = objet.effets.map(function (e) {
      var d = EFFETS[e.id], v = e.val;
      if (d && e.max > e.min) { v = e.min + (e.max - e.min) * rnd(); if (d.arr) v = Math.round(v / d.arr) * d.arr; v = net(Math.min(e.max, Math.max(e.min, v))); } else rnd();
      return { id: e.id, val: v, min: e.min, max: e.max };
    });
    var essai = { bonus: nb, plage: objet.plage, effets: ne }, apres = indice(essai), ameliore = apres > avant;
    if (ameliore) {
      objet.bonus = nb; objet.effets = ne; objet.tirage = apres; objet.prix = prixTheorique(objet);
    } else apres = avant;
    objet.relances = n + 1;
    return { ameliore: ameliore, avant: avant, apres: apres, relances: n + 1 };
  }
  /** Prix de revente : 30 % du prix d'achat (qui tient compte du niveau, de la qualité et du tirage), plus 15 % de l'or dépensé à la forge. */
  function prixVente(objet) {
    completer(objet);
    return Math.max(1, Math.round(PART_VENTE * prixAchat(objet) + PART_VENTE_FORGE * depenseForge(objet)));
  }
  /** Valeur estimée en or sur le marché (pour les enchères) : prix théorique du niveau, de la qualité, de l'emplacement et du tirage
     (indépendant du prix affiché en boutique), plus 60 % de l'or dépensé à la forge. */
  function valeur(objet) {
    if (!objet) return 0;
    completer(objet);
    return joli(prixTheorique(objet) + 0.6 * depenseForge(objet));
  }

  // ---------- butin de la tour
  /* Poids des cinq qualités selon le rang de l'étage. Hors boss, le mythique reste infime ; un boss donne Rare au moins,
     et le mythique n'y devient une vraie possibilité qu'à partir du rang S. */
  function poidsButin(r, boss) {
    if (boss) return [0, 75 - 4.9 * r, 22.9 + 1.9 * r, 2 + 2.25 * r, r >= 4 ? r - 2 : 0.1];
    return [74 - 3.25 * r, 23 + 1.6 * r, 2.7 + 1.22 * r, 0.28 + 0.365 * r, 0.02 + 0.035 * r];
  }
  function chanceButin(etage, boss) { return boss ? 1 : Math.min(0.55, 0.4 + 0.0015 * etage); }
  /** butin({ etage, boss, rang, graine }) -> objet | null. Le niveau de l'objet est l'étage (borné au rang). Facultatifs : chance, qualiteMin, qualiteMax (réglages d'AG.tour.etage). */
  function butin(o) {
    o = o || {};
    var aEtage = isFinite(Number(o.etage)) && o.etage != null, etage = aEtage ? Math.max(1, Math.floor(Number(o.etage))) : 1, boss = !!o.boss;
    var rEtage = aEtage ? rangEtage(etage) : borneEntier(o.rang, 0, 8, 0);
    var rang = Math.min(rEtage, borneEntier(o.rang, 0, 8, rEtage));   // jamais au-dessus du rang requis de l'étage
    var g = graineDe(o.graine), rnd = U.rng(U.hash('butin|' + g + '|' + etage + '|' + (boss ? 1 : 0)));
    var chance = typeof o.chance === 'number' && !boss ? o.chance : chanceButin(etage, boss);
    if (rnd() >= chance) return null;
    var poids = poidsButin(rEtage, boss), qMin = borneEntier(o.qualiteMin, 0, 4, 0), qMax = borneEntier(o.qualiteMax, 0, 4, 4), reste = 0, q;
    if (boss && qMin < 1) qMin = 1;
    if (qMax < qMin) qMax = qMin;
    for (q = 0; q < 5; q++) { if (q < qMin || q > qMax) poids[q] = 0; reste += poids[q]; }
    if (!(reste > 0)) poids[qMin] = 1;
    var arg = { rang: rang, qualite: tirerPoids(rnd, poids), graine: U.hash('lot|' + g + '|' + etage) };
    if (aEtage) arg.niv = etage;   // le niveau de l'objet est l'étage où il tombe ; son rang exigé est celui de l'étage (jamais plus), voir generer
    if (o.adapte) {   // butin adapté au joueur : emplacement faible et type de sa classe, sans rien changer à la qualité ni au niveau (la surprise reste dans le tirage)
      var a = o.adapte, rb = U.rng(U.hash('adapte|' + g + '|' + etage)), vSlot = a.slots && a.slots.length === SLOTS.length && rb() < BIAIS_SLOT, vType = a.stats && a.stats.length && rb() < BIAIS_TYPE, slot = null;
      if (vSlot) {
        slot = SLOTS[tirerPoids(rb, a.slots)]; arg.qualite = Math.max(arg.qualite, tirerPoids(rb, poids));   // emplacement visé : deux tirages de qualité, on garde le meilleur
        var qp = a.qualites && a.qualites[SLOTS.indexOf(slot)];   // une fois sur deux, l'objet vaut au moins l'objet porté (borné par le rang de l'étage)
        if (qp != null && rb() < QUALITE_PORTEE) arg.qualite = Math.max(arg.qualite, Math.min(qp, 1 + Math.floor(rEtage / 2)));
      }
      if (vType) {
        if (!slot) slot = SLOTS[Math.floor(rb() * SLOTS.length)];
        var permis = TYPES_PAR_SLOT[slot].filter(function (d) { return arg.qualite >= d.qmin && arg.qualite <= d.qmax; });
        if (permis.length) {
          var pw = permis.map(function (d) { var w = 0; a.stats.forEach(function (st) { w += d.aff[STATS.indexOf(st)] || 0; }); return w * w + 0.05; });
          arg.type = permis[tirerPoids(rb, pw)].type;
        }
      }
      if (slot) arg.slot = slot;
    }
    return generer(arg);
  }

  // ---------- boutique
  /* Trois étals courants, deux étals choisis, une pièce du jour. Le niveau de chaque pièce est tiré dans la fourchette de son rang. */
  var ETALS = [[66, 32, 2, 0, 0], [42, 48, 9.2, 0.8, 0], [0, 62, 32, 5.3, 0.7]];
  /** boutique(jour, rang, graine) -> 6 objets, les meilleurs d'abord ; même (jour, rang, graine), même stock. */
  function boutique(jour, rang, graine) {
    rang = borneEntier(rang, 0, 8, 0);
    var base = U.hash('boutique|' + jour + '|' + rang + '|' + graineDe(graine)), rnd = U.rng(base);
    var slots = U.melanger(SLOTS, rnd), stock = [];
    for (var i = 0; i < 6; i++) {
      var q = tirerPoids(rnd, ETALS[i < 3 ? 0 : i < 5 ? 1 : 2]), inferieur = rnd() < 0.3 && i < 5 && rang > 0, r = inferieur ? rang - 1 : rang;
      stock.push(generer({ rang: r, qualite: q, slot: slots[i], graine: U.hash('etal|' + base + '|' + i) }));
    }
    return stock.sort(function (a, b) { return b.qualite - a.qualite || b.prix - a.prix || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot); });
  }

  // ---------- objets mystère
  /* Prix d'un objet mystère = MYST_MARGE (125 %) de la valeur moyenne de ce qu'il peut contenir.
     Valeur moyenne = base du niveau choisi × multiplicateur de qualité (celui du prix de boutique), mélangé avec la qualité du dessus
     à raison de la chance de montée. On obtient en moyenne un peu moins de 100 / 125 = 80 % de la mise en valeur estimée : le jeu
     garde sa marge, mais un tirage haut, une montée de qualité ou un niveau favorable rapportent nettement plus que le prix payé.
     Le niveau obtenu est celui choisi, à plus ou moins MYST_ECART niveaux (resserré près de 1 et près de la limite du joueur, pour que
     la moyenne reste le niveau choisi). Qualités ouvertes selon le rang : Légendaire dès le rang B (2), Mythique dès le rang S (4). */
  var MYST_MARGE = 1.25, MYST_SAUT = 0.12, MYST_ECART = 2, MYST_RANG_QUALITE = [0, 0, 0, 2, 4];
  /** Chance de tomber un cran au-dessus : 12 %, nulle au Mythique et quand la qualité du dessus n'est pas ouverte au joueur (qMax = meilleure qualité ouverte). */
  function chanceMonte(q, qMax) { q = borneEntier(q, 0, 4, 0); return q >= 4 || (qMax != null && q + 1 > qMax) ? 0 : MYST_SAUT; }
  /* Les petits objets (niveaux 3 à 23) valent en moyenne jusqu'à 20 % de moins que la formule de base (arrondis des bonus entiers) : le prix
     les suit par une décote qui descend de 0 % au niveau 2 à 20 % du niveau 9 au niveau 12, puis remonte à 0 % au niveau 24. */
  function calibMystere(niv) {
    var t = niv < 9 ? (niv - 2) / 7 : niv <= 12 ? 1 : (24 - niv) / 12;
    return 1 - 0.2 * Math.min(1, Math.max(0, t));
  }
  /** Valeur moyenne, en or, de ce qu'on obtient en payant la qualité q pour le niveau niv (avant marge). */
  function valeurMoyenneMystere(niv, q, chance) {
    q = borneEntier(q, 0, 4, 0);
    var b = chance == null ? chanceMonte(q) : chance;
    return calibMystere(Math.max(1, niv)) * baseNiv(Math.max(1, niv)) * (MULT_PRIX[q] * (1 - b) + (q < 4 ? MULT_PRIX[q + 1] : 0) * b);
  }
  /** Prix d'un objet mystère (niveau choisi, qualité payée, chance de montée). */
  function prixMystere(niv, q, chance) { return joli(valeurMoyenneMystere(niv, q, chance) * MYST_MARGE); }
  /** Écart de niveau possible de part et d'autre du niveau choisi : au plus MYST_ECART, et pas au-delà de 1 ni de la limite `max`. */
  function ecartMystere(niv, max) { return Math.max(0, Math.min(MYST_ECART, niv - 1, (max == null ? 1e9 : max) - niv)); }
  /** tirerMystere({ niv, qualite, graine, max, qMax }) -> { objet, monte, niv }. Reproductible pour une graine. */
  function tirerMystere(o) {
    var niv = Math.max(1, Math.floor(Number(o.niv))), q = borneEntier(o.qualite, 0, 4, 0), g = graineDe(o.graine), rnd = U.rng(U.hash('mystere|' + g));
    var e = ecartMystere(niv, o.max), monte = rnd() < chanceMonte(q, o.qMax), n = niv - e + Math.floor(rnd() * (2 * e + 1));
    var objet = generer({ niv: n, qualite: q + (monte ? 1 : 0), graine: U.hash('mystere-objet|' + g) });
    return { objet: objet, monte: monte, niv: n };
  }

  // ---------- icônes
  var TRAITS = {
    arme: '<path d="M21 3h-3.5L7 13.5l3.5 3.5L21 6.5z"/><path d="M4.5 11l8.5 8.5"/><path d="M7.5 16.5L3.5 20.5"/>',
    casque: '<path d="M4.5 20v-8.5a7.5 7.5 0 0 1 15 0V20H15v-5H9v5z"/><path d="M4.5 11.5h15"/><path d="M12 11.5V17"/>',
    armure: '<path d="M8 3L4 6l2 4.5V20h12v-9.5L20 6l-4-3c0 2.6-8 2.6-8 0z"/><path d="M12 9.5V20"/><path d="M6 15.5h12"/>',
    gants: '<path d="M7 15V7a3.5 3.5 0 0 1 7 0v3.5l2.4-2.4a1.8 1.8 0 0 1 2.5 2.5L15 14.5"/><path d="M6 15h10v5.5H6z"/>',
    bottes: '<path d="M8 3h6v9c0 1.6 1 2.2 3 2.6 2.4.5 3.5 1.8 3.5 4.4v1.5H8z"/><path d="M8 7h6"/><path d="M8 17.5h12.3"/>',
    anneau: '<circle cx="12" cy="15" r="6"/><path d="M12 3l3 3-3 3-3-3z"/>',
    amulette: '<path d="M4 3c0 6.5 4 10 8 10s8-3.5 8-10"/><path d="M12 13l3.5 4-3.5 4.5L8.5 17z"/>'
  };
  /** icone(slot) -> chaîne SVG (viewBox 0 0 24 24, traits en currentColor, épaisseur 2). */
  /** Image peinte de chaque type d'objet (img/o_<nom>.webp). */
  var IMG_TYPE = {
    epee: 'epee', lame: 'lame', glaive: 'glaive', espadon: 'espadon', claymore: 'claymore', hache: 'hache', masse: 'masse', marteau: 'marteau', marteau_guerre: 'marteau_guerre', maillet: 'maillet',
    fleau: 'fleau', gourdin: 'gourdin', massue: 'massue', hallebarde: 'hallebarde', lance: 'lance', pique: 'pique', epieu: 'epieu', javelot: 'javelot', arc: 'arc', arbalete: 'arbalete',
    fronde: 'fronde', sarbacane: 'sarbacane', baton: 'baton', crosse: 'crosse', sceptre: 'sceptre', baguette: 'baguette', grimoire: 'grimoire', codex: 'codex', orbe: 'orbe',
    dague: 'dague', stylet: 'stylet', poignard: 'poignard', rapiere: 'rapiere', sabre: 'sabre', coutelas: 'coutelas', serpe: 'serpe', luth: 'luth', vielle: 'vielle', lyre: 'lyre', harpe: 'harpe', flute: 'flute', cor: 'cor',
    heaume: 'heaume', armet: 'armet', bassinet: 'bassinet', casque: 'casque', barbute: 'barbute', chapel: 'chapel', cerveliere: 'cerveliere', camail: 'camail', capuche: 'capuche', capuchon: 'capuchon',
    chaperon: 'chapeau', coiffe: 'coiffe', calotte: 'calotte', bandeau: 'bandeau', masque: 'masque', diademe: 'diademe', tiare: 'tiare', couronne: 'couronne',
    armure: 'armure', cuirasse: 'cuirasse', plastron: 'plastron', harnois: 'harnois', haubert: 'mailles', cotte_mailles: 'cotte_mailles', broigne: 'broigne', brigandine: 'brigandine',
    tunique: 'tunique', surcot: 'surcot', robe: 'robe', manteau: 'manteau', mante: 'mante', gambison: 'gambison', pourpoint: 'pourpoint', justaucorps: 'justaucorps',
    gants: 'gants', mitaines: 'mitaines', moufles: 'moufles', manchettes: 'manchettes', cestes: 'cestes', gantelets: 'gantelets', mitons: 'mitons', brassards: 'brassards', bracelets: 'bracelets',
    bottes: 'bottes', bottines: 'bottines', brodequins: 'brodequins', cuissardes: 'cuissardes', chausses: 'chausses', sandales: 'sandales', souliers: 'souliers', poulaines: 'poulaines', mocassins: 'mocassins',
    jambieres: 'jambieres', solerets: 'solerets', greves: 'greves', sabots: 'sabots',
    anneau: 'anneau_fer', bague: 'bague_rubis', chevaliere: 'chevaliere', jonc: 'anneau_os', sceau: 'sceau', alliance: 'alliance', solitaire: 'bague_saphir', torsade: 'torsade', annelet: 'bague_emeraude',
    amulette: 'amulette_pierre', scapulaire: 'scapulaire', pendentif: 'pendentif_lune', pendeloque: 'pendeloque', talisman: 'talisman_dent', charme: 'charme', medaillon: 'medaillon_soleil',
    collier: 'collier_perles', torque: 'torque', breloque: 'breloque', fetiche: 'fetiche', phylactere: 'reliquaire', relique: 'relique'
  };
  var IMG_SLOT = { arme: 'epee', casque: 'casque', armure: 'armure', gants: 'gants', bottes: 'bottes', anneau: 'anneau_fer', amulette: 'amulette_pierre' };
  /** Chemin de l'image d'un objet (toujours défini : à défaut du type, l'image de son emplacement). */
  function image(objet) {
    var n = objet && (IMG_TYPE[objet.type] || IMG_SLOT[objet.slot]);
    return n ? 'img/o_' + n + '.webp' : null;
  }
  /** Icône : icone('arme') → pictogramme au trait de l'emplacement ; icone(objet) → image peinte de l'objet. */
  function icone(slot) {
    if (slot && typeof slot === 'object') {
      var src = image(slot);
      if (src) return '<img src="' + src + '" alt="" draggable="false" style="display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))">';
      slot = slot.slot;
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (TRAITS[slot] || TRAITS.arme) + '</svg>';
  }

  AG.objets = {
    SLOTS: SLOTS, NOMS_SLOT: NOMS_SLOT, NOMS_STAT: NOMS_STAT, QUALITES: QUALITES, NIV_MAX: NIV_MAX, EFFETS: EFFETS,
    TYPES: TYPES, TYPES_PAR_SLOT: TYPES_PAR_SLOT, ADJECTIFS: { humbles: ADJ_HUMBLES, nobles: ADJ_NOBLES },
    generer: generer, bonus: bonusEff, cumul: cumul, lignes: lignes, texteEffet: texteEffet,
    prixVente: prixVente, coutForge: coutForge, forger: forger,
    // fragments de forge, relance du tirage
    fragmentsDe: fragmentsDe, fragmentsForge: fragmentsForge, coutRelance: coutRelance, relancer: relancer,
    butin: butin, boutique: boutique, icone: icone, image: image,
    // niveau d'objet, tirages, prérequis, valeur
    detail: detail, completer: completer, niveauForge: niveauForge, valeur: valeur, peutPorter: peutPorter, texteRequis: texteRequis,
    rangDeNiv: rangDeNiv, totalRef: totalRef, plageEffetTexte: plageEffetTexte, largeur: largeur,
    // objets mystère
    MYST_RANG_QUALITE: MYST_RANG_QUALITE, MYST_ECART: MYST_ECART, MYST_MARGE: MYST_MARGE, chanceMonte: chanceMonte, prixMystere: prixMystere,
    valeurMoyenneMystere: valeurMoyenneMystere, ecartMystere: ecartMystere, tirerMystere: tirerMystere
  };
})();
