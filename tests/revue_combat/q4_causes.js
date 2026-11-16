/* Q4 (suite) : à duel serré, qu'est-ce qui fait gagner ? critiques, esquives, forme du jour. node q4_causes.js */
'use strict';
var K = require('./lib.js'), AG = K.AG, fs = require('fs');
var out = [];
[['guerrier', 'mage'], ['archer', 'barde'], ['assassin', 'paladin']].forEach(function (pr) {
  var a = K.perso(pr[0], 300, K.defaut(pr[0], 4)), b = K.perso(pr[1], 300, K.defaut(pr[1], 4)), N = 1500, rows = [], i, r;
  for (i = 0; i < N; i++) {
    r = AG.combat.simuler(a, b, 20000 + i);
    var ca = 0, cb = 0, ea = 0, eb = 0, fa = 0, fb = 0, g = 0;
    r.evts.forEach(function (e) {
      if (e.crit && e.src === 'a') ca++; if (e.crit && e.src === 'b') cb++;
      if (e.type === 'esquive' && e.src === 'a') ea++; if (e.type === 'esquive' && e.src === 'b') eb++;   // esquives faites par a / par b
      if (/grande forme/.test(e.txt || '')) { if (e.src === 'a') fa = 1; else fb = 1; }
    });
    rows.push({ w: r.vainqueur === 'a' ? 1 : 0, dc: ca - cb, de: eb - ea, df: fa - fb, dur: r.duree });   // de > 0 : b a esquivé plus souvent que a ... on veut « avantage de a » = esquives de a - esquives de b
    rows[rows.length - 1].de = ea - eb;
  }
  function corr(k) { var m = rows.reduce(function (s, x) { return s + x[k]; }, 0) / N, mw = rows.reduce(function (s, x) { return s + x.w; }, 0) / N, c = 0, vx = 0, vw = 0; rows.forEach(function (x) { c += (x[k] - m) * (x.w - mw); vx += (x[k] - m) * (x[k] - m); vw += (x.w - mw) * (x.w - mw); }); return c / Math.sqrt(vx * vw); }
  function parTranche(k) { var pos = rows.filter(function (x) { return x[k] > 0; }), neg = rows.filter(function (x) { return x[k] < 0; }), nul = rows.filter(function (x) { return x[k] === 0; }); var f = function (l) { return l.length ? l.reduce(function (s, x) { return s + x.w; }, 0) / l.length : NaN; }; return { pos: f(pos), npos: pos.length, nul: f(nul), nnul: nul.length, neg: f(neg), nneg: neg.length }; }
  var o = { duel: pr.join('/'), p: rows.reduce(function (s, x) { return s + x.w; }, 0) / N, rc: corr('dc'), re: corr('de'), rf: corr('df'), c: parTranche('dc'), e: parTranche('de'), f: parTranche('df') };
  out.push(o);
  console.log(o.duel, 'victoire A', K.pc(o.p, 0) + ' %', '| corrélation victoire/avantage de critiques ' + o.rc.toFixed(2), ', d\'esquives ' + o.re.toFixed(2), ', de forme du jour ' + o.rf.toFixed(2));
  console.log('   A gagne ' + K.pc(o.c.pos, 0) + ' % quand il a plus de critiques (n=' + o.c.npos + '), ' + K.pc(o.c.neg, 0) + ' % quand il en a moins (n=' + o.c.nneg + '), ' + K.pc(o.c.nul, 0) + ' % à égalité (n=' + o.c.nnul + ')');
  console.log('   A gagne ' + K.pc(o.e.pos, 0) + ' % quand il esquive plus (n=' + o.e.npos + '), ' + K.pc(o.e.neg, 0) + ' % quand il esquive moins (n=' + o.e.nneg + ')');
});
fs.writeFileSync(__dirname + '/data/Q4causes.json', JSON.stringify(out));
