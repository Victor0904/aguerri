/* Cherche, par classe et nombre d'emplacements, la composition et l'ordre du réglage par défaut (parmi les compétences connues à ce rang)
 * qui équilibrent les duels de défauts (totaux 60, 300, 2000).  node tests/equilibre2/fit_ordre_defauts.js [tours=2] [graines=60] [ecrire]
 * Contraintes : 3 empl. = les trois premières compétences (ordre libre) ; 4 empl. = quatre des cinq premières ; 5 empl. = cinq des six premières. */
'use strict';
var fs = require('fs'), path = require('path');
var E = require('../equilibre.js'), AG = E.AG, CL = E.CLASSES, D = AG.competences._defauts;
var tours = Number(process.argv[2]) || 2, N = Number(process.argv[3]) || 60, ecrire = process.argv.indexOf('ecrire') > 0;
var RULE = {};
CL.forEach(function (c) { RULE[c] = {}; [3, 4, 5].forEach(function (nb) { RULE[c][nb] = AG.competences.configParDefaut(c, nb).map(function (x) { return x.id; }); }); });
function perms(a) { if (a.length <= 1) return [a]; var o = []; a.forEach(function (x, i) { perms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function (p) { o.push([x].concat(p)); }); }); return o; }
function combis(a, k) { if (k === 0) return [[]]; if (a.length < k) return []; var o = []; combis(a.slice(1), k - 1).forEach(function (c) { o.push([a[0]].concat(c)); }); return o.concat(combis(a.slice(1), k)); }
function cands(cls, nb) {
  var ids = AG.competences.deClasse(cls).map(function (d) { return d.id; }), pool = ids.slice(0, nb === 3 ? 3 : nb === 4 ? 5 : 6), out = [], R = AG.competences.configParDefaut;
  var pr = RULE[cls][nb];   // ordre de priorité de la règle simple
  combis(pool, nb).forEach(function (sub) {
    var base = pr.filter(function (id) { return sub.indexOf(id) >= 0; }); sub.forEach(function (id) { if (base.indexOf(id) < 0) base.push(id); });
    out.push(base);
    if (nb <= 4) perms(base).forEach(function (p) { out.push(p); });
    else { for (var i = 0; i + 1 < base.length; i++) { var q = base.slice(); var t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; out.push(q); } }
  });
  var L = AG.competences.liste;
  function sain(c) {   // un consommateur ne passe jamais avant le poseur de son état ; les bonus et défenses passent avant les attaques de leur famille
    for (var i = 0; i < c.length; i++) { var e = L[c[i]].consomme; if (!e) continue; var posePlusTard = false, poseAvant = false, j; for (j = 0; j < c.length; j++) if (L[c[j]].pose === e) { if (j < i) poseAvant = true; else posePlusTard = true; } if (posePlusTard && !poseAvant) return false; }
    return true;
  }
  var vus = {}; return out.filter(function (c) { var k = c.join('|'); if (vus[k] || !sain(c)) return false; vus[k] = 1; return true; });
}
function cout(nb) {
  var tot = 0;
  [60, 300, 2000].forEach(function (t) {
    var r = E.classes(N, [t], [nb], true).tout[0];
    r.moy.forEach(function (m) { tot += Math.pow(Math.max(0, Math.abs(m - 0.5) - 0.02), 2) * 3 + (m - 0.5) * (m - 0.5) * 0.3; });
    r.M.forEach(function (l) { l.forEach(function (v) { if (v > 0.66) tot += Math.pow(v - 0.66, 2) * 1.5; }); });
  });
  return tot;
}
function etat(nb) { return CL.map(function (c) { return AG.competences.configParDefaut(c, nb).map(function (x) { return x.id.slice(0, 6); }).join('>'); }).join(' | '); }
// départ : règle simple
CL.forEach(function (c) { D[c] = D[c] || {}; [3, 4, 5].forEach(function (nb) { D[c][nb] = RULE[c][nb].slice(); }); });
var t;
for (t = 0; t < tours; t++) {
  [3, 4, 5].forEach(function (nb) {
    CL.forEach(function (c) {
      var best = cout(nb), meilleur = D[c][nb].slice(), initial = best;
      cands(c, nb).forEach(function (cd) {
        D[c][nb] = cd; var v = cout(nb);
        if (v < best - 0.003) { best = v; meilleur = cd.slice(); }
      });
      D[c][nb] = meilleur;
      console.log('tour ' + t + ' nb ' + nb + ' ' + c + ' coût ' + initial.toFixed(3) + ' -> ' + best.toFixed(3) + '  ' + meilleur.join(','));
    });
  });
}
if (ecrire) {
  var f = path.join(__dirname, '..', '..', 'src', 'competences.js'), s = fs.readFileSync(f, 'utf8');
  var neuf = s.replace(/\/\*DEFAUTS\*\/[\s\S]*?\/\*FIN\*\//, '/*DEFAUTS*/' + JSON.stringify(D) + '/*FIN*/');
  fs.writeFileSync(f, neuf); console.log('competences.js mis à jour');
}
