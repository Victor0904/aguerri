/* Récompenses de rejeu et étage du jour : meilleur or par énergie, plafond journalier, comparaison à la première victoire. */
'use strict'; var L = require('./charge.js'), AG = L.AG, R = AG.regles, T = AG.tour;
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
console.log('REJEU =', JSON.stringify(AG.REJEU));
[20, 40, 60, 80].forEach(function (mx) {
  var g = L.nouvellePartie({ seed: 3 }), p = g.p; p.tour.max = mx; L.H.t = L.jour(5, 12, 0);
  var jour = R.etageDuJour(p);
  // glouton : 20 combats (100 énergie), choisit à chaque fois le (étage, rang de rejeu) au meilleur or ; on suppose toutes les victoires acquises
  var tot = 0, seq = [], rej = R.rejeuxDuJour(p);
  for (var i = 0; i < 20; i++) {
    var best = null, bv = 0;
    for (var n = 1; n <= mx; n++) { var r = R.recompenseEtage(p, n), v = T.etage(n).recompense.or * r.mult; if (v > bv) { bv = v; best = n; } }
    rej.n[best] = (rej.n[best] || 0) + 1; tot += bv; seq.push(best + ':' + Math.round(bv));
  }
  var prem = T.etage(mx + 1).recompense.or, unit = (20 + 6 * mx);
  console.log('\nPlus haut étage ' + mx + ' (étage du jour : ' + jour + (jour % 10 === 0 ? ', boss' : '') + ') : or d\'une première victoire à l\'étage ' + (mx + 1) + ' = ' + fmt(prem) + ' (' + fmt(prem / 5) + ' or/énergie) ; boss ×4 si étage multiple de 10');
  console.log('  100 énergie de rejeux optimaux = ' + fmt(tot) + ' or (' + fmt(tot / 100) + ' or/énergie) ; séquence : ' + seq.slice(0, 12).join(' '));
  // rejeu du seul étage le plus haut 5 fois
  var p2 = L.nouvellePartie({ seed: 3 }).p; p2.tour.max = mx; var t5 = 0; for (i = 0; i < 5; i++) { var rr = R.recompenseEtage(p2, mx); t5 += T.etage(mx).recompense.or * rr.mult; R.rejeuxDuJour(p2).n[mx] = (R.rejeuxDuJour(p2).n[mx] || 0) + 1; }
  console.log('  5 rejeux du plus haut étage ' + mx + ' : ' + fmt(t5) + ' or (' + fmt(t5 / 25) + ' or/énergie)');
});
// mix : étage du jour boss ?
var g2 = L.nouvellePartie({ seed: 3 }), p3 = g2.p, boss = 0, N = 400, gains = [];
for (var d = 0; d < N; d++) { p3.tour.max = 50; L.H.t = L.jour(d, 12, 0); var j = R.etageDuJour(p3); p3.tour.rej = null; var fois = 0, gj = 0; for (var k = 0; k < 3; k++) { var rr2 = R.recompenseEtage(p3, j); gj += T.etage(j).recompense.or * rr2.mult; R.rejeuxDuJour(p3).n[j] = (R.rejeuxDuJour(p3).n[j] || 0) + 1; } if (j % 10 === 0) boss++; gains.push(gj); }
gains.sort(function (a, b) { return a - b; });
console.log('\nÉtage du jour (max 50), ' + N + ' jours : boss dans ' + (100 * boss / N).toFixed(0) + ' % des jours ; or des 3 combats bonifiés (15 énergie) : médian ' + fmt(gains[N / 2]) + ', maximum ' + fmt(gains[N - 1]) + ' ; première victoire d\'un étage 51 = ' + fmt(T.etage(51).recompense.or));
// l'étage du jour bouge-t-il quand le plus haut étage change ? (re-tirage gratuit)
var p4 = L.nouvellePartie({ seed: 3 }).p, cibles = []; L.H.t = L.jour(7, 12, 0); for (var mx2 = 40; mx2 <= 52; mx2++) { p4.tour.max = mx2; cibles.push(R.etageDuJour(p4)); }
console.log('Étage du jour selon le plus haut étage (40 → 52) : ' + cibles.join(', ') + ' → chaque nouvel étage vaincu déplace la cible : un étage du jour boss revient à chaque passage de dizaine (compteur par étage, donc 3 combats ×3 à chaque fois).');
