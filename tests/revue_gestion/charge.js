/* Chargement des règles sous Node, horloge simulée.
   Variable d'environnement AVANT=1 : charge etat.js, social.js et objets.js tels qu'ils étaient avant les corrections de gestion
   (copie dans sauvegarde_avant_corrections/) avec le reste des sources actuelles (combat, compétences, tour) : mesure « avant » comparable. */
'use strict';
process.env.TZ = 'Europe/Paris';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', '..', 'src'), vieux = path.join(__dirname, '..', '..', '..', 'sauvegarde_avant_corrections', 'src');
var AVANT = !!process.env.AVANT, anciens = { 'etat.js': 1, 'social.js': 1, 'objets.js': 1 };
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) {
  var dossier = AVANT && anciens[f] ? vieux : src;
  if (f === 'objectifs.js' && (AVANT || !require('fs').existsSync(path.join(src, f)))) return;
  require(path.join(dossier, f));
});
var AG = global.AG;
if (AVANT) {   // règles d'avant : compétences plafonnées au niveau 10
  var cA = AG.competences.coutAmelioration;
  AG.competences.coutAmelioration = function (id, n) { return n >= 10 ? null : cA(id, n); };
}
var T0 = new Date(2026, 10, 16, 8, 0, 0).getTime(); // lundi 16 nov 2026 08:00 local
var horloge = { t: T0 };
Date.now = function () { return horloge.t; };
AG.encheres._maintenant = function () { return horloge.t; };
AG.sauver = function () { if (AG.etat) AG.etat.maj = horloge.t; };
AG.store.nuage = 'absent';
module.exports = { AG: AG, horloge: horloge, T0: T0, AVANT: AVANT };
