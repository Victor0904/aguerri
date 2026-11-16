/* Ajuste, classe par classe, l'échelle des dégâts/soins des compétences tardives (ordre 7 à 12) sur des réglages gelés (data/<tag>_<nb>.json, réglage A),
 * sans toucher aux défauts (qui n'emploient que les compétences d'ordre 1 à 6).
 *   node tests/equilibre2/fit_maitrise.js <tag> [tours=6] [graines=40]  -> affiche les échelles ; `cuire` les écrit dans src/competences.js */
'use strict';
var fs = require('fs'), path = require('path');
var E = require('./opt.js'), AG = E.AG, CL = E.CL;
var tag = process.argv[2] || 'c6', tours = Number(process.argv[3]) || 6, N = Number(process.argv[4]) || 40;
var base = {}, M = {};
CL.forEach(function (c) { M[c] = 1; AG.competences.deClasse(c).forEach(function (d) { if (d.ordre >= 7) base[d.id] = JSON.parse(JSON.stringify(d.fx)); }); });
function appliquer(c, m) {
  AG.competences.deClasse(c).forEach(function (d) {
    if (d.ordre < 7) return; var b = base[d.id], f = d.fx;
    if (b.deg) f.deg = b.deg * m; if (b.soin) f.soin = b.soin * m; if (b.soinPv) f.soinPv = b.soinPv * m;
    if (b.bouclier) { if (b.bouclier.pv) f.bouclier.pv = b.bouclier.pv * m; if (b.bouclier.soin) f.bouclier.soin = b.bouclier.soin * m; }
  });
}
var CFG = {}; [3, 4, 5].forEach(function (nb) { var o = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', tag + '_' + nb + '.json'))); CFG[nb] = CL.map(function (c) { return o.A[c].comps; }); });
function cout() {
  var tot = 0, det = [];
  [3, 4, 5].forEach(function (nb, k) {
    var r = E.matrice(CL.map(function (c, i) { return E.perso(c, 300, CFG[nb][i]); }), N, 300 + 17 * k);
    r.moy.forEach(function (m) { tot += Math.pow(Math.max(0, Math.abs(m - 0.5) - 0.04), 2) * 4; });
    r.M.forEach(function (l) { l.forEach(function (v) { if (v > 0.8) tot += Math.pow(v - 0.8, 2) * 2; }); });
    det.push(r.moy.map(function (x) { return Math.round(x * 100); }).join('/'));
  });
  return { c: tot, det: det.join('  |  ') };
}
var best = cout(), pas = 0.12, t;
console.log('départ ' + best.c.toFixed(3) + ' : ' + best.det);
for (t = 0; t < tours; t++) {
  CL.forEach(function (c) {
    [-1, 1].forEach(function (d) {
      var m0 = M[c]; M[c] = m0 * (1 + d * pas); if (M[c] < 0.6 || M[c] > 1.8) { M[c] = m0; return; } appliquer(c, M[c]);
      var v = cout(); if (v.c < best.c - 1e-9) best = v; else { M[c] = m0; appliquer(c, m0); }
    });
  });
  console.log('tour ' + t + ' ' + best.c.toFixed(3) + ' : ' + best.det + ' | ' + CL.map(function (c) { return c.slice(0, 3) + ' ' + M[c].toFixed(2); }).join(' '));
  pas *= 0.75;
}
console.log(JSON.stringify(M));
