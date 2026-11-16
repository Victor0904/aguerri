/* Économie de l'or par rang : sources et puits (moyenne par jour passé dans le rang), sur 60 jours, 6 groupes × 6 graines. */
var Sim = require('./sim.js');
var agg = {}, NS = 6;
['occasionnel', 'regulier', 'acharne'].forEach(function (pr) {
  [7, 11].forEach(function (mu) {
    for (var s = 1; s <= NS; s++) {
      var r = Sim.run({ profil: pr, mu: mu, sd: 2, jours: 60, seed: 300 * s + mu });
      r.jours.forEach(function (j) {
        var a = agg[j.rangN] = agg[j.rangN] || { jours: 0, src: {}, puits: {}, seances: 0, tour: 0, arene: 0, gagne: 0 };
        a.jours++; a.gagne += j.orGagne; a.seances += j.seances; a.tour += j.combatsTour; a.arene += j.combatsArene;
        for (var k in j.src) a.src[k] = (a.src[k] || 0) + j.src[k];
        for (k in j.puits) a.puits[k] = (a.puits[k] || 0) + j.puits[k];
      });
    }
  });
});
var srcN = ['tour (première victoire)', 'tour (rejeu)', 'quêtes', 'arène (victoires)', 'arène (saison)', 'vente boutique', 'enchères (ventes nettes)', 'guilde (bilan hebdo)', 'prime de rang'];
var puN = ['sorts', 'boutique', 'forge', 'objets mystère', 'enchères (dépôts)'];
var rows = [];
Object.keys(agg).sort().forEach(function (r) {
  var a = agg[r], row = { rang: ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'][r], 'jours-joueur': a.jours, 'or gagné/j': Math.round(a.gagne / a.jours) };
  srcN.forEach(function (k) { row[k.replace(' (première victoire)', ' 1re').replace(' (victoires)', '').replace(' (bilan hebdo)', '').replace(' (ventes nettes)', ' ventes').replace('(saison)', 'saison')] = Math.round((a.src[k] || 0) / a.jours); });
  puN.forEach(function (k) { row['−' + k.replace(' (dépôts)', ' dépôts')] = Math.round((a.puits[k] || 0) / a.jours); });
  rows.push(row);
});
console.table(rows);
