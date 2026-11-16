/* node tests/equilibre2/appliquer_coefs.js '[["guerrier",0.95,0.95],...]' : écrit coefDeg/coefPv dans src/combat.js */
'use strict';
var fs = require('fs'), p = require('path').join(__dirname, '..', '..', 'src', 'combat.js'), s = fs.readFileSync(p, 'utf8'), L = JSON.parse(process.argv[2]);
L.forEach(function (x) {
  var re = new RegExp("(" + x[0] + ": \\{[^\\n]*coefDeg: )[0-9.]+(, coefPv: )[0-9.]+");
  if (!re.test(s)) throw new Error('classe introuvable ' + x[0]);
  s = s.replace(re, '$1' + x[1] + '$2' + x[2]);
});
fs.writeFileSync(p, s); console.log('coefficients écrits');
