/* node chercher_D.js cls nb : valeur de chaque compétence = meilleur réglage possible SANS elle, contre le champ difficile (méta round 1 + défauts) -> data/D_<cls>_<nb>.json */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var cls = process.argv[2], nb = +process.argv[3], T = 300, t0 = Date.now();
var A = {}; K.CLASSES.forEach(function (c) { A[c] = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_' + T + '.json')); });
var meta = K.CLASSES.map(function (c) { return K.perso(c, T, K.versMoteur(A[c].cfg)); }), df = K.champ(T, nb), advs = meta.concat(df);
var B = JSON.parse(fs.readFileSync(__dirname + '/data/B_' + cls + '_' + nb + '.json'));
var all = K.ids(cls, 12), res = {};
function lance(pool, graine) {
  var o = { cls: cls, total: T, nb: nb, pool: pool, advs: advs, n: 6, base: 8000, restarts: 3, iters: 1000, depart: B.cfg.filter(function (x) { return pool.indexOf(x.id) >= 0; }).length === nb ? B.cfg : null, graine: graine, nVal: 30, baseVal: 800000 };
  var r = K.chercher(o), f = K.finaliser(r, o); return { cfg: f.c, test: K.evaluer(K.perso(cls, T, K.versMoteur(f.c)), advs, 60, 930000).win };
}
res.base = lance(all, 11);
all.forEach(function (id, i) { res[id] = lance(all.filter(function (x) { return x !== id; }), 20 + i); });
fs.writeFileSync(__dirname + '/data/D_' + cls + '_' + nb + '.json', JSON.stringify({ cls: cls, nb: nb, res: res, sec: (Date.now() - t0) / 1000 }));
console.log('D', cls, nb, 'base', K.pc(res.base.test), all.map(function (id) { return id.slice(0, 8) + ' ' + K.pc(res[id].test, 0); }).join(' | '), ((Date.now() - t0) / 1000).toFixed(0) + 's');
