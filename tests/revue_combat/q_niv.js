'use strict';
var K = require('./lib.js'), AG = K.AG, fs = require('fs');
var nb = 5, T = 300, avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
var res = {};
[1, 3, 5, 10].forEach(function (niv) {
  var w = [], wt = [];
  K.CLASSES.forEach(function (c) {
    var A = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')), advs = K.champ(T, nb);
    var d = K.defaut(c, nb).map(function (x) { return Object.assign({}, x, { niv: niv }); }), t = K.versMoteur(A.cfg).map(function (x) { return Object.assign({}, x, { niv: niv }); });
    w.push(K.evaluer(K.perso(c, T, d), advs, 60, 980000).win); wt.push(K.evaluer(K.perso(c, T, t), advs, 60, 980000).win);
  });
  res[niv] = { def: avg(w), reg: avg(wt) }; console.log('niveau des compétences', niv, ': défaut ' + K.pc(avg(w), 0) + ' %, réglé ' + K.pc(avg(wt), 0) + ' % (contre le champ des défauts niveau 1)');
});
// étages : pourcentage de caractéristiques par étage selon la section
var F = AG.tour.FOURCHETTES, S = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+ (81-90)', 'SSSS+ (91-100)'];
F.forEach(function (f, i) { var pas = (f[1] - f[0]) / 9, rel = pas / ((f[0] + f[1]) / 2); console.log('rang ' + S[i].padEnd(16), 'pas par étage ' + (rel * 100).toFixed(1) + ' % ; 11 % de caractéristiques = ' + (0.11 / rel).toFixed(1) + ' étages ; 5 % = ' + (0.05 / rel).toFixed(1)); });
fs.writeFileSync(__dirname + '/data/Qniv.json', JSON.stringify(res));
