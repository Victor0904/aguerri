/* Outils communs aux essais de revue. */
'use strict';
var L = require('./charge.js'), AG = L.AG, O = AG.objets, R = AG.regles, U = AG.util;
var ST = AG.STATS;
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function normal(rnd) { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function emplacementsRang(r) { return r >= 4 ? 5 : r >= 2 ? 4 : 3; }
function balanced(total) { var s = {}; ST.forEach(function (k) { s[k] = total / 6; }); return s; }
/** Taux de victoire de a contre l'étage n sur g graines (graines communes). */
function wrEtage(a, n, g, base) {
  var e = AG.tour.etage(n).combattant, w = 0;
  for (var i = 0; i < g; i++) if (AG.combat.simuler(a, e, (base || 5000) + i * 7 + n, { sansJournal: true }).vainqueur === 'a') w++;
  return w / g;
}
function wrCombattant(a, b, g, base) {
  var w = 0;
  for (var i = 0; i < g; i++) if (AG.combat.simuler(a, b, (base || 7000) + i * 13, { sansJournal: true }).vainqueur === 'a') w++;
  return w / g;
}
module.exports = { L: L, AG: AG, O: O, R: R, U: U, ST: ST, mulberry: mulberry, normal: normal, emplacementsRang: emplacementsRang, balanced: balanced, wrEtage: wrEtage, wrCombattant: wrCombattant };
