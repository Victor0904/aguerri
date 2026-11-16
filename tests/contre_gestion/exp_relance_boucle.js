/* L'acharné relance beaucoup et vend beaucoup aux enchères : la relance crée-t-elle de l'or ? Compare avec/sans relance (mêmes graines). */
'use strict'; var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function somme(o) { var t = 0; for (var k in o) t += o[k]; return t; }
[{}, { sansRelance: true }, { sansRelance: true, sansForge: true }].forEach(function (v) {
  var R = []; for (var s = 1; s <= 8; s++) R.push(Sim.run(Object.assign({ profil: 'acharne', mu: 11, seed: 1000 * s + 11, jours: 60 }, v)));
  console.log(JSON.stringify(v), 'enchères nettes', Math.round(med(R.map(function (r) { return r.cumul.src['enchères (ventes nettes)'] || 0; }))), 'relance dépensé', Math.round(med(R.map(function (r) { return r.cumul.puits['forge (relance)'] || 0; }))), 'forge', Math.round(med(R.map(function (r) { return r.cumul.puits['forge'] || 0; }))), 'sorts', Math.round(med(R.map(function (r) { return r.cumul.puits['sorts'] || 0; }))), 'gagné', Math.round(med(R.map(function (r) { return somme(r.cumul.src); }))), 'puissance J60', med(R.map(function (r) { return r.final.puissance; })), 'total', Math.round(med(R.map(function (r) { return r.final.total; }))), 'étage', med(R.map(function (r) { return r.final.etage; })), 'relances', med(R.map(function (r) { return r.cumul.relances; })));
});
