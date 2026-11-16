/* Ajuste coefDeg/coefPv (un coefficient par classe, les deux liés ou non) pour équilibrer les réglages par défaut.
 *   node tests/equilibre2/fit_defauts.js [tours=8] [graines=60] [lies=1]    (n'écrit rien : affiche le JSON des coefficients ; appliquer avec appliquer_coefs.js) */
'use strict';
var E = require('../equilibre.js'), AG = E.AG, CL = E.CLASSES, K = AG.combat.CLASSES;
var tours = Number(process.argv[2]) || 8, N = Number(process.argv[3]) || 60, lies = process.argv[4] !== '0';
var CTX = []; [3, 4, 5].forEach(function (nb) { [60, 300, 2000].forEach(function (t) { CTX.push([t, nb]); }); });
function cout() {
  var tot = 0, pire = 0, mn = 1, mx = 0;
  CTX.forEach(function (c, k) {
    var r = E.classes(N, [c[0]], [c[1]], true).tout[0];
    r.moy.forEach(function (m) { tot += Math.pow(Math.max(0, Math.abs(m - 0.5) - 0.025), 2) * 3 + (m - 0.5) * (m - 0.5) * 0.3; if (m < mn) mn = m; if (m > mx) mx = m; });
    r.M.forEach(function (l) { l.forEach(function (v) { if (v > 0.68) tot += (v - 0.68) * (v - 0.68) * 1.5; if (v > pire) pire = v; }); });
  });
  return { c: tot, mn: mn, mx: mx, pire: pire };
}
var best = cout(), pas = 0.06, t;
function etat() { return CL.map(function (c) { return c.slice(0, 4) + ' ' + (K[c].coefDeg || 1).toFixed(3) + '/' + (K[c].coefPv || 1).toFixed(3); }).join('  '); }
console.log('départ coût ' + best.c.toFixed(3) + ' min ' + (100 * best.mn).toFixed(0) + ' max ' + (100 * best.mx).toFixed(0) + ' pire duel ' + (100 * best.pire).toFixed(0));
for (t = 0; t < tours; t++) {
  CL.forEach(function (c) {
    [[-1, -1], [1, 1]].concat(lies ? [] : [[-1, 1], [1, -1], [-1, 0], [1, 0], [0, -1], [0, 1]]).forEach(function (d) {
      var D0 = K[c].coefDeg || 1, P0 = K[c].coefPv || 1;
      K[c].coefDeg = D0 * (1 + d[0] * pas); K[c].coefPv = P0 * (1 + d[1] * pas);
      var v = cout();
      if (v.c < best.c - 1e-9) best = v; else { K[c].coefDeg = D0; K[c].coefPv = P0; }
    });
  });
  console.log('tour ' + t + ' coût ' + best.c.toFixed(3) + ' min ' + (100 * best.mn).toFixed(0) + ' max ' + (100 * best.mx).toFixed(0) + ' pire ' + (100 * best.pire).toFixed(0) + ' | ' + etat());
  pas *= 0.75;
}
console.log(JSON.stringify(CL.map(function (c) { return [c, +(K[c].coefDeg || 1).toFixed(3), +(K[c].coefPv || 1).toFixed(3)]; })));
