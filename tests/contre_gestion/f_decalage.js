/* Décalage du rang exigé dans la tour (DECAL_RANG = 8) : cohérence avec le niveau des objets, la boutique, le mystère, les textes. */
'use strict'; var L = require('./charge.js'), AG = L.AG, O = AG.objets, T = AG.tour, R = AG.regles;
console.log('Étage -> rang exigé (tour) ; rang attribué aux objets de ce niveau (O.rangDeNiv) ; ancien découpage 10 par 10');
var lignes = [];
for (var n of [1, 10, 11, 18, 19, 20, 21, 28, 29, 30, 38, 39, 40, 48, 49, 50, 58, 59, 69, 78, 79, 80, 81, 100]) lignes.push('étage ' + n + ' : rang tour ' + AG.RANGS[T.rangRequis(n)] + ' / rang objet ' + AG.RANGS[O.rangDeNiv(n)] + (T.rangRequis(n) !== O.rangDeNiv(n) ? '  <-- écart' : ''));
console.log(lignes.join('\n'));
var ec = 0; for (n = 1; n <= 100; n++) if (T.rangRequis(n) !== O.rangDeNiv(n)) ec++;
console.log('Étages dont le rang exigé diffère du rang des objets de même niveau : ' + ec + ' / 100');
var nb = {}; for (n = 1; n <= 100; n++) { var r = T.rangRequis(n); nb[r] = (nb[r] || 0) + 1; }
console.log('Nombre d\'étages par rang exigé : ' + Object.keys(nb).map(function (k) { return AG.RANGS[k] + ' ' + nb[k]; }).join(', '));
// butin réel par étage : niveau et rang des objets lâchés (300 tirages, hors boss)
console.log('\nButin de la tour (300 tirages, hors boss) : niveau moyen des objets, rang des objets, part portable par un joueur du rang exigé');
[5, 12, 18, 19, 22, 28, 29, 35, 38, 39, 45, 49, 55, 59, 65, 69, 75, 79, 85, 95].forEach(function (n) {
  var lv = [], rg = [], port = 0, N = 300;
  for (var i = 0; i < N; i++) { var o = O.butin({ etage: n, boss: false, rang: T.rangRequis(n), graine: 91 * i + n }); if (!o) continue; lv.push(o.niv); rg.push(o.rang); if (o.rang <= T.rangRequis(n)) port++; }
  var m = function (a) { return a.length ? (a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(1) : '-'; };
  console.log('étage ' + n + ' (rang exigé ' + AG.RANGS[T.rangRequis(n)] + ') : ' + lv.length + ' objets sur ' + N + ' tirages, niveau moyen ' + m(lv) + ' (étage ' + n + '), rang moyen ' + m(rg) + ', portables au rang exigé ' + Math.round(100 * port / Math.max(1, lv.length)) + ' %');
});
// boutique
console.log('\nBoutique : niveau des objets vendus selon le rang du joueur');
for (var rg2 = 0; rg2 <= 8; rg2++) { var b = O.boutique('2026-11-20', rg2, 5), nv = b.map(function (o) { return o.niv; }); console.log('rang ' + AG.RANGS[rg2] + ' : niveaux ' + nv.join(','), '; étages ouverts à ce rang (tour) : jusqu\'à ' + (function () { var m = 0; for (var k = 1; k <= 100; k++) if (T.rangRequis(k) <= rg2) m = k; return m; })()); }
// mystère
var g = L.nouvellePartie({ seed: 1 }), p = g.p; console.log('\nMystère : niveau maximal = min(étage max + 5, 10 × rang + 10)');
[[0, 18], [1, 28], [2, 38], [4, 58], [7, 79]].forEach(function (c) { p.rang = c[0]; p.tour.max = c[1]; console.log('rang ' + AG.RANGS[c[0]] + ', étage ' + c[1] + ' : niveau mystère max ' + R.limitesMystere(p).nivMax); });
// compétences, emplacements
console.log('\nEmplacements de compétences (joueur) : D-C 3, B-A 4, S+ 5. Référence de tour (emplacements(n)) : étage 19-28 → ' + (function () { return 'rang ' + AG.RANGS[T.rangRequis(25)]; })());
