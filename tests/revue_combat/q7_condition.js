/* Q7 : valeur d'une condition « lancer seulement si l'adversaire porte l'état » en mode auto. Copie patchée du moteur dans ce dossier (src/ intact). */
'use strict';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', '..', 'src');
require(path.join(src, 'base.js')); require('./combat_condition.js'); require(path.join(src, 'competences.js')); require(path.join(src, 'tour.js'));
var AG = global.AG, STATS = AG.combat.STATS, CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], SANS = { sansJournal: true };
function perso(cls, total, comps) { var p = AG.combat.CLASSES[cls].stats, s = {}; STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); }); return { nom: cls, cls: cls, stats: s, competences: comps, effets: [] }; }
function win(a, advs, n, base) { var w = 0, N = 0; advs.forEach(function (b, i) { for (var g = 0; g < n; g++) { if (AG.combat.simuler(a, b, base + i * 131 + g, SANS).vainqueur === 'a') w++; if (AG.combat.simuler(b, a, base + 7919 + i * 131 + g, SANS).vainqueur === 'b') w++; N += 2; } }); return w / N; }
var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
var L = AG.competences.liste;
function cond(comps, on) { return comps.map(function (x) { var d = L[x.id], o = Object.assign({}, x); if (on && d.fx.conso) o.cond = d.fx.conso.etat; return o; }); }
[3, 4, 5].forEach(function (nb) {
  var advs = CL.map(function (c) { return perso(c, 300, AG.competences.configParDefaut(c, nb)); }), r0 = [], r1 = [], det = [];
  CL.forEach(function (c) {
    var d = AG.competences.configParDefaut(c, nb), a0 = win(perso(c, 300, d), advs, 100, 990000), a1 = win(perso(c, 300, cond(d, true)), advs, 100, 990000);
    r0.push(a0); r1.push(a1); det.push(c + ' ' + Math.round(a0 * 100) + '->' + Math.round(a1 * 100));
  });
  console.log(nb + ' emplacements : défaut ' + (avg(r0) * 100).toFixed(1) + ' % -> défaut avec consommateurs conditionnels (« seulement si l\'adversaire porte l\'état ») ' + (avg(r1) * 100).toFixed(1) + ' % | ' + det.join(', '));
});
