/* Q3 : diversité. node q3.js inv | ablate <nb> */
'use strict';
var K = require('./lib.js'), AG = K.AG, CL = K.CLASSES, fs = require('fs'), L = K.L;
var mode = process.argv[2], BASE = 7100000;
function ids(cfg) { return cfg.map(function (x) { return x.id; }); }
function jac(a, b) { var i = a.filter(function (x) { return b.indexOf(x) >= 0; }).length; return i / (a.length + b.length - i); }
if (mode === 'inv') {
  var out = { parClasse: {}, tous: {}, conds: { total: 0, avec: 0, types: {} }, jaccard: [], configs: [] };
  CL.forEach(function (cls) {
    var freq = {}, nCfg = 0;
    function add(cfg, tag) { nCfg++; out.configs.push({ cls: cls, tag: tag, cfg: K.cle(cfg) }); ids(cfg).forEach(function (id) { freq[id] = (freq[id] || 0) + 1; });
      cfg.forEach(function (x) { out.conds.total++; if (x.cond) { out.conds.avec++; var k = x.cond.t + (x.cond.v != null ? ':' + x.cond.v : ''); out.conds.types[k] = (out.conds.types[k] || 0) + 1; } }); }
    [3, 4, 5].forEach(function (nb) { [1, 10].forEach(function (niv) {
      var A = K.lire('A_' + cls + '_' + nb + '_' + niv); add(A.cfg, 'A' + nb + '/' + niv); (A.autres || []).forEach(function (c) { add(c, 'A2-' + nb + '/' + niv); });
      if (A.autres && A.autres[0]) out.jaccard.push({ cls: cls, nb: nb, niv: niv, j: jac(ids(A.cfg), ids(A.autres[0])) });
      try { add(K.lire('B_' + cls + '_' + nb + '_' + niv).cfg, 'B' + nb + '/' + niv); } catch (e) {}
    }); });
    out.parClasse[cls] = { nCfg: nCfg, freq: freq };
    AG.competences.deClasse(cls).forEach(function (d) { out.tous[d.id] = freq[d.id] || 0; });
  });
  out.nUtilisees = Object.keys(out.tous).filter(function (k) { return out.tous[k] > 0; }).length;
  out.jamais = Object.keys(out.tous).filter(function (k) { return !out.tous[k]; });
  // combien d'ensembles de compétences distincts parmi les meilleurs de chaque recherche, par classe et nb
  fs.writeFileSync(__dirname + '/data/Q3_inv.json', JSON.stringify(out));
  console.log('utilisées', out.nUtilisees, '/72 ; jamais :', out.jamais.join(', '));
  CL.forEach(function (c) { var f = out.parClasse[c].freq, n = out.parClasse[c].nCfg; console.log(c, n, 'configs ;', Object.keys(f).sort(function (a, b) { return f[b] - f[a]; }).map(function (k) { return k + ' ' + f[k]; }).join(', ')); });
  console.log('conditions : ', out.conds.avec, '/', out.conds.total, JSON.stringify(out.conds.types));
  console.log('Jaccard moyen entre deux recherches indépendantes', (out.jaccard.reduce(function (s, x) { return s + x.j; }, 0) / out.jaccard.length).toFixed(2));
}
if (mode === 'ablate') {
  var nb = +process.argv[3], res = [], total = 300;
  CL.forEach(function (cls) {
    var A = K.lire('A_' + cls + '_' + nb + '_1'), F = K.champ(total, nb, 1), U = K.champInconnu(total, nb, 1);
    var base = K.evaluer(K.perso(cls, total, K.vm(A.cfg, 1)), F, 100, BASE).win, baseU = K.evaluer(K.perso(cls, total, K.vm(A.cfg, 1)), U, 100, BASE + 5000).win;
    // sans conditions : mêmes compétences, conditions retirées
    var nu = K.copie(A.cfg).map(function (x) { x.cond = null; return x; }), wNu = K.evaluer(K.perso(cls, total, K.vm(nu, 1)), F, 100, BASE).win;
    var r0 = { cls: cls, nb: nb, base: base, baseU: baseU, sansCondRetirees: wNu, cfg: K.cle(A.cfg), skills: [] };
    A.cfg.forEach(function (x) {
      var pool = AG.competences.deClasse(cls).map(function (d) { return d.id; }).filter(function (id) { return id !== x.id; }), repl = pool.filter(function (id) { return A.cfg.every(function (y) { return y.id !== id; }); })[0];
      var dep = K.copie(A.cfg).map(function (y) { return y.id === x.id ? { id: repl, mode: 'auto', debut: 0, intervalle: 0, cond: null } : y; });
      var r = K.chercher({ cls: cls, nb: nb, total: total, niv: 1, advs: F, evals: 1800, restarts: 2, depart: [dep, K.defCfg(cls, nb).filter(function (y) { return y.id !== x.id; }).concat([{ id: repl, mode: 'auto', debut: 0, intervalle: 0, cond: null }]).slice(0, nb)], interdit: [x.id], graine: 4100 + nb, base: 1000, baseSel: 520000, nSel: 40 });
      var w = K.evaluer(K.perso(cls, total, K.vm(r.cfg, 1)), F, 100, BASE).win, wu = K.evaluer(K.perso(cls, total, K.vm(r.cfg, 1)), U, 100, BASE + 5000).win;
      r0.skills.push({ id: x.id, sans: w, sansU: wu, perte: base - w, perteU: baseU - wu });
    });
    res.push(r0);
    console.log(cls, nb, 'base', K.pc(base), 'sans conds', K.pc(wNu), '|', r0.skills.map(function (s) { return s.id + ' ' + (100 * s.perte).toFixed(0) + '/' + (100 * s.perteU).toFixed(0); }).join(', '));
  });
  fs.writeFileSync(__dirname + '/data/Q3_ablate_' + nb + '.json', JSON.stringify(res));
}
