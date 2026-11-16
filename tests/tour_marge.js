'use strict';
var AG = require('./charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS;
// pire type de joueur (équilibré) à +0 %, +15 %, +30 % de caractéristiques
[1, 1.15, 1.3, 1.5].forEach(function (m) {
  var pire = 1, moy = 0, nb = 0, bloque = 0, ou = [];
  for (var n = 1; n <= 100; n++) {
    var e = AG.tour.etage(n).combattant, total = AG.tour.totalReference(n) * m;
    CLASSES.forEach(function (cls) {
      var s = {}; STATS.forEach(function (k) { s[k] = total / 6; });
      var j = { nom: 'J', cls: cls, stats: s, competences: AG.competences.configParDefaut(cls, AG.tour.emplacements(n)), effets: [] }, w = 0;
      for (var g = 0; g < 40; g++) if (AG.combat.simuler(j, e, 31 * n + g, { sansJournal: true }).vainqueur === 'a') w++;
      w /= 40; moy += w; nb++; if (w < pire) pire = w; if (w < 0.15) { bloque++; ou.push(n + ':' + cls); }
    });
  }
  console.log('×' + m + '  moyenne ' + (moy / nb).toFixed(2) + '  pire ' + pire.toFixed(2) + '  couples étage/classe sous 15 % : ' + bloque + '  ' + ou.slice(0, 14).join(' '));
});
