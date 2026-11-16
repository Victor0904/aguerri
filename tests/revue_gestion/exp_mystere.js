/* Rendement des objets mystère : prix payé, valeur O.valeur, revente boutique, revente aux acheteurs simulés (meilleurs paramètres). */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, Ae = AG.encheres;
var N = 400;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }
var rows = [];
[ [0,5,0,2], [1,15,1,2], [1,15,2,2], [2,25,2,3], [2,25,3,3], [4,45,3,4], [4,45,4,4], [4,50,4,4], [6,70,3,4], [6,70,4,4], [8,100,4,4], [8,100,3,4] ].forEach(function (c) {
  var rang = c[0], niv = c[1], q = c[2];
  AG.etat = AG.nouvelEtat(); AG.etat.or = 1e12; Ae._reset();
  var p = R.creerPerso({ nom: 'M', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.rang = rang; p.tour.max = niv;
  var lim = R.limitesMystere(p); var nv = Math.min(niv, lim.nivMax);
  var prix = R.prixMystere(p, nv, q), vals = [], pnj = [], ench = [], enchOpt = [], monte = 0, pts = [];
  for (var i = 0; i < N; i++) {
    var r = R.acheterMystere(p, nv, q); if (!r.ok) { console.log(r.raison); break; }
    var o = r.objet, V = O.valeur(o); vals.push(V); pnj.push(O.prixVente(o)); if (r.monte) monte++;
    // enchère : mise 0,5 V, 8 h, achat immédiat V (meilleure combinaison trouvée par exp_encheres)
    var mise = Math.max(Ae.miseMin(o), Math.round(V * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(V));
    var st = Ae._essaiVente(o, mise, achat, 8, 'm' + c.join('_') + i), dep = Ae.depotDe(mise);
    ench.push(st.meneur != null ? Ae.netVendeur(st.prix) - dep : O.prixVente(o) - dep);
    // enchère sans achat immédiat, mise 0,3 V, 24 h
    var mise2 = Math.max(Ae.miseMin(o), Math.round(V * 0.3)), st2 = Ae._essaiVente(o, mise2, 0, 24, 'n' + c.join('_') + i), dep2 = Ae.depotDe(mise2);
    enchOpt.push(st2.meneur != null ? Ae.netVendeur(st2.prix) - dep2 : O.prixVente(o) - dep2);
    var b = O.bonus(o), s = 0; X.ST.forEach(function (k) { s += b[k] || 0; }); pts.push(s);
  }
  rows.push({ rang: AG.RANGS[rang], niv: nv, qualite: q, prix: prix, valeurMoy: Math.round(mean(vals)), 'valeur/prix': (mean(vals) / prix).toFixed(2), 'boutique/prix': (mean(pnj) / prix).toFixed(2), 'enchere(0.5V,8h,achat V)/prix': (mean(ench) / prix).toFixed(2), 'enchere(0.3V,24h)/prix': (mean(enchOpt) / prix).toFixed(2), montee: (monte / N).toFixed(2), pts: mean(pts).toFixed(1), 'prix par point': Math.round(prix / mean(pts)) });
});
console.table(rows);
