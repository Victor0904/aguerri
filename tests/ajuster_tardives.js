/* Ajuste par classe la puissance des compétences tardives (rangs 7 à 12, absentes des réglages par défaut) pour que les réglages CHERCHÉS (contre le champ par défaut) donnent ~50 %
 * à chaque classe : les défauts ne bougent pas. Facteur appliqué à fx.deg, fx.conso.mult, fx.exec.mult, fx.si.mult.
 *   node tests/ajuster_tardives.js [tours=5] [emplacements=5,4] [evals=400]      affiche les facteurs par classe
 */
'use strict';
var E = require('./equilibre_opt.js'), AG = E.AG, CL = E.CL;
var tours = Number(process.argv[2]) || 5, NB = (process.argv[3] || '5,4').split(',').map(Number), EV = Number(process.argv[4]) || 400, L = AG.competences.liste;
var tard = {}, base = {}, fac = {};
CL.forEach(function (c) {
  fac[c] = 1; tard[c] = AG.competences.deClasse(c).filter(function (d) { return d.ordre >= 7; });
  tard[c].forEach(function (d) { var f = d.fx; base[d.id] = { deg: f.deg, conso: f.conso && f.conso.mult, exec: f.exec && f.exec.mult, si: f.si && f.si.mult }; });
});
function poser(c, k) {
  fac[c] = k;
  tard[c].forEach(function (d) { var f = d.fx, b = base[d.id]; if (b.deg) f.deg = b.deg * k; if (b.conso) f.conso.mult = b.conso * k; if (b.exec) f.exec.mult = b.exec * k; if (b.si) f.si.mult = b.si * k; });
}
function mesure() {
  var g = CL.map(function () { return 0; }), n = 0;
  NB.forEach(function (nb) {
    var champ = CL.map(function (c) { return E.perso(c, 300, E.defaut(c, nb)); }), A = {};
    CL.forEach(function (c, i) { A[c] = E.chercher(c, nb, champ, EV, 8, 11 + i, 1).comps; });
    var r = E.matrice(CL.map(function (c) { return E.perso(c, 300, A[c]); }), 60, 300);
    r.moy.forEach(function (x, i) { g[i] += x; }); n++;
  });
  return g.map(function (x) { return x / n; });
}
var t;
for (t = 0; t < tours; t++) {
  var g = mesure();
  console.log('tour ' + t + ' : ' + CL.map(function (c, i) { return c.slice(0, 4) + ' ' + (100 * g[i]).toFixed(0) + ' (x' + fac[c].toFixed(2) + ')'; }).join('  '));
  CL.forEach(function (c, i) { poser(c, Math.max(0.6, Math.min(1.7, fac[c] * (1 + 0.9 * (0.5 - g[i]))))); });
}
console.log(JSON.stringify(CL.map(function (c) { return [c, +fac[c].toFixed(3)]; })));
