/* Programme du jour : le meilleur choix dépend-il de la situation ? politiques fixes par nature, 10 graines, 30 jours.
   usage : node f_prog2.js profil [niveau] */
'use strict'; var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
var prof = process.argv[2] || 'regulier', mu = Number(process.argv[3] || 7), out = [];
['best', 'etude', 'combat', 'repos', 'worst'].forEach(function (pol) {
  var R = []; for (var s = 1; s <= 10; s++) R.push(Sim.run({ profil: prof, mu: mu, seed: 300 * s + mu, jours: 30, prog: pol }));
  var tot = R.map(function (r) { return r.final.total; }), tour = R.map(function (r) { return r.final.etage || (r.final.tour && r.final.tour.max) || 0; });
  var gold = R.map(function (r) { var g = 0; r.jours.forEach(function (j) { Object.keys(j.src || {}).forEach(function (k) { g += j.src[k]; }); }); return g; });
  console.log(prof + ' ' + mu + ' ' + pol + ' : total J30 ' + Math.round(med(tot)) + ' ; étage ' + med(tour) + ' ; or gagné ' + Math.round(med(gold)));
});
