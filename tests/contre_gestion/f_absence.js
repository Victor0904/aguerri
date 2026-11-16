/* Absence et rattrapage : s'absenter exprès est-il rentable ? Régulier, 60 jours, 12 graines. */
'use strict'; var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
var mu = Number(process.argv[2] || 7), prof = process.argv[3] || 'regulier';
var V = {
  'jouer tous les jours': function () { return true; },
  'absence 3 j (J20-J22)': function (d) { return !(d >= 20 && d < 23); },
  'absence 7 j (J20-J26)': function (d) { return !(d >= 20 && d < 27); },
  'absence 14 j (J20-J33)': function (d) { return !(d >= 20 && d < 34); },
  'un jour sur 2': function (d) { return d % 2 === 1; },
  'un jour sur 3': function (d) { return d % 3 === 1; },
  'un jour sur 4': function (d) { return d % 4 === 1; },
  'un jour sur 7': function (d) { return d % 7 === 1; }
};
console.log('Profil ' + prof + ' niveau ' + mu + ', 12 graines, 60 jours');
console.log('scénario | jours joués | total J60 | étage | rang | or gagné | séances | total gagné par jour joué | séances par jour joué');
var ref = null;
Object.keys(V).forEach(function (k) {
  var R = []; for (var s = 1; s <= 12; s++) R.push(Sim.run({ profil: prof, mu: mu, seed: 700 * s + mu, jours: 60, joue: V[k] }));
  var jj = 0; for (var d = 1; d <= 60; d++) if (V[k](d)) jj++;
  var tot = med(R.map(function (r) { return r.final.total; })), seances = med(R.map(function (r) { return r.cumul.seances; })), or = med(R.map(function (r) { var t = 0; for (var c in r.cumul.src) t += r.cumul.src[c]; return t; }));
  if (!ref) ref = tot;
  console.log(k + ' | ' + jj + ' | ' + Math.round(tot) + ' (' + Math.round(100 * tot / ref) + ' %) | ' + med(R.map(function (r) { return r.final.etage; })) + ' | ' + med(R.map(function (r) { return r.final.rang; })) + ' | ' + Math.round(or) + ' | ' + seances + ' | ' + ((tot - 30) / jj).toFixed(1) + ' | ' + (seances / jj).toFixed(1));
});
