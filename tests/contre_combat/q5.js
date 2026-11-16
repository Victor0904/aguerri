/* Q5 (moteur) : recherche de meilleur réglage, comparaison de deux réglages, conseils de l'analyse à la lettre. node q5.js */
'use strict';
var K = require('./lib.js'), AG = K.AG, CL = K.CLASSES, fs = require('fs');
var NEW = 9500000, out = { cas: [], comparer: [] };
function ref(cls, n, comps) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; if (comps) r.competences = comps; return r; }
function rev(cls, nb) { return K.vm(K.defCfg(cls, nb).reverse(), 1); }
var CAS = [
  ['guerrier', 25, 'ordre inversé'], ['guerrier', 20, 'défaut'], ['assassin', 33, 'ordre inversé'], ['assassin', 40, 'défaut'], ['archer', 47, 'ordre inversé'], ['archer', 60, 'défaut'],
  ['barde', 58, 'ordre inversé'], ['barde', 80, 'défaut'], ['mage', 66, 'ordre inversé'], ['mage', 70, 'défaut'], ['paladin', 12, 'ordre inversé'], ['paladin', 30, 'défaut']];
function win(a, b, n, base) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(a, b, base + i * 31, K.SANS).vainqueur === 'a') w++; return w / n; }
CAS.forEach(function (c, idx) {
  var cls = c[0], n = c[1], nb = AG.tour.emplacements(n), a = ref(cls, n, c[2] === 'défaut' ? null : rev(cls, nb)), b = AG.tour.etage(n).combattant;
  var o = { nom: cls + ' étage ' + n + ' (' + c[2] + ', ' + nb + ' empl.)' }, i;
  o.w0 = win(a, b, 300, NEW + idx * 10000);
  // outil de recherche du jeu, réglages par défaut de l'interface
  var t = Date.now(), H = AG.analyse.chercher(a, b, { emplacements: nb, manuel: true }), r = H.finir();
  o.ms = Date.now() - t; o.annAvant = r.avant.taux; o.annApres = r.apres.taux; o.annMeilleur = r.meilleur; o.annGain = r.gain; o.annMarge = r.apres.marge; o.evals = r.evals;
  var a2 = Object.assign({}, a, { competences: r.comps });
  o.wOutil = win(a2, b, 300, NEW + idx * 10000);
  // stabilité : deux autres graines de recherche
  o.outilGraines = [101, 202].map(function (g) { var rr = AG.analyse.chercher(a, b, { emplacements: nb, manuel: true, graine: g }).finir(); return { annApres: rr.apres.taux, vrai: win(Object.assign({}, a, { competences: rr.comps }), b, 300, NEW + idx * 10000), meilleur: rr.meilleur }; });
  // ma recherche (3000 évaluations, 3 redémarrages) contre le même adversaire seul
  var mk = function (cfg) { return Object.assign({}, a, { competences: K.vm(cfg, 1) }); };
  var rm = K.chercher({ cls: cls, nb: nb, advs: [b], mk: mk, unCote: true, evals: 3000, restarts: 3, nTrain: 24, depart: [AG.analyse.depuisMoteur(a.competences), K.defCfg(cls, nb)], graine: 55 + idx, base: 70000, baseSel: 600000, nSel: 60 });
  o.wMien = win(mk(rm.cfg), b, 300, NEW + idx * 10000); o.cfgMien = K.cle(rm.cfg);
  // conseils de l'analyse, à la lettre
  var res = AG.combat.simuler(a, b, 4242 + idx), st = AG.analyse.combat(res, a, b), cs = AG.analyse.conseils(st, a, b);
  o.conseils = []; var tout = a;
  cs.forEach(function (x) {
    var e = { id: x.id, titre: x.titre, genre: x.genre, gainTxt: x.gainTxt, nReg: (x.reglages || []).length, constat: x.constat };
    if (x.reglages && x.reglages.length) { var a3 = AG.analyse.appliquer(a, x); e.w = win(a3, b, 300, NEW + idx * 10000); tout = AG.analyse.appliquer(tout, x); }
    o.conseils.push(e);
  });
  o.wTout = win(tout, b, 300, NEW + idx * 10000);
  o.vu = res.vainqueur === 'a';
  out.cas.push(o);
  console.log(o.nom, '| base', K.pc(o.w0, 0), '| conseils(tout)', K.pc(o.wTout, 0), '(' + o.conseils.filter(function (e) { return e.nReg; }).length + ' applicables/' + o.conseils.length + ')', '| outil annoncé', K.pc(o.annAvant, 0) + '→' + K.pc(o.annApres, 0), 'vrai', K.pc(o.wOutil, 0), 'meilleur?', o.annMeilleur, o.ms + ' ms', '| mien', K.pc(o.wMien, 0));
});
/* comparaison de deux réglages : couverture de l'intervalle */
function pair(nom, cls, nb, c1, c2, adv) {
  var a1 = K.perso(cls, 300, K.vm(c1, 1)), a2 = K.perso(cls, 300, K.vm(c2, 1)), TR = 20000, w1 = 0, w2 = 0, i;
  for (i = 0; i < TR; i++) { var g = 8800000 + i * 17; if (AG.combat.simuler(a1, adv, g, K.SANS).vainqueur === 'a') w1++; if (AG.combat.simuler(a2, adv, g, K.SANS).vainqueur === 'a') w2++; }
  var vrai = (w2 - w1) / TR, res = { nom: nom, vrai: vrai, p1: w1 / TR, p2: w2 / TR };
  [20, 50, 100, 200].forEach(function (n) {
    var REP = 400, couv = 0, sig = 0, bonSens = 0, couv1 = 0, couv2 = 0, mauvaisSens = 0, rr, k;
    for (k = 0; k < REP; k++) {
      rr = AG.comparer.mesurer(a1, a2, adv, n, { graine: 100 + k * 7919, manuel: true }).finir();
      if (Math.abs(rr.ecart - vrai) <= rr.marge) couv++;
      if (Math.abs(rr.p1 - res.p1) <= rr.m1) couv1++; if (Math.abs(rr.p2 - res.p2) <= rr.m2) couv2++;
      if (rr.significatif) { sig++; if ((rr.ecart > 0) === (vrai > 0)) bonSens++; else mauvaisSens++; }
    }
    res['n' + n] = { couvertureEcart: couv / REP, couvertureP1: couv1 / REP, couvertureP2: couv2 / REP, significatif: sig / REP, mauvaisSens: mauvaisSens / REP };
  });
  out.comparer.push(res);
  console.log(nom, 'vrai écart', K.pc(vrai), '| n=20', JSON.stringify(res.n20), '| n=100', JSON.stringify(res.n100));
}
var advs = { guerrier: K.perso('guerrier', 300, K.defMoteur('guerrier', 4, 1)), mage: K.perso('mage', 300, K.defMoteur('mage', 4, 1)), paladin: K.perso('paladin', 300, K.defMoteur('paladin', 4, 1)) };
var d = K.defCfg('archer', 4), A = K.lire('A_archer_4_1').cfg;
pair('archer défaut contre archer réglé (écart grand)', 'archer', 4, d, A, advs.mage);
// écart moyen : défaut contre réglage avec ordre légèrement modifié
var m1 = K.copie(d); var tmp = m1[0]; m1[0] = m1[1]; m1[1] = tmp;
pair('archer défaut contre deux premières permutées', 'archer', 4, d, m1, advs.guerrier);
// écart nul : cherche un voisin de vrai écart ~ 0
var R = K.rng(77), best = null, k, c, a0 = K.perso('archer', 300, K.vm(d, 1));
for (k = 0; k < 40; k++) { c = K.voisin(d, AG.competences.deClasse('archer').map(function (q) { return q.id; }), R, true); if (K.cle(c) === K.cle(d)) continue; var e1 = K.evaluer(K.perso('archer', 300, K.vm(c, 1)), [advs.guerrier], 1500, 8700000).win, e0 = K.evaluer(a0, [advs.guerrier], 1500, 8700000).win; if (!best || Math.abs(e1 - e0) < best.d) best = { c: c, d: Math.abs(e1 - e0) }; }
pair('archer défaut contre variante sans effet mesurable', 'archer', 4, d, best.c, advs.guerrier);
fs.writeFileSync(__dirname + '/data/Q5.json', JSON.stringify(out));
