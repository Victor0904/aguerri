/* Épreuves de rang : probabilité de réussite, nombre d'essais attendus avec l'aide, et intérêt d'échouer exprès. Calcul exact (loi normale arrondie) + vérification par simulation du jeu. */
'use strict'; var L = require('./charge.js'), AG = L.AG, R = AG.regles;
function cdf(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
function pGE(t, mu, sd) { var lo = Math.max(0, 0); /* skill = round(clamp(mu + sd z)) >= t  <=> mu + sd z >= t - 0.5 */ return t <= 0 ? 1 : 1 - cdf((t - 0.5 - mu) / sd); }
var base = AG.NIVEAU_EPREUVE, NOM = AG.RANGS;
function aide(k) { var a = 0; AG.EPREUVE_AIDE.forEach(function (x) { if (k >= x) a++; }); return a; }
function seuil(r, k) { return Math.max(4, base[r] - aide(k)); }
function attendu(r, mu, sd, tentSansAide) {
  var pas = 1, E = 0, vivant = 1;
  for (var k = 0; k < 400; k++) { var s = Math.pow(pGE(seuil(r, tentSansAide ? 0 : k), mu, sd), 3); E += vivant; vivant *= (1 - s); if (vivant < 1e-9) break; }
  return E;
}
function attenduTriche(r, mu, sd) { /* 4 échecs volontaires puis tentative au seuil -2 : 4 repos perdus + essais attendus à seuil réduit */ var s = Math.pow(pGE(seuil(r, 4), mu, sd), 3); return 4 + 1 / s; }
console.log('NIVEAU_EPREUVE =', JSON.stringify(base), ' EPREUVE_AIDE =', JSON.stringify(AG.EPREUVE_AIDE), ' (seuil plancher 4)');
[7, 9, 11].forEach(function (mu) {
  console.log('\nJoueur de niveau moyen ' + mu + ' (± 2) : probabilité de réussir UNE tentative (3 mini-jeux à la suite) et nombre moyen de tentatives (1 par repos)');
  console.log('rang visé | seuil base / après 2 / après 4 échecs | P(1 tentative) base → seuil-2 | tentatives attendues avec aide | sans aide | si on échoue exprès 4 fois (repos perdus + essais)');
  for (var r = 1; r <= 8; r++) {
    var p0 = Math.pow(pGE(base[r], mu, 2), 3), p2 = Math.pow(pGE(seuil(r, 4), mu, 2), 3);
    console.log(NOM[r] + ' | ' + base[r] + ' / ' + seuil(r, 2) + ' / ' + seuil(r, 4) + ' | ' + (100 * p0).toFixed(1) + ' % → ' + (100 * p2).toFixed(1) + ' % | ' + attendu(r, mu, 2).toFixed(1) + ' | ' + attendu(r, mu, 2, true).toFixed(1) + ' | ' + attenduTriche(r, mu, 2).toFixed(1));
  }
});
// vérification dans le jeu : R.seuilEpreuve suit bien les échecs, plancher 4, remise à zéro
var g = L.nouvellePartie({ seed: 1 }), p = g.p; var lg = [];
for (var i = 0; i < 6; i++) { lg.push(R.seuilEpreuve(p)); R.echouerEpreuve(p); }
console.log('\nrang C visé : seuils après 0..5 échecs = ' + lg.join(', ') + ' (jeu)');
p.rang = 4; p.epreuve.echecs = 0; lg = []; for (i = 0; i < 6; i++) { lg.push(R.seuilEpreuve(p)); R.echouerEpreuve(p); } console.log('rang SS visé (depuis S) : ' + lg.join(', '));
// Moment où l'on réveille : l'épreuve se rouvre au repos complet
console.log('Texte affiché par R.resumeEpreuve (rang SS, 4 échecs) :', JSON.stringify(R.resumeEpreuve(p).lignes));
