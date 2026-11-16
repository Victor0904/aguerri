/* Distribution des plus gros coups (part de la vie maximale de la cible) et des durées. node coups.js [niv] [nb] [n] */
'use strict';
var L = require('./lib3.js'), K = L.K, niv = +process.argv[2] || 1, nb = +process.argv[3] || 5, n = +process.argv[4] || 30;
var total = niv > 1 ? 1500 : 300, nivA = niv > 10 ? 10 : niv;
var A = L.CL.map(function (c) { return K.perso(c, total, K.vm(K.lire('A_' + c + '_' + nb + '_' + nivA).cfg, niv)); });
var hits = [], durs = [], i, j, g, r;
for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) for (g = 0; g < n; g++) {
  r = L.AG.combat.simuler(A[i], A[j], 5000 + g);
  durs.push(r.duree);
  var mx = 0, who = '';
  r.evts.forEach(function (e) { if (e.deg) { var pm = e.src === 'a' ? r.b.pvMax : r.a.pvMax, s = e.deg / pm; if (s > mx) { mx = s; who = (e.comp || e.type) + (e.crit ? '*' : ''); } } });
  hits.push({ s: mx, who: who, d: r.duree });
}
hits.sort(function (a, b) { return b.s - a.s; });
durs.sort(function (a, b) { return a - b; });
var q = function (p) { return hits[Math.floor(p * (hits.length - 1))].s.toFixed(2); };
console.log('niv', niv, 'nb', nb, 'plus gros coup / PV max: médiane', q(0.5), 'p90', q(0.1), 'p99', q(0.01), 'max', hits[0].s.toFixed(2), hits.slice(0, 5).map(function (h) { return h.who + ':' + h.s.toFixed(2); }).join(' '));
console.log('durées p1', durs[Math.floor(durs.length * 0.01)].toFixed(1), 'p5', durs[Math.floor(durs.length * 0.05)].toFixed(1), 'médiane', durs[Math.floor(durs.length / 2)].toFixed(1));
