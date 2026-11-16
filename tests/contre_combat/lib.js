/* Contre-visite des combats : bibliothèque commune (n'écrit rien hors tests/contre_combat). */
'use strict';
var AG = require('../charger.js');
require('../../src/analyse.js');
require('../../src/comparer.js');
var fs = require('fs');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS, SANS = { sansJournal: true };
var L = AG.competences.liste;
function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function pc(x, d) { return (100 * x).toFixed(d == null ? 1 : d); }
function perso(cls, total, comps, opt) {
  opt = opt || {};
  var p = AG.combat.CLASSES[cls].stats, s = {}, pr = opt.principal || 0.3, sec = (1 - 2 * pr) / 4;
  STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? pr : sec); });
  return { nom: AG.combat.CLASSES[cls].nom, cls: cls, stats: s, competences: comps, effets: opt.effets || [] };
}
/* réglage interne [{id,mode,debut,intervalle,cond}] <-> compétences du moteur */
function vm(cfg, niv) { return AG.analyse.versMoteur(cfg, niv ? (typeof niv === 'number' ? new Proxy({}, { get: function () { return niv; } }) : niv) : null); }
function defCfg(cls, nb, niv) { return AG.analyse.depuisMoteur(AG.competences.configParDefaut(cls, nb)); }
function defMoteur(cls, nb, niv) { return vm(defCfg(cls, nb), niv); }
function champ(total, nb, niv, opt) { return CLASSES.map(function (c) { return perso(c, total, defMoteur(c, nb, niv), opt); }); }
function cle(c) { return c.map(function (x) { return x.id + (x.mode === 'timer' ? 't' + x.debut + '/' + x.intervalle : 'a' + (x.cond ? x.cond.t + x.cond.v : '')); }).join('|'); }
function copie(c) { return c.map(function (x) { return { id: x.id, mode: x.mode, debut: x.debut, intervalle: x.intervalle, cond: x.cond || null }; }); }

/* évaluation : a contre une liste d'adversaires, graines base+..., deux côtés. */
function evaluer(a, advs, n, base, unCote) {
  var w = 0, hp = 0, N = 0, dur = 0, i, g, r, b, tps = 0;
  for (i = 0; i < advs.length; i++) {
    b = advs[i];
    for (g = 0; g < n; g++) {
      r = AG.combat.simuler(a, b, base + 131 * i + g, SANS); if (r.vainqueur === 'a') w++; hp += r.a.pvFin / r.a.pvMax - r.b.pvFin / r.b.pvMax; dur += r.duree; if (r.fin === 'temps') tps++; N++;
      if (!unCote) { r = AG.combat.simuler(b, a, base + 7919 + 131 * i + g, SANS); if (r.vainqueur === 'b') w++; hp += r.b.pvFin / r.b.pvMax - r.a.pvFin / r.a.pvMax; dur += r.duree; if (r.fin === 'temps') tps++; N++; }
    }
  }
  return { win: w / N, hp: hp / N, dur: dur / N, temps: tps / N, n: N, score: 0.9 * (w / N) + 0.1 * (0.5 + 0.5 * hp / N) };
}
function marge(p, n) { return 1.96 * Math.sqrt(p * (1 - p) / n); }

/* ---------- recherche ---------- */
var CONDS = [null, { t: 'pv', v: 0.5 }, { t: 'pv', v: 0.3 }, { t: 'advpv', v: 0.35 }, { t: 'advpv', v: 0.6 }, { t: 'incante', v: null }, { t: 'etourdi', v: null },
  { t: 'etat', v: 'marque' }, { t: 'etat', v: 'gele' }, { t: 'etat', v: 'brise' }, { t: 'etat', v: 'enflamme' }, { t: 'vide', v: null }];
function timerDefaut(id, rang) { return { debut: Math.round(rang * 0.5 * 2) / 2, intervalle: Math.max(3, Math.ceil(L[id].recharge * 0.7 * 2) / 2) }; }
function voisin(cfg, pool, R, sansCond) {
  var c = copie(cfg), n = c.length, i, j, t, x, m = R(), u, tm, pas;
  if (m < 0.2) {
    u = pool.filter(function (id) { return !c.some(function (y) { return y.id === id; }); });
    if (u.length) { i = Math.floor(R() * n); x = u[Math.floor(R() * u.length)]; c[i] = { id: x, mode: c[i].mode, debut: c[i].debut, intervalle: c[i].intervalle, cond: null }; if (c[i].mode === 'timer') { t = timerDefaut(x, i); c[i].debut = t.debut; c[i].intervalle = t.intervalle; } }
  } else if (m < 0.38) { if (n > 1) { i = Math.floor(R() * n); do { j = Math.floor(R() * n); } while (j === i); t = c[i]; c[i] = c[j]; c[j] = t; } }
  else if (m < 0.47) { i = Math.floor(R() * n); x = c.splice(i, 1)[0]; c.unshift(x); }
  else if (m < 0.57) { i = Math.floor(R() * n); x = c[i]; if (x.mode === 'timer') { x.mode = 'auto'; x.debut = 0; x.intervalle = 0; } else { t = timerDefaut(x.id, i); x.mode = 'timer'; x.debut = t.debut; x.intervalle = t.intervalle; x.cond = null; } }
  else if (m < 0.67 && !sansCond) { i = Math.floor(R() * n); x = c[i]; if (x.mode !== 'timer') { var k = Math.floor(R() * (CONDS.length + 1)); x.cond = k === CONDS.length ? (function () { var o = c.filter(function (y) { return y !== x; }); return o.length ? { t: 'apres', v: o[Math.floor(R() * o.length)].id } : null; })() : CONDS[k]; } }
  else {
    tm = c.filter(function (y) { return y.mode === 'timer'; }); if (!tm.length) return c;
    x = tm[Math.floor(R() * tm.length)]; pas = [0.5, 1, 2, 4][Math.floor(R() * 4)] * (R() < 0.5 ? -1 : 1);
    if (R() < 0.4) x.debut = Math.min(30, Math.max(0, Math.round((x.debut + pas) * 2) / 2)); else x.intervalle = Math.min(60, Math.max(2, Math.round((x.intervalle + pas * 1.5) * 2) / 2));
  }
  return c;
}
function tirage(nb, pool, R, pTimer) {
  var p = pool.slice(), c = [], i, x, t;
  for (i = 0; i < nb && p.length; i++) { x = p.splice(Math.floor(R() * p.length), 1)[0]; c.push({ id: x, mode: 'auto', debut: 0, intervalle: 0, cond: null }); }
  c.forEach(function (y, i2) { if (R() < pTimer) { t = timerDefaut(y.id, i2); y.mode = 'timer'; y.debut = t.debut; y.intervalle = t.intervalle; } });
  return c;
}
/* o : cls, nb, total, niv, advs, nTrain, base, evals, restarts, graine, depart[], pool, interdit[], sansCond, mk(cfg)->combattant (facultatif), nSel, baseSel */
function chercher(o) {
  var R = rng(o.graine || 1234), pool = (o.pool || AG.competences.deClasse(o.cls).map(function (d) { return d.id; })).filter(function (id) { return (o.interdit || []).indexOf(id) < 0; });
  var cache = {}, cands = [], r, it, cur, sc, c2, s2, T, nEval = 0;
  var mk = o.mk || function (cfg) { return perso(o.cls, o.total, vm(cfg, o.niv)); };
  function ev(cfg) { var k = cle(cfg); if (cache[k] == null) { cache[k] = evaluer(mk(cfg), o.advs, o.nTrain || 8, o.base || 1000, o.unCote).score; nEval++; cands.push({ cfg: copie(cfg), s: cache[k] }); if (cands.length > 400) { cands.sort(function (p, q) { return q.s - p.s; }); cands.length = 40; } } return cache[k]; }
  var departs = (o.depart || []).map(copie);
  for (r = 0; r < (o.restarts || 2); r++) {
    cur = departs[r] ? copie(departs[r]) : tirage(o.nb, pool, R, 0.25);
    sc = ev(cur); var total = Math.floor((o.evals || 2000) / (o.restarts || 2)), best = { cfg: cur, s: sc };
    for (it = 0; it < total; it++) {
      c2 = voisin(cur, pool, R, o.sansCond); if (c2.length !== cur.length) continue;
      s2 = ev(c2); T = 0.02 * (1 - it / total);
      if (s2 >= sc - T * R()) { cur = c2; sc = s2; if (sc > best.s) best = { cfg: copie(cur), s: sc }; }
      if (it % 150 === 149 && R() < 0.5) { cur = copie(best.cfg); sc = best.s; }
    }
  }
  cands.sort(function (p, q) { return q.s - p.s; });
  var vus = {}, top = [];
  cands.forEach(function (z) { var k = cle(z.cfg); if (!vus[k] && top.length < 8) { vus[k] = 1; top.push(z); } });
  departs.forEach(function (d) { var k = cle(d); if (!vus[k]) { vus[k] = 1; top.push({ cfg: d, s: 0 }); } });
  top.forEach(function (z) { z.sel = evaluer(mk(z.cfg), o.advs, o.nSel || 30, o.baseSel || 500000, o.unCote).score; });
  top.sort(function (p, q) { return q.sel - p.sel; });
  return { cfg: top[0].cfg, top: top.map(function (z) { return z.cfg; }), nEval: nEval };
}
/* mauvais réglages d'un réglage par défaut */
function mauvais(cls, nb) {
  var d = defCfg(cls, nb), out = {}, set = d.map(function (x) { return x.id; }), conso = {};
  out['ordre inversé'] = d.slice().reverse();
  out['timers 30 s'] = d.map(function (x, i) { return { id: x.id, mode: 'timer', debut: 1 + i * 2, intervalle: 30, cond: null }; });
  set.forEach(function (id) { if (L[id].consomme) conso[L[id].consomme] = 1; });
  var garde = d.filter(function (x) { return !(L[x.id].pose && conso[L[x.id].pose]); });
  var fill = AG.competences.deClasse(cls).filter(function (q) { return !q.pose && !q.consomme && !q.selon && set.indexOf(q.id) < 0; }).map(function (q) { return q.id; });
  while (garde.length < nb && fill.length) garde.push({ id: fill.shift(), mode: 'auto', cond: null });
  out['consommateur sans poseur'] = garde;
  out['timers désynchronisés'] = d.map(function (x, i) { return { id: x.id, mode: 'timer', debut: L[x.id].consomme ? 0.5 : 7 + i, intervalle: Math.ceil(L[x.id].recharge), cond: null }; });
  return out;
}
/* champ « non vu » : mêmes classes, répartition de caractéristiques différente, deux nombres d'emplacements */
function champInconnu(total, nb, niv) {
  var nb2 = nb >= 5 ? 4 : nb + 1, l = [];
  CLASSES.forEach(function (c) { l.push(perso(c, total, defMoteur(c, nb, niv), { principal: 0.24 })); l.push(perso(c, total, defMoteur(c, nb2, niv), { principal: 0.24 })); });
  return l;
}
function ecrire(nom, obj) { fs.writeFileSync(__dirname + '/data/' + nom + '.json', JSON.stringify(obj)); }
function lire(nom) { return JSON.parse(fs.readFileSync(__dirname + '/data/' + nom + '.json', 'utf8')); }
module.exports = { AG: AG, CLASSES: CLASSES, STATS: STATS, SANS: SANS, L: L, rng: rng, pc: pc, perso: perso, vm: vm, defCfg: defCfg, defMoteur: defMoteur, champ: champ, champInconnu: champInconnu, cle: cle, copie: copie,
  evaluer: evaluer, marge: marge, chercher: chercher, mauvais: mauvais, voisin: voisin, tirage: tirage, ecrire: ecrire, lire: lire, CONDS: CONDS };
