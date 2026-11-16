/* Aguerri — mesures d'équilibre sous optimisation (objectifs 2, 3, 4).
 *   node tests/equilibre2/opt.js <nb> [tag] [evals] [graines] [decalage] [nMat]
 * Pour un nombre d'emplacements : recherche A (chaque classe contre le champ des défauts), matrice A (nMat*2 combats par case),
 * recherche B (réponse au méta A), matrice B, gain r50 (rapport de caractéristiques où le réglé gagne 50 % contre le défaut),
 * recherches spécialisées contre chaque classe réglée (pour la couverture). Écrit data/<tag>_<nb>.json.
 * `decalage` change toutes les graines de recherche et d'évaluation (graines neuves). */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('../charger.js'); require('../../src/analyse.js');
if (process.env.RJSON) { var _r = JSON.parse(process.env.RJSON); Object.keys(_r).forEach(function (k) { AG.combat.R[k] = _r[k]; }); if (AG.combat.etalonner) AG.combat.etalonner(); }
var CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], ST = AG.combat.STATS, SANS = { sansJournal: true }, T = 300;
function perso(cls, total, comps, mult) {
  var p = AG.combat.CLASSES[cls].stats, s = {};
  ST.forEach(function (k) { s[k] = total * (mult || 1) * (p.indexOf(k) >= 0 ? 0.3 : 0.1); });
  return { nom: AG.combat.CLASSES[cls].nom, cls: cls, stats: s, competences: comps, effets: [] };
}
function defaut(cls, nb) { return AG.competences.configParDefaut(cls, nb); }
function duel(a, b, n, base) { var v = 0, i; for (i = 0; i < n; i++) { if (AG.combat.simuler(a, b, base + i, SANS).vainqueur === 'a') v++; if (AG.combat.simuler(b, a, base + 7919 + i, SANS).vainqueur === 'b') v++; } return v / (2 * n); }
function matrice(P, n, base) {
  var M = [], i, j, w; for (i = 0; i < 6; i++) { M.push([]); M[i][i] = 0.5; }
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { w = duel(P[i], P[j], n, base + i * 100 + j); M[i][j] = w; M[j][i] = 1 - w; }
  var moy = M.map(function (l, i) { var s = 0; l.forEach(function (x, j) { if (j !== i) s += x; }); return s / 5; });
  var mx = 0, quel = '', n85 = 0, n80 = 0;
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { var m = Math.max(M[i][j], M[j][i]); if (m > mx) { mx = m; quel = M[i][j] > 0.5 ? CL[i] + '>' + CL[j] : CL[j] + '>' + CL[i]; } if (m > 0.85) n85++; if (m >= 0.8) n80++; }
  return { M: M, moy: moy, pire: mx, quel: quel, n85: n85, n80: n80, min: Math.min.apply(null, moy), max: Math.max.apply(null, moy) };
}
var ESSAIS = Number(process.env.ESSAIS) || 1;
/* Bibliothèque de réglages connus (mémoire des recherches précédentes, tous moteurs confondus) : data/biblio.json = { 'classe_nb': [réglage moteur, ...] }.
 * Un réglage ancien reste valide (identifiants stables) : on le réévalue sur le moteur courant et on repart du meilleur (recherche « à chaud »). */
var BIB_F = path.join(__dirname, 'data', 'biblio.json');
function biblio() { try { return JSON.parse(fs.readFileSync(BIB_F, 'utf8')); } catch (e) { return {}; } }
function cleCfg(c) { return c.map(function (x) { return x.id + (x.mode === 'timer' ? 't' + x.debut + '/' + x.intervalle : 'a' + (x.cond ? x.cond.t + x.cond.v : '')); }).join('|'); }
function ajouterBiblio(cls, nb, cfgs) {
  var b = biblio(), k = cls + '_' + nb, l = b[k] || [], vus = {};
  l.forEach(function (c) { vus[cleCfg(c)] = 1; });
  cfgs.forEach(function (c) { if (c && c.length === nb && !vus[cleCfg(c)]) { vus[cleCfg(c)] = 1; l.push(c); } });
  if (l.length > 80) l = l.slice(l.length - 80);
  b[k] = l; fs.writeFileSync(BIB_F, JSON.stringify(b));
}
function meilleursConnus(cls, nb, advs, k) {
  var l = (biblio()[cls + '_' + nb] || []).concat([defaut(cls, nb)]), sc = l.map(function (c) {
    var a = perso(cls, T, c), w = 0, j; for (j = 0; j < advs.length; j++) w += duel(a, advs[j], 12, 424242 + j * 50); return { c: c, s: w / advs.length };
  });
  sc.sort(function (p, q) { return q.s - p.s; }); return sc.slice(0, k).map(function (x) { return x.c; });
}
function chercher(cls, nb, advs, evals, graines, graine, depart) {
  var a = perso(cls, T, depart || defaut(cls, nb)), best = null, r, k;
  for (k = 0; k < ESSAIS; k++) {
    r = AG.analyse.chercher(a, null, { advs: advs, emplacements: nb, connues: AG.competences.deClasse(cls).map(function (d) { return d.id; }), evals: evals, graines: graines, selection: 20, validation: 40, manuel: true, graine: graine + 1000 * k }).finir();
    if (!best || r.apres.taux > best.apres.taux) best = r;
  }
  return best;
}
/* recherche à chaud : on repart des meilleurs réglages connus (bibliothèque) puis on affine ; le résultat est versé à la bibliothèque */
function chercherChaud(cls, nb, advs, evals, graines, graine) {
  if (process.env.FROID) return chercher(cls, nb, advs, evals, graines, graine);
  var departs = meilleursConnus(cls, nb, advs, 2), best = null, r, i;
  for (i = 0; i < departs.length; i++) {
    r = chercher(cls, nb, advs, Math.round(evals / 2), graines, graine + 17 * i, departs[i]);
    if (!best || r.apres.taux > best.apres.taux) best = r;
  }
  ajouterBiblio(cls, nb, [best.comps].concat(departs));
  return best;
}
/* rapport de caractéristiques (m < 1) auquel le réglé gagne 50 % contre le champ par défaut : gain = 1/m − 1 */
function r50(cls, nb, comps, champ, base) {
  var lo = 0.7, hi = 1.0, m, k, v, j;
  function vs(mm) { var w = 0; for (j = 0; j < champ.length; j++) w += duel(perso(cls, T, comps, mm), champ[j], 40, base + j * 100); return w / champ.length; }
  for (k = 0; k < 9; k++) { m = (lo + hi) / 2; v = vs(m); if (v < 0.5) lo = m; else hi = m; }
  return 1 / m - 1;
}
if (require.main === module) {
  var nb = Number(process.argv[2]) || 5, tag = process.argv[3] || 'x', evals = Number(process.argv[4]) || 400, gr = Number(process.argv[5]) || 8, dec = Number(process.argv[6]) || 0, nMat = Number(process.argv[7]) || 100;
  var t0 = Date.now(), champ = CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), out = { nb: nb, tag: tag, A: {}, B: {}, S: {} }, A = {}, B = {}, mode = process.env.MODE || 'AB';
  CL.forEach(function (c, i) { var r = chercherChaud(c, nb, champ, evals, gr, 11 + i + dec); A[c] = r.comps; out.A[c] = { comps: r.comps, avant: r.avant.taux, apres: r.apres.taux }; });
  var PA = CL.map(function (c) { return perso(c, T, A[c]); }), rA = matrice(PA, nMat, 300 + 1000 * dec);
  out.matA = rA;
  if (mode.indexOf('G') >= 0) { out.gain = {}; CL.forEach(function (c) { out.gain[c] = r50(c, nb, A[c], champ, 5000 + 777 * dec); }); }
  if (mode.indexOf('B') >= 0) {
    CL.forEach(function (c, i) { var r = chercherChaud(c, nb, PA, evals, gr, 51 + i + dec); B[c] = r.comps; out.B[c] = { comps: r.comps, avant: r.avant.taux, apres: r.apres.taux }; });
    var PB = CL.map(function (c) { return perso(c, T, B[c]); }); out.matB = matrice(PB, nMat, 700 + 1000 * dec);
  }
  if (mode.indexOf('S') >= 0) {   // spécialisés : contre chaque classe réglée (A) et contre chaque défaut
    CL.forEach(function (c, i) { CL.forEach(function (d, j) { if (c === d) return;
      var r = chercher(c, nb, [PA[j]], Math.round(evals * 0.7), gr, 100 + 7 * i + j + dec); out.S[c + '>' + d + ':A'] = r.comps;
      r = chercher(c, nb, [champ[j]], Math.round(evals * 0.7), gr, 200 + 7 * i + j + dec); out.S[c + '>' + d + ':D'] = r.comps; }); });
  }
  out.sec = (Date.now() - t0) / 1000;
  fs.writeFileSync(path.join(__dirname, 'data', tag + '_' + nb + '.json'), JSON.stringify(out));
  console.log('fait ' + tag + ' nb=' + nb + ' ' + out.sec.toFixed(0) + ' s');
}
module.exports = { AG: AG, perso: perso, defaut: defaut, duel: duel, matrice: matrice, chercher: chercher, r50: r50, CL: CL };
