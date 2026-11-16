/* Mesure rapide : matrices des réglages optimisés connus (A du contre-visiteur, niveau 1 et 10) et des défauts, sur le moteur courant.
   node quick.js [n=100] [base=9000000] */
'use strict';
var L = require('./lib3.js'), K = L.K, n = +process.argv[2] || 100, base = +process.argv[3] || 9000000;
[1, 10].forEach(function (niv) { [3, 4, 5].forEach(function (nb) {
  var total = niv > 1 ? 1500 : 300;
  var A = L.CL.map(function (c) { return K.perso(c, total, K.vm(K.lire('A_' + c + '_' + nb + '_' + niv).cfg, niv)); });
  var D = L.CL.map(function (c) { return K.perso(c, total, K.vm(K.defCfg(c, nb), niv)); });
  L.affiche('niv' + niv + ' nb' + nb + ' A  ', L.matrice(A, n, base));
  L.affiche('niv' + niv + ' nb' + nb + ' déf', L.matrice(D, n, base));
}); });
