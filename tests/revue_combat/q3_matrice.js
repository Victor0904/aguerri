/* Q3 : matrices de duels avec réglage par défaut puis réglage trouvé (A = contre défauts ; B = réponse au méta). node q3_matrice.js */
'use strict';
var K = require('./lib.js'), fs = require('fs');
function dueln(a, b, n, base) { var v = 0, i; for (i = 0; i < n; i++) { if (K.AG.combat.simuler(a, b, base + i, K.SANS).vainqueur === 'a') v++; if (K.AG.combat.simuler(b, a, base + 7919 + i, K.SANS).vainqueur === 'b') v++; } return v / (2 * n); }
var out = {};
function mat(label, mk, T, n) {
  var P = K.CLASSES.map(mk), M = [], i, j, w, ratio = 0, mx = 0, quel = '';
  for (i = 0; i < 6; i++) { M.push([]); M[i][i] = 0.5; }
  for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) { w = dueln(P[i], P[j], n, 31000 + i * 100 + j); M[i][j] = w; M[j][i] = 1 - w; if (Math.max(w, 1 - w) > mx) { mx = Math.max(w, 1 - w); quel = w > 0.5 ? K.CLASSES[i] + '>' + K.CLASSES[j] : K.CLASSES[j] + '>' + K.CLASSES[i]; } }
  var moy = M.map(function (l, i) { var s = 0; l.forEach(function (x, j) { if (j !== i) s += x; }); return s / 5; });
  var nsens = 0; for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) if (Math.max(M[i][j], M[j][i]) >= 0.8) nsens++;
  var n70 = 0; for (i = 0; i < 6; i++) for (j = i + 1; j < 6; j++) if (Math.max(M[i][j], M[j][i]) >= 0.7) n70++;
  console.log('\n== ' + label + ' (total ' + T + ') — global ' + moy.map(function (x) { return K.pc(x, 0); }).join('/') + ' ; pire duel ' + quel + ' ' + K.pc(mx) + ' ; duels ≥70 % : ' + n70 + '/15, ≥80 % : ' + nsens + '/15');
  console.log('            ' + K.CLASSES.map(function (c) { return c.slice(0, 5).padStart(6); }).join(''));
  M.forEach(function (l, i) { console.log(K.CLASSES[i].padEnd(10) + '  ' + l.map(function (x, j) { return i === j ? '    –.' : K.pc(x, 0).padStart(5) + ' '; }).join('')); });
  out[label + '@' + T] = { M: M, moy: moy, pire: mx, quel: quel, n70: n70, n80: nsens };
}
[3, 4, 5].forEach(function (nb) {
  var A = {}, B = {};
  K.CLASSES.forEach(function (c) { A[c] = K.versMoteur(JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')).cfg); var f = __dirname + '/data/B_' + c + '_' + nb + '.json'; if (fs.existsSync(f)) B[c] = K.versMoteur(JSON.parse(fs.readFileSync(f)).cfg); });
  [300, 1000].forEach(function (T) {
    mat('défaut ' + nb + ' empl.', function (c) { return K.perso(c, T, K.defaut(c, nb)); }, T, 150);
    mat('réglé A ' + nb + ' empl.', function (c) { return K.perso(c, T, A[c]); }, T, 150);
    if (Object.keys(B).length === 6) mat('réglé B (méta) ' + nb + ' empl.', function (c) { return K.perso(c, T, B[c]); }, T, 150);
  });
});
fs.writeFileSync(__dirname + '/data/Q3.json', JSON.stringify(out));
