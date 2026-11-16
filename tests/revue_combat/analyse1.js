/* Q1 : défaut / mauvais / réglé / aléatoire / caractéristiques. Lit data/A_*.json. Écrit data/Q1.json */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG;
var T = 300, out = { lignes: [], mauvais: {}, alea: {}, stats: {}, meta: {} };
function charger(cls, nb, pl, t) { var f = __dirname + '/data/A_' + cls + '_' + nb + '_' + pl + '_' + (t || T) + '.json'; return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; }
var BASE = 900000;
[3, 4, 5].forEach(function (nb) {
  var advs = K.champ(T, nb);
  K.CLASSES.forEach(function (cls) {
    var d = K.evaluer(K.perso(cls, T, K.defaut(cls, nb)), advs, 100, BASE).win, l = { cls: cls, nb: nb, defaut: d, mauv: {} };
    var m = K.mauvais(cls, nb);
    Object.keys(m).forEach(function (k) { l.mauv[k] = K.evaluer(K.perso(cls, T, m[k]), advs, 50, BASE).win; });
    // joueurs aléatoires : 150 réglages tirés au hasard dans les 6 premières, modes mélangés
    var R = K.rng(777 + nb * 13 + cls.length), ws = [], i;
    for (i = 0; i < 150; i++) { var c = K.aleatoire(cls, nb, K.ids(cls, 6), R, 0.35); ws.push(K.evaluer(K.perso(cls, T, K.versMoteur(c)), advs, 8, BASE).win); }
    ws.sort(function (a, b) { return a - b; });
    l.alea = { p10: ws[15], p25: ws[37], med: ws[75], p75: ws[112], p90: ws[135], max: ws[149], moy: ws.reduce(function (a, b) { return a + b; }) / ws.length };
    [12, 6].forEach(function (pl) { var a = charger(cls, nb, pl); l['regle' + pl] = a ? a.test : null; l['cfg' + pl] = a ? a.cfg : null; });
    out.lignes.push(l);
  });
});
// stats +5/10/20 % : défaut contre champ défaut, et réglé contre champ défaut
var S = [0.7, 0.8, 0.9, 1, 1.05, 1.1, 1.2, 1.3];
[4, 5].forEach(function (nb) {
  var advs = K.champ(T, nb);
  K.CLASSES.forEach(function (cls) {
    var a = charger(cls, nb, 12), r = { def: {}, reg: {} };
    S.forEach(function (m) {
      r.def[m] = K.evaluer(K.perso(cls, T * m, K.defaut(cls, nb)), advs, 60, BASE).win;
      if (a) r.reg[m] = K.evaluer(K.perso(cls, T * m, K.versMoteur(a.cfg)), advs, 60, BASE).win;
    });
    // ratio de stats pour 50 % (bissection sur le joueur), réglé et défaut
    function r50(comps) { var lo = 0.2, hi = 1.6, k; for (k = 0; k < 14; k++) { var mid = (lo + hi) / 2; if (K.evaluer(K.perso(cls, T * mid, comps), advs, 25, BASE + 5).win > 0.5) hi = mid; else lo = mid; } return (lo + hi) / 2; }
    r.r50def = r50(K.defaut(cls, nb)); if (a) r.r50reg = r50(K.versMoteur(a.cfg));
    out.stats[cls + '_' + nb] = r;
  });
});
// champ « méta » : les six réglés (pool 12) l'un contre l'autre
[3, 4, 5].forEach(function (nb) {
  var cfgs = {}; K.CLASSES.forEach(function (c) { var a = charger(c, nb, 12); if (a) cfgs[c] = K.versMoteur(a.cfg); });
  if (Object.keys(cfgs).length < 6) return;
  var meta = K.CLASSES.map(function (c) { return K.perso(c, T, cfgs[c]); }), df = K.champ(T, nb);
  out.meta[nb] = {};
  K.CLASSES.forEach(function (c) {
    out.meta[nb][c] = { regleVsMeta: K.evaluer(meta[K.CLASSES.indexOf(c)], meta.filter(function (x) { return x.cls !== c; }), 60, BASE).win,
      defautVsMeta: K.evaluer(K.perso(c, T, K.defaut(c, nb)), meta, 60, BASE).win, regleVsDefaut: K.evaluer(meta[K.CLASSES.indexOf(c)], df, 60, BASE).win };
  });
});
fs.writeFileSync(__dirname + '/data/Q1.json', JSON.stringify(out));
// affichage
out.lignes.forEach(function (l) {
  console.log(l.cls.padEnd(9), l.nb, 'déf', K.pc(l.defaut), '| mauv', Object.keys(l.mauv).map(function (k) { return k.slice(0, 12) + ' ' + K.pc(l.mauv[k], 0); }).join(', '), '| alea med', K.pc(l.alea.med, 0), 'p90', K.pc(l.alea.p90, 0), 'max', K.pc(l.alea.max, 0), '| réglé12', l.regle12 == null ? '-' : K.pc(l.regle12), 'réglé6', l.regle6 == null ? '-' : K.pc(l.regle6));
});
