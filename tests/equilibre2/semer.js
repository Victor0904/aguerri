/* Verse à la bibliothèque tous les réglages trouvés dans data/*_<nb>.json (A, B, S) : node tests/equilibre2/semer.js */
'use strict';
var fs = require('fs'), path = require('path'), d = path.join(__dirname, 'data'), bib = {};
var F = path.join(d, 'biblio.json'); try { bib = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {}
function cle(c) { return c.map(function (x) { return x.id + (x.mode === 'timer' ? 't' + x.debut + '/' + x.intervalle : 'a' + (x.cond ? x.cond.t + x.cond.v : '')); }).join('|'); }
var AG = require('../charger.js'), n = 0;
function ajouter(cls, nb, c) { if (!c || c.length !== nb) return; var k = cls + '_' + nb, l = bib[k] = bib[k] || [], kk = cle(c); if (l.some(function (x) { return cle(x) === kk; })) return; l.push(c); n++; }
fs.readdirSync(d).forEach(function (f) {
  var m = /_(\d)\.json$/.exec(f); if (!m || f === 'biblio.json') return; var nb = Number(m[1]), o = JSON.parse(fs.readFileSync(path.join(d, f)));
  ['A', 'B'].forEach(function (k) { Object.keys(o[k] || {}).forEach(function (c) { ajouter(c, nb, o[k][c].comps); }); });
  Object.keys(o.S || {}).forEach(function (k) { ajouter(k.split('>')[0], nb, o.S[k]); });
});
Object.keys(bib).forEach(function (k) { if (bib[k].length > 80) bib[k] = bib[k].slice(bib[k].length - 80); });
fs.writeFileSync(F, JSON.stringify(bib)); console.log(n + ' réglages versés ; ' + Object.keys(bib).map(function (k) { return k + ':' + bib[k].length; }).join(' '));
