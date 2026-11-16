/* Objectifs de la semaine et hauts faits : or et objets rapportés, par profil ; coût de triche des objectifs bon marché. */
'use strict'; var Sim = require('./sim.js'), L = Sim.L, AG = L.AG, Ob = AG.objectifs, R = AG.regles;
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
// 1. total des hauts faits en or
var g = L.nouvellePartie({ seed: 1 }), p = g.p, hf = Ob.hautsFaits(p), tot = 0; hf.forEach(function (h) { tot += h.or; });
console.log(hf.length + ' hauts faits, or total ' + fmt(tot) + ' (dont tour ' + fmt(hf.filter(function (h) { return h.groupe === 'Tour'; }).reduce(function (a, h) { return a + h.or; }, 0)) + ', rangs ' + fmt(hf.filter(function (h) { return h.groupe === 'Rang'; }).reduce(function (a, h) { return a + h.or; }, 0)) + ')');
// 2. Or maximal d'une semaine d'objectifs par rang (tous les paliers)
console.log('Or maximal théorique des 6 objectifs d\'une semaine (hors objets), par rang du personnage :');
[0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(function (rg) { p.rang = rg; p.obj = null; var tt = 0, nobj = 0; Ob.semaine(p).forEach(function (x) { x.paliers.forEach(function (pl) { if (pl.recompense.type === 'or') tt += pl.recompense.or; else nobj++; }); }); console.log('  rang ' + AG.RANGS[rg] + ' : ' + fmt(tt) + ' or + ' + nobj + ' objets/mystères'); });
// 3. En jeu : instrumentation de reclamerTout
var cumul;
var orig = Ob.reclamerTout;
Ob.reclamerTout = function (pp) {
  var avantOr = AG.etat.or, nObj = pp.obj && pp.obj.liste ? 0 : 0;
  var sem = 0, hfOr = 0; Ob.semaine(pp).forEach(function (x) { x.paliers.forEach(function (pl) { if (pl.atteint && !pl.reclame && pl.recompense.type === 'or') sem += pl.recompense.or; }); });
  Ob.hautsFaits(pp).forEach(function (h) { if (h.fait && !h.reclame) hfOr += h.or; });
  var r = orig(pp); cumul.sem += sem; cumul.hf += hfOr; cumul.objets += (r.objets || []).length; return r;
};
console.log('\nProfil | or objectifs de la semaine (60 j) | or hauts faits | objets reçus | part du total gagné | objectifs de la semaine : paliers atteints / 18 par semaine');
[['occasionnel', 7], ['occasionnel', 11], ['regulier', 7], ['regulier', 11], ['acharne', 7], ['acharne', 11]].forEach(function (c) {
  var A = [], B = [], C = [], D = [], E = [];
  for (var s = 1; s <= 8; s++) {
    cumul = { sem: 0, hf: 0, objets: 0 };
    var S = Sim.run({ profil: c[0], mu: c[1], seed: 1000 * s + c[1], jours: 63 });
    var gagne = 0; for (var k in S.cumul.src) gagne += S.cumul.src[k];
    A.push(cumul.sem); B.push(cumul.hf); C.push(cumul.objets); D.push(100 * (cumul.sem + cumul.hf) / gagne);
    var pl = 0, weeks = 0; // paliers atteints dans la dernière semaine terminée : relire p.obj
  }
  console.log(c.join(' ') + ' | ' + fmt(med(A)) + ' | ' + fmt(med(B)) + ' | ' + med(C) + ' | ' + med(D).toFixed(0) + ' %');
});
Ob.reclamerTout = orig;
// 4. Triche bon marché : objectifs "forge" (relances d'objets Commun niveau 1) et "demantele" (mystère niveau 1)
console.log('\nTriche au rang S (rang 4), 18 paliers par semaine possibles :');
var g2 = L.nouvellePartie({ seed: 2 }), q = g2.p; q.rang = 4; q.tour.max = 45; AG.etat.or = 1e6; q.obj = null;
var O = AG.objets, avantOr = AG.etat.or;
for (var i = 0; i < 10; i++) { var m = R.acheterMystere(q, 1, 0); R.demanteler(m.objet); }
var coutDem = avantOr - AG.etat.or, fr = R.fragments();
avantOr = AG.etat.or; var cheap = []; for (i = 0; i < 5; i++) { var m2 = R.acheterMystere(q, 1, 0); cheap.push(m2.objet); R.relancer(m2.objet); } var coutForge = avantOr - AG.etat.or;
var tt = 0; Ob.semaine(q).forEach(function (x) { if (x.id === 'demantele' || x.id === 'forge') x.paliers.forEach(function (pl) { if (pl.atteint && pl.recompense.type === 'or') tt += pl.recompense.or; }); });
console.log('10 communs niv 1 achetés (mystère) + démantelés : coût net ' + fmt(coutDem) + ' or (rend ' + fr + ' fragments) ; 5 relances de communs niv 1 : ' + fmt(coutForge) + ' or. Objectifs de la semaine tirés : ' + Ob.semaine(q).map(function (x) { return x.id; }).join(', '));
var dem = Ob.semaine(q).filter(function (x) { return x.id === 'demantele'; })[0], fg = Ob.semaine(q).filter(function (x) { return x.id === 'forge'; })[0];
console.log('  → demantele : ' + (dem ? dem.prog + '/' + dem.buts.join('/') + ' ; paliers : ' + dem.paliers.map(function (pl) { return pl.texte; }).join(' | ') : 'absent cette semaine') + '\n  → forge : ' + (fg ? fg.prog + '/' + fg.buts.join('/') + ' ; paliers : ' + fg.paliers.map(function (pl) { return pl.texte; }).join(' | ') : 'absent cette semaine'));
