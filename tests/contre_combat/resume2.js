var K = require('./lib.js'), CL = K.CLASSES;
function f(x) { return x == null ? '  - ' : (100 * x).toFixed(0).padStart(3); }
function stat(M, nom) {
  var glob = M.map(function (l, i) { var s = 0, n = 0; l.forEach(function (x, j) { if (j !== i && x != null) { s += x; n++; } }); return s / n; });
  var worst = { v: 0.5, t: '' }, c70 = 0, c80 = 0, c90 = 0, cnt = 0;
  for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) if (i < j) { var v = Math.max(M[i][j], 1 - M[i][j]); cnt++; if (v >= 0.7) c70++; if (v >= 0.8) c80++; if (v >= 0.9) c90++; if (v > worst.v) worst = { v: v, t: M[i][j] > 0.5 ? CL[i] + '>' + CL[j] : CL[j] + '>' + CL[i] }; }
  return { glob: glob, worst: worst, c70: c70, c80: c80, c90: c90 };
}
var tab = [];
[1, 10].forEach(function (niv) { [3, 4, 5].forEach(function (nb) {
  var Q = K.lire('Q2_' + nb + '_' + niv); var o = { nb: nb, niv: niv };
  o.def = stat(Q.def); o.A = stat(Q.A); o.BB = stat(Q.BB);
  var bva = Q.BvsA.map(function (l) { var s = 0, n = 0; l.forEach(function (x) { if (x != null) { s += x; n++; } }); return s / n; });
  var avb = Q.AvsB.map(function (l, i) { var s = 0, n = 0; l.forEach(function (x, j) { if (j !== i) { s += x; n++; } }); return s / n; });
  o.BvsA = bva; o.AvsBmean = avb; tab.push(o);
  console.log('\n=== niv', niv, 'nb', nb);
  ['def', 'A', 'BB'].forEach(function (k) { var s = o[k]; console.log(k.padEnd(4), 'global', s.glob.map(f).join(' '), '| pire duel', f(s.worst.v), s.worst.t, '| >=70:', s.c70, '>=80:', s.c80, '>=90:', s.c90); });
  console.log('B contre le méta A (moy. contre les 5 autres)', bva.map(f).join(' '), '| A contre B (moy.)', avb.map(f).join(' '));
  console.log('matrice A:'); Q.A.forEach(function (l, i) { console.log(CL[i].padEnd(9), l.map(f).join(' ')); });
  console.log('B vs A (ligne=B_i, colonne=A_j):'); Q.BvsA.forEach(function (l, i) { console.log(CL[i].padEnd(9), l.map(f).join(' ')); });
  console.log('cfg A', Q.Acfg.join('\n      ')); console.log('cfg B', Q.Bcfg.join('\n      '));
});});
require('fs').writeFileSync('data/resume2.json', JSON.stringify(tab));
