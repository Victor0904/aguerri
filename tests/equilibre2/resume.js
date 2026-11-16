/* node tests/equilibre2/resume.js <tag> : résumé des fichiers data/<tag>_<nb>.json (objectifs 2, 3, 4) */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('../charger.js'), tag = process.argv[2] || 'x', CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'];
var vus = {}, gains = [];
function pc(x) { return String(Math.round(100 * x)).padStart(3); }
[3, 4, 5].forEach(function (nb) {
  var f = path.join(__dirname, 'data', tag + '_' + nb + '.json'); if (!fs.existsSync(f)) return; var o = JSON.parse(fs.readFileSync(f));
  ['matA', 'matB'].forEach(function (k) { var m = o[k]; if (!m) return; console.log(nb + ' empl ' + k + ' : ' + CL.map(function (c, i) { return c.slice(0, 3) + pc(m.moy[i]); }).join(' ') + ' | min ' + pc(m.min) + ' max ' + pc(m.max) + ' | pire ' + pc(m.pire) + ' ' + m.quel + ' | >85: ' + m.n85 + ' >=80: ' + m.n80); });
  console.log('   A avant->après : ' + CL.map(function (c) { return c.slice(0, 3) + ' ' + pc(o.A[c].avant) + '>' + pc(o.A[c].apres); }).join('  '));
  if (o.gain) { var g = CL.map(function (c) { return o.gain[c]; }); gains.push(g); console.log('   gain r50 : ' + CL.map(function (c, i) { return c.slice(0, 3) + ' ' + (100 * g[i]).toFixed(1); }).join('  ') + ' | moy ' + (100 * g.reduce(function (a, b) { return a + b; }, 0) / 6).toFixed(1) + ' %'); }
  ['A', 'B'].forEach(function (k) { CL.forEach(function (c) { if (o[k][c] && o[k][c].comps) o[k][c].comps.forEach(function (x) { vus[x.id] = (vus[x.id] || 0) + 1; }); }); });
  Object.keys(o.S || {}).forEach(function (k) { o.S[k].forEach(function (x) { vus[x.id] = (vus[x.id] || 0) + 1; }); });
});
var ids = Object.keys(AG.competences.liste), abs = ids.filter(function (i) { return !vus[i]; });
console.log('couverture ' + (ids.length - abs.length) + '/72' + (abs.length ? ' ; absentes : ' + abs.join(', ') : ''));
if (gains.length) console.log('gain r50 moyen (tous nb) : ' + (100 * gains.reduce(function (a, g) { return a + g.reduce(function (x, y) { return x + y; }, 0) / 6; }, 0) / gains.length).toFixed(1) + ' %');
