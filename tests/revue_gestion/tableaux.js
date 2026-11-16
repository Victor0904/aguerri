var fs = require('fs'), R = JSON.parse(fs.readFileSync(__dirname + '/resultats/campagne.json'));
var RG = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'];
var JJ = [1, 2, 3, 5, 7, 10, 14, 21, 28, 35, 42, 50, 60];
function f(n) { return Math.round(n).toLocaleString('fr-FR'); }
Object.keys(R).forEach(function (k) {
  var r = R[k];
  console.log('\n### ' + k);
  console.log('| jour | total | rang | étage | or (stock) | puissance | séances/j | combats tour/j | combats arène/j | temps/j (min) | or gagné/j | or dépensé/j |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  JJ.forEach(function (d) { var j = r.jours[d - 1]; console.log('| ' + d + ' | ' + f(j.total) + ' | ' + RG[j.rang] + ' | ' + j.etage + ' | ' + f(j.or) + ' | ' + f(j.puissance) + ' | ' + j.seances + ' | ' + j.combatsTour + ' | ' + j.combatsArene + ' | ' + (j.temps / 60).toFixed(0) + ' | ' + f(j.orGagne) + ' | ' + f(j.orDepense) + ' |'); });
  var p = r.premiers, l = [];
  ['rangC', 'rangB', 'rangA', 'rangS', 'rangSS', 'etage10', 'etage30', 'etage50', 'etage100'].forEach(function (c) { l.push(c + ': ' + (p[c] ? 'j' + p[c].med + ' (' + p[c].min + '-' + p[c].max + ', ' + p[c].n + '/7)' : 'jamais')); });
  console.log('Premiers jours (médiane, min-max, nb de runs qui y arrivent) : ' + l.join(' ; '));
  var c = r.cumul; console.log('Cumul 60 j : séances ' + f(c.seances) + ', combats tour ' + f(c.combatsTour) + ', arène ' + f(c.combatsArene) + ', butins ' + f(c.butins) + ', mystères ' + f(c.mysteres) + ', échecs épreuve ' + c.echecsEpreuve.toFixed(1) + ', temps ' + (c.tempsTotal / 3600).toFixed(1) + ' h');
  var tot = 0; for (var s in c.src) tot += c.src[s];
  console.log('Sources d\'or : ' + Object.keys(c.src).map(function (s) { return s + ' ' + f(c.src[s]) + ' (' + Math.round(100 * c.src[s] / tot) + ' %)'; }).join(' ; '));
  var tp = 0; for (s in c.puits) tp += c.puits[s];
  console.log('Puits : ' + Object.keys(c.puits).map(function (s) { return s + ' ' + f(c.puits[s]); }).join(' ; ') + ' ; total gagné ' + f(tot) + ' ; dépensé ' + f(tp));
});
