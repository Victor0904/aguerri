/* Boss de guilde : vaincable ? par qui ? manipulable ? */
'use strict'; var Sim = require('./sim.js'), L = Sim.L, AG = L.AG, R = AG.regles, So = AG.social, fs = require('fs');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
console.log('Semaines de boss (≈ 8,5 en 60 jours) vaincues, par profil (campagne, 20 graines) :');
[['regulier', 7], ['regulier', 11], ['acharne', 7], ['acharne', 11]].forEach(function (c) { var R2 = JSON.parse(fs.readFileSync(__dirname + '/resultats/camp_' + c[0] + '_' + c[1] + '.json')); console.log('  ' + c.join(' ') + ' : primes encaissées (médiane) ' + med(R2.map(function (r) { return r.cumul.bossVaincus; })) + ', min ' + Math.min.apply(null, R2.map(function (r) { return r.cumul.bossVaincus; })) + ', max ' + Math.max.apply(null, R2.map(function (r) { return r.cumul.bossVaincus; })) + ' ; or de primes ' + Math.round(med(R2.map(function (r) { return r.cumul.src['guilde (prime boss)'] || 0; })))); });
[['occasionnel', 7], ['occasionnel', 11]].forEach(function (c) {
  var res = []; for (var s = 1; s <= 12; s++) res.push(Sim.run({ profil: c[0], mu: c[1], seed: 900 * s, jours: 60, surcharge: { boss: true } }));
  console.log('  ' + c.join(' ') + ' en attaquant le boss chaque jour (10 min/j) : primes ' + med(res.map(function (r) { return r.cumul.bossVaincus; })) + ' (min ' + Math.min.apply(null, res.map(function (r) { return r.cumul.bossVaincus; })) + ', max ' + Math.max.apply(null, res.map(function (r) { return r.cumul.bossVaincus; })) + ') sur ~8 semaines');
});
console.log('\nDétail d\'une semaine : PV, dégâts du joueur, avancement (régulier 11, état J30)');
var S = Sim.run({ profil: 'regulier', mu: 11, seed: 4242, jours: 30 }), p = S.p, g = AG.etat.guilde;
var sem = AG.semaine(); So.majSemaineGuilde();
var bo = So.boss(); console.log('semaine ' + sem + ', boss ' + bo.nom + ', PV ' + bo.pvMax.toLocaleString('fr-FR') + ', dégâts déjà infligés ' + Math.round(bo.degats).toLocaleString('fr-FR') + ' (' + Math.round(100 * (1 - bo.reste)) + ' %), prime ' + JSON.stringify(bo.prime));
var res = AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), bo.combattant, 5, { sansJournal: true }); console.log('une attaque du joueur : ' + Math.round(res.a.degats).toLocaleString('fr-FR') + ' dégâts (' + (100 * res.a.degats / bo.pvMax).toFixed(2) + ' % des PV) ; fin=' + res.fin + ', durée ' + res.duree);
var bots = 0; So.bots().forEach(function (b) { if (b.guilde === g.id) bots += b.puissance * 9 * 7; });
console.log('part des PV venant des membres simulés : ' + Math.round(100 * 0.88 * bots / bo.pvMax) + ' % ; part du joueur (7 × une attaque × 0,88) : ' + Math.round(100 * 0.88 * 7 * res.a.degats / bo.pvMax) + ' %');
// manipulation : les PV sont fixés à la première consultation de la semaine avec l'équipement du moment
console.log('\nManipulation des PV (fixés à la première consultation de la semaine, avec le combattant du moment) :');
function pvAvec(modif) {
  var q = JSON.parse(JSON.stringify(p)); q.energie = 100; modif(q); var gg = JSON.parse(JSON.stringify(g)); gg.bossPv = null;
  var save = AG.etat.guilde; AG.etat.guilde = gg; var vieux = AG.perso; AG.perso = function () { return q; };
  // _pvBoss utilise p (argument), g, sem
  var pv = So._pvBoss(q, gg, sem); AG.etat.guilde = save; AG.perso = vieux; return pv;
}
var pvPlein = pvAvec(function () {}), pvNu = pvAvec(function (q) { AG.objets.SLOTS.forEach(function (s) { q.equip[s] = null; }); }), pvSansSort = pvAvec(function (q) { q.comps.equipees = []; q.comps.presets = []; q.comps.usage = {}; });
var pvNuSansSort = pvAvec(function (q) { AG.objets.SLOTS.forEach(function (s) { q.equip[s] = null; }); q.comps.equipees = []; });
console.log('PV avec équipement et sorts : ' + pvPlein.toLocaleString('fr-FR') + ' ; sans équipement : ' + pvNu.toLocaleString('fr-FR') + ' (' + Math.round(100 * pvNu / pvPlein) + ' %) ; sans sorts : ' + pvSansSort.toLocaleString('fr-FR') + ' (' + Math.round(100 * pvSansSort / pvPlein) + ' %) ; sans rien : ' + pvNuSansSort.toLocaleString('fr-FR') + ' (' + Math.round(100 * pvNuSansSort / pvPlein) + ' %)');
