/* Aguerri — garde-fou de la tour après étalonnage : à +15 % de caractéristiques, aucune classe (réglage par défaut) ne doit tomber sous un taux plancher
 * à aucun étage. Pour chaque étage fautif, abaisse les mods [vie, dégâts] par pas de 2 % jusqu'au plancher (sans jamais les relever).
 *   node tests/tour_plancher.js [plancher=0.3] [graines=40] [ecrire]
 */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js');
var CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], ST = AG.combat.STATS, SANS = { sansJournal: true };
var plancher = Number(process.argv[2]) || 0.3, G = Number(process.argv[3]) || 40, ecrire = process.argv.indexOf('ecrire') > 0;
var f = path.join(__dirname, '..', 'src', 'tour.js'), src = fs.readFileSync(f, 'utf8');
var a = src.indexOf('/*ETALON*/') + 10, b = src.indexOf('/*FIN*/', a), E = JSON.parse(src.slice(a, b));
function pire(n) {
  var e = AG.tour.etage(n).combattant, total = AG.tour.totalReference(n) * 1.15, p = 1, qui = '';
  CL.forEach(function (cls) {
    var s = {}; ST.forEach(function (k) { s[k] = total / 6; });
    var j = { nom: 'J', cls: cls, stats: s, competences: AG.competences.configParDefaut(cls, AG.tour.emplacements(n)), effets: [] }, w = 0, g;
    for (g = 0; g < G; g++) if (AG.combat.simuler(j, e, 31 * n + g, SANS).vainqueur === 'a') w++;
    w /= G; if (w < p) { p = w; qui = cls; }
  });
  return { p: p, qui: qui };
}
var modifs = 0;
for (var n = 1; n <= 100; n++) {
  var r = pire(n), k = 0;
  while (r.p < plancher && k < 25) { E[n - 1] = [Math.round(E[n - 1][0] * 0.98 * 1000) / 1000, Math.round(E[n - 1][1] * 0.98 * 1000) / 1000]; AG.tour._etalonner(n, E[n - 1]); r = pire(n); k++; }
  if (k) { modifs++; console.log('étage ' + n + ' : ' + k + ' pas, pire classe ' + r.qui + ' ' + r.p.toFixed(2) + ', mods ' + JSON.stringify(E[n - 1])); }
}
console.log(modifs + ' étage(s) abaissé(s)');
if (ecrire && modifs) { fs.writeFileSync(f, src.slice(0, a) + JSON.stringify(E) + src.slice(b)); console.log('src/tour.js mis à jour'); }
