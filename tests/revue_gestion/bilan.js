/* Bilan avant/après des corrections : node bilan.js [graines=9] [jours=60] [profils=occasionnel,regulier,acharne] [niveaux=7,11] [--json fichier]
   AGSRC=<dossier src> permet de mesurer une autre version des sources (ex. sauvegarde_avant_corrections/src). */
'use strict';
var Sim = require('./sim.js'), fs = require('fs');
var args = process.argv.slice(2), json = null, pos = [];
for (var i = 0; i < args.length; i++) { if (args[i] === '--json') json = args[++i]; else pos.push(args[i]); }
var NS = Number(pos[0] || 9), JOURS = Number(pos[1] || 60), PROFILS = (pos[2] || 'occasionnel,regulier,acharne').split(','), NIVEAUX = (pos[3] || '7,11').split(',').map(Number);
function med(a) { a = a.filter(function (x) { return x != null && !isNaN(x); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; }
function murs(r, jusquaRang) {
  var best = 0, debut = null, pe = 0, pr = 0;
  r.jours.forEach(function (j, i) {
    if (jusquaRang != null && pr >= jusquaRang) return;
    var prog = j.etage > pe || j.rangN > pr; pe = j.etage; pr = j.rangN;
    if (!prog) { if (debut == null) debut = i + 1; } else { if (debut != null) best = Math.max(best, i + 1 - debut); debut = null; }
  });
  if (debut != null) best = Math.max(best, r.jours.length + 1 - debut);
  return best;
}
function murEpreuve(r) {   // plus longue attente avec l'épreuve ouverte et sans changement de rang, jusqu'au rang S
  var best = 0, n = 0, pr = 0;
  r.jours.forEach(function (j) { if (j.rangN > pr) { pr = j.rangN; n = 0; return; } if (j.epuiseRang && j.rangN < 5) { n++; best = Math.max(best, n); } else n = 0; });
  return best;
}
var sortie = {};
PROFILS.forEach(function (pr) {
  NIVEAUX.forEach(function (mu) {
    var runs = [];
    for (var s = 1; s <= NS; s++) runs.push(Sim.run({ profil: pr, mu: mu, sd: 2, jours: JOURS, seed: 100 * s + mu }));
    var k = pr + ' ' + mu, o = {};
    ['rangC', 'rangB', 'rangA', 'rangS', 'etage10', 'etage30', 'etage50'].forEach(function (c) {
      var v = runs.map(function (r) { return r.premiers[c]; }), n = v.filter(function (x) { return x != null; }).length;
      o[c] = { med: med(v), n: n };
    });
    o.murMax = med(runs.map(function (r) { return murs(r); }));
    o.murMaxPire = Math.max.apply(null, runs.map(function (r) { return murs(r); }));
    o.murEpreuve = med(runs.map(murEpreuve)); o.murEpreuvePire = Math.max.apply(null, runs.map(murEpreuve));
    o.murAvantS = med(runs.map(function (r) { return murs(r, 4); }));
    o.murAvantSPire = Math.max.apply(null, runs.map(function (r) { return murs(r, 4); }));
    o.or60 = med(runs.map(function (r) { return r.final.or; }));
    o.orGagne = med(runs.map(function (r) { var t = 0; for (var c in r.cumul.src) t += r.cumul.src[c]; return t; }));
    var bn = 0, bp = 0; runs.forEach(function (r) { var b = r.final.orig.butin; if (b) { bn += b.n; bp += b.porte; } });
    o.butin = bn; o.butinPorte = bp; o.partPortee = bn ? bp / bn : null;
    o.forgeurs = runs.filter(function (r) { return (r.cumul.forges || 0) > 0 || (r.cumul.puits.forge || 0) > 0; }).length;
    o.forges = med(runs.map(function (r) { return r.cumul.forges || 0; }));
    o.seances = med(runs.map(function (r) { return r.cumul.seances; }));
    o.total60 = med(runs.map(function (r) { return r.final.total; }));
    o.etage60 = med(runs.map(function (r) { return r.final.etage; }));
    o.rang60 = med(runs.map(function (r) { return r.final.rang; }));
    o.temps = med(runs.map(function (r) { return r.cumul.tempsTotal / 3600; }));
    o.place30 = med(runs.map(function (r) { return r.jours[Math.min(29, r.jours.length - 1)].placeRang; }));
    o.place60 = med(runs.map(function (r) { return r.jours[r.jours.length - 1].placeRang; }));
    o.placeMin30 = Math.min.apply(null, runs.map(function (r) { return r.jours[Math.min(29, r.jours.length - 1)].placeRang; }));
    o.rivaux = med(runs.map(function (r) { return med(r.jours.slice(4).map(function (j) { return j.rivaux; })); }));
    o.rivauxMin = med(runs.map(function (r) { return Math.min.apply(null, r.jours.slice(4).map(function (j) { return j.rivaux == null ? 99 : j.rivaux; })); }));
    o.echecs = med(runs.map(function (r) { return r.cumul.echecsEpreuve || 0; }));
    o.puits = {}; o.src = {};
    runs.forEach(function (r) { for (var c in r.cumul.puits) o.puits[c] = (o.puits[c] || 0) + r.cumul.puits[c] / NS; for (c in r.cumul.src) o.src[c] = (o.src[c] || 0) + r.cumul.src[c] / NS; });
    o.objectifsOr = med(runs.map(function (r) { return r.cumul.objectifsOr || 0; }));
    o.bossVaincu = runs.filter(function (r) { return r.cumul.bossVaincus > 0; }).length;
    sortie[k] = o;
  });
});
function f(x) { return x == null ? '-' : Math.round(x).toLocaleString('fr-FR'); }
function j(o) { return o.med == null ? 'jamais' : 'J' + o.med + (o.n < NS ? ' (' + o.n + '/' + NS + ')' : ''); }
console.log('profil niv | C | B | A | S | e10 | e30 | e50 | mur max (pire) | mur avant S (pire) | mur épreuve (pire) | or J60 | séances | total | place J30/J60 | rivaux | butin porté | forgeurs');
Object.keys(sortie).forEach(function (k) {
  var o = sortie[k];
  console.log([k, j(o.rangC), j(o.rangB), j(o.rangA), j(o.rangS), j(o.etage10), j(o.etage30), j(o.etage50), o.murMax + ' (' + o.murMaxPire + ')', o.murAvantS + ' (' + o.murAvantSPire + ')', o.murEpreuve + ' (' + o.murEpreuvePire + ')', f(o.or60), f(o.seances), f(o.total60), o.place30 + '/' + o.place60, (o.rivaux == null ? '-' : o.rivaux) + ' (min ' + o.rivauxMin + ')',
    (o.partPortee == null ? '-' : Math.round(100 * o.partPortee) + ' %') + ' de ' + o.butin, o.forgeurs + '/' + NS].join(' | '));
});
if (json) fs.writeFileSync(json, JSON.stringify(sortie, null, 1));
