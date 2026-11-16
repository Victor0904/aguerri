/* Probabilités de réussite des épreuves de rang selon le niveau moyen de mini-jeu, et jours d'attente attendus. */
var X = require('./lib.js'), AG = X.AG;
function phi(z) { // fonction de répartition normale
  var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
function pNiveau(mu, sd, seuil) { return 1 - phi((seuil - 0.5 - mu) / sd); }   // niveau arrondi >= seuil
var rows = [];
for (var r = 1; r <= 8; r++) {
  var seuil = AG.NIVEAU_EPREUVE[r], row = { 'rang visé': AG.RANGS[r], 'niveau exigé ×3': seuil, 'total requis': AG.SEUILS_RANG[r] };
  [[5, 2], [7, 2], [9, 2], [11, 2], [14, 1.5]].forEach(function (c) {
    var p1 = pNiveau(c[0], c[1], seuil), p3 = Math.pow(p1, 3);
    row['mu' + c[0] + ': p/essai'] = (100 * p3).toFixed(p3 < 0.001 ? 4 : 1) + ' %';
    row['mu' + c[0] + ': essais'] = p3 < 1e-6 ? '∞' : (1 / p3 < 10 ? (1 / p3).toFixed(1) : Math.round(1 / p3));
  });
  rows.push(row);
}
console.table(rows);
