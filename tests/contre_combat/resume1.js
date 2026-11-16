var K = require('./lib.js'), Q = K.lire('Q1'), CL = K.CLASSES;
function mean(l) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : NaN; }
function f(x) { return (100 * x).toFixed(0); }
console.log('cellules', Q.length);
[1, 10].forEach(function (niv) { [3, 4, 5].forEach(function (nb) {
  var c = Q.filter(function (r) { return r.niv === niv && r.nb === nb; });
  var mv = {}; c.forEach(function (r) { Object.keys(r.mauvais).forEach(function (k) { (mv[k] = mv[k] || []).push(r.mauvais[k]); }); });
  console.log('niv', niv, 'nb', nb, '| défaut', f(mean(c.map(function (r) { return r.def; }))), 'A', f(mean(c.map(function (r) { return r.A; }))), '| non vu: défaut', f(mean(c.map(function (r) { return r.defU; }))), 'A', f(mean(c.map(function (r) { return r.AU; }))),
    '| sans cond', f(mean(c.filter(function (r) { return r.Asc != null; }).map(function (r) { return r.Asc; }))), 'nonvu', f(mean(c.filter(function (r) { return r.AscU != null; }).map(function (r) { return r.AscU; }))), '| r50', mean(c.map(function (r) { return r.r50; })).toFixed(3),
    '| mauvais:', Object.keys(mv).map(function (k) { return k + ' ' + f(mean(mv[k])); }).join(', '));
}); });
// par classe (niv 1, tous nb)
CL.forEach(function (cl) {
  var l = [3, 4, 5].map(function (nb) { var r = Q.filter(function (x) { return x.cls === cl && x.nb === nb && x.niv === 1; })[0]; return r ? [f(r.def), f(r.A), f(r.AU), r.r50.toFixed(3)].join('/') : '-'; });
  var l2 = [3, 4, 5].map(function (nb) { var r = Q.filter(function (x) { return x.cls === cl && x.nb === nb && x.niv === 10; })[0]; return r ? [f(r.def), f(r.A), f(r.AU), r.r50.toFixed(3)].join('/') : '-'; });
  console.log(cl.padEnd(9), 'niv1 (déf/A/Anonvu/r50) 3,4,5 :', l.join('  '), ' | niv10:', l2.join('  '));
});
var all1 = Q.filter(function (r) { return r.niv === 1; });
console.log('niv1 global : défaut', f(mean(all1.map(function (r) { return r.def; }))), 'A', f(mean(all1.map(function (r) { return r.A; }))), 'non vu', f(mean(all1.map(function (r) { return r.defU; }))), f(mean(all1.map(function (r) { return r.AU; }))), 'r50', mean(all1.map(function (r) { return r.r50; })).toFixed(3));
var all10 = Q.filter(function (r) { return r.niv === 10; });
console.log('niv10 global : défaut', f(mean(all10.map(function (r) { return r.def; }))), 'A', f(mean(all10.map(function (r) { return r.A; }))), 'non vu', f(mean(all10.map(function (r) { return r.defU; }))), f(mean(all10.map(function (r) { return r.AU; }))), 'r50', mean(all10.map(function (r) { return r.r50; })).toFixed(3));
// meilleur des deux A / Asc (choisi après coup = optimiste) 
console.log('min/max A', f(Math.min.apply(null, Q.map(function (r) { return r.A; }))), f(Math.max.apply(null, Q.map(function (r) { return r.A; }))));
