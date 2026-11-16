/* Matrices des réglages cherchés (A3_<tag>_*) : A contre A sur graines neuves, durées par classe. node mat3.js <tag> [niv=1] [n=150] [base=11000000] [détail=0] */
'use strict';
var L = require('./lib3.js'), K = L.K, tag = process.argv[2], niv = +process.argv[3] || 1, n = +process.argv[4] || 150, base = +process.argv[5] || 11000000, detail = process.argv[6] === '1';
var total = niv > 1 ? 1500 : 300, glob = { pire: 0, n75: 0, n70: 0, n80: 0, lo: 1, hi: 0, lt6: 0, N: 0, dmin: 99, temps: 0 }, res = {};
[3, 4, 5].forEach(function (nb) {
  var P = L.CL.map(function (c) { return K.perso(c, total, K.vm(JSON.parse(L.fs.readFileSync(__dirname + '/data/A3_' + tag + '_' + c + '_' + nb + '_' + niv + '.json', 'utf8')).cfg, niv)); });
  var m = L.matrice(P, n, base + nb * 100000); res[nb] = m;
  L.affiche('nb' + nb, m);
  glob.pire = Math.max(glob.pire, m.pire.v); glob.n75 += m.n75; glob.n70 += m.n70; glob.n80 += m.n80; glob.lt6 += m.st.lt6; glob.N += m.st.n; glob.dmin = Math.min(glob.dmin, m.st.dmin); glob.temps += m.st.temps;
  m.moy.forEach(function (x) { glob.lo = Math.min(glob.lo, x); glob.hi = Math.max(glob.hi, x); });
  if (detail) { console.log('   top duels: ' + m.duels.slice(0, 6).map(function (d) { return d.q + ' ' + L.f0(d.v); }).join(', ')); L.CL.forEach(function (c) { var s = m.st.parClasse[c]; console.log('   ' + c + ' <6s ' + (100 * s.lt6 / s.n).toFixed(1) + '% min ' + s.min.toFixed(1) + ' temps ' + (100 * s.temps / s.n).toFixed(1) + '%'); }); }
});
console.log('GLOBAL tag ' + tag + ' niv ' + niv + ' : classes ' + L.f0(glob.lo) + '–' + L.f0(glob.hi) + ' | pire duel ' + L.f0(glob.pire) + ' | duels >=75: ' + glob.n75 + ' >=70: ' + glob.n70 + ' >80: ' + glob.n80 + ' | <6s ' + (100 * glob.lt6 / glob.N).toFixed(2) + '% min ' + glob.dmin.toFixed(1) + ' s | temps limite ' + (100 * glob.temps / glob.N).toFixed(2) + '%');
