/* La boutique du jour est-elle encore utile ? Part des tirages de 6 objets qui contiennent une amélioration (>= 3 % de bonus sur un emplacement), prix, et coût des relances. */
'use strict'; var Sim = require('./sim.js'), L = Sim.L, AG = L.AG, R = AG.regles, O = AG.objets, ST = AG.STATS;
function sc(o) { var b = O.bonus(o), s = 0; ST.forEach(function (k) { s += b[k] || 0; }); return s; }
[['regulier', 11, [8, 15, 25, 40, 55]], ['occasionnel', 7, [10, 25, 45]]].forEach(function (c) {
  console.log('\n' + c[0] + ' niveau ' + c[1]);
  c[2].forEach(function (J) {
    var S = Sim.run({ profil: c[0], mu: c[1], seed: 4242, jours: J }), p = S.p, N = 300, ok = 0, prix = [], gains = [];
    for (var i = 0; i < N; i++) {
      var st = O.boutique('2027-01-' + (10 + i % 20), p.rang, 1000 + i), best = null;
      st.forEach(function (o) { O.completer(o); if (!O.peutPorter(o, p).ok) return; var cur = p.equip[o.slot]; var g = sc(o) - (cur ? sc(cur) : 0); if (cur && g < 0.03 * sc(cur)) return; if (!best || g > best.g) best = { g: g, prix: o.prix, rel: cur ? g / sc(cur) : 9 }; });
      if (best) { ok++; prix.push(best.prix); gains.push(best.rel); }
    }
    var med = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
    console.log('J' + J + ' (rang ' + AG.RANGS[p.rang] + ', étage ' + p.tour.max + ') : ' + Math.round(100 * ok / N) + ' % des boutiques ont une amélioration ≥ 3 % ; prix médian ' + (prix.length ? Math.round(med(prix)) : '-') + ', gain relatif médian ' + (gains.length ? Math.round(100 * Math.min(9, med(gains))) + ' %' : '-') + ' ; coût d\'une relance de boutique ' + R.coutRelanceBoutique(p) + ' → coût moyen pour tomber sur une amélioration ≈ ' + (ok ? Math.round(R.coutRelanceBoutique(p) * N / ok) : 'jamais') + ' or');
  });
});
