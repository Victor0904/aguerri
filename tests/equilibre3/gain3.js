/* Gain du réglage en équivalent de caractéristiques (r50 du protocole equilibre2/opt.js) pour les réglages cherchés A3_<tag>_* : rapport de caractéristiques m < 1 auquel le réglé gagne
   50 % contre le champ des défauts ; gain = 1/m − 1.   node gain3.js <tag> [niv=1] */
'use strict';
var L = require('./lib3.js'), K = L.K, tag = process.argv[2], niv = +process.argv[3] || 1, total = niv > 1 ? 1500 : 300;
function duel(a, b, n, base) { var v = 0, i; for (i = 0; i < n; i++) { if (L.AG.combat.simuler(a, b, base + i, L.SANS).vainqueur === 'a') v++; if (L.AG.combat.simuler(b, a, base + 7919 + i, L.SANS).vainqueur === 'b') v++; } return v / (2 * n); }
var tot = 0, nn = 0, parNb = {};
[3, 4, 5].forEach(function (nb) {
  var champ = L.CL.map(function (c) { return K.perso(c, total, K.vm(K.defCfg(c, nb), niv)); }), g = [];
  L.CL.forEach(function (c) {
    var cfg = JSON.parse(L.fs.readFileSync(__dirname + '/data/A3_' + tag + '_' + c + '_' + nb + '_' + niv + '.json', 'utf8')).cfg;
    var lo = 0.7, hi = 1.0, k, m, j, w;
    for (k = 0; k < 9; k++) { m = (lo + hi) / 2; w = 0; for (j = 0; j < 6; j++) w += duel(K.perso(c, total * m, K.vm(cfg, niv)), champ[j], 40, 5000 + j * 100); w /= 6; if (w < 0.5) lo = m; else hi = m; }
    g.push(1 / m - 1);
  });
  parNb[nb] = g; g.forEach(function (x) { tot += x; nn++; });
  console.log('nb' + nb + ' gain r50 par classe ' + g.map(function (x) { return (100 * x).toFixed(1); }).join(' / ') + ' | moyenne ' + (100 * g.reduce(function (a, b) { return a + b; }, 0) / g.length).toFixed(1) + ' %');
});
console.log('GAIN moyen ' + (100 * tot / nn).toFixed(1) + ' % d\'équivalent caractéristiques (tag ' + tag + ', niveau ' + niv + ')');
