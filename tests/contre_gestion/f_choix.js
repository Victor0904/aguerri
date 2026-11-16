/* Vrais choix dans la boucle quotidienne ? Variantes de politique, régulier, 30 jours, 10 graines. */
'use strict'; var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
var VAR = {
  'référence (stat la plus rentable d\'abord, tour au besoin)': {},
  'seulement les 2 stats de la classe': { ordre: 'principal' },
  'une stat au hasard': { ordre: 'aleatoire' },
  'jamais d\'arène': { surcharge: { areneJour: 0 } },
  'jamais de rejeu de tour': { surcharge: { tentatives: 3 }, sansRejeu: true },
  'seuil de part du jour 100 % (une séance par stat et par jour)': { surcharge: { seuilPart: 1 } },
  'seuil de part du jour 10 % (jusqu\'à la 4e séance)': { surcharge: { seuilPart: 0.1 } }
};
[7, 11].forEach(function (mu) {
  console.log('\nNiveau ' + mu);
  Object.keys(VAR).forEach(function (k) {
    var R = []; for (var s = 1; s <= 10; s++) R.push(Sim.run(Object.assign({ profil: 'regulier', mu: mu, seed: 500 * s + mu, jours: 30 }, VAR[k])));
    var g = function (f) { return med(R.map(f)); };
    console.log(k + ' : total ' + Math.round(g(function (r) { return r.final.total; })) + ', étage ' + g(function (r) { return r.final.etage; }) + ', rang ' + g(function (r) { return r.final.rang; }) + ', or gagné ' + Math.round(g(function (r) { var t = 0; for (var c in r.cumul.src) t += r.cumul.src[c]; return t; })));
  });
});
