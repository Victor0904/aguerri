/* E : le combo « poser → consommer » de base (compétences 1 et 2) est-il compatible avec un bon réglage ? Même champ que D, compétences imposées. */
'use strict';
var K = require('./lib.js'), fs = require('fs');
var PAIRS = { guerrier: ['brise_garde', 'frappe_lourde'], assassin: ['point_faible', 'estocade'], archer: ['marque_du_chasseur', 'tir_charge'], barde: ['fausse_note', 'crescendo'], mage: ['trait_de_givre', 'lance_de_glace'], paladin: ['jugement', 'chatiment'] };
var cls = process.argv[2], nb = 5, T = 300, A = {};
K.CLASSES.forEach(function (c) { A[c] = JSON.parse(fs.readFileSync(__dirname + '/data/A_' + c + '_' + nb + '_12_300.json')); });
var meta = K.CLASSES.map(function (c) { return K.perso(c, T, K.versMoteur(A[c].cfg)); }), advs = meta.concat(K.champ(T, nb));
var D = JSON.parse(fs.readFileSync(__dirname + '/data/D_' + cls + '_5.json')).res;
var out = { cls: cls, pair: PAIRS[cls], base: D.base.test };
[1].forEach(function (k) {
  // k = 1 : le couple imposé ; k = 2 : le couple imposé + réglage contraint à « tout en auto » (joueur qui ne touche pas aux timers)
  var o = { cls: cls, total: T, nb: nb, pool: K.ids(cls, 12), advs: advs, n: 6, base: 8000, restarts: 3, iters: 1000, force: PAIRS[cls], graine: 300 + k, nVal: 30, baseVal: 800000 };
  var r = K.chercher(o), f = K.finaliser(r, o); out['force' + k] = { cfg: f.c, test: K.evaluer(K.perso(cls, T, K.versMoteur(f.c)), advs, 60, 930000).win };
  if (k === 1) {
    // même couple imposé mais seulement en mode auto (aucun timer) : on part de l'ordre par défaut
    var voisinAuto = function (cf) { return cf; };
  }
});
console.log('E', cls, 'base (D)', K.pc(out.base), 'couple de base imposé', K.pc(out.force1.test), out.force1.cfg.map(function (x) { return x.id + (x.mode === 'timer' ? '[' + x.debut + '/' + x.intervalle + ']' : ''); }).join(', '));
fs.writeFileSync(__dirname + '/data/E_' + cls + '.json', JSON.stringify(out));
