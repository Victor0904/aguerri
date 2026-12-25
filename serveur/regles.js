/* Aguerri — charge les règles du jeu sous Node, telles quelles : ce sont les mêmes fichiers que ceux du navigateur (src/), donc le serveur
   calcule un combat, un objet ou une récompense exactement comme le jeu. Aucun écran n'est chargé. */
'use strict';
var path = require('path'), SRC = path.join(__dirname, '..', 'src');
if (!global.window) global.window = global;
if (!global.localStorage) global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'profondeurs.js', 'bestiaire.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) { require(path.join(SRC, f)); });
var AG = global.AG;
AG.sauver = function () {};            // côté serveur, rien n'est jamais sauvegardé par les règles elles-mêmes
if (AG.store) AG.store.nuage = 'absent';
module.exports = AG;
