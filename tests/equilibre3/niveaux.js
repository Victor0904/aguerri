/* Réglages par défaut aux niveaux de compétence 1, 10 et 20 (toutes les compétences au même niveau, des deux côtés). node niveaux.js [n=100] [niveaux=1,10,20] [total=600] */
'use strict';
var L = require('./lib3.js'), K = L.K, n = +process.argv[2] || 100, nivs = (process.argv[3] || '1,10,20').split(',').map(Number), tot = +process.argv[4] || 600;
var res = {};
nivs.forEach(function (niv) {
  var lo = 1, hi = 0, pire = 0, txt = '';
  [3, 4, 5].forEach(function (nb) {
    var D = L.CL.map(function (c) { return K.perso(c, tot, K.vm(K.defCfg(c, nb), niv)); }), m = L.matrice(D, n, 7000000);
    m.moy.forEach(function (x) { lo = Math.min(lo, x); hi = Math.max(hi, x); });
    txt += ' | nb' + nb + ' ' + m.moy.map(function (x) { return L.f0(x); }).join('/') + ' pire ' + L.f0(m.pire.v) + ' ' + m.pire.q.slice(0, 7) + ' d=' + (m.st.somme / m.st.n).toFixed(0);
    pire = Math.max(pire, m.pire.v);
  });
  console.log('niv ' + String(niv).padStart(2) + ' classes ' + L.f0(lo) + '–' + L.f0(hi) + ' pire duel ' + L.f0(pire) + txt);
});
