/* Arbitrage 2 : acheter chez les marchands (ventes du jeu) puis revendre aux acheteurs simulés. Borne haute : on connaît le prix final F. */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, Ae = AG.encheres, L = X.L, H = 3600000;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return a.length ? s / a.length : 0; }
var rows = [];
[ [1, 15], [4, 45], [8, 95] ].forEach(function (c) {
  AG.etat = AG.nouvelEtat(); AG.etat.or = 1e12; Ae._reset();
  var p = R.creerPerso({ nom: 'A', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.rang = c[0]; p.tour.max = c[1];
  var vus = {}, recs = [];
  for (var h = 0; h < 24 * 8; h += 1.5) {                       // 8 jours, un coup d'oeil toutes les 1,5 h
    L.horloge.t = L.T0 + h * H;
    Ae.ventes().forEach(function (v) {
      if (vus[v.cle]) return; vus[v.cle] = 1;
      var fin = v.finPrevue; var save = L.horloge.t;
      L.horloge.t = fin - 1; var w = Ae.vue(v.cle); L.horloge.t = save;
      var F = w.prix; if (!(F > 0)) return;
      var o = v.objet, V = O.valeur(o);
      var mise = Math.max(Ae.miseMin(o), Math.round(V * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(V));
      var st = Ae._essaiVente(o, mise, achat, 8, 'r' + c.join('_') + v.cle);
      var net = (st.meneur != null ? Ae.netVendeur(st.prix) : O.prixVente(o)) - Ae.depotDe(mise);
      var cout = Math.ceil(F * 1.0);
      recs.push({ V: V, F: F, achatImm: v.achat, cout: cout, net: net, ratio: net / cout, q: o.qualite, duree: v.finPrevue - v.debut });
    });
  }
  var pos = recs.filter(function (r) { return r.ratio > 1.0; }), bons = recs.filter(function (r) { return r.ratio > 1.2; });
  rows.push({ rang: AG.RANGS[c[0]], ventesAnalysees: recs.length, 'F/V moy': (mean(recs.map(function (r) { return r.F / r.V; }))).toFixed(2), 'net/coût moy': mean(recs.map(function (r) { return r.ratio; })).toFixed(2),
    'part rentable (>1)': (pos.length / recs.length).toFixed(2), 'part >+20 %': (bons.length / recs.length).toFixed(2), 'profit moy si rentable': Math.round(mean(pos.map(function (r) { return r.net - r.cout; }))), 'profit moy si >+20%': Math.round(mean(bons.map(function (r) { return r.net - r.cout; }))), 'cout moy des >+20%': Math.round(mean(bons.map(function (r) { return r.cout; }))), 'nb >+20 % par jour': (bons.length / 8).toFixed(1) });
});
console.table(rows);
