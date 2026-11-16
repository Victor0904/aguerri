/* Fragments : coût en or du fragment selon la source. Mystère de niveau 1 + démantèlement = contournement ? */
'use strict'; var L = require('./charge.js'), AG = L.AG, O = AG.objets, R = AG.regles;
function moy(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
[[4, 'rang S'], [5, 'rang SS']].forEach(function (rr) {
  var g = L.nouvellePartie({ seed: 3 }), p = g.p; p.rang = rr[0]; p.tour.max = 40 + rr[0] * 5; AG.etat.or = 1e9;
  var lim = R.limitesMystere(p);
  console.log('\n' + rr[1] + ' : niveau mystère max ' + lim.nivMax + ', qualité max ' + lim.qualiteMax);
  console.log('niveau | qualité | prix | valeur obtenue (moy. 80 tirages) | fragments au démantèlement | or par fragment');
  [1, 5, 20, lim.nivMax].forEach(function (niv) {
    for (var q = 0; q <= lim.qualiteMax; q++) {
      var prix = R.prixMystere(p, niv, q), fr = [], val = [];
      for (var i = 0; i < 80; i++) { var m = R.acheterMystere(p, niv, q); fr.push(O.fragmentsDe(m.objet)); val.push(m.valeur); AG.etat.coffre.length = 0; }
      console.log(niv + ' | ' + O.QUALITES[q].nom + ' | ' + fmt(prix) + ' | ' + fmt(moy(val)) + ' | ' + moy(fr).toFixed(1) + ' | ' + (prix / moy(fr)).toFixed(1));
    }
  });
});
