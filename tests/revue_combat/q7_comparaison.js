/* Q7 : comparer deux réglages sur 20 combats : le joueur peut-il départager ? (graines indépendantes ou communes) */
'use strict';
var K = require('./lib.js'), fs = require('fs'), AG = K.AG;
var nb = 5, T = 300, A = {}, B = {};
K.CLASSES.forEach(function (c) { A[c] = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')); B[c] = JSON.parse(fs.readFileSync(__dirname + '/data/B_' + c + '_' + nb + '.json')); });
var opp = K.perso('archer', T, K.versMoteur(A.archer.cfg));
function wins(a, seeds, side) { var w = 0; seeds.forEach(function (s, i) { if ((side + i) % 2 === 0) { if (AG.combat.simuler(a, opp, s, K.SANS).vainqueur === 'a') w++; } else if (AG.combat.simuler(opp, a, s, K.SANS).vainqueur === 'b') w++; }); return w; }
var res = [];
function paire(nom, cfgX, cfgY, cls) {
  var X = K.perso(cls, T, K.versMoteur(cfgX)), Y = K.perso(cls, T, K.versMoteur(cfgY)), big = [], i;
  for (i = 0; i < 2000; i++) big.push(300000 + i);
  var wx = wins(X, big, 0) / 2000, wy = wins(Y, big, 0) / 2000, d = wx - wy;
  var ok = { ind: 0, pair: 0, n: 0 }, tie = { ind: 0, pair: 0 }, rep, N = 20;
  for (rep = 0; rep < 300; rep++) {
    var sx = [], sy = [], k; for (k = 0; k < N; k++) { sx.push(500000 + rep * 100 + k); sy.push(800000 + rep * 100 + k); }
    var dI = wins(X, sx, 0) - wins(Y, sy, 0), dP = wins(X, sx, 0) - wins(Y, sx, 0);
    if (Math.abs(d) >= 0.02) { ok.n++; if (dI * d > 0) ok.ind++; else if (dI === 0) tie.ind++; if (dP * d > 0) ok.pair++; else if (dP === 0) tie.pair++; }
  }
  res.push({ nom: nom, wx: wx, wy: wy, d: d, ind: ok.ind / ok.n, pair: ok.pair / ok.n, tieInd: tie.ind / ok.n, tiePair: tie.pair / ok.n });
  console.log(nom.padEnd(26), 'X ' + K.pc(wx, 0) + ' % / Y ' + K.pc(wy, 0) + ' % (écart réel ' + K.pc(d, 1) + ' pts) ; verdict correct sur 20 combats : graines indépendantes ' + K.pc(ok.ind / ok.n, 0) + ' % (égalité ' + K.pc(tie.ind / ok.n, 0) + ' %), mêmes graines ' + K.pc(ok.pair / ok.n, 0) + ' % (égalité ' + K.pc(tie.pair / ok.n, 0) + ' %)');
}
K.CLASSES.forEach(function (c) {
  paire(c + ' réglé contre défaut', A[c].cfg, K.depuisMoteur(K.defaut(c, nb)), c);
  paire(c + ' B contre A', B[c].cfg, A[c].cfg, c);
  var alt = A[c].top[3]; if (alt) paire(c + ' A contre variante', A[c].cfg, alt, c);
});
fs.writeFileSync(__dirname + '/data/Q7.json', JSON.stringify(res));
