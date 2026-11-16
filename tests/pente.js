'use strict';
var E = require('./equilibre.js'), AG = E.AG;
function pente(label) {
  var out = [];
  [1, 1.05, 1.1, 1.15, 1.2, 1.3].forEach(function (m) {
    var v = 0, n = 0;
    E.CLASSES.forEach(function (ca) { E.CLASSES.forEach(function (cb) {
      [[300, 4]].forEach(function (t) {
        var a = E.perso(ca, t[0] * m, t[1]), b = E.perso(cb, t[0], t[1]);
        for (var g = 0; g < 15; g++) { if (AG.combat.simuler(a, b, g * 7 + 1, { sansJournal: true }).vainqueur === 'a') v++; n++; }
      });
    }); });
    out.push('×' + m + ' ' + Math.round(100 * v / n) + '%');
  });
  console.log(label, out.join('  '));
}
pente('actuel       ');
// effet d'un bon réglage : timers contre auto (même stats) — ordre de priorité inversé = mauvais réglage
var v = 0, n = 0;
E.CLASSES.forEach(function (ca) { E.CLASSES.forEach(function (cb) {
  var a = E.perso(ca, 300, 4), b = E.perso(cb, 300, 4), mauvais = E.perso(ca, 300, 4);
  mauvais.competences = mauvais.competences.map(function (c, i, l) { return { id: c.id, niv: 1, mode: 'auto', prio: l.length - i }; });
  for (var g = 0; g < 15; g++) { if (AG.combat.simuler(mauvais, b, g * 7 + 1, { sansJournal: true }).vainqueur === 'a') v++; n++; }
}); });
console.log('priorités inversées (mauvais réglage) à stats égales :', Math.round(100 * v / n) + '% (contre 50 % en réglage par défaut)');
module.exports = { pente: pente };
