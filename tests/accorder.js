/* Réglage automatique des compétences : cherche, par classe, le multiplicateur de force qui ramène la classe à 50 % de victoires.
 *   node tests/accorder.js <cible> <emplacements> [itérations] [graines] [json de départ]
 *   cible : 'kit' (toutes les compétences de la classe) ou un numéro d'ordre (4 = la 4e compétence seulement)
 * Écrit le résultat dans /tmp/fx.json ; tests/cuire.py le recopie dans src/competences.js. */
'use strict';
var fs = require('fs'), E = require('./equilibre.js'), Rg = require('./regler.js'), AG = E.AG;
var cible = process.argv[2] || 'kit', nb = (process.argv[3] || '3').split(',').map(Number), iters = Number(process.argv[4]) || 12, graines = Number(process.argv[5]) || 120;
Rg.appliquer(JSON.parse(process.argv[6] || '{}'));
var k = {}; E.CLASSES.forEach(function (c) { k[c] = 1; });
var L = AG.competences.liste, base = {};
Object.keys(L).forEach(function (id) { base[id] = JSON.parse(JSON.stringify(L[id].fx)); });
function arr(x, pas) { return Math.round(x / pas) * pas; }
function poser(arrondi) {
  Object.keys(L).forEach(function (id) {
    var d = L[id], c = k[d.cls], b = base[id], fx = d.fx, kk;
    if (cible !== 'kit' && d.ordre !== Number(cible)) return;
    function v(x, pas) { x *= c; return arrondi ? Number(arr(x, pas).toFixed(3)) : x; }
    if (b.deg) fx.deg = v(b.deg, 0.05); if (b.soin) fx.soin = v(b.soin, 0.1);
    if (b.bouclier) { if (b.bouclier.pv) fx.bouclier.pv = v(b.bouclier.pv, 0.01); if (b.bouclier.soin) fx.bouclier.soin = v(b.bouclier.soin, 0.1); }
    if (b.pose && b.pose.brulure) fx.pose.brulure = v(b.pose.brulure, 0.05);
    if (cible !== 'kit') ['bonus', 'malus'].forEach(function (g) { if (b[g]) for (kk in b[g]) if (kk !== 'duree') fx[g][kk] = v(b[g][kk], 0.05); });
  });
}
for (var it = 0; it < iters; it++) {
  poser(false);
  var r = E.classes(graines, [300], nb, true), moy = [0, 0, 0, 0, 0, 0];
  r.tout.forEach(function (x) { x.moy.forEach(function (m, i) { moy[i] += m / r.tout.length; }); });
  var pas = (cible === 'kit' ? 1 : 2.5) * (it < 6 ? 1.2 : 0.6);
  console.log('it ' + String(it).padStart(2) + '  ' + E.CLASSES.map(function (c, i) { return c.slice(0, 4) + ' ' + E.pc(moy[i]) + ' (k ' + k[c].toFixed(2) + ')'; }).join('  ') + '  pire duel ' + E.pc(r.pire.duel));
  E.CLASSES.forEach(function (c, i) { k[c] = Math.min(3, Math.max(0.3, k[c] * Math.exp(-pas * (moy[i] - 0.5)))); });
  if (cible === 'kit') { var g = 0; E.CLASSES.forEach(function (c) { g += Math.log(k[c]) / 6; }); E.CLASSES.forEach(function (c) { k[c] /= Math.exp(g); }); }
}
poser(true);
var out = {}; Object.keys(L).forEach(function (id) { out[id] = { mana: L[id].mana, recharge: L[id].recharge, fx: L[id].fx }; });
fs.writeFileSync('/tmp/fx.json', JSON.stringify(out));
console.log(JSON.stringify(k));
console.log('--- après arrondi :');
E.classes(graines * 2, [300], nb);
