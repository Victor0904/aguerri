/* Étoiles d'étage : ce que demandent la vie gardée et la durée. node tests/etoiles.js [combats par case]
   Joueurs de référence de chaque classe à l'étage n, à 1, 1,2 et 1,5 fois le total de caractéristiques attendu, réglage par défaut, équipement Rare. */
'use strict';
var AG = require('./charger.js'), path = require('path');
['objets.js', 'etat.js', 'profondeurs.js', 'bestiaire.js'].forEach(function (f) { require(path.join(__dirname, '..', 'src', f)); });
var P = require('./profondeurs.js'), N = Number(process.argv[2]) || 6, B = AG.bestiaire, S = { sansJournal: true }, CL = Object.keys(AG.CLASSES);
[1, 1.2, 1.5].forEach(function (k) {
  ['ordinaires', 'boss'].forEach(function (quoi) {
    var t = 0, g = 0, e2 = 0, e3 = 0, d = [], tout = 0, par = {};
    for (var n = quoi === 'boss' ? 10 : 7; n <= 100; n += 10) CL.forEach(function (cls, i) {
      var p = P.joueur(cls, n, 1, 100 + i + n), et = AG.tour.etage(n); AG.STATS.forEach(function (s) { p.stats[s] *= k; });
      for (var j = 0; j < N; j++) { var r = AG.combat.simuler(AG.regles.combattant(p, { usage: 'tour' }), et.combattant, 1000 * n + 17 * j + i, S), m = B.masque(n, r, cls); t++; if (m) { g++; par[cls] = par[cls] || [0, 0]; par[cls][0]++; if (m & 4) par[cls][1]++; d.push(r.duree); if (m & 2) e2++; if (m & 4) e3++; if (m === 7) tout++; } }
    });
    d.sort(function (a, b) { return a - b; });
    console.log('total × ' + k + ', ' + quoi.padEnd(10) + ' : victoires ' + Math.round(100 * g / t) + ' % ; parmi elles, vie gardée ' + Math.round(100 * e2 / g) + ' %, vite ' + Math.round(100 * e3 / g) + ' %, les trois ' + Math.round(100 * tout / g) + ' % ; durée médiane ' + (d[d.length >> 1] || 0).toFixed(1) + ' s (quart rapide ' + (d[d.length >> 2] || 0).toFixed(1) + ' s)');
    if (k > 1 && quoi === 'ordinaires') console.log('      vite, par classe : ' + CL.map(function (c) { return c + ' ' + Math.round(100 * par[c][1] / par[c][0]) + ' %'; }).join(', '));
  });
});
