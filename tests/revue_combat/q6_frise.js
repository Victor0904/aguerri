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

function sparring(cbt) { var m = AG.tour.mannequin(), tot = 0, n = 0, k; for (k in cbt.stats) { tot += cbt.stats[k]; n++; } var moy = Math.max(1, tot / Math.max(1, n)); K.STATS.forEach(function (s2) { m.stats[s2] = moy; }); m.mods = { pv: 80, degats: 1 }; return m; }
var rows = [], gl = { nCasts: 0, absErrCount: 0, firstErr: [], comboPred: 0, comboReal: 0, nConso: 0, dureeFrise: 0, dureeReelle: 0 };
cas.forEach(function (c) {
  var pred = AG.combat.simuler(c.a, sparring(c.a), 4242), par = {};
  pred.evts.forEach(function (e) { if ((e.src === 'a' && e.type === 'competence' && e.comp && !e.incantee) || (e.src === 'b' && e.type === 'esquive' && e.comp)) (par[e.comp] = par[e.comp] || []).push(e); });
  var N = 60, reel = {}, durs = [], g, r;
  for (g = 0; g < N; g++) {
    r = AG.combat.simuler(c.a, c.b, 11000 + g); durs.push(r.duree);
    r.evts.forEach(function (e) { if ((e.src === 'a' && e.type === 'competence' && e.comp && !e.incantee) || (e.src === 'b' && e.type === 'esquive' && e.comp)) { var o = reel[e.comp] || (reel[e.comp] = { n: [], t1: [], combo: 0, vide: 0 }); o.n[g] = (o.n[g] || 0) + 1; if (o.n[g] === 1) o.t1[g] = e.t; if (e.consomme) o.combo++; else if (L(e.comp).consomme) o.vide++; } });
  }
  function L(id) { return AG.competences.liste[id]; }
  var dm = durs.reduce(function (a, b) { return a + b; }, 0) / N;
  c.a.competences.forEach(function (x) {
    var id = x.id, p = (par[id] || []).filter(function (e) { return e.t <= dm; }), rr = reel[id] || { n: [], t1: [], combo: 0, vide: 0 };
    var nr = 0, i; for (i = 0; i < N; i++) nr += rr.n[i] || 0; nr /= N;
    var t1r = rr.t1.filter(function (v) { return v != null; }), t1m = t1r.length ? t1r.reduce(function (a, b) { return a + b; }, 0) / t1r.length : null;
    var pc = (par[id] || []).filter(function (e) { return e.t <= dm && e.consomme; }).length, pv = (par[id] || []).filter(function (e) { return e.t <= dm && !e.consomme && L(id).consomme; }).length;
    var rc = rr.combo / N, rv = rr.vide / N;
    rows.push({ cas: c.nom.slice(0, 40), id: id, mode: x.mode, predCasts: p.length, realCasts: nr, t1p: p.length ? p[0].t : null, t1r: t1m, predCombo: pc, predVide: pv, realCombo: rc, realVide: rv, dur: dm, conso: !!L(id).consomme });
  });
});
console.log('cas | compétence | mode | lancers prévus (jusqu\'à la durée moyenne réelle) | lancers réels moyens | 1er lancer prévu / réel | combos+vides prévus / réels');
rows.forEach(function (r) { console.log(r.cas.padEnd(40), r.id.padEnd(20), (r.mode || 'auto').padEnd(5), String(r.predCasts).padStart(2), r.realCasts.toFixed(1).padStart(5), (r.t1p == null ? '  -' : r.t1p.toFixed(1)).padStart(5), (r.t1r == null ? '  -' : r.t1r.toFixed(1)).padStart(5), r.conso ? (r.predCombo + '+' + r.predVide + ' / ' + r.realCombo.toFixed(1) + '+' + r.realVide.toFixed(1)) : ''); });
var errC = rows.map(function (r) { return Math.abs(r.predCasts - r.realCasts); }), errT = rows.filter(function (r) { return r.t1p != null && r.t1r != null; }).map(function (r) { return Math.abs(r.t1p - r.t1r); });
var mean = function (l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; };
console.log('\nécart absolu moyen sur le nombre de lancers : ' + mean(errC).toFixed(2) + ' (moyenne de lancers réels ' + mean(rows.map(function (r) { return r.realCasts; })).toFixed(2) + ') ; écart absolu moyen du 1er lancer : ' + mean(errT).toFixed(2) + ' s');
var cr = rows.filter(function (r) { return r.conso; }); var tp = 0, tr = 0, vp = 0, vr = 0; cr.forEach(function (r) { tp += r.predCombo; vp += r.predVide; tr += r.realCombo; vr += r.realVide; });
console.log('combos : prévus ' + tp + ' contre ' + tr.toFixed(1) + ' réels ; lancers à vide prévus ' + vp + ' contre ' + vr.toFixed(1) + ' réels (sommes sur les consommateurs, durée réelle moyenne vs 90 s prévus)');
fs.writeFileSync(__dirname + '/data/Q6frise.json', JSON.stringify(rows));
