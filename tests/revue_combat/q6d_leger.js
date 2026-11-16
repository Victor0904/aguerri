/* Q6 : les conseils de l'écran analyse, appliqués à la lettre, améliorent-ils le taux de victoire ? node q6_analyse.js */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG;
require('../../src/analyse.js');
var N = 300, BASE = 200000;
function ref(cls, n, comps, mult) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; r.competences = comps || r.competences; if (mult) Object.keys(r.stats).forEach(function (k) { r.stats[k] *= mult; }); return r; }
function G(cls, nb) { return K.defaut(cls, nb); }
function man(l, mode) { return l.map(function (x, i) { return typeof x === 'string' ? { id: x, niv: 1, mode: 'auto', prio: i + 1 } : x; }); }
var cas = [
  { nom: '1 guerrier, 4 emplacements, ordre approximatif, étage 25', a: ref('guerrier', 25, man(['frappe_lourde', 'cri_de_guerre', 'brise_garde', 'garde_de_fer'])), b: AG.tour.etage(25).combattant },
  { nom: '2 mage par défaut, 5 empl., étage 44', a: ref('mage', 44), b: AG.tour.etage(44).combattant },
  { nom: '3 archer timers approximatifs, 4 empl., étage 33', a: ref('archer', 33, [{ id: 'marque_du_chasseur', niv: 1, mode: 'timer', debut: 5, intervalle: 20 }, { id: 'tir_charge', niv: 1, mode: 'timer', debut: 5, intervalle: 20 }, { id: 'volee', niv: 1, mode: 'auto', prio: 1 }, { id: 'fleche_enflammee', niv: 1, mode: 'auto', prio: 2 }]), b: AG.tour.etage(33).combattant },
  { nom: '4 barde par défaut, 5 empl., étage 58', a: ref('barde', 58), b: AG.tour.etage(58).combattant },
  { nom: '5 assassin par défaut, 3 empl., étage 18', a: ref('assassin', 18), b: AG.tour.etage(18).combattant },
  { nom: '6 paladin par défaut, 5 empl., boss 60 (coup chargé)', a: ref('paladin', 60), b: AG.tour.etage(60).combattant },
  { nom: '7 mage par défaut, boss 40 (silence)', a: ref('mage', 40), b: AG.tour.etage(40).combattant },
  { nom: '8 guerrier par défaut, boss 20 (bouclier périodique)', a: ref('guerrier', 20), b: AG.tour.etage(20).combattant },
  { nom: '9 archer par défaut, duel contre mage réglé par défaut, T=300', a: K.perso('archer', 300, G('archer', 4), [], 'Ysolde'), b: K.perso('mage', 300, G('mage', 4)) },
  { nom: '10 barde par défaut, boss 80 (soin canalisé)', a: ref('barde', 80), b: AG.tour.etage(80).combattant },
  { nom: '11 paladin timers mauvais (30 s), 4 empl., étage 36', a: ref('paladin', 36, ['jugement', 'chatiment', 'imposition_des_mains', 'bouclier_sacre'].map(function (id, i) { return { id: id, niv: 1, mode: 'timer', debut: 2 + i, intervalle: 30 }; })), b: AG.tour.etage(36).combattant },
  { nom: '12 assassin ordre inversé, 5 empl., étage 52', a: ref('assassin', 52, G('assassin', 5).slice().reverse().map(function (x, i) { return { id: x.id, niv: 1, mode: 'auto', prio: i + 1 }; })), b: AG.tour.etage(52).combattant }
];
function win(a, b, base, n) { return K.evaluer(a, [b], n || N, base || BASE).win; }
function sim(a, b, base, n) { var d = 0, i, r, dur = 0; for (i = 0; i < (n || N); i++) { r = AG.combat.simuler(a, b, (base || BASE) + i, K.SANS); d += r.a.degats / r.duree; } return d / (n || N); }
// recale le niveau du joueur pour que le taux de victoire de départ soit entre 20 et 65 % (là où un conseil peut servir)
cas.forEach(function (c) {
  var base = JSON.parse(JSON.stringify(c.a.stats)), ms = [1, 0.97, 0.94, 0.92, 0.9, 0.88, 0.86, 0.84, 0.82], i, w;
  for (i = 0; i < ms.length; i++) { Object.keys(base).forEach(function (k) { c.a.stats[k] = base[k] * ms[i]; }); w = K.evaluer(c.a, [c.b], 100, 190000).win; if (w <= 0.65) break; }
  c.mult = ms[Math.min(i, ms.length - 1)];
});

var NS = [25, 44, 33, 58, 18, 60, 40, 20, 0, 80, 36, 52], res = [];
cas.forEach(function (c, k) {
  var n = NS[k], pool = K.ids(c.a.cls, n ? Math.min(12, 3 + Math.floor((n - 1) / 10)) : 12), nb = c.a.competences.length;
  var o = { cls: c.a.cls, nb: nb, pool: pool, advs: [c.b], n: 12, base: 2000, restarts: 1, iters: 300, depart: K.depuisMoteur(c.a.competences), graine: 40 + k, nVal: 12, baseVal: 600000,
    mk: function (comps) { return Object.assign({}, c.a, { competences: comps }); } };
  var t0 = Date.now(), r = K.chercher(o), f = K.finaliser(Object.assign({}, r, { top: r.top.slice(0, 1) }), o), ms = Date.now() - t0, w0 = K.evaluer(c.a, [c.b], 200, 960000).win, w1 = K.evaluer(o.mk(K.versMoteur(f.c)), [c.b], 200, 960000).win;
  // meilleur réglage obtenu en ne touchant qu'à l'ordre/timers (mêmes compétences)
  res.push({ cas: c.nom, base: w0, leger: w1, ms: ms });
  console.log(c.nom.slice(0, 70).padEnd(72), '[×' + c.mult + ']', 'départ', K.pc(w0, 0), '% -> recherche légère (300 essais, ' + ms + ' ms) ', K.pc(w1, 0), '%');
});
fs.writeFileSync(__dirname + '/data/Q6d.json', JSON.stringify(res));
