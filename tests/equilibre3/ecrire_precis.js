/* Écrit CONSEILS_PRECIS dans src/tour.js depuis data/conseils_boss.json (gain > seuil). node ecrire_precis.js [seuil=0.08] */
'use strict';
var fs = require('fs'), j = require('./data/conseils_boss.json'), seuil = process.argv[2] != null ? +process.argv[2] : 0.08, out = {}, nb = 0;
Object.keys(j).forEach(function (n) {
  Object.keys(j[n]).forEach(function (cls) {
    var e = j[n][cls]; if (e.gain <= seuil || !e.gestes.length) return;
    (out[n] = out[n] || {})[cls] = { t: 'Un réglage qui marche vraiment contre ce boss : ' + e.gestes.join(' ; ') + '.', r: e.cfg }; nb++;
  });
});
var f = __dirname + '/../../src/tour.js', txt = fs.readFileSync(f, 'utf8');
var neuf = txt.replace(/\/\*PRECIS\*\/[\s\S]*?\/\*FIN\*\//, function () { return '/*PRECIS*/' + JSON.stringify(out) + '/*FIN*/'; });
if (neuf === txt) throw new Error('repère introuvable'); fs.writeFileSync(f, neuf); console.log(nb + ' conseils précis écrits');
