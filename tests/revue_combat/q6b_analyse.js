/* Q6 : les conseils de l'écran analyse, appliqués à la lettre, améliorent-ils le taux de victoire ? node q6_analyse.js */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG;
require('../../src/analyse.js');
var N = 300, BASE = 200000;
function ref(cls, n, comps, mult) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; r.competences = comps || r.competences; if (mult) Object.keys(r.stats).forEach(function (k) { r.stats[k] *= mult; }); return r; }
function G(cls, nb) { return K.defaut(cls, nb); }
function man(l, mode) { return l.map(function (x, i) { return typeof x === 'string' ? { id: x, niv: 1, mode: 'auto', prio: i + 1 } : x; }); }
var cas = [
  { nom: '1 guerrier, 4 emplacements, ordre approximatif, étage 25', a: ref('guerrier', 25, man(['frappe_lourde', 'cri_de_guerre', 'brise_garde', 'garde_de_fer'])), b: AG.tour.etage(25).combattant },
  { nom: '2 mage par défaut, 5 empl., étage 44', a: ref('mage', 44), b: AG.tour.etage(44).combattant },
  { nom: '3 archer timers approximatifs, 4 empl., étage 33', a: ref('archer', 33, [{ id: 'marque_du_chasseur', niv: 1, mode: 'timer', debut: 5, intervalle: 20 }, { id: 'tir_charge', niv: 1, mode: 'timer', debut: 5, intervalle: 20 }, { id: 'volee', niv: 1, mode: 'auto', prio: 1 }, { id: 'fleche_enflammee', niv: 1, mode: 'auto', prio: 2 }]), b: AG.tour.etage(33).combattant },
  { nom: '4 barde par défaut, 5 empl., étage 58', a: ref('barde', 58), b: AG.tour.etage(58).combattant },
  { nom: '5 assassin par défaut, 3 empl., étage 18', a: ref('assassin', 18), b: AG.tour.etage(18).combattant },
  { nom: '6 paladin par défaut, 5 empl., boss 60 (coup chargé)', a: ref('paladin', 60), b: AG.tour.etage(60).combattant },
  { nom: '7 mage par défaut, boss 40 (silence)', a: ref('mage', 40), b: AG.tour.etage(40).combattant },
  { nom: '8 guerrier par défaut, boss 20 (bouclier périodique)', a: ref('guerrier', 20), b: AG.tour.etage(20).combattant },
  { nom: '9 archer par défaut, duel contre mage réglé par défaut, T=300', a: K.perso('archer', 300, G('archer', 4), [], 'Ysolde'), b: K.perso('mage', 300, G('mage', 4)) },
  { nom: '10 barde par défaut, boss 80 (soin canalisé)', a: ref('barde', 80), b: AG.tour.etage(80).combattant },
  { nom: '11 paladin timers mauvais (30 s), 4 empl., étage 36', a: ref('paladin', 36, ['jugement', 'chatiment', 'imposition_des_mains', 'bouclier_sacre'].map(function (id, i) { return { id: id, niv: 1, mode: 'timer', debut: 2 + i, intervalle: 30 }; })), b: AG.tour.etage(36).combattant },
  { nom: '12 assassin ordre inversé, 5 empl., étage 52', a: ref('assassin', 52, G('assassin', 5).slice().reverse().map(function (x, i) { return { id: x.id, niv: 1, mode: 'auto', prio: i + 1 }; })), b: AG.tour.etage(52).combattant }
];
function win(a, b, base, n) { return K.evaluer(a, [b], n || N, base || BASE).win; }
function sim(a, b, base, n) { var d = 0, i, r, dur = 0; for (i = 0; i < (n || N); i++) { r = AG.combat.simuler(a, b, (base || BASE) + i, K.SANS); d += r.a.degats / r.duree; } return d / (n || N); }
// recale le niveau du joueur pour que le taux de victoire de départ soit entre 20 et 65 % (là où un conseil peut servir)
cas.forEach(function (c) {
  var base = JSON.parse(JSON.stringify(c.a.stats)), ms = [1, 0.97, 0.94, 0.92, 0.9, 0.88, 0.86, 0.84, 0.82], i, w;
  for (i = 0; i < ms.length; i++) { Object.keys(base).forEach(function (k) { c.a.stats[k] = base[k] * ms[i]; }); w = K.evaluer(c.a, [c.b], 100, 190000).win; if (w <= 0.65) break; }
  c.mult = ms[Math.min(i, ms.length - 1)];
});
var out = [], resume = { n: 0, mieux: 0, pire: 0, neutre: 0, gains: [], gainsTous: [] };
cas.forEach(function (c) {
  var res = AG.combat.simuler(c.a, c.b, 4242), st = AG.analyse.combat(res, c.a, c.b), cs = AG.analyse.conseils(st, c.a, c.b);
  var w0 = win(c.a, c.b), dps0 = sim(c.a, c.b);
  // adversaire « autre » : la même classe adverse mais un étage plus bas/haut, ou une classe voisine en duel
  var autreB = c.b.mecanique ? (function () { var e = JSON.parse(JSON.stringify(c.b)); e.mods = { pv: (c.b.mods.pv || 1) * 1.0, degats: c.b.mods.degats || 1 }; delete e.mecanique; return e; })() : K.perso('guerrier', c.b.stats ? Object.keys(c.b.stats).reduce(function (s, k) { return s + c.b.stats[k]; }, 0) : 300, G('guerrier', 4));
  var o = { nom: c.nom + ' [niveau ×' + c.mult + ']', vic0: res.vainqueur === 'a', dureeVue: res.duree, w0: w0, dps0: dps0, w0autre: win(c.a, autreB), conseils: [] };
  cs.forEach(function (x) {
    var e = { id: x.id, titre: x.titre, constat: x.constat, reglage: x.reglage, gainTxt: x.gainTxt, genre: x.genre, nReg: (x.reglages || []).length };
    if (x.reglages && x.reglages.length) { var a2 = AG.analyse.appliquer(c.a, x); e.w = win(a2, c.b); e.dps = sim(a2, c.b); e.wAutre = win(a2, autreB); e.dw = e.w - w0; e.ddps = e.dps / dps0 - 1; resume.n++; if (e.dw > 0.03) resume.mieux++; else if (e.dw < -0.03) resume.pire++; else resume.neutre++; resume.gains.push(e.dw); }
    o.conseils.push(e);
  });
  // tout appliqué, en une fois
  var tout = c.a; cs.forEach(function (x) { if (x.reglages && x.reglages.length) tout = AG.analyse.appliquer(tout, x); });
  o.wTout = win(tout, c.b); o.wToutAutre = win(tout, autreB); o.dpsTout = sim(tout, c.b) / dps0 - 1; resume.gainsTous.push(o.wTout - w0);
  // itération : on re-analyse un combat du nouveau réglage, 3 tours
  var cur = c.a, traj = [w0];
  for (var k = 0; k < 3; k++) {
    var r2 = AG.combat.simuler(cur, c.b, 4300 + k), s2 = AG.analyse.combat(r2, cur, c.b), c2 = AG.analyse.conseils(s2, cur, c.b), nxt = cur;
    c2.forEach(function (x) { if (x.reglages && x.reglages.length) nxt = AG.analyse.appliquer(nxt, x); });
    cur = nxt; traj.push(win(cur, c.b));
  }
  o.trajectoire = traj;
  out.push(o);
  console.log('\n=== ' + c.nom + ' [niveau ×' + c.mult + ']' + ' | combat vu: ' + (res.vainqueur === 'a' ? 'victoire' : 'défaite') + ' ' + res.duree.toFixed(0) + ' s | victoires sur ' + N + ' graines neuves : ' + K.pc(w0, 0) + ' % (autre adversaire ' + K.pc(o.w0autre, 0) + ' %)');
  o.conseils.forEach(function (e) {
    console.log(' * [' + e.genre + '] ' + e.titre + (e.w != null ? '  -> victoires ' + K.pc(e.w, 0) + ' % (' + (e.dw >= 0 ? '+' : '') + K.pc(e.dw, 0) + '), dps ' + (e.ddps >= 0 ? '+' : '') + K.pc(e.ddps, 0) + ' %, autre adv. ' + K.pc(e.wAutre, 0) + ' %' : ''));
    console.log('     constat: ' + e.constat); console.log('     réglage: ' + e.reglage); if (e.gainTxt) console.log('     gain annoncé: ' + e.gainTxt);
  });
  console.log(' => tout appliqué : ' + K.pc(o.wTout, 0) + ' % (autre adv. ' + K.pc(o.wToutAutre, 0) + ' %), trajectoire sur 3 itérations : ' + traj.map(function (x) { return K.pc(x, 0); }).join(' -> '));
});
function m(l) { return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : 0; }
console.log('\nRESUME : ' + resume.n + ' conseils appliqués isolément : meilleurs (>+3 pts) ' + resume.mieux + ', neutres ' + resume.neutre + ', moins bons (<-3 pts) ' + resume.pire + ' ; gain moyen par conseil ' + K.pc(m(resume.gains)) + ' pts ; gain moyen en appliquant tout ' + K.pc(m(resume.gainsTous)) + ' pts');
fs.writeFileSync(__dirname + '/data/Q6b.json', JSON.stringify({ out: out, resume: resume }));
