/* Programme du jour : est-ce un vrai choix ? 12 graines, 30 jours, régulier. */
'use strict'; var Sim = require('./sim.js'), AG = Sim.L.AG;
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
var PROF = process.argv[2] || 'regulier';
[7, 11].forEach(function (mu) {
  console.log('\nNiveau ' + mu);
  var res = {};
  ['best', 'rnd', 'zero', 'worst'].forEach(function (pol) {
    var R = []; for (var s = 1; s <= 12; s++) R.push(Sim.run({ profil: PROF, mu: mu, seed: 300 * s + mu, jours: 30, prog: pol }));
    res[pol] = R; console.log('politique ' + pol + ' : total J30 ' + Math.round(med(R.map(function (r) { return r.final.total; }))) + ' (min ' + Math.round(Math.min.apply(null, R.map(function (r) { return r.final.total; }))) + ', max ' + Math.round(Math.max.apply(null, R.map(function (r) { return r.final.total; }))) + ')');
  });
  var jb = [], ec = []; res.best.forEach(function (r) { r.jours.forEach(function (j) { }); });
  // fréquence du choix et écart de gain : relevés pendant la politique "best"
  var n0 = 0, n1 = 0, ecarts = []; res.best.forEach(function (r) { /* progBest n'est pas dans le résumé des jours : relire via nouvelle exécution courte */ });
});
// relevé direct sur une partie "best" : choix et écart de gain par jour
var S = Sim.run({ profil: 'regulier', mu: 7, seed: 77, jours: 60, prog: 'best' });
console.log('\nRelevé d\'une partie (régulier 7) : choix 0 / 1 =', S.jours.filter(function (j) { return j.progBest === 0; }).length, '/', S.jours.filter(function (j) { return j.progBest === 1; }).length, '; écart moyen de gain entre les deux programmes :', (100 * S.jours.reduce(function (a, j) { return a + j.progEcart; }, 0) / S.jours.length).toFixed(1), '% ; jours où l\'écart > 10 % :', S.jours.filter(function (j) { return j.progEcart > 0.1; }).length, '/ 60');
// l'honneur est-il toujours la stat la plus basse ? Test : sur 200 jours tirés, le programme "optimal" = celui dont la stat à l'honneur est la plus basse
var g = Sim.L.nouvellePartie({ seed: 4 }), p = g.p, R = AG.regles, accord = 0, N = 200, H = Sim.L.H;
for (var i = 0; i < N; i++) {
  H.t = Sim.L.jour(i, 9, 0);
  AG.STATS.forEach(function (s) { p.stats[s] = 100 + Math.floor((Math.sin(i * (1 + AG.STATS.indexOf(s)) * 1.7) + 1) * 80); });
  var pg = R.programmes(p), opt = [0, 1].map(function (k) { p.progChoix = { jour: AG.jour(), idx: k }; var m = 0; AG.STATS.forEach(function (s) { var x = R.calculGain(p, s, { niveau: 9, progression: 0.5 }).gain; if (x > m) m = x; }); return m; });
  var best = opt[1] > opt[0] ? 1 : 0, bas = AG.STATS.slice().sort(function (a, b) { return p.stats[a] - p.stats[b]; })[0];
  var h0 = pg[0].honneur, h1 = pg[1].honneur, plusBas = p.stats[h0] <= p.stats[h1] ? 0 : 1; if (plusBas === best) accord++;
}
console.log('Sur ' + N + ' jours à stats déséquilibrées tirées au hasard, "le programme dont la stat à l\'honneur est la plus basse" est le meilleur dans ' + accord + ' cas (' + Math.round(100 * accord / N) + ' %).');
