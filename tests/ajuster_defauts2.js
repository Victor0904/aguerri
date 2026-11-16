/* Ajuste les dégâts (fx.deg) des compétences des réglages par défaut (rangs 1 à 6 de chaque classe) et le coefficient de classe pour que les réglages par défaut
 * (3, 4, 5 emplacements ; totaux 60, 300, 1000, 2000) donnent ~50 % à chaque classe et aucun duel au-delà de 70 %.
 * Affiche les facteurs à reporter dans src/competences.js (script /tmp/appliquer par `python3`), sans rien écrire. node tests/ajuster_defauts2.js [tours] [graines] */
'use strict';
var E = require('./equilibre.js'), AG = E.AG, CL = E.CLASSES;
var tours = Number(process.argv[2]) || 6, N = Number(process.argv[3]) || 24, T = [60, 300, 1000, 2000], NB = [3, 4, 5];
var K = AG.combat.CLASSES, L = AG.competences.liste, fac = {}, base = {};
var cle = {};   // paramètre -> { def, get, set }
CL.forEach(function (c) {
  AG.competences.deClasse(c).slice(0, 6).forEach(function (d) {
    if (d.fx.deg > 0) { fac[d.id] = 1; base[d.id] = d.fx.deg; cle[d.id] = function (f) { d.fx.deg = base[d.id] * f; }; }
    if (d.fx.conso && d.fx.conso.mult > 0) { var k = d.id + '#conso'; fac[k] = 1; base[k] = d.fx.conso.mult; cle[k] = function (f) { d.fx.conso.mult = base[k] * f; }; }
  });
  var kc = c + '#classe'; fac[kc] = 1; base[kc] = K[c].coefDeg || 1; cle[kc] = function (f) { K[c].coefDeg = base[kc] * f; K[c].coefPv = base[kc] * f; };
});
function cout() {
  var tot = 0, i, j;
  T.forEach(function (t) { NB.forEach(function (nb) {
    var P = CL.map(function (c) { return E.perso(c, t, nb); }), M = [];
    for (i = 0; i < 6; i++) M.push([]);
    for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { var w = E.duel(P[i], P[j], N, 1000 * (i * 6 + j) + t); M[i][j] = w; M[j][i] = 1 - w; }
    for (i = 0; i < 6; i++) { var s = 0; for (j = 0; j < 6; j++) if (j !== i) { s += M[i][j]; if (M[i][j] > 0.7) tot += 2 * (M[i][j] - 0.7) * (M[i][j] - 0.7); } s /= 5; tot += (s - 0.5) * (s - 0.5); }
  }); });
  return tot;
}
function poser(id, f) { fac[id] = f; cle[id](f); }
var best = cout(), pas = 0.06, t, ids = Object.keys(fac), k;
console.log('départ ' + best.toFixed(3));
for (t = 0; t < tours; t++) {
  var ordre = ids.slice().sort(function (a, b) { return ((a * 7 + t) % 5) - ((b * 3 + t) % 5) || (a < b ? -1 : 1); });
  ordre.forEach(function (id) {
    [-1, 1].forEach(function (d) {
      var f0 = fac[id], f1 = Math.max(0.7, Math.min(1.45, f0 * (1 + d * pas)));
      if (f1 === f0) return;
      poser(id, f1); var v = cout();
      if (v < best - 1e-6) best = v; else poser(id, f0);
    });
  });
  console.log('tour ' + t + ' coût ' + best.toFixed(3) + ' pas ' + pas.toFixed(3));
  pas *= 0.78;
}
console.log(JSON.stringify(Object.keys(fac).filter(function (id) { return Math.abs(fac[id] - 1) > 0.004; }).map(function (id) { return [id, +fac[id].toFixed(3), base[id]]; })));
