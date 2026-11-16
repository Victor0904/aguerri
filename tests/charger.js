/* Charge le socle et le moteur de combat sous Node : const AG = require('./charger.js'); */
'use strict';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js'].forEach(function (f) { require(path.join(src, f)); });
module.exports = global.AG;
