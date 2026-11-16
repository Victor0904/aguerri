/* Aguerri — essais d'équilibrage du moteur de combat.
 *   node tests/equilibre.js classes [graines] [totaux] [emplacements]   duels de classes (ex. classes 200 60,300,1000,2000 3,4,5)
 *   node tests/equilibre.js timers [graines]                            réglages en timer contre réglage auto
 *   node tests/equilibre.js constructions [graines]                     réglage par défaut contre constructions alternatives (12 compétences)
 *   node tests/equilibre.js tour [graines] [de] [a]                     joueur de référence contre chaque étage
 *   node tests/equilibre.js determinisme                                même entrée → même sortie, sans Math.random ni Date
 *   node tests/equilibre.js tout                                        les quatre
 */
'use strict';
var AG = require('./charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'];
var STATS = AG.combat.STATS, SANS = { sansJournal: true };

function perso(cls, total, nb, comps) {
  var p = AG.combat.CLASSES[cls].stats, s = {};
  STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); });
  return { nom: AG.combat.CLASSES[cls].nom, cls: cls, stats: s, competences: comps || AG.competences.configParDefaut(cls, nb), effets: [] };
}
function pc(x) { return (100 * x).toFixed(1).padStart(5); }

/** Taux de victoire de a contre b sur n graines, dans les deux sens. */
function duel(a, b, n, base, stats) {
  var v = 0, i, r;
  for (i = 0; i < n; i++) {
    r = AG.combat.simuler(a, b, base + i, SANS); if (r.vainqueur === 'a') v++; if (stats) stats(r);
    r = AG.combat.simuler(b, a, base + 7919 + i, SANS); if (r.vainqueur === 'b') v++; if (stats) stats(r);
  }
  return v / (2 * n);
}

function classes(graines, totaux, places, muet) {
  var pire = { min: 1, max: 0, duel: 0.5, txt: '' }, tout = [];
  totaux.forEach(function (total) {
    places.forEach(function (nb) {
      var P = CLASSES.map(function (c) { return perso(c, total, nb); }), M = [], i, j, w, d = { n: 0, somme: 0, min: 99, court: 0, dans: 0, temps: 0 };
      function stats(r) { d.n++; d.somme += r.duree; if (r.duree < d.min) d.min = r.duree; if (r.duree < 8) d.court++; if (r.duree >= 25 && r.duree <= 70) d.dans++; if (r.fin === 'temps') d.temps++; }
      for (i = 0; i < 6; i++) { M.push([]); M[i][i] = 0.5; }
      for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { w = duel(P[i], P[j], graines, 1000 * (i * 6 + j) + total, stats); M[i][j] = w; M[j][i] = 1 - w; }
      var moy = M.map(function (l, i) { var s = 0; l.forEach(function (x, j) { if (j !== i) s += x; }); return s / 5; });
      var maxDuel = 0.5, quel = '';
      for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) if (i !== j && M[i][j] > maxDuel) { maxDuel = M[i][j]; quel = CLASSES[i] + '>' + CLASSES[j]; }
      var lo = Math.min.apply(null, moy), hi = Math.max.apply(null, moy);
      if (lo < pire.min) pire.min = lo; if (hi > pire.max) pire.max = hi; if (maxDuel > pire.duel) { pire.duel = maxDuel; pire.txt = quel + ' (total ' + total + ', ' + nb + ' empl.)'; }
      tout.push({ total: total, nb: nb, moy: moy, M: M, d: d });
      if (!muet) {
        console.log('\n== total ' + total + ', ' + nb + ' emplacements — durée moy ' + (d.somme / d.n).toFixed(1) + ' s, min ' + d.min.toFixed(1) + ' s, <8 s : ' + d.court + ', 25–70 s : ' + pc(d.dans / d.n) + ' %, temps limite : ' + pc(d.temps / d.n) + ' %');
        console.log('            ' + CLASSES.map(function (c) { return c.slice(0, 5).padStart(6); }).join('') + '   | global');
        M.forEach(function (l, i) { console.log(CLASSES[i].padEnd(10) + '  ' + l.map(function (x, j) { return i === j ? '    –.' : pc(x) + ' '; }).join('') + '  | ' + pc(moy[i]) + (moy[i] > 0.55 || moy[i] < 0.45 ? '  <<<' : '')); });
        console.log('duel le plus déséquilibré : ' + quel + ' ' + pc(maxDuel) + ' %' + (maxDuel > 0.7 ? '  <<<' : ''));
      }
    });
  });
  if (!muet) console.log('\nBILAN classes : global de ' + pc(pire.min) + ' % à ' + pc(pire.max) + ' % (cible 45–55) ; pire duel ' + pc(pire.duel) + ' % ' + pire.txt + ' (cible ≤ 70)');
  return { pire: pire, tout: tout };
}

module.exports = { AG: AG, CLASSES: CLASSES, perso: perso, duel: duel, classes: classes, pc: pc };

if (require.main === module) {
  var mode = process.argv[2] || 'classes', a3 = process.argv[3], a4 = process.argv[4], a5 = process.argv[5];
  var liste = function (s, def) { return s ? s.split(',').map(Number) : def; };
  var t0 = Date.now();
  if (mode === 'classes' || mode === 'tout') classes(Number(a3) || 200, liste(mode === 'tout' ? null : a4, [60, 300, 1000, 2000]), liste(mode === 'tout' ? null : a5, [3, 4, 5]));
  if (mode === 'timers' || mode === 'tout') require('./timers.js').essai(Number(a3) || 300);
  if (mode === 'constructions' || mode === 'tout') require('./constructions.js').essai(Number(a3) || 40, [300, 2000]);
  if (mode === 'tour' || mode === 'tout') require('./tour_essai.js').essai(Number(a3) || 300, Number(mode === 'tout' ? 0 : a4) || 1, Number(mode === 'tout' ? 0 : a5) || 100);
  if (mode === 'determinisme' || mode === 'tout') require('./determinisme.js').essai();
  console.log('\n(' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
}
