/* Cherche l'ordre de priorité par défaut (PRIO_AUTO) de chaque classe pour que les réglages par défaut (3, 4, 5 emplacements) donnent ~50 % à chacune
 * et aucun duel au-delà de 75 %. Affiche les listes à recopier dans src/competences.js (premiers rangs). node tests/ajuster_defauts.js [tours] */
'use strict';
var E = require('./equilibre_opt.js'), AG = E.AG, CL = E.CL;
var tours = Number(process.argv[2]) || 2, N = 40;
var ORDRE = {};   // ordre courant des 5 premières compétences (par classe)
function perms(a) { if (a.length <= 1) return [a]; var r = []; a.forEach(function (x, i) { perms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function (p) { r.push([x].concat(p)); }); }); return r; }
function cfg(c, nb) {
  var ids = AG.competences.deClasse(c).slice(0, nb).map(function (d) { return d.id; });
  ids.sort(function (a, b) { return ORDRE[c].indexOf(a) - ORDRE[c].indexOf(b); });
  return ids.map(function (id, i) { return { id: id, niv: 1, mode: 'auto', prio: i + 1 }; });
}
function perso(c, nb) { return E.perso(c, 300, cfg(c, nb)); }
function evalClasse(c) {
  var cout = 0, g = [];
  [3, 4, 5].forEach(function (nb) {
    var tot = 0;
    CL.forEach(function (d) { if (d === c) return; var w = E.duel(perso(c, nb), perso(d, nb), N, 100 + nb); tot += w; if (Math.max(w, 1 - w) > 0.74) cout += 0.4 * (Math.max(w, 1 - w) - 0.74) * (Math.max(w, 1 - w) - 0.74); });
    tot /= 5; g.push(tot); cout += (tot - 0.5) * (tot - 0.5);
  });
  return { cout: cout, g: g };
}
CL.forEach(function (c) { ORDRE[c] = AG.competences.deClasse(c).slice(0, 5).map(function (d) { return d.id; }); });
// ordre initial = PRIO_AUTO actuel : on déduit en lisant configParDefaut(…, 5)
CL.forEach(function (c) { ORDRE[c] = AG.competences.configParDefaut(c, 5).map(function (x) { return x.id; }); });
for (var t = 0; t < tours; t++) {
  CL.forEach(function (c) {
    var base = ORDRE[c].slice(), meilleur = { cout: evalClasse(c).cout, o: base };
    perms(base).forEach(function (p) { ORDRE[c] = p; var e = evalClasse(c); if (e.cout < meilleur.cout - 1e-9) meilleur = { cout: e.cout, o: p }; });
    ORDRE[c] = meilleur.o;
    var e2 = evalClasse(c);
    console.log('tour ' + t + ' ' + c.padEnd(9) + ' ' + ORDRE[c].join(',') + '  globaux ' + e2.g.map(function (x) { return (100 * x).toFixed(0); }).join('/'));
  });
}
console.log(JSON.stringify(ORDRE));
