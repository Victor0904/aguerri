/* Outil d'équilibrage : cherche, pour les nouvelles compétences d'une classe, le facteur de puissance qui rapproche
 * toutes les constructions de tests/constructions.js de 50 % contre le champ des réglages par défaut.
 *   node tests/accorder_constructions.js classe [graines] [tours]      affiche les facteurs et les taux obtenus
 * N'écrit rien : reporter les valeurs à la main (ou avec `ecrire`) dans src/competences.js. */
'use strict';
var E = require('./equilibre.js'), C = require('./constructions.js'), AG = E.AG, U = AG.util;
var cls = process.argv[2], n = Number(process.argv[3]) || 16, tours = Number(process.argv[4]) || 2, total = Number(process.argv[5]) || 300;
var liste = AG.competences.liste, nouvelles = AG.competences.deClasse(cls).filter(function (d) { return d.ordre > 6; });
var orig = {}; nouvelles.forEach(function (d) { orig[d.id] = U.copie(d.fx); });
function bonus(o, k) { for (var x in o) if (x !== 'duree') o[x] *= k; }
function appliquer(id, k) {
  var fx = U.copie(orig[id]);
  if (fx.deg) fx.deg *= k;
  if (fx.soin) fx.soin *= k;
  if (fx.bouclier) { if (fx.bouclier.pv) fx.bouclier.pv *= k; if (fx.bouclier.soin) fx.bouclier.soin *= k; }
  if (fx.volMana) fx.volMana *= k;
  if (fx.riposte) { fx.riposte.coef *= k; }
  if (fx.critPret) { fx.critPret.mult = 1 + (fx.critPret.mult - 1) * k; }
  if (fx.bonus) bonus(fx.bonus, k);
  if (fx.malus) bonus(fx.malus, k);
  if (fx.silence) fx.silence *= k;
  if (fx.accumule) fx.accumule.par *= k;
  if (fx.selon) fx.selon.mult = 1 + (fx.selon.mult - 1) * k;
  if (fx.si) fx.si.mult = 1 + (fx.si.mult - 1) * k;
  if (fx.prolonge) fx.prolonge.mult = 1 + (fx.prolonge.mult - 1) * k;
  liste[id].fx = fx;
}
function evaluer() {
  var res = [], nb = C.B[cls], k, w, somme = 0;
  for (k in nb) { w = C.contreTous(cls, C.cfg(nb[k]), total, n, 900); res.push([k, w]); somme += (w - 0.5) * (w - 0.5); }
  return { somme: somme, res: res };
}
var f = {}; nouvelles.forEach(function (d) { f[d.id] = 1; });
var cur = evaluer();
for (var t = 0; t < tours; t++) {
  nouvelles.forEach(function (d) {
    var meilleur = f[d.id], bs = cur.somme, essais = [0.45, 0.7, 0.88, 1.15, 1.4, 1.9];
    essais.forEach(function (m) {
      var k = Math.min(2.5, Math.max(0.55, f[d.id] * m)); appliquer(d.id, k);
      var r = evaluer(); if (r.somme < bs - 1e-9) { bs = r.somme; meilleur = k; }
    });
    f[d.id] = Math.round(meilleur * 100) / 100; appliquer(d.id, f[d.id]); cur = evaluer();
  });
  console.log('tour ' + (t + 1) + ' : ' + cur.res.map(function (x) { return x[0] + ' ' + E.pc(x[1]); }).join(' | '));
}
console.log(JSON.stringify(f));
