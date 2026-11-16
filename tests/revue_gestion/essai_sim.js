var Sim = require('./sim.js');
var t0 = Date.now();
var prof = process.argv[2] || 'regulier', mu = Number(process.argv[3] || 7), jours = Number(process.argv[4] || 10);
var S = Sim.run({ profil: prof, mu: mu, sd: 2, jours: jours, seed: 1 });
S.jours.forEach(function (j) { console.log(j.d, 'tot', j.total, j.rang, 'étage', j.etage, 'or', j.or, 'puiss', j.puissance, 'séances', j.seances, 'tour', j.combatsTour, 'arène', j.combatsArene, 'temps', Math.round(j.temps / 60) + 'min', 'butins', j.butins, 'équip', j.equipes, 'coffre', j.coffre); });
console.log(JSON.stringify(S.premiers)); console.log(JSON.stringify(S.cumul.src), JSON.stringify(S.cumul.puits));
console.log((Date.now() - t0) + ' ms');
