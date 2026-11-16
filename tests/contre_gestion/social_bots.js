/* Les 48 personnages : progression sur 60/120/365 jours, par rythme ; arène du débutant. */
'use strict'; var L = require('./charge.js'), AG = L.AG, R = AG.regles, So = AG.social;
var g = L.nouvellePartie({ seed: 5 }), p = g.p;
function snap(d) { L.H.t = L.jour(d, 12, 0); return So.bots().map(function (b) { return { id: b.id, total: b.total, rang: b.rang, rythme: b.rythme, pts: b.points, etage: b.etage, pui: b.puissance }; }); }
var J = [0, 30, 60, 120, 365], S = J.map(snap);
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
console.log('jour | total min/méd/max | nb à 3000 (plafond) | répartition des rangs D..SSSS+');
S.forEach(function (s, i) { var t = s.map(function (b) { return b.total; }), r = []; for (var k = 0; k < 9; k++) r.push(s.filter(function (b) { return b.rang === k; }).length); console.log('J' + J[i] + ' | ' + Math.min.apply(null, t) + ' / ' + med(t) + ' / ' + Math.max.apply(null, t) + ' | ' + t.filter(function (x) { return x >= 2999; }).length + ' | ' + r.join(' ')); });
var rys = {}; S[0].forEach(function (b, i) { var k = b.rythme; (rys[k] = rys[k] || []).push([b.total, S[2][i].total, S[3][i].total]); });
Object.keys(rys).forEach(function (k) {
  var a = rys[k], f = function (n) { return med(a.map(function (x) { return x[n]; })); };
  console.log(k, 'n=' + a.length, 'J0 med ' + f(0), 'J60 med ' + f(1), 'J120 med ' + f(2), 'facteur J60 med ' + med(a.map(function (x) { return x[1] / x[0]; })).toFixed(2));
});
// croissance absolue par jour de la tête de classement vs un humain
var top = S[1].map(function (b, i) { return { d0: S[0][i].total, d30: b.total, d60: S[2][i].total }; }).sort(function (a, b) { return b.d60 - a.d60; }).slice(0, 5);
console.log('5 premiers bots (total J0 -> J30 -> J60) :', top.map(function (t) { return Math.round(t.d0) + '>' + Math.round(t.d30) + '>' + Math.round(t.d60); }).join(' ; '));
// semaine de 7 jours : gains en points/jour des bots les plus hauts à J60
var s60 = S[2], s53 = snap(53); s60 = snap(60); console.log('gain médian des 10 meilleurs bots par jour entre J53 et J60 :', Math.round(med(s60.map(function (b, i) { return { b: b, g: (b.total - s53[i].total) / 7 }; }).sort(function (a, b) { return b.b.total - a.b.total; }).slice(0, 10).map(function (x) { return x.g; }))), 'points/jour (un humain acharné niv. 11 : ~ 8 à 12 à ce stade)');
// Arène du débutant : personnage neuf (total 30), après 5 séances, après 1 jour
L.H.t = L.jour(0, 9, 0);
function essai(label, setup) {
  var g2 = L.nouvellePartie({ seed: 11 }), q = g2.p; setup(q); L.H.t = L.jour(0, 12, 0);
  var res = [], wins = 0, tot = 0; var advs = So.adversaires(q, 1).concat(So.adversaires(q, 2)).concat(So.adversaires(q, 3));
  var vus = {}; advs.forEach(function (a) { if (vus[a.id]) return; vus[a.id] = 1; var w = 0, N = 60; for (var i = 0; i < N; i++) if (AG.combat.simuler(R.combattant(q, { usage: 'attaque' }), a.combattant, 100 + i, { sansJournal: true }).vainqueur === 'a') w++; res.push(a.nom + ' (rang ' + AG.RANGS[a.rang] + ', total ' + a.total + ', puiss. ' + a.puissance + ', ' + a.points + ' pts) : ' + Math.round(100 * w / N) + ' %'); });
  console.log('\n' + label + ' : ma puissance ' + R.puissance(q) + ', total ' + Math.round(R.total(q)) + '\n  ' + res.join('\n  '));
}
essai('Personnage neuf, aucune séance', function () {});
essai('Après 5 séances niveau 5', function (q) { for (var i = 0; i < 5; i++) { var s = AG.STATS[i]; R.terminerSeance(q, s, { niveau: 5, progression: 0.5 }); } });
essai('Après 12 séances niveau 7 (fin de jour 1)', function (q) { for (var i = 0; i < 12; i++) { var s = AG.STATS[i % 6]; R.terminerSeance(q, s, { niveau: 7, progression: 0.5 }); } });
