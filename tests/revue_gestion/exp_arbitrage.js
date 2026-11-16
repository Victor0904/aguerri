/* Arbitrage 1 : boutique -> enchères (revente aux acheteurs simulés), par qualité et par tirage. */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, Ae = AG.encheres;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return a.length ? s / a.length : 0; }
var recs = [];
[0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(function (rang) {
  for (var j = 0; j < 120; j++) {
    var jour = '2026-12-' + (j + 100);
    var stock = O.boutique(jour, rang, 12345 + j);
    stock.forEach(function (o, i) {
      var V = O.valeur(o), prix = o.prix, best = -1e18;
      [[0.3, 24, 0], [0.5, 8, 1.0], [0.4, 8, 1.0], [0.6, 24, 1.0], [0.25, 24, 0], [0.5, 2, 1.0], [0.4, 24, 1.3]].forEach(function (pa) {
        var mise = Math.max(Ae.miseMin(o), Math.round(V * pa[0])), achat = pa[2] ? Math.max(Ae.achatMin(mise), Math.round(V * pa[2])) : 0;
        var st = Ae._essaiVente(o, mise, achat, pa[1], 'b' + rang + j + i + pa[0] + pa[1]);
        var net = (st.meneur != null ? Ae.netVendeur(st.prix) : O.prixVente(o)) - Ae.depotDe(mise);
        if (net > best) best = net;   // meilleur paramétrage a posteriori (borne haute)
      });
      recs.push({ rang: rang, q: o.qualite, tir: o.tirage, prix: prix, V: V, net: best, ratio: best / prix });
    });
  }
});
var rows = [];
[0, 1, 2, 3, 4].forEach(function (q) {
  [[0, 33], [33, 66], [66, 85], [85, 101]].forEach(function (b) {
    var s = recs.filter(function (r) { return r.q === q && r.tir >= b[0] && r.tir < b[1]; });
    if (s.length < 5) return;
    rows.push({ qualite: q, tirage: b[0] + '-' + b[1], n: s.length, 'net/prix (meilleur param. a posteriori)': mean(s.map(function (r) { return r.ratio; })).toFixed(2), 'max': Math.max.apply(null, s.map(function (r) { return r.ratio; })).toFixed(2), 'part >1': (s.filter(function (r) { return r.ratio > 1; }).length / s.length).toFixed(2) });
  });
});
console.table(rows);
var gain = recs.filter(function (r) { return r.ratio > 1; });
console.log('objets de boutique revendables avec profit :', gain.length, '/', recs.length, ' profit moyen sur ceux-là', Math.round(mean(gain.map(function (r) { return r.net - r.prix; }))), 'or');
