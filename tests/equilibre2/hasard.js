/* Largeur de hasard (méthode du relecteur, q_echelle.js) : sur 6 duels de réglages par défaut à 4 emplacements, écart de caractéristiques (en points de %)
 * pour passer de 25 % à 75 % (et de 10 % à 90 %) de victoires ; 400 combats par point. node tests/equilibre2/hasard.js [combats] */
'use strict';
var AG = require('../charger.js'), N = Number(process.argv[2]) || 400, SANS = { sansJournal: true };
var STATS = AG.combat.STATS;
function perso(cls, total, comps) { var p = AG.combat.CLASSES[cls].stats, s = {}; STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); }); return { nom: cls, cls: cls, stats: s, competences: comps, effets: [] }; }
function defaut(c) { return AG.competences.configParDefaut(c, 4); }
function p(a, b, m, n) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(perso(a, 300 * m, defaut(a)), perso(b, 300, defaut(b)), 60000 + i, SANS).vainqueur === 'a') w++; return w / n; }
function ratioPour(a, b, cible) { var lo = 0.7, hi = 1.4, k; for (k = 0; k < 14; k++) { var mid = (lo + hi) / 2; if (p(a, b, mid, N) > cible) hi = mid; else lo = mid; } return (lo + hi) / 2; }
var t25 = 0, t10 = 0, nd = 0;
[['guerrier', 'mage'], ['archer', 'barde'], ['assassin', 'guerrier'], ['mage', 'paladin'], ['paladin', 'archer'], ['barde', 'assassin']].forEach(function (pr) {
  var r = [0.1, 0.25, 0.75, 0.9].map(function (c) { return ratioPour(pr[0], pr[1], c); });
  var w1 = (r[2] - r[1]) * 100, w2 = (r[3] - r[0]) * 100; t25 += w1; t10 += w2; nd++;
  console.log(pr.join('/').padEnd(18) + 'largeur 25->75 : ' + w1.toFixed(1) + ' pts ; 10->90 : ' + w2.toFixed(1) + ' pts');
});
console.log('MOYENNE 25->75 : ' + (t25 / nd).toFixed(2) + ' pts ; 10->90 : ' + (t10 / nd).toFixed(2) + ' pts (' + N + ' combats par point)');
