/* Contre-visite : simulation jour par jour d'un joueur d'Aguerri avec les vraies règles (R.*, AG.combat.simuler, AG.tour, AG.social, AG.encheres, AG.objectifs).
   Politique de joueur écrite pour cette contre-visite. Hypothèses : voir revue/contre_gestion.md §0. */
'use strict';
var L = require('./charge.js'), AG = L.AG, R = AG.regles, O = AG.objets, So = AG.social, Ae = AG.encheres, ST = AG.STATS, H = L.H;
var DUREE = { seance: 85, combat: 30, arene: 35, guilde: 40, epreuve: 85, reveil: 10, coucher: 8, quetes: 15, boutique: 20, objet: 8, enchere: 25, menu: process.env.NOMENU ? 0 : 4 };
var PROFILS = {
  occasionnel: { visites: [{ h: 19, m: 0, budget: 600 }], boss: false, guerre: false, areneJour: 0, tentatives: 2, sieste: false, encheres: false, seuilPart: 0.5 },
  regulier: { visites: [{ h: 7, m: 30, budget: 600 }, { h: 12, m: 30, budget: 600 }, { h: 19, m: 30, budget: 600 }], boss: true, guerre: false, areneJour: 2, tentatives: 3, sieste: false, encheres: false, seuilPart: 0.25 },
  acharne: { visites: [{ h: 6, m: 45, budget: 900 }, { h: 9, m: 30, budget: 900 }, { h: 12, m: 30, budget: 900 }, { h: 15, m: 30, budget: 900 }, { h: 18, m: 30, budget: 900 }, { h: 21, m: 30, budget: 900 }], boss: true, guerre: true, areneJour: 4, tentatives: 4, sieste: true, encheres: true, seuilPart: 0.25 }
};

function run(cfg) {
  var prof = JSON.parse(JSON.stringify(PROFILS[cfg.profil])); if (cfg.surcharge) for (var kk in cfg.surcharge) prof[kk] = cfg.surcharge[kk];
  var g = L.nouvellePartie({ seed: cfg.seed || 1, cls: cfg.cls, race: cfg.race }), p = g.p, rnd = g.rnd, mu = cfg.mu, sd = cfg.sd == null ? 2 : cfg.sd, jours = cfg.jours || 60;
  var S = { cumul: { src: {}, puits: {}, temps: 0, seances: 0, combatsTour: 0, combatsArene: 0, echecsEpreuve: 0, butin: 0, butinPorte: 0, forges: 0, relances: 0, demant: 0, mysteres: 0, achats: 0, bossVaincus: 0, siestes: 0, energiePerdue: 0, butinEquipe: 0, butinDemantele: 0, fragProduits: 0, fragUtilises: 0, reliques: 0, chaine: 0 }, jours: [], premiers: {}, rangs: [] };
  var J = null, V = null, echecs = {}, tentJour = 0, areneJour = 0, loot = {}, parts = { etude: 0, combat: 0, repos: 0 };
  function skill() { return Math.max(0, Math.min(20, Math.round(mu + sd * L.normal(rnd)))); }
  function seed() { return Math.floor(rnd() * 2147483647); }
  function tag(t, lab, d) { if (!d) return; J[t][lab] = (J[t][lab] || 0) + d; S.cumul[t][lab] = (S.cumul[t][lab] || 0) + d; }
  function flux(lab, fn) { var a = AG.etat.or, r = fn(), d = AG.etat.or - a; if (d > 0) tag('src', lab, d); else if (d < 0) tag('puits', lab, -d); return r; }
  function temps(s) { J.temps += s; V.t += s; }
  function reste() { return V.budget - V.t; }
  function score(o) { var b = O.bonus(o), s = 0; ST.forEach(function (k) { s += b[k] || 0; }); return s + (o.effets || []).length * 0.012 * R.total(p); }
  var porte = {};
  function equiper() {
    O.SLOTS.forEach(function (sl) {
      var cur = p.equip[sl], best = cur, sc = cur ? score(cur) : -1;
      AG.etat.coffre.forEach(function (o) { if (o.slot !== sl) return; O.completer(o); if (!O.peutPorter(o, p).ok) return; var s = score(o); if (s > sc * 1.03 + 0.01) { best = o; sc = s; } });
      if (best !== cur) { if (R.equiper(p, best)) { if (loot[best.id] && !porte[best.id]) S.cumul.butinEquipe++; porte[best.id] = 1; temps(DUREE.objet); } }
    });
  }
  function inutiles() {
    return AG.etat.coffre.filter(function (o) {
      O.completer(o); var cur = p.equip[o.slot];
      var ok = O.peutPorter(o, p).ok && (!cur || score(o) > score(cur) * 1.03);
      var futur = o.rang === p.rang + 1 && (!cur || score(o) > score(cur) * 1.3);
      return !ok && !futur;
    });
  }
  function besoinFrag() { if (!O.fragmentsForge) return 0; var b = 0; O.SLOTS.forEach(function (sl) { var x = p.equip[sl]; if (x) { var f = O.fragmentsForge(x); if (f != null) b += 2 * f; } }); return b; }
  function sortir(o) {
    if (R.demanteler && R.fragments() < besoinFrag()) { var fd = O.fragmentsDe ? O.fragmentsDe(o) : 0, li = loot[o.id]; if (R.demanteler(o)) { S.cumul.demant++; S.cumul.fragProduits += fd; if (li) S.cumul.butinDemantele++; temps(2); return; } }
    flux('vente boutique', function () { return R.vendre(o); }); temps(3);
  }
  function vendre() {
    var l = inutiles();
    if (!prof.encheres) { if (l.length >= 6) l.forEach(sortir); return; }
    l.sort(function (a, b) { return O.valeur(b) - O.valeur(a); });
    l.forEach(function (o) {
      var v = O.valeur(o), n = Ae.mesVentes ? Ae.mesVentes().length : 6;
      if (v >= 150 && n < 6) {
        var mise = Math.max(Ae.miseMin(o), Math.round(v * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(v));
        var r = flux('enchères (dépôts)', function () { return Ae.mettreEnVente(o, { mise: mise, achat: achat, duree: 8 }); });
        if (r.ok) { temps(DUREE.enchere); return; }
      }
      sortir(o);
    });
  }
  function valComp(n) { return 0.016 * R.total(p) / Math.max(1, p.comps.equipees.length) / (1 + 0.05 * (n - 1)); }
  function cand(or) {
    var c = [];
    p.comps.equipees.forEach(function (e) { var n = R.nivComp(p, e.id), co = AG.competences.coutAmelioration(e.id, n); if (co != null && co <= or) c.push({ t: 'comp', id: e.id, cout: co, val: valComp(n) }); });
    R.boutique(p).forEach(function (o) {
      if (o.prix > or) return; O.completer(o); if (!O.peutPorter(o, p).ok) return;
      var cur = p.equip[o.slot], gain = score(o) - (cur ? score(cur) : 0); if (gain > 0) c.push({ t: 'achat', o: o, cout: o.prix, val: gain });
    });
    R.objetsPortes(p).forEach(function (o) {
      var co = cfg.sansForge ? null : O.coutForge(o); if (co != null && co <= or && (!O.fragmentsForge || O.fragmentsForge(o) <= R.fragments())) {
        var b0 = O.bonus(o), s0 = 0, s1 = 0; ST.forEach(function (k) { s0 += b0[k] || 0; }); o.forge = (o.forge || 0) + 1; var b1 = O.bonus(o); ST.forEach(function (k) { s1 += b1[k] || 0; }); o.forge--;
        c.push({ t: 'forge', o: o, cout: co, val: s1 - s0 });
      }
      var cr = (O.coutRelance && !cfg.sansRelance) ? O.coutRelance(o) : null; if (cr != null && cr <= or) { var bb = O.bonus(o), ss = 0; ST.forEach(function (k) { ss += bb[k] || 0; }); c.push({ t: 'relance', o: o, cout: cr, val: ss * Math.max(0, (100 - (o.tirage == null ? 50 : o.tirage)) / 100) * 0.1 }); }
    });
    if (R.relique) { var rl = R.relique(p); if (rl && rl.ok && rl.prix <= or) c.push({ t: 'relique', cout: rl.prix, val: rl.pct * R.total(p) }); }
    var lim = R.limitesMystere(p), moy = 0; O.SLOTS.forEach(function (k) { moy += p.equip[k] ? score(p.equip[k]) : 0; }); moy /= 7;
    var PQ = [0.08, 0.12, 0.16, 0.21, 0.25];
    for (var q = 0; q <= lim.qualiteMax; q++) { var pr = R.prixMystere(p, lim.nivMax, q); if (pr > or) continue; var pts = PQ[q] * O.totalRef(lim.nivMax) / 7, gain = pts * 0.8 - moy * 0.55; if (gain > 0) c.push({ t: 'myst', niv: lim.nivMax, q: q, cout: pr, val: gain }); }
    return c.filter(function (x) { return x.val > 0; });
  }
  function depenser() {
    for (var guard = 0; guard < 60; guard++) {
      var or = AG.etat.or, c = cand(or); if (!c.length) break;
      var rl = R.relique ? R.relique(p) : null, epargne = rl && p.rang >= rl.rang && or < rl.prix && !cfg.sansEpargne;
      if (epargne) { c = c.filter(function (x) { return x.val / x.cout * 1000 >= 2.5; }); if (!c.length) break; }   // on met de côté pour la prochaine relique, sauf les très bons achats
      c.sort(function (a, b) { return b.val / b.cout - a.val / a.cout; });
      var b = c[0], ok = true;
      var relc = c.filter(function (x) { return x.t === 'relique'; })[0]; if (relc) b = relc;   // la relique passe avant tout dès qu'on peut la payer
      if (!relc && !epargne && b.val / b.cout * 1000 < 1.0) { var r = c.filter(function (x) { return x.cout * 3 <= or; }); if (!r.length) break; r.sort(function (a, b2) { return b2.val - a.val; }); b = r[0]; }
      if (b.t === 'comp') { flux('sorts', function () { R.ameliorerComp(p, b.id); }); temps(3); }
      else if (b.t === 'achat') { flux('boutique', function () { R.acheter(b.o); }); S.cumul.achats++; temps(DUREE.boutique * 0.3); equiper(); }
      else if (b.t === 'myst') { var m = flux('mystère', function () { return R.acheterMystere(p, b.niv, b.q); }); if (!m.ok) break; S.cumul.mysteres++; temps(10); equiper(); }
      else if (b.t === 'relance') { var rr = flux('forge (relance)', function () { return R.relancer(b.o); }); if (!rr.ok) break; S.cumul.relances++; temps(4); }
      else if (b.t === 'relique') { if (!flux('reliques', function () { return R.acheterRelique(p).ok; })) break; S.cumul.reliques++; temps(3); }
      else { var ff = O.fragmentsForge ? O.fragmentsForge(b.o) : 0; if (!flux('forge', function () { return R.forger(b.o); })) break; S.cumul.forges++; S.cumul.fragUtilises += ff || 0; temps(4); }
    }
  }
  function choisirProgramme() {
    if (R.choisirProgramme) R.partDuJour(p, ST[0]);   // rafraîchit le compteur du jour avant de tester les séances déjà faites
    if (!R.choisirProgramme || ST.some(function (s) { return p.entr.n[s] > 0; })) return;
    var liste = R.programmes(p), best = 0;
    if (liste[0].type) {   // programmes de nature différente (étude, combat, repos)
      var hier = S.jours.length ? S.jours[S.jours.length - 1] : null, orTourHier = hier ? ((hier.src['tour (1re victoire)'] || 0) + (hier.src['tour (rejeu)'] || 0)) : 0;
      var limite = hier ? hier.energieFin < 15 : false, tot = R.total(p), ptsOr = tot < 300 ? 0.02 : tot < 800 ? 0.006 : 0.002;
      var val = liste.map(function (g, i) {
        p.progChoix = { jour: AG.jour(), idx: i };
        if (g.type === 'etude') { var x = R.calculGain(p, g.honneur, { niveau: Math.round(mu), progression: 0.5 }).gain; return x - x / AG.PROGRAMME.etude; }
        if (g.type === 'combat') return (AG.PROGRAMME.combat - 1) * orTourHier * ptsOr;
        return limite ? 1.6 : 0.05;
      });
      best = val[1] > val[0] ? 1 : 0;
      var want = cfg.prog, idx = liste.map(function (g) { return g.type; }).indexOf(want);
      if (want === 'rnd') best = rnd() < 0.5 ? 0 : 1; else if (want === 'worst') best = val[1] > val[0] ? 0 : 1; else if (idx >= 0) best = idx; else if (want === 'etude' || want === 'combat' || want === 'repos') best = 0;
      J.progType = liste[best].type; parts[liste[best].type]++;
      R.choisirProgramme(p, best); temps(DUREE.menu); return;
    }
    var bg = -1;
    [0, 1].forEach(function (i) { p.progChoix = { jour: AG.jour(), idx: i }; var m = 0; ST.forEach(function (s) { var x = R.calculGain(p, s, { niveau: Math.round(mu), progression: 0.5 }).gain; if (x > m) m = x; }); if (m > bg + 1e-9) { bg = m; best = i; } });
    var gains = []; [0, 1].forEach(function (i) { p.progChoix = { jour: AG.jour(), idx: i }; var m = 0; ST.forEach(function (s) { var x = R.calculGain(p, s, { niveau: Math.round(mu), progression: 0.5 }).gain; if (x > m) m = x; }); gains.push(m); });
    J.progBest = best; J.progEcart = gains[best] > 0 ? Math.abs(gains[0] - gains[1]) / gains[best] : 0;
    if (cfg.prog === 'rnd') best = rnd() < 0.5 ? 0 : 1; else if (cfg.prog === 'worst') best = 1 - best; else if (cfg.prog === 'zero') best = 0;
    R.choisirProgramme(p, best); temps(DUREE.menu);
  }
  function statGlouton() {
    var best = null, bg = -1, liste = cfg.ordre === 'principal' ? AG.CLASSES[p.cls].stats : ST;
    if (cfg.ordre === 'aleatoire') { var k = ST[Math.floor(rnd() * 6)]; return { stat: k, gain: R.calculGain(p, k, { niveau: Math.round(mu), progression: 0.5 }).gain }; }
    liste.forEach(function (s) { var x = R.calculGain(p, s, { niveau: Math.round(mu), progression: 0.5 }).gain; if (x > bg + 1e-9) { bg = x; best = s; } });
    return { stat: best, gain: bg };
  }
  function seance() {
    var c = statGlouton(); if (!R.depenser(p, AG.COUT_SEANCE)) return false;
    R.terminerSeance(p, c.stat, { niveau: skill(), progression: rnd() }); J.seances++; S.cumul.seances++; temps(DUREE.seance); return true;
  }
  function estimer(n, k) { var e = AG.tour.etage(n).combattant, w = 0, a = R.combattant(p, { usage: 'tour' }); for (var i = 0; i < k; i++) if (AG.combat.simuler(a, e, 4242 + 31 * i + n, { sansJournal: true }).vainqueur === 'a') w++; return w / k; }
  function combatTour(n) {
    if (!R.depenser(p, AG.COUT_COMBAT)) return null;
    var et = AG.tour.etage(n), sd2 = seed(), res = AG.combat.simuler(R.combattant(p, { usage: 'tour' }), et.combattant, sd2, { sansJournal: true });
    var a = AG.etat.or, f = R.finEtage(p, et, res, sd2), d = AG.etat.or - a;
    if (f.gagne) tag('src', f.premiere ? 'tour (1re victoire)' : 'tour (rejeu)', d);
    if (f.objet) { loot[f.objet.id] = 1; S.cumul.butin++; var cur = p.equip[f.objet.slot]; O.completer(f.objet); if (O.peutPorter(f.objet, p).ok && (!cur || score(f.objet) > score(cur) * 1.03 + 0.01)) S.cumul.butinPorte++; }
    if (f.debloque) p.comps.equipees = R.configDefaut(p);
    J.combatsTour++; S.cumul.combatsTour++; temps(DUREE.combat); return f;
  }
  function progres() {
    var n = p.tour.max + 1; if (R.blocageEtage(p, n)) return 'bloque';
    if (p.energie < AG.COUT_COMBAT) return 'pas';
    var w = estimer(n, 10); if (w < 0.3) return 'pas';
    var f = combatTour(n); if (!f) return 'pas'; return f.gagne ? 'gagne' : 'perdu';
  }
  var farmCle = '', farmN = null;
  function meilleurRejeu() {
    var mx = p.tour.max; if (mx < 1) return null;
    var cle = mx + ':' + Math.round(AG.combat.puissance(R.combattant(p, { usage: 'tour' })) / 3) + ':' + (R.rejeuxDuJour ? JSON.stringify(R.rejeuxDuJour(p).n) : '');
    if (cle === farmCle) return farmN;
    var c = [mx, mx - 1, mx - 2, mx - 3, mx - 5, R.etageDuJour ? R.etageDuJour(p) : 0].filter(function (n) { return n >= 1; }), best = null, bv = 0;
    c.forEach(function (n) { var w = estimer(n, 6); if (w < 0.75) return; var v = w * AG.tour.etage(n).recompense.or * (R.recompenseEtage ? R.recompenseEtage(p, n).mult : 0.25); if (v > bv) { bv = v; best = n; } });
    farmCle = cle; farmN = best; return best;
  }
  function arene() {
    var m = So.majSaison(p); if (m) tag('src', 'arène (saison)', m.or);
    var advs = So.adversaires(p, (J.d * 7) + ((V.ar = (V.ar || 0) + 1))), mp = R.puissance(p);
    var ok = advs.filter(function (e) { return e.puissance <= mp; }), adv = ok.length ? ok[ok.length - 1] : advs[0];
    if (So.attaquesRestantes(p, adv) <= 0 || !R.depenser(p, AG.COUT_COMBAT)) return false;
    var sd2 = seed(), res = AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), adv.combattant, sd2, { sansJournal: true }), a = AG.etat.or;
    var fa = So.finAttaque(p, adv, res, sd2, null); tag('src', 'arène (victoires)', AG.etat.or - a);
    J.arV = (J.arV || 0) + (fa.gagne ? 1 : 0); J.arD = (J.arD || 0) + (fa.gagne ? 0 : 1); J.combatsArene++; S.cumul.combatsArene++; temps(DUREE.arene); return true;
  }
  function bossGuilde() {
    var gg = AG.etat.guilde; if (!gg) return; So.majSemaineGuilde(); if (gg.bossFait || p.repos) return;
    var bo = So.boss(), res = AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), bo.combattant, seed(), { sansJournal: true });
    var fb = flux('guilde (prime boss)', function () { return So.finBoss(p, res); }); temps(DUREE.guilde); if (fb && fb.prime) S.cumul.bossVaincus++;
  }
  function guerre() {
    var gg = AG.etat.guilde; if (!gg || p.repos) return; So.majSemaineGuilde(); var n = 0;
    while ((gg.guerreFaits || 0) < 3 && n++ < 3) { var gu = So.guerre(); if (!gu.cibles.length) break; var adv = gu.cibles.slice().sort(function (a, b) { return a.puissance - b.puissance; })[0]; So.finGuerre(p, AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), adv.combattant, seed(), { sansJournal: true })); temps(DUREE.guilde * 0.8); }
  }
  function quetes() { var t = 0; AG.quetes.duJour(p).forEach(function (q) { if (q.prog >= q.but && !q.recu) t += AG.quetes.recevoir(p, q); }); if (t) { tag('src', 'quêtes', t); temps(DUREE.quetes); } }
  function objectifs() {
    if (!AG.objectifs) return; var r = AG.objectifs.reclamerTout(p); if (r.or) tag('src', 'objectifs et hauts faits', r.or); if (r.n) { temps(process.env.NOMENU ? 0 : 8); equiper(); }
  }
  function quetesOuvertes(t) { return AG.quetes.duJour(p).filter(function (q) { return q.type === t && !q.recu && q.prog < q.but; }); }
  function epreuve() {
    if (p.repos || p.epreuve.bloquee || !R.epreuveOuverte(p) || reste() < 3 * DUREE.epreuve) return;
    var suiv = R.rangSuivant(p), seuil = R.seuilEpreuve ? R.seuilEpreuve(p) : AG.NIVEAU_EPREUVE[suiv], jx = R.jeuxEpreuve(p); J.epreuves = (J.epreuves || 0) + 1;
    for (var i = 0; i < jx.length; i++) { temps(DUREE.epreuve); if (skill() < seuil) { R.echouerEpreuve(p); S.cumul.echecsEpreuve++; J.echecEp = (J.echecEp || 0) + 1; return; } }
    var r = R.reussirEpreuve(p); tag('src', 'prime de rang', r.or); p.comps.equipees = R.configDefaut(p); equiper();
  }
  /** Énergie gardée pour la tour : 10 si l'étage suivant est ouvert et jugé jouable (estimation mise en cache par étage et par palier de puissance), sinon 0. */
  var rcle = '', rval = 0;
  function reserveTour() {
    if (tentJour >= prof.tentatives) return 0;
    var n = p.tour.max + 1; if (R.blocageEtage(p, n)) return 0;
    var cle = n + ':' + Math.round(R.puissance(p) / 4); if (cle !== rcle) { rcle = cle; rval = estimer(n, 8) >= 0.4 ? 10 : 0; }
    return rval;
  }
  /** Reçoit les paliers d'étoiles prêts (tour). */
  function etoiles() {
    var B = AG.bestiaire; if (!B || cfg.sansEtoiles) return;
    for (var s = 0; s < 10; s++) for (var i = 0; i < 2; i++) if (B.palier(p, s, i) === 'pret') { var a = AG.etat.or; B.recevoir(p, s, i); tag('src', 'étoiles de la tour', AG.etat.or - a); temps(5); }
  }
  /** Une descente récompensée par jour dans les Profondeurs, menée par le joueur raisonnable de tests/profondeurs.js. */
  function profondeurs() {
    var D = AG.profondeurs; if (!D || cfg.sansProfondeurs || p.repos || reste() < 200) return;
    var x = D.peutDescendre(p); if (!x.ok || !x.rec) return;
    var P = require('../profondeurs.js'), a = AG.etat.or, b = P.descente(p, 'réfléchi', rnd, P.prudent, true); if (!b) return;
    tag('src', 'profondeurs', AG.etat.or - a); J.prof = b.prof; S.cumul.descentes = (S.cumul.descentes || 0) + 1; S.cumul.profMoy = ((S.cumul.profMoy || 0) * (S.cumul.descentes - 1) + b.prof) / S.cumul.descentes; temps(25 * b.vict);
  }
  function visite(vi, avantProchaine, derniere) {
    V = { t: 0, budget: vi.budget };
    if (p.repos) { var rr = R.etatRepos(p); if (rr.fini) S.cumul.energiePerdue += Math.max(0, p.energie + 12.5 * rr.heures - 100); R.reveiller(p); temps(DUREE.reveil); }
    if (AG.etat.guilde) flux('guilde (bilan hebdo)', function () { So.majSemaineGuilde(); });
    So.rattraper(p); var mm = So.majSaison(p); if (mm) tag('src', 'arène (saison)', mm.or);
    if (prof.encheres) { Ae.regler(); var rec = Ae.recuperer(); if (rec.or) tag('src', 'enchères (ventes nettes)', rec.or); temps(5); }
    equiper(); quetes(); objectifs(); depenser(); choisirProgramme();
    if (AG.etat.guilde) { if (prof.boss) bossGuilde(); if (prof.guerre) guerre(); }
    etoiles(); epreuve(); if (prof.visites.length > 1 || J.d % 3 === 0) profondeurs();
    for (var boucle = 0; boucle < 250 && reste() > 25 && !p.repos; boucle++) {
      var c = statGlouton(), res = reserveTour(), peut = p.energie - res >= AG.COUT_SEANCE && reste() >= DUREE.seance;
      var partOk = c.gain > 0 && R.partDuJour(p, c.stat) >= prof.seuilPart;
      if (quetesOuvertes('arene').length && p.energie >= 5 && reste() >= DUREE.arene + 20) { if (arene()) continue; }
      if (peut && partOk) { seance(); continue; }
      if (p.energie >= 5 && reste() >= DUREE.combat && tentJour < prof.tentatives) { var r = progres(); if (r === 'gagne') continue; if (r === 'perdu') { tentJour++; continue; } }
      if (areneJour < prof.areneJour && p.energie >= 5 && reste() >= DUREE.arene + 5) { if (arene()) { areneJour++; continue; } }
      if (p.energie >= 5 && reste() >= DUREE.combat + 5) { var fn = meilleurRejeu(); if (fn) { combatTour(fn); continue; } }
      if (peut && c.gain > 0.005) { seance(); continue; }
      break;
    }
    quetes(); objectifs(); equiper(); vendre(); J.energieFinVisite = p.energie;
    if (avantProchaine >= 1.3 && (prof.sieste || derniere)) { R.coucher(p, Math.min(8, Math.floor(avantProchaine - 0.25))); temps(DUREE.coucher); if (!derniere) S.cumul.siestes++; }
  }
  if (cfg.guilde !== false) { var gs = So.GUILDES.slice().sort(function (a, b) { return So.niveauGuilde(b.id) - So.niveauGuilde(a.id); }); So.rejoindre(gs[0].id); }
  p.comps.equipees = R.configDefaut(p);
  var pr0 = 0, pe0 = 0, dernierProg = 0;
  for (var d = 1; d <= jours; d++) {
    J = { d: d, src: {}, puits: {}, temps: 0, seances: 0, combatsTour: 0, combatsArene: 0 }; tentJour = 0; areneJour = 0;
    var vis = (cfg.joue && !cfg.joue(d)) ? [] : prof.visites;
    for (var v = 0; v < vis.length; v++) {
      var tv = new Date(L.T0); tv.setDate(tv.getDate() + d - 1); tv.setHours(vis[v].h, vis[v].m + Math.floor(rnd() * 21) - 10, 0, 0);
      if (tv.getTime() < H.t) tv = new Date(H.t + 60000); H.t = tv.getTime();
      var suiv = v + 1 < vis.length ? (vis[v + 1].h * 60 + vis[v + 1].m - vis[v].h * 60 - vis[v].m) / 60 : (24 * 60 - vis[v].h * 60 - vis[v].m + vis[0].h * 60 + vis[0].m) / 60;
      visite(vis[v], suiv - vis[v].budget / 3600 - 0.2, v === vis.length - 1);
    }
    var tg = 0, tp = 0, k; for (k in J.src) tg += J.src[k]; for (k in J.puits) tp += J.puits[k];
    J.energieFin = J.energieFinVisite == null ? 100 : J.energieFinVisite;
    J.total = Math.round(R.total(p) * 10) / 10; J.rang = p.rang; J.etage = p.tour.max; J.puissance = R.puissance(p); J.or = AG.etat.or; J.gagne = tg; J.depense = tp;
    J.prog = (p.tour.max > pe0 || p.rang > pr0) ? 1 : 0; pe0 = p.tour.max; pr0 = p.rang;
    J.epreuveOuverte = R.epreuveOuverte(p) ? 1 : 0; J.blocage = R.blocageEtage(p, p.tour.max + 1) || null;
    try {
      var cl = So.classement('rang', 'monde'); J.placeRang = cl.findIndex(function (e) { return e.moi; }) + 1; var ca = So.classement('arene', 'monde'); J.placeArene = ca.findIndex(function (e) { return e.moi; }) + 1;
      var tt = R.total(p); J.rivaux = So.bots().filter(function (b) { return Math.abs(b.total - tt) <= 0.25 * Math.max(tt, 30); }).length;
      var mp = So.moi(p).puissance; J.battus = So.bots().filter(function (b) { return b.puissance < mp; }).length; J.accessibles = So.bots().filter(function (b) { return b.puissance <= mp * 1.06; }).length;
    } catch (e) { J.err = String(e); }
    S.jours.push(J); S.cumul.temps += J.temps;
    if (cfg.surJour) cfg.surJour(d, JSON.parse(JSON.stringify(AG.etat)), H.t);   // instantané de fin de journée (essais du contrôle des sauvegardes)
  }
  S.parts = parts; S.p = p; S.final = { total: R.total(p), rang: p.rang, etage: p.tour.max, or: AG.etat.or, puissance: R.puissance(p), fragments: R.fragments ? R.fragments() : 0, coffre: AG.etat.coffre.length, qualites: O.SLOTS.map(function (k) { return p.equip[k] ? p.equip[k].qualite : -1; }), compNiv: p.comps.equipees.map(function (c) { return R.nivComp(p, c.id); }), forgeNiv: O.SLOTS.map(function (k) { return p.equip[k] ? O.niveauForge(p.equip[k]) : 0; }), tirages: O.SLOTS.map(function (k) { return p.equip[k] ? p.equip[k].tirage : -1; }) };
  [90, 180, 330, 530, 780, 1080, 1430, 1830].forEach(function (t) { for (var i = 0; i < S.jours.length; i++) if (S.jours[i].total >= t) { S.premiers['t' + t] = i + 1; break; } });
  for (var ri = 1; ri < 9; ri++) for (var i2 = 0; i2 < S.jours.length; i2++) if (S.jours[i2].rang >= ri) { S.premiers['r' + ri] = i2 + 1; break; }
  [10, 20, 30, 40, 50, 60, 70, 80, 90, 100].forEach(function (e) { for (var i = 0; i < S.jours.length; i++) if (S.jours[i].etage >= e) { S.premiers['e' + e] = i + 1; break; } });
  return S;
}
module.exports = { run: run, PROFILS: PROFILS, L: L };
