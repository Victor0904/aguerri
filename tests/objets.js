/* Essais de src/objets.js : node tests/objets.js [tout|contrat|puissance|prix|butin|boutique|noms|textes|exemples|tirages|prerequis|anciens|accords]
   Vérifie le contrat de DEV.md (section 6), l'échelle de puissance, l'économie, les tirages et les noms. */
'use strict';
var path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'src', 'base.js'));
// Aucune source d'aléa ou d'horloge cachée : tout appel plante.
Math.random = function () { throw new Error('Math.random interdit'); };
Date.now = function () { throw new Error('Date.now interdit'); };
require(path.join(__dirname, '..', 'src', 'objets.js'));

var AG = global.AG, O = AG.objets, U = AG.util;
var quoi = process.argv[2] || 'tout', echecs = [];
function veut(s) { return quoi === 'tout' || quoi === s; }
function verifier(cond, msg) { if (!cond) { echecs.push(msg); console.log('  ÉCHEC : ' + msg); } }
function titre(t) { console.log('\n=== ' + t + ' ==='); }
function col(s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; }
function colG(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }

var RANGS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'];
var MILIEU = [60, 135, 255, 430, 655, 930, 1255, 1630, 2055];            // milieux des fourchettes de DEV.md (SSSS+ : 1830–2280)
var CIBLES = [8, 12, 16, 21, 25], CIBLE_FORGE = 30;
var SLOTS = ['arme', 'casque', 'armure', 'gants', 'bottes', 'anneau', 'amulette'];
var STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];
var MINEURS = ['vol_vie', 'epines', 'mana_plus', 'regen_pv', 'critique_plus', 'esquive_plus', 'hate'];
var MAJEURS = ['premiere_gratuite', 'degats_marque', 'degats_gele', 'degats_brise', 'degats_enflamme', 'second_souffle', 'ouverture', 'recharge_moins', 'bouclier_initial'];
var NB_BONUS = [1, 2, 2, 3, 3];
var NIV_RANG = function (r) { return r * 10 + 1 + (r === 8 ? 0 : 0); };   // premier niveau du rang
function victoire(rang) { return 53 + 60 * rang; }                       // 20 + 6 × étage au milieu du rang
function somme(o) { var b = O.bonus(o), t = 0; for (var k in b) t += b[k]; return t; }

// ---------------------------------------------------------------- contrat
if (veut('contrat')) {
  titre('Contrat');
  verifier(JSON.stringify(O.SLOTS) === JSON.stringify(SLOTS), 'SLOTS');
  SLOTS.forEach(function (s) { verifier(typeof O.NOMS_SLOT[s] === 'string', 'NOMS_SLOT.' + s); });
  STATS.forEach(function (s) { verifier(typeof O.NOMS_STAT[s] === 'string', 'NOMS_STAT.' + s); });
  verifier(O.QUALITES.length === 5 && O.QUALITES.every(function (q) { return q.nom && /^#[0-9A-F]{6}$/i.test(q.couleur); }), 'QUALITES');
  verifier(O.NIV_MAX === 5, 'NIV_MAX');
  ['generer', 'bonus', 'cumul', 'lignes', 'texteEffet', 'prixVente', 'coutForge', 'forger', 'butin', 'boutique', 'icone', 'valeur', 'peutPorter', 'detail', 'completer', 'texteRequis'].forEach(function (f) { verifier(typeof O[f] === 'function', 'fonction ' + f); });

  var n = 0, vus = {}, effetsVus = {}, ids = {}, collisions = 0, nbVus = {};
  for (var r = 0; r <= 8; r++) for (var q = 0; q <= 4; q++) SLOTS.forEach(function (slot) {
    for (var g = 1; g <= 60; g++) {
      var graine = U.hash(r + '/' + q + '/' + slot + '/' + g), o = O.generer({ rang: r, qualite: q, slot: slot, graine: graine }), o2 = O.generer({ rang: r, qualite: q, slot: slot, graine: graine });
      n++;
      verifier(JSON.stringify(o) === JSON.stringify(o2), 'même graine, objets différents : ' + graine);
      verifier(/^o_[0-9a-z]+$/.test(o.id) && typeof o.nom === 'string' && o.nom.length > 3, 'id ou nom : ' + JSON.stringify(o));
      verifier(o.slot === slot && o.qualite === q && o.rang === r && o.forge === 0 && o.niv >= r * 10 + 1 && o.niv <= (r === 8 ? 90 : r * 10 + 10) && O.TYPES[o.type] && O.TYPES[o.type].slot === slot, 'champs : ' + JSON.stringify(o));
      verifier(o.tirage >= 0 && o.tirage <= 100 && Number.isInteger(o.tirage), 'tirage : ' + JSON.stringify(o));
      var cles = Object.keys(o.bonus);
      verifier(cles.length >= Math.max(1, NB_BONUS[q] - (q ? 1 : 0)) && cles.length <= NB_BONUS[q] + 1, 'nombre de bonus : ' + JSON.stringify(o));
      nbVus[cles.length - NB_BONUS[q]] = (nbVus[cles.length - NB_BONUS[q]] || 0) + 1;
      cles.forEach(function (k) { verifier(STATS.indexOf(k) >= 0 && Number.isInteger(o.bonus[k]) && o.bonus[k] >= 1, 'bonus invalide : ' + JSON.stringify(o)); });
      verifier(o.bonus[cles[0]] >= o.bonus[cles[cles.length - 1]], 'bonus principal plus faible : ' + JSON.stringify(o));
      var types = o.effets.map(function (e) { return MAJEURS.indexOf(e.id) >= 0 ? 'M' : MINEURS.indexOf(e.id) >= 0 ? 'm' : '?'; }).join('');
      verifier(types === ['', '', 'm', 'M', 'Mm'][q], 'effets de la qualité ' + q + ' : ' + JSON.stringify(o.effets));
      o.effets.forEach(function (e) { effetsVus[e.id] = 1; verifier(typeof e.val === 'number' && e.val > 0, 'valeur d\'effet : ' + JSON.stringify(e)); });
      verifier(Number.isInteger(o.prix) && o.prix > 0, 'prix : ' + o.prix);
      verifier(O.lignes(o, { court: true }).length === cles.length + o.effets.length, 'lignes courtes');
      verifier(O.lignes(o).length === cles.length + o.effets.length + (Object.keys(o.requis).length ? 1 : 0) + 1 && /^Tirage \d+ %$/.test(O.lignes(o).slice(-1)[0]), 'lignes');
      cles.forEach(function (k) { verifier(o.plage[k] && o.plage[k][0] <= o.bonus[k] && o.bonus[k] <= o.plage[k][1], 'valeur hors fourchette : ' + JSON.stringify(o)); });
      o.effets.forEach(function (e) { verifier(e.min <= e.val + 1e-9 && e.val <= e.max + 1e-9, 'effet hors fourchette : ' + JSON.stringify(e)); });
      if (ids[o.id]) collisions++; ids[o.id] = 1;
      vus[q + slot] = 1;
    }
  });
  console.log('Variation du nombre de bonus (écart au nombre de base : nombre d\'objets) : ' + JSON.stringify(nbVus));
  console.log(n + ' objets générés deux fois (rangs 0–8 × qualités 0–4 × 7 emplacements × 60 graines) : identiques, conformes.');
  verifier(MINEURS.concat(MAJEURS).every(function (id) { return effetsVus[id]; }), 'effets jamais tirés : ' + MINEURS.concat(MAJEURS).filter(function (id) { return !effetsVus[id]; }));
  verifier(Object.keys(effetsVus).length === 16, 'identifiants d\'effets hors de DEV.md');
  console.log('Effets tirés : ' + Object.keys(effetsVus).length + ' / 16 (tous ceux de DEV.md, aucun autre). Collisions d\'id : ' + collisions + ' sur ' + n + '.');

  // tirage libre, entrées douteuses
  var libres = [0, 0, 0, 0, 0], slotsLibres = {};
  for (var i = 0; i < 20000; i++) { var l = O.generer({ rang: i % 9, graine: i }); libres[l.qualite]++; slotsLibres[l.slot] = (slotsLibres[l.slot] || 0) + 1; }
  console.log('generer sans qualité ni emplacement (20 000) : ' + libres.map(function (x, k) { return O.QUALITES[k].nom + ' ' + U.dec(x / 200, 1) + ' %'; }).join(', '));
  verifier(Object.keys(slotsLibres).length === 7, 'emplacements du tirage libre');
  [{}, { rang: 99 }, { rang: -3, qualite: 12 }, { rang: '2', slot: 'chapeau', graine: 'texte' }, { rang: 4, graine: -5 }, undefined].forEach(function (a) {
    try { var x = O.generer(a); verifier(x && x.rang >= 0 && x.rang <= 8 && x.qualite >= 0 && x.qualite <= 4 && SLOTS.indexOf(x.slot) >= 0, 'entrée douteuse : ' + JSON.stringify(a)); }
    catch (e) { verifier(false, 'generer plante sur ' + JSON.stringify(a) + ' : ' + e.message); }
  });
  var a = O.generer({ rang: 3, graine: 77 }), b = O.generer({ rang: 3, graine: 77, qualite: a.qualite, slot: a.slot });
  verifier(JSON.stringify(a) === JSON.stringify(b), 'imposer la qualité et l\'emplacement tirés change l\'objet');

  // forge
  var pb = 0;
  for (r = 0; r <= 8; r++) for (q = 0; q <= 4; q++) for (g = 0; g < 40; g++) {
    var f = O.generer({ rang: r, qualite: q, graine: 5000 + r * 1000 + q * 100 + g }), avant = O.bonus(f), sAvant = somme(f), effAvant = JSON.stringify(f.effets), cPrec = 0;
    for (var niv = 0; niv < 5; niv++) {
      var c = O.coutForge(f); if (!(Number.isInteger(c) && c > cPrec)) pb++;
      cPrec = c; var ret = O.forger(f), apres = O.bonus(f), sApres = somme(f);
      if (ret !== f || f.forge !== niv + 1 || !(sApres > sAvant) || JSON.stringify(f.effets) !== effAvant) pb++;
      for (var k in avant) if (apres[k] < avant[k]) pb++;
      avant = apres; sAvant = sApres;
    }
    if (O.coutForge(f) !== null || O.forger(f).forge !== 5) pb++;
  }
  verifier(pb === 0, 'forge : ' + pb + ' anomalies');
  console.log('Forge : 1 800 objets montés au niveau 5, chaque niveau ajoute au moins 1 point, ne retire rien, ne touche pas aux effets ; coût croissant ; null au niveau 5.');
  var cq = [0, 1, 2, 3, 4].map(function (q) { return O.coutForge(O.generer({ rang: 4, qualite: q, slot: 'casque', graine: 9 })); });
  var cr = RANGS.map(function (_, r) { return O.coutForge(O.generer({ rang: r, qualite: 1, slot: 'casque', graine: 9 })); });
  verifier(cq.every(function (x, i) { return !i || x > cq[i - 1]; }) && cr.every(function (x, i) { return !i || x > cr[i - 1]; }), 'coût de forge non croissant avec la qualité ou le rang');

  // cumul
  var jeu = SLOTS.map(function (s, i) { var x = O.generer({ rang: 5, qualite: 4, slot: s, graine: 300 + i }); if (i < 3) O.forger(x); return x; }), cu = O.cumul(jeu.concat([null])), tot = 0, att = 0, parId = {};
  STATS.forEach(function (s) { verifier(Number.isInteger(cu.bonus[s]), 'cumul.bonus.' + s); tot += cu.bonus[s]; });
  jeu.forEach(function (x) { att += somme(x); x.effets.forEach(function (e) { parId[e.id] = (parId[e.id] || 0) + e.val; }); });
  verifier(tot === att, 'cumul des bonus : ' + tot + ' au lieu de ' + att);
  verifier(cu.effets.length === Object.keys(parId).length && cu.effets.every(function (e) { return Math.abs(e.val - parId[e.id]) < 1e-6; }), 'cumul des effets');
  verifier(JSON.stringify(O.cumul([])) === JSON.stringify({ bonus: { force: 0, precision: 0, intelligence: 0, reflexes: 0, endurance: 0, memoire: 0 }, effets: [] }), 'cumul vide');
  console.log('Cumul d\'un jeu mythique SS : ' + JSON.stringify(cu.bonus) + ' ; ' + cu.effets.length + ' effets distincts pour 14 portés.');

  // icônes
  SLOTS.forEach(function (s) {
    var svg = O.icone(s);
    verifier(typeof svg === 'string' && /^<svg /.test(svg) && /viewBox="0 0 24 24"/.test(svg) && /stroke="currentColor"/.test(svg) && /fill="none"/.test(svg) && /stroke-width="2"/.test(svg) && /<\/svg>$/.test(svg), 'icône ' + s);
  });
  verifier(new Set(SLOTS.map(O.icone)).size === 7, 'icônes identiques');

  // couleurs : contraste sur fond sombre et sur parchemin
  var lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  var lum = function (h) { return 0.2126 * lin(parseInt(h.slice(1, 3), 16)) + 0.7152 * lin(parseInt(h.slice(3, 5), 16)) + 0.0722 * lin(parseInt(h.slice(5, 7), 16)); };
  var contraste = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  console.log('Contraste des couleurs de qualité (nuit #17121C / pierre #2B2226 / parchemin #EAD4A8) :');
  O.QUALITES.forEach(function (ql) {
    var cs = ['#17121C', '#2B2226', '#EAD4A8'].map(function (f) { return contraste(ql.couleur, f); });
    console.log('  ' + colG(ql.nom, 11) + ql.couleur + '  ' + cs.map(function (x) { return U.dec(x, 2); }).join(' / '));
    verifier(cs.every(function (x) { return x >= 3; }), 'contraste insuffisant pour ' + ql.nom);
  });
}

// ---------------------------------------------------------------- puissance
if (veut('puissance')) {
  titre('Puissance d\'un jeu complet de 7 objets, en % du milieu de la fourchette du rang (moyenne de 400 jeux)');
  console.log(colG('rang', 7) + col('milieu', 7) + O.QUALITES.map(function (q) { return col(q.nom, 12); }).join('') + col('Mythique +5', 13));
  console.log(colG('cible', 14) + CIBLES.map(function (c) { return col(c + ' %', 12); }).join('') + col(CIBLE_FORGE + ' %', 13));
  var hors = [];
  for (var r = 0; r <= 8; r++) {
    var ligne = colG(RANGS[r], 7) + col(MILIEU[r], 7);
    for (var q = 0; q <= 5; q++) {
      var tot = 0, N = 400;
      for (var g = 0; g < N; g++) SLOTS.forEach(function (s, i) {
        var o = O.generer({ rang: r, qualite: Math.min(q, 4), slot: s, graine: U.hash('p' + r + q + '/' + g + '/' + i) });
        if (q === 5) for (var k = 0; k < 5; k++) O.forger(o);
        tot += somme(o);
      });
      var p = tot / N / MILIEU[r] * 100, cible = q === 5 ? CIBLE_FORGE : CIBLES[q], ok = Math.abs(p - cible) <= 3;
      if (!ok) hors.push(RANGS[r] + ' ' + (q === 5 ? 'Mythique +5' : O.QUALITES[q].nom) + ' ' + U.dec(p, 1) + ' %');
      ligne += col(U.dec(p, 1) + (ok ? '  ' : ' *'), q === 5 ? 13 : 12);
    }
    console.log(ligne);
  }
  console.log('* hors de la cible ± 3 points : ' + (hors.length ? hors.join(' ; ') : 'aucun'));
  var horsC = hors.filter(function (h) { return !/^D /.test(h) && !/Mythique \+5/.test(h); });
  verifier(horsC.length === 0, 'puissance hors cible ailleurs qu\'au rang D ou en forge : ' + horsC.join(' ; '));

  console.log('\nPoints par objet (min – moyenne – max sur 400) et gain de forge au niveau 5 :');
  [[0, 0], [0, 4], [2, 1], [4, 0], [4, 2], [4, 4], [8, 0], [8, 4]].forEach(function (c) {
    var mn = 1e9, mx = 0, t = 0, tf = 0;
    for (var g = 0; g < 400; g++) { var o = O.generer({ rang: c[0], qualite: c[1], graine: 9000 + g }), s = somme(o); mn = Math.min(mn, s); mx = Math.max(mx, s); t += s; for (var k = 0; k < 5; k++) O.forger(o); tf += somme(o); }
    console.log('  ' + colG(O.QUALITES[c[1]].nom + ' ' + RANGS[c[0]], 18) + col(mn, 4) + ' – ' + col(U.dec(t / 400, 1), 5) + ' – ' + col(mx, 4) + '   forgé +5 : ' + U.dec(tf / 400, 1));
  });
}

// ---------------------------------------------------------------- prix
if (veut('prix')) {
  titre('Prix d\'achat moyens (400 objets) ; rare en nombre de victoires au milieu du rang (20 + 6 × étage)');
  console.log(colG('rang', 7) + O.QUALITES.map(function (q) { return col(q.nom, 11); }).join('') + col('rare/vict.', 12) + col('min–max', 12) + col('vente', 8));
  for (var r = 0; r <= 8; r++) {
    var l = colG(RANGS[r], 7), rmin = 1e9, rmax = 0, rmoy = 0, ratio = 0, nr = 0;
    for (var q = 0; q <= 4; q++) {
      var t = 0;
      for (var g = 0; g < 400; g++) {
        var o = O.generer({ rang: r, qualite: q, graine: U.hash('prix' + r + q + g) }); t += o.prix;
        ratio += O.prixVente(o) / o.prix; nr++;
        if (q === 1) { rmin = Math.min(rmin, o.prix); rmax = Math.max(rmax, o.prix); rmoy += o.prix / 400; }
      }
      l += col(U.fmt(t / 400), 11);
    }
    var vMin = rmin / victoire(r), vMax = rmax / victoire(r);
    verifier(rmoy / victoire(r) >= 5.5 && rmoy / victoire(r) <= 9 && vMax < 25, 'rare ' + RANGS[r] + ' : moyenne hors de 5,5–9 victoires ou maximum trop haut : ' + U.dec(rmoy / victoire(r), 1) + ' / ' + U.dec(vMax, 1));
    console.log(l + col(U.dec(rmoy / victoire(r), 1), 12) + col(U.dec(vMin, 1) + '–' + U.dec(vMax, 1), 12) + col(U.dec(ratio / nr * 100, 0) + ' %', 8));
  }
  var c0 = 0, m8 = 0;
  for (g = 0; g < 2000; g++) { c0 += O.generer({ rang: 0, qualite: 0, graine: 70000 + g }).prix; m8 += O.generer({ rang: 8, qualite: 4, graine: 80000 + g }).prix; }
  console.log('Repères : commun D ' + U.dec(c0 / 2000, 0) + ' or (cible ≈ 60) ; mythique SSSS+ ' + U.fmt(m8 / 2000) + ' or (cible ≈ 60 000).');
  verifier(Math.abs(c0 / 2000 - 60) < 8 && Math.abs(m8 / 2000 - 60000) < 3000, 'repères de prix');

  console.log('\nCoût de forge par niveau (casque, même graine) ; total ; revente au niveau 5 :');
  [[0, 0], [0, 1], [2, 1], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [8, 0], [8, 4]].forEach(function (c) {
    var o = O.generer({ rang: c[0], qualite: c[1], slot: 'casque', graine: 4242 }), cs = [], tot = 0, prixNu = O.prixVente(o);
    for (var k = 0; k < 5; k++) { var x = O.coutForge(o); cs.push(U.fmt(x)); tot += x; O.forger(o); }
    console.log('  ' + colG(O.QUALITES[c[1]].nom + ' ' + RANGS[c[0]], 18) + 'prix ' + col(U.fmt(o.prix), 7) + '  forge ' + cs.join(', ') + '  (total ' + U.fmt(tot) + ', soit ' + U.dec(tot / victoire(c[0]), 0) + ' victoires)  vente ' + U.fmt(prixNu) + ' → ' + U.fmt(O.prixVente(o)));
  });
}

// ---------------------------------------------------------------- butin
if (veut('butin')) {
  titre('Butin de la tour : 20 000 victoires par section, étages ordinaires puis boss (% des objets obtenus)');
  console.log(colG('section', 16) + col('objet', 8) + O.QUALITES.map(function (q) { return col(q.nom, 11); }).join('') + '   |  boss :' + O.QUALITES.slice(1).map(function (q) { return col(q.nom, 11); }).join(''));
  for (var r = 0; r <= 8; r++) {
    var d = [0, 0, 0, 0, 0], nb = 0, db = [0, 0, 0, 0, 0], N = 20000, pb = 0;
    for (var i = 0; i < N; i++) {
      var etage = r * 10 + 1 + (i % 9) + (r === 8 ? 10 * (i % 2) : 0), o = O.butin({ etage: etage, boss: false, rang: r, graine: U.hash('b' + r + '/' + i) });
      if (o) { nb++; d[o.qualite]++; if (o.rang !== r) pb++; }
      var eb = r * 10 + 10 + (r === 8 ? 10 * (i % 2) : 0), b = O.butin({ etage: eb, boss: true, rang: r, graine: U.hash('B' + r + '/' + i) });
      if (!b || b.qualite < 1 || b.rang !== r) pb++; else db[b.qualite]++;
    }
    verifier(pb === 0, 'butin ' + RANGS[r] + ' : ' + pb + ' anomalies (boss sans objet, commun de boss ou mauvais rang)');
    verifier(r >= 4 || db[4] / N < 0.005, 'mythique de boss trop fréquent sous le rang S');
    verifier(d[4] / nb < 0.006, 'mythique trop fréquent hors boss');
    console.log(colG(RANGS[r] + ' (' + (r * 10 + 1) + (r === 8 ? '+' : '–' + (r * 10 + 10)) + ')', 16) + col(U.dec(nb / N * 100, 1) + ' %', 8) +
      d.map(function (x) { return col(U.dec(x / nb * 100, 2), 11); }).join('') + '   |        ' + db.slice(1).map(function (x) { return col(U.dec(x / N * 100, 2), 11); }).join(''));
  }
  var x1 = O.butin({ etage: 37, boss: false, rang: 3, graine: 123456 }), x2 = O.butin({ etage: 37, boss: false, rang: 3, graine: 123456 });
  verifier(JSON.stringify(x1) === JSON.stringify(x2), 'butin non reproductible');
  verifier(O.butin({ etage: 5, boss: true, rang: 7, graine: 3 }).rang === 0, 'rang du butin au-dessus du rang requis de l\'étage');
  var reg = 0; for (i = 0; i < 2000; i++) { var y = O.butin({ etage: 45, rang: 4, graine: i, chance: 1, qualiteMin: 2, qualiteMax: 3 }); if (!y || y.qualite < 2 || y.qualite > 3) reg++; }
  verifier(reg === 0, 'réglages facultatifs chance / qualiteMin / qualiteMax');
}

// ---------------------------------------------------------------- boutique
if (veut('boutique')) {
  titre('Boutique : 2 000 jours (12 000 objets)');
  var d = [0, 0, 0, 0, 0], rangs = { meme: 0, inf: 0 }, jours = [0, 0, 0, 0, 0], pb = 0, N = 2000, parSlot = {};
  for (var j = 0; j < N; j++) {
    var jour = '2026-' + (1 + j % 12) + '-' + (1 + j % 28) + '/' + j, rang = j % 9, st = O.boutique(jour, rang, 987654), st2 = O.boutique(jour, rang, 987654);
    if (JSON.stringify(st) !== JSON.stringify(st2) || st.length !== 6) pb++;
    if (new Set(st.map(function (o) { return o.slot; })).size !== 6 || new Set(st.map(function (o) { return o.id; })).size !== 6) pb++;
    var mx = 0;
    st.forEach(function (o) { d[o.qualite]++; mx = Math.max(mx, o.qualite); parSlot[o.slot] = (parSlot[o.slot] || 0) + 1; if (o.rang === rang) rangs.meme++; else if (o.rang === rang - 1) rangs.inf++; else pb++; });
    jours[mx]++;
  }
  verifier(pb === 0, 'boutique : ' + pb + ' anomalies (reproductibilité, 6 objets, emplacements distincts, rang)');
  verifier(JSON.stringify(O.boutique('2026-11-13', 3, 1)) !== JSON.stringify(O.boutique('2026-11-14', 3, 1)) && JSON.stringify(O.boutique('2026-11-13', 3, 1)) !== JSON.stringify(O.boutique('2026-11-13', 3, 2)), 'boutique insensible au jour ou à la graine');
  console.log('Qualités : ' + d.map(function (x, q) { return O.QUALITES[q].nom + ' ' + U.dec(x / N / 6 * 100, 2) + ' %'; }).join(', '));
  console.log('Meilleure pièce du jour : ' + jours.map(function (x, q) { return O.QUALITES[q].nom + ' ' + U.dec(x / N * 100, 1) + ' %'; }).join(', '));
  console.log('Rang : ' + U.dec(rangs.meme / N / 6 * 100, 1) + ' % du rang du personnage, ' + U.dec(rangs.inf / N / 6 * 100, 1) + ' % du rang inférieur. Emplacements : ' + SLOTS.map(function (s) { return s + ' ' + U.dec(parSlot[s] / N / 6 * 100, 1) + ' %'; }).join(', '));
  console.log('Exemple, boutique du 2026-11-13 au rang B :');
  O.boutique('2026-11-13', 2, 20261113).forEach(function (o) { console.log('  ' + colG(O.QUALITES[o.qualite].nom, 11) + colG(RANGS[o.rang], 3) + colG(o.nom, 40) + col(U.fmt(o.prix) + ' or', 10) + '  ' + O.lignes(o).join(' ; ')); });
}

// ---------------------------------------------------------------- noms
if (veut('noms')) {
  titre('Noms');
  var rnd = U.rng(20261113), noms = [], i;
  for (i = 0; i < 300; i++) { var o = O.generer({ rang: Math.floor(rnd() * 9), qualite: Math.floor(rnd() * 5), slot: SLOTS[Math.floor(rnd() * 7)], graine: Math.floor(rnd() * 4294967296) }); noms.push(o); }
  var doublons = function (l) { var v = {}, n = 0; l.forEach(function (o) { if (v[o.nom]) n++; v[o.nom] = 1; }); return n; };
  if (quoi === 'noms') noms.forEach(function (o, k) { console.log(col(k + 1, 4) + '  ' + colG(O.QUALITES[o.qualite].nom, 11) + colG(o.slot, 9) + colG(o.nom, 44) + Object.keys(o.bonus).join('+') + (o.effets.length ? '  [' + o.effets.map(function (e) { return e.id; }).join(', ') + ']' : '')); });
  console.log('300 noms au hasard (rang, qualité et emplacement uniformes) : ' + doublons(noms) + ' doublons (' + U.dec(doublons(noms) / 3, 1) + ' %).');
  var jeuTour = [];
  for (i = 0; jeuTour.length < 300; i++) { var b = O.butin({ etage: 1 + (i * 7) % 100, boss: i % 10 === 9, rang: 8, graine: 555000 + i }); if (b) jeuTour.push(b); }
  console.log('300 objets de butin (étages 1 à 100, surtout communs et rares) : ' + doublons(jeuTour) + ' doublons (' + U.dec(doublons(jeuTour) / 3, 1) + ' %).');
  var gros = [], parQ = [{}, {}, {}, {}, {}], longMax = '';
  for (i = 0; i < 20000; i++) { var x = O.generer({ rang: i % 9, qualite: i % 5, graine: 1000000 + i }); gros.push(x); parQ[x.qualite][x.nom] = 1; if (x.nom.length > longMax.length) longMax = x.nom; }
  console.log('Noms distincts sur 4 000 tirages par qualité : ' + parQ.map(function (v, q) { return O.QUALITES[q].nom + ' ' + Object.keys(v).length; }).join(', ') + '. Nom le plus long : « ' + longMax + ' » (' + longMax.length + ' caractères).');
  var mauvais = gros.filter(function (x) { return /  |^ | $|undefined|null|NaN/.test(x.nom) || /(^|[ '])de [aeiouyéèêâîœh]|(^|[ '])de les? /i.test(x.nom.replace(/de hêtre/g, '')) || !/^[A-ZÉ]/.test(x.nom); });
  verifier(mauvais.length === 0, 'noms mal formés : ' + mauvais.slice(0, 5).map(function (x) { return x.nom; }).join(' | '));
  verifier(doublons(noms) <= 6, 'trop de doublons');
}

// ---------------------------------------------------------------- textes
if (veut('textes')) {
  titre('Textes des effets');
  [['vol_vie', 0.05], ['epines', 0.065], ['mana_plus', 22], ['regen_pv', 1], ['regen_pv', 14], ['critique_plus', 0.045], ['esquive_plus', 0.03], ['hate', 0.06],
    ['premiere_gratuite', 1], ['degats_marque', 0.12], ['degats_gele', 0.1], ['degats_brise', 0.14], ['degats_enflamme', 0.09], ['second_souffle', 0.18], ['ouverture', 2.5], ['ouverture', 3], ['recharge_moins', 0.075], ['bouclier_initial', 0.1]]
    .forEach(function (e) { var t = O.texteEffet({ id: e[0], val: e[1] }); verifier(t.indexOf(' : ') > 0 && !/\d\.\d|undefined|NaN/.test(t), 'texte ' + e[0]); console.log('  ' + colG(e[0], 18) + t); });
  verifier(O.texteEffet({ id: 'vol_vie', val: 0.05 }) === 'Vol de vie : 5 % des dégâts rendus en vie', 'texte de référence de DEV.md');
  var ex = { id: 'o_k3f9', nom: 'Lame du couchant', slot: 'arme', qualite: 2, rang: 1, niv: 0, bonus: { force: 6, reflexes: 3 }, effets: [{ id: 'vol_vie', val: 0.05 }], prix: 240 };
  console.log('  Exemple de DEV.md (ancien format, complété à la volée) : ' + JSON.stringify(O.lignes(ex)) + ' ; vente ' + O.prixVente(ex) + ' ; forge ' + O.coutForge(ex));
  verifier(O.lignes(ex, { court: true })[0] === '+6 Force' && O.lignes(ex, { court: true })[1] === '+3 Réflexes' && O.prixVente(ex) === 72 && ex.forge === 0 && ex.niv === 15 && ex.type === 'lame', 'lignes ou vente de l\'exemple de DEV.md');
  O.forger(ex); console.log('  Après une forge : ' + JSON.stringify(O.lignes(ex, { court: true })) + ' ; champ bonus inchangé : ' + JSON.stringify(ex.bonus));
}

// ---------------------------------------------------------------- exemples
if (veut('exemples')) {
  titre('Dix objets');
  [[0, 0, 'arme', 11], [0, 1, 'bottes', 12], [1, 0, 'anneau', 13], [1, 2, 'arme', 14], [2, 1, 'casque', 15], [3, 2, 'amulette', 16], [4, 3, 'armure', 17], [5, 3, 'gants', 18], [6, 4, 'arme', 19], [8, 4, 'anneau', 20]].forEach(function (c) {
    var o = O.generer({ rang: c[0], qualite: c[1], slot: c[2], graine: c[3] });
    console.log('  ' + o.nom + ' (' + O.QUALITES[o.qualite].nom + ', rang ' + RANGS[o.rang] + ') — ' + O.lignes(o).join(' ; ') + ' — ' + U.fmt(o.prix) + ' or, vente ' + U.fmt(O.prixVente(o)) + ', forge ' + U.fmt(O.coutForge(o)));
  });
}


// ---------------------------------------------------------------- tirages
if (veut('tirages')) {
  titre('Tirages : points par objet et par jeu complet, à trois niveaux (niv. 5 = rang D, 45 = rang S, 85 = rang SSSS+), 600 objets / 600 jeux par case');
  var NIVS = [5, 45, 85];
  console.log('Points de caractéristiques par objet (minimum – moyenne – maximum), puis jeu de 7 objets en % du total de référence du niveau (moyenne, min, max)');
  NIVS.forEach(function (niv) {
    var ref = O.totalRef(niv);
    console.log('niveau ' + niv + ' (rang ' + RANGS[O.rangDeNiv(niv)] + ', total de référence ' + U.dec(ref, 0) + ', largeur ±' + [0, 1, 2, 3, 4].map(function (q) { return U.dec(O.largeur(q, niv) * 100, 0) + ' %'; }).join(' / ') + ')');
    for (var q = 0; q <= 4; q++) {
      var mn = 1e9, mx = 0, t = 0, N = 600, jmn = 1e9, jmx = 0, jt = 0, tir = [];
      for (var g = 0; g < N; g++) {
        var o = O.generer({ niv: niv, qualite: q, graine: U.hash('t' + niv + q + g) }), p = somme(o); mn = Math.min(mn, p); mx = Math.max(mx, p); t += p; tir.push(o.tirage);
        var jp = 0; SLOTS.forEach(function (sl, i) { jp += somme(O.generer({ niv: niv, qualite: q, slot: sl, graine: U.hash('j' + niv + q + g + sl) })); });
        jmn = Math.min(jmn, jp); jmx = Math.max(jmx, jp); jt += jp;
      }
      tir.sort(function (a, b) { return a - b; });
      console.log('  ' + colG(O.QUALITES[q].nom, 11) + 'objet ' + col(mn, 4) + ' – ' + col(U.dec(t / N, 1), 6) + ' – ' + col(mx, 4) + '   jeu ' + col(U.dec(jt / N / ref * 100, 1), 5) + ' % (' + U.dec(jmn / ref * 100, 1) + ' à ' + U.dec(jmx / ref * 100, 1) + ' %, cible ' + CIBLES[q] + ' %)   tirage : p5 ' + tir[30] + ', médiane ' + tir[300] + ', p95 ' + tir[570] + ', max ' + tir[599]);
      if (niv >= 10) verifier(Math.abs(jt / N / ref * 100 - CIBLES[q]) <= 1.5, 'puissance moyenne du jeu hors cible à ' + niv + ' / ' + O.QUALITES[q].nom);
    }
  });
  // l'objet monte avec le niveau dans un rang
  var croiss = true;
  for (var r = 1; r <= 8; r++) { var a = 0, b = 0; for (var g = 0; g < 300; g++) { a += somme(O.generer({ niv: r * 10 + 1, qualite: 2, slot: 'casque', graine: g })); b += somme(O.generer({ niv: r * 10 + 10, qualite: 2, slot: 'casque', graine: g })); } if (!(b > a * 1.2)) croiss = false; }
  verifier(croiss, 'la puissance de base ne croît pas avec le niveau dans un rang');
  // même nom, objets différents ; un bon tirage vaut cher
  var memes = {}, diff = 0, nM = 0;
  for (var g = 0; g < 3000; g++) { var x = O.generer({ niv: 45, qualite: 2, type: 'hache', slot: 'arme', graine: g }); (memes[x.nom] = memes[x.nom] || []).push(x); }
  Object.keys(memes).forEach(function (k) { if (memes[k].length > 1) { nM++; if (new Set(memes[k].map(function (x) { return JSON.stringify([x.bonus, x.effets]); })).size > 1) diff++; } });
  console.log('Haches épiques niv. 45 : ' + nM + ' noms portés par plusieurs objets, dont ' + diff + ' avec des bonus ou des effets réellement différents.');
  verifier(nM > 20 && diff / nM > 0.5, 'deux objets de même nom devraient souvent différer');
  var lot = []; for (var g = 0; g < 4000; g++) lot.push(O.generer({ niv: 45, qualite: 3, graine: g + 10000 }));
  var basT = lot.filter(function (x) { return x.tirage <= 35; }), hautT = lot.filter(function (x) { return x.tirage >= 65; });
  var mo = function (l, f) { return l.reduce(function (a, x) { return a + f(x); }, 0) / Math.max(1, l.length); };
  console.log('Légendaires niv. 45 : tirage <= 35 % (' + basT.length + ' objets) valeur moyenne ' + U.fmt(mo(basT, O.valeur)) + ' or, ' + U.dec(mo(basT, somme), 1) + ' points ; tirage >= 65 % (' + hautT.length + ' objets) ' + U.fmt(mo(hautT, O.valeur)) + ' or, ' + U.dec(mo(hautT, somme), 1) + ' points.');
  verifier(basT.length && hautT.length && mo(hautT, O.valeur) > 1.4 * mo(basT, O.valeur), 'un bon tirage doit valoir nettement plus');
  var vals = lot.map(O.valeur).sort(function (a, b) { return a - b; });
  console.log('Valeur des légendaires niv. 45 : min ' + U.fmt(vals[0]) + ', médiane ' + U.fmt(vals[2000]) + ', p95 ' + U.fmt(vals[3800]) + ', max ' + U.fmt(vals[3999]) + ' or.');
  // niveau et prix
  var p1 = O.valeur(O.generer({ niv: 41, qualite: 2, slot: 'casque', graine: 5 })), p2 = O.valeur(O.generer({ niv: 50, qualite: 2, slot: 'casque', graine: 5 }));
  verifier(p2 > p1, 'la valeur ne croît pas avec le niveau');
  // au-delà de 100
  var h = O.generer({ niv: 140, qualite: 4, graine: 1 }), h0 = O.generer({ niv: 90, qualite: 4, slot: h.slot, graine: 1 });
  verifier(h.rang === 8 && h.niv === 140 && somme(h) > somme(h0), 'niveau 140 : rang 8 et plus puissant que le niveau 90');
}

// ---------------------------------------------------------------- prérequis
if (veut('prerequis')) {
  titre('Prérequis');
  var RANGS_TOT = [[30, 90], [90, 180], [180, 330], [330, 530], [530, 780], [780, 1080], [1080, 1430], [1430, 1830], [1830, 2280]];
  console.log('Part d\'objets avec 1 puis 2 prérequis, et valeur moyenne exigée en % de totalRéférence / 6 (niveaux 5 / 45 / 85, 1 500 objets chacun)');
  [5, 45, 85].forEach(function (niv) {
    var ref6 = O.totalRef(niv) / 6, ligne = 'niv. ' + col(niv, 2) + ' (moyenne ' + U.dec(ref6, 0) + ') :';
    for (var q = 0; q <= 4; q++) {
      var n0 = 0, n1 = 0, n2 = 0, somf = 0, nr = 0, N = 1500;
      for (var g = 0; g < N; g++) {
        var o = O.generer({ niv: niv, qualite: q, graine: U.hash('rq' + niv + q + g) }), k = Object.keys(o.requis);
        if (k.length === 0) n0++; else if (k.length === 1) n1++; else n2++;
        k.forEach(function (s) { somf += o.requis[s] / ref6; nr++; verifier(o.bonus[s] != null || o.type, 'prérequis'); verifier(o.requis[s] >= 6 && Number.isInteger(o.requis[s]), 'valeur de prérequis'); });
        if (q === 0) verifier(k.length === 0, 'un commun ne doit rien exiger');
        if (q >= 2) verifier(k.length === 2, 'un épique ou mieux doit exiger deux caractéristiques : ' + JSON.stringify(o.requis));
      }
      ligne += '  ' + O.QUALITES[q].nom + ' ' + U.dec(n0 / N * 100, 0) + '/' + U.dec(n1 / N * 100, 0) + '/' + U.dec(n2 / N * 100, 0) + ' % (exige ' + (nr ? U.dec(somf / nr * 100, 0) : '-') + ' %)';
    }
    console.log(ligne);
  });
  // Un prérequis est-il atteint ? Caractéristique entraînée (26 % du total du personnage), moyenne (1/6 = 16,7 %) ou négligée (12 %), personnage au milieu de son rang
  // (le niveau d'objet va, lui, du début à la fin du rang : un objet de fin de rang demande un personnage en fin de rang).
  console.log('Part des prérequis atteints au milieu du rang (niveaux 5, 15 … 85 mêlés), pour une caractéristique entraînée / moyenne / négligée, puis part des objets portables :');
  for (var q = 1; q <= 4; q++) {
    var ent = 0, moy = 0, neg = 0, nr = 0, tout = [0, 0], N = 2000;
    for (var g = 0; g < N; g++) {
      var r = g % 9, o = O.generer({ rang: r, qualite: q, graine: U.hash('pp' + q + g) }), tot = (RANGS_TOT[r][0] + RANGS_TOT[r][1]) / 2;
      Object.keys(o.requis).forEach(function (s) { nr++; if (tot * 0.26 >= o.requis[s]) ent++; if (tot / 6 >= o.requis[s]) moy++; if (tot * 0.12 >= o.requis[s]) neg++; });
      var st = {}; STATS.forEach(function (s, i) { st[s] = tot * 0.26 * (i < 2 ? 1 : 0.46); });
      var st2 = {}; STATS.forEach(function (s) { st2[s] = tot * 0.12; });
      if (O.peutPorter(o, { rang: r, stats: st }).ok) tout[0]++; if (O.peutPorter(o, { rang: r, stats: st2 }).ok) tout[1]++;
    }
    console.log('  ' + colG(O.QUALITES[q].nom, 11) + 'entraînée ' + U.dec(ent / nr * 100, 0) + ' %, moyenne ' + U.dec(moy / nr * 100, 0) + ' %, négligée ' + U.dec(neg / nr * 100, 0) + ' % ; objets portables : spécialiste de deux caractéristiques ' + U.dec(tout[0] / N * 100, 0) + ' %, personnage tout à 12 % ' + U.dec(tout[1] / N * 100, 0) + ' %');
    verifier(ent / nr > 0.99, 'une caractéristique entraînée doit toujours suffire');
  }
  // peutPorter
  var o = O.generer({ niv: 45, qualite: 3, graine: 8 }), st = {}; STATS.forEach(function (s) { st[s] = 5; });
  var rp = O.peutPorter(o, { rang: 4, stats: st });
  verifier(!rp.ok && rp.manque.length === Object.keys(o.requis).length && rp.manque.every(function (m) { return m.actuel === 5 && m.requis === o.requis[m.stat]; }), 'peutPorter : manque');
  STATS.forEach(function (s) { st[s] = 1000; });
  verifier(O.peutPorter(o, { rang: 4, stats: st }).ok, 'peutPorter : ok');
  var rr = O.peutPorter(o, { rang: 3, stats: st });
  verifier(!rr.ok && rr.manque.length === 1 && rr.manque[0].stat === 'rang' && rr.manque[0].requis === 4 && rr.manque[0].actuel === 3, 'peutPorter : rang');
  verifier(O.texteRequis('force', 85, 62) === 'Requiert Force 85, tu as 62' && O.texteRequis('force', 85) === 'Requiert Force 85', 'texteRequis');
  console.log('Exemple : ' + o.nom + ' -> ' + JSON.stringify(O.peutPorter(o, { rang: 3, stats: { force: 5, precision: 5, intelligence: 5, reflexes: 5, endurance: 5, memoire: 5 } })));
}

// ---------------------------------------------------------------- anciens objets
if (veut('anciens')) {
  titre('Anciens objets (tests/anciens_objets.json, écrits par la version précédente)');
  var anciens = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'anciens_objets.json'), 'utf8')), pb = 0;
  anciens.forEach(function (a) {
    var o = JSON.parse(JSON.stringify(a)), avantB = JSON.stringify(O.bonus(a)), avantE = JSON.stringify(a.effets), avantCumul = JSON.stringify(O.cumul([a]));
    var vente0 = O.prixVente(JSON.parse(JSON.stringify(a))), lignesCourtes = O.lignes(JSON.parse(JSON.stringify(a)), { court: true });
    // sans compléter : bonus effectifs et cumul identiques (la forge de l'ancien format vit dans niv)
    verifier(JSON.stringify(O.bonus(o)) === avantB && JSON.stringify(O.cumul([o])) === avantCumul, 'bonus d\'un ancien objet changés avant complétion : ' + a.nom);
    O.completer(o);
    verifier(o.type && O.TYPES[o.type] && o.forge === a.niv && o.niv === a.rang * 10 + 5 && o.rang === a.rang && o.qualite === a.qualite, 'complétion : ' + JSON.stringify(o));
    verifier(JSON.stringify(o.bonus) === JSON.stringify(a.bonus) && JSON.stringify(O.bonus(o)) === avantB && JSON.stringify(o.effets.map(function (e) { return { id: e.id, val: e.val }; })) === avantE, 'bonus ou effets changés par la complétion : ' + a.nom);
    verifier(JSON.stringify(o.requis) === '{}' && O.peutPorter(o, { rang: o.rang, stats: { force: 5, precision: 5, intelligence: 5, reflexes: 5, endurance: 5, memoire: 5 } }).ok, 'un ancien objet ne doit exiger que son rang');
    verifier(o.tirage >= 0 && o.tirage <= 100 && Object.keys(o.bonus).every(function (k) { return o.plage[k][0] <= o.bonus[k] && o.bonus[k] <= o.plage[k][1]; }), 'fourchette ou tirage : ' + a.nom);
    verifier(O.prixVente(o) === vente0 && O.lignes(o, { court: true }).join('|') === lignesCourtes.join('|') && O.lignes(o).length > lignesCourtes.length, 'prix ou lignes changés : ' + a.nom);
    var c1 = O.coutForge(o); O.completer(o); verifier(c1 === O.coutForge(o) && JSON.stringify(O.completer(JSON.parse(JSON.stringify(o)))) === JSON.stringify(o), 'complétion non idempotente');
    verifier(O.valeur(o) > 0 && O.detail(o).bonus.length === Object.keys(o.bonus).length, 'valeur ou détail');
    // forge d'un ancien objet non complété
    var f = JSON.parse(JSON.stringify(a)), c = O.coutForge(f);
    if (c != null) { O.forger(f); verifier(f.forge === a.niv + 1 && f.type, 'forge d\'un ancien objet : ' + a.nom); } else verifier(O.forger(f).forge === 5, 'forge au maximum');
  });
  console.log(anciens.length + ' anciens objets (rangs 0 à 8, 5 qualités, forges 0 à 5) : complétés sans changer leurs bonus, type déduit du nom (' + anciens.map(function (a) { return O.completer(JSON.parse(JSON.stringify(a))).type; }).slice(0, 8).join(', ') + ' …).');
  var ancienNom = anciens.filter(function (a) { return a.niv > 0; })[0]; console.log('Exemple forgé : ' + ancienNom.nom + ' niv ' + ancienNom.niv + ' (forge) -> ' + JSON.stringify(O.detail(JSON.parse(JSON.stringify(ancienNom)))).slice(0, 300));
}

// ---------------------------------------------------------------- accords
if (veut('accords')) {
  titre('Accords en genre et en nombre');
  var formes = [new Set(), new Set(), new Set(), new Set()], toutes = new Set(), pools = [O.ADJECTIFS.humbles, O.ADJECTIFS.nobles];
  Object.keys(O.ADJECTIFS.humbles).forEach(function (c) { O.ADJECTIFS.humbles[c].forEach(function (f) { f.forEach(function (x, k) { formes[k].add(x); toutes.add(x); }); }); });
  O.ADJECTIFS.nobles.forEach(function (l) { if (l) l.forEach(function (f) { f.forEach(function (x, k) { formes[k].add(x); toutes.add(x); }); }); });
  var GEN = { m: 0, f: 1, mp: 2, fp: 3 }, mal = [], vus = 0, avecAdj = 0, parType = {}, nbTypes = {};
  SLOTS.forEach(function (sl) { nbTypes[sl] = O.TYPES_PAR_SLOT[sl].length; });
  console.log('Types par emplacement : ' + SLOTS.map(function (sl) { return sl + ' ' + nbTypes[sl]; }).join(', '));
  SLOTS.forEach(function (sl) { verifier(nbTypes[sl] >= (sl === 'arme' ? 12 : 8), 'pas assez de types pour ' + sl); });
  Object.keys(O.TYPES).forEach(function (t) {
    var d = O.TYPES[t]; verifier(/^[a-z_]+$/.test(t) && d.nom && GEN[d.genre] != null && d.aff.length === 6 && d.aff.some(function (w) { return w >= 2; }), 'définition du type ' + t);
    for (var q = 0; q <= 4; q++) {
      if (q < d.qmin || q > d.qmax) continue;
      for (var g = 0; g < 160; g++) {
        var o = O.generer({ niv: 10 * ((g % 9)) + 5, qualite: q, slot: d.slot, type: t, graine: U.hash('ac' + t + q + g) });
        verifier(o.type === t && o.nom.indexOf(d.nom) === 0, 'le nom ne commence pas par le type : ' + o.nom + ' / ' + d.nom);
        vus++;
        var reste = o.nom.slice(d.nom.length).trim(), mots = reste.split(' ');
        if (!reste) continue;
        var trouve = null;
        for (var k = Math.min(3, mots.length); k >= 1; k--) { var cand = mots.slice(0, k).join(' '); if (toutes.has(cand)) { trouve = cand; break; } }
        if (trouve && !/^(de|du|des|d'|d’)/.test(trouve)) {
          avecAdj++;
          if (!formes[GEN[d.genre]].has(trouve)) mal.push(o.nom + ' (' + d.genre + ')');
        }
      }
    }
  });
  console.log(vus + ' noms générés pour les ' + Object.keys(O.TYPES).length + ' types, dont ' + avecAdj + ' avec adjectif accordé vérifié contre le genre du type : ' + mal.length + ' accord(s) faux.');
  verifier(mal.length === 0, 'accords faux : ' + mal.slice(0, 8).join(' | '));
  var inv = Object.keys(O.TYPES).filter(function (t) { return /s$/.test(O.TYPES[t].nom) !== (O.TYPES[t].genre.length === 2) && !/^(Cotte de mailles|Marteau de guerre)$/.test(O.TYPES[t].nom) && !/(Cors|Gants|Coutelas|Harnois|Justaucorps)$/.test(O.TYPES[t].nom); });
  verifier(inv.length === 0, 'genre pluriel incohérent avec le nom : ' + inv.join(', '));
  // exemples
  ['hache', 'luth', 'grimoire', 'arbalete', 'tiare', 'mitaines', 'brodequins', 'cotte_mailles', 'marteau_guerre', 'jambieres'].forEach(function (t) {
    var d = O.TYPES[t], l = []; for (var q = 0; q <= 4; q++) if (q >= d.qmin && q <= d.qmax) l.push(O.generer({ niv: 55, qualite: q, slot: d.slot, type: t, graine: 31 + q }).nom);
    console.log('  ' + colG(t, 15) + l.join(' | '));
  });
}

console.log('\n' + (echecs.length ? echecs.length + ' ÉCHEC(S)' : 'Tout est conforme.'));
process.exit(echecs.length ? 1 : 0);
