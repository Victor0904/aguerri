/* Q5 bis : 12 cas variés calibrés (taux de victoire de départ 25-65 %) : outil de recherche du jeu, conseils de l'analyse à la lettre, ma recherche. node q5b.js */
'use strict';
var K = require('./lib.js'), AG = K.AG, CL = K.CLASSES, fs = require('fs');
var NEW = 9900000, out = [];
function win(a, b, n, base) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(a, b, base + i * 31, K.SANS).vainqueur === 'a') w++; return w / n; }
function scale(c, m) { var o = Object.assign({}, c); o.stats = {}; Object.keys(c.stats).forEach(function (k) { o.stats[k] = c.stats[k] * m; }); return o; }
function mkCfg(kind, cls, nb) {
  var d = K.defCfg(cls, nb);
  if (kind === 'inverse') return K.vm(d.slice().reverse(), 1);
  if (kind === 'timers') return K.vm(d.map(function (x, i) { return { id: x.id, mode: 'timer', debut: 2 + i * 2, intervalle: 25, cond: null }; }), 1);
  if (kind === 'partiel') { var pool = AG.competences.deClasse(cls).map(function (q) { return q.id; }), R = K.rng(9 + nb); return K.vm(K.tirage(nb, pool, R, 0.3), 1); }
  return K.vm(d, 1);
}
function ref(cls, n) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; return r; }
var CAS = [
  ['guerrier', 'tour', 25, 'inverse'], ['guerrier', 'duel', 'mage', 'defaut'], ['assassin', 'boss', 40, 'defaut'], ['assassin', 'duel', 'archer', 'timers'],
  ['archer', 'tour', 47, 'timers'], ['archer', 'duel', 'barde', 'partiel'], ['barde', 'boss', 80, 'defaut'], ['barde', 'duel', 'paladin', 'inverse'],
  ['mage', 'tour', 66, 'partiel'], ['mage', 'boss', 60, 'defaut'], ['paladin', 'duel', 'guerrier', 'defaut'], ['paladin', 'boss', 30, 'inverse']];
CAS.forEach(function (c, idx) {
  var cls = c[0], type = c[1], nb = type === 'duel' ? [3, 4, 5][idx % 3] : AG.tour.emplacements(c[2]), b, a0;
  if (type === 'duel') { b = K.perso(c[2], 300, K.defMoteur(c[2], nb, 1)); a0 = K.perso(cls, 300, mkCfg(c[3], cls, nb)); }
  else { b = AG.tour.etage(c[2]).combattant; a0 = ref(cls, c[2]); a0.competences = mkCfg(c[3], cls, nb); }
  // calibrage des caractéristiques du joueur : taux de départ voisin de 45 % (recherche dichotomique sur le multiplicateur)
  var lo = 0.4, hi = 1.3, m, w, it;
  for (it = 0; it < 10; it++) { m = (lo + hi) / 2; w = win(scale(a0, m), b, 120, 123); if (w > 0.45) hi = m; else lo = m; }
  var a = scale(a0, m), o = { nom: cls + ' ' + type + ' ' + c[2] + ' (' + c[3] + ', ' + nb + ' empl.)', mult: m };
  o.w0 = win(a, b, 300, NEW + idx * 10000);
  var t = Date.now(), r = AG.analyse.chercher(a, b, { emplacements: nb, manuel: true }).finir();
  o.ms = Date.now() - t; o.annAvant = r.avant.taux; o.annApres = r.apres.taux; o.annMeilleur = r.meilleur; o.annMarge = r.apres.marge; o.evals = r.evals;
  var a2 = Object.assign({}, a, { competences: r.comps }); o.wOutil = win(a2, b, 300, NEW + idx * 10000);
  o.outilGraines = [101, 202].map(function (g) { var rr = AG.analyse.chercher(a, b, { emplacements: nb, manuel: true, graine: g }).finir(); return { ann: rr.apres.taux, vrai: win(Object.assign({}, a, { competences: rr.comps }), b, 300, NEW + idx * 10000), meilleur: rr.meilleur }; });
  var mk = function (cfg) { return Object.assign({}, a, { competences: K.vm(cfg, 1) }); };
  var rm = K.chercher({ cls: cls, nb: nb, advs: [b], mk: mk, unCote: true, evals: 3000, restarts: 3, nTrain: 24, depart: [AG.analyse.depuisMoteur(a.competences), K.defCfg(cls, nb)], graine: 55 + idx, base: 70000, baseSel: 600000, nSel: 60 });
  o.wMien = win(mk(rm.cfg), b, 300, NEW + idx * 10000);
  var res = AG.combat.simuler(a, b, 4242 + idx), st = AG.analyse.combat(res, a, b), cs = AG.analyse.conseils(st, a, b);
  o.conseils = []; var tout = a;
  cs.forEach(function (x) { var e = { id: x.id, titre: x.titre, genre: x.genre, gainTxt: x.gainTxt, nReg: (x.reglages || []).length, constat: x.constat, reglage: x.reglage }; if (x.reglages && x.reglages.length) { e.w = win(AG.analyse.appliquer(a, x), b, 300, NEW + idx * 10000); tout = AG.analyse.appliquer(tout, x); } o.conseils.push(e); });
  o.wTout = win(tout, b, 300, NEW + idx * 10000);
  // conseil « propre » alors qu'une amélioration existe ?
  o.dit = o.conseils.map(function (e) { return e.titre; });
  out.push(o);
  console.log(o.nom, '| mult', m.toFixed(2), '| base', K.pc(o.w0, 0), '| conseils(tout)', K.pc(o.wTout, 0), '(' + o.conseils.filter(function (e) { return e.nReg; }).length + '/' + o.conseils.length + ' avec gestes) | outil ' + K.pc(o.annAvant, 0) + '→' + K.pc(o.annApres, 0) + ' vrai ' + K.pc(o.wOutil, 0) + ' (' + (o.annMeilleur ? 'meilleur' : 'pas mieux') + ', ' + o.ms + ' ms) | mien ' + K.pc(o.wMien, 0) + ' | autres graines outil: ' + o.outilGraines.map(function (g) { return K.pc(g.vrai, 0); }).join(','));
  console.log('    conseils dits :', o.dit.join(' ; '));
});
fs.writeFileSync(__dirname + '/data/Q5b.json', JSON.stringify(out));
