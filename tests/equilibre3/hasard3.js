/* Hasard, protocole de la contre-visite (q4.js sections 2 et 3, sans rien écrire) : part de combats « à l'envers » (15 paires, 400 combats, réglages par défaut 4 empl., total 300)
   et largeur 25->75 % en points de caractéristiques (6 duels, grille 0,85–1,2, régression logit). node hasard3.js [graines=200] */
'use strict';
require('./lib3.js'); var K = require('../contre_combat/lib.js'), AG = K.AG, R = AG.combat.R, CL = K.CLASSES, NS = +process.argv[2] || 200, TOT = 300, NB = 4;
function P(cls, mult) { return K.perso(cls, TOT * (mult || 1), K.defMoteur(cls, NB, 1)); }
function wr(a, b, ns, base) { var w = 0, i; for (i = 0; i < ns; i++) { if (AG.combat.simuler(a, b, base + i, K.SANS).vainqueur === 'a') w++; if (AG.combat.simuler(b, a, base + 7919 + i, K.SANS).vainqueur === 'b') w++; } return w / (2 * ns); }
var DUELS = [['guerrier', 'assassin'], ['archer', 'barde'], ['mage', 'paladin'], ['guerrier', 'mage'], ['assassin', 'archer'], ['barde', 'paladin']];
var PAIRES = []; CL.forEach(function (a, i) { CL.forEach(function (b, j) { if (j > i) PAIRES.push([a, b]); }); });
var mino = PAIRES.map(function (pr, idx) { var w = wr(P(pr[0]), P(pr[1]), NS, 9100000 + idx * 1000); return Math.min(w, 1 - w); });
var GR = [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2], tot = 0, tot9 = 0;
DUELS.forEach(function (d) {
  var xs = [], ys = [];
  GR.forEach(function (g) { var q = wr(P(d[0], g), P(d[1]), NS, 9200000); if (q > 0.03 && q < 0.97) { xs.push(Math.log(g)); ys.push(Math.log(q / (1 - q))); } });
  var n = xs.length, mx = xs.reduce(function (a, b) { return a + b; }, 0) / n, my = ys.reduce(function (a, b) { return a + b; }, 0) / n, sxy = 0, sxx = 0;
  xs.forEach(function (x, i) { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
  var k = sxy / sxx; tot += 2 * Math.log(3) / k * 100; tot9 += 2 * Math.log(9) / k * 100;
});
console.log('à l\'envers (moyenne des 15 paires) ' + (100 * mino.reduce(function (a, b) { return a + b; }, 0) / mino.length).toFixed(1) + ' % ; largeur 25->75 ' + (tot / DUELS.length).toFixed(2) + ' pts ; 10->90 ' + (tot9 / DUELS.length).toFixed(2) + ' pts (' + 2 * NS + ' combats par point)');
