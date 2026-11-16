/* Variantes de stratégie / de contexte pour juger la profondeur des choix. regulier ou occasionnel, mu 7, 30 jours, 6 graines. */
var Sim = require('./sim.js');
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function essai(nom, base, cfg, surcharge) {
  var tot = [], et = [], or = [], rg = [], pu = [], tps = [];
  for (var s = 1; s <= 6; s++) {
    var c = { profil: base, mu: 7, sd: 2, jours: cfg.jours || 30, seed: 500 + s };
    for (var k in cfg) c[k] = cfg[k];
    if (surcharge) c.surcharge = surcharge;
    var r = Sim.run(c); tot.push(r.final.total); et.push(r.final.etage); or.push(r.final.or); rg.push(r.final.rang); pu.push(r.final.puissance);
    tps.push(r.cumul.tempsTotal / 3600);
  }
  return { variante: nom, total: Math.round(med(tot)), rang: med(rg), etage: med(et), puissance: Math.round(med(pu)), 'or stock': Math.round(med(or)), 'h jouées': med(tps).toFixed(1) };
}
var rows = [];
rows.push(essai('régulier – référence', 'regulier', {}));
rows.push(essai('régulier – que de l\'entraînement (pas de tour/farm)', 'regulier', {}, { tentatives: 0, farm: false, areneJour: 0 }));
rows.push(essai('régulier – que des combats (jamais d\'entraînement)', 'regulier', {}, { seuilPart: 99 }));
rows.push(essai('régulier – entraîne seulement les 2 stats de la classe', 'regulier', { ordreStat: 'principal' }));
rows.push(essai('régulier – stat au hasard à chaque séance', 'regulier', { ordreStat: 'aleatoire' }));
rows.push(essai('régulier – 1 séance par stat/jour max (part >= 100 %)', 'regulier', {}, { seuilPart: 1 }));
rows.push(essai('régulier – réveil anticipé (jamais de bonus de repos)', 'regulier', { sansBonus: true }));
rows.push(essai('régulier – sans guilde', 'regulier', { sansGuilde: true }));
rows.push(essai('régulier – n\'achète rien (pas de dépense d\'or)', 'regulier', {}, { depense: 'rien' }));
rows.push(essai('occasionnel – référence', 'occasionnel', {}));
rows.push(essai('occasionnel – sans bonus de repos', 'occasionnel', { sansBonus: true }));
rows.push(essai('occasionnel – 20 min au lieu de 10', 'occasionnel', {}, { visites: [{ h: 19, m: 0, budget: 1200 }] }));
rows.push(essai('occasionnel – 5 min au lieu de 10', 'occasionnel', {}, { visites: [{ h: 19, m: 0, budget: 300 }] }));
rows.push(essai('occasionnel – 2 jours sur 3', 'occasionnel', { absence: { debut: 3, jours: 1 } }));
console.table(rows);
// absences
var ab = [];
['occasionnel', 'regulier', 'acharne'].forEach(function (pr) {
  [0, 3, 7].forEach(function (nj) {
    var tot = [], et = [], or = [], ar = [], en = [];
    for (var s = 1; s <= 6; s++) {
      var r = Sim.run({ profil: pr, mu: 7, sd: 2, jours: 30, seed: 700 + s, absence: nj ? { debut: 20, jours: nj } : null });
      tot.push(r.final.total); et.push(r.final.etage); or.push(r.final.or); ar.push(r.final.arene);
    }
    ab.push({ profil: pr, 'jours d\'absence (j20 ->)': nj, 'total j30': Math.round(med(tot)), 'étage j30': med(et), 'or j30': Math.round(med(or)), 'points arène j30': Math.round(med(ar)) });
  });
});
console.table(ab);
