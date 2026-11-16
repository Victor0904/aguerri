var X = require('./lib.js'), AG = X.AG;
function comb(cls, total, nb, niv) { var cfg = AG.competences.configParDefaut(cls, nb).map(function (c) { c.niv = niv; return c; }); return { nom: 'x', cls: cls, stats: X.balanced(total), competences: cfg, effets: [] }; }
['guerrier','mage','archer'].forEach(function (cls) {
[ [63,3,[4,5,6]], [146,3,[14,15,16]], [276,4,[24,25,26]] ].forEach(function (a) {
  var line = cls + ' total ' + a[0] + ' : ';
  [1,2,3,5,8,10].forEach(function (n) { var s = 0; a[2].forEach(function (f) { s += X.wrEtage(comb(cls, a[0], a[1], n), f, 400, 100 + f); }); line += 'niv' + n + '=' + (s / 3).toFixed(2) + ' '; });
  // sans compétence
  var s0 = 0; a[2].forEach(function (f) { s0 += X.wrEtage({ nom: 'x', cls: cls, stats: X.balanced(a[0]), competences: [], effets: [] }, f, 400, 100 + f); });
  console.log(line + ' sans-sorts=' + (s0 / 3).toFixed(2));
}); });
