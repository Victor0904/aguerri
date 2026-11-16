/* Phase A : recherche du meilleur réglage de chaque classe contre le champ des réglages par défaut.
   node phA.js <cls> <nb> <niv>   -> data/A_<cls>_<nb>_<niv>.json */
'use strict';
var K = require('./lib.js');
var cls = process.argv[2], nb = +process.argv[3], niv = +process.argv[4], total = niv > 1 ? 1500 : 300;
var advs = K.champ(total, nb, niv), res = [], t0 = Date.now();
var graines = niv === 1 ? [11, 22] : [11];
function mk(cfg) { return K.perso(cls, total, K.vm(cfg, niv)); }
graines.forEach(function (g) {
  var r = K.chercher({ cls: cls, nb: nb, total: total, niv: niv, advs: advs, evals: 3000, restarts: 3, depart: [K.defCfg(cls, nb)], graine: g * 100 + nb });
  res.push({ graine: g, cfg: r.cfg, top: r.top });
});
// choix entre les deux recherches sur des graines de sélection neuves
res.forEach(function (r) { r.sel2 = K.evaluer(mk(r.cfg), advs, 60, 3000000).score; });
res.sort(function (a, b) { return b.sel2 - a.sel2; });
var out = { cls: cls, nb: nb, niv: niv, total: total, cfg: res[0].cfg, autres: res.slice(1).map(function (r) { return r.cfg; }), tops: res.map(function (r) { return r.top; }) };
if (niv === 1) {
  var sc = K.chercher({ cls: cls, nb: nb, total: total, niv: niv, advs: advs, evals: 3000, restarts: 3, depart: [K.defCfg(cls, nb)], graine: 33 * 100 + nb, sansCond: true });
  out.cfgSansCond = sc.cfg;
}
out.ms = Date.now() - t0;
K.ecrire('A_' + cls + '_' + nb + '_' + niv, out);
console.log(cls, nb, niv, out.ms + ' ms');
