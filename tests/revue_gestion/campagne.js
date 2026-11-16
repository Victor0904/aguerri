/* Campagne : 3 profils × 2 niveaux de mini-jeux × n graines, 60 jours. Écrit resultats/campagne.json */
var Sim = require('./sim.js'), fs = require('fs');
var NS = Number(process.argv[2] || 7), JOURS = Number(process.argv[3] || 60);
var out = {};
function med(a) { a = a.filter(function (x) { return x != null; }).slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; }
['occasionnel', 'regulier', 'acharne'].forEach(function (pr) {
  [7, 11].forEach(function (mu) {
    var runs = [];
    for (var s = 1; s <= NS; s++) runs.push(Sim.run({ profil: pr, mu: mu, sd: 2, jours: JOURS, seed: 100 * s + mu }));
    var key = pr + '_' + mu, jours = [];
    for (var d = 0; d < JOURS; d++) {
      var g = function (f) { return med(runs.map(function (r) { return f(r.jours[d]); })); };
      jours.push({ d: d + 1, total: g(function (j) { return j.total; }), rang: med(runs.map(function (r) { return r.jours[d].rangN; })), etage: g(function (j) { return j.etage; }), or: g(function (j) { return j.or; }),
        puissance: g(function (j) { return j.puissance; }), seances: g(function (j) { return j.seances; }), combatsTour: g(function (j) { return j.combatsTour; }), combatsArene: g(function (j) { return j.combatsArene; }),
        temps: g(function (j) { return j.temps; }), gaspille: g(function (j) { return j.gaspille || 0; }), placeRang: g(function (j) { return j.placeRang; }), placeArene: g(function (j) { return j.placeArene; }), placeTour: g(function (j) { return j.placeTour; }), botsBattus: g(function (j) { return j.botsBattus; }), areneV: g(function (j) { return j.areneV || 0; }), areneD: g(function (j) { return j.areneD || 0; }), orGagne: g(function (j) { return j.orGagne; }), orDepense: g(function (j) { return j.orDepense; }), arene: g(function (j) { return j.arene; }), coffre: g(function (j) { return j.coffre; }), equipes: g(function (j) { return j.equipes; }), butins: g(function (j) { return j.butins; }) });
    }
    var premiers = {}; runs.forEach(function (r) { for (var k in r.premiers) (premiers[k] = premiers[k] || []).push(r.premiers[k]); });
    var prem = {}; for (var k in premiers) prem[k] = { med: med(premiers[k]), n: premiers[k].length, min: Math.min.apply(null, premiers[k]), max: Math.max.apply(null, premiers[k]) };
    var murs = runs.map(function (r) {
      var res = [], debut = null, cause = {}, pe = 0, pr = 0;
      r.jours.forEach(function (j, i) {
        var prog = j.etage > pe || j.rangN > pr; pe = j.etage; pr = j.rangN;
        if (!prog) { if (debut == null) { debut = i + 1; cause = {}; } cause[j.blocage || 'puissance'] = (cause[j.blocage || 'puissance'] || 0) + 1; }
        if (prog || i === r.jours.length - 1) { if (debut != null) { var fin = prog ? i : i + 1; if (fin - debut + 1 >= 4) res.push({ debut: debut, jours: fin - debut + 1, etage: r.jours[debut - 1].etage, cause: Object.keys(cause).sort(function (a, b) { return cause[b] - cause[a]; })[0] }); debut = null; } }
      });
      return res;
    });
    var cumul = { src: {}, puits: {}, butins: 0, equipes: 0, vendusPnj: 0, mis_enchere: 0, seances: 0, combatsTour: 0, combatsArene: 0, victTour: 0, mysteres: 0, echecsEpreuve: 0, tempsTotal: 0 };
    runs.forEach(function (r) { for (var k in r.cumul.src) cumul.src[k] = (cumul.src[k] || 0) + r.cumul.src[k] / NS; for (k in r.cumul.puits) cumul.puits[k] = (cumul.puits[k] || 0) + r.cumul.puits[k] / NS;
      ['butins', 'equipes', 'vendusPnj', 'mis_enchere', 'seances', 'combatsTour', 'combatsArene', 'victTour', 'mysteres', 'echecsEpreuve', 'tempsTotal'].forEach(function (c) { cumul[c] += (r.cumul[c] || 0) / NS; }); });
    out[key] = { profil: pr, mu: mu, jours: jours, premiers: prem, cumul: cumul, finals: runs.map(function (r) { return r.final; }), murs: murs };
    console.log(key, 'fini: total', med(runs.map(function (r) { return r.final.total; })), 'rang', med(runs.map(function (r) { return r.final.rang; })), 'étage', med(runs.map(function (r) { return r.final.etage; })), 'or', med(runs.map(function (r) { return r.final.or; })));
  });
});
fs.writeFileSync(__dirname + '/resultats/campagne.json', JSON.stringify(out));
