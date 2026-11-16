/* Recherche A (chaque classe contre le champ des réglages par défaut du même nombre d'emplacements), à chaud ou à froid.
   node opt3.js <tag> <cls> <nb> [niv=1] [evals=1200] [graine=1] [froid=0]  -> data/A3_<tag>_<cls>_<nb>_<niv>.json
   Départs (à chaud) : le réglage A du contre-visiteur, la meilleure recherche précédente du même tag, le défaut. Total 300 (niv 1) ou 1500 (niv > 1) comme phA.js. */
'use strict';
var L = require('./lib3.js'), K = L.K, fs = require('fs');
var tag = process.argv[2], cls = process.argv[3], nb = +process.argv[4], niv = +process.argv[5] || 1, evals = +process.argv[6] || 1200, graine = +process.argv[7] || 1, froid = process.argv[8] === '1';
var total = niv > 1 ? 1500 : 300, advs = K.champ(total, nb, niv), t0 = Date.now();
/* META=<tag> : le champ comprend aussi les réglages cherchés des cinq autres classes (fichiers A3_<tag>_*), c'est-à-dire la réponse au méta de la ronde précédente. */
if (process.env.META) L.CL.forEach(function (c) {
  if (c === cls) return;
  try { var d = JSON.parse(fs.readFileSync(__dirname + '/data/A3_' + process.env.META + '_' + c + '_' + nb + '_' + niv + '.json', 'utf8')); advs.push(K.perso(c, total, K.vm(d.cfg, niv))); } catch (e) { }
});
function lireSi(nom) { try { return JSON.parse(fs.readFileSync(__dirname + '/data/' + nom + '.json', 'utf8')); } catch (e) { return null; } }
var departs = [K.defCfg(cls, nb)];
if (!froid) {
  var vieux = lireSi('../../contre_combat/data/A_' + cls + '_' + nb + '_' + (niv > 10 ? 10 : niv)); if (vieux) departs.unshift(vieux.cfg);
  var prec = lireSi('A3_' + tag + '_' + cls + '_' + nb + '_' + niv); if (prec) departs.unshift(prec.cfg);
}
var r = K.chercher({ cls: cls, nb: nb, total: total, niv: niv, advs: advs, evals: evals, restarts: Math.min(3, departs.length), depart: departs, graine: graine * 100 + nb, nTrain: 8, nSel: 30, baseSel: 500000 + 1000 * graine });
var out = { tag: tag, cls: cls, nb: nb, niv: niv, total: total, cfg: r.cfg, top: r.top, ms: Date.now() - t0 };
fs.writeFileSync(__dirname + '/data/A3_' + tag + '_' + cls + '_' + nb + '_' + niv + '.json', JSON.stringify(out));
console.log(tag, cls, nb, niv, out.ms + ' ms');
