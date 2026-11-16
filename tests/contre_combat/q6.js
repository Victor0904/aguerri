/* Q6 : la tour. node q6.js [bosses|ordinaires|conseils] */
'use strict';
var K = require('./lib.js'), AG = K.AG, CL = K.CLASSES, fs = require('fs');
var mode = process.argv[2] || 'tout', NEW = 9600000, out = {};
var stub = { cls: null, cfg: null };
AG.perso = function () { return { cls: stub.cls, comps: { equipees: stub.cfg } }; };
AG.regles = { validerComps: function (p, l) { return l; } };
function ref(cls, n, comps, mult) { var r = AG.tour.reference(cls, n); r.nom = 'Ysolde'; if (comps) r.competences = comps; if (mult) Object.keys(r.stats).forEach(function (k) { r.stats[k] *= mult; }); return r; }
function win(a, b, n, base) { var w = 0, i; for (i = 0; i < n; i++) if (AG.combat.simuler(a, b, base + i * 31, K.SANS).vainqueur === 'a') w++; return w / n; }
function dec(n) { return Math.floor((n - 1) / 10); }
if (mode === 'bosses' || mode === 'tout') {
  out.boss = [];
  CL.forEach(function (cls, ci) {
    for (var n = 10; n <= 100; n += 10) {
      var nb = AG.tour.emplacements(n), a = ref(cls, n), b = AG.tour.etage(n).combattant, o = { cls: cls, n: n, nb: nb };
      o.def = win(a, b, 300, NEW + n * 1000);
      o.plus10 = win(ref(cls, n, null, 1.1), b, 300, NEW + n * 1000);
      o.inverse = win(ref(cls, n, K.vm(K.defCfg(cls, nb).reverse(), 1)), b, 300, NEW + n * 1000);
      var mk = function (cfg) { return ref(cls, n, K.vm(cfg, 1)); };
      var r = K.chercher({ cls: cls, nb: nb, advs: [b], mk: mk, unCote: true, evals: 1500, restarts: 2, nTrain: 24, depart: [K.defCfg(cls, nb)], graine: 900 + n + ci, base: 71000, baseSel: 610000, nSel: 60 });
      o.regle = win(mk(r.cfg), b, 300, NEW + n * 1000); o.cfg = K.cle(r.cfg);
      // 'minuteurs décalés' : robustesse du réglage trouvé (+1 s sur tous les timers)
      var dec1 = K.copie(r.cfg).map(function (x) { if (x.mode === 'timer') x.debut += 1; return x; });
      o.regleDecale = win(mk(dec1), b, 300, NEW + n * 1000);
      out.boss.push(o);
      console.log(cls, n, 'défaut', K.pc(o.def, 0), 'inversé', K.pc(o.inverse, 0), '+10%', K.pc(o.plus10, 0), 'réglé', K.pc(o.regle, 0), 'décalé', K.pc(o.regleDecale, 0));
    }
  });
}
if (mode === 'conseils' || mode === 'tout') {
  out.conseils = [];
  CL.forEach(function (cls) {
    for (var n = 10; n <= 100; n += 10) {
      var nb = AG.tour.emplacements(n), cfg = AG.competences.configParDefaut(cls, nb).map(function (x) { return { id: x.id, niv: 1, mode: 'auto', prio: x.prio }; }), b = AG.tour.etage(n).combattant;
      stub.cls = cls; stub.cfg = cfg;
      var shown = AG.tour.etage(n).conseil, ls = AG.tour.conseilsDe(n), entry = null;
      ls.liste.forEach(function (e) { if (!entry && e.texte === shown) entry = e; });
      var o = { cls: cls, n: n, texte: shown, neutre: !entry, cle: entry && entry.cle };
      var a0 = ref(cls, n), w0 = win(a0, b, 400, NEW + n * 1000 + 500000);
      o.w0 = w0;
      if (entry) {
        var g = AG.tour.appliquerGestes(cfg, entry.ops), a1 = ref(cls, n, g.cfg.map(function (x) { var q = { id: x.id, niv: 1, mode: x.mode }; if (x.mode === 'timer') { q.debut = x.debut; q.intervalle = x.intervalle; } else { q.prio = x.prio; if (x.cond) q.cond = x.cond; } return q; }));
        o.applique = g.applique; o.w1 = win(a1, b, 400, NEW + n * 1000 + 500000);
      } else { o.applique = 0; o.w1 = w0; }
      o.d = o.w1 - o.w0; out.conseils.push(o);
      console.log(cls, n, entry ? entry.cle : 'neutre', 'applique', o.applique, K.pc(w0, 0), '->', K.pc(o.w1, 0), '|', shown.slice(0, 80));
    }
  });
}
if (mode === 'ordinaires' || mode === 'tout') {
  out.ordinaires = {};
  CL.forEach(function (cls) {
    var par = []; for (var d = 0; d < 11; d++) par.push([0, 0]);
    for (var n = 1; n <= 100; n++) {
      var b = AG.tour.etage(n).combattant, a = ref(cls, n), w = win(a, b, 40, NEW + n * 777), k = Math.min(10, dec(n)); if (n % 10 === 0) continue;
      par[k][0] += w; par[k][1]++;
    }
    out.ordinaires[cls] = par.slice(0, 10).map(function (x) { return x[1] ? x[0] / x[1] : null; });
    console.log(cls, out.ordinaires[cls].map(function (x) { return K.pc(x, 0); }).join(' '));
  });
}
fs.writeFileSync(__dirname + '/data/Q6_' + mode + '.json', JSON.stringify(out));
