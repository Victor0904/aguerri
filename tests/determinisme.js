/* Aguerri — déterminisme du moteur : même entrée et même graine, même sortie (journal compris), pour les 72 compétences ;
 * et aucune source d'aléa ou d'horloge dans combat.js et competences.js. */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'];
function stats(total, cls) { var p = AG.combat.CLASSES[cls].stats, s = {}; AG.combat.STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); }); return s; }
function essai(muet) {
  var ko = 0, n = 0, j, k, a, b, r1, r2, cls, autre, ids, f;
  CLASSES.forEach(function (c, i) {
    ids = AG.competences.deClasse(c).map(function (d) { return d.id; });
    for (j = 0; j < ids.length; j += 3) {
      var comps = [0, 1, 2, 3, 4].map(function (q) { return { id: ids[(j + q) % ids.length], niv: 1 + q, mode: q % 2 ? 'timer' : 'auto', prio: q + 1, debut: q, intervalle: 6 + q }; });
      autre = CLASSES[(i + 1 + j) % 6];
      a = { nom: 'A', cls: c, stats: stats(400, c), competences: comps, effets: [] };
      b = { nom: 'B', cls: autre, stats: stats(400, autre), competences: AG.competences.configParDefaut(autre, 5), effets: [] };
      for (k = 0; k < 3; k++) {
        r1 = JSON.stringify(AG.combat.simuler(a, b, 77 + k)); r2 = JSON.stringify(AG.combat.simuler(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), 77 + k));
        n++; if (r1 !== r2) ko++;
      }
    }
  });
  ['combat.js', 'competences.js'].forEach(function (f) {
    var t = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    if (/Math\.random|Date\.now|new Date|performance\.now/.test(t)) { ko++; console.log('source d\'aléa ou d\'horloge dans ' + f); }
  });
  if (!muet) console.log(ko ? 'DÉTERMINISME : ' + ko + ' écart(s) sur ' + n + ' simulations' : 'déterminisme : ' + n + ' simulations rejouées à l\'identique, aucune source d\'aléa');
  return ko === 0;
}
module.exports = { essai: essai };
if (require.main === module) process.exit(essai() ? 0 : 1);
