/* Conseils de boss précis : pour chaque boss (10 à 100) et chaque classe, cherche le réglage qui bat réellement le boss (recherche dans les seules compétences connues
   à ce stade, avec les emplacements du rang), en tire au plus trois gestes simples (sélection gloutonne depuis le réglage par défaut), mesure le gain sur graines neuves
   et écrit data/conseils_boss.json.   node conseils3.js [evals=2500] [nFinal=400] [seuil=0.08]
   Les gestes : équiper une autre compétence ; régler une compétence en timer (premier lancer, intervalle) ; ne la lancer que sous condition ; la passer en priorité 1. */
'use strict';
var L = require('./lib3.js'), K = L.K, AG = L.AG, fs = require('fs');
var evals = +process.argv[2] || 2500, nFinal = +process.argv[3] || 400, seuil = process.argv[4] != null ? +process.argv[4] : 0.08;
var NOM = function (id) { return AG.competences.liste[id].nom; };
function ref(cls, n, cfg) { var r = AG.tour.reference(cls, n); r.nom = 'Référence'; if (cfg) r.competences = K.vm(cfg, 1); return r; }
function win(a, b, n, base) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(a, b, base + i * 31, K.SANS).vainqueur === 'a') w++; return w / n; }
function d1(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
var ETAT_NOM = { marque: 'Marqué', gele: 'Gelé', brise: 'Brisé', enflamme: 'Enflammé' };
function phraseCond(c, cfg) {
  switch (c.t) {
    case 'etat': return 'quand il est ' + ETAT_NOM[c.v];
    case 'advpv': return 'quand sa vie passe sous ' + Math.round(c.v * 100) + ' %';
    case 'pv': return 'quand ta vie passe sous ' + Math.round(c.v * 100) + ' %';
    case 'incante': return 'quand il prépare un coup ou un soin';
    case 'etourdi': return 'quand il est étourdi';
    case 'apres': return 'juste après ' + NOM(c.v);
    case 'vide': return 'même sans état à consommer';
  }
  return '';
}
function reglage(x) {
  if (x.mode === 'timer') return 'en timer : premier lancer à ' + d1(x.debut) + ' s, puis toutes les ' + d1(x.intervalle) + ' s';
  if (x.cond) return 'en automatique, seulement ' + phraseCond(x.cond);
  return 'en automatique';
}
/* gestes atomiques pour passer de cfg0 à cfg1 */
function gestes(cfg0, cfg1) {
  var g = [], ids0 = cfg0.map(function (x) { return x.id; }), ids1 = cfg1.map(function (x) { return x.id; });
  var sortants = ids0.filter(function (id) { return ids1.indexOf(id) < 0; }), entrants = ids1.filter(function (id) { return ids0.indexOf(id) < 0; });
  entrants.forEach(function (id, i) {
    var x = cfg1[ids1.indexOf(id)], y = sortants[i];
    g.push({ k: 'swap', id: id, sort: y, x: x, texte: y ? 'équipe ' + NOM(id) + ' à la place de ' + NOM(y) + ', ' + reglage(x) : 'équipe ' + NOM(id) + ', ' + reglage(x) });
  });
  cfg1.forEach(function (x) {
    var y = cfg0[ids0.indexOf(x.id)]; if (!y) return;
    var dif = x.mode !== y.mode || (x.mode === 'timer' && (x.debut !== y.debut || x.intervalle !== y.intervalle)) || JSON.stringify(x.cond || null) !== JSON.stringify(y.cond || null);
    if (dif) g.push({ k: 'regle', id: x.id, x: x, texte: 'règle ' + NOM(x.id) + ' ' + reglage(x) });
  });
  var a1 = cfg1.filter(function (x) { return x.mode !== 'timer'; }).map(function (x) { return x.id; }), a0 = cfg0.filter(function (x) { return x.mode !== 'timer'; }).map(function (x) { return x.id; });
  if (a1.length && a1[0] !== a0[0] && a0.indexOf(a1[0]) >= 0) g.push({ k: 'prio', id: a1[0], texte: 'mets ' + NOM(a1[0]) + ' en priorité 1' });
  return g;
}
function appliquer(cfg, ge) {
  var c = K.copie(cfg), i;
  if (ge.k === 'swap') { i = ge.sort ? c.findIndex(function (x) { return x.id === ge.sort; }) : c.length - 1; if (i < 0) return null; c[i] = { id: ge.x.id, mode: ge.x.mode, debut: ge.x.debut, intervalle: ge.x.intervalle, cond: ge.x.cond || null }; }
  else if (ge.k === 'regle') { i = c.findIndex(function (x) { return x.id === ge.id; }); if (i < 0) return null; c[i] = { id: ge.x.id, mode: ge.x.mode, debut: ge.x.debut, intervalle: ge.x.intervalle, cond: ge.x.cond || null }; }
  else if (ge.k === 'prio') { i = c.findIndex(function (x) { return x.id === ge.id; }); if (i < 0) return null; var x = c.splice(i, 1)[0]; c.unshift(x); }
  return c;
}
var out = {}, t0 = Date.now();
var CL = L.CL;
var cibles = process.env.BOSS ? process.env.BOSS.split(',').map(Number) : [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
cibles.forEach(function (n) {
  var k = n / 10, nb = AG.tour.emplacements(n), adv = AG.tour.etage(n).combattant;
  out[n] = {};
  CL.forEach(function (cls, ci) {
    var pool = AG.competences.deClasse(cls).slice(0, 2 + k).map(function (d) { return d.id; });
    var cfg0 = K.defCfg(cls, nb).filter(function (x) { return pool.indexOf(x.id) >= 0; });
    if (cfg0.length < nb) { var rest = pool.filter(function (id) { return !cfg0.some(function (x) { return x.id === id; }); }); while (cfg0.length < nb && rest.length) cfg0.push({ id: rest.shift(), mode: 'auto', debut: 0, intervalle: 0, cond: null }); }
    var mk = function (cfg) { return ref(cls, n, cfg); };
    var r = K.chercher({ cls: cls, nb: nb, mk: mk, advs: [adv], unCote: true, pool: pool, evals: evals, restarts: 3, nTrain: 24, depart: [cfg0], graine: 900 + n + ci, base: 71000 + n, baseSel: 610000, nSel: 80 });
    var tuned = r.cfg;
    // sélection gloutonne de gestes (3 au plus)
    var ges = gestes(cfg0, tuned), cur = K.copie(cfg0), pris = [], sc = win(mk(cur), adv, 160, 31000 + n), tuneSc = win(mk(tuned), adv, 160, 31000 + n);
    for (var tour = 0; tour < 3 && ges.length; tour++) {
      var best = null;
      ges.forEach(function (ge) { var c2 = appliquer(cur, ge); if (!c2) return; var s2 = win(mk(c2), adv, 160, 31000 + n); if (!best || s2 > best.s) best = { ge: ge, c: c2, s: s2 }; });
      if (!best || best.s < sc + 0.015) break;
      pris.push(best.ge); cur = best.c; sc = best.s; ges = ges.filter(function (z) { return z !== best.ge; });
      if (sc >= tuneSc - 0.02) break;
    }
    var w0 = win(mk(cfg0), adv, nFinal, 8800000 + n), w1 = win(mk(cur), adv, nFinal, 8800000 + n), wT = win(mk(tuned), adv, nFinal, 8800000 + n);
    out[n][cls] = { defaut: w0, conseil: w1, cherche: wT, gain: w1 - w0, gestes: pris.map(function (z) { return z.texte; }), cfg: cur.map(function (x) { var o = { id: x.id, mode: x.mode }; if (x.mode === 'timer') { o.debut = x.debut; o.intervalle = x.intervalle; } if (x.cond) o.cond = x.cond; return o; }), nb: nb };
    console.log(n, cls.padEnd(9), 'défaut', (100 * w0).toFixed(0), '-> conseil', (100 * w1).toFixed(0), '(cherché', (100 * wT).toFixed(0) + ')', pris.map(function (z) { return z.texte; }).join(' ; '));
  });
  fs.writeFileSync(__dirname + '/data/conseils_boss.json', JSON.stringify(out));
});
console.log('fait en ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
