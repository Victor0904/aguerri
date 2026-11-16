/* Les conseils appliqués à la lettre, puis le réglage proposé par la recherche (AG.analyse.chercher), sur 12 cas (cas et recalage du relecteur : tests/revue_combat/q6d_leger.js).
 * Taux de victoire mesuré sur 300 graines neuves. node tests/appliquer_conseils.js */
'use strict';
var K = require('./revue_combat/lib.js'), fs = require('fs'), AG = K.AG;
require('../src/analyse.js');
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


var out = [];
cas.forEach(function (c, k) {
  var vu = AG.combat.simuler(c.a, c.b, 5), st = AG.analyse.combat(vu, c.a, c.b), cons = AG.analyse.conseils(st, c.a, c.b), comps = c.a.competences, w0 = win(c.a, c.b, 960000, 300);
  // 1. conseils précis appliqués ensemble (un à un, en gardant ceux qui aident déjà sur le combat vu)
  var a1 = c.a, k1 = 0;
  cons.forEach(function (cs) { if (cs.reglages && cs.reglages.length && cs.verif !== false) { try { var r = AG.analyse.appliquer(a1, cs); if (r && r.competences) { a1 = r; k1++; } } catch (e) {} } });
  var w1 = win(a1, c.b, 960000, 300);
  // 2. recherche
  var H = AG.analyse.chercher(c.a, c.b, { emplacements: c.a.competences.length, connues: K.ids(c.a.cls, 12), manuel: true, graine: 40 + k }), res = H.finir();
  var a2 = Object.assign({}, c.a, { competences: res.comps }), w2 = win(a2, c.b, 960000, 300);
  out.push({ w0: w0, w1: w1, w2: w2, k1: k1, annonce: res.meilleur ? res.apres.taux : res.avant.taux, meilleur: res.meilleur });
  console.log(c.nom.slice(0, 62).padEnd(64), 'base', K.pc(w0, 0).padStart(3), '% | conseils', K.pc(w1, 0).padStart(3), '% (' + k1 + ') | recherche', K.pc(w2, 0).padStart(3), '% (annoncé ' + K.pc(res.meilleur ? res.apres.taux : res.avant.taux, 0) + ' %, ' + (res.meilleur ? 'proposé' : 'rien trouvé') + ')');
});
function moy(f) { return out.reduce(function (s, x) { return s + f(x); }, 0) / out.length; }
console.log('MOYENNE sur ' + out.length + ' cas : base ' + K.pc(moy(function (x) { return x.w0; }), 1) + ' %, après conseils ' + K.pc(moy(function (x) { return x.w1; }), 1) + ' %, après recherche ' + K.pc(moy(function (x) { return x.w2; }), 1) + ' %');
console.log('cas où le réglage proposé est moins bon que la base (> 3 points) : ' + out.filter(function (x) { return x.w2 < x.w0 - 0.03; }).length);
