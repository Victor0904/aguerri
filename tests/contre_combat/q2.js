/* Q2 : équilibre entre classes. node q2.js <nb> <niv> : matrices défaut / A / B  -> data/Q2_<nb>_<niv>.json et B_<cls>_<nb>_<niv>.json */
'use strict';
var K = require('./lib.js');
var nb = +process.argv[2], niv = +process.argv[3], total = niv > 1 ? 1500 : 300, CL = K.CLASSES, BASE = 8000000, NS = 200;
function p(cls, cfg) { return K.perso(cls, total, K.vm(cfg, niv)); }
function duel(a, b, base) { var w = 0, i, N = 0; for (i = 0; i < NS; i++) { if (K.AG.combat.simuler(a, b, base + i, K.SANS).vainqueur === 'a') w++; if (K.AG.combat.simuler(b, a, base + 7919 + i, K.SANS).vainqueur === 'b') w++; N += 2; } return w / N; }
function matrice(cfgs, cfgs2) { // cfgs[i] contre cfgs2[j]
  var M = []; CL.forEach(function (ci, i) { M.push([]); CL.forEach(function (cj, j) { M[i][j] = (i === j && !cfgs2) ? 0.5 : duel(p(ci, cfgs[i]), p(cj, (cfgs2 || cfgs)[j]), BASE + 997 * (i * 6 + j)); }); });
  if (!cfgs2) CL.forEach(function (ci, i) { CL.forEach(function (cj, j) { if (j < i) M[i][j] = 1 - M[j][i]; }); });
  return M;
}
var Acfg = CL.map(function (c) { return K.lire('A_' + c + '_' + nb + '_' + niv).cfg; }), Dcfg = CL.map(function (c) { return K.defCfg(c, nb); });
var out = { nb: nb, niv: niv, total: total, def: matrice(Dcfg), A: matrice(Acfg) };
// B : meilleure réponse au méta A (les cinq autres classes en réglage A)
var Bcfg = CL.map(function (c, i) {
  var advs = CL.filter(function (x, j) { return j !== i; }).map(function (x) { return p(x, Acfg[CL.indexOf(x)]); });
  var r = K.chercher({ cls: c, nb: nb, total: total, niv: niv, advs: advs, evals: 2000, restarts: 2, depart: [Acfg[i], Dcfg[i]], graine: 700 + nb * 10 + i, base: 61000, baseSel: 530000, nSel: 30 });
  K.ecrire('B_' + c + '_' + nb + '_' + niv, { cfg: r.cfg }); return r.cfg;
});
out.Bcfg = Bcfg.map(K.cle); out.Acfg = Acfg.map(K.cle);
out.BvsA = CL.map(function (ci, i) { return CL.map(function (cj, j) { return i === j ? null : duel(p(ci, Bcfg[i]), p(cj, Acfg[j]), BASE + 50000 + 997 * (i * 6 + j)); }); });
out.BB = matrice(Bcfg);
out.AvsB = CL.map(function (ci, i) { return CL.map(function (cj, j) { return duel(p(ci, Acfg[i]), p(cj, Bcfg[j]), BASE + 90000 + 997 * (i * 6 + j)); }); });
K.ecrire('Q2_' + nb + '_' + niv, out);
console.log('fini', nb, niv);
