/* Cherche l'ordre de priorité par défaut des six premières compétences de chaque classe (échanges de deux compétences voisines ou éloignées, poseur toujours avant ses consommateurs)
 * pour que les réglages par défaut (3, 4, 5 emplacements ; totaux 60, 300, 1000, 2000) donnent ~50 % à chaque classe. Affiche les listes à reporter dans PRIO_AUTO (src/competences.js).
 * node tests/ajuster_ordre.js [tours] [graines] */
'use strict';
var E = require('./equilibre.js'), AG = E.AG, CL = E.CLASSES;
var tours = Number(process.argv[2]) || 3, N = Number(process.argv[3]) || 24, T = [60, 300, 1000, 2000], NB = [3, 4, 5], X = AG.competences.liste;
var ord = {};
CL.forEach(function (c) { ord[c] = AG.competences.deClasse(c).filter(function (d) { return d.ordre <= 6; }).map(function (d) { return d.id; }); });
var vraie = AG.competences.configParDefaut;
// ordre de départ = celui de configParDefaut(cls, 6)
CL.forEach(function (c) { ord[c] = vraie(c, 6).map(function (x) { return x.id; }); if (ord[c].length < 6) ord[c] = AG.competences.deClasse(c).slice(0, 6).map(function (d) { return d.id; }); });
AG.competences.configParDefaut = function (cls, nb) {
  var l = AG.competences.deClasse(cls).filter(function (d) { return d.ordre <= 6; }).slice(0, Math.max(0, Math.min(5, Math.round(nb))));
  l.sort(function (a, b) { return ord[cls].indexOf(a.id) - ord[cls].indexOf(b.id); });
  return l.map(function (d, i) { return { id: d.id, niv: 1, mode: 'auto', prio: i + 1 }; });
};
function valide(c, o) {   // un poseur doit passer avant les consommateurs de son état
  var i, j;
  for (i = 0; i < o.length; i++) if (X[o[i]].consomme) for (j = i + 1; j < o.length; j++) if (X[o[j]].pose === X[o[i]].consomme) return false;
  return true;
}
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
var best = cout(), t;
console.log('départ ' + best.toFixed(3));
for (t = 0; t < tours; t++) {
  var gain = false;
  CL.forEach(function (c) {
    var o0 = ord[c].slice(), a, b;
    for (a = 0; a < 6; a++) for (b = a + 1; b < 6; b++) {
      var o = o0.slice(); var x = o[a]; o[a] = o[b]; o[b] = x;
      if (!valide(c, o) || o.join() === ord[c].join()) continue;
      var sauv = ord[c]; ord[c] = o; var v = cout();
      if (v < best - 1e-6) { best = v; gain = true; o0 = o.slice(); } else ord[c] = sauv;
    }
  });
  console.log('tour ' + t + ' coût ' + best.toFixed(3));
  if (!gain) break;
}
console.log(JSON.stringify(ord));
