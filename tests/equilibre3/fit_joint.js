/* Ajuste les coefficients [dégâts, vie] par classe et nombre d'emplacements : coût = défauts (priorité) + réglages A gelés (tag donné). Descente de coordonnées.
   node fit_joint.js <tagA> [tours=5] [wA=0.5] -> data/coefs_joint.json (n'écrit pas combat.js) */
'use strict';
var L = require('./lib3.js'), K = L.K, fs = require('fs'), tag = process.argv[2], tours = +process.argv[3] || 5, wA = process.argv[4] != null ? +process.argv[4] : 0.5;
var E = require('../equilibre.js'), CLS = L.AG.combat.CLASSES, CL = L.CL;
var A = {}; [3, 4, 5].forEach(function (nb) { A[nb] = CL.map(function (c) { return K.perso(c, 300, K.vm(JSON.parse(fs.readFileSync(__dirname + '/data/A3_' + tag + '_' + c + '_' + nb + '_1.json')).cfg, 1)); }); });
function coef(c, nb) { var t = CLS[c].coefs && CLS[c].coefs[nb]; return t || [CLS[c].coefDeg, CLS[c].coefPv]; }
function cout() {
  var tot = 0, tD = 0, tA = 0, pireD = 0, mn = 1, mx = 0;
  [3, 4, 5].forEach(function (nb) {
    [60, 300, 1000, 2000].forEach(function (t) {
      var r = E.classes(60, [t], [nb], true).tout[0];
      r.moy.forEach(function (m) { tD += Math.pow(Math.max(0, Math.abs(m - 0.5) - 0.03), 2) * 6 + (m - 0.5) * (m - 0.5) * 0.3; mn = Math.min(mn, m); mx = Math.max(mx, m); });
      r.M.forEach(function (l) { l.forEach(function (v) { if (v > 0.72) tD += Math.pow(v - 0.72, 2) * 4; pireD = Math.max(pireD, v); }); });
    });
    var m = L.matrice(A[nb], 40, 3300000 + nb);
    m.moy.forEach(function (x) { tA += Math.pow(Math.max(0, Math.abs(x - 0.5) - 0.08), 2) * 2; });
    m.duels.forEach(function (d) { if (d.v > 0.8) tA += Math.pow(d.v - 0.8, 2) * 1.5; });
  });
  return { c: tD + wA * tA, tD: tD, tA: tA, mn: mn, mx: mx, pireD: pireD };
}
CL.forEach(function (c) { CLS[c].coefs = CLS[c].coefs || {}; [3, 4, 5].forEach(function (nb) { CLS[c].coefs[nb] = coef(c, nb).slice(); }); });
var best = cout(), pas = 0.03;
console.log('départ', JSON.stringify(best));
for (var t = 0; t < tours; t++) {
  CL.forEach(function (c) { [3, 4, 5].forEach(function (nb) {
    [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(function (d) {
      var o = CLS[c].coefs[nb].slice(); CLS[c].coefs[nb] = [o[0] * (1 + d[0] * pas), o[1] * (1 + d[1] * pas)];
      var v = cout(); v.c += 0.5 * Math.pow(Math.max(0, 0.445 - v.mn), 2) * 20; if (v.c < best.c - 1e-9) best = v; else CLS[c].coefs[nb] = o;
    });
  }); });
  console.log('tour ' + t + ' ' + JSON.stringify(best));
  var out = {}; CL.forEach(function (c) { out[c] = {}; [3, 4, 5].forEach(function (nb) { out[c][nb] = CLS[c].coefs[nb].map(function (x) { return +x.toFixed(3); }); }); });
  fs.writeFileSync(__dirname + '/data/coefs_joint.json', JSON.stringify(out));
  pas *= 0.75;
}
