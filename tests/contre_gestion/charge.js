/* Contre-visite : chargement des règles sous Node, horloge simulée (écrit pour cette contre-visite, indépendant de tests/revue_gestion). */
'use strict';
process.env.TZ = 'Europe/Paris';
global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
var path = require('path'), AVANT = !!process.env.AVANT, src = process.env.SRC ? path.resolve(process.env.SRC) : AVANT ? path.join(__dirname, '..', '..', '..', 'sauvegarde_avant_corrections', 'src') : path.join(__dirname, '..', '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'profondeurs.js', 'bestiaire.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) { if (AVANT && (f === 'objectifs.js' || f === 'profondeurs.js' || f === 'bestiaire.js')) return; require(path.join(src, f)); });
var AG = global.AG;
var T0 = new Date(2026, 10, 16, 8, 0, 0).getTime();   // lundi 16 nov. 2026, 8 h
var H = { t: T0 };
Date.now = function () { return H.t; };
AG.encheres._maintenant = function () { return H.t; };
AG.sauver = function () { if (AG.etat) AG.etat.maj = H.t; };
AG.store.nuage = 'absent';
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function normal(rnd) { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
/** Nouvelle partie propre : état, enchères, personnage. */
function nouvellePartie(opts) {
  opts = opts || {};
  var rnd = mulberry(opts.seed || 1); Math.random = mulberry((opts.seed || 1) * 7919 + 13);
  H.t = T0;
  AG.etat = AG.nouvelEtat(); AG.etat.graine = Math.floor(rnd() * 1e9) >>> 0;
  AG.encheres._reset();
  var p = AG.regles.creerPerso({ nom: 'Test', race: opts.race || 'humain', sexe: 'f', cls: opts.cls || 'guerrier' });
  return { p: p, rnd: rnd };
}
function jour(n, h, m) { var d = new Date(T0); d.setDate(d.getDate() + n); d.setHours(h || 8, m || 0, 0, 0); return d.getTime(); }
module.exports = { AVANT: AVANT, AG: AG, H: H, T0: T0, mulberry: mulberry, normal: normal, nouvellePartie: nouvellePartie, jour: jour };
