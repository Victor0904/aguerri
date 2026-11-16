/* node campagne.js profil mu graines [jours] -> resultats/camp_<profil>_<mu>.json (une ligne résumée par graine + série de jours compacte) */
'use strict';
var Sim = require('./sim.js'), fs = require('fs');
var profil = process.argv[2], mu = Number(process.argv[3]), N = Number(process.argv[4] || 12), jours = Number(process.argv[5] || 60), out = [];
for (var s = 1; s <= N; s++) {
  var S = Sim.run({ profil: profil, mu: mu, sd: 2, seed: 1000 * s + mu, jours: jours });
  out.push({ seed: s, premiers: S.premiers, final: S.final, cumul: S.cumul, jours: S.jours.map(function (j) { return { d: j.d, total: j.total, rang: j.rang, etage: j.etage, puissance: j.puissance, or: j.or, gagne: j.gagne, depense: j.depense, temps: j.temps, seances: j.seances, prog: j.prog, epreuveOuverte: j.epreuveOuverte, blocage: j.blocage, placeRang: j.placeRang, placeArene: j.placeArene, rivaux: j.rivaux, battus: j.battus, accessibles: j.accessibles, src: j.src, puits: j.puits, echecEp: j.echecEp || 0 }; }) });
  process.stderr.write(profil + mu + ' ' + s + ' ');
}
fs.writeFileSync(__dirname + (process.env.PRE || (process.env.AVANT ? 'avant_' : 'camp_')).replace(/^/, '/resultats/') + profil + '_' + mu + (process.env.SUFFIXE || '') + '.json', JSON.stringify(out));
