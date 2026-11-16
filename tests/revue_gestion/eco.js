/* Compare les sources et puits d'or de deux fichiers de bilan : node eco.js resultats/avant.json resultats/apres.json "regulier 7" */
var fs = require('fs'), a = JSON.parse(fs.readFileSync(process.argv[2])), b = JSON.parse(fs.readFileSync(process.argv[3])), cle = process.argv[4];
function f(x) { return Math.round(x || 0).toLocaleString('fr-FR'); }
(cle ? [cle] : Object.keys(a)).forEach(function (k) {
  console.log('## ' + k);
  ['src', 'puits'].forEach(function (t) {
    var ks = {}; Object.keys(a[k][t]).concat(Object.keys(b[k][t])).forEach(function (c) { ks[c] = 1; });
    var sa = 0, sb = 0; Object.keys(ks).forEach(function (c) { sa += a[k][t][c] || 0; sb += b[k][t][c] || 0; });
    console.log(t + ' (total ' + f(sa) + ' -> ' + f(sb) + ')');
    Object.keys(ks).sort(function (x, y) { return (b[k][t][y] || 0) - (b[k][t][x] || 0); }).forEach(function (c) { console.log('   ' + c + ' : ' + f(a[k][t][c]) + ' -> ' + f(b[k][t][c])); });
  });
});
