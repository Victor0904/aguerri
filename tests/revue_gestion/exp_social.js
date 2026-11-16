var X = require('./lib.js'), AG = X.AG, R = X.R, So = AG.social, L = X.L, H = 3600000;
AG.etat = AG.nouvelEtat(); var p = R.creerPerso({ nom: 'S', race: 'humain', sexe: 'f', cls: 'guerrier' });
var bots = So.bots();
function q(a, f) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) * f)]; }
console.log('48 bots : rangs', JSON.stringify([0,1,2,3,4,5,6,7,8].map(function (r) { return bots.filter(function (b) { return b.rang === r; }).length; })));
var rowsB = [];
for (var r = 0; r <= 8; r++) { var l = bots.filter(function (b) { return b.rang === r; }); if (!l.length) continue; rowsB.push({ rang: AG.RANGS[r], n: l.length, 'total min-max': Math.min.apply(null, l.map(function (b) { return b.total; })) + '-' + Math.max.apply(null, l.map(function (b) { return b.total; })), 'puissance min-max': Math.min.apply(null, l.map(function (b) { return b.puissance; })) + '-' + Math.max.apply(null, l.map(function (b) { return b.puissance; })), 'points arène min-max': Math.min.apply(null, l.map(function (b) { return b.points; })) + '-' + Math.max.apply(null, l.map(function (b) { return b.points; })), 'étage max': Math.max.apply(null, l.map(function (b) { return b.etage; })) }); }
console.table(rowsB);
// les bots changent-ils avec le temps ?
var snap0 = JSON.stringify(bots.map(function (b) { return [b.points, b.puissance, b.total, b.etage]; }));
L.horloge.t += 40 * 86400000;
var snap1 = JSON.stringify(So.bots().map(function (b) { return [b.points, b.puissance, b.total, b.etage]; }));
console.log('Bots identiques après 40 jours de jeu simulés (même session) :', snap0 === snap1);
// classement par points
var byPts = bots.slice().sort(function (a, b) { return b.points - a.points; });
console.log('Top 5 arène :', byPts.slice(0, 5).map(function (b) { return b.nom + ' ' + b.points + ' (puiss. ' + b.puissance + ')'; }).join(' ; '));
console.log('points : min', byPts[47].points, 'médiane', byPts[24].points, 'max', byPts[0].points, ' | puissance max', Math.max.apply(null, bots.map(function (b) { return b.puissance; })));
// ligues atteintes par les bots
var lg = {}; bots.forEach(function (b) { var n = So.ligue(b.points).nom; lg[n] = (lg[n] || 0) + 1; }); console.log('ligues des bots', JSON.stringify(lg));
// boss de guilde : avancement de la semaine
AG.etat.guilde = null; So.rejoindre('braise'); p.rang = 3;
var rows = [];
[0.05, 0.15, 0.3, 0.5, 0.7, 0.9, 0.99].forEach(function (av) {
  var save = So.avancementSemaine; So.avancementSemaine = function () { return av; };
  var bo = So.boss(); So.avancementSemaine = save;
  rows.push({ 'avancement semaine': av, 'vie restante du boss': (100 * bo.reste).toFixed(0) + ' %', 'dégâts cumulés': Math.round(bo.degats), 'pv max': bo.pvMax });
});
console.table(rows);
// dégâts d'un joueur seul par combat (rang A, build équilibré 460 total)
var c = { nom: 'x', cls: 'guerrier', stats: X.balanced(460), competences: AG.competences.configParDefaut('guerrier', 4).map(function (c) { c.niv = 5; return c; }), effets: [] };
var save2 = So.avancementSemaine; So.avancementSemaine = function () { return 0.5; };
var bo = So.boss(); So.avancementSemaine = save2;
var d = []; for (var i = 0; i < 30; i++) d.push(AG.combat.simuler(c, bo.combattant, 100 + i, { sansJournal: true }).a.degats);
console.log('dégâts d\'un joueur rang A par attaque de boss : médiane', Math.round(q(d, 0.5)), 'soit', (100 * q(d, 0.5) / bo.pvMax).toFixed(2), '% des pv du boss ; récompense hebdo bossDeg/150 =', Math.round(Math.min(600, 7 * q(d, 0.5) / 150)), 'or (7 attaques)');
// guilde : niveau et bonus
console.log('niveaux de guilde :', So.GUILDES.map(function (g) { return g.nom + ' ' + So.niveauGuilde(g.id); }).join(' ; '), '| bonus niveau 5 / 8 :', JSON.stringify(So.bonusNiveau(5)), JSON.stringify(So.bonusNiveau(8)));
