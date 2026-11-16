/* Meilleurs paramètres de mise en vente (contre les acheteurs simulés) et rendement comparé à la revente à la boutique. */
var L = require('./charge.js'), AG = L.AG, O = AG.objets, Ae = AG.encheres, R = AG.regles;
AG.etat = AG.nouvelEtat(); R.creerPerso({ nom: 'T', race: 'humain', sexe: 'f', cls: 'guerrier' });
var Q = ['Commun','Rare','Épique','Légendaire','Mythique'];
var N = 80;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }
var ratios = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0], durs = [2, 8, 24], achats = [0, 1.0, 1.3, 1.6];
var rows = [];
[ [0,10],[1,10],[2,10],[3,25],[4,45],[1,40],[2,40],[3,70],[4,95],[4,140],[0,60] ].forEach(function (qn) {
  var q = qn[0], niv = qn[1], best = null, tab = [];
  var objs = []; for (var i = 0; i < N; i++) objs.push(O.generer({ niv: niv, qualite: q, graine: 1000 * q + 77 * niv + i }));
  var V = mean(objs.map(O.valeur)), vend = mean(objs.map(O.prixVente)), prixBoutique = mean(objs.map(function (o) { return o.prix; }));
  ratios.forEach(function (r) { durs.forEach(function (h) { achats.forEach(function (a) {
    var net = [], vendu = 0;
    objs.forEach(function (o, i) {
      var v = O.valeur(o), mise = Math.max(Ae.miseMin(o), Math.round(v * r)), achat = a ? Math.max(Ae.achatMin(mise), Math.round(v * a * 1.5 / 1.5)) : 0;
      if (a && achat < Ae.achatMin(mise)) achat = Ae.achatMin(mise);
      var st = Ae._essaiVente(o, mise, achat, h, 'x' + q + niv + i + r + h + a);
      var depot = Ae.depotDe(mise);
      if (st.meneur != null) { vendu++; net.push(Ae.netVendeur(st.prix) - depot); } else net.push(O.prixVente(o) - depot); // invendu: on revend à la boutique
    });
    tab.push({ r: r, h: h, a: a, net: mean(net), vendu: vendu / N });
  }); }); });
  tab.sort(function (x, y) { return y.net - x.net; });
  var b = tab[0], def = tab.filter(function (x) { return x.r === 0.6 && x.h === 24 && x.a === 0; })[0];
  rows.push({ q: Q[q], niv: niv, V: Math.round(V), boutique: Math.round(prixBoutique), vente_pnj: Math.round(vend), meilleur: b.r + '/' + b.h + 'h/achat' + b.a, net: Math.round(b.net), netV: (b.net / V).toFixed(2), vendu: b.vendu.toFixed(2), defaut_net: Math.round(def.net), defaut_netV: (def.net / V).toFixed(2), netVsPrixBoutique: (b.net / prixBoutique).toFixed(2) });
});
console.table(rows);
