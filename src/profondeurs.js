/* Aguerri — Les Profondeurs (AG.profondeurs) : la descente sous la tour. Règles seulement ; l'écran est dans ecrans_profondeurs.js.
 *
 * Une descente enchaîne des profondeurs. À chacune, le joueur choisit une porte (combat, élite, feu de camp, trésor, autel, colporteur) ; toutes les cinq
 * profondeurs, un gardien barre la route. La vie perdue le reste d'un combat à l'autre. Chaque victoire offre une bénédiction parmi trois, valable jusqu'à la
 * fin de la descente ; trois bénédictions d'une même famille éveillent sa résonance. On remonte quand on veut avec toute sa besace ; tomber en coûte la moitié.
 *
 * Une descente par jour est récompensée (elle coûte de l'énergie) ; les suivantes sont libres : ni énergie, ni gain, seul le record compte.
 *
 * Difficulté : les adversaires sont les échos des étages de la tour. Leur vie et leurs coups sont calés, pour la classe du joueur, par quelques simulations
 * contre un personnage de référence (caractéristiques seules, réglage par défaut) : le combat doit lui coûter une part de vie `perte(profondeur)`. L'équipement,
 * le niveau des compétences, les réglages et les bénédictions font donc toute la différence, à n'importe quel rang.
 *
 * Tout est tiré de graines rangées dans la sauvegarde : recharger la page ne change ni les portes, ni les bénédictions, ni l'issue d'un combat.
 * État facultatif : p.prof = { record, jour, n, v, run }. run = { g, niv, tot, cls, rec, prof, pv, or, b: {bénédiction: niveau}, m: {pacte: 1}, ph, ch, ... }.
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, R = AG.regles, T = AG.tour;

  var D = AG.profondeurs = {
    OUVERTURE: 5,      // étage à vaincre pour ouvrir la descente
    COUT: 10,          // énergie de la descente récompensée du jour
    GARDIEN: 5,        // un gardien toutes les cinq profondeurs
    REPOS: 0.35,       // vie rendue par un feu de camp
    SOUFFLE: 0.12,     // vie rendue quand on refuse les bénédictions
    CHUTE: 0.5,        // part de la besace gardée après une chute
    OR: 0.17           // or d'une porte gardée, en part de la récompense d'un étage
  };

  // =====================================================================
  //  Bénédictions
  // =====================================================================
  D.FAMILLES = {
    sang: { nom: 'Sang', texte: 'vie et soins', couleur: '#A62B20', icone: 'coeur' },
    acier: { nom: 'Acier', texte: 'boucliers et renvoi', couleur: '#5B6472', icone: 'bouclier' },
    tempete: { nom: 'Tempête', texte: 'vitesse et critiques', couleur: '#8A5A00', icone: 'eclair' },
    astre: { nom: 'Astre', texte: 'mana et recharge', couleur: '#2B4C9B', icone: 'etoile' },
    braise: { nom: 'Braise', texte: 'dégâts et états', couleur: '#B04A12', icone: 'flamme' }
  };
  D.RARETES = [{ nom: 'Commune', q: 0 }, { nom: 'Rare', q: 1 }, { nom: 'Épique', q: 2 }];   // q : qualité d'objet dont on reprend la couleur

  /* Une bénédiction : famille, rareté (0 à 2), nom, niveaux possibles, et ce qu'elle donne par niveau :
     e = effets du moteur (additionnés à ceux de l'équipement), pv / deg = parts de vie et de dégâts en plus, soin = vie rendue après chaque victoire,
     adv = coups de l'adversaire (en moins si négatif), etat = n'est proposée qu'à une classe qui pose cet état. */
  var B = {
    soif: ['sang', 0, 'Soif', 3, { e: { vol_vie: 0.04 } }],
    coeur_lourd: ['sang', 0, 'Cœur lourd', 3, { pv: 0.1 }],
    cicatrices: ['sang', 0, 'Cicatrices', 3, { soin: 0.05 }],
    seve_rouge: ['sang', 1, 'Sève rouge', 2, { e: { vol_vie: 0.04 }, pv: 0.08 }],
    sursaut: ['sang', 2, 'Sursaut', 1, { e: { second_souffle: 0.22 }, pv: 0.05 }],

    ecaille: ['acier', 0, 'Écaille', 3, { e: { bouclier_initial: 0.09 } }],
    pointes: ['acier', 0, 'Pointes', 3, { e: { epines: 0.1 } }],
    peau_tannee: ['acier', 0, 'Peau tannée', 3, { adv: -0.07 }],
    rempart: ['acier', 1, 'Rempart', 2, { e: { bouclier_initial: 0.13, epines: 0.06 } }],
    herse: ['acier', 2, 'Herse', 1, { e: { bouclier_initial: 0.18 }, adv: -0.1 }],

    vent_arriere: ['tempete', 0, 'Vent arrière', 3, { e: { hate: 0.1 } }],
    oeil_du_faucon: ['tempete', 0, 'Œil du faucon', 3, { e: { critique_plus: 0.06 } }],
    pas_de_cote: ['tempete', 0, 'Pas de côté', 3, { e: { esquive_plus: 0.045 } }],
    premier_eclair: ['tempete', 1, 'Premier éclair', 1, { e: { ouverture: 3 }, deg: 0.04 }],
    bourrasque: ['tempete', 1, 'Bourrasque', 2, { e: { hate: 0.1, critique_plus: 0.05 } }],
    oeil_du_cyclone: ['tempete', 2, 'Œil du cyclone', 1, { e: { hate: 0.16, esquive_plus: 0.07 } }],

    puits_clair: ['astre', 0, 'Puits clair', 3, { e: { mana_plus: 16 }, deg: 0.02 }],
    sablier_fendu: ['astre', 0, 'Sablier fendu', 3, { e: { recharge_moins: 0.07 } }],
    prelude: ['astre', 1, 'Prélude', 1, { e: { premiere_gratuite: 1, recharge_moins: 0.06 }, deg: 0.03 }],
    constellation: ['astre', 1, 'Constellation', 2, { e: { recharge_moins: 0.09, mana_plus: 10 } }],
    eclipse: ['astre', 2, 'Éclipse', 1, { e: { recharge_moins: 0.13 }, deg: 0.09 }],

    tison: ['braise', 0, 'Tison', 4, { deg: 0.06 }],
    traque: ['braise', 0, 'Traque', 2, { e: { degats_marque: 0.14 }, etat: 'marque' }],
    morsure_du_gel: ['braise', 0, 'Morsure du gel', 2, { e: { degats_gele: 0.14 }, etat: 'gele' }],
    breche: ['braise', 0, 'Brèche', 2, { e: { degats_brise: 0.14 }, etat: 'brise' }],
    brasier: ['braise', 0, 'Brasier', 2, { e: { degats_enflamme: 0.14 }, etat: 'enflamme' }],
    fournaise: ['braise', 1, 'Fournaise', 2, { deg: 0.11 }],
    coeur_de_forge: ['braise', 2, 'Cœur de forge', 1, { deg: 0.18 }]
  };
  /* Résonance d'une famille : paliers de trois puis cinq bénédictions (les niveaux comptent). */
  var RESONANCES = {
    sang: [{ soin: 0.05, pv: 0.08 }, { e: { vol_vie: 0.07 } }],
    acier: [{ e: { bouclier_initial: 0.1 } }, { adv: -0.1 }],
    tempete: [{ e: { critique_plus: 0.07 } }, { e: { hate: 0.14 } }],
    astre: [{ e: { recharge_moins: 0.07 } }, { deg: 0.12 }],
    braise: [{ deg: 0.08 }, { deg: 0.14 }]
  };
  D.PALIERS = [3, 5];
  /* Pactes de l'autel : un grand don, un prix à payer jusqu'à la fin de la descente. */
  var PACTES = {
    chair: { nom: 'La chair contre le fer', don: { deg: 0.26 }, prix: { pv: -0.16 } },
    jeune: { nom: 'Le serment du jeûne', don: { pv: 0.3 }, prix: { sansFeu: 1 } },
    oeil: { nom: 'L\'œil vendu', don: { e: { critique_plus: 0.16 } }, prix: { e: { esquive_plus: -0.08 } } },
    dette: { nom: 'La dette', don: { e: { recharge_moins: 0.16 } }, prix: { or: -0.4 } },
    partage: { nom: 'Le sang partagé', don: { e: { vol_vie: 0.12 } }, prix: { advPv: 0.12 } },
    defi: { nom: 'Le défi', don: { e: { hate: 0.24 } }, prix: { adv: 0.1 } },
    armure: { nom: 'L\'armure d\'un mort', don: { e: { bouclier_initial: 0.24 } }, prix: { deg: -0.06 } }
  };
  /* Dons des élites : ils les portent en plus de leur mécanique. */
  var AFFIXES = {
    vorace: { nom: 'Vorace', e: { id: 'vol_vie', val: 0.14 }, texte: 'ses coups lui rendent de la vie' },
    epineux: { nom: 'Hérissé', e: { id: 'epines', val: 0.12 }, texte: 'renvoie une part des coups reçus' },
    veloce: { nom: 'Véloce', e: { id: 'hate', val: 0.22 }, texte: 'frappe plus vite' },
    cuirasse: { nom: 'Cuirassé', e: { id: 'bouclier_initial', val: 0.25 }, texte: 'commence avec un bouclier' },
    tenace: { nom: 'Tenace', e: { id: 'second_souffle', val: 0.2 }, texte: 'reprend son souffle sous 30 % de vie' },
    precis: { nom: 'Implacable', e: { id: 'critique_plus', val: 0.14 }, texte: 'frappe souvent en critique' }
  };

  function pct(v) { return Math.round(Math.abs(v) * 1000) / 10 % 1 === 0 ? String(Math.round(Math.abs(v) * 100)) + ' %' : U.dec(Math.abs(v) * 100, 1) + ' %'; }
  var ETAT_TXT = { degats_marque: 'une cible marquée', degats_gele: 'une cible gelée', degats_brise: 'une cible brisée', degats_enflamme: 'une cible enflammée' };
  /** Décrit un bloc de dons en phrases courtes : ['+10 % de vie maximale', …]. n : niveau (multiplie les valeurs). */
  function decrire(d, n) {
    var l = [], k, v; n = n || 1;
    if (d.deg) l.push((d.deg > 0 ? '+' : '−') + pct(d.deg * n) + ' de dégâts');
    if (d.pv) l.push((d.pv > 0 ? '+' : '−') + pct(d.pv * n) + ' de vie maximale');
    for (k in (d.e || {})) {
      v = d.e[k] * (k === 'ouverture' || k === 'premiere_gratuite' ? 1 : n);
      if (k === 'vol_vie') l.push(pct(v) + ' des dégâts rendus en vie');
      else if (k === 'epines') l.push(pct(v) + ' des dégâts reçus renvoyés');
      else if (k === 'mana_plus') l.push('+' + U.fmt(v) + ' de mana maximum');
      else if (k === 'critique_plus') l.push('+' + pct(v) + ' de chances de critique');
      else if (k === 'esquive_plus') l.push((v > 0 ? '+' : '−') + pct(v) + ' de chances d\'esquiver');
      else if (k === 'hate') l.push('+' + pct(v) + ' de vitesse d\'attaque');
      else if (k === 'recharge_moins') l.push('recharges réduites de ' + pct(v));
      else if (k === 'bouclier_initial') l.push('un bouclier de ' + pct(v) + ' de ta vie à chaque combat');
      else if (k === 'second_souffle') l.push('une fois par combat, sous 30 % de vie, +' + pct(v) + ' de vie');
      else if (k === 'ouverture') l.push('ton premier coup frappe ' + U.dec(v, 0) + ' fois plus fort');
      else if (k === 'premiere_gratuite') l.push('ta première compétence est gratuite');
      else if (ETAT_TXT[k]) l.push('+' + pct(v) + ' de dégâts contre ' + ETAT_TXT[k]);
    }
    if (d.soin) l.push('+' + pct(d.soin * n) + ' de vie après chaque victoire');
    if (d.adv) l.push('tes adversaires frappent ' + pct(d.adv * n) + (d.adv < 0 ? ' moins fort' : ' plus fort'));
    if (d.advPv) l.push('tes adversaires ont ' + pct(d.advPv * n) + ' de vie en plus');
    if (d.or) l.push(pct(d.or) + ' d\'or en moins sur chaque gain');
    if (d.sansFeu) l.push('les feux de camp ne te soignent plus');
    return l;
  }
  function phrase(l) { var s = l.join(', '); return s.charAt(0).toUpperCase() + s.slice(1) + '.'; }
  /** Fiche d'une bénédiction au niveau n : { id, nom, famille, rarete, max, texte }. */
  D.benediction = function (id, n) {
    var b = B[id]; if (!b) return null;
    return { id: id, famille: b[0], rarete: b[1], nom: b[2], max: b[3], texte: phrase(decrire(b[4], n || 1)) };
  };
  D.benedictions = function () { return Object.keys(B); };
  D.pacte = function (id) { var p = PACTES[id]; return p ? { id: id, nom: p.nom, don: phrase(decrire(p.don)), prix: phrase(decrire(p.prix)) } : null; };
  D.affixe = function (id) { return AFFIXES[id] || null; };
  D.resonance = function (fam, i) { return phrase(decrire(RESONANCES[fam][i])); };

  // =====================================================================
  //  État
  // =====================================================================
  /** État des Profondeurs du personnage (champ facultatif, créé au besoin). */
  D.etat = function (p) {
    var e = p.prof;
    if (!e || typeof e !== 'object') e = p.prof = { record: 0, jour: '', n: 0, v: 0, run: null };
    if (!(e.record >= 0)) e.record = 0; if (!(e.n >= 0)) e.n = 0; if (!(e.v >= 0)) e.v = 0;
    var r = e.run;
    if (r && (typeof r !== 'object' || !(r.g >= 0) || !(r.tot > 0) || !(r.prof >= 0) || !r.b || !r.m)) e.run = null;   // descente illisible : abandonnée
    return e;
  };
  D.run = function (p) { return D.etat(p).run; };
  D.record = function (p) { return p && p.prof && p.prof.record > 0 ? Math.floor(p.prof.record) : 0; };
  D.ouvert = function (p) { return (p.tour.max || 0) >= D.OUVERTURE; };
  /** La descente récompensée du jour est-elle encore disponible ? */
  D.recompensee = function (p) { return D.etat(p).jour !== AG.jour(); };

  function graine(r, sel) { return U.hash('prof|' + r.g + '|' + r.prof + '|' + sel); }
  /** Somme des dons actifs : bénédictions (par niveau), résonances et pactes. */
  D.dons = function (r) {
    var s = { e: {}, pv: 0, deg: 0, soin: 0, adv: 0, advPv: 0, or: 0, sansFeu: false, fam: {} }, id;
    function ajouter(d, n) {
      var k; n = n || 1;
      for (k in (d.e || {})) {
        if (k === 'ouverture' || k === 'premiere_gratuite') s.e[k] = Math.max(s.e[k] || 0, d.e[k]);
        else s.e[k] = (s.e[k] || 0) + d.e[k] * n;
      }
      ['pv', 'deg', 'soin', 'adv', 'advPv', 'or'].forEach(function (c) { if (d[c]) s[c] += d[c] * n; });
      if (d.sansFeu) s.sansFeu = true;
    }
    for (id in r.b) if (B[id] && r.b[id] > 0) { ajouter(B[id][4], r.b[id]); s.fam[B[id][0]] = (s.fam[B[id][0]] || 0) + r.b[id]; }
    for (id in s.fam) if (RESONANCES[id]) D.PALIERS.forEach(function (n, i) { if (s.fam[id] >= n) ajouter(RESONANCES[id][i]); });
    for (id in r.m) if (PACTES[id] && r.m[id]) { ajouter(PACTES[id].don); ajouter(PACTES[id].prix); }
    return s;
  };
  /** Le personnage tel qu'il combat dans la descente : équipement, réglage de la tour, bénédictions et blessures. */
  D.combattant = function (p, r) {
    var c = R.combattant(p, { usage: 'tour' }), d = D.dons(r), l = (c.effets || []).slice(), k, ouv = null;
    l.forEach(function (x) { if (x.id === 'ouverture') ouv = x; });
    for (k in d.e) {
      if (k === 'ouverture' && ouv) l[l.indexOf(ouv)] = { id: 'ouverture', val: Math.max(ouv.val, d.e[k]) };   // deux premiers coups ne s'additionnent pas
      else l.push({ id: k, val: d.e[k] });
    }
    c.effets = l;
    c.mods = { pv: Math.max(0.3, 1 + d.pv), degats: Math.max(0.3, 1 + d.deg) };
    c.pvDebut = r.pv;
    return c;
  };

  // =====================================================================
  //  Adversaires : échos des étages, calés sur le niveau du joueur
  // =====================================================================
  /* Étalon d'un combat ordinaire à la première profondeur : durée visée (s) et part de vie qu'il coûte au personnage de référence.
     Ensuite, vie et coups grandissent de façon composée à chaque profondeur (tests/profondeurs.js mesure où s'arrêtent les descentes). */
  D.ETALON = { duree: 12, perte: 0.18, pv: 1.06, degats: 1.15, elite: [1.15, 1.12], gardien: [1.6, 1] };
  /** Multiplicateurs [vie, dégâts] d'un adversaire à la profondeur n. */
  D.croissance = function (n, type) {
    var E = D.ETALON, k = E[type] || [1, 1];
    return [Math.pow(E.pv, n - 1) * k[0], Math.pow(E.degats, n - 1) * k[1]];
  };
  function nbComps(niv) { return niv <= 20 ? 3 : niv <= 40 ? 4 : 5; }
  function comps(cls, r) { var niv = Math.min(10, 1 + Math.floor(r.niv / 34)); return AG.competences.configParDefaut(cls, nbComps(r.niv)).map(function (c) { c.niv = niv; return c; }); }
  function repartir(cls, total) {
    var pr = AG.CLASSES[cls].stats, s = {};
    AG.STATS.forEach(function (k) { s[k] = Math.round(total * (pr.indexOf(k) >= 0 ? 0.3 : 0.1) * 10) / 10; });
    return s;
  }
  var SANS = { sansJournal: true };
  /** Cale la vie et les dégâts d'un adversaire : durée visée (s), puis part de vie perdue par la référence. Renvoie [vie, dégâts]. */
  function caler(ref, adv, duree, perte) {
    var pv = 1, deg = 0.5, i, g, t, l, x;
    adv.mods = { pv: pv, degats: 0.3 };
    for (i = 0; i < 5; i++) {
      for (t = 0, g = 0; g < 4; g++) t += AG.combat.simuler(ref, adv, 501 + 77 * g, SANS).duree;
      pv = U.borner(pv * U.borner(duree / (t / 4), 0.3, 3), 0.08, 12); adv.mods.pv = pv;
    }
    for (i = 0; i < 6; i++) {
      adv.mods.degats = deg;
      for (l = 0, g = 0; g < 6; g++) { x = AG.combat.simuler(ref, adv, 901 + 131 * g, SANS); l += x.vainqueur === 'a' ? 1 - x.a.pvFin / x.a.pvMax : 1.15; }
      deg = U.borner(deg * U.borner(Math.pow(perte / Math.max(0.02, l / 6), 0.8), 0.45, 2.2), 0.03, 6);
    }
    return [pv, deg];
  }
  var cache = {}, cacheN = 0;
  /** L'adversaire d'une porte : { etage, nom, sprite, teinte, combattant, affixe, gardien, meca }. */
  function adversaire(p, r, porte) {
    var cle = [porte.t === 'gardien' ? 'g' : 'c', porte.e, r.cls, r.niv, Math.round(r.tot)].join('|'), a = cache[cle];
    if (!a) {
      var et = T.etage(porte.e), c = et.combattant, gard = porte.t === 'gardien';
      var adv = { nom: et.nom, cls: c.cls, stats: repartir(c.cls, r.tot), competences: comps(c.cls, r), effets: gard ? (c.effets || []).slice() : [], mods: { pv: 1, degats: 1 } };
      if (c.mecanique) adv.mecanique = U.copie(c.mecanique);
      var ref = { nom: 'Référence', cls: r.cls, stats: repartir(r.cls, r.tot), competences: comps(r.cls, r), effets: [] };
      var m = caler(ref, adv, D.ETALON.duree, D.ETALON.perte);
      adv.mods = { pv: m[0], degats: m[1] };
      a = { etage: porte.e, nom: et.nom, sprite: et.sprite, teinte: et.teinte, section: et.section, combattant: adv, gardien: gard };
      if (++cacheN > 60) { cache = {}; cacheN = 1; }
      cache[cle] = a;
    }
    var d = D.dons(r), b = U.copie(a), k = D.croissance(r.prof + 1, porte.t);
    b.combattant.mods.pv = Math.round(a.combattant.mods.pv * k[0] * (1 + d.advPv) * 1000) / 1000;
    b.combattant.mods.degats = Math.round(a.combattant.mods.degats * k[1] * Math.max(0.35, 1 + d.adv) * 1000) / 1000;
    if (porte.a && AFFIXES[porte.a]) b.combattant.effets.push({ id: AFFIXES[porte.a].e.id, val: AFFIXES[porte.a].e.val });
    b.affixe = porte.a && AFFIXES[porte.a] ? AFFIXES[porte.a] : null;
    return b;
  }
  D.adversaire = adversaire;

  // =====================================================================
  //  Portes
  // =====================================================================
  D.PORTES = {
    combat: { nom: 'Combat', texte: 'Une bénédiction au choix.' },
    elite: { nom: 'Élite', texte: 'Plus dangereux : meilleures bénédictions, or doublé.' },
    gardien: { nom: 'Gardien', texte: 'Fragments de forge ou objet, or triplé, bénédiction rare ou mieux.' },
    repos: { nom: 'Feu de camp', texte: 'Te soigner, ou renforcer une bénédiction.' },
    tresor: { nom: 'Trésor', texte: 'De l\'or, sans combattre.' },
    autel: { nom: 'Autel', texte: 'Un grand don contre un prix à payer.' },
    colporteur: { nom: 'Colporteur', texte: 'Dépense l\'or de ta besace.' }
  };
  function tirer(rnd, poids) {
    var t = 0, k, x; for (k in poids) t += poids[k];
    x = rnd() * t; for (k in poids) { x -= poids[k]; if (x < 0) return k; } return Object.keys(poids)[0];
  }
  /** Portes de la profondeur suivante : [{ t: type, e: étage de l'écho, a: affixe }]. Déterministe (graine de la descente et profondeur). */
  D.portes = function (r) {
    var n = r.prof + 1, rnd = U.rng(graine(r, 'portes')), haut = Math.min(T.MAX, Math.max(10, r.niv)), vus = r.vus || [], l = [];
    function echo(boss) {
      var i, e, bas;
      if (boss) { var nb = Math.floor(haut / 10), rang = Math.floor(n / D.GARDIEN) - 1; e = 10 * (1 + (Math.floor(U.rng(r.g ^ 0x5bd1)() * nb) + rang * 3) % nb); return e; }
      bas = Math.max(1, haut - 45);
      for (i = 0; i < 12; i++) { e = bas + Math.floor(rnd() * (haut - bas + 1)); if (e % 10 && vus.indexOf(e) < 0 && !l.some(function (x) { return x.e === e; })) return e; }
      return e % 10 ? e : e - 1;
    }
    function elite() { return { t: 'elite', e: echo(), a: tirer(rnd, { vorace: 1, epineux: 1, veloce: 1, cuirasse: 1, tenace: 1, precis: 1 }) }; }
    if (n % D.GARDIEN === 0) return [{ t: 'gardien', e: echo(true) }];
    l.push({ t: 'combat', e: echo() });
    if (n === 1) { l.push({ t: 'combat', e: echo() }); return l; }
    l.push(rnd() < 0.45 ? elite() : { t: 'combat', e: echo() });
    var feu = !D.dons(r).sansFeu && r.prof - (r.feu || 0) >= 2 && r.pv < 0.97, apres = n % D.GARDIEN === 1, w = {};
    if (feu) w.repos = apres ? 60 : r.pv < 0.45 ? 45 : 18;
    w.tresor = 20; w.autel = Object.keys(r.m).length < 3 ? 17 : 0; w.colporteur = r.or > 0 ? 17 : 0;
    l.push({ t: tirer(rnd, w) });
    return l;
  };

  // =====================================================================
  //  Déroulement
  // =====================================================================
  /** Peut-on commencer une descente ? { ok, raison, rec (récompensée), cout }. */
  D.peutDescendre = function (p) {
    if (!D.ouvert(p)) return { ok: false, raison: 'Vaincs l\'étage ' + D.OUVERTURE + ' de la tour pour ouvrir la trappe.' };
    if (D.run(p)) return { ok: false, raison: 'Une descente est déjà en cours.' };
    var rec = D.recompensee(p);
    if (R.dort(p)) return { ok: false, raison: p.nom + ' dort.', rec: rec };
    if (rec && !R.peutAgir(p, D.COUT)) return { ok: false, raison: 'Il faut ' + D.COUT + ' énergie.', rec: rec, energie: true };
    return { ok: true, rec: rec, cout: rec ? D.COUT : 0 };
  };
  /** Commence une descente. libre = true : sans énergie ni gain, même si la récompensée est disponible. -> la descente, ou null. */
  D.descendre = function (p, libre) {
    var e = D.etat(p), rec = !libre && D.recompensee(p);
    if (!D.ouvert(p) || e.run || R.dort(p)) return null;
    if (rec && !R.depenser(p, D.COUT)) return null;
    e.n++; if (rec) e.jour = AG.jour();
    var niv = Math.max(D.OUVERTURE, p.tour.max || 0);
    e.run = {
      g: U.hash('descente|' + AG.etat.graine + '|' + p.id + '|' + e.n), niv: niv, cls: p.cls, rec: rec,
      tot: Math.round(1.1 * Math.sqrt(T.totalReference(niv) * R.total(p)) * 10) / 10,   // à mi-chemin entre l'étage atteint et les caractéristiques du joueur
      prof: 0, pv: 1, or: 0, b: {}, m: {}, ph: 'portes', ch: null, feu: 0, vus: [], rel: 1, objets: 0, vict: 0
    };
    AG.sauver(); return e.run;
  };
  /** Or d'une porte à la profondeur n (avant pactes). */
  D.orPorte = function (r, type) {
    var k = type === 'gardien' ? 3 : type === 'elite' ? 2 : type === 'tresor' ? 2.4 : 1, base = D.OR * (20 + 6 * r.niv);
    return Math.max(1, Math.round(base * k * (1 + 0.05 * Math.min(20, r.prof)) * (1 + Math.max(-0.8, D.dons(r).or))));
  };
  function avancer(r) { r.prof++; r.ph = 'portes'; r.ch = null; }
  function noterRecord(p, r) { var e = D.etat(p); r.neuf = r.neuf || (r.prof > e.record && e.record > 0); if (r.prof > e.record) e.record = r.prof; }

  /** Prépare le combat d'une porte : { a, b, graine, resultat, adv }. Même porte, même personnage : même combat. */
  D.preparer = function (p, i) {
    var r = D.run(p); if (!r || r.ph !== 'portes') return null;
    var porte = D.portes(r)[i]; if (!porte || !(porte.t === 'combat' || porte.t === 'elite' || porte.t === 'gardien')) return null;
    var adv = adversaire(p, r, porte), a = D.combattant(p, r), g = graine(r, 'duel|' + i);
    return { porte: porte, a: a, b: adv.combattant, adv: adv, graine: g };
  };
  /** Règle le combat d'une porte. -> { gagne, or, objet, soin, record, fin } */
  D.finCombat = function (p, porte, resultat) {
    var r = D.run(p), res = { gagne: resultat.vainqueur === 'a', or: 0, objet: null, soin: 0, record: false, fin: null }, e = D.etat(p), d = D.dons(r);
    if (!res.gagne) { res.fin = D.clore(p, 'chute'); return res; }
    var pv = resultat.a.pvFin / resultat.a.pvMax, avant = pv;
    pv = Math.min(1, pv + 0.04 + d.soin); res.soin = pv - avant; r.pv = Math.max(0.01, Math.round(pv * 1000) / 1000);
    res.or = D.orPorte(r, porte.t); r.or += res.or; r.vict = (r.vict || 0) + 1; e.v++;
    r.vus = (r.vus || []).concat([porte.e]).slice(-12);
    if (AG.bestiaire) AG.bestiaire.vaincu(p, porte.e, true);
    if (porte.t === 'gardien' && r.rec) {
      // un gardien sur deux lâche un objet d'étage ordinaire (pas de butin de boss : la descente se rejoue chaque jour), les autres des fragments de forge
      var n = r.prof + 1, gr = graine(r, 'butin'), o = null;
      if (n % (2 * D.GARDIEN) === 0) o = AG.objets.butin({ etage: r.niv, chance: 1, qualiteMin: n >= 4 * D.GARDIEN ? 1 : 0, rang: T.rangRequis(r.niv), graine: gr, adapte: R.profilButin(p, r.niv) });
      if (o) { AG.etat.coffre.push(o); res.objet = o; r.objets++; }
      else { res.fragments = AG.objets.fragmentsDe(AG.objets.generer({ niv: r.niv, qualite: 1, graine: gr })); AG.etat.fragments = R.fragments() + res.fragments; r.frag = (r.frag || 0) + res.fragments; }
    }
    var ancien = e.record;
    avancer(r); noterRecord(p, r); res.record = e.record > ancien;
    r.ph = 'benir'; r.source = porte.t; r.ch = D.tirerBenedictions(p, r, porte.t);
    if (!r.ch.length) { r.ph = 'portes'; r.ch = null; }
    if (AG.objectifs) AG.objectifs.signal(p, 'profondeur', r.prof, true);
    AG.sauver(); return res;
  };

  var POIDS = { combat: [66, 28, 6], elite: [34, 46, 20], gardien: [0, 58, 42], colporteur: [0, 100, 0] };
  /** Tire trois bénédictions distinctes que le personnage peut recevoir ; les familles déjà commencées reviennent plus souvent. */
  D.tirerBenedictions = function (p, r, source, sel) {
    var rnd = U.rng(graine(r, 'benir|' + (sel || 0))), poses = {}, fam = D.dons(r).fam, w = POIDS[source] || POIDS.combat, out = [];
    R.connues(p).forEach(function (d) { if (d.pose) poses[d.pose] = 1; if (d.fx && d.fx.selon && d.fx.selon.sinon && d.fx.selon.sinon.pose) poses[d.fx.selon.sinon.pose.etat] = 1; });
    for (var k = 0; k < 3; k++) {
      var rar = Number(tirer(rnd, { 0: w[0], 1: w[1], 2: w[2] })), poids = {}, n = 0, essai;
      for (essai = 0; essai < 3 && !n; essai++, rar = (rar + 2) % 3) {
        poids = {};
        Object.keys(B).forEach(function (id) {
          var b = B[id]; if (b[1] !== rar || (r.b[id] || 0) >= b[3] || out.indexOf(id) >= 0 || (b[4].etat && !poses[b[4].etat])) return;
          poids[id] = 1 + 0.45 * Math.min(3, fam[b[0]] || 0) + (r.b[id] ? 0.4 : 0); n++;
        });
      }
      if (n) out.push(tirer(rnd, poids));
    }
    return out;
  };
  /** Relance les trois bénédictions (une fois par descente). */
  D.relancer = function (p) {
    var r = D.run(p); if (!r || r.ph !== 'benir' || !(r.rel > 0)) return false;
    r.rel--; r.ch = D.tirerBenedictions(p, r, r.source, 'relance'); AG.sauver(); return true;
  };
  /** Choisit la bénédiction id (parmi celles proposées), ou null pour reprendre son souffle. */
  D.benir = function (p, id) {
    var r = D.run(p); if (!r || (r.ph !== 'benir' && r.ph !== 'veille')) return false;
    if (id == null) { if (r.ph === 'benir') r.pv = Math.min(1, r.pv + D.SOUFFLE); }
    else { if (r.ch.indexOf(id) < 0) return false; donner(r, id); }
    r.ph = 'portes'; r.ch = null; AG.sauver(); return true;
  };
  function donner(r, id) { r.b[id] = Math.min(B[id][3], (r.b[id] || 0) + 1); }

  /** Franchit une porte sans combat. -> { type, or } (l'écran lit ensuite run.ph). */
  D.franchir = function (p, i) {
    var r = D.run(p); if (!r || r.ph !== 'portes') return null;
    var porte = D.portes(r)[i], res; if (!porte) return null;
    if (porte.t === 'tresor') { res = { type: 'tresor', or: D.orPorte(r, 'tresor') }; r.or += res.or; avancer(r); }
    else if (porte.t === 'repos') { avancer(r); r.feu = r.prof; r.ph = 'feu'; res = { type: 'repos' }; }
    else if (porte.t === 'autel') { r.ch = D.tirerPactes(r); avancer2(r, 'autel'); res = { type: 'autel' }; }
    else if (porte.t === 'colporteur') { r.ch = D.tirerEtal(p, r); avancer2(r, 'colporteur'); res = { type: 'colporteur' }; }
    else return null;
    noterRecord(p, r); AG.sauver(); return res;
  };
  function avancer2(r, ph) { var c = r.ch; avancer(r); r.ph = ph; r.ch = c; }

  // ---------- feu de camp
  /** Dors près du feu : rend de la vie. -> part de vie rendue */
  D.dormir = function (p) {
    var r = D.run(p); if (!r || r.ph !== 'feu') return 0;
    var av = r.pv; r.pv = Math.min(1, Math.round((r.pv + D.REPOS) * 1000) / 1000); r.ph = 'portes'; r.ch = null; AG.sauver(); return r.pv - av;
  };
  /** Bénédictions qu'une veille peut renforcer (déjà reçues, pas au niveau maximal). */
  D.renforcables = function (r) { return Object.keys(r.b).filter(function (id) { return B[id] && r.b[id] > 0 && r.b[id] < B[id][3]; }); };
  /** Veille près du feu : propose de renforcer une bénédiction déjà reçue. */
  D.veiller = function (p) {
    var r = D.run(p), l; if (!r || r.ph !== 'feu') return false;
    l = D.renforcables(r); if (!l.length) return false;
    r.ph = 'veille'; r.ch = l; AG.sauver(); return true;
  };

  // ---------- autel
  D.tirerPactes = function (r) {
    var l = Object.keys(PACTES).filter(function (id) { return !r.m[id]; });
    return U.melanger(l, U.rng(graine(r, 'autel'))).slice(0, 2);
  };
  /** Conclut un pacte de l'autel, ou refuse (null). */
  D.sceller = function (p, id) {
    var r = D.run(p); if (!r || r.ph !== 'autel') return false;
    if (id != null) { if (r.ch.indexOf(id) < 0) return false; r.m[id] = 1; }
    r.ph = 'portes'; r.ch = null; AG.sauver(); return true;
  };

  // ---------- colporteur : { id, prix, vendu }
  D.tirerEtal = function (p, r) {
    var u = D.OR * (20 + 6 * r.niv) * (1 + 0.05 * Math.min(20, r.prof)), l = D.tirerBenedictions(p, r, 'colporteur', 'etal').slice(0, 2);
    var et = [{ id: 'fiole', prix: Math.max(1, Math.round(1.6 * u)), vendu: false }];
    l.forEach(function (id) { et.push({ id: id, prix: Math.max(1, Math.round((B[id][1] === 2 ? 4.2 : B[id][1] === 1 ? 2.8 : 1.8) * u)), vendu: false }); });
    return et;
  };
  D.FIOLE = 0.25;
  D.acheter = function (p, i) {
    var r = D.run(p); if (!r || r.ph !== 'colporteur') return false;
    var x = r.ch[i]; if (!x || x.vendu || r.or < x.prix) return false;
    if (x.id === 'fiole') { if (r.pv >= 1) return false; r.pv = Math.min(1, r.pv + D.FIOLE); }
    else if ((r.b[x.id] || 0) >= B[x.id][3]) return false;
    else donner(r, x.id);
    r.or -= x.prix; x.vendu = true; AG.sauver(); return true;
  };
  D.quitterEtal = function (p) { var r = D.run(p); if (!r || r.ph !== 'colporteur') return false; r.ph = 'portes'; r.ch = null; AG.sauver(); return true; };

  // ---------- fin
  /** Termine la descente : 'remontee' (toute la besace) ou 'chute' (la moitié). -> bilan { prof, or, perdu, rec, record, objets, cause, b, m } */
  D.clore = function (p, cause) {
    var e = D.etat(p), r = e.run; if (!r) return null;
    var garde = cause === 'chute' ? Math.floor(r.or * D.CHUTE) : r.or, verse = r.rec ? garde : 0;
    var b = { prof: r.prof, or: verse, besace: r.or, perdu: r.or - garde, rec: r.rec, record: !!r.neuf || (e.record === r.prof && r.prof > 0 && e.n === 1), objets: r.objets || 0, fragments: r.frag || 0, cause: cause, b: r.b, m: r.m, vict: r.vict || 0, jour: AG.jour() };
    if (verse > 0) AG.etat.or += verse;
    e.run = null; e.dernier = b;
    if (r.rec && r.prof >= D.GARDIEN) R.contribuer(8);
    AG.sauver(); return b;
  };
  D.remonter = function (p) { var r = D.run(p); return r && r.ph === 'portes' ? D.clore(p, 'remontee') : null; };
})();
