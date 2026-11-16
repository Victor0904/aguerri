/* Revue du combat — bibliothèque commune (n'écrit rien hors tests/revue_combat). */
'use strict';
var AG = require('../charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS, SANS = { sansJournal: true };
var L = AG.competences.liste;

function perso(cls, total, comps, effets, nom) {
  var p = AG.combat.CLASSES[cls].stats, s = {};
  STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); });
  return { nom: nom || AG.combat.CLASSES[cls].nom, cls: cls, stats: s, competences: comps, effets: effets || [] };
}
function defaut(cls, nb) { return AG.competences.configParDefaut(cls, nb); }
function ids(cls, n) { return AG.competences.deClasse(cls).slice(0, n || 12).map(function (d) { return d.id; }); }
/* Entrées internes {id, mode, debut, intervalle} dans l'ordre de priorité -> compétences du moteur */
function versMoteur(cfg) {
  var p = 0;
  return cfg.map(function (x) {
    if (x.mode === 'timer') return { id: x.id, niv: x.niv || 1, mode: 'timer', debut: x.debut, intervalle: x.intervalle };
    return { id: x.id, niv: x.niv || 1, mode: 'auto', prio: ++p };
  });
}
function depuisMoteur(comps) {
  return comps.slice().sort(function (a, b) { return (a.mode === 'timer' ? 0 : 1) - (b.mode === 'timer' ? 0 : 1) || (a.prio || 0) - (b.prio || 0); }).map(function (c) {
    return c.mode === 'timer' ? { id: c.id, mode: 'timer', debut: c.debut, intervalle: c.intervalle } : { id: c.id, mode: 'auto' };
  });
}
function champ(total, nb) { return CLASSES.map(function (c) { return perso(c, total, defaut(c, nb)); }); }

/* générateur déterministe */
function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* Évalue un combattant contre une liste d'adversaires, n graines, deux côtés. Renvoie {win, hp, dur, n}. */
function evaluer(a, advs, n, base) {
  var w = 0, hp = 0, dur = 0, N = 0, i, g, r, b;
  for (i = 0; i < advs.length; i++) {
    b = advs[i];
    for (g = 0; g < n; g++) {
      r = AG.combat.simuler(a, b, base + 131 * i + g, SANS); if (r.vainqueur === 'a') w++; hp += r.a.pvFin / r.a.pvMax - r.b.pvFin / r.b.pvMax; dur += r.duree; N++;
      r = AG.combat.simuler(b, a, base + 7919 + 131 * i + g, SANS); if (r.vainqueur === 'b') w++; hp += r.b.pvFin / r.b.pvMax - r.a.pvFin / r.a.pvMax; dur += r.duree; N++;
    }
  }
  return { win: w / N, hp: hp / N, dur: dur / N, n: N, score: 0.8 * (w / N) + 0.2 * (0.5 + 0.5 * hp / N) };
}
function pc(x, d) { return (100 * x).toFixed(d == null ? 1 : d); }

/* ---- recherche locale / recuit ---- */
function timerParDefaut(id, rang) { return { debut: Math.round(rang * 0.5 * 2) / 2, intervalle: Math.max(3, Math.ceil(L[id].recharge * 0.7 * 2) / 2) }; }
function copie(c) { return c.map(function (x) { return { id: x.id, mode: x.mode, debut: x.debut, intervalle: x.intervalle }; }); }
function voisin(cfg, pool, R) {
  var c = copie(cfg), n = c.length, i, j, k, t, x, m = R(), u;
  if (m < 0.22) { // remplacer une compétence
    u = pool.filter(function (id) { return !c.some(function (y) { return y.id === id; }); });
    if (u.length) { i = Math.floor(R() * n); x = u[Math.floor(R() * u.length)]; c[i] = { id: x, mode: c[i].mode, debut: c[i].debut, intervalle: c[i].intervalle };
      if (c[i].mode === 'timer') { t = timerParDefaut(x, i); c[i].debut = t.debut; c[i].intervalle = t.intervalle; } }
  } else if (m < 0.40) { // échanger deux places (ordre)
    if (n > 1) { i = Math.floor(R() * n); do { j = Math.floor(R() * n); } while (j === i); t = c[i]; c[i] = c[j]; c[j] = t; }
  } else if (m < 0.50) { // remonter en tête
    i = Math.floor(R() * n); x = c.splice(i, 1)[0]; c.unshift(x);
  } else if (m < 0.60) { // auto <-> timer
    i = Math.floor(R() * n); x = c[i];
    if (x.mode === 'timer') { x.mode = 'auto'; delete x.debut; delete x.intervalle; } else { t = timerParDefaut(x.id, i); x.mode = 'timer'; x.debut = t.debut; x.intervalle = t.intervalle; }
  } else { // perturber un timer
    var tm = c.filter(function (y) { return y.mode === 'timer'; });
    if (!tm.length) return c;
    x = tm[Math.floor(R() * tm.length)]; k = R();
    var pas = [0.5, 1, 2, 4][Math.floor(R() * 4)] * (R() < 0.5 ? -1 : 1);
    if (k < 0.4) x.debut = Math.min(30, Math.max(0, Math.round((x.debut + pas) * 2) / 2));
    else x.intervalle = Math.min(60, Math.max(2, Math.round((x.intervalle + pas * 1.5) * 2) / 2));
  }
  return c;
}
function aleatoire(cls, nb, pool, R, pTimer) {
  var p = pool.slice(), c = [], i, x, t;
  for (i = 0; i < nb && p.length; i++) { x = p.splice(Math.floor(R() * p.length), 1)[0]; c.push({ id: x, mode: 'auto' }); }
  c.forEach(function (y, i2) { if (R() < (pTimer == null ? 0.4 : pTimer)) { t = timerParDefaut(y.id, i2); y.mode = 'timer'; y.debut = t.debut + Math.floor(R() * 3) * 0.5; y.intervalle = t.intervalle + Math.floor(R() * 4) * 0.5; } });
  return c;
}
/* opts : cls, nb, pool, advs, n (graines d'apprentissage), base, restarts, iters, graine, depart (cfg), force (ids obligatoires) */
function chercher(o) {
  var R = rng(o.graine || 12345), best = null, tous = {}, hist = [], r, it, cur, sc, cand, s, T0 = o.temp == null ? 0.02 : o.temp;
  function cle(c) { return JSON.stringify(c.map(function (x) { return [x.id, x.mode, x.debut, x.intervalle]; })); }
  function ev(c) { var k = cle(c); if (tous[k]) return tous[k].s; var e = evaluer(o.mk ? o.mk(versMoteur(c)) : perso(o.cls, o.total, versMoteur(c)), o.advs, o.n, o.base); tous[k] = { c: c, s: e.score, w: e.win }; return e.score; }
  function valide(c) { if (!o.force) return true; return o.force.every(function (f) { return c.some(function (y) { return y.id === f; }); }); }
  for (r = 0; r < o.restarts; r++) {
    cur = r === 0 && o.depart ? copie(o.depart) : aleatoire(o.cls, o.nb, o.pool, R, 0.3);
    if (!valide(cur)) cur = aleatoire(o.cls, o.nb, o.pool.filter(function (x) { return !(o.force || []).includes(x); }), R, 0.3).slice(0, o.nb - o.force.length).concat(o.force.map(function (f) { return { id: f, mode: 'auto' }; }));
    sc = ev(cur);
    for (it = 0; it < o.iters; it++) {
      cand = voisin(cur, o.pool, R); if (!valide(cand)) continue;
      s = ev(cand); var T = T0 * (1 - it / o.iters);
      if (s >= sc - T * R()) { cur = cand; sc = s; }
    }
  }
  var l = Object.keys(tous).map(function (k) { return tous[k]; }).sort(function (a, b) { return b.s - a.s; });
  return { top: l.slice(0, 12), nbEval: l.length };
}
/* Parmi les meilleurs candidats, rééchantillonne sur une 2e série de graines et renvoie le meilleur ; puis mesure sur une 3e. */
function finaliser(res, o) {
  var cands = res.top.map(function (t) { return t.c; }), meilleur = null, i, e;
  cands.forEach(function (c) { e = evaluer(o.mk ? o.mk(versMoteur(c)) : perso(o.cls, o.total, versMoteur(c)), o.advs, o.nVal || 40, o.baseVal || 500000); if (!meilleur || e.score > meilleur.e.score) meilleur = { c: c, e: e }; });
  return meilleur;
}

/* mauvais réglages */
function mauvais(cls, nb) {
  var d = defaut(cls, nb), out = {}, di = depuisMoteur(d);
  out['ordre inversé'] = versMoteur(di.slice().reverse());
  out['timers trop longs (30 s)'] = di.map(function (x, i) { return { id: x.id, mode: 'timer', debut: 1 + i * 2, intervalle: 30 }; });
  out['timers trop longs (45 s)'] = di.map(function (x, i) { return { id: x.id, mode: 'timer', debut: 2 + i * 3, intervalle: 45 }; });
  // consommateur sans poseur
  var set = di.map(function (x) { return x.id; }), conso = {}, retire = {};
  set.forEach(function (id) { if (L[id].consomme) conso[L[id].consomme] = 1; });
  var garde = set.filter(function (id) { return !(L[id].pose && conso[L[id].pose]); });
  var fill = AG.competences.deClasse(cls).filter(function (d2) { return !d2.pose && !d2.consomme && !d2.selon && set.indexOf(d2.id) < 0 && d2.fx.deg; }).map(function (d2) { return d2.id; });
  var fill2 = AG.competences.deClasse(cls).filter(function (d2) { return !d2.pose && !d2.consomme && !d2.selon && set.indexOf(d2.id) < 0; }).map(function (d2) { return d2.id; });
  var f = (fill.length ? fill : fill2).slice(), k;
  while (garde.length < nb && f.length) garde.push(f.shift());
  out['consommateur sans poseur'] = defaut(cls, 0).concat(garde.map(function (id, i) { return { id: id, niv: 1, mode: 'auto', prio: i + 1 }; }));
  // consommateur lancé avant le poseur, en timers (le poseur arrive trop tard)
  var tm = di.map(function (x, i) { var cons = L[x.id].consomme; return { id: x.id, mode: 'timer', debut: cons ? 0.5 : 7 + i, intervalle: Math.ceil(L[x.id].recharge) }; });
  out['timers désynchronisés (conso avant pose)'] = tm;
  out['sans aucune compétence'] = [];
  return out;
}
module.exports = { AG: AG, CLASSES: CLASSES, STATS: STATS, SANS: SANS, L: L, perso: perso, defaut: defaut, ids: ids, versMoteur: versMoteur, depuisMoteur: depuisMoteur, champ: champ, rng: rng, evaluer: evaluer, pc: pc, chercher: chercher, finaliser: finaliser, mauvais: mauvais, aleatoire: aleatoire, timerParDefaut: timerParDefaut, copie: copie };
