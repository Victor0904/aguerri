/* Q8 (cas dégénérés) : combats au temps limite, très courts, boucles de soin. node q8d.js */
'use strict';
var K = require('./lib.js'), AG = K.AG, CL = K.CLASSES, fs = require('fs'), out = {};
function stats(ds) { var s = ds.slice().sort(function (a, b) { return a - b; }), n = s.length; return { n: n, min: s[0], p5: s[Math.floor(n * 0.05)], med: s[n >> 1], p95: s[Math.floor(n * 0.95)], max: s[n - 1] }; }
// 1. défauts : durées et temps limite
out.defauts = [];
[3, 4, 5].forEach(function (nb) {
  var F = K.champ(300, nb, 1), ds = [], tps = 0, N = 0, courts = 0, i, j, s, r;
  for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) for (s = 0; s < 150; s++) { r = AG.combat.simuler(F[i], F[j], 9700000 + s * 13 + i * 6 + j, K.SANS); ds.push(r.duree); N++; if (r.fin === 'temps') tps++; if (r.duree < 15) courts++; }
  out.defauts.push({ nb: nb, temps: tps / N, courts15: courts / N, dur: stats(ds) });
});
// 2. réglages optimisés A (niv 1) : A contre A
out.A = [];
[3, 4, 5].forEach(function (nb) {
  var Ac = CL.map(function (c) { return K.perso(c, 300, K.vm(K.lire('A_' + c + '_' + nb + '_1').cfg, 1)); }), ds = [], tps = 0, N = 0, par = {}, i, j, s, r;
  for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) for (s = 0; s < 150; s++) {
    r = AG.combat.simuler(Ac[i], Ac[j], 9710000 + s * 13 + i * 6 + j, K.SANS); ds.push(r.duree); N++;
    if (r.fin === 'temps') { tps++; var k = CL[i] + '/' + CL[j]; par[k] = (par[k] || 0) + 1; }
  }
  out.A.push({ nb: nb, temps: tps / N, dur: stats(ds), pires: Object.keys(par).sort(function (a, b) { return par[b] - par[a]; }).slice(0, 5).map(function (k) { return k + ':' + par[k]; }) });
});
// 3. réglages aléatoires (plausibles et absurdes), caractéristiques égales ou très inégales
var R = K.rng(4242), nTot = 0, nTemps = 0, n01 = 0, n1 = 0, durs = [], tempsExemples = [], soinsMax = { ratio: 0 };
CL.forEach(function (cls) { [3, 4, 5].forEach(function (nb) {
  var pool = AG.competences.deClasse(cls).map(function (d) { return d.id; }), k;
  for (k = 0; k < 120; k++) {
    var cfg = K.tirage(nb, pool, R, 0.3), x; for (x = 0; x < 6; x++) cfg = K.voisin(cfg, pool, R, false);
    var adv = CL[Math.floor(R() * 6)], mult = [0.5, 0.8, 1, 1, 1, 1.25, 2][Math.floor(R() * 7)];
    var a = K.perso(cls, 300 * mult, K.vm(cfg, 1)), b = K.perso(adv, 300, K.defMoteur(adv, nb, 1)), r = AG.combat.simuler(a, b, 9720000 + nTot, K.SANS);
    nTot++; durs.push(r.duree); if (r.fin === 'temps') { nTemps++; if (tempsExemples.length < 6) tempsExemples.push({ cls: cls, nb: nb, adv: adv, mult: mult, cfg: K.cle(cfg), pvA: r.a.pvFin / r.a.pvMax, pvB: r.b.pvFin / r.b.pvMax }); }
    if (r.duree < 1) n01++; if (r.duree < 3) n1++;
    var rs = Math.max(r.a.soins / Math.max(1, r.b.degats), r.b.soins / Math.max(1, r.a.degats)); if (rs > soinsMax.ratio) soinsMax = { ratio: rs, cls: cls, adv: adv, cfg: K.cle(cfg), duree: r.duree, fin: r.fin };
  }
}); });
out.aleatoires = { n: nTot, temps: nTemps / nTot, sous1s: n01, sous3s: n1, dur: stats(durs), exemples: tempsExemples, soinsMax: soinsMax };
// 4. boucles de soin et immortalité : paladin tout soins / boucliers contre un attaquant faible, et miroir paladin soin contre paladin soin
var heal = ['imposition_des_mains', 'lumiere_purificatrice', 'priere_incantee', 'bouclier_sacre', 'egide_reflechissante'].map(function (id, i) { return { id: id, niv: 1, mode: 'auto', prio: i + 1 }; });
var healD = ['imposition_des_mains', 'lumiere_purificatrice', 'priere_incantee', 'bouclier_sacre', 'egide_reflechissante'].map(function (id, i) { return { id: id, niv: 10, mode: 'auto', prio: i + 1 }; });
out.boucles = [];
[['miroir niv1', heal, heal, 1], ['miroir niv10', healD, healD, 10]].forEach(function (z) {
  var tps = 0, ds = [], i;
  for (i = 0; i < 200; i++) { var r = AG.combat.simuler(K.perso('paladin', 300, z[1]), K.perso('paladin', 300, z[2]), 9730000 + i, K.SANS); if (r.fin === 'temps') tps++; ds.push(r.duree); }
  out.boucles.push({ test: 'paladins tout soin / bouclier ' + z[0], temps: tps / 200, dur: stats(ds) });
});
// paladin tout soin contre mannequin-guerrier de même niveau, contre les 5 autres classes (défauts) : peut-on être immortel ?
CL.forEach(function (c) {
  if (c === 'paladin') return; var tps = 0, vict = 0, i;
  for (i = 0; i < 200; i++) { var r = AG.combat.simuler(K.perso('paladin', 300, heal), K.perso(c, 300, K.defMoteur(c, 5, 1)), 9740000 + i, K.SANS); if (r.fin === 'temps') tps++; if (r.vainqueur === 'a') vict++; }
  out.boucles.push({ test: 'paladin 5 soins/boucliers contre ' + c + ' (défaut 5 empl.)', temps: tps / 200, victoires: vict / 200 });
});
// 5. tour : durée des premiers étages et des boss pour le joueur de référence
var td = [], tmin = 99, i, n;
for (n = 1; n <= 100; n++) { var c2 = CL[n % 6], rr = AG.combat.simuler(AG.tour.reference(c2, n), AG.tour.etage(n).combattant, 9750000 + n, K.SANS); td.push(rr.duree); if (rr.duree < tmin) tmin = rr.duree; }
out.tour = { dur: stats(td) };
fs.writeFileSync(__dirname + '/data/Q8_degeneres.json', JSON.stringify(out));
console.log(JSON.stringify(out, null, 1).slice(0, 6000));
