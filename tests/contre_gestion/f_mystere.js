/* Objets mystère -> enchères / PNJ / démantèlement : espérance de gain par pièce d'or. */
'use strict'; var L = require('./charge.js'), AG = L.AG, R = AG.regles, O = AG.objets, Ae = AG.encheres, H = L.H;
function moy(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
var g = L.nouvellePartie({ seed: 8 }), p = g.p; p.rang = 4; p.tour.max = 50; AG.etat.or = 1e8;
[[2, 50], [3, 50], [4, 50], [2, 20]].forEach(function (c) {
  var q = c[0], niv = c[1], prix = R.prixMystere(p, niv, q), N = 60, objs = [], vals = [];
  for (var i = 0; i < N; i++) { var m = R.acheterMystere(p, niv, q); objs.push(m.objet); vals.push(m.valeur); }
  var pnj = moy(objs.map(O.prixVente)), frag = moy(objs.map(O.fragmentsDe)), v = moy(vals);
  // enchères : par lots de 6, mise 0,5 V, achat immédiat V, 8 h
  var net = 0, vendus = 0, vtot = 0;
  for (var k = 0; k < N; k += 6) {
    var lot = objs.slice(k, k + 6), dep = 0;
    lot.forEach(function (o) { var V = O.valeur(o), mise = Math.max(Ae.miseMin(o), Math.round(V * 0.5)), achat = Math.max(Ae.achatMin(mise), Math.round(V)); var a = AG.etat.or; var r = Ae.mettreEnVente(o, { mise: mise, achat: achat, duree: 8 }); dep += a - AG.etat.or; if (!r.ok) { AG.etat.coffre.push(o); } vtot += V; });
    H.t += 9 * 3600000; Ae.regler(); var a0 = AG.etat.or; var rec = Ae.recuperer(); net += (AG.etat.or - a0) - 0; vendus += lot.length - Ae.mesVentes().length; H.t += 3600000; Ae.regler(); a0 = AG.etat.or; Ae.recuperer(); net += AG.etat.or - a0; net -= dep; Ae.mesVentes().forEach(function (v) { try { Ae.retirer(v.id); } catch (e) {} });
  }
  console.log('Mystère niv ' + niv + ' ' + O.QUALITES[q].nom + ' : prix ' + fmt(prix) + ', valeur moyenne reçue ' + fmt(v) + ' (' + Math.round(100 * v / prix) + ' % du prix), meilleur ' + fmt(Math.max.apply(null, vals)) + ' (×' + (Math.max.apply(null, vals) / prix).toFixed(1) + '), pire ' + fmt(Math.min.apply(null, vals)) + ' ; revente PNJ ' + fmt(pnj) + ' (' + Math.round(100 * pnj / prix) + ' % du prix) ; fragments ' + frag.toFixed(0) + ' ; enchères : net moyen par objet (dépôt et taxe déduits) ' + fmt(net / N) + ' (' + Math.round(100 * net / N / prix) + ' % du prix), valeur estimée totale ' + fmt(vtot / N));
});
