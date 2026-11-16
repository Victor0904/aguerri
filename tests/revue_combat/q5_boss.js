/* Q5 : node q5_boss.js n  -> data/Q5_<n>.json. Pour chaque classe : défaut / mauvais / réglé (contre le boss) / réglé contre le boss SANS sa mécanique, + ratio de caractéristiques pour 50 %. */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG, n = +process.argv[2], t0 = Date.now();
var boss = AG.tour.etage(n).combattant, nu = JSON.parse(JSON.stringify(boss)); delete nu.mecanique;
var slots = AG.tour.emplacements(n), nconnues = Math.min(12, 3 + Math.floor((n - 1) / 10));
function joueur(cls, comps, mult) { var r = AG.tour.reference(cls, n); return { nom: 'J', cls: cls, stats: Object.keys(r.stats).reduce(function (o, k) { o[k] = r.stats[k] * (mult || 1); return o; }, {}), competences: comps, effets: [] }; }
function win(cls, comps, adv, N, base, mult) { return K.evaluer(joueur(cls, comps, mult), [adv], N, base).win; }
function r50(cls, comps) { var lo = 0.3, hi = 2.2, k; for (k = 0; k < 13; k++) { var mid = (lo + hi) / 2; if (win(cls, comps, boss, 30, 40000, mid) > 0.5) hi = mid; else lo = mid; } return (lo + hi) / 2; }
var out = { n: n, boss: boss.nom, meca: boss.mecanique ? boss.mecanique.type : null, slots: slots, connues: nconnues, cls: {} };
K.CLASSES.forEach(function (cls) {
  var pool = K.ids(cls, nconnues), def = K.defaut(cls, slots).filter(function (x) { return pool.indexOf(x.id) >= 0; });
  var ref = AG.tour.reference(cls, n).competences.filter(function (x) { return pool.indexOf(x.id) >= 0; });
  var o = { cls: cls, total: 0, nb: slots, pool: pool, advs: [boss], n: 30, base: 2000, restarts: 3, iters: 1000, depart: K.depuisMoteur(ref), graine: n + cls.length };
  // chercher() utilise perso(cls,total,...) : on remplace par le joueur de référence via un total équivalent (les stats se répartissent comme perso()).
  o.total = AG.tour.totalReference(n) * 1.1;
  var r = K.chercher(o), f = K.finaliser(Object.assign({}, r), Object.assign({}, o, { nVal: 60, baseVal: 600000 }));
  var o0 = Object.assign({}, o, { advs: [nu], graine: 77 + n }), r0 = K.chercher(o0), f0 = K.finaliser(r0, Object.assign({}, o0, { nVal: 60, baseVal: 600000 }));
  var tuned = K.versMoteur(f.c), tuned0 = K.versMoteur(f0.c), m = K.mauvais(cls, slots), inv = m['ordre inversé'].filter(function (x) { return pool.indexOf(x.id) >= 0; });
  var shifted = tuned.map(function (x) { return x.mode === 'timer' ? Object.assign({}, x, { debut: x.debut + 2 }) : x; });
  var d = {
    defaut: win(cls, ref, boss, 200, 900000), defautSansMeca: win(cls, ref, nu, 200, 900000),
    inverse: win(cls, inv, boss, 100, 900000),
    regle: win(cls, tuned, boss, 200, 900000), regleSansMeca: win(cls, tuned0, boss, 200, 900000), regleSansMecaSurNu: win(cls, tuned0, nu, 200, 900000),
    decale: win(cls, shifted, boss, 200, 900000),
    r50def: r50(cls, ref), r50reg: r50(cls, tuned), plus10def: win(cls, ref, boss, 100, 900000, 1.1), plus20def: win(cls, ref, boss, 100, 900000, 1.2),
    cfg: f.c, cfg0: f0.c, ref: ref.map(function (x) { return x.id; })
  };
  out.cls[cls] = d;
  console.log(n, boss.nom, cls.padEnd(9), 'déf', K.pc(d.defaut, 0), 'inv', K.pc(d.inverse, 0), 'réglé', K.pc(d.regle, 0), '(sans méca', K.pc(d.regleSansMeca, 0), ') décalé+2s', K.pc(d.decale, 0), '| r50 déf', d.r50def.toFixed(2), 'réglé', d.r50reg.toFixed(2), '| +10% déf', K.pc(d.plus10def, 0), '+20%', K.pc(d.plus20def, 0));
});
out.sec = (Date.now() - t0) / 1000;
fs.writeFileSync(__dirname + '/data/Q5_' + n + '.json', JSON.stringify(out));
