/* Simulation jour par jour d'un joueur d'Aguerri avec les vraies règles (R.*, AG.tour, AG.social, AG.encheres) et une horloge injectée.
   Hypothèses (voir revue/gestion.md) : durées d'action, résultats de mini-jeux tirés d'une loi normale, politique d'achat simple. */
'use strict';
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, U = X.U, L = X.L, ST = X.ST;
var Ae = AG.encheres, So = AG.social, horloge = L.horloge, H = 3600000;

// ---------- durées d'action (secondes de jeu réel) : hypothèses
var DUREE = { seance: 85, combat: 30, arene: 35, guilde: 40, manche_epreuve: 85, reveil: 10, coucher: 8, quetes: 15, boutique: 25, objet: 8, enchere: 25 };

var PROFILS = {
  occasionnel: {
    visites: [{ h: 19, m: 0, budget: 600 }], guilde: true, boss: false, guerre: false, arene: 'quete', areneJour: 0, farm: true, tentatives: 2, reserve: 150,
    siesteJour: false, encheres: false, vendre: 'pnj', optim: false, depense: 'simple', seuilPart: 0.5, sessionsMax: 99
  },
  regulier: {
    visites: [{ h: 7, m: 30, budget: 600 }, { h: 12, m: 30, budget: 600 }, { h: 19, m: 30, budget: 600 }], guilde: true, boss: true, guerre: false, arene: 'quete+', areneJour: 2, farm: true, tentatives: 3, reserve: 200,
    siesteJour: false, encheres: false, vendre: 'pnj', optim: false, depense: 'simple', seuilPart: 0.25, sessionsMax: 99
  },
  regulier4: {
    visites: [{ h: 7, m: 30, budget: 600 }, { h: 12, m: 0, budget: 600 }, { h: 16, m: 30, budget: 600 }, { h: 20, m: 30, budget: 600 }], guilde: true, boss: true, guerre: false, arene: 'quete+', areneJour: 2, farm: true, tentatives: 3, reserve: 200,
    siesteJour: false, encheres: false, vendre: 'pnj', optim: false, depense: 'simple', seuilPart: 0.25, sessionsMax: 99
  },
  acharne: {
    visites: [{ h: 6, m: 45, budget: 900 }, { h: 9, m: 30, budget: 900 }, { h: 12, m: 30, budget: 900 }, { h: 15, m: 30, budget: 900 }, { h: 18, m: 30, budget: 900 }, { h: 21, m: 30, budget: 900 }],
    guilde: true, boss: true, guerre: true, arene: 'plein', areneJour: 4, farm: true, tentatives: 4, reserve: 0,
    siesteJour: true, encheres: true, vendre: 'encheres', optim: true, depense: 'optim', seuilPart: 0.25, sessionsMax: 99
  }
};

function mulberry(a) { return X.mulberry(a); }

function run(cfg) {
  var prof = JSON.parse(JSON.stringify(PROFILS[cfg.profil]));
  if (cfg.surcharge) for (var k in cfg.surcharge) prof[k] = cfg.surcharge[k];
  if (cfg.regen && AG.REGEN) { AG.REGEN.parHeure = cfg.regen[0]; AG.REGEN.plafond = cfg.regen[1]; }
  var rnd = mulberry(cfg.seed || 1), rnd2 = mulberry((cfg.seed || 1) * 7919 + 13);
  Math.random = rnd2;
  var jours = cfg.jours || 60, mu = cfg.mu, sd = cfg.sd || 2, appr = cfg.apprentissage || 0;
  horloge.t = L.T0;
  AG.etat = AG.nouvelEtat(); AG.etat.graine = Math.floor(rnd() * 1e9) >>> 0;
  Ae._reset();
  var p = R.creerPerso({ nom: 'Sim', race: cfg.race || 'humain', sexe: 'f', cls: cfg.cls || 'guerrier' });
  var S = { p: p, prof: prof, rnd: rnd, mu: mu, sd: sd, cumul: { src: {}, puits: {}, butins: 0, equipes: 0, vendusPnj: 0, mis_enchere: 0, tempsTotal: 0, rangJour: [], etageJour: {}, seances: 0, combatsTour: 0, combatsArene: 0, victTour: 0 }, echecs: {}, jours: [], dernierRang: 0, journalRang: [], premiereFois: {} };
  S.jour = null; S.orig = {}; S.porte = {};

  function skill() { var m = mu + Math.min(appr * (S.numJour || 0), 3); return Math.max(0, Math.min(20, Math.round(m + sd * X.normal(rnd)))); }
  function tag(table, label, d) { if (!d) return; var tb = S.jour[table]; tb[label] = (tb[label] || 0) + d; S.cumul[table === 'src' ? 'src' : 'puits'][label] = (S.cumul[table === 'src' ? 'src' : 'puits'][label] || 0) + d; }
  function flux(label, fn) { var a = AG.etat.or, r = fn(); var d = AG.etat.or - a; if (d > 0) tag('src', label, d); else if (d < 0) tag('puits', label, -d); return r; }
  function temps(sec) { S.jour.temps += sec; S.visite.t += sec; }
  function reste() { return S.visite.budget - S.visite.t; }
  function seed() { return Math.floor(rnd() * 2147483647); }

  // ---------- équipement
  function scoreObjet(o) {
    var b = O.bonus(o), s = 0; ST.forEach(function (k) { s += b[k] || 0; });
    s += (o.effets || []).length * 0.012 * R.total(p);
    return s;
  }
  function gererEquipement() {
    O.SLOTS.forEach(function (slot) {
      var cur = p.equip[slot], best = cur, sc = cur ? scoreObjet(cur) : -1;
      AG.etat.coffre.forEach(function (o) {
        if (o.slot !== slot) return; O.completer(o);
        if (!O.peutPorter(o, p).ok) return;
        var s = scoreObjet(o); if (s > sc * 1.03 + 0.01) { best = o; sc = s; }
      });
      if (best !== cur) { R.equiper(p, best); S.porte[best.id] = true; S.cumul.equipes++; temps(DUREE.objet); }
    });
  }
  /** Objets du coffre qui ne serviront pas : tout ce qui n'est pas meilleur que le porté dans son emplacement, ou non portable. */
  function inutiles() {
    var l = [];
    AG.etat.coffre.forEach(function (o) {
      O.completer(o);
      var cur = p.equip[o.slot];
      var ok = O.peutPorter(o, p).ok && (!cur || scoreObjet(o) > scoreObjet(cur) * 1.03);
      // objet d'un rang supérieur qu'on pourra porter plus tard : gardé si rang <= rang+1 et meilleur
      var futur = o.rang === p.rang + 1 && (!cur || scoreObjet(o) > scoreObjet(cur) * 1.3);
      if (!ok && !futur) l.push(o);
    });
    return l;
  }
  /** Un objet inutile : démantelé s'il manque des fragments pour forger les objets portés (deux niveaux d'avance), vendu sinon. */
  function sortir(o) {
    if (R.demanteler && prof.demanteler !== false) {
      var besoin = 0; O.SLOTS.forEach(function (sl) { var x = p.equip[sl]; if (x) { var f = O.fragmentsForge(x); if (f != null) besoin += 2 * f; } });
      if (R.fragments() < besoin && R.demanteler(o)) { S.cumul.demantelements = (S.cumul.demantelements || 0) + 1; temps(2); return; }
    }
    var og = S.orig[o.id] || 'autre', gv = flux('vente boutique', function () { return R.vendre(o); }); S.cumul.vendusPnj++; temps(3);
    var vo = S.cumul.venteOrigine = S.cumul.venteOrigine || {}; vo[og] = vo[og] || { n: 0, or: 0 }; vo[og].n++; vo[og].or += gv || 0;
  }
  function vendreInutiles() {
    var l = inutiles();
    if (prof.vendre === 'pnj') {
      if (l.length < 6) return;   // le joueur vide son coffre quand il déborde
      l.forEach(sortir);
    } else {
      // acharné : enchères pour les objets qui valent la peine (valeur >= 150), boutique pour le reste
      l.sort(function (a, b) { return O.valeur(b) - O.valeur(a); });
      l.forEach(function (o) {
        var v = O.valeur(o), vend = Ae && Ae.mesVentes ? Ae.mesVentes().length : 6;
        if (v >= 150 && vend < 6) {
          var mise = Math.max(Ae.miseMin(o), Math.round(v * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(v));
          var r = flux('enchères (dépôts)', function () { return Ae.mettreEnVente(o, { mise: mise, achat: achat, duree: 8 }); });
          if (r.ok) { S.cumul.mis_enchere++; temps(DUREE.enchere); return; }
        }
        sortir(o);
      });
    }
  }

  // ---------- compétences et dépenses
  var AVANT_SIM = !!process.env.AVANT;
  function majConfig() { p.comps.equipees = R.configDefaut(p); }
  function valeurComp(niv) { return 0.0160 * R.total(p) / Math.max(1, p.comps.equipees.length); }   // points équivalents d'un niveau d'un sort (voir exp_or.js)
  var PARTQ = [0.08, 0.12, 0.16, 0.21, 0.25], NEFF = [0, 0, 1, 1, 2];
  function scoreMoyenPorte() { var s = 0; O.SLOTS.forEach(function (k) { s += p.equip[k] ? scoreObjet(p.equip[k]) : 0; }); return s / 7; }
  function candidats(or, riche) {
    var cand = [];
    p.comps.equipees.forEach(function (c) {
      var n = R.nivComp(p, c.id), cout = AG.competences.coutAmelioration(c.id, n);
      if (cout != null && cout <= or) cand.push({ type: 'comp', id: c.id, cout: cout, val: valeurComp(n) * (n >= 10 ? 0.5 : 1), label: 'sorts' });
    });
    R.boutique(p).forEach(function (o) {
      if (o.prix > or) return; O.completer(o);
      if (!O.peutPorter(o, p).ok) return;
      var cur = p.equip[o.slot], gain = scoreObjet(o) - (cur ? scoreObjet(cur) : 0);
      if (gain > 0) cand.push({ type: 'achat', o: o, cout: o.prix, val: gain, label: 'boutique' });
    });
    R.objetsPortes(p).forEach(function (o) {
      var c = O.coutForge(o); if (c == null || c > or) return;
      if (O.fragmentsForge && O.fragmentsForge(o) > (R.fragments ? R.fragments() : 0)) return;
      var b0 = O.bonus(o), s0 = 0; ST.forEach(function (k) { s0 += b0[k] || 0; });
      o.forge = (o.forge || 0) + 1; var b1 = O.bonus(o), s1 = 0; ST.forEach(function (k) { s1 += b1[k] || 0; }); o.forge--;
      cand.push({ type: 'forge', o: o, cout: c, val: s1 - s0, label: 'forge' });
    });
    if (O.relancer && !AVANT_SIM) R.objetsPortes(p).forEach(function (o) {
      var c = O.coutRelance(o); if (c == null || c > or) return;
      var b = O.bonus(o), s0 = 0; ST.forEach(function (k) { s0 += b[k] || 0; });
      var marge = Math.max(0, (100 - (o.tirage == null ? 50 : o.tirage)) / 100);   // part restante du tirage : espérance d'un meilleur tirage, environ 40 % de la marge
      cand.push({ type: 'relance', o: o, cout: c, val: s0 * marge * 0.25, label: 'forge (relance)' });
    });
    if (prof.mystere !== false) {
      var lim = R.limitesMystere(p), moy = scoreMoyenPorte();
      for (var q = 0; q <= lim.qualiteMax; q++) {
        var niv = lim.nivMax, pr = R.prixMystere(p, niv, q);
        if (pr > or) continue;
        var pts = PARTQ[q] * O.totalRef(niv) / 7 + NEFF[q] * 0.012 * R.total(p), gain = pts * 0.97 * 0.8 - moy * 0.55;   // 80 % de la valeur annoncée ; seul ce qui améliore l'emplacement compte
        if (gain > 0) cand.push({ type: 'mystere', niv: niv, q: q, cout: pr, val: gain, label: 'objets mystère' });
      }
    }
    return cand.filter(function (c) { return c.val > 0 && ((c.type !== 'forge' && c.type !== 'relance') || c.val / c.cout * 1000 >= (cfg.seuilForge != null ? cfg.seuilForge : 3.0)); });
  }
  function acheter(best) {
    if (best.type === 'comp') { flux(best.label, function () { R.ameliorerComp(p, best.id); }); temps(4); }
    else if (best.type === 'achat') { S.orig[best.o.id] = 'boutique'; S.cumul.achatsRang = S.cumul.achatsRang || {}; var ar = S.cumul.achatsRang[p.rang] = S.cumul.achatsRang[p.rang] || { n: 0, or: 0 }; ar.n++; ar.or += best.o.prix; flux(best.label, function () { R.acheter(best.o); }); temps(DUREE.boutique * 0.2); gererEquipement(); }
    else if (best.type === 'mystere') { var r = flux(best.label, function () { return R.acheterMystere(p, best.niv, best.q); }); if (r && r.ok) { S.orig[r.objet.id] = 'mystere'; S.cumul.mysteres = (S.cumul.mysteres || 0) + 1; temps(12); gererEquipement(); } else return false; }
    else if (best.type === 'relance') { var rr = flux(best.label, function () { return R.relancer(best.o); }); temps(4); if (!rr || !rr.ok) return false; S.cumul.relances = (S.cumul.relances || 0) + 1; }
    else { var okf = flux(best.label, function () { return R.forger(best.o); }); temps(5); if (okf) { S.cumul.forges = (S.cumul.forges || 0) + 1; if (!best.repli) S.cumul.forgesRentables = (S.cumul.forgesRentables || 0) + 1; } else return false; }
    return true;
  }
  function depenser() {
    if (prof.depense === 'rien') return;
    var guard = 0, thr = cfg.seuilRent != null ? cfg.seuilRent : 1.0;
    while (guard++ < 60) {
      var or = AG.etat.or, cand = candidats(or), best;
      if (!cand.length) break;
      cand.sort(function (a, b) { return b.val / b.cout - a.val / a.cout; });
      best = cand[0];
      if (best.val / best.cout * 1000 < thr) {
        // or dormant : si la bourse est au moins 3 fois plus grosse que le prix, on prend ce qui améliore le plus
        var riches = cand.filter(function (c) { return c.cout * 3 <= or; });
        if (!riches.length) break;
        riches.sort(function (a, b) { return b.val - a.val; });
        best = riches[0]; best.repli = true;
      }
      if (!acheter(best)) break;
    }
  }

  // ---------- actions de jeu
  function choisirStat() {
    var best = null, bg = -1, ordre = cfg.ordreStat || 'glouton', liste = ST.slice();
    if (ordre === 'principal') liste = AG.CLASSES[p.cls].stats.slice();
    if (ordre === 'aleatoire') { var k = ST[Math.floor(rnd() * 6)]; return { stat: k, gain: R.calculGain(p, k, { niveau: Math.round(mu), progression: 0.5 }).gain }; }
    liste.forEach(function (s) {
      var g = R.calculGain(p, s, { niveau: Math.round(mu), progression: 0.5 }).gain;
      if (g > bg + 1e-9) { bg = g; best = s; }
    });
    return { stat: best, gain: bg };
  }
  function seance() {
    var c = choisirStat();
    if (!R.depenser(p, AG.COUT_SEANCE)) return false;
    var res = { niveau: skill(), progression: rnd() };
    R.terminerSeance(p, c.stat, res);
    S.jour.seances++; S.cumul.seances++; temps(DUREE.seance);
    return true;
  }
  function estimerEtage(n, g) {
    var e = AG.tour.etage(n).combattant, w = 0, a = R.combattant(p);
    for (var i = 0; i < g; i++) if (AG.combat.simuler(a, e, 4242 + 31 * i + n, { sansJournal: true }).vainqueur === 'a') w++;
    return w / g;
  }
  function combatTour(n) {
    if (!R.depenser(p, AG.COUT_COMBAT)) return null;
    var et = AG.tour.etage(n), sd = seed(), res = AG.combat.simuler(R.combattant(p), et.combattant, sd, { sansJournal: true });
    var avant = AG.etat.or, avantMax = p.tour.max;
    var fin = R.finEtage(p, et, res, sd);
    var d = AG.etat.or - avant;
    if (fin.gagne) { tag('src', fin.premiere ? 'tour (première victoire)' : 'tour (rejeu)', d); S.jour.victTour++; S.cumul.victTour++; }
    if (fin.objet) {
      S.jour.butins++; S.cumul.butins++; S.orig[fin.objet.id] = 'butin';
      // l'objet serait-il porté à la réception ? (mesure du biais de butin)
      var cur0 = p.equip[fin.objet.slot]; O.completer(fin.objet);
      if (O.peutPorter(fin.objet, p).ok && (!cur0 || scoreObjet(fin.objet) > scoreObjet(cur0) * 1.03 + 0.01)) S.cumul.butinUtile = (S.cumul.butinUtile || 0) + 1;
      S.cumul.butinQ = S.cumul.butinQ || [0, 0, 0, 0, 0]; S.cumul.butinQ[fin.objet.qualite]++;
      if (cfg.debugButin) (S.cumul.butinLog = S.cumul.butinLog || []).push([S.numJour, fin.objet.slot, fin.objet.qualite, fin.objet.niv, +scoreObjet(fin.objet).toFixed(1), cur0 ? [cur0.qualite, cur0.niv, +scoreObjet(cur0).toFixed(1)] : null, O.peutPorter(fin.objet, p).ok ? 1 : 0]);
    }
    if (fin.debloque) majConfig();
    S.jour.combatsTour++; S.cumul.combatsTour++; temps(DUREE.combat);
    if (fin.premiere) S.premiereFois[n] = S.numJour;
    return fin;
  }
  /** Tentative sur l'étage suivant (si permis). Renvoie 'gagne' | 'perdu' | 'bloque' | 'pas' */
  function tenterProgres() {
    var n = p.tour.max + 1;
    if (R.blocageEtage(p, n)) return 'bloque';
    var e = S.echecs[n];
    var puis = AG.combat.puissance(R.combattant(p));
    if (prof.optim) {
      var w = estimerEtage(n, 14);
      if (w < 0.3) return 'pas';
    } else if (e && puis < e.puis * 1.03 && S.numJour - e.jour < 3) return 'pas';
    if (p.energie < AG.COUT_COMBAT) return 'pas';
    var f = combatTour(n);
    if (!f) return 'pas';
    if (f.gagne) { delete S.echecs[n]; return 'gagne'; }
    S.echecs[n] = { puis: puis, jour: S.numJour }; return 'perdu';
  }
  function meilleurEtageFarm() {
    // étage déjà vaincu qui maximise or × taux de victoire (le joueur apprend par l'expérience)
    var mx = p.tour.max; if (mx < 1) return null;
    var cands = [mx, mx - 1, mx - 2, mx - 3, mx - 5].filter(function (n) { return n >= 1; });
    var b10 = Math.floor(mx / 10) * 10; if (b10 >= 10) cands.push(b10);
    var key = mx + ':' + Math.round(AG.combat.puissance(R.combattant(p)) / 3) + ':' + (R.rejeuxDuJour ? JSON.stringify(R.rejeuxDuJour(p).n) : '');
    if (S.farmCle === key) return S.farmN;
    var best = null, bv = 0;
    cands.forEach(function (n) {
      var w = estimerEtage(n, 8); if (w < 0.75) return;
      var mult = R.recompenseEtage ? R.recompenseEtage(p, n).mult : 0.25;
      var v = w * AG.tour.etage(n).recompense.or * mult; if (v > bv) { bv = v; best = n; }
    });
    S.farmCle = key; S.farmN = best; return best;
  }
  function areneAttaque() {
    var m = So.majSaison(p); if (m) tag('src', 'arène (saison)', m.or);
    var advs = So.adversaires(p, S.numJour * 3 + (S.arTour = (S.arTour || 0) + 1));
    var maP = R.puissance(p);
    // choix : le plus haut en points parmi ceux qu'on pense pouvoir battre
    var ok = advs.filter(function (e) { return e.puissance <= maP * 1.0; });
    var adv = ok.length ? ok[ok.length - 1] : advs[0];
    if (So.attaquesRestantes(p, adv) <= 0) return false;
    if (!R.depenser(p, AG.COUT_COMBAT)) return false;
    var sd = seed(), cfgA = R.combattant(p), res = AG.combat.simuler(cfgA, adv.combattant, sd, { sansJournal: true });
    var avant = AG.etat.or; var fa = So.finAttaque(p, adv, res, sd, null); S.jour.areneV = (S.jour.areneV || 0) + (fa.gagne ? 1 : 0); S.jour.areneD = (S.jour.areneD || 0) + (fa.gagne ? 0 : 1);
    tag('src', 'arène (victoires)', AG.etat.or - avant);
    S.jour.combatsArene++; S.cumul.combatsArene++; temps(DUREE.arene);
    return true;
  }
  function guildeBoss() {
    var g = AG.etat.guilde; if (!g) return;
    So.majSemaineGuilde();
    if (g.bossFait || p.repos) return;
    var bo = So.boss(), sd = seed(); S.jour.bossReste = bo.reste;
    var res = AG.combat.simuler(R.combattant(p), bo.combattant, sd, { sansJournal: true });
    var fb = flux('guilde (prime du boss)', function () { return So.finBoss(p, res); }); temps(DUREE.guilde);
    if (fb && fb.prime) S.cumul.bossVaincus = (S.cumul.bossVaincus || 0) + 1;
    S.jour.bossRestant = So.boss().reste;
    S.jour.bossDeg = (S.jour.bossDeg || 0) + Math.round(res.a.degats || 0);
  }
  function guildeGuerre() {
    var g = AG.etat.guilde; if (!g || p.repos) return;
    So.majSemaineGuilde();
    var n = 0;
    while ((g.guerreFaits || 0) < 3 && n++ < 3) {
      var gu = So.guerre(); if (!gu.cibles.length) break;
      var adv = gu.cibles.slice().sort(function (a, b) { return a.puissance - b.puissance; })[0];
      var res = AG.combat.simuler(R.combattant(p), adv.combattant, seed(), { sansJournal: true });
      So.finGuerre(p, res); temps(DUREE.guilde * 0.8);
    }
  }
  function quetes() {
    var q = AG.quetes.duJour(p), tot = 0;
    q.forEach(function (x) { if (x.prog >= x.but && !x.recu) { tot += AG.quetes.recevoir(p, x); } });
    if (tot) { tag('src', 'quêtes', tot); temps(DUREE.quetes); S.jour.quetesFaites = (S.jour.quetesFaites || 0) + 1; }
  }
  function objectifs() {
    if (!AG.objectifs || !AG.objectifs.reclamerTout) return;
    var avant = AG.etat.or, r = AG.objectifs.reclamerTout(p);
    if (r && r.or) { tag('src', 'objectifs et hauts faits', r.or); S.cumul.objectifsOr = (S.cumul.objectifsOr || 0) + r.or; temps(10); }
    if (r && r.objets) { r.objets.forEach(function (o) { S.orig[o.id] = 'objectif'; }); gererEquipement(); }
  }
  function quetesOuvertes(type) { return AG.quetes.duJour(p).filter(function (q) { return q.type === type && !q.recu && q.prog < q.but; }); }
  function epreuve() {
    if (p.repos || p.epreuve.bloquee || !R.epreuveOuverte(p)) return;
    var suiv = R.rangSuivant(p), seuil = R.seuilEpreuve ? R.seuilEpreuve(p) : AG.NIVEAU_EPREUVE[suiv], jeux = R.jeuxEpreuve(p), cout = 3 * DUREE.manche_epreuve;
    if (reste() < 3 * DUREE.manche_epreuve) return;   // on ne lance pas l'épreuve sans le temps de la finir
    S.jour.epreuves = (S.jour.epreuves || 0) + 1;
    for (var i = 0; i < jeux.length; i++) {
      var niv = skill(); temps(DUREE.manche_epreuve);
      if (niv < seuil) { R.echouerEpreuve(p); S.cumul.echecsEpreuve = (S.cumul.echecsEpreuve || 0) + 1; return; }
    }
    var r = R.reussirEpreuve(p); tag('src', 'prime de rang', r.or); majConfig();
    S.journalRang.push({ rang: AG.RANGS[p.rang], jour: S.numJour, tentatives: (S.cumul.echecsEpreuve || 0) });
    gererEquipement();
  }

  // ---------- une visite
  function visite(vi, prochaineDans, derniere) {
    S.visite = { t: 0, budget: vi.budget };
    if (p.repos) { var rr = R.etatRepos(p); if (rr.fini) S.jour.gaspille = (S.jour.gaspille || 0) + Math.max(0, p.energie + 12.5 * rr.heures - 100); R.reveiller(p); if (cfg.sansBonus) p.bonusRepos = null; temps(DUREE.reveil); }
    var m = So.majSemaineGuilde ? (AG.etat.guilde ? flux('guilde (bilan hebdo)', function () { So.majSemaineGuilde(); }) : null) : null;
    So.rattraper(p);
    var mm = So.majSaison(p); if (mm) tag('src', 'arène (saison)', mm.or);
    if (prof.encheres) {
      var ev = Ae.regler(); var rec = Ae.recuperer(); if (rec.or) tag('src', 'enchères (ventes nettes)', rec.or); temps(5);
    }
    gererEquipement();
    quetes(); objectifs();
    depenser();
    // guilde : actions gratuites en énergie
    if (AG.etat.guilde && !cfg.sansGuilde) { if (prof.boss) guildeBoss(); if (prof.guerre) guildeGuerre(); }
    epreuve();
    // boucle principale
    var essais = 0, tentativesJour = S.tentativesJour || 0, boucle = 0;
    while (boucle++ < 200 && reste() > 25 && !p.repos) {
      var c = choisirStat(), peutSeance = p.energie >= AG.COUT_SEANCE && reste() >= DUREE.seance;
      var partOk = c.gain > 0 && R.partDuJour(p, c.stat) >= prof.seuilPart;
      var enQuete = quetesOuvertes('arene').length > 0 && p.energie >= 5;
      if (enQuete && (prof.arene === 'quete' || prof.arene === 'quete+' || prof.arene === 'plein') && reste() >= DUREE.arene + 30) { if (areneAttaque()) continue; }
      // phase entraînement
      if (peutSeance && partOk && (reste() > prof.reserve || p.energie < 5)) { seance(); continue; }
      // phase tour : progrès
      if (p.energie >= 5 && reste() >= DUREE.combat && (S.tentativesJour || 0) < prof.tentatives) {
        var r = tenterProgres();
        if (r === 'gagne') continue;
        if (r === 'perdu') { S.tentativesJour = (S.tentativesJour || 0) + 1; continue; }
      }
      if ((S.areneAujourdhui || 0) < prof.areneJour && p.energie >= 5 && reste() >= DUREE.arene + 5) { if (areneAttaque()) { S.areneAujourdhui = (S.areneAujourdhui || 0) + 1; continue; } }
      // rejeu pour l'or
      if (prof.farm && p.energie >= 5 && reste() >= DUREE.combat + 5) {
        var fn = meilleurEtageFarm();
        if (fn) { combatTour(fn); continue; }
      }
      // il reste de l'énergie mais plus rien d'utile : séance même peu rentable (profils non optimisés)
      if (peutSeance && c.gain > 0.005) { seance(); continue; }
      break;
    }
    quetes(); objectifs();
    gererEquipement();
    vendreInutiles();
    // coucher
    if (prochaineDans != null && prochaineDans >= 1.3 && (prof.siesteJour || derniere)) {
      R.coucher(p, Math.min(8, Math.floor(prochaineDans - 0.25))); temps(DUREE.coucher);
    }
  }

  // ---------- boucle des jours
  if (prof.guilde && !cfg.sansGuilde) {
    // la meilleure guilde affichée (niveau le plus haut)
    var gs = So.GUILDES.slice().sort(function (a, b) { return So.niveauGuilde(b.id) - So.niveauGuilde(a.id); });
    So.rejoindre(gs[0].id);
  }
  majConfig();
  for (var d = 1; d <= jours; d++) {
    S.numJour = d;
    var j = S.jour = { d: d, src: {}, puits: {}, temps: 0, seances: 0, combatsTour: 0, combatsArene: 0, victTour: 0, butins: 0 };
    S.tentativesJour = 0; S.areneAujourdhui = 0;
    var vis = prof.visites, absent = cfg.absence && d >= cfg.absence.debut && d < cfg.absence.debut + cfg.absence.jours;
    if (absent) horloge.t = new Date(L.T0 + d * 86400000).getTime();
    for (var vv = 0; vv < vis.length && !absent; vv++) {
      var tv = new Date(L.T0); tv.setDate(tv.getDate() + d - 1); tv.setHours(vis[vv].h, vis[vv].m + Math.floor(rnd() * 21) - 10, 0, 0);
      if (tv.getTime() < horloge.t) tv = new Date(horloge.t + 60000);
      horloge.t = tv.getTime();
      if (d === 1 && vv === 0) { /* premier jour : les visites du matin avant l'installation n'existent pas */ }
      var suiv;
      if (vv + 1 < vis.length) suiv = (vis[vv + 1].h * 60 + vis[vv + 1].m - (vis[vv].h * 60 + vis[vv].m)) / 60;
      else suiv = (24 * 60 - (vis[vv].h * 60 + vis[vv].m) + vis[0].h * 60 + vis[0].m) / 60;
      visite(vis[vv], suiv - vis[vv].budget / 3600 - 0.2, vv === vis.length - 1);
    }
    // bilan du jour : on mesure à 23h59 d'après l'état courant
    j.total = Math.round(R.total(p) * 10) / 10; j.rang = AG.RANGS[p.rang]; j.rangN = p.rang; j.etage = p.tour.max;
    j.puissance = R.puissance(p); j.or = AG.etat.or; j.stats = {}; ST.forEach(function (s) { j.stats[s] = Math.round(p.stats[s]); });
    j.equipes = O.SLOTS.filter(function (s) { return p.equip[s]; }).length; j.coffre = AG.etat.coffre.length;
    j.arene = p.arene.points; j.niveauComp = p.comps.equipees.map(function (c) { return R.nivComp(p, c.id); });
    var tg = 0, tp = 0; for (var kk in j.src) tg += j.src[kk]; for (kk in j.puits) tp += j.puits[kk]; j.orGagne = tg; j.orDepense = tp;
    var bl = R.blocageEtage(p, p.tour.max + 1); j.blocage = bl ? (/^Rang/.test(bl) ? 'rang' : 'autre') : null;
    j.epuiseRang = R.epreuveOuverte(p) ? 1 : 0;
    try {
      j.placeRang = So.classement('rang', 'monde').findIndex(function (e) { return e.moi; }) + 1;
      j.placeArene = So.classement('arene', 'monde').findIndex(function (e) { return e.moi; }) + 1;
      j.placeTour = So.classement('tour', 'monde').findIndex(function (e) { return e.moi; }) + 1;
      var tt = R.total(p); j.rivaux = So.bots().filter(function (b) { return Math.abs(b.total - tt) <= 0.25 * Math.max(tt, 30); }).length;
      var mp = So.moi(p).puissance; j.botsBattus = So.bots().filter(function (b) { return b.puissance < mp; }).length;
    } catch (e) {}
    S.jours.push(j);
    S.cumul.tempsTotal += j.temps;
  }
  S.final = { qualites: O.SLOTS.map(function (k) { return p.equip[k] ? p.equip[k].qualite : -1; }), nivObjets: O.SLOTS.map(function (k) { return p.equip[k] ? p.equip[k].niv : 0; }), forges: O.SLOTS.map(function (k) { return p.equip[k] ? O.niveauForge(p.equip[k]) : 0; }), compNiv: p.comps.equipees.map(function (c) { return R.nivComp(p, c.id); }), orig: (function () { var r = {}; for (var id in S.orig) { var o = S.orig[id]; r[o] = r[o] || { n: 0, porte: 0 }; r[o].n++; if (S.porte[id]) r[o].porte++; } return r; })(),  total: R.total(p), rang: p.rang, etage: p.tour.max, or: AG.etat.or, coffre: AG.etat.coffre.length, porte: O.SLOTS.filter(function (s) { return p.equip[s]; }).length, guilde: AG.etat.guilde ? { niveau: So.niveauGuilde(AG.etat.guilde.id), total: AG.etat.guilde.total } : null, arene: p.arene.points, puissance: R.puissance(p) };
  S.premiers = {};
  [90, 180, 330, 530, 780, 1080, 1430, 1830].forEach(function (t) { for (var i = 0; i < S.jours.length; i++) if (S.jours[i].total >= t) { S.premiers['total' + t] = i + 1; break; } });
  AG.RANGS.forEach(function (rg, ri) { if (ri === 0) return; for (var i = 0; i < S.jours.length; i++) if (S.jours[i].rangN >= ri) { S.premiers['rang' + rg] = i + 1; break; } });
  [10, 20, 30, 40, 50, 60, 70, 80, 90, 100].forEach(function (e) { for (var i = 0; i < S.jours.length; i++) if (S.jours[i].etage >= e) { S.premiers['etage' + e] = i + 1; break; } });
  return S;
}

module.exports = { run: run, PROFILS: PROFILS };
