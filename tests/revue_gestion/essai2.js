var L = require('./charge.js'), AG = L.AG, R = AG.regles;
var CL = AG.ORDRE_CLASSES, ST = AG.STATS;
function mk(cls, total, mode, rang, niv) {
  var s = {}, pr = AG.CLASSES[cls].stats;
  ST.forEach(function (k) {
    var share = mode === 'eq' ? 1/6 : mode === 'main' ? (pr.indexOf(k) >= 0 ? 0.3 : 0.1) : (pr.indexOf(k) >= 0 ? 0.4 : 0.05);
    s[k] = total * share; });
  var nb = rang >= 4 ? 5 : rang >= 2 ? 4 : 3;
  var comps = AG.competences.configParDefaut(cls, nb).map(function (c) { c.niv = niv || 1; return c; });
  return { nom: 'x', cls: cls, stats: s, competences: comps, effets: [] };
}
function wr(c, n, g) { var e = AG.tour.etage(n).combattant, w = 0; for (var i = 0; i < g; i++) if (AG.combat.simuler(c, e, 9000 + i + 31 * n, { sansJournal: true }).vainqueur === 'a') w++; return w / g; }
// for totals, win rate at floor of a ladder
var totals = [30, 45, 60, 90, 150, 250, 400, 700, 1000, 1500, 2000];
console.log('winrate moyenne sur 6 classes, étage = f ; build eq / main / focus');
[1,3,5,8,10,12,15,20,25,30,35,40,50,60,70,80,90,100].forEach(function (f) {
  var line = 'étage ' + String(f).padStart(3) + ' (réf ' + Math.round(AG.tour.totalReference(f)) + ') :';
  [30, 60, 100, 180, 330, 530, 780, 1080, 1430, 1830, 2280].forEach(function () {});
  console.log(line);
});
// find min total for ≥60% win per floor, per mode (rank assumed = required)
['eq','main','focus'].forEach(function (mode) {
  var out = [];
  [1,2,3,4,5,6,8,10,11,13,15,18,20,21,25,30,35,40,45,50,60,70,80,90,100].forEach(function (f) {
    var rang = AG.tour.rangRequis(f), lo = 20, hi = 4000, tot;
    function moy(t) { var s = 0; CL.forEach(function (c) { s += wr(mk(c, t, mode, rang, 1), f, 12); }); return s / 6; }
    while (hi - lo > 4) { var mid = (lo + hi) / 2; if (moy(mid) >= 0.6) hi = mid; else lo = mid; }
    out.push(f + ':' + Math.round(hi));
  });
  console.log(mode, out.join(' '));
});
