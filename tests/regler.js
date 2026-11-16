/* Outil de réglage : node tests/regler.js '<json>' [graines] [totaux] [emplacements]
 * json : { R: {constantes du moteur}, k: {classe: multiplicateur des dégâts/soins/boucliers des compétences}, fx: {id: {champ: valeur}}, def: {id: {mana, recharge}} } */
'use strict';
var E = require('./equilibre.js'), AG = E.AG;
function appliquer(o) {
  var k, id, L = AG.competences.liste, d, c;
  if (o.R) for (k in o.R) AG.combat.R[k] = o.R[k];
  if (o.k) for (id in L) { d = L[id]; c = o.k[d.cls]; if (c == null) continue; var fx = d.fx;
    if (fx.deg) fx.deg *= c; if (fx.soin) fx.soin *= c; if (fx.bouclier) { if (fx.bouclier.pv) fx.bouclier.pv *= c; if (fx.bouclier.soin) fx.bouclier.soin *= c; } if (fx.pose && fx.pose.brulure) fx.pose.brulure *= c; }
  if (o.fx) for (id in o.fx) for (k in o.fx[id]) { if (typeof o.fx[id][k] === 'object' && o.fx[id][k] && L[id].fx[k]) { for (var kk in o.fx[id][k]) L[id].fx[k][kk] = o.fx[id][k][kk]; } else L[id].fx[k] = o.fx[id][k]; }
  if (o.rech) for (id in L) L[id].recharge *= o.rech;
  if (o.def) for (id in o.def) for (k in o.def[id]) L[id][k] = o.def[id][k];
  AG.combat.etalonner();
}
module.exports = { appliquer: appliquer };
if (require.main === module) {
  var o = JSON.parse(process.argv[2] || '{}'), liste = function (s, d) { return s ? s.split(',').map(Number) : d; };
  appliquer(o);
  E.classes(Number(process.argv[3]) || 150, liste(process.argv[4], [300]), liste(process.argv[5], [3]));
}
