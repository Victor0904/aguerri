/* Aguerri — hôtel des ventes : enchères d'objets contre de l'or (AG.encheres).
   Architecture : pas de serveur ni d'arbitre. Chaque joueur n'écrit que son document partagé « encheres/<son uid> » et règle sa part à l'ouverture.
   - Ventes des marchands : générées de façon déterministe (slot, épisode, tranche de niveau), jamais écrites dans la base ; leurs enchères montent
     selon une suite d'offres déterministe (acheteurs simulés).
   - Ventes du joueur : acheteurs simulés déterministes d'après l'identifiant de la vente + offres des vrais joueurs lues dans leurs documents.
   - Tout est rejoué à partir de l'horloge : l'état d'une vente se déduit de (vente, offres, instant), jamais d'un état intermédiaire stocké.
   Tout l'état du joueur est dans AG.etat.encheres. Chaque opération est synchrone et se termine par AG.sauver() : un rechargement ne peut pas la couper. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, O = AG.objets, S = AG.store;

  // ---------- règles
  var H = 3600000, JOUR = 24 * H;
  var MAX_VENTES = 6, N_MARCHE = 40, N_GLOBAUX = 16, DUREES = [2, 8, 24];
  var PART_MISE_MIN = 0.2, PART_MISE_DEFAUT = 0.6, RATIO_ACHAT_MIN = 1.5, DEPOT = 5, TAXE = 8, HAUSSE = 5;
  var GRACE = 2 * 60000;          // délai laissé aux documents des autres joueurs pour arriver avant de régler une vente de joueur
  var FERMETURE_JOUEUR = 60000;   // les offres sur les ventes de joueurs ferment une minute avant la fin
  var SECOURS = JOUR;             // un acheteur règle seul si le vendeur n'a pas réglé 24 h après la fin
  var PERIODE = [2, 8, 24, 24, 8];  // heures par slot (slot % 5) : 8 ventes de 2 h, 16 de 8 h, 16 de 24 h
  var MAX_JOURNAL = 30, MAX_CLOSES = 60, MAX_BOITE = 150;
  var STATS = AG.STATS;

  var Ae = AG.encheres = {
    MAX_VENTES: MAX_VENTES, DUREES: DUREES, TAXE: TAXE, DEPOT: DEPOT, HAUSSE: HAUSSE, PART_MISE_MIN: PART_MISE_MIN, PART_MISE_DEFAUT: PART_MISE_DEFAUT, RATIO_ACHAT_MIN: RATIO_ACHAT_MIN,
    FERMETURE_JOUEUR: FERMETURE_JOUEUR,
    _maintenant: function () { return Date.now(); }
  };

  // ---------- outils
  function entier(v, a, b, d) { v = Math.floor(Number(v)); if (!isFinite(v)) return d; return v < a ? a : v > b ? b : v; }
  function chaine(v, n) { return typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').slice(0, n) : ''; }
  function joli(x) {
    var pas = x < 500 ? 5 : x < 2000 ? 10 : x < 10000 ? 50 : x < 50000 ? 100 : 500;
    return Math.max(pas, Math.round(x / pas) * pas);
  }
  /** Offre minimale : offre en cours + 5 % (arrondi supérieur, au moins +1) ; la mise de départ s'il n'y a pas d'offre. */
  function minOffre(prix, mise) { return prix > 0 ? Math.max(prix + 1, Math.ceil(prix * (100 + HAUSSE) / 100)) : mise; }
  Ae.minOffre = minOffre;
  function netVendeur(prix) { return Math.floor(prix * (100 - TAXE) / 100); }
  Ae.netVendeur = netVendeur;
  function depotDe(mise) { return Math.max(1, Math.ceil(mise * DEPOT / 100)); }
  Ae.depotDe = depotDe;
  Ae.miseMin = function (objet) { return Math.max(1, Math.ceil(O.valeur(objet) * PART_MISE_MIN)); };
  Ae.miseDefaut = function (objet) { return Math.max(Ae.miseMin(objet), Math.round(O.valeur(objet) * PART_MISE_DEFAUT)); };
  Ae.achatMin = function (mise) { return Math.ceil(mise * RATIO_ACHAT_MIN); };

  /** État du joueur (créé à la volée, toléré absent des anciennes sauvegardes). */
  function E() {
    var e = AG.etat; if (!e) return null;
    var x = e.encheres;
    if (!x || typeof x !== 'object') x = e.encheres = {};
    if (!Array.isArray(x.ventes)) x.ventes = [];
    if (!Array.isArray(x.offres)) x.offres = [];
    if (!Array.isArray(x.boite)) x.boite = [];
    if (!Array.isArray(x.journal)) x.journal = [];
    if (!Array.isArray(x.closes)) x.closes = [];
    if (!x.achetes || typeof x.achetes !== 'object' || Array.isArray(x.achetes)) x.achetes = {};
    if (typeof x.seq !== 'number') x.seq = 0;
    return x;
  }
  /** Horloge : ne recule jamais et ne se laisse pas rejouer (même règle que le jeu : voir AG.horloge ; un recul de l'heure de l'appareil ne rouvre aucune vente). */
  function maintenant() {
    var n = Ae._maintenant(), e = E();
    return e ? AG.horloge(e, n) : n;   // l'état des enchères porte sa propre dernière heure vue (`vu`, `dec`, `pardon`)
  }
  Ae.maintenant = maintenant;
  function journal(t, type, txt) {
    var e = E(); e.journal.unshift({ t: t, type: type, txt: txt });
    if (e.journal.length > MAX_JOURNAL) e.journal.length = MAX_JOURNAL;
  }
  function versBoite(entree) {
    var e = E(); e.boite.push(entree);
    if (e.boite.length > MAX_BOITE) {   // regroupe l'or le plus ancien pour ne jamais perdre une pièce
      var or = 0, rest = [];
      e.boite.forEach(function (x, i) { if (x.k === 'or' && i < e.boite.length - 100) or += x.montant; else rest.push(x); });
      if (or) rest.unshift({ k: 'or', montant: or, raison: 'rendu', nom: 'Divers', t: entree.t });
      e.boite = rest;
    }
  }
  function nomObjet(o) { return o.nom + (O.niveauForge(o) ? ' +' + O.niveauForge(o) : ''); }
  function fmt(n) { return U.fmt(n); }

  // ---------- vendeurs du jeu
  function botsListe() { try { var l = AG.social && AG.social.bots ? AG.social.bots() : null; if (l && l.length) return l; } catch (e) {} return null; }
  var NOMS_SECOURS = ['Garin', 'Aelis', 'Odon', 'Sibylle', 'Hugues', 'Flore'];
  function vendeurJeu(graine) {
    var l = botsListe();
    if (l) { var b = l[graine % l.length]; return { id: b.id, nom: b.nom }; }
    return { id: 'bot' + (graine % 6), nom: NOMS_SECOURS[graine % 6] };
  }

  // ---------- suites d'offres simulées
  function reponseJeu(m, C) {
    return function (prix, estSim, mise) {
      var mn = minOffre(prix, mise);
      if (m >= mn) return m;
      if (!estSim && prix > 0 && mn <= C) return mn;   // ils surenchérissent sur le joueur tant que leur plafond le permet
      return 0;
    };
  }
  var _cacheMarche = {}, _nCache = 0;
  function periodeMs(s) { return PERIODE[s % 5] * H; }
  function niveauRef() {
    var p = AG.perso(); if (!p) return 5;
    return Math.max(1, (p.tour && p.tour.max) | 0, (p.rang | 0) * 10 + 3);
  }
  function tranche() { return Math.max(1, Math.round(niveauRef() / 3)); }

  /** Vente des marchands : fonction pure de (slot, épisode, tranche de niveau). Les slots 0 à 15 ne dépendent pas du joueur. */
  function venteMarche(s, ep, b) {
    var cle = 'm:' + s + ':' + ep + ':' + b;
    if (_cacheMarche[cle]) return _cacheMarche[cle];
    var P = periodeMs(s), phase = U.hash('ph' + s) % P, debut = phase + ep * P;
    var rnd = U.rng(U.hash('mv|' + cle)), niv, ref = b * 3, g;
    if (s < N_GLOBAUX) niv = 1 + Math.floor(Math.pow(rnd(), 1.7) * 100);
    else if (rnd() < 0.7) { g = (rnd() + rnd() + rnd() - 1.5) * 2; niv = Math.round(ref + g * (2 + 0.15 * ref)); }
    else niv = 1 + Math.floor(rnd() * Math.max(30, ref * 2.5));
    niv = U.borner(niv, 1, 150);
    var x = rnd() * 100, q = x < 44 ? 0 : x < 73 ? 1 : x < 90 ? 2 : x < 98 ? 3 : 4;
    var objet = O.generer({ niv: niv, qualite: q, graine: U.hash(cle + '|o') });
    var V = O.valeur(objet);
    var part = 0.55 + 0.75 * (rnd() + rnd()) / 2;                       // 55 à 130 % de la valeur, le plus souvent autour de 90 %
    var T = Math.max(3, Math.round(V * part));
    var mise = Math.max(1, Math.round(Math.min(V * (0.25 + 0.25 * rnd()), T / 1.5)));
    var n = 3 + Math.floor(rnd() * 6), us = [], i, a = [mise];
    for (i = 0; i < n; i++) us.push(0.03 + 0.96 * Math.pow(rnd(), 0.4));   // les offres se concentrent en fin de vente
    us.sort(function (p, q2) { return p - q2; });
    for (i = 1; i < n; i++) a.push(Math.max(minOffre(a[i - 1], mise), Math.round(mise + (T - mise) * Math.pow(i / (n - 1), 0.85))));
    var F = a[n - 1], achat = rnd() < 0.5 ? Math.max(Ae.achatMin(mise), Math.round(F * (1.3 + 0.5 * rnd()))) : 0;
    var v = {
      cle: cle, src: 'jeu', vendeur: vendeurJeu(U.hash(cle + '|v')), objet: objet, valeur: V, mise: mise, achat: achat, debut: debut, fin: debut + P, duree: P, plafond: F,
      sim: a.map(function (m, k) { return { t: debut + us[k] * P, f: reponseJeu(m, F) }; })
    };
    if (_nCache++ > 800) { _cacheMarche = {}; _nCache = 0; }
    _cacheMarche[cle] = v; return v;
  }
  function venteDepuisCle(cle) {
    var m = /^m:(\d+):(-?\d+):(\d+)$/.exec(cle);
    if (!m) return null;
    var s = +m[1]; if (s < 0 || s >= N_MARCHE) return null;
    return venteMarche(s, +m[2], +m[3]);
  }
  /** Acheteurs simulés d'une vente de joueur : déterministes d'après l'identifiant de la vente. */
  function simJoueur(sale) {
    if (sale._sim) return sale._sim;
    var rnd = U.rng(U.hash('jv|' + sale.id)), V = sale.valeur, m = sale.mise / V, tir = sale.objet.tirage == null ? 50 : sale.objet.tirage, q = sale.objet.qualite;
    var C = V * (0.70 + 0.55 * rnd()) * (1 + (tir - 50) / 250) * (1 + 0.04 * q);
    var attrait = U.borner((1.05 - m) / 0.75, 0, 1.2) * (0.8 + 0.1 * q) * (0.7 + 0.6 * tir / 100);
    var nb = sale.mise >= C ? 0 : U.borner(Math.floor(attrait * 7 + rnd()), 0, 10), l = [];
    for (var k = 0; k < nb; k++) l.push({ u: 0.02 + 0.96 * Math.pow(rnd(), 0.7), c: C * (0.6 + 0.4 * rnd()), extra: 0.08 * rnd(), pa: rnd() });
    l.sort(function (a, b) { return a.u - b.u; });
    sale._sim = l.map(function (b) {
      var dur = sale.fin - sale.debut;
      return { t: sale.debut + b.u * dur, plafond: b.c, achat: sale.achat > 0 && sale.achat <= b.c && b.pa < 0.75,
        f: function (prix, estSim, mise) { var mn = minOffre(prix, mise); if (mn > b.c) return 0; return Math.max(mn, Math.min(Math.floor(b.c), Math.ceil(mn * (1 + b.extra)))); } };
    });
    return sale._sim;
  }

  /** Rejoue une vente jusqu'à l'instant t : fusionne les offres simulées et les offres réelles ({t, de, m, achat}), dans l'ordre du temps. */
  function rejouer(sale, sim, reels, t) {
    var evs = [], st = { prix: 0, meneur: null, n: 0, fin: sale.fin, vendu: false, histo: [], depasses: [] };
    sim.forEach(function (e) { evs.push({ k: 1, t: e.t, e: e }); });
    reels.forEach(function (r) { evs.push({ k: 0, t: Math.max(r.t, sale.debut), r: r }); });
    evs.sort(function (a, b) { return a.t - b.t || a.k - b.k || (a.k === 0 && a.r.de !== b.r.de ? (a.r.de < b.r.de ? -1 : 1) : 0); });
    function prendre(t0, de, m, fin) {
      if (st.meneur === 'moi' && de !== 'moi') st.depasses.push({ t: t0, par: de, m: m });
      st.prix = m; st.meneur = de; st.n++; st.histo.push({ t: t0, de: de, m: m });
      if (fin) { st.fin = t0; st.vendu = true; }
    }
    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i];
      if (ev.t > st.fin || ev.t > t) break;
      if (ev.k === 0) {
        var r = ev.r;
        if (r.de === st.meneur) continue;
        if (r.achat) { if (sale.achat > 0) prendre(ev.t, r.de, sale.achat, true); continue; }
        if (!(r.m >= minOffre(st.prix, sale.mise)) || (sale.achat > 0 && r.m >= sale.achat)) continue;
        prendre(ev.t, r.de, r.m, false);
      } else {
        var e = ev.e;
        if (e.achat && sale.achat > 0 && st.prix < sale.achat) { prendre(ev.t, 'sim', sale.achat, true); continue; }
        var m = e.f(st.prix, st.meneur === 'sim', sale.mise);
        if (sale.achat > 0 && m >= sale.achat) m = sale.achat - 1;
        if (m > 0 && m >= minOffre(st.prix, sale.mise)) prendre(ev.t, 'sim', m, false);
      }
    }
    return st;
  }

  // ---------- documents des autres joueurs (lus, non fiables)
  var _docs = {}, _docsT = 0, _chargement = null;
  var BORNE_EFFET = { mana_plus: 500, regen_pv: 300, ouverture: 10 };
  function nettoyerObjet(o) {
    if (!o || typeof o !== 'object' || O.SLOTS.indexOf(o.slot) < 0) return null;
    var niv = entier(o.niv, 1, 300, 0), q = entier(o.qualite, 0, 4, -1);
    if (!niv || q < 0) return null;
    var maxB = Math.max(6, O.totalRef(niv) * 0.2), bonus = {}, nb = 0, k, i;
    if (!o.bonus || typeof o.bonus !== 'object') return null;
    for (i = 0; i < STATS.length; i++) {
      k = STATS[i]; var v = Number(o.bonus[k]);
      if (v > 0 && isFinite(v)) { v = Math.floor(v); if (v > maxB) return null; bonus[k] = v; nb++; }
    }
    if (!nb) return null;
    var effets = [];
    if (Array.isArray(o.effets)) {
      if (o.effets.length > 2) return null;
      for (i = 0; i < o.effets.length; i++) {
        var e = o.effets[i], d = e && O.EFFETS[e.id], val = e ? Number(e.val) : NaN;
        if (!d || !isFinite(val) || val < 0 || val > (BORNE_EFFET[e.id] || 1)) return null;
        var x = { id: e.id, val: val };
        if (isFinite(Number(e.min)) && isFinite(Number(e.max)) && e.min <= e.max && e.max <= (BORNE_EFFET[e.id] || 1)) { x.min = Number(e.min); x.max = Number(e.max); }
        effets.push(x);
      }
    }
    var plage = null;
    if (o.plage && typeof o.plage === 'object') {
      plage = {};
      Object.keys(bonus).forEach(function (s) { var p = o.plage[s]; if (Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) && p[0] <= p[1] && p[1] <= maxB * 2) plage[s] = [Math.floor(p[0]), Math.floor(p[1])]; });
    }
    var requis = {};
    if (o.requis && typeof o.requis === 'object') STATS.forEach(function (s) { var r = entier(o.requis[s], 0, 100000, 0); if (r > 0) requis[s] = r; });
    var type = O.TYPES[o.type] && O.TYPES[o.type].slot === o.slot ? o.type : O.TYPES_PAR_SLOT[o.slot][0].type;
    var res = { id: chaine(o.id, 24) || ('o_' + U.hash(JSON.stringify(bonus) + niv).toString(36)), nom: chaine(o.nom, 60) || 'Objet', type: type, slot: o.slot, qualite: q,
      rang: entier(o.rang, 0, 8, O.rangDeNiv(niv)), niv: niv, forge: entier(o.forge, 0, O.NIV_MAX, 0), bonus: bonus, effets: effets, requis: requis,
      tirage: entier(o.tirage, 0, 100, 50), prix: entier(o.prix, 0, 1e9, 0) };
    if (plage) res.plage = plage;
    return O.completer(res);
  }
  function lireDoc(d) {
    if (!d || typeof d !== 'object') return null;
    var r = { nom: chaine(d.nom, 20) || 'Joueur', ventes: [], closes: [], offres: [] };
    if (Array.isArray(d.ventes)) d.ventes.slice(0, 8).forEach(function (v) {
      if (!v || typeof v !== 'object') return;
      var id = chaine(v.id, 40); if (!id || /[^A-Za-z0-9_\-]/.test(id)) return;
      var objet = nettoyerObjet(v.objet), debut = Number(v.debut), fin = Number(v.fin), mise = entier(v.mise, 1, 1e9, 0), achat = entier(v.achat, 0, 1e9, 0);
      if (!objet || !isFinite(debut) || !isFinite(fin) || !mise) return;
      var dur = fin - debut; if (DUREES.map(function (h) { return h * H; }).indexOf(dur) < 0) return;
      if (achat && achat < Ae.achatMin(mise)) return;
      r.ventes.push({ id: id, objet: objet, mise: mise, achat: achat, debut: debut, fin: fin });
    });
    if (Array.isArray(d.closes)) d.closes.slice(0, MAX_CLOSES).forEach(function (c) {
      if (!c || typeof c !== 'object') return;
      var id = chaine(c.id, 40); if (!id) return;
      r.closes.push({ id: id, gagnant: chaine(c.gagnant, 80), montant: entier(c.montant, 0, 1e9, 0), fin: Number(c.fin) || 0 });
    });
    if (Array.isArray(d.offres)) d.offres.slice(0, 40).forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var m = entier(o.montant, 1, 1e9, 0), t = Number(o.date);
      if (!m || !isFinite(t)) return;
      r.offres.push({ vendeur: chaine(o.vendeur, 80), vente: chaine(o.vente, 40), montant: m, date: t, achat: o.achat === true });
    });
    return r;
  }
  Ae._lireDoc = lireDoc; Ae._nettoyerObjet = nettoyerObjet;
  function bidsDocs(vendeurId, id) {
    var l = [];
    for (var uid in _docs) {
      if (uid === vendeurId) continue;
      _docs[uid].offres.forEach(function (o) { if (o.vendeur === vendeurId && o.vente === id) l.push({ t: o.date, de: uid, m: o.montant, achat: o.achat }); });
    }
    return l;
  }
  function bidsMoi(cle) {
    var o = trouverOffre(cle);
    return o ? o.hist.map(function (h) { return { t: h.t, de: 'moi', m: h.m, achat: !!h.achat }; }) : [];
  }
  function trouverOffre(cle) { var l = E().offres; for (var i = 0; i < l.length; i++) if (l[i].cle === cle) return l[i]; return null; }

  // ---------- ventes : construction et état
  function venteJoueurDoc(uid, v) {
    var d = _docs[uid];
    return { cle: 'j|' + uid + '|' + v.id, src: 'joueur', vendeur: { id: uid, nom: d ? d.nom : 'Joueur' }, id: v.id, objet: v.objet, valeur: O.valeur(v.objet), mise: v.mise, achat: v.achat, debut: v.debut, fin: v.fin, duree: v.fin - v.debut };
  }
  function venteMoi(v) {
    var p = AG.perso();
    return { cle: 'v|' + v.id, src: 'moi', vendeur: { id: S.uid || 'moi', nom: p ? p.nom : 'Moi' }, id: v.id, objet: v.objet, valeur: O.valeur(v.objet), mise: v.mise, achat: v.achat, debut: v.debut, fin: v.fin, duree: v.fin - v.debut, depot: v.depot };
  }
  function venteDepuisSnap(o) {
    var s = o.snap;
    return { cle: o.cle, src: o.src, vendeur: o.vendeur, id: o.venteId, objet: s.objet, valeur: s.valeur, mise: s.mise, achat: s.achat, debut: s.debut, fin: s.fin, duree: s.fin - s.debut };
  }
  function trouverVente(cle) {
    if (typeof cle !== 'string') return null;
    if (cle.charAt(0) === 'm') return venteDepuisCle(cle);
    var p = cle.split('|');
    if (p[0] === 'v') { var l = E().ventes; for (var i = 0; i < l.length; i++) if (l[i].id === p[1]) return venteMoi(l[i]); return null; }
    if (p[0] === 'j' && _docs[p[1]]) { var vs = _docs[p[1]].ventes; for (var j = 0; j < vs.length; j++) if (vs[j].id === p[2]) return venteJoueurDoc(p[1], vs[j]); }
    var o = trouverOffre(cle); if (o && o.snap) return venteDepuisSnap(o);
    return null;
  }
  function etatDe(sale, t) {
    var sim, reels;
    if (sale.src === 'jeu') { sim = sale.sim; reels = bidsMoi(sale.cle); }
    else if (sale.src === 'joueur') { sim = simJoueur(sale); reels = bidsDocs(sale.vendeur.id, sale.id).concat(bidsMoi(sale.cle)); }
    else { sim = simJoueur(sale); reels = bidsDocs(S.uid || '', sale.id); }
    return rejouer(sale, sim, reels, t);
  }
  /** Vue d'une vente à l'instant t, prête pour l'écran. */
  function vue(sale, t) {
    var st = etatDe(sale, t), o = sale.src === 'moi' ? null : trouverOffre(sale.cle);
    return {
      cle: sale.cle, src: sale.src, vendeur: sale.vendeur, objet: sale.objet, valeur: sale.valeur, mise: sale.mise, achat: sale.achat, debut: sale.debut, fin: st.fin, finPrevue: sale.fin,
      prix: st.prix, n: st.n, meneur: st.meneur, histo: st.histo, depasses: st.depasses, vendu: st.vendu, terminee: st.fin <= t,
      minimum: minOffre(st.prix, sale.mise), enTete: st.meneur === 'moi', monOffre: o ? { montant: o.montant, bloque: o.bloque, etat: o.etat } : null, depot: sale.depot,
      fermeture: sale.src === 'joueur' ? FERMETURE_JOUEUR : 0
    };
  }
  Ae.vue = function (cle) { var s = trouverVente(cle); return s ? vue(s, maintenant()) : null; };

  /** Toutes les ventes ouvertes : celles des marchands, mêlées à celles des autres joueurs (si la base les a livrées). */
  Ae.ventes = function () {
    if (!AG.etat) return [];
    var t = maintenant(), b = tranche(), l = [], s;
    for (s = 0; s < N_MARCHE; s++) {
      var P = periodeMs(s), phase = U.hash('ph' + s) % P, ep = Math.floor((t - phase) / P);
      var ck = 'm:' + s + ':' + ep + ':' + (s < N_GLOBAUX ? 0 : b);
      if (E().achetes[ck]) continue;
      l.push(vue(venteMarche(s, ep, s < N_GLOBAUX ? 0 : b), t));
    }
    for (var uid in _docs) {
      var d = _docs[uid], clos = {};
      d.closes.forEach(function (c) { clos[c.id] = 1; });
      d.ventes.forEach(function (v) {
        if (clos[v.id] || v.fin <= t) return;
        var x = vue(venteJoueurDoc(uid, v), t);
        if (!x.terminee) l.push(x);
      });
    }
    return l.filter(function (x) { return !x.terminee; });
  };
  Ae.statutBase = function () { return S.nuage === 'actif' && _docsT ? 'joueurs' : 'marchands'; };
  Ae.nbVentesJoueurs = function () { var n = 0; for (var u in _docs) n += _docs[u].ventes.length; return n; };

  // ---------- opérations du joueur
  function ok(extra) { var r = { ok: true }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function non(raison) { return { ok: false, raison: raison }; }
  function aRecuperer() {
    var e = E(), or = 0, ob = 0; e.boite.forEach(function (x) { if (x.k === 'or') or += x.montant; else ob++; });
    return { or: or, objets: ob, n: e.boite.length };
  }
  Ae.aRecuperer = aRecuperer;
  Ae.nbARecuperer = function () { return AG.etat ? E().boite.length : 0; };
  Ae.boite = function () { return E().boite.slice(); };
  Ae.journal = function () { return E().journal.slice(); };
  Ae.bloque = function () { var s = 0; E().offres.forEach(function (o) { s += o.bloque || 0; }); return s; };
  /** Contrôle de conservation : or libre + or bloqué dans les offres + or à récupérer. */
  Ae.audit = function () { var a = aRecuperer(); return { libre: AG.etat.or, bloque: Ae.bloque(), boite: a.or, total: AG.etat.or + Ae.bloque() + a.or }; };

  /** Mise en vente d'un objet du coffre. o : { mise, achat (0 = aucun), duree (2, 8 ou 24 heures) }. */
  Ae.mettreEnVente = function (objet, o) {
    var e = E(), t = maintenant();
    if (!e || !AG.etat) return non('Jeu indisponible.');
    var i = AG.etat.coffre.indexOf(objet);
    if (i < 0) return non('Cet objet n\'est plus dans ton coffre.');
    if (e.ventes.length >= MAX_VENTES) return non('Tu as déjà ' + MAX_VENTES + ' ventes en cours.');
    var h = Number(o && o.duree); if (DUREES.indexOf(h) < 0) return non('Durée invalide.');
    var mise = Math.floor(Number(o && o.mise)), achat = Math.floor(Number(o && o.achat)) || 0;
    if (!isFinite(mise) || mise < 1) return non('Mise de départ invalide.');
    O.completer(objet);
    var mn = Ae.miseMin(objet);
    if (mise < mn) return non('La mise de départ doit valoir au moins ' + fmt(mn) + ' (20 % de la valeur estimée).');
    if (mise > 1e9) return non('Mise trop élevée.');
    if (achat) {
      if (!isFinite(achat) || achat < Ae.achatMin(mise)) return non('Le prix d\'achat immédiat doit valoir au moins ' + fmt(Ae.achatMin(mise)) + '.');
      if (achat > 1e9) return non('Prix trop élevé.');
    }
    var depot = depotDe(mise);
    if (AG.etat.or < depot) return non('Il te manque ' + fmt(depot - AG.etat.or) + ' pièces d\'or pour le dépôt de ' + fmt(depot) + '.');
    AG.etat.coffre.splice(i, 1);
    AG.etat.or -= depot;
    var id = 'v' + t.toString(36) + (e.seq++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var v = { id: id, objet: objet, mise: mise, achat: achat, debut: t, fin: t + h * H, duree: h, depot: depot, pub: false };
    e.ventes.push(v);
    journal(t, 'mise', nomObjet(objet) + ' mis en vente à partir de ' + fmt(mise) + ' (dépôt ' + fmt(depot) + ').');
    AG.sauver(); Ae.publier();
    return ok({ vente: v });
  };
  /** Retrait d'une vente : possible tant qu'il n'y a aucune offre ; le dépôt n'est pas rendu. */
  Ae.retirer = function (id) {
    var e = E(), t = maintenant(), idx = -1;
    e.ventes.forEach(function (v, i) { if (v.id === id) idx = i; });
    if (idx < 0) return non('Cette vente n\'existe plus.');
    var v = e.ventes[idx], st = etatDe(venteMoi(v), t);
    if (st.fin <= t) return non('La vente est terminée : elle va être réglée.');
    if (st.n > 0) return non('Des offres ont été faites : la vente ne peut plus être retirée.');
    e.ventes.splice(idx, 1);
    AG.etat.coffre.push(O.completer(v.objet));
    journal(t, 'retrait', nomObjet(v.objet) + ' retiré de la vente (dépôt perdu).');
    AG.sauver(); Ae.publier();
    return ok();
  };

  function ajouterOffre(sale, t, m, achat) {
    var e = E(), o = trouverOffre(sale.cle);
    if (!o) {
      o = { cle: sale.cle, src: sale.src, venteId: sale.id, vendeur: sale.vendeur, bloque: 0, montant: 0, hist: [], etat: 'tete',
        snap: { objet: JSON.parse(JSON.stringify(sale.objet)), valeur: sale.valeur, mise: sale.mise, achat: sale.achat, debut: sale.debut, fin: sale.fin } };
      e.offres.push(o);
    }
    o.hist.push({ t: t, m: m, achat: !!achat }); if (o.hist.length > 12) o.hist.splice(1, o.hist.length - 12);
    o.montant = m; o.bloque = m; o.etat = 'tete';
    return o;
  }
  /** Surenchère (ou achat immédiat si `achat`). */
  Ae.encherir = function (cle, montant, achat) {
    var e = E(), t = maintenant();
    var sale = trouverVente(cle);
    if (!sale || sale.src === 'moi') return non(sale ? 'Tu ne peux pas enchérir sur tes propres ventes.' : 'Cette vente n\'existe plus.');
    var st = etatDe(sale, t);
    if (st.fin <= t || st.vendu || (sale.src === 'jeu' && e.achetes[cle])) return non('Cette vente est terminée.');
    if (st.meneur === 'moi') return non('Tu es déjà en tête.');
    var cout;
    if (achat) {
      if (!(sale.achat > 0)) return non('Pas d\'achat immédiat sur cette vente.');
      cout = sale.achat;
    } else {
      cout = Math.floor(Number(montant));
      if (!isFinite(cout) || cout < 1) return non('Offre invalide.');
      var mn = minOffre(st.prix, sale.mise);
      if (cout < mn) return non('L\'offre minimale est de ' + fmt(mn) + '.');
      if (sale.achat > 0 && cout >= sale.achat) return non('À ce prix, utilise l\'achat immédiat (' + fmt(sale.achat) + ').');
      if (cout > 1e9) return non('Offre trop élevée.');
    }
    if (sale.src === 'joueur' && !achat && sale.fin - t < FERMETURE_JOUEUR) return non('Les offres sur les ventes de joueurs ferment une minute avant la fin.');
    if (sale.src === 'joueur' && S.nuage !== 'actif') return non('La base partagée est indisponible.');
    var ancien = trouverOffre(cle);
    if (ancien && ancien.bloque > 0) return non('Tu as déjà une offre en cours sur cette vente.');
    if (AG.etat.or < cout) {
      var a = aRecuperer();
      return non('Il te manque ' + fmt(cout - AG.etat.or) + ' pièces d\'or.' + (a.or > 0 ? ' ' + fmt(a.or) + ' t\'attendent dans « À récupérer ».' : ''));
    }
    // opération atomique
    AG.etat.or -= cout;
    if (sale.src === 'jeu' && achat) {
      // achat immédiat chez un marchand : l'objet arrive tout de suite dans le coffre
      var obj = O.completer(JSON.parse(JSON.stringify(sale.objet)));
      AG.etat.coffre.push(obj);
      e.achetes[cle] = sale.fin;
      if (ancien) e.offres.splice(e.offres.indexOf(ancien), 1);
      journal(t, 'gagne', nomObjet(obj) + ' acheté tout de suite pour ' + fmt(cout) + '.');
      AG.sauver();
      return ok({ objet: obj, immediat: true, prix: cout });
    }
    var o = ajouterOffre(sale, t, cout, !!achat);
    if (sale.src === 'joueur') {
      journal(t, 'offre', (achat ? 'Achat immédiat demandé' : 'Offre de ' + fmt(cout)) + ' sur ' + nomObjet(sale.objet) + ' (' + sale.vendeur.nom + ').');
      Ae.publier();
    } else journal(t, 'offre', 'Offre de ' + fmt(cout) + ' sur ' + nomObjet(sale.objet) + '.');
    AG.sauver();
    return ok({ offre: o, prix: cout });
  };
  Ae.acheterMaintenant = function (cle) { return Ae.encherir(cle, 0, true); };

  /** Mes ventes en cours, avec l'état à l'instant courant. */
  Ae.mesVentes = function () {
    var t = maintenant();
    return E().ventes.map(function (v) { var x = vue(venteMoi(v), t); x.vente = v; x.retirable = x.n === 0 && !x.terminee; return x; });
  };
  /** Mes offres (en tête, dépassées, en attente de règlement). */
  Ae.mesOffres = function () {
    var t = maintenant();
    return E().offres.map(function (o) {
      var sale = (o.src === 'jeu' ? venteDepuisCle(o.cle) : null) || (o.src === 'joueur' ? trouverVente(o.cle) : null) || venteDepuisSnap(o);
      var x = vue(sale, t); x.offre = o; x.etat = x.terminee && o.etat === 'tete' ? 'attente' : o.etat;
      if (o.etat === 'tete' && x.meneur !== 'moi' && !x.terminee) x.etat = 'depasse';
      return x;
    }).sort(function (a, b) { return (a.etat === 'depasse' ? 0 : 1) - (b.etat === 'depasse' ? 0 : 1) || a.fin - b.fin; });
  };

  /** Récupère tout : objets dans le coffre, or dans la bourse. Idempotent (un double appui ne fait rien de plus). */
  Ae.recuperer = function () {
    var e = E(), t = maintenant(), b = e.boite;
    if (!b.length) return { or: 0, objets: 0 };
    e.boite = [];
    var or = 0, n = 0;
    b.forEach(function (x) {
      if (x.k === 'or') or += x.montant;
      else { AG.etat.coffre.push(O.completer(x.objet)); n++; }
    });
    AG.etat.or += or;
    journal(t, 'recup', 'Récupéré : ' + (or ? fmt(or) + ' pièces d\'or' : '') + (or && n ? ' et ' : '') + (n ? n + ' objet' + (n > 1 ? 's' : '') : '') + '.');
    AG.sauver();
    return { or: or, objets: n };
  };

  // ---------- règlement
  /** Règle les ventes et offres échues. Renvoie la liste des événements notables [{type, txt}]. Idempotent. */
  Ae.regler = function () {
    var e = AG.etat && E(); if (!e) return [];
    var t = maintenant(), evts = [], change = false, besoinDocs = false;
    function note(type, txt, tt) { journal(tt || t, type, txt); evts.push({ type: type, txt: txt }); change = true; }

    // 1. mes ventes
    e.ventes.slice().forEach(function (v) {
      var st = etatDe(venteMoi(v), t);
      if (st.fin > t) return;
      if (v.pub && S.nuage === 'attente') return;
      if (v.pub && S.nuage === 'actif' && !(_docsT >= st.fin + GRACE && t >= st.fin + GRACE)) { besoinDocs = true; return; }
      e.ventes.splice(e.ventes.indexOf(v), 1);
      var gagnant = '';
      if (st.meneur == null) {
        AG.etat.coffre.push(O.completer(v.objet));
        note('invendu', nomObjet(v.objet) + ' n\'a pas trouvé preneur : il revient dans ton coffre.', st.fin);
      } else {
        gagnant = st.meneur === 'sim' ? 'jeu' : st.meneur;
        var net = netVendeur(st.prix);
        versBoite({ k: 'or', montant: net, raison: 'vente', nom: nomObjet(v.objet), t: st.fin });
        note('vendu', nomObjet(v.objet) + ' adjugé ' + fmt(st.prix) + ' (taxe ' + TAXE + ' % : tu reçois ' + fmt(net) + ').', st.fin);
      }
      if (v.pub) { e.closes.unshift({ id: v.id, gagnant: gagnant, montant: st.meneur ? st.prix : 0, fin: st.fin }); }
      change = true;
    });
    for (var ka in e.achetes) if (e.achetes[ka] <= t) delete e.achetes[ka];
    e.closes = e.closes.filter(function (c) { return t - (c.fin || 0) < 30 * JOUR; }).slice(0, MAX_CLOSES);

    // 2. mes offres
    e.offres.slice().forEach(function (o) {
      if (o.src === 'jeu') reglerOffreJeu(o);
      else reglerOffreJoueur(o);
    });
    function retirerOffre(o) { var i = e.offres.indexOf(o); if (i >= 0) e.offres.splice(i, 1); change = true; }
    function rendre(o, motif) {
      if (o.bloque > 0) versBoite({ k: 'or', montant: o.bloque, raison: 'rendu', nom: nomObjet(o.snap.objet), t: t });
      o.bloque = 0; change = true;
    }
    function gagner(o, prix) {
      var d = o.bloque - prix;
      versBoite({ k: 'objet', objet: JSON.parse(JSON.stringify(o.snap.objet)), de: o.vendeur.nom, t: t });
      if (d > 0) versBoite({ k: 'or', montant: d, raison: 'rendu', nom: nomObjet(o.snap.objet), t: t });
      o.bloque = 0;
      note('gagne', 'Tu remportes ' + nomObjet(o.snap.objet) + ' pour ' + fmt(prix) + ' : il t\'attend dans « À récupérer ».');
      retirerOffre(o);
    }
    function reglerOffreJeu(o) {
      var sale = venteDepuisCle(o.cle) || venteDepuisSnap(o), st = etatDe(sale, t);
      if (o.etat === 'tete') {
        if (st.meneur !== 'moi') {
          var d = st.depasses.length ? st.depasses[st.depasses.length - 1] : null;
          rendre(o); o.etat = 'depasse';
          note('depasse', 'Tu es dépassé sur ' + nomObjet(sale.objet) + ' (' + fmt(d ? d.m : st.prix) + ') : ton or t\'est rendu dans « À récupérer ».', d ? d.t : t);
          if (st.fin <= t) retirerOffre(o);
        } else if (st.fin <= t) gagner(o, o.montant);
      } else if (st.fin <= t) retirerOffre(o);
    }
    function reglerOffreJoueur(o) {
      var uid = o.vendeur.id, doc = _docs[uid], derniere = o.hist[o.hist.length - 1].t;
      if (S.nuage !== 'actif' || !_docsT) return;
      if (!doc) { if (t - o.snap.fin > 7 * JOUR && _docsT > o.snap.fin + 7 * JOUR) { rendre(o); note('perdu', 'Le vendeur a disparu : ton or t\'est rendu.'); retirerOffre(o); } return; }
      var cl = null, i; for (i = 0; i < doc.closes.length; i++) if (doc.closes[i].id === o.venteId) cl = doc.closes[i];
      if (cl) {
        if (cl.gagnant === S.uid && o.bloque > 0 && o.etat === 'tete') gagner(o, cl.montant > 0 && cl.montant <= o.bloque ? cl.montant : o.bloque);
        else { var avait = o.bloque > 0; rendre(o); note('perdu', nomObjet(o.snap.objet) + ' a été adjugé à un autre acheteur.' + (avait ? ' Ton or t\'est rendu.' : '')); retirerOffre(o); }
        return;
      }
      var vt = null; for (i = 0; i < doc.ventes.length; i++) if (doc.ventes[i].id === o.venteId) vt = doc.ventes[i];
      if (!vt) {
        if (_docsT >= derniere + GRACE && t >= derniere + GRACE) { var b = o.bloque > 0; rendre(o); note('perdu', 'La vente de ' + nomObjet(o.snap.objet) + ' a été retirée.' + (b ? ' Ton or t\'est rendu.' : '')); retirerOffre(o); }
        return;
      }
      var sale = venteJoueurDoc(uid, vt), st = etatDe(sale, t);
      if (o.etat === 'tete') {
        if (st.meneur !== 'moi') {
          var d = st.depasses.length ? st.depasses[st.depasses.length - 1] : null;
          rendre(o); o.etat = 'depasse';
          note('depasse', 'Tu es dépassé sur ' + nomObjet(sale.objet) + (d ? ' (' + fmt(d.m) + ')' : '') + ' : ton or t\'est rendu dans « À récupérer ».', d ? d.t : t);
          if (st.fin <= t) retirerOffre(o);
        } else if (st.fin + SECOURS <= t && _docsT >= st.fin + SECOURS) gagner(o, o.montant);   // le vendeur n'a pas réglé : l'acheteur règle seul
      } else if (st.fin <= t) retirerOffre(o);
    }

    if (change) AG.sauver();
    if (besoinDocs && S.nuage === 'actif') Ae.charger(true).then(function () { if (Ae.regler().length && Ae.surEvenements) Ae.surEvenements(); }, function () {});
    if (change) Ae.publier();
    return evts;
  };

  // ---------- base partagée
  Ae.publier = function () {
    if (S.nuage !== 'actif' || !AG.etat || !S.uid) return Promise.resolve(false);
    var e = E(), p = AG.perso();
    var doc = {
      v: 1, nom: p ? String(p.nom).slice(0, 20) : 'Joueur', maj: maintenant(),
      ventes: e.ventes.map(function (v) { return { id: v.id, objet: JSON.parse(JSON.stringify(v.objet)), mise: v.mise, achat: v.achat, debut: v.debut, fin: v.fin }; }),
      closes: e.closes.slice(0, MAX_CLOSES),
      offres: e.offres.filter(function (o) { return o.src === 'joueur' && o.bloque > 0; }).map(function (o) {
        var h = o.hist[o.hist.length - 1]; return { vendeur: o.vendeur.id, vente: o.venteId, montant: o.montant, date: h.t, achat: !!h.achat };
      })
    };
    var vide = !doc.ventes.length && !doc.closes.length && !doc.offres.length;
    if (vide && !e.aPublie) return Promise.resolve(false);
    e.aPublie = !vide;
    e.ventes.forEach(function (v) { v.pub = true; });
    return S.publier('encheres', doc);
  };
  /** Lit les documents des autres joueurs (au plus toutes les 45 s sauf `force`). */
  Ae.charger = function (force) {
    if (S.nuage !== 'actif') return Promise.resolve(false);
    if (_chargement) return _chargement;
    if (!force && _docsT && Ae._maintenant() - _docsT < 45000) return Promise.resolve(true);
    _chargement = S.lister('encheres', 300).then(function (liste) {
      var m = {};
      (liste || []).forEach(function (d) { if (!d || d.id === S.uid || typeof d.id !== 'string') return; var x = lireDoc(d); if (x) m[d.id] = x; });
      _docs = m; _docsT = Ae._maintenant(); _chargement = null; return true;
    }, function () { _chargement = null; return false; });
    return _chargement;
  };
  Ae.surConnexion = function () {
    if (!AG.etat) return;
    Ae.regler();
    Ae.charger(true).then(function () { Ae.regler(); Ae.publier(); });
  };
  /** Aide aux essais : état final d'une vente de joueur sans autre offre que celles des acheteurs simulés. */
  Ae._essaiVente = function (objet, mise, achat, heures, id) {
    var sale = { cle: 'v|' + id, src: 'moi', id: id, objet: objet, valeur: O.valeur(objet), mise: mise, achat: achat, debut: 0, fin: heures * H };
    return rejouer(sale, simJoueur(sale), [], heures * H + 1);
  };
  Ae._reset = function () { _docs = {}; _docsT = 0; _chargement = null; _cacheMarche = {}; _nCache = 0; };
  Ae._docs = function () { return _docs; };

  // ---------- accroches (dans ce fichier seulement)
  var So = AG.social;
  if (So && typeof So.surConnexion === 'function') {
    var ancienne = So.surConnexion;
    So.surConnexion = function () { try { ancienne.apply(So, arguments); } catch (x) {} try { Ae.surConnexion(); } catch (x) {} };
  }
  if (typeof document !== 'undefined') {
    setInterval(function () {
      if (!AG.etat || !AG.etat.persos || !AG.etat.persos.length) return;
      try {
        if (S.nuage === 'actif') Ae.charger(false);
        var ev = Ae.regler();
        if (ev.length) {
          if (AG.ui && AG.ui.toast) AG.ui.toast(ev[0].txt);
          if (AG.son && ev.some(function (x) { return x.type === 'gagne' || x.type === 'vendu'; })) AG.son.jouer('coup');
          if (Ae.surEvenements) Ae.surEvenements(ev);
        }
      } catch (x) { if (window.console) console.error(x); }
    }, 30000);
  }
})();
