/* Aguerri — équilibre sous optimisation (réutilise AG.analyse.chercher).
 *   node tests/equilibre_opt.js defaut [graines]            matrices des réglages par défaut (3, 4, 5 emplacements)
 *   node tests/equilibre_opt.js opt nb [evals] [graines]    réglages cherchés contre le champ par défaut (A) puis contre le méta A (B), matrices, couverture -> data/opt_<nb>.json
 *   node tests/equilibre_opt.js couverture                  compétences présentes dans au moins un des bons réglages (lit data/opt_*.json)
 *   node tests/equilibre_opt.js gain [nb]                   valeur du réglage en équivalent de caractéristiques
 *   node tests/equilibre_opt.js hasard                      dispersion due au hasard (résultat minoritaire) sur les 15 duels
 */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js'); require('../src/analyse.js');
var CL = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], ST = AG.combat.STATS, SANS = { sansJournal: true }, T = 300;
var DATA = path.join(__dirname, 'data'), ESSAIS = Number(process.env.ESSAIS) || 1;
function perso(cls, total, comps, mult) {
  var p = AG.combat.CLASSES[cls].stats, s = {};
  ST.forEach(function (k) { s[k] = total * (mult || 1) * (p.indexOf(k) >= 0 ? 0.3 : 0.1); });
  return { nom: AG.combat.CLASSES[cls].nom, cls: cls, stats: s, competences: comps, effets: [] };
}
function defaut(cls, nb) { return AG.competences.configParDefaut(cls, nb); }
function duel(a, b, n, base) { var v = 0, i; for (i = 0; i < n; i++) { if (AG.combat.simuler(a, b, base + i, SANS).vainqueur === 'a') v++; if (AG.combat.simuler(b, a, base + 7919 + i, SANS).vainqueur === 'b') v++; } return v / (2 * n); }
function pc(x, d) { return (100 * x).toFixed(d == null ? 0 : d); }
function matrice(P, n, base) {
  var M = [], i, j, w; for (i = 0; i < 6; i++) { M.push([]); M[i][i] = 0.5; }
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { w = duel(P[i], P[j], n, base + i * 100 + j); M[i][j] = w; M[j][i] = 1 - w; }
  var moy = M.map(function (l, i) { var s = 0; l.forEach(function (x, j) { if (j !== i) s += x; }); return s / 5; });
  var mx = 0, quel = '', n80 = 0, n70 = 0;
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { var m = Math.max(M[i][j], M[j][i]); if (m > mx) { mx = m; quel = M[i][j] > 0.5 ? CL[i] + '>' + CL[j] : CL[j] + '>' + CL[i]; } if (m >= 0.8) n80++; if (m >= 0.7) n70++; }
  return { M: M, moy: moy, pire: mx, quel: quel, n80: n80, n70: n70, min: Math.min.apply(null, moy), max: Math.max.apply(null, moy) };
}
function ligne(lab, r) { return lab.padEnd(14) + r.moy.map(function (x) { return pc(x).padStart(4); }).join('') + '  | min ' + pc(r.min) + ' max ' + pc(r.max) + ' | pire ' + pc(r.pire) + ' ' + r.quel + ' | >=70: ' + r.n70 + ' >=80: ' + r.n80; }
function chercher(cls, nb, advs, evals, graines, graine, essais) {
  var a = perso(cls, T, defaut(cls, nb)), best = null, k, r;
  for (k = 0; k < (essais || 1); k++) {
    r = AG.analyse.chercher(a, null, { advs: advs, emplacements: nb, connues: AG.competences.deClasse(cls).map(function (d) { return d.id; }), evals: evals, graines: graines, selection: 20, validation: 40, manuel: true, graine: graine + 1000 * k }).finir();
    if (!best || r.apres.taux > best.apres.taux) best = r;
  }
  return best;
}

function modeDefaut(n) {
  [3, 4, 5].forEach(function (nb) {
    var r = matrice(CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), n, 100);
    console.log(ligne('défaut ' + nb + ' empl', r));
  });
}
function modeOpt(nb, evals, graines) {
  var t0 = Date.now(), champ = CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), out = { nb: nb, A: {}, B: {} }, A = {}, B = {};
  CL.forEach(function (c, i) { var r = chercher(c, nb, champ, evals, graines, 11 + i, ESSAIS); A[c] = r.comps; out.A[c] = { comps: r.comps, avant: r.avant.taux, apres: r.apres.taux }; });
  var PA = CL.map(function (c) { return perso(c, T, A[c]); });
  var rA = matrice(PA, 100, 300);
  console.log(ligne('réglé A ' + nb, rA));
  CL.forEach(function (c, i) { var r = chercher(c, nb, PA, evals, graines, 51 + i, ESSAIS); B[c] = r.comps; out.B[c] = { comps: r.comps, avant: r.avant.taux, apres: r.apres.taux }; });
  var PB = CL.map(function (c) { return perso(c, T, B[c]); }), rB = matrice(PB, 100, 700);
  console.log(ligne('réglé B ' + nb, rB));
  // contre le champ par défaut : défaut et A
  console.log('A contre défauts : ' + CL.map(function (c, i) { return c.slice(0, 4) + ' ' + pc(out.A[c].avant) + '->' + pc(out.A[c].apres); }).join('  '));
  out.matA = rA; out.matB = rB; out.sec = (Date.now() - t0) / 1000;
  fs.writeFileSync(path.join(DATA, 'opt_' + nb + '.json'), JSON.stringify(out));
  console.log('(' + out.sec.toFixed(0) + ' s)');
}
function charge(nb) { var f = path.join(DATA, 'opt_' + nb + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; }
/* ajuste coefDeg / coefPv sur les réglages gelés (défaut, A, B ; 3, 4, 5 emplacements) */
function modeFit(tours, gain) {
  var ctx = [], K = AG.combat.CLASSES;
  [3, 4, 5].forEach(function (nb) {
    var o = charge(nb); ctx.push(function () { return matrice(CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), 40, 100).moy; });
    if (o) { ctx.push(function () { return matrice(CL.map(function (c) { return perso(c, T, o.A[c].comps); }), 40, 300).moy; }); ctx.push(function () { return matrice(CL.map(function (c) { return perso(c, T, o.B[c].comps); }), 40, 700).moy; }); }
  });
  for (var t = 0; t < tours; t++) {
    var g = CL.map(function () { return 0; });
    ctx.forEach(function (f) { f().forEach(function (x, i) { g[i] += x / ctx.length; }); });
    console.log('tour ' + t + ' : ' + CL.map(function (c, i) { return c.slice(0, 4) + ' ' + pc(g[i], 1) + ' (' + (K[c].coefDeg || 1).toFixed(3) + '/' + (K[c].coefPv || 1).toFixed(3) + ')'; }).join('  '));
    CL.forEach(function (c, i) { var e = 0.5 - g[i]; K[c].coefDeg = (K[c].coefDeg || 1) * (1 + gain * e); K[c].coefPv = (K[c].coefPv || 1) * (1 + gain * e); });
  }
  console.log(JSON.stringify(CL.map(function (c) { return [c, +(K[c].coefDeg || 1).toFixed(3), +(K[c].coefPv || 1).toFixed(3)]; })));
}
/* ajustement par descente de coordonnées de coefDeg/coefPv (un coefficient par classe) : somme des carrés des écarts à 50 % sur toutes les matrices gelées */
function modeFit2(tours) {
  var K = AG.combat.CLASSES, ctx = [];
  [3, 4, 5].forEach(function (nb) {
    var o = charge(nb); ctx.push({ nb: nb, f: function () { return CL.map(function (c) { return perso(c, T, defaut(c, nb)); }); } });
    if (o) { ctx.push({ nb: nb, f: function () { return CL.map(function (c) { return perso(c, T, o.A[c].comps); }); } }); ctx.push({ nb: nb, f: function () { return CL.map(function (c) { return perso(c, T, o.B[c].comps); }); } }); }
  });
  function cout() {
    var tot = 0, pire = 0;
    ctx.forEach(function (x, k) { var r = matrice(x.f(), 30, 100 + 17 * k); r.moy.forEach(function (m) { tot += (m - 0.5) * (m - 0.5); }); r.M.forEach(function (l, i) { l.forEach(function (v, j) { if (i !== j && v > 0.8) tot += (v - 0.8) * (v - 0.8) * 0.15; }); }); });
    return tot;
  }
  var best = cout(), pas = 0.03, t, c;
  console.log('départ ' + best.toFixed(3));
  for (t = 0; t < tours; t++) {
    CL.forEach(function (c) {
      [-1, 1].forEach(function (d) {
        var K0 = K[c].coefDeg || 1, P0 = K[c].coefPv || 1;
        K[c].coefDeg = K0 * (1 + d * pas); K[c].coefPv = P0 * (1 + d * pas);
        var v = cout();
        if (v < best - 1e-9) best = v; else { K[c].coefDeg = K0; K[c].coefPv = P0; }
      });
    });
    console.log('tour ' + t + ' coût ' + best.toFixed(3) + ' ' + CL.map(function (c) { return c.slice(0, 4) + ' ' + (K[c].coefDeg || 1).toFixed(3); }).join(' '));
    pas *= 0.8;
  }
  console.log(JSON.stringify(CL.map(function (c) { return [c, +(K[c].coefDeg || 1).toFixed(3), +(K[c].coefPv || 1).toFixed(3)]; })));
}
function modeCouverture() {
  var vus = {}, parCls = {};
  [3, 4, 5].forEach(function (nb) {
    var f = path.join(DATA, 'opt_' + nb + '.json'); if (!fs.existsSync(f)) return;
    var o = JSON.parse(fs.readFileSync(f));
    ['A', 'B'].forEach(function (k) { CL.forEach(function (c) { o[k][c].comps.forEach(function (x) { vus[x.id] = (vus[x.id] || 0) + 1; }); }); });
  });
  var ids = Object.keys(AG.competences.liste), absents = ids.filter(function (id) { return !vus[id]; });
  console.log('compétences présentes : ' + (ids.length - absents.length) + ' sur ' + ids.length + (absents.length ? ' ; absentes : ' + absents.join(', ') : ''));
  return ids.length - absents.length;
}
function modeGain(nb) {
  var champ = CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), tot = 0, res = [];
  var f = path.join(DATA, 'opt_' + nb + '.json'), o = JSON.parse(fs.readFileSync(f));
  CL.forEach(function (c, i) {
    var cible = o.A[c].apres, lo = 1, hi = 1.4, m, w, k;
    function vsChamp(a) { var v = 0, j; for (j = 0; j < champ.length; j++) v += duel(a, champ[j], 40, 5000 + j * 100); return v / champ.length; }
    var base = vsChamp(perso(c, T, defaut(c, nb)));
    for (k = 0; k < 10; k++) { m = (lo + hi) / 2; w = vsChamp(perso(c, T, defaut(c, nb), m)); if (w < cible) lo = m; else hi = m; }
    res.push(m - 1); tot += m - 1;
    console.log(c.padEnd(10) + ' défaut ' + pc(base) + ' %, réglé ' + pc(cible) + ' % ≈ +' + pc(m - 1, 1) + ' % de caractéristiques');
  });
  console.log('moyenne : +' + pc(tot / 6, 1) + ' % de caractéristiques');
}
function modeHasard() {
  var P = CL.map(function (c) { return perso(c, T, defaut(c, 5)); }), mino = 0, np = 0, i, j, g, n = 200;
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) {
    var v = 0; for (g = 0; g < n; g++) if (AG.combat.simuler(P[i], P[j], 9000 + g, SANS).vainqueur === 'a') v++;
    var w = v / n; mino += Math.min(w, 1 - w); np++;
  }
  console.log('résultat minoritaire moyen (15 duels, ' + n + ' combats) : ' + pc(mino / np, 1) + ' %');
}
function modeLargeur() {
  /* largeur de hasard d'un duel miroir : écart de caractéristiques (en %) pour passer de 25 % à 75 % de victoires, réglages par défaut 5 empl. */
  var tot = 0, res = [];
  CL.forEach(function (c) {
    function w(m) { var v = 0, g, n = 300, a = perso(c, T, defaut(c, 5), m), b = perso(c, T, defaut(c, 5)); for (g = 0; g < n; g++) if (AG.combat.simuler(a, b, 777 + g, SANS).vainqueur === 'a') v++; return v / n; }
    function cherche(cible) { var lo = 0.8, hi = 1.25, k, m; for (k = 0; k < 9; k++) { m = (lo + hi) / 2; if (w(m) < cible) lo = m; else hi = m; } return m; }
    var l = cherche(0.25), h = cherche(0.75); res.push((h - l) * 100); tot += (h - l) * 100;
  });
  console.log('largeur 25 %-75 % (duels miroirs) : ' + res.map(function (x) { return x.toFixed(1); }).join(' / ') + ' ; moyenne ' + (tot / 6).toFixed(1) + ' points de caractéristiques');
}
module.exports = { perso: perso, defaut: defaut, matrice: matrice, chercher: chercher, duel: duel, CL: CL, AG: AG };
if (require.main === module) {
  var m = process.argv[2];
  if (m === 'defaut') modeDefaut(Number(process.argv[3]) || 100);
  else if (m === 'opt') modeOpt(Number(process.argv[3]) || 5, Number(process.argv[4]) || 400, Number(process.argv[5]) || 8);
  else if (m === 'couverture') modeCouverture();
  else if (m === 'gain') modeGain(Number(process.argv[3]) || 5);
  else if (m === 'hasard') modeHasard();
  else if (m === 'largeur') modeLargeur();
  else if (m === 'fit2') modeFit2(Number(process.argv[3]) || 5);
  else if (m === 'fit') modeFit(Number(process.argv[3]) || 4, Number(process.argv[4]) || 0.12);
}
if (require.main === module && process.argv[2] === 'mat') {
  var nb = Number(process.argv[3]) || 5, r = matrice(CL.map(function (c) { return perso(c, T, defaut(c, nb)); }), Number(process.argv[4]) || 100, 100);
  console.log('            ' + CL.map(function (c) { return c.slice(0, 5).padStart(6); }).join(''));
  r.M.forEach(function (l, i) { console.log(CL[i].padEnd(10) + '  ' + l.map(function (x, j) { return i === j ? '    – ' : pc(x).padStart(5) + ' '; }).join('') + ' | ' + pc(r.moy[i])); });
}
