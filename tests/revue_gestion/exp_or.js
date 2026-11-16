/* Valeur en points de caractéristique équivalents de chaque usage de l'or, par rang (mesure : égalité de taux de victoire). */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, ST = X.ST;
var G = 250;
function comb(cls, total, nb, niv, nbUp) {
  var cfg = AG.competences.configParDefaut(cls, nb).map(function (c, i) { c.niv = (nbUp == null || i < nbUp) ? niv : 1; return c; });
  return { nom: 'x', cls: cls, stats: X.balanced(total), competences: cfg, effets: [] };
}
function wrMoy(c, floors) { var s = 0; floors.forEach(function (f) { s += X.wrEtage(c, f, G, 100 + f); }); return s / floors.length; }
function bis(f, cible, lo, hi) { for (var i = 0; i < 14; i++) { var m = (lo + hi) / 2; if (f(m) < cible) lo = m; else hi = m; } return (lo + hi) / 2; }
var out = [];
['guerrier', 'mage', 'archer'].forEach(function (cls) {
  for (var r = 0; r <= 8; r++) {
    var nb = X.emplacementsRang(r), n0 = Math.min(97, r * 10 + 5), floors = [n0 - 1, n0, n0 + 1];
    var mk = function (n) { return function (t) { return wrMoy(comb(cls, t, nb, n), floors); }; };
    var total = bis(mk(1), 0.5, 10, 3500);
    var row = { classe: cls, rang: AG.RANGS[r], total50: Math.round(total) };
    [1, 2, 4, 6, 9].forEach(function (n) {
      var wm = wrMoy(comb(cls, total, nb, n + 1), floors);
      var t2 = bis(mk(n), wm, 10, 3500);         // total nécessaire (niveau n) pour égaler le niveau n+1 à 'total'
      var pts = total - t2 + 0;                    // points économisés
      var base = bis(mk(n), 0.5, 10, 3500), up = bis(mk(n + 1), 0.5, 10, 3500);
      var gain = base - up;                        // points équivalents du passage n -> n+1 de TOUS les sorts équipés
      var cout = 0; AG.competences.configParDefaut(cls, nb).forEach(function (c) { cout += AG.competences.coutAmelioration(c.id, n); });
      row['niv' + n + '>' + (n + 1)] = gain.toFixed(1) + 'pt/' + cout + 'or=' + (1000 * gain / cout).toFixed(1);
    });
    out.push(row);
  }
});
console.table(out);
