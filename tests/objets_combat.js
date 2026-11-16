/* Essai d'intégration de src/objets.js avec le moteur de combat réel : node tests/objets_combat.js
   Un personnage type par rang affronte son sosie sans équipement ; on mesure ce que change un jeu complet. */
'use strict';
var path = require('path'), fs = require('fs');
global.window = global;
['base', 'competences', 'combat', 'tour', 'objets'].forEach(function (f) {
  var p = path.join(__dirname, '..', 'src', f + '.js');
  if (fs.existsSync(p)) require(p);
});
var AG = global.AG, O = AG.objets, U = AG.util;
if (!AG.combat || !AG.competences) { console.log('combat.js ou competences.js absent : essai sauté.'); process.exit(0); }
var MILIEU = [60, 135, 255, 430, 655, 930, 1255, 1630, 2055], RANGS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'];
var STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];
function perso(cls, total) {
  var pr = AG.combat.CLASSES[cls].stats, s = {};
  STATS.forEach(function (k) { s[k] = total * (pr.indexOf(k) >= 0 ? 0.26 : 0.12); });
  return { nom: cls, cls: cls, stats: s, competences: AG.competences.configParDefaut(cls, 4), effets: [] };
}
/* mode : undefined = tirage ordinaire ; 'bas' / 'haut' = pour chaque emplacement, le plus mauvais / le meilleur tirage parmi 40 objets de même rang et qualité. */
function jeuComplet(rang, qualite, niv, graine, mode) {
  return O.SLOTS.map(function (slot, i) {
    var o = O.generer({ rang: rang, qualite: qualite, slot: slot, graine: graine * 31 + i });
    if (mode) for (var j = 1; j < 40; j++) {
      var c = O.generer({ rang: rang, qualite: qualite, slot: slot, graine: graine * 31 + i + 7919 * j });
      if (mode === 'bas' ? c.tirage < o.tirage : c.tirage > o.tirage) o = c;
    }
    for (var k = 0; k < niv; k++) O.forger(o);
    return o;
  });
}
function equiper(c, cu, bonus, effets) {
  var d = U.copie(c);
  if (bonus) STATS.forEach(function (k) { d.stats[k] += cu.bonus[k]; });
  if (effets) d.effets = cu.effets;
  return d;
}
/* Valeur d'un jeu complet en « avance de caractéristiques » : de combien faut-il gonfler le sosie nu pour qu'il gagne une fois sur deux ? */
function taux(r, cas, mult, nb) {
  var v = 0, n = 0;
  Object.keys(AG.combat.CLASSES).forEach(function (cls, ci) {
    for (var g = 0; g < nb; g++) {
      var nu = perso(cls, MILIEU[r]), eq = equiper(nu, O.cumul(jeuComplet(r, cas[1], cas[2], 1000 * r + 50 * ci + g, cas[5])), cas[3], cas[4]), adv = perso(cls, MILIEU[r] * mult);
      var graine = 7000 + g + ci * 100 + r, res = g % 2 ? AG.combat.simuler(eq, adv, graine) : AG.combat.simuler(adv, eq, graine);
      if (res.vainqueur === (g % 2 ? 'a' : 'b')) v++;
      n++;
    }
  });
  return v / n;
}
function equivalent(r, cas) {
  var bas = 1, haut = 2.2;
  for (var i = 0; i < 9; i++) { var m = (bas + haut) / 2; if (taux(r, cas, m, 16) > 0.5) bas = m; else haut = m; }
  return Math.round(((bas + haut) / 2 - 1) * 100);
}
/* node tests/objets_combat.js effets : valeur de chaque effet pris seul, à la valeur moyenne tirée pour le rang (en % d'avance de caractéristiques). */
if (process.argv[2] === 'effets') {
  var rangs = [0, 4, 8];
  console.log('Valeur d\'un seul effet (valeur moyenne tirée), en dixièmes de % d\'avance de caractéristiques — rangs ' + rangs.map(function (r) { return RANGS[r]; }).join(', '));
  Object.keys(O.EFFETS).forEach(function (id) {
    var l = (id + '                    ').slice(0, 19);
    rangs.forEach(function (r) {
      var vals = [], slot = O.SLOTS.filter(function (s) { for (var g = 0; g < 400; g++) { var o = O.generer({ rang: r, qualite: 4, slot: s, graine: g }); if (o.effets.some(function (e) { return e.id === id; })) return true; } return false; })[0];
      for (var g = 0; g < 3000 && vals.length < 30; g++) { O.generer({ rang: r, qualite: 4, slot: slot, graine: g }).effets.forEach(function (e) { if (e.id === id) vals.push(e.val); }); }
      var val = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length, bas = 0.97, haut = 1.25;
      for (var i = 0; i < 8; i++) {
        var m = (bas + haut) / 2, v = 0, n = 0;
        Object.keys(AG.combat.CLASSES).forEach(function (cls, ci) {
          for (var k = 0; k < 30; k++) {
            var eq = perso(cls, MILIEU[r]); eq.effets = [{ id: id, val: val }];
            var adv = perso(cls, MILIEU[r] * m), graine = 9000 + k + ci * 100, res = k % 2 ? AG.combat.simuler(eq, adv, graine) : AG.combat.simuler(adv, eq, graine);
            if (res.vainqueur === (k % 2 ? 'a' : 'b')) v++;
            n++;
          }
        });
        if (v / n > 0.5) bas = m; else haut = m;
      }
      l += ('      ' + Math.round(val * 1000) / 1000).slice(-7) + ' →' + ('     ' + Math.round(((bas + haut) / 2 - 1) * 1000)).slice(-4) + '   ';
    });
    console.log(l);
  });
  process.exit(0);
}
var CAS = [['Commun', 0, 0, 1, 1], ['Rare', 1, 0, 1, 1], ['Épique', 2, 0, 1, 1], ['Épique sans effets', 2, 0, 1, 0], ['Légend.', 3, 0, 1, 1], ['Mythique', 4, 0, 1, 1], ['Myth. sans effets', 4, 0, 1, 0], ['Myth. +5', 4, 5, 1, 1], ['Myth. tirage bas', 4, 0, 1, 1, 'bas'], ['Myth. tirage haut', 4, 0, 1, 1, 'haut'], ['Légend. bas', 3, 0, 1, 1, 'bas'], ['Légend. haut', 3, 0, 1, 1, 'haut']];
console.log('Avance de caractéristiques (%) qu\'il faut donner au sosie sans équipement pour équilibrer le duel (6 classes × 16 combats par point).');
console.log('rang  ' + CAS.map(function (c) { return ('          ' + c[0]).slice(-Math.max(10, c[0].length + 2)); }).join(''));
[2, 4, 6, 8].forEach(function (r) {
  console.log((RANGS[r] + '      ').slice(0, 6) + CAS.map(function (cas) { return ('                      ' + equivalent(r, cas)).slice(-Math.max(10, cas[0].length + 2)); }).join(''));
});
var nu = perso('guerrier', 655), ex = equiper(nu, O.cumul(jeuComplet(4, 4, 5, 3)), 1, 1), f = AG.combat.derive(ex), f0 = AG.combat.derive(nu);
console.log('Guerrier S, jeu mythique +5 : vie ' + f0.pvMax + ' → ' + f.pvMax + ', mana ' + f0.manaMax + ' → ' + f.manaMax + ', critique ' + U.dec(f0.critique * 100, 1) + ' → ' + U.dec(f.critique * 100, 1) +
  ' %, esquive ' + U.dec(f0.esquive * 100, 1) + ' → ' + U.dec(f.esquive * 100, 1) + ' %, puissance ' + AG.combat.puissance(nu) + ' → ' + AG.combat.puissance(ex));
console.log('Effets cumulés : ' + ex.effets.map(function (e) { return e.id + ' ' + e.val; }).join(', '));
if (AG.tour) {
  var pb = 0;
  for (var n = 1; n <= 120; n++) {
    var e = AG.tour.etage(n), o = O.butin({ etage: n, boss: e.boss, rang: e.rangRequis, graine: n * 977 });
    if (e.boss && (!o || o.qualite < 1)) pb++;
    if (o && (o.rang !== e.rangRequis || o.niv !== n)) pb++;   // niveau de l'objet = étage
    var b = e.recompense.butin, o2 = O.butin({ etage: n, boss: e.boss, rang: e.rangRequis, graine: n * 977, chance: 1, qualiteMin: b.qualiteMin, qualiteMax: b.qualiteMax });
    if (!o2 || o2.qualite < b.qualiteMin || o2.qualite > b.qualiteMax) pb++;
  }
  console.log('Tour réelle, étages 1 à 120 : rang du butin = rangRequis, niveau d\'objet = étage, boss toujours récompensé (Rare au moins), réglages recompense.butin respectés quand on les passe : ' + (pb ? pb + ' anomalies' : 'oui'));
}
