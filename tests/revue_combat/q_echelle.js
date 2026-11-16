/* Le réglage trouvé à total 300 vaut-il à 60, 1000, 2000 ? + largeur du hasard sur des duels individuels. */
'use strict';
var K = require('./lib.js'), fs = require('fs'), out = { echelle: {}, hasard: [] };
[5].forEach(function (nb) {
  K.CLASSES.forEach(function (c) {
    var A = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')), cfg = K.versMoteur(A.cfg), r = [];
    [60, 300, 1000, 2000].forEach(function (T) { r.push(K.evaluer(K.perso(c, T, cfg), K.champ(T, nb), 60, 970000).win); });
    out.echelle[c] = r; console.log(c.padEnd(9), 'réglé@300 joué à 60/300/1000/2000 :', r.map(function (x) { return K.pc(x, 0); }).join(' / '));
  });
});
// largeur du hasard : pour des duels individuels (réglage défaut, 4 empl.), ratio de stats donnant 10/25/75/90 %
function p(a, b, m, n) { var w = 0, i; for (i = 0; i < n; i++) if (K.AG.combat.simuler(K.perso(a, 300 * m, K.defaut(a, 4)), K.perso(b, 300, K.defaut(b, 4)), 60000 + i, K.SANS).vainqueur === 'a') w++; return w / n; }
function ratioPour(a, b, cible) { var lo = 0.7, hi = 1.4, k; for (k = 0; k < 14; k++) { var mid = (lo + hi) / 2; if (p(a, b, mid, 400) > cible) hi = mid; else lo = mid; } return (lo + hi) / 2; }
[['guerrier', 'mage'], ['archer', 'barde'], ['assassin', 'guerrier'], ['mage', 'paladin'], ['paladin', 'archer'], ['barde', 'assassin']].forEach(function (pr) {
  var r = [0.1, 0.25, 0.5, 0.75, 0.9].map(function (c) { return ratioPour(pr[0], pr[1], c); });
  out.hasard.push({ duel: pr.join('/'), r: r });
  console.log(pr.join(' / ').padEnd(20), 'ratio de caractéristiques pour 10/25/50/75/90 % de victoire :', r.map(function (x) { return x.toFixed(3); }).join('  '), '| largeur 25→75 : ' + ((r[3] - r[1]) * 100).toFixed(1) + ' pts de stats ; 10→90 : ' + ((r[4] - r[0]) * 100).toFixed(1));
});
fs.writeFileSync(__dirname + '/data/Qech.json', JSON.stringify(out));
