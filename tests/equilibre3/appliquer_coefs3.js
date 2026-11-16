/* Écrit les coefficients par emplacements d'un fichier data/coefs_<nom>.json dans src/combat.js (CLASSES[c].coefs). node appliquer_coefs3.js <nom> */
var fs = require('fs'), c = JSON.parse(fs.readFileSync(__dirname + '/data/coefs_' + process.argv[2] + '.json')), p = __dirname + '/../../src/combat.js', s = fs.readFileSync(p, 'utf8');
Object.keys(c).forEach(function (cls) {
  var txt = 'coefs: {' + ['3', '4', '5'].map(function (nb) { return nb + ': [' + c[cls][nb][0].toFixed(3) + ', ' + c[cls][nb][1].toFixed(3) + ']'; }).join(', ') + '}';
  var re = new RegExp('(    ' + cls + ': \\{[^\\n]*?)(, coefs: \\{[^}]*\\})?( \\},?\\n)'), m = re.exec(s); if (!m) throw new Error(cls);
  s = s.slice(0, m.index) + m[1] + ', ' + txt + m[3] + s.slice(m.index + m[0].length);
});
fs.writeFileSync(p, s); console.log('coefs écrits');
