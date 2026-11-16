/* Conseils de boss tels que le joueur les lit : 6 classes x 10 boss, réglage par défaut du rang puis réglage corrigé par le conseil affiché, graines neuves.
   node verif_conseils3.js [graines=400] [base=9900000]   (protocole de q6.js « conseils » de la contre-visite)  */
'use strict';
var L = require('./lib3.js'), K = L.K, AG = L.AG, N = +process.argv[2] || 400, base = +process.argv[3] || 9900000;
var stub = { cls: null, cfg: null };
AG.perso = function () { return { cls: stub.cls, comps: { equipees: stub.cfg } }; };
AG.regles = { validerComps: function (p, l) { return l; } };
function ref(cls, n, comps) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; if (comps) r.competences = comps; return r; }
function win(a, b, n, b0) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(a, b, b0 + i * 31, K.SANS).vainqueur === 'a') w++; return w / n; }
var precis = AG.tour.conseilsPrecis(), tot = { hausse: 0, stable: 0, baisse: 0, somme: 0, n: 0, neutre: 0, precis: 0, plus8: 0 }, lignes = [], pire = 0, meilleurs = [];
L.CL.forEach(function (cls) {
  for (var n = 10; n <= 100; n += 10) {
    var nb = AG.tour.emplacements(n), cfg = AG.competences.configParDefaut(cls, nb).map(function (x) { return { id: x.id, niv: 1, mode: 'auto', prio: x.prio }; }), b = AG.tour.etage(n).combattant;
    stub.cls = cls; stub.cfg = cfg;
    var shown = AG.tour.etage(n).conseil, ls = AG.tour.conseilsDe(n), entry = null, pr = precis[n] && precis[n][cls], mode = 'neutre';
    ls.liste.forEach(function (e) { if (!entry && e.texte === shown) entry = e; });
    var w0 = win(ref(cls, n), b, N, base + n * 1000), w1 = w0, ap = 0;
    if (pr && shown.replace(/\s+/g, ' ').indexOf(pr.t.slice(0, 20).replace(/\{[^}]*\}/g, '')) >= 0 || (pr && !entry)) {
      mode = 'précis'; w1 = win(ref(cls, n, K.vm(pr.r, 1)), b, N, base + n * 1000);
    } else if (entry) {
      mode = 'général'; var g = AG.tour.appliquerGestes(cfg, entry.ops); ap = g.applique;
      w1 = win(ref(cls, n, g.cfg.map(function (x) { var q = { id: x.id, niv: 1, mode: x.mode }; if (x.mode === 'timer') { q.debut = x.debut; q.intervalle = x.intervalle; } else { q.prio = x.prio; if (x.cond) q.cond = x.cond; } return q; })), b, N, base + n * 1000);
    }
    var d = w1 - w0; tot.n++; tot.somme += d; if (mode === 'neutre') tot.neutre++; if (mode === 'précis') tot.precis++;
    if (d > 0.03) tot.hausse++; else if (d < -0.03) { tot.baisse++; lignes.push('BAISSE ' + cls + ' ' + n + ' ' + mode + ' ' + (100 * w0).toFixed(0) + '->' + (100 * w1).toFixed(0) + ' ' + shown.slice(0, 90)); } else tot.stable++;
    if (d > 0.08) tot.plus8++;
    if (d < pire) pire = d;
    if (mode === 'précis') meilleurs.push(cls + ' ' + n + ' ' + (100 * w0).toFixed(0) + '->' + (100 * w1).toFixed(0));
  }
});
console.log('conseils de boss lus : ' + tot.n + ' (précis ' + tot.precis + ', neutres ' + tot.neutre + ') | hausses >3 pts : ' + tot.hausse + ' (dont >8 pts : ' + tot.plus8 + ') | stables : ' + tot.stable + ' | baisses >3 pts : ' + tot.baisse + ' | gain moyen ' + (100 * tot.somme / tot.n).toFixed(1) + ' pts | pire ' + (100 * pire).toFixed(1) + ' pts (' + N + ' graines)');
lignes.forEach(function (l) { console.log(l); });
console.log(meilleurs.join(' | '));
