/* Ajuste les coefficients de classe par nombre d'emplacements ([dégâts, vie]) pour équilibrer les réglages cherchés (A contre A).
   node fit_A.js <tag> <iterations> [evals=1500] [nMat=100] [eta=0.5]    état : data/coefs_<tag>.json (repris s'il existe) ; recherche à chaud entre les itérations. */
'use strict';
var cp = require('child_process'), fs = require('fs'), path = require('path');
var tag = process.argv[2], iters = +process.argv[3] || 5, evals = +process.argv[4] || 1500, nMat = +process.argv[5] || 100, eta = +process.argv[6] || 0.5;
var CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], F = path.join(__dirname, 'data', 'coefs_' + tag + '.json');
var AG = require('./charger_min.js');
var coefs = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : null;
if (!coefs) { coefs = {}; CL.forEach(function (c) { var k = AG.combat.CLASSES[c]; coefs[c] = {}; [3, 4, 5].forEach(function (nb) { var t = k.coefs && k.coefs[nb]; coefs[c][nb] = t ? t.slice() : [k.coefDeg || 1, k.coefPv || 1]; }); }); }
for (var it = 0; it < iters; it++) {
  var env = Object.assign({}, process.env, { COEFS: JSON.stringify(coefs) });
  cp.execSync('./lancer_A.sh ' + tag + ' 1 ' + evals + ' ' + (1 + it) + ' 0', { cwd: __dirname, env: env, stdio: 'ignore' });
  var out = cp.execSync('node mat3.js ' + tag + ' 1 ' + nMat + ' ' + (13000000 + 100000 * it) + ' 0', { cwd: __dirname, env: env }).toString();
  var lines = out.trim().split('\n'), glob = lines[lines.length - 1];
  var moyByNb = {}; lines.forEach(function (l) { var m = /^nb(\d) globaux (.*?) \|/.exec(l); if (m) moyByNb[m[1]] = m[2].split(/\s+/).filter(function (x, i) { return i % 2 === 1; }).map(Number); });
  console.log('it ' + it + ' ' + glob);
  [3, 4, 5].forEach(function (nb) { console.log('   nb' + nb + ' ' + (moyByNb[nb] || []).join('/')); });
  CL.forEach(function (c, i) { [3, 4, 5].forEach(function (nb) {
    var g = moyByNb[nb][i] / 100, f = 1 + eta * (0.5 - g); coefs[c][nb][0] *= Math.sqrt(f); coefs[c][nb][1] *= Math.sqrt(f);
  }); });
  fs.writeFileSync(F, JSON.stringify(coefs));
}
console.log(JSON.stringify(coefs));
