/* node chercher_A.js cls nb pool(6|12) total [restarts] [iters]  -> data/A_<cls>_<nb>_<pool>_<total>.json
   Recherche du meilleur réglage contre le champ des six réglages par défaut (apprentissage), validation puis test sur d'autres graines. */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var cls = process.argv[2], nb = +process.argv[3], pl = +process.argv[4], total = +process.argv[5], restarts = +process.argv[6] || 5, iters = +process.argv[7] || 1500;
var advs = K.champ(total, nb), t0 = Date.now();
var o = { cls: cls, total: total, nb: nb, pool: K.ids(cls, pl), advs: advs, n: 12, base: 1000, restarts: restarts, iters: iters, depart: K.depuisMoteur(K.defaut(cls, nb)), graine: 1 + nb * 7 + pl, nVal: 40, baseVal: 500000 };
var r = K.chercher(o), f = K.finaliser(r, o);
var def = K.perso(cls, total, K.defaut(cls, nb)), tuned = K.perso(cls, total, K.versMoteur(f.c));
var out = { cls: cls, nb: nb, pool: pl, total: total, cfg: f.c, nbEval: r.nbEval, sec: (Date.now() - t0) / 1000,
  train: f.e.win, test: K.evaluer(tuned, advs, 100, 900000).win, defTest: K.evaluer(def, advs, 100, 900000).win,
  top: r.top.slice(0, 6).map(function (t) { return t.c; }) };
fs.writeFileSync(__dirname + '/data/A_' + cls + '_' + nb + '_' + pl + '_' + total + '.json', JSON.stringify(out));
console.log(cls, nb, pl, total, 'def', K.pc(out.defTest), 'réglé', K.pc(out.test), (out.sec).toFixed(0) + 's');
