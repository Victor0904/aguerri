/* Q2 : fréquence des compétences dans les meilleurs réglages (A et B, 3/4/5 emplacements, pool 12) + diversité des finalistes. */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var freq = {}, tot = {}, div = [];
K.CLASSES.forEach(function (c) { K.ids(c, 12).forEach(function (id) { freq[id] = { A: 0, B: 0, top: 0 }; }); });
K.CLASSES.forEach(function (c) {
  [3, 4, 5].forEach(function (nb) {
    var A = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')), B = JSON.parse(fs.readFileSync(__dirname + '/data/B_' + c + '_' + nb + '.json'));
    A.cfg.forEach(function (x) { freq[x.id].A++; }); B.cfg.forEach(function (x) { freq[x.id].B++; });
    A.top.forEach(function (t) { t.forEach(function (x) { freq[x.id].top += 1 / A.top.length; }); });
    // diversité : distance moyenne entre les ensembles de compétences des finalistes
    var sets = A.top.map(function (t) { return t.map(function (x) { return x.id; }); }), d = 0, n = 0, i, j;
    for (i = 0; i < sets.length; i++) for (j = i + 1; j < sets.length; j++) { var inter = sets[i].filter(function (x) { return sets[j].indexOf(x) >= 0; }).length; d += 1 - inter / nb; n++; }
    var advs = K.champ(300, nb), meta = K.CLASSES.map(function (cc) { return K.perso(cc, 300, K.versMoteur(JSON.parse(fs.readFileSync(__dirname + '/data/A_' + cc + '_' + nb + '_12_300.json')).cfg)); });
    var wd = A.top.map(function (t) { return K.evaluer(K.perso(c, 300, K.versMoteur(t)), advs, 40, 950000).win; });
    var wm = A.top.map(function (t) { return K.evaluer(K.perso(c, 300, K.versMoteur(t)), meta.filter(function (m) { return m.cls !== c; }), 40, 950000).win; });
    div.push({ cls: c, nb: nb, distEnsembles: d / n, vsDefMin: Math.min.apply(null, wd), vsDefMax: Math.max.apply(null, wd), vsMetaMin: Math.min.apply(null, wm), vsMetaMax: Math.max.apply(null, wm) });
  });
});
console.log('compétence                 A(18)  B(18)  fréquence pondérée dans les finalistes');
K.CLASSES.forEach(function (c) { K.ids(c, 12).forEach(function (id, i) { console.log(c.padEnd(9), String(i + 1).padStart(2), id.padEnd(22), String(freq[id].A).padStart(3), String(freq[id].B).padStart(5), freq[id].top.toFixed(1).padStart(8)); }); });
console.log('\ndiversité des finalistes (distance moyenne entre ensembles, 0 = mêmes compétences ; plage de victoire contre défauts / contre méta des 5 autres)');
div.forEach(function (d) { console.log(d.cls.padEnd(9), d.nb, d.distEnsembles.toFixed(2), 'déf', K.pc(d.vsDefMin, 0) + '–' + K.pc(d.vsDefMax, 0), 'méta', K.pc(d.vsMetaMin, 0) + '–' + K.pc(d.vsMetaMax, 0)); });
fs.writeFileSync(__dirname + '/data/Q2freq.json', JSON.stringify({ freq: freq, div: div }));
