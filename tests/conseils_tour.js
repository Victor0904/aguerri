/* Aguerri — vérification par simulation des conseils d'étage de la tour (src/tour.js).
 * Pour chaque étage, chaque conseil prescriptif et chacune des six classes : le joueur de référence (réglage par défaut, caractéristiques ×0,9 / ×1 / ×1,1)
 * joue le réglage de départ puis le réglage corrigé par le conseil, mêmes graines. Un conseil est « vérifié » pour une classe si, agrégé sur tous les étages
 * qui le donnent, il est applicable (la classe a bien les compétences visées) et ne fait pas baisser le taux de victoire.
 *   node tests/conseils_tour.js [graines] [ecrire]      (ecrire : réécrit la liste entre /*CONSEILS_OK*​/ et /*FIN*​/ dans src/tour.js)
 */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js');
var CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS, SANS = { sansJournal: true };
var G = Number(process.argv[2]) || 150, ecrire = process.argv.indexOf('ecrire') > 0;
var MULT = [0.9, 1, 1.1];
function joueur(cls, n, m, cfg) {
  var ref = AG.tour.reference(cls, n), s = {};
  STATS.forEach(function (k) { s[k] = ref.stats[k] * m; });
  return { nom: 'Réf', cls: cls, stats: s, competences: cfg.map(function (x) { var o = { id: x.id, niv: x.niv || 1, mode: x.mode || 'auto', prio: x.prio, debut: x.debut, intervalle: x.intervalle }; if (x.cond) o.cond = x.cond; return o; }), effets: [] };
}
function passe(decal) {
var agg = {};   // cle -> classe -> { d: somme des écarts, n, app: nb d'étages applicables, tot: nb d'étages, pire: pire écart par étage }
var details = [];
for (var n = 2; n <= 100; n++) {
  var et = AG.tour.etage(n), adv = et.combattant, c = AG.tour.conseilsDe(n);
  c.liste.forEach(function (cs) {
    CL.forEach(function (cls) {
      var base = AG.tour.reference(cls, n).competences, A = agg[cs.cle] = agg[cs.cle] || {}, z = A[cls] = A[cls] || { d: 0, n: 0, app: 0, tot: 0, pire: 1, w0: 0, w1: 0 };
      z.tot++;
      var r = AG.tour.appliquerGestes(base, cs.ops);
      if (!r.applique) return;
      z.app++;
      var d = 0, w0 = 0, w1 = 0, nn = 0;
      MULT.forEach(function (m) {
        var a0 = joueur(cls, n, m, base), a1 = joueur(cls, n, m, r.cfg), g;
        for (g = 0; g < G; g++) {
          var s = 71 * n + 13 * g + 5 + decal, x0 = AG.combat.simuler(a0, adv, s, SANS).vainqueur === 'a' ? 1 : 0, x1 = AG.combat.simuler(a1, adv, s, SANS).vainqueur === 'a' ? 1 : 0;
          d += x1 - x0; w0 += x0; w1 += x1; nn++;
        }
      });
      z.d += d; z.n += nn; z.w0 += w0; z.w1 += w1; z.pire = Math.min(z.pire, d / nn);
    });
  });
}
return agg;
}
var agg = passe(0), agg2 = passe(500000), OK = {}, lignes = [];
Object.keys(agg).sort().forEach(function (cle) {
  OK[cle] = [];
  var l = cle.padEnd(24);
  CL.forEach(function (cls) {
    var z = agg[cle][cls], z2 = agg2[cle][cls];
    if (!z.app || z.app < z.tot) { l += ' ' + (z.app ? 'part' : 'inap').padStart(7); return; }   // doit être applicable à chaque étage où il est donné
    var dm = z.d / z.n, dm2 = z2.d / z2.n, bon = dm >= 0 && dm2 >= 0 && (dm + dm2) > 0;   // vérifié sur deux séries de graines distinctes ; pas de simple égalité à zéro
    if (bon) OK[cle].push(cls);
    l += ' ' + ((dm >= 0 ? '+' : '') + (100 * (dm + dm2) / 2).toFixed(1)).padStart(7) + (bon ? '' : '!');
  });
  lignes.push(l);
});
console.log('conseil'.padEnd(24) + CL.map(function (c) { return c.slice(0, 7).padStart(8); }).join(''));
lignes.forEach(function (l) { console.log(l); });
var nbOK = 0, nbTot = 0; Object.keys(OK).forEach(function (k) { nbOK += OK[k].length; nbTot += 6; });
console.log('conseils vérifiés : ' + nbOK + ' sur ' + nbTot + ' (conseil x classe)');
if (ecrire) {
  var f = path.join(__dirname, '..', 'src', 'tour.js'), s = fs.readFileSync(f, 'utf8'), a = s.indexOf('/*CONSEILS_OK*/'), b = s.indexOf('/*FIN*/', a);
  s = s.slice(0, a) + '/*CONSEILS_OK*/' + JSON.stringify(OK) + s.slice(b);
  fs.writeFileSync(f, s); console.log('src/tour.js mis à jour');
}
module.exports = { OK: OK, agg: agg };
