/* Q4 : hasard. node q4.js */
'use strict';
var K = require('./lib.js'), AG = K.AG, R = AG.combat.R, CL = K.CLASSES, fs = require('fs');
var out = {}, TOT = 300, NB = 4;
function P(cls, mult, comps) { return K.perso(cls, TOT * (mult || 1), comps || K.defMoteur(cls, NB, 1)); }
function winrate(a, b, ns, base) { var w = 0, i; for (i = 0; i < ns; i++) { if (AG.combat.simuler(a, b, base + i, K.SANS).vainqueur === 'a') w++; if (AG.combat.simuler(b, a, base + 7919 + i, K.SANS).vainqueur === 'b') w++; } return w / (2 * ns); }
function med(l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s[s.length >> 1]; }
/* 1. séries de 50 graines à réglage fixe, 6 duels */
var DUELS = [['guerrier', 'assassin'], ['archer', 'barde'], ['mage', 'paladin'], ['guerrier', 'mage'], ['assassin', 'archer'], ['barde', 'paladin']];
out.series = DUELS.map(function (d) {
  var a = P(d[0]), b = P(d[1]), w = 0, dur = [], hp = [], crw = [], i, r, tps = 0;
  for (i = 0; i < 50; i++) { r = AG.combat.simuler(a, b, 9000000 + i, K.SANS); if (r.vainqueur === 'a') w++; dur.push(r.duree); hp.push(r.vainqueur === 'a' ? r.a.pvFin / r.a.pvMax : r.b.pvFin / r.b.pvMax); if (r.fin === 'temps') tps++; }
  return { duel: d.join('>'), win: w / 50, durMin: Math.min.apply(null, dur), durMed: med(dur), durMax: Math.max.apply(null, dur), hpVainqueurMed: med(hp), temps: tps };
});
/* 2. ablation des sources de hasard : 15 paires, 400 combats (200 graines x 2 côtés) */
var SAVE = { CRIT_MAX: R.CRIT_MAX, ESQ_MAX: R.ESQ_MAX, FORME: R.FORME, VAR: R.VAR }, COND = {
  'tout': {}, 'sans forme du jour': { FORME: 0 }, 'sans variation des dégâts': { VAR: 0 }, 'sans critiques': { CRIT_MAX: 0 }, 'sans esquives': { ESQ_MAX: 0 },
  'sans critiques ni esquives': { CRIT_MAX: 0, ESQ_MAX: 0 }, 'sans les quatre': { CRIT_MAX: 0, ESQ_MAX: 0, FORME: 0, VAR: 0 } };
var PAIRES = []; CL.forEach(function (a, i) { CL.forEach(function (b, j) { if (j > i) PAIRES.push([a, b]); }); });
out.ablation = {};
Object.keys(COND).forEach(function (k) {
  Object.keys(SAVE).forEach(function (x) { R[x] = SAVE[x]; }); Object.keys(COND[k]).forEach(function (x) { R[x] = COND[k][x]; });
  var mino = [], tranchees = 0;
  PAIRES.forEach(function (pr, idx) { var w = winrate(P(pr[0]), P(pr[1]), 200, 9100000 + idx * 1000); var m = Math.min(w, 1 - w); mino.push(m); if (m < 0.02) tranchees++; });
  out.ablation[k] = { minoritaire: mino.reduce(function (a, b) { return a + b; }, 0) / mino.length, tranchees: tranchees, parPaire: mino };
});
Object.keys(SAVE).forEach(function (x) { R[x] = SAVE[x]; });
/* 3. largeur du hasard : taux de victoire en fonction du rapport de caractéristiques, logistique ajustée */
var GRILLE = [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2];
out.largeur = DUELS.map(function (d) {
  var pts = GRILLE.map(function (g) { return [g, winrate(P(d[0], g), P(d[1]), 300, 9200000)]; });
  // régression logit sur les points entre 3 % et 97 %
  var xs = [], ys = []; pts.forEach(function (q) { if (q[1] > 0.03 && q[1] < 0.97) { xs.push(Math.log(q[0])); ys.push(Math.log(q[1] / (1 - q[1]))); } });
  var n = xs.length, mx = xs.reduce(function (a, b) { return a + b; }, 0) / n, my = ys.reduce(function (a, b) { return a + b; }, 0) / n, sxy = 0, sxx = 0;
  xs.forEach(function (x, i) { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
  var k = sxy / sxx; return { duel: d.join('>'), pts: pts, k: k, w2575: 2 * Math.log(3) / k * 100, w1090: 2 * Math.log(9) / k * 100 };
});
/* 4. indicateur de chance */
function critiquesAttendus(c, adv) { return AG.combat.derive(c, adv); }
var vide = {}; // combattants sans compétence : coups de base seulement, on peut recalculer à la main
var cal = { crits: 0, att: 0, coups: 0, esq: 0, esqAtt: 0, tent: 0, theoCrit: 0, theoEsq: 0, n: 0 };
CL.forEach(function (ca, i) { CL.forEach(function (cb, j) {
  var a = P(ca, 1, []), b = P(cb, 1, []), fa = AG.combat.derive(a, b), fb = AG.combat.derive(b, a), s, r;
  for (s = 0; s < 200; s++) {
    r = AG.combat.simuler(a, b, 9300000 + s + 1000 * (i * 6 + j), K.SANS); var c = r.chance;
    cal.crits += c.a.crits + c.b.crits; cal.att += c.a.critAtt + c.b.critAtt; cal.coups += c.a.coups + c.b.coups; cal.esq += c.a.esq + c.b.esq; cal.esqAtt += c.a.esqAtt + c.b.esqAtt; cal.tent += c.a.tent + c.b.tent;
    cal.theoCrit += fa.critique * c.a.coups + fb.critique * c.b.coups; cal.theoEsq += fb.esquive * c.a.tent + fa.esquive * c.b.tent; cal.n++;
  }
}); });
out.calibrageSansCompetences = cal;
// avec compétences : z, verdict, victoire
var zs = [], ver = { favorable: [0, 0], moyen: [0, 0], defavorable: [0, 0] }, dif = { c: 0, e: 0, n: 0 }, tot = 0, vics = 0, evCrit = 0, csCrit = 0, parSide = { a: 0, b: 0 };
CL.forEach(function (ca, i) { CL.forEach(function (cb, j) {
  if (i === j) return;
  var a = P(ca), b = P(cb), s, r, ch;
  for (s = 0; s < 120; s++) {
    r = AG.combat.simuler(a, b, 9400000 + s + 1000 * (i * 6 + j), {});
    ch = AG.analyse.chance(r); if (!ch) continue;
    zs.push(ch.z); ver[ch.verdict][0]++; if (r.vainqueur === 'a') ver[ch.verdict][1]++;
    dif.c += (ch.toi.crits - ch.toi.att) + (ch.lui.crits - ch.lui.att); dif.e += (ch.toi.esq - ch.toi.esqAtt) + (ch.lui.esq - ch.lui.esqAtt); dif.n++;
    r.evts.forEach(function (e) { if (e.crit === true && (e.src === 'a' || e.src === 'b')) evCrit++; });
    csCrit += r.chance.a.crits + r.chance.b.crits; tot++; if (r.vainqueur === 'a') vics++;
  }
}); });
var mz = zs.reduce(function (a, b) { return a + b; }, 0) / zs.length, vz = zs.reduce(function (a, b) { return a + (b - mz) * (b - mz); }, 0) / zs.length;
out.indicateur = { n: zs.length, moyenneZ: mz, ecartTypeZ: Math.sqrt(vz), verdicts: ver, ecartCritMoyen: dif.c / dif.n, ecartEsqMoyen: dif.e / dif.n, evtsCritJournal: evCrit, critsMoteur: csCrit, victoireGlobale: vics / tot };
fs.writeFileSync(__dirname + '/data/Q4.json', JSON.stringify(out));
console.log(JSON.stringify({ series: out.series, ablation: Object.keys(out.ablation).map(function (k) { return k + ': ' + (100 * out.ablation[k].minoritaire).toFixed(1) + ' % (' + out.ablation[k].tranchees + '/15)'; }), largeur: out.largeur.map(function (x) { return x.duel + ' ' + x.w2575.toFixed(1) + ' / ' + x.w1090.toFixed(1); }), cal: cal, ind: out.indicateur }, null, 1));
