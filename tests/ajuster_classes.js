/* Ajuste coefDeg / coefPv des classes pour que les réglages par défaut (3, 4, 5 emplacements) donnent ~50 % à chacune. node tests/ajuster_classes.js [tours] */
'use strict';
var E = require('./equilibre_opt.js'), AG = E.AG, CL = E.CL;
var tours = Number(process.argv[2]) || 6, N = Number(process.argv[3]) || 50;
function glob() {
  var g = CL.map(function () { return 0; });
  [3, 4, 5].forEach(function (nb) { var r = E.matrice(CL.map(function (c) { return E.perso(c, 300, E.defaut(c, nb)); }), N, 100); r.moy.forEach(function (x, i) { g[i] += x / 3; }); });
  return g;
}
var gain = Number(process.argv[4]) || 0.5;
for (var t = 0; t < tours; t++) {
  gain *= (t ? 0.92 : 1);
  var g = glob();
  console.log('tour ' + t + ' : ' + CL.map(function (c, i) { return c.slice(0, 4) + ' ' + (100 * g[i]).toFixed(1) + ' (' + (AG.combat.CLASSES[c].coefDeg || 1).toFixed(3) + '/' + (AG.combat.CLASSES[c].coefPv || 1).toFixed(3) + ')'; }).join('  '));
  CL.forEach(function (c, i) { var K = AG.combat.CLASSES[c], e = 0.5 - g[i]; K.coefDeg = (K.coefDeg || 1) * (1 + gain * e); K.coefPv = (K.coefPv || 1) * (1 + gain * e); });
}
console.log(JSON.stringify(CL.map(function (c) { var K = AG.combat.CLASSES[c]; return [c, +(K.coefDeg || 1).toFixed(3), +(K.coefPv || 1).toFixed(3)]; })));
