/* Aguerri — réglages en timer contre réglage auto.
 *   node tests/timers.js [graines] [classe]            mesure un réglage de timers calé (TIMERS) contre l'auto à stats égales
 *   node tests/timers.js chercher classe [graines]     cherche des timers par descente de coordonnées (affiche le JSON à copier dans TIMERS)
 * Mesure : taux de victoire de la classe contre le champ des six réglages par défaut, 5 emplacements, dans les deux sens. */
'use strict';
var E = require('./equilibre.js'), AG = E.AG;
/* Timers calés à la main puis affinés par recherche (premier lancer, intervalle) sur les compétences par défaut à 5 emplacements. */
var TIMERS = {
  assassin: {"point_faible":[0,7.5],"estocade":[2,6],"rafale_de_lames":[0,8],"pas_de_l_ombre":[3.5,11],"poudre_aveuglante":[2,14]},
  barde: {"hymne_de_vaillance":[0.5,16.5],"fausse_note":[2,8],"crescendo":[3,6],"refrain_moqueur":[2,7],"complainte":[0,13]},
  paladin: {"imposition_des_mains":[2,10.5],"aura_de_devotion":[0.5,14.5],"jugement":[1.5,7.5],"chatiment":[1.5,6],"bouclier_sacre":[2,12]},
  mage: {"trait_de_givre":[0,8],"lance_de_glace":[0.5,6.5],"boule_de_feu":[0,8.5],"deflagration":[1.5,8],"barriere_arcanique":[2,13]}
};
function champ(cls, comps, total, n, base) {
  var v = 0, g, k, r, adv, a;
  E.CLASSES.forEach(function (c2, i) {
    adv = E.perso(c2, total, 5); a = E.perso(cls, total, 5, comps);
    for (g = 0; g < n; g++) {
      r = AG.combat.simuler(a, adv, base + 31 * i + g, { sansJournal: true }); if (r.vainqueur === 'a') v++;
      r = AG.combat.simuler(adv, a, base + 7919 + 31 * i + g, { sansJournal: true }); if (r.vainqueur === 'b') v++;
    }
  });
  return v / (12 * n);
}
function enTimer(comps, t) { return comps.map(function (c) { var x = t[c.id]; return x ? { id: c.id, niv: 1, mode: 'timer', debut: x[0], intervalle: x[1] } : c; }); }
function chercher(cls, n) {
  var base = AG.competences.configParDefaut(cls, 5), t = {}, ids = base.map(function (c) { return c.id; });
  ids.forEach(function (id, i) { t[id] = [i * 0.5, Math.ceil(AG.competences.liste[id].recharge * 0.65 / 0.5) * 0.5]; });
  var score = function (tt) { return champ(cls, enTimer(base, tt), 300, n, 100); }, best = score(t), tour, id, champs, d, essai, s;
  for (tour = 0; tour < 3; tour++) ids.forEach(function (id) {
    [[0, -1], [0, 1], [0, -3], [0, 3], [1, -1], [1, 1], [1, -2], [1, 2], [1, 4]].forEach(function (m) {
      essai = JSON.parse(JSON.stringify(t)); essai[id][m[0]] = Math.max(m[0] ? 1 : 0, essai[id][m[0]] + m[1] * 0.5);
      s = score(essai); if (s > best + 1e-9) { best = s; t = essai; }
    });
  });
  console.log(cls + ' ' + JSON.stringify(t) + '  (apprentissage ' + E.pc(best) + ')');
  return t;
}
function essai(n, seul) {
  var res = [];
  E.CLASSES.forEach(function (cls) {
    if (seul && seul !== cls) return;
    if (!TIMERS[cls]) return;
    var base = AG.competences.configParDefaut(cls, 5), tt = enTimer(base, TIMERS[cls]), out = [];
    [300, 1000].forEach(function (total) { out.push([total, champ(cls, base, total, n, 5000), champ(cls, tt, total, n, 5000)]); });
    res.push({ cls: cls, out: out });
    console.log(cls.padEnd(9) + out.map(function (o) { return 'total ' + o[0] + ' : auto ' + E.pc(o[1]) + ' %, timers ' + E.pc(o[2]) + ' % (+' + E.pc(o[2] - o[1]) + ')'; }).join('   '));
  });
  return res;
}
module.exports = { essai: essai, chercher: chercher, TIMERS: TIMERS, champ: champ, enTimer: enTimer };
if (require.main === module) {
  if (process.argv[2] === 'chercher') chercher(process.argv[3], Number(process.argv[4]) || 20);
  else essai(Number(process.argv[2]) || 60, process.argv[3]);
}
