/* Visites fréquentes et siestes : effet sur 30 jours (régulier, niveaux 7 et 11), 10 graines par cas. */
'use strict'; var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function visites(n, h0, pas, budget) { var l = []; for (var i = 0; i < n; i++) { var m = h0 * 60 + i * pas; l.push({ h: Math.floor(m / 60), m: m % 60, budget: budget }); } return l; }
var V = {
  'A. 1 visite/jour (10 min), nuit seule': { visites: [{ h: 19, m: 0, budget: 600 }], sieste: false },
  'B. 3 visites (10 min), nuit seule': { visites: visites(3, 7.5, 330, 600), sieste: false },
  'C. 3 visites, siestes à chaque visite': { visites: visites(3, 7.5, 330, 600), sieste: true },
  'D. 9 visites de 5 min (toutes les 105 min), nuit seule': { visites: visites(9, 7, 105, 300), sieste: false },
  'E. 9 visites de 5 min, sieste d\'1 h entre chaque': { visites: visites(9, 7, 105, 300), sieste: true },
  'F. 9 visites de 5 min, sieste, sans objectifs d\'arène': { visites: visites(9, 7, 105, 300), sieste: true, areneJour: 0 }
};
[7, 11].forEach(function (mu) {
  console.log('\nNiveau ' + mu);
  Object.keys(V).forEach(function (k) {
    var R = []; for (var s = 1; s <= 10; s++) R.push(Sim.run({ profil: 'regulier', mu: mu, seed: 500 * s + mu, jours: 30, surcharge: Object.assign({ boss: true, areneJour: 2, tentatives: 3 }, V[k]) }));
    var seances = med(R.map(function (r) { return r.cumul.seances; })), tps = med(R.map(function (r) { return r.cumul.temps / 60 / 30; }));
    console.log(k + ' : total J30 ' + Math.round(med(R.map(function (r) { return r.final.total; }))) + ', étage ' + med(R.map(function (r) { return r.final.etage; })) + ', rang ' + med(R.map(function (r) { return r.final.rang; })) + ', séances ' + seances + ' (' + (seances / 30).toFixed(1) + '/j), temps ' + tps.toFixed(0) + ' min/j, gain/h de jeu : ' + Math.round(med(R.map(function (r) { return (r.final.total - 30) / (r.cumul.temps / 3600); }))) + ' pts/h');
  });
});
