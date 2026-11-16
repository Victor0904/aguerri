/* Q4 : part du hasard. node q4_hasard.js  -> data/Q4.json */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG, R = AG.combat.R, T = 300, nb = 4;
var out = {};
var sauve = { FORME: R.FORME, VAR: R.VAR, CRIT_MAX: R.CRIT_MAX, ESQ_MAX: R.ESQ_MAX };
function setR(o) { Object.keys(sauve).forEach(function (k) { R[k] = o && o[k] != null ? o[k] : sauve[k]; }); }
function pairs(cfgOf) {
  var l = []; K.CLASSES.forEach(function (a) { K.CLASSES.forEach(function (b) { if (a < b) l.push([a, b]); }); }); return l;
}
function duel(a, b, n, base) {
  var w = 0, d = [], hp = [], tm = 0, i, r;
  for (i = 0; i < n; i++) { r = AG.combat.simuler(a, b, base + i, K.SANS); if (r.vainqueur === 'a') w++; d.push(r.duree); hp.push(r.vainqueur === 'a' ? r.a.pvFin / r.a.pvMax : -(r.b.pvFin / r.b.pvMax)); if (r.fin === 'temps') tm++; }
  return { p: w / n, d: d, hp: hp, tm: tm / n };
}
function q(l, x) { var s = l.slice().sort(function (a, b) { return a - b; }); return s[Math.min(s.length - 1, Math.floor(x * s.length))]; }
function moy(l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
function sd(l) { var m = moy(l); return Math.sqrt(moy(l.map(function (x) { return (x - m) * (x - m); }))); }

// (1) toutes les paires, réglage par défaut et réglé (méta), 400 graines : distribution des p ; taux d'« inversion » (issue minoritaire)
function matrice(label, cfgs, n) {
  var res = [], up = 0, k = 0, lo = 0, mid = 0, hi = 0;
  pairs().forEach(function (pr) {
    var a = K.perso(pr[0], T, cfgs[pr[0]]), b = K.perso(pr[1], T, cfgs[pr[1]]), r = duel(a, b, n, 100);
    res.push({ a: pr[0], b: pr[1], p: r.p, dur: moy(r.d), sdDur: sd(r.d), tm: r.tm }); var m = Math.min(r.p, 1 - r.p); up += m; k++;
    if (m < 0.1) lo++; else if (m < 0.3) mid++; else hi++;
  });
  return { label: label, paires: res, upsetMoy: up / k, decisif: lo, semi: mid, incertain: hi };
}
var cDef = {}, cReg = {};
K.CLASSES.forEach(function (c) { cDef[c] = K.defaut(c, nb); var A = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')); cReg[c] = K.versMoteur(A.cfg); });
out.base = { defaut: matrice('défaut', cDef, 400), regle: matrice('réglé (A)', cReg, 400) };
// (2) ablation des sources de hasard : défaut seulement
out.ablation = {};
[['tout actif', {}], ['sans « forme du jour »', { FORME: 0 }], ['sans variation ±25 %', { VAR: 0 }], ['sans critiques', { CRIT_MAX: 0 }], ['sans esquives', { ESQ_MAX: 0 }], ['sans critiques ni esquives', { CRIT_MAX: 0, ESQ_MAX: 0 }], ['sans forme, variation, critiques, esquives', { FORME: 0, VAR: 0, CRIT_MAX: 0, ESQ_MAX: 0 }]].forEach(function (c) {
  setR(c[1]); var m = matrice(c[0], cDef, 300); out.ablation[c[0]] = { upsetMoy: m.upsetMoy, decisif: m.decisif, semi: m.semi, incertain: m.incertain, durMoy: moy(m.paires.map(function (x) { return x.dur; })), sdDurMoy: moy(m.paires.map(function (x) { return x.sdDur; })) };
  console.log(c[0].padEnd(44), 'inversion moyenne', K.pc(m.upsetMoy), '| paires <10 % / 10–30 % / >30 % :', m.decisif, m.semi, m.incertain, '| durée moy', moy(m.paires.map(function (x) { return x.dur; })).toFixed(1), 'écart-type durée', moy(m.paires.map(function (x) { return x.sdDur; })).toFixed(1));
});
setR(null);
// (3) 50 graines d'un même duel : un duel serré, un duel penché
function detail(a, b, nom) {
  var r = duel(a, b, 50, 4000), win = r.hp.filter(function (x) { return x > 0; }), lose = r.hp.filter(function (x) { return x < 0; }).map(Math.abs);
  var o = { nom: nom, p: r.p, dur: { min: Math.min.apply(null, r.d), p10: q(r.d, .1), med: q(r.d, .5), p90: q(r.d, .9), max: Math.max.apply(null, r.d) },
    pvGagnant: { n: r.hp.length, min: Math.min.apply(null, r.hp.map(Math.abs)), med: q(r.hp.map(Math.abs), .5), max: Math.max.apply(null, r.hp.map(Math.abs)) }, tm: r.tm, hpA: r.hp };
  console.log(nom, 'victoire A', K.pc(o.p), '| durée', JSON.stringify(o.dur, function (k, v) { return typeof v === 'number' ? Math.round(v * 10) / 10 : v; }), '| vie restante du vainqueur min/méd/max', o.pvGagnant.min.toFixed(2), o.pvGagnant.med.toFixed(2), o.pvGagnant.max.toFixed(2));
  return o;
}
var best = null; out.base.defaut.paires.forEach(function (x) { if (!best || Math.abs(x.p - 0.5) < Math.abs(best.p - 0.5)) best = x; });
var pen = null; out.base.defaut.paires.forEach(function (x) { if (!pen || Math.abs(x.p - 0.75) < Math.abs(pen.p - 0.75)) pen = x; });
out.detail = [
  detail(K.perso(best.a, T, cDef[best.a]), K.perso(best.b, T, cDef[best.b]), 'serré ' + best.a + ' / ' + best.b + ' (défaut)'),
  detail(K.perso(pen.a, T, cDef[pen.a]), K.perso(pen.b, T, cDef[pen.b]), 'penché ' + pen.a + ' / ' + pen.b + ' (défaut)'),
  detail(K.perso('mage', T, cReg.mage), K.perso('guerrier', T, cReg.guerrier), 'réglé mage / guerrier'),
  detail(K.perso('archer', T, cReg.archer), K.perso('paladin', T, cReg.paladin), 'réglé archer / paladin')
];
// (4) combien de % de caractéristiques pour 75 % et 90 % de victoire (par ratio), défaut contre défaut, et réglé contre réglé
function courbe(cfg, label) {
  var rat = [0.9, 0.95, 1, 1.03, 1.05, 1.08, 1.1, 1.15, 1.2, 1.3, 1.5], res = [];
  rat.forEach(function (m) {
    var w = 0, n = 0; K.CLASSES.forEach(function (ca) { K.CLASSES.forEach(function (cb) { var a = K.perso(ca, T * m, cfg[ca]), b = K.perso(cb, T, cfg[cb]); for (var g = 0; g < 20; g++) { if (AG.combat.simuler(a, b, 10000 + g * 7, K.SANS).vainqueur === 'a') w++; n++; } }); });
    res.push([m, w / n]);
  });
  console.log(label, res.map(function (x) { return '×' + x[0] + ' ' + K.pc(x[1], 0); }).join('  ')); return res;
}
out.courbeDef = courbe(cDef, 'courbe défaut/défaut (toutes paires, 20 graines)'); out.courbeReg = courbe(cReg, 'courbe réglé/réglé');
fs.writeFileSync(__dirname + '/data/Q4.json', JSON.stringify(out));
