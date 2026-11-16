/* node chercher_C.js cls nb : réglage spécialisé contre chaque classe adverse réglée (round 1) -> data/C_<cls>_<nb>.json
   matrice[j][k] = taux de victoire du réglage spécialisé contre j, joué contre k. */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var cls = process.argv[2], nb = +process.argv[3], T = 300, t0 = Date.now();
var A = {}; K.CLASSES.forEach(function (c) { A[c] = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_' + T + '.json')); });
var opp = K.CLASSES.map(function (c) { return K.perso(c, T, K.versMoteur(A[c].cfg)); });
var B = JSON.parse(fs.readFileSync(__dirname + '/data/B_' + cls + '_' + nb + '.json'));
var spec = [], M = [];
K.CLASSES.forEach(function (j, ji) {
  var o = { cls: cls, total: T, nb: nb, pool: K.ids(cls, 12), advs: [opp[ji]], n: 30, base: 5000, restarts: 4, iters: 1200, depart: B.cfg, graine: 5 + ji, nVal: 100, baseVal: 700000 };
  var r = K.chercher(o), f = K.finaliser(r, o); spec.push(f.c);
});
spec.forEach(function (c, ji) { M.push(opp.map(function (op) { return K.evaluer(K.perso(cls, T, K.versMoteur(c)), [op], 100, 920000).win; })); });
var gen = opp.map(function (op) { return K.evaluer(K.perso(cls, T, K.versMoteur(B.cfg)), [op], 100, 920000).win; });
var dfl = opp.map(function (op) { return K.evaluer(K.perso(cls, T, K.defaut(cls, nb)), [op], 100, 920000).win; });
var out = { cls: cls, nb: nb, spec: spec, M: M, generique: gen, defaut: dfl, sec: (Date.now() - t0) / 1000 };
fs.writeFileSync(__dirname + '/data/C_' + cls + '_' + nb + '.json', JSON.stringify(out));
console.log('C', cls, nb, 'diag', M.map(function (l, i) { return K.pc(l[i], 0); }).join(' '), 'gén', gen.map(function (x) { return K.pc(x, 0); }).join(' '), out.sec.toFixed(0) + 's');
