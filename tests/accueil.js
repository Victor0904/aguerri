var AG = require('./charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS;
console.log('totalReference étages 1..12 :', [1,2,3,4,5,6,7,8,9,10,11,12].map(function(n){return Math.round(AG.tour.totalReference(n))}).join(' '));
[[30,'neuf (5 partout)'],[33,'après ~5 séances'],[40,'fin du jour 1'],[55,'jour 2']].forEach(function (c) {
  console.log('\nTotal ' + c[0] + ' : ' + c[1]);
  for (var n = 1; n <= 8; n++) {
    var e = AG.tour.etage(n).combattant, l = [];
    CLASSES.forEach(function (cls) {
      var s = {}; STATS.forEach(function (k) { s[k] = c[0] / 6; });
      var j = { nom: 'J', cls: cls, stats: s, competences: AG.competences.configParDefaut(cls, AG.tour.emplacements(n)), effets: [] }, w = 0;
      for (var g = 0; g < 100; g++) if (AG.combat.simuler(j, e, 977 * n + g, { sansJournal: true }).vainqueur === 'a') w++;
      l.push(cls.slice(0, 4) + ' ' + w);
    });
    console.log(' étage ' + n + ' : ' + l.join('  '));
  }
});
