/* Arbitrage 2b : "sniper" les ventes des marchands à 5 s de la fin (moteur réel), puis revendre. */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, Ae = AG.encheres, L = X.L, H = 3600000;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return a.length ? s / a.length : 0; }
var rows = [];
[ [1, 15], [4, 45], [8, 95] ].forEach(function (c) {
  [0.5, 0.6, 0.7, 0.8, 0.95].forEach(function (theta) {
    AG.etat = AG.nouvelEtat(); AG.etat.or = 1e12; Ae._reset(); L.horloge.t = L.T0;
    var p = R.creerPerso({ nom: 'A', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.rang = c[0]; p.tour.max = c[1];
    var vus = {}, liste = [];
    for (var h = 0; h < 24 * 8; h += 1.5) { L.horloge.t = L.T0 + h * H; Ae.ventes().forEach(function (v) { if (!vus[v.cle]) { vus[v.cle] = 1; liste.push({ cle: v.cle, fin: v.finPrevue }); } }); }
    liste.sort(function (a, b) { return a.fin - b.fin; });
    // repartir de zéro : Ae._reset ne remet pas l'horloge monotone de l'état
    AG.etat = AG.nouvelEtat(); AG.etat.or = 1e12; Ae._reset(); p = R.creerPerso({ nom: 'A', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.rang = c[0]; p.tour.max = c[1];
    var gains = [], n = 0, essais = 0;
    liste.forEach(function (x) {
      if (x.fin > L.T0 + 7.5 * 24 * H) return;
      L.horloge.t = x.fin - 5000;
      var v = Ae.vue(x.cle); if (!v || v.terminee || v.achat <= 0 && false) return;
      essais++;
      var V = O.valeur(v.objet); if (v.minimum > theta * V) return;
      var or0 = AG.etat.or;
      var r = Ae.encherir(x.cle, v.minimum); if (!r.ok) return;
      L.horloge.t = x.fin + 1000; Ae.regler();
      var rec = Ae.recuperer();
      // si on a gagné, un objet est entré dans le coffre
      var o = AG.etat.coffre.pop();
      var cout = or0 - (AG.etat.or - rec.or) ; // approximatif : or0 - or après récupération (rendu inclus)
      cout = or0 - AG.etat.or;
      if (!o) return;
      var mise = Math.max(Ae.miseMin(o), Math.round(V * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(V));
      var st = Ae._essaiVente(o, mise, achat, 8, 's' + x.cle + theta);
      var net = (st.meneur != null ? Ae.netVendeur(st.prix) : O.prixVente(o)) - Ae.depotDe(mise);
      gains.push({ cout: cout, net: net, V: V });
      n++;
    });
    if (!gains.length) { rows.push({ rang: AG.RANGS[c[0]], theta: theta, achats: 0 }); return; }
    var coutTot = 0, netTot = 0; gains.forEach(function (g) { coutTot += g.cout; netTot += g.net; });
    rows.push({ rang: AG.RANGS[c[0]], theta: theta, ventes: essais, achats: gains.length, 'coût moy': Math.round(coutTot / gains.length), 'net revente moy': Math.round(netTot / gains.length), rendement: (netTot / coutTot).toFixed(2), 'profit/jour': Math.round((netTot - coutTot) / 7.5) });
  });
});
console.table(rows);
