/* Les réglages A (appris contre les six défauts à égalité de caractéristiques) tiennent-ils contre des adversaires jamais vus : les 60 étages 41-100 de la tour ? */
'use strict';
var K = require('./lib.js'), AG = K.AG, fs = require('fs');
var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
var rows = { boss: { def: [], reg: [] }, normal: { def: [], reg: [] } }, parMeca = {};
K.CLASSES.forEach(function (c) {
  var A = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_5_12_300.json')), cfg = K.versMoteur(A.cfg);
  for (var n = 41; n <= 100; n++) {
    var e = AG.tour.etage(n).combattant, r = AG.tour.reference(c, n), d = { nom: 'J', cls: c, stats: r.stats, competences: AG.competences.configParDefaut(c, 5), effets: [] }, g = { nom: 'J', cls: c, stats: r.stats, competences: cfg, effets: [] };
    var wd = K.evaluer(d, [e], 40, 100000 + n).win, wg = K.evaluer(g, [e], 40, 100000 + n).win, k = n % 10 === 0 ? 'boss' : 'normal';
    rows[k].def.push(wd); rows[k].reg.push(wg);
    var m = e.mecanique ? e.mecanique.type : 'aucune'; (parMeca[m] = parMeca[m] || { d: [], g: [] }); parMeca[m].d.push(wd); parMeca[m].g.push(wg);
  }
});
console.log('étages 41-100, joueur de référence (5 empl.), réglage A (jamais vu ces ennemis) contre réglage par défaut :');
['normal', 'boss'].forEach(function (k) { console.log('  ' + k + ' : défaut ' + K.pc(avg(rows[k].def), 0) + ' % -> réglé A ' + K.pc(avg(rows[k].reg), 0) + ' % (' + rows[k].def.length + ' couples classe×étage, 40 combats chacun)'); });
Object.keys(parMeca).forEach(function (m) { console.log('  ' + m.padEnd(22), 'défaut ' + K.pc(avg(parMeca[m].d), 0).padStart(3) + ' -> réglé A ' + K.pc(avg(parMeca[m].g), 0).padStart(3) + '  (n=' + parMeca[m].d.length + ')'); });
