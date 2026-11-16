/* Horizon long : quand « finit »-on le jeu ? profils × niveaux, 300 jours, avec ou sans apprentissage. */
var Sim = require('./sim.js');
function med(a) { a = a.filter(function (x) { return x != null; }).slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : '—'; }
var rows = [], NS = 3;
[ ['regulier', 7, 2, 0], ['regulier', 11, 2, 0], ['regulier', 14, 1.5, 0], ['acharne', 7, 2, 0], ['acharne', 11, 2, 0], ['acharne', 14, 1.5, 0], ['acharne', 11, 2, 0.04], ['regulier', 7, 2, 0.04], ['regulier', 11, 2, 0.04] ].forEach(function (c) {
  var runs = [];
  for (var s = 1; s <= NS; s++) runs.push(Sim.run({ profil: c[0], mu: c[1], sd: c[2], apprentissage: c[3], jours: 300, seed: 900 + s }));
  function P(k) { return med(runs.map(function (r) { return r.premiers[k]; })) + (runs.filter(function (r) { return r.premiers[k]; }).length < NS ? ' (' + runs.filter(function (r) { return r.premiers[k]; }).length + '/' + NS + ')' : ''); }
  function at(d, f) { return Math.round(med(runs.map(function (r) { return f(r.jours[d - 1]); }))); }
  rows.push({ profil: c[0], mu: c[1] + '±' + c[2] + (c[3] ? ' +' + c[3] + '/j' : ''), 'rang S': P('rangS'), SS: P('rangSS'), SSS: P('rangSSS'), SSSS: P('rangSSSS'), 'SSSS+': P('rangSSSS+'), 'étage 50': P('etage50'), 'étage 100': P('etage100'),
    'total j60': at(60, function (j) { return j.total; }), 'total j120': at(120, function (j) { return j.total; }), 'total j300': at(300, function (j) { return j.total; }), 'étage j300': at(300, function (j) { return j.etage; }), 'or j300': at(300, function (j) { return j.or; }) });
});
console.table(rows);
