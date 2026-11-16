/* node chercher_B.js cls nb : meilleure réponse au champ « méta » (les six réglages trouvés par A, pool 12) -> data/B_<cls>_<nb>.json */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var cls = process.argv[2], nb = +process.argv[3], T = 300, t0 = Date.now();
var A = {}; K.CLASSES.forEach(function (c) { A[c] = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_' + T + '.json')); });
var meta = K.CLASSES.map(function (c) { return K.perso(c, T, K.versMoteur(A[c].cfg)); });
var o = { cls: cls, total: T, nb: nb, pool: K.ids(cls, 12), advs: meta, n: 12, base: 3000, restarts: 5, iters: 1500, depart: A[cls].cfg, graine: 99 + nb, nVal: 40, baseVal: 600000 };
var r = K.chercher(o), f = K.finaliser(r, o), a1 = K.perso(cls, T, K.versMoteur(A[cls].cfg)), a2 = K.perso(cls, T, K.versMoteur(f.c));
var df = K.champ(T, nb);
var out = { cls: cls, nb: nb, cfg: f.c, round1: A[cls].cfg, sec: (Date.now() - t0) / 1000,
  r2VsMeta: K.evaluer(a2, meta, 100, 910000).win, r1VsMeta: K.evaluer(a1, meta, 100, 910000).win,
  defVsMeta: K.evaluer(K.perso(cls, T, K.defaut(cls, nb)), meta, 100, 910000).win, r2VsDef: K.evaluer(a2, df, 100, 910000).win, top: r.top.slice(0, 6).map(function (t) { return t.c; }) };
fs.writeFileSync(__dirname + '/data/B_' + cls + '_' + nb + '.json', JSON.stringify(out));
console.log('B', cls, nb, 'déf/méta', K.pc(out.defVsMeta), 'r1/méta', K.pc(out.r1VsMeta), 'r2/méta', K.pc(out.r2VsMeta), 'r2/déf', K.pc(out.r2VsDef), out.sec.toFixed(0) + 's');
