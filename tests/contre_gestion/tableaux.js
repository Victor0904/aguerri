'use strict';
var fs = require('fs');
function med(a) { a = a.filter(function (x) { return x != null && !isNaN(x); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; }
function q(a, f) { a = a.filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.min(a.length - 1, Math.floor(f * a.length))] : null; }
function murs(r) {   // plus long enchaînement de jours sans nouvel étage ni nouveau rang
  var best = 0, cur = 0, depart = null;
  r.jours.forEach(function (j) { if (j.prog) { best = Math.max(best, cur); cur = 0; } else cur++; });
  return Math.max(best, cur);
}
function murAvantS(r) { var best = 0, cur = 0; for (var i = 0; i < r.jours.length; i++) { var j = r.jours[i]; if (j.rang >= 4 && j.prog) break; if (j.prog) { best = Math.max(best, cur); cur = 0; } else cur++; } return Math.max(best, cur); }
function fmt(x) { return x == null ? '-' : Math.round(x).toLocaleString('fr-FR'); }
function jm(v, N) { var n = v.filter(function (x) { return x != null; }).length; var m = med(v); return m == null ? 'jamais (0/' + N + ')' : 'J' + m + (n < N ? ' (' + n + '/' + N + ')' : ''); }
var combos = [['occasionnel', 7], ['occasionnel', 11], ['regulier', 7], ['regulier', 11], ['acharne', 7], ['acharne', 11]], out = {};
console.log('profil/niv | n | C | B | A | S | SS | e10 | e30 | e50 | mur max méd (pire) | mur avant S méd (pire) | min/jour | or gagné | or dépensé | or J60 | total J60 | étage J60 | rang J60');
combos.forEach(function (c) {
  var f = __dirname + '/resultats/' + (process.env.PRE || (process.env.AVANT ? 'avant_' : 'camp_')) + c[0] + '_' + c[1] + '.json'; if (!fs.existsSync(f)) return;
  var R = JSON.parse(fs.readFileSync(f)), N = R.length, o = {};
  var P = function (k) { return R.map(function (r) { return r.premiers[k]; }); };
  var gagne = R.map(function (r) { var t = 0; for (var k in r.cumul.src) t += r.cumul.src[k]; return t; }), dep = R.map(function (r) { var t = 0; for (var k in r.cumul.puits) t += r.cumul.puits[k]; return t; });
  var m = R.map(murs), m2 = R.map(murAvantS);
  console.log([c[0] + ' ' + c[1], N, jm(P('r1'), N), jm(P('r2'), N), jm(P('r3'), N), jm(P('r4'), N), jm(P('r5'), N), jm(P('e10'), N), jm(P('e30'), N), jm(P('e50'), N), med(m) + ' (' + Math.max.apply(null, m) + ', p90 ' + q(m, 0.9) + ')', med(m2) + ' (' + Math.max.apply(null, m2) + ')',
    Math.round(med(R.map(function (r) { return r.cumul.temps / 60 / 60; }))) , fmt(med(gagne)), fmt(med(dep)), fmt(med(R.map(function (r) { return r.final.or; }))), fmt(med(R.map(function (r) { return r.final.total; }))), med(R.map(function (r) { return r.final.etage; })), med(R.map(function (r) { return r.final.rang; }))].join(' | '));
  // sources et puits moyens
  var src = {}, pu = {};
  R.forEach(function (r) { for (var k in r.cumul.src) src[k] = (src[k] || 0) + r.cumul.src[k] / N; for (k in r.cumul.puits) pu[k] = (pu[k] || 0) + r.cumul.puits[k] / N; });
  out[c.join(' ')] = { src: src, puits: pu };
});
if (process.argv[2] === 'or') Object.keys(out).forEach(function (k) {
  var s = 0, d = 0; for (var a in out[k].src) s += out[k].src[a]; for (a in out[k].puits) d += out[k].puits[a];
  console.log('\n' + k + ' : sources (moy)'); Object.keys(out[k].src).sort(function (a, b) { return out[k].src[b] - out[k].src[a]; }).forEach(function (a) { console.log('  ' + a + ' ' + fmt(out[k].src[a]) + ' (' + Math.round(100 * out[k].src[a] / s) + ' %)'); });
  console.log(' puits'); Object.keys(out[k].puits).sort(function (a, b) { return out[k].puits[b] - out[k].puits[a]; }).forEach(function (a) { console.log('  ' + a + ' ' + fmt(out[k].puits[a]) + ' (' + Math.round(100 * out[k].puits[a] / d) + ' %)'); });
});
