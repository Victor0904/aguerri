/* Blocage par le soin (contre-visite q8d, section 4) : paladin tout soins/boucliers contre chaque classe (défaut 5 empl.) et miroir ; part de combats au temps limite.
   node stall.js [n=200] */
'use strict';
var L = require('./lib3.js'), K = L.K, n = +process.argv[2] || 200;
var ids = ['imposition_des_mains', 'lumiere_purificatrice', 'priere_incantee', 'bouclier_sacre', 'egide_reflechissante'];
function heal(niv) { return ids.map(function (id, i) { return { id: id, niv: niv, mode: 'auto', prio: i + 1 }; }); }
var pire = 0;
[1, 10, 20].forEach(function (niv) {
  var tot = niv > 1 ? 1500 : 300;
  L.CL.forEach(function (c) {
    var tps = 0, w = 0, N = 0, d = 0, g, r, b = c === 'paladin' ? K.perso('paladin', tot, heal(niv)) : K.perso(c, tot, K.vm(K.defCfg(c, 5), niv));
    for (g = 0; g < n; g++) {
      r = L.AG.combat.simuler(K.perso('paladin', tot, heal(niv)), b, 9740000 + g, L.SANS); N++; d += r.duree; if (r.fin === 'temps') tps++; if (r.vainqueur === 'a') w++;
      r = L.AG.combat.simuler(b, K.perso('paladin', tot, heal(niv)), 9750000 + g, L.SANS); N++; d += r.duree; if (r.fin === 'temps') tps++; if (r.vainqueur === 'b') w++;
    }
    pire = Math.max(pire, tps / N);
    console.log('niv ' + niv + ' paladin tout soin vs ' + c.padEnd(9) + ' temps limite ' + (100 * tps / N).toFixed(0).padStart(3) + ' %, victoires paladin ' + (100 * w / N).toFixed(0).padStart(3) + ' %, durée moy ' + (d / N).toFixed(0) + ' s');
  });
});
console.log('pire part de temps limite : ' + (100 * pire).toFixed(0) + ' %');
