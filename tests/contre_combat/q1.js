/* Q1 : le réglage compte-t-il ? défaut / mauvais / meilleur trouvé, validés sur graines (7 000 000+) et adversaires non vus. node q1.js */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var N_VAL = 100, BASE = 7000000, out = [];
var CL = K.CLASSES;
function p(cls, total, cfg, niv) { return K.perso(cls, total, K.vm(cfg, niv)); }
CL.forEach(function (cls) {
  [3, 4, 5].forEach(function (nb) {
    [1, 10].forEach(function (niv) {
      var A; try { A = K.lire('A_' + cls + '_' + nb + '_' + niv); } catch (e) { return; }
      var total = A.total, F = K.champ(total, nb, niv), U = K.champInconnu(total, nb, niv);
      var d = K.defCfg(cls, nb), r = { cls: cls, nb: nb, niv: niv };
      var ed = K.evaluer(p(cls, total, d, niv), F, N_VAL, BASE), ea = K.evaluer(p(cls, total, A.cfg, niv), F, N_VAL, BASE);
      var edU = K.evaluer(p(cls, total, d, niv), U, N_VAL, BASE + 5000), eaU = K.evaluer(p(cls, total, A.cfg, niv), U, N_VAL, BASE + 5000);
      r.def = ed.win; r.A = ea.win; r.defU = edU.win; r.AU = eaU.win; r.nF = ed.n; r.nU = edU.n; r.durA = ea.dur; r.tempsA = ea.temps;
      if (A.cfgSansCond) { var es = K.evaluer(p(cls, total, A.cfgSansCond, niv), F, N_VAL, BASE), esU = K.evaluer(p(cls, total, A.cfgSansCond, niv), U, N_VAL, BASE + 5000); r.Asc = es.win; r.AscU = esU.win; }
      r.mauvais = {};
      var m = K.mauvais(cls, nb);
      Object.keys(m).forEach(function (k) { r.mauvais[k] = K.evaluer(p(cls, total, m[k], niv), F, 50, BASE + 9000).win; });
      // équivalent en caractéristiques : le réglé à total*m contre le champ des défauts à total
      var grid = [0.80, 0.85, 0.90, 0.95, 1.0], pts = [];
      grid.forEach(function (g) { pts.push([g, K.evaluer(p(cls, total * g, A.cfg, niv), F, N_VAL, BASE + 20000).win]); });
      // interpolation du multiplicateur où le taux = taux du défaut (à 1,0)
      var cible = ed.win, mm = null, i;
      for (i = 0; i < pts.length - 1; i++) if ((pts[i][1] - cible) * (pts[i + 1][1] - cible) <= 0 && pts[i + 1][1] !== pts[i][1]) { mm = pts[i][0] + (cible - pts[i][1]) / (pts[i + 1][1] - pts[i][1]) * (pts[i + 1][0] - pts[i][0]); break; }
      if (mm == null) mm = pts[0][1] >= cible ? 0.8 : 1.0;
      r.r50 = mm; r.grid = pts; r.cfgA = K.cle(A.cfg);
      out.push(r);
      console.log(cls, nb, 'niv', niv, 'déf', K.pc(r.def), 'A', K.pc(r.A), '| inconnu déf', K.pc(r.defU), 'A', K.pc(r.AU), '| sans cond', r.Asc != null ? K.pc(r.Asc) : '-', '| r50', mm.toFixed(3), '| mauvais', Object.keys(r.mauvais).map(function (k) { return k.slice(0, 6) + ' ' + K.pc(r.mauvais[k], 0); }).join(', '));
    });
  });
});
K.ecrire('Q1', out);
