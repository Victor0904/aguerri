/* Points de caractéristique par 1000 or, par rang : boutique (par qualité), forge, mystère, et or par énergie des activités. */
var X = require('./lib.js'), AG = X.AG, O = X.O, R = X.R, ST = X.ST;
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : 0; }
function pts(o, total) { var b = O.bonus(o), s = 0; ST.forEach(function (k) { s += b[k] || 0; }); return s + (o.effets || []).length * 0.012 * total; }
var rows = [];
for (var r = 0; r <= 8; r++) {
  var n = Math.min(r * 10 + 5, 95), total = AG.tour.totalReference(n) * 1.1, byQ = [[], [], [], [], []], best = [], prix = [[], [], [], [], []], ptsQ = [[], [], [], [], []];
  for (var j = 0; j < 150; j++) {
    var st = O.boutique('2026-12-' + (100 + j), r, 999 + j), b = 0;
    st.forEach(function (o) { var p = pts(o, total), ratio = p / o.prix * 1000; byQ[o.qualite].push(ratio); prix[o.qualite].push(o.prix); ptsQ[o.qualite].push(p); if (ratio > b) b = ratio; });
    best.push(b);
  }
  var row = { rang: AG.RANGS[r], 'étage réf': n };
  ['C', 'R', 'E', 'L', 'M'].forEach(function (q, i) { row['boutique ' + q + ' pt/1000 (prix méd.)'] = byQ[i].length ? med(byQ[i]).toFixed(1) + ' (' + Math.round(med(prix[i])) + ')' : '–'; });
  row['meilleur du jour'] = med(best).toFixed(1);
  // mystère
  var lim = { nivMax: n + 5 }; if (r < 8) lim.nivMax = Math.min(lim.nivMax, r * 10 + 10);
  var m = [];
  [2, 3, 4].forEach(function (q) {
    if (r < O.MYST_RANG_QUALITE[q]) { m.push('–'); return; }
    var pr = O.prixMystere(lim.nivMax, q, q < 4 ? 0.12 : 0), p = (q === 2 ? 0.16 : q === 3 ? 0.21 : 0.25) * O.totalRef(lim.nivMax) / 7 * 0.97 * 0.8 + (q === 4 ? 2 : 1) * 0.012 * total;
    m.push((p / pr * 1000).toFixed(2) + ' (' + pr + ')');
  });
  row['mystère E/L/M pt/1000 (prix)'] = m.join(' / ');
  rows.push(row);
}
console.table(rows);
// or par énergie
var rows2 = [];
for (r = 0; r <= 8; r++) {
  var f = Math.min(r * 10 + 9, 99), fb = Math.min(r * 10 + 10, 100), tot = AG.tour.totalReference(f) * 1.12;
  var cls = 'guerrier', nb = X.emplacementsRang(r);
  var comb = { nom: 'x', cls: cls, stats: X.balanced(tot), competences: AG.competences.configParDefaut(cls, nb).map(function (c) { c.niv = 1 + Math.min(9, r + 1); return c; }), effets: [] };
  var w = X.wrEtage(comb, f, 80), wb = X.wrEtage(comb, fb, 80);
  var orN = AG.tour.etage(f).recompense.or, orB = AG.tour.etage(fb).recompense.or;
  rows2.push({ rang: AG.RANGS[r], 'étage normal': f, 'or 1re victoire': orN, 'or rejeu (25 %)': Math.round(orN / 4), 'taux victoire (joueur à 1,12× réf.)': w.toFixed(2), 'or/énergie rejeu normal': (w * orN / 4 / 5).toFixed(1),
    'boss': fb, 'or boss 1re': orB, 'or rejeu boss': Math.round(orB / 4), 'taux boss': wb.toFixed(2), 'or/énergie rejeu boss': (wb * orB / 4 / 5).toFixed(1), 'arène or/victoire': 15 + 6 * r, 'arène or/énergie': ((15 + 6 * r) / 5).toFixed(1) });
}
console.table(rows2);
