/* Journal résumé d'un duel de réglages cherchés. node log.js <tag> <clsA> <clsB> <nb> [niv=1] [graine=1] */
'use strict';
var L = require('./lib3.js'), K = L.K, tag = process.argv[2], a = process.argv[3], b = process.argv[4], nb = +process.argv[5], niv = +process.argv[6] || 1, g = +process.argv[7] || 1, total = niv > 1 ? 1500 : 300;
function cfg(c) { return JSON.parse(L.fs.readFileSync(__dirname + '/data/A3_' + tag + '_' + c + '_' + nb + '_' + niv + '.json', 'utf8')).cfg; }
var A = K.perso(a, total, K.vm(cfg(a), niv)), B = K.perso(b, total, K.vm(cfg(b), niv)), r = L.AG.combat.simuler(A, B, g);
var cnt = {};
r.evts.forEach(function (e) { var k = e.src + ':' + (e.comp || e.type); cnt[k] = (cnt[k] || 0) + 1; });
console.log('vainqueur', r.vainqueur, 'durée', r.duree, 'fin', r.fin, 'pv a', r.a.pvFin + '/' + r.a.pvMax, 'b', r.b.pvFin + '/' + r.b.pvMax, 'dégâts a', r.a.degats, 'b', r.b.degats, 'soins a', r.a.soins, 'b', r.b.soins);
console.log(JSON.stringify(cnt));
r.evts.slice(0, +process.env.NB || 60).forEach(function (e) { console.log(e.t.toFixed(1).padStart(5), e.src, e.txt, '[' + e.pv.a + '/' + e.pv.b + ' mana ' + e.mana.a + '/' + e.mana.b + ']'); });
