/* Équilibre 3 : outils communs (mesure sur réglages par défaut et optimisés, durées, hasard, niveaux). */
'use strict';
var K = require('../contre_combat/lib.js');
var AG = K.AG, CL = K.CLASSES, SANS = K.SANS;
if (process.env.COEFS) { var _c = JSON.parse(process.env.COEFS); Object.keys(_c).forEach(function (k) { AG.combat.CLASSES[k].coefs = _c[k]; }); if (AG.combat.etalonner) AG.combat.etalonner(); }   // essais : COEFS='{"guerrier":{"3":[1,1],"4":[1,1],"5":[1,1]}}'
var fs = require('fs'), path = require('path');
if (process.env.RJ) { var _r = JSON.parse(process.env.RJ); Object.keys(_r).forEach(function (k) { AG.combat.R[k] = _r[k]; }); if (AG.combat.etalonner) AG.combat.etalonner(); }   // essais : RJ='{"USURE_DEBUT":40}'
if (process.env.SK) { var _s = JSON.parse(process.env.SK); Object.keys(_s).forEach(function (id) { var fx = AG.competences.liste[id].fx; Object.keys(_s[id]).forEach(function (k) { fx[k] = _s[id][k]; }); }); }   // essais : SK='{"colere_divine":{"si":{"etourdi":true,"mult":2.6}}}'
function f0(x) { return (100 * x).toFixed(0); }
/* matrice cfgs[i] (classe i) contre cfgs[j], n graines x 2 côtés, durées recueillies */
function matrice(P, n, base, st) {
  var M = [], i, j, w, g, r, N = 0;
  st = st || { n: 0, lt5: 0, lt6: 0, temps: 0, somme: 0, parClasse: {}, duelTemps: {} };
  CL.forEach(function (c) { st.parClasse[c] = st.parClasse[c] || { n: 0, lt5: 0, lt6: 0, temps: 0, min: 99 }; });
  for (i = 0; i < 6; i++) { M.push([]); M[i][i] = 0.5; }
  function noter(r, ci, cj) {
    st.n++; st.somme += r.duree; if (r.duree < 5) st.lt5++; if (r.duree < 6) st.lt6++; if (r.fin === 'temps') st.temps++;
    [ci, cj].forEach(function (c) { var s = st.parClasse[c]; s.n++; if (r.duree < 5) s.lt5++; if (r.duree < 6) s.lt6++; if (r.fin === 'temps') s.temps++; if (r.duree < s.min) s.min = r.duree; });
    if (r.fin === 'temps') { var k = ci + '/' + cj; st.duelTemps[k] = (st.duelTemps[k] || 0) + 1; }
    st.dmin = Math.min(st.dmin == null ? 99 : st.dmin, r.duree);
  }
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) {
    w = 0;
    for (g = 0; g < n; g++) {
      r = AG.combat.simuler(P[i], P[j], base + 1000 * (i * 6 + j) + g, SANS); if (r.vainqueur === 'a') w++; noter(r, CL[i], CL[j]);
      r = AG.combat.simuler(P[j], P[i], base + 1000 * (i * 6 + j) + 7919 + g, SANS); if (r.vainqueur === 'b') w++; noter(r, CL[i], CL[j]);
    }
    M[i][j] = w / (2 * n); M[j][i] = 1 - M[i][j];
  }
  var moy = M.map(function (l, a) { var s = 0; l.forEach(function (x, b) { if (b !== a) s += x; }); return s / 5; });
  var duels = [];
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) duels.push({ v: Math.max(M[i][j], M[j][i]), q: M[i][j] >= 0.5 ? CL[i] + '>' + CL[j] : CL[j] + '>' + CL[i] });
  duels.sort(function (a, b) { return b.v - a.v; });
  return { M: M, moy: moy, duels: duels, pire: duels[0], n75: duels.filter(function (d) { return d.v >= 0.75; }).length, n70: duels.filter(function (d) { return d.v >= 0.70; }).length, n80: duels.filter(function (d) { return d.v > 0.80; }).length, st: st };
}
function affiche(tag, m) {
  var s = m.st;
  console.log(tag + ' globaux ' + m.moy.map(function (x, i) { return CL[i].slice(0, 3) + ' ' + f0(x); }).join(' ') + ' | pire ' + m.pire.q + ' ' + f0(m.pire.v) + ' | >=75: ' + m.n75 + ' >=70: ' + m.n70 + ' | durée moy ' + (s.somme / s.n).toFixed(1) + ' min ' + s.dmin.toFixed(1) + ' | <5s ' + (100 * s.lt5 / s.n).toFixed(1) + '% <6s ' + (100 * s.lt6 / s.n).toFixed(1) + '% temps ' + (100 * s.temps / s.n).toFixed(1) + '%');
}
module.exports = { K: K, AG: AG, CL: CL, SANS: SANS, matrice: matrice, affiche: affiche, f0: f0, fs: fs, path: path };
