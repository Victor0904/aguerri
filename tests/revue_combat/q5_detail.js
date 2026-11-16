/* Q5 (détail) : trois boss. Le conseil de l'étage, appliqué à la lettre, suffit-il ? node q5_detail.js */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG, L = K.L;
require('../../src/analyse.js');
var out = {};
function joueur(cls, n, comps) { var r = AG.tour.reference(cls, n); return { nom: 'Ysolde', cls: cls, stats: r.stats, competences: comps, effets: [] }; }
function win(cls, n, comps, boss, N, base) { return K.evaluer(joueur(cls, n, comps), [boss], N || 200, base || 910000).win; }
function lettre(n, cls, ref, pool) {
  // traduction « à la lettre » du conseil de l'étage
  var meca = AG.tour.etage(n).combattant.mecanique || {}, def = ref.slice(), res = null, k = 0;
  function lancement(id) { return L[id]; }
  if (n === 20) { // garde ses gros coups pour 14 s, 24 s, 34 s : poseurs et consommateurs en timer, décalés de 0,5 s
    res = def.map(function (x, i) { var d = L[x.id]; if (d.pose || d.consomme || (d.fx && d.fx.deg)) { var r = { id: x.id, niv: 1, mode: 'timer', debut: 14 + 0.5 * (k++), intervalle: 10 }; return r; } return x; });
  } else if (n === 60) { // étourdissement ou défense à 9,5 s puis toutes les 9 s
    var cand = pool.map(function (id) { return L[id]; }).filter(function (d) { return d.fx.etourdit || d.type === 'defense'; });
    if (!cand.length) return { comps: null, note: 'aucune compétence d\'étourdissement ni de défense dans les ' + pool.length + ' connues' };
    var c = cand.filter(function (d) { return d.fx.etourdit; })[0] || cand[0];
    res = def.filter(function (x) { return x.id !== c.id; }).slice(0, def.length - 1);
    res = [{ id: c.id, niv: 1, mode: 'timer', debut: 9.5, intervalle: 9 }].concat(res.map(function (x, i) { return { id: x.id, niv: 1, mode: 'auto', prio: i + 1 }; }));
    return { comps: res, note: 'timer sur ' + c.nom };
  } else if (n === 80) { // pose un état ou étourdis-le à 12,5 s puis toutes les 12 s
    var cand2 = pool.map(function (id) { return L[id]; }).filter(function (d) { return d.pose || d.fx.etourdit; });
    if (!cand2.length) return { comps: null, note: 'aucun poseur d\'état ni étourdissement connu' };
    var c2 = cand2[0];
    var rest = def.filter(function (x) { return x.id !== c2.id; }).slice(0, def.length - 1);
    res = [{ id: c2.id, niv: 1, mode: 'timer', debut: 12.5, intervalle: 12 }].concat(rest.map(function (x, i) { return { id: x.id, niv: 1, mode: 'auto', prio: i + 1 }; }));
    return { comps: res, note: 'timer sur ' + c2.nom };
  }
  return { comps: res, note: '' };
}
[20, 60, 80].forEach(function (n) {
  var boss = AG.tour.etage(n).combattant, slots = AG.tour.emplacements(n), nconn = Math.min(12, 3 + Math.floor((n - 1) / 10));
  out[n] = { boss: boss.nom, conseil: AG.tour.etage(n).conseil, cls: {} };
  console.log('\n##### Étage ' + n + ' — ' + boss.nom + ' (' + boss.mecanique.type + ') — ' + slots + ' emplacements, ' + nconn + ' compétences connues');
  console.log('conseil affiché : ' + AG.tour.etage(n).conseil);
  var Q5 = JSON.parse(fs.readFileSync(__dirname + '/data/Q5_' + n + '.json'));
  K.CLASSES.forEach(function (cls) {
    var pool = K.ids(cls, nconn), ref = AG.tour.reference(cls, n).competences.filter(function (x) { return pool.indexOf(x.id) >= 0; });
    var d = Q5.cls[cls], l = lettre(n, cls, ref, pool), wl = l.comps ? win(cls, n, l.comps, boss) : null;
    // analyse : un combat de la config par défaut, conseils de l'écran analyse appliqués (tout)
    var j = joueur(cls, n, ref), res = AG.combat.simuler(j, boss, 4242), st = AG.analyse.combat(res, j, boss), cs = AG.analyse.conseils(st, j, boss), tout = j;
    cs.forEach(function (x) { if (x.reglages && x.reglages.length) tout = AG.analyse.appliquer(tout, x); });
    var wa = win(cls, n, tout.competences, boss);
    out[n].cls[cls] = { defaut: d.defaut, lettre: wl, noteLettre: l.note, analyse: wa, nbConseilsAnalyse: cs.length, titres: cs.map(function (x) { return x.titre; }), regle: d.regle, cfg: d.cfg };
    console.log(cls.padEnd(9), 'défaut', K.pc(d.defaut, 0).padStart(3), '| conseil de l\'étage à la lettre', wl == null ? '  impossible (' + l.note + ')' : K.pc(wl, 0).padStart(3) + ' (' + l.note + ')', '| conseils de l\'analyse appliqués', K.pc(wa, 0).padStart(3), '| meilleur trouvé', K.pc(d.regle, 0).padStart(3));
    console.log('           config trouvée : ' + d.cfg.map(function (x) { return x.id + (x.mode === 'timer' ? '[' + x.debut + '/' + x.intervalle + ']' : ''); }).join(', '));
    console.log('           titres des conseils : ' + cs.map(function (x) { return x.titre; }).join(' ; '));
  });
});
fs.writeFileSync(__dirname + '/data/Q5detail.json', JSON.stringify(out));
