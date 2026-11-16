/* Équipement : rythme de butin, qualités, prérequis, forge, boutique. */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, ST = X.ST;
function mean(a) { var s = 0; a.forEach(function (x) { s += x; }); return a.length ? s / a.length : 0; }
// 1. Butin : probabilité d'objet par victoire (première victoire / rejeu), qualité attendue, par rang
var rows = [];
for (var r = 0; r <= 8; r++) {
  var n = Math.min(r * 10 + 5, 95), tot = { prem: 0, rej: 0 }, q = [0, 0, 0, 0, 0], N = 6000, got = 0, gotRej = 0;
  for (var i = 0; i < N; i++) {
    var o = O.butin({ etage: n, boss: false, rang: r, graine: i * 7 + 1 });
    if (o) { got++; q[o.qualite]++; }
    if (R && (i % 1) === 0) { var rn = AG.util.rng(i ^ 0x9E3779B9)(); if (rn < 0.35 && O.butin({ etage: n, boss: false, rang: r, graine: i * 11 + 3 })) gotRej++; }
  }
  var ob = O.butin({ etage: Math.min(r * 10 + 10, 100), boss: true, rang: r, graine: 5 }), qb = [0, 0, 0, 0, 0];
  for (i = 0; i < 2000; i++) { var b = O.butin({ etage: Math.min(r * 10 + 10, 100), boss: true, rang: r, graine: i * 5 + 2 }); if (b) qb[b.qualite]++; }
  rows.push({ rang: AG.RANGS[r], 'P(objet) 1re victoire': (got / N).toFixed(2), 'P(objet) rejeu': (gotRej / N).toFixed(3), 'qualités hors boss % (C/R/E/L/M)': q.map(function (x) { return (100 * x / got).toFixed(0); }).join('/'), 'boss % (C/R/E/L/M)': qb.map(function (x) { return (100 * x / 2000).toFixed(0); }).join('/') });
}
console.table(rows);
// 2. Prérequis : part d'objets portables selon la répartition des caractéristiques
var rows2 = [];
[ [1, 15], [2, 25], [3, 35], [4, 45], [5, 55], [6, 65], [7, 75], [8, 95] ].forEach(function (c) {
  var rang = c[0], f = c[1], tot = AG.tour.totalReference(f) * 1.1;
  var builds = { 'équilibré': function () { var s = {}; ST.forEach(function (k) { s[k] = tot / 6; }); return s; },
    'classe 30/10': function () { var s = {}, pr = ['force', 'endurance']; ST.forEach(function (k) { s[k] = tot * (pr.indexOf(k) >= 0 ? 0.3 : 0.1); }); return s; },
    'spécialisé 45/5': function () { var s = {}, pr = ['force', 'endurance']; ST.forEach(function (k) { s[k] = tot * (pr.indexOf(k) >= 0 ? 0.4 : 0.05); }); return s; } };
  var row = { rang: AG.RANGS[rang], 'étage': f, total: Math.round(tot) };
  Object.keys(builds).forEach(function (nom) {
    var p = { rang: rang, stats: builds[nom]() }, ok = 0, bloqStat = 0, n = 3000, parQ = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
    for (var i = 0; i < n; i++) {
      var o = O.generer({ niv: f - (i % 8), graine: i * 13 + rang });   // qualité libre, comme un tirage de butin
      var res = O.peutPorter(o, p); parQ[o.qualite][1]++;
      if (res.ok) { ok++; parQ[o.qualite][0]++; } else bloqStat++;
    }
    row[nom + ' : portable'] = (100 * ok / n).toFixed(0) + ' % (R/E/L/M: ' + [1, 2, 3, 4].map(function (q) { return parQ[q][1] ? Math.round(100 * parQ[q][0] / parQ[q][1]) : '–'; }).join('/') + ')';
  });
  rows2.push(row);
});
console.table(rows2);
// 3. Forge : gain en points par niveau et coût, comparé au prix d'un objet neuf
var rows3 = [];
[ [0, 8, 0], [1, 15, 1], [1, 15, 2], [3, 35, 2], [4, 45, 3], [4, 45, 4], [6, 65, 4], [8, 95, 4] ].forEach(function (c) {
  var N = 150, res = [];
  for (var lv = 0; lv < 5; lv++) res.push({ cout: 0, gain: 0 });
  var base = 0, prix = 0;
  for (var i = 0; i < N; i++) {
    var o = O.generer({ niv: c[1], qualite: c[2], graine: 31 * i + c[1] });
    var sum = function (x) { var b = O.bonus(x), s = 0; ST.forEach(function (k) { s += b[k] || 0; }); return s; };
    base += sum(o); prix += o.prix;
    for (var lv = 0; lv < 5; lv++) { var cout = O.coutForge(o), s0 = sum(o); O.forger(o); res[lv].cout += cout; res[lv].gain += sum(o) - s0; }
  }
  var row = { rang: AG.RANGS[c[0]], niv: c[1], qualite: c[2], 'points de base': (base / N).toFixed(1), 'prix neuf': Math.round(prix / N) };
  var cumC = 0, cumG = 0;
  res.forEach(function (x, lv) { cumC += x.cout / N; cumG += x.gain / N; row['forge ' + (lv + 1)] = '+' + (x.gain / N).toFixed(1) + 'pt / ' + Math.round(x.cout / N) + ' or'; });
  row['forge 1-5 cumul'] = '+' + cumG.toFixed(1) + 'pt (+' + (100 * cumG / (base / N)).toFixed(0) + ' %) / ' + Math.round(cumC) + ' or = ' + (100 * cumC / (prix / N)).toFixed(0) + ' % du prix';
  row['or par point (forge 1-5)'] = Math.round(cumC / cumG);
  row['or par point (objet neuf)'] = Math.round(prix / base);
  rows3.push(row);
});
console.table(rows3);
