var L = require('./charge.js'), AG = L.AG, R = AG.regles;
AG.etat = AG.nouvelEtat();
var p = R.creerPerso({ nom: 'Test', race: 'humain', sexe: 'f', cls: 'guerrier' });
console.log(AG.jour(), AG.semaine(), R.total(p), R.puissance(p));
var t0 = Date.now ? process.hrtime.bigint() : 0;
var n = 0, w = 0;
var t1 = process.hrtime.bigint();
for (var i = 1; i <= 200; i++) { var et = AG.tour.etage(1 + (i % 10)); var r = AG.combat.simuler(R.combattant(p), et.combattant, i, { sansJournal: true }); n++; if (r.vainqueur === 'a') w++; }
console.log('ms/combat', Number(process.hrtime.bigint() - t1) / 1e6 / n, 'wins', w / n);
for (var f = 1; f <= 12; f++) { var e = AG.tour.etage(f); console.log(f, e.nom, JSON.stringify(e.recompense), e.rangRequis); }
console.log(AG.competences.NIV_MAX, AG.competences.coutAmelioration('brise_garde',1));
