/* Compétences jusqu'au niveau 20 : puissance réelle, coût, et écart avec l'indicateur de puissance affiché. */
'use strict'; var Sim = require('./sim.js'), L = Sim.L, AG = L.AG, R = AG.regles, O = AG.objets, T = AG.tour, ST = AG.STATS;
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
function lite(p) { return { nom: 'x', cls: p.cls, rang: p.rang, stats: JSON.parse(JSON.stringify(p.stats)), equip: JSON.parse(JSON.stringify(p.equip)), comps: JSON.parse(JSON.stringify(p.comps)), tour: { max: p.tour.max } }; }
function wr(q, enn, G, scale) { var qq = scale ? Object.assign({}, q, { stats: (function () { var s = {}; ST.forEach(function (k) { s[k] = q.stats[k] * scale; }); return s; })() }) : q; var a = R.combattant(qq), w = 0; for (var i = 0; i < G; i++) if (AG.combat.simuler(a, enn, 9000 + 17 * i, { sansJournal: true }).vainqueur === 'a') w++; return w / G; }
console.log('Coût en or pour amener UN sort de 10 à 20 (ordre 1 à 6) : ' + [1, 3, 6].map(function (o) { var id = AG.competences.deClasse('guerrier')[o - 1].id, c = 0; for (var n = 10; n < 20; n++) c += AG.competences.coutAmelioration(id, n); return 'ordre ' + o + ' = ' + fmt(c); }).join(', ') + ' ; de 1 à 10 : ' + fmt((function () { var id = AG.competences.deClasse('guerrier')[0].id, c = 0; for (var n = 1; n < 10; n++) c += AG.competences.coutAmelioration(id, n); return c; })()));
['guerrier', 'mage', 'assassin', 'paladin'].forEach(function (cls) {
  var S = Sim.run({ profil: 'regulier', mu: 11, seed: 4242, jours: 45, cls: cls }), p = S.p, q = lite(p);
  var n = p.tour.max + 1, enn = T.etage(n).combattant;
  var a = lite(p), b = lite(p), c = lite(p);
  p.comps.equipees.forEach(function (e) { a.comps.niv[e.id] = 1; b.comps.niv[e.id] = 10; c.comps.niv[e.id] = 20; });
  var G = 600, wa = wr(a, enn, G), wb = wr(b, enn, G), wc = wr(c, enn, G), w0 = wr(b, enn, G), w3 = wr(b, enn, G, 1.05), pente = (w3 - w0) / 5;
  // puissance affichée
  var pa = AG.combat.puissance(R.combattant(a)), pb = AG.combat.puissance(R.combattant(b)), pc = AG.combat.puissance(R.combattant(c));
  // dégâts contre le mannequin sur 60 s
  function deg(x) { var s = 0; for (var i = 0; i < 20; i++) s += AG.combat.simuler(R.combattant(x), T.mannequin(), 500 + i, { sansJournal: true }).a.degats; return s / 20; }
  console.log('\n' + cls + ' (rang ' + AG.RANGS[p.rang] + ', total ' + Math.round(R.total(p)) + ', étage ' + p.tour.max + ') vs étage ' + n + ' : victoires sorts niv 1 → ' + Math.round(100 * wa) + ' %, niv 10 → ' + Math.round(100 * wb) + ' %, niv 20 → ' + Math.round(100 * wc) + ' % ; +5 % de caractéristiques fait ' + (100 * (w3 - w0)).toFixed(0) + ' points → niv 10→20 ≈ ' + ((wc - wb) / pente).toFixed(1) + ' % de caractéristiques ; niv 1→10 ≈ ' + ((wb - wa) / pente).toFixed(1) + ' %');
  console.log('  puissance affichée : niv1 ' + pa + ', niv10 ' + pb + ', niv20 ' + pc + ' (l\'indicateur ignore les niveaux au-delà de 10) ; dégâts/60 s au mannequin : niv10 ' + fmt(deg(b)) + ', niv20 ' + fmt(deg(c)) + ' (×' + (deg(c) / deg(b)).toFixed(2) + ')');
});
// Contre un adversaire d'arène de même puissance affichée (bots : niveaux de sort plafonnés à 1+rang)
var S2 = Sim.run({ profil: 'regulier', mu: 11, seed: 4242, jours: 45 }), p2 = S2.p, q2 = lite(p2);
var bots = AG.social.bots().filter(function (b) { return Math.abs(b.puissance - R.puissance(p2)) / R.puissance(p2) < 0.15; }).slice(0, 4);
bots.forEach(function (bt) { var a = lite(p2), c = lite(p2); p2.comps.equipees.forEach(function (e) { a.comps.niv[e.id] = 10; c.comps.niv[e.id] = 20; }); var G = 300, w = 0, w2 = 0; for (var i = 0; i < G; i++) { if (AG.combat.simuler(R.combattant(a), bt.combattant, 70 + i, { sansJournal: true }).vainqueur === 'a') w++; if (AG.combat.simuler(R.combattant(c), bt.combattant, 70 + i, { sansJournal: true }).vainqueur === 'a') w2++; } console.log('Arène vs ' + bt.nom + ' (puiss. ' + bt.puissance + ' contre ' + R.puissance(p2) + ', sorts du bot niv ' + bt.combattant.competences[0].niv + ') : victoire avec sorts niv 10 → ' + Math.round(100 * w / G) + ' %, niv 20 → ' + Math.round(100 * w2 / G) + ' %'); });
