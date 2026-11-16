/* Aguerri — mini-jeu « reflexion » (caractéristique intelligence) : casse-têtes éclair, un par niveau.
   Six familles tirées au sort selon la graine : suite logique, calcul, balance (comparaison), ordre, intrus, motif de runes.
   Chaque casse-tête a son propre temps limite (petite jauge), en plus du sablier de la séance. Trois vies.
   Tout l'aléa vient de opts.graine ; chaque générateur vérifie lui-même que sa réponse est la seule possible. */
(function () {
  'use strict';
  var AG = window.AG;
  if (!AG || !AG.jeux) return;
  var U = AG.util, el = AG.el, E = U.entier;

  // ---------- réglages
  var NIVEAUX = 20, VIES = 3;
  var DUREE = 75000;       // séance, en ms
  var T_BON = 500;         // retour après une bonne réponse, avant le casse-tête suivant
  var T_RATE = 1050;       // après une erreur : le temps de voir la bonne réponse
  var T_FIN = 800;         // dernier retour visuel avant de rendre le résultat
  var GARDE = 120;         // un toucher dans les 120 premières ms d'un casse-tête est ignoré (double toucher)
  var FAMILLES = ['suite', 'calcul', 'comparaison', 'ordre', 'intrus', 'motif'];
  var NOMS = { suite: 'Suite logique', calcul: 'Calcul', comparaison: 'Balance', ordre: 'Ordre', intrus: 'Intrus', motif: 'Motif' };
  var CONSIGNES = {
    suite: 'Quel nombre suit ?', calcul: 'Trouve le résultat', comparaison: 'Laquelle vaut le plus ?',
    ordre: 'Du plus petit au plus grand', intrus: 'Trouve l’intrus', motif: 'Quelle rune manque ?'
  };

  /** Palier de complexité : 0 (niveaux 1–4), 1 (5–8), 2 (9–12), 3 (13–16), 4 (17–20). */
  function palier(niv) { return niv <= 4 ? 0 : niv <= 8 ? 1 : niv <= 12 ? 2 : niv <= 16 ? 3 : 4; }

  /** Temps accordé en secondes : 9 s au niveau 1, 4,9 s au 10, 3,9 s au 16, 3,6 s au 20 ;
      un peu plus pour ce qui se lit ou se touche davantage. */
  function tempsLimite(niv, c) {
    var t = 3.2 + 5.8 * Math.pow(0.87, niv - 1);
    if (c.famille === 'ordre') t += 0.4 * (c.choix.length - 1);
    else if (c.famille === 'suite') t += 0.3 * Math.max(0, c.termes.length - 4);
    else if (c.famille === 'comparaison') t += 0.4;
    else if (c.famille === 'intrus') t += 0.25 * (c.choix.length - 4);
    else if (c.famille === 'motif' && c.forme === 'grille') t += 0.4;
    return Math.round(t * 100) / 100;
  }

  /** Nombre à la française : signe moins typographique, virgule décimale. */
  function nb(n) { var a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1000 ? U.fmt(a) : String(a).replace('.', ',')); }

  /** Quatre choix : la bonne réponse et trois leurres distincts (jusqu'à deux « pièges », puis des voisins), mélangés.
      Le nombre de leurres plus petits que la réponse est tiré au sort : elle n'est pas plus souvent « au milieu ». */
  function leurres(rep, pieges, voisins, rnd, min, interdit) {
    var pris = [], vu = {}, dessous = E(rnd, 0, 3), n = 0, i;
    vu[rep] = 1; if (interdit != null) vu[interdit] = 1;
    function essaie(c, libre) {
      if (pris.length >= 3 || c == null || c !== Math.round(c) || vu[c] || Math.abs(c) > 9999 || (min != null && c < min)) return false;
      var petits = pris.filter(function (x) { return x < rep; }).length;
      if (!libre && (c < rep ? petits >= dessous : pris.length - petits >= 3 - dessous)) return false;
      vu[c] = 1; pris.push(c); return true;
    }
    U.melanger(pieges, rnd).forEach(function (c) { if (n < 2 && essaie(c)) n++; });
    U.melanger(voisins, rnd).forEach(function (c) { essaie(c); });
    for (i = 1; pris.length < 3 && i < 40; i++) { essaie(rep + i); essaie(rep - i); }
    for (i = 1; pris.length < 3 && i < 60; i++) { essaie(rep + i, true); essaie(rep - i, true); }
    var tous = U.melanger([rep].concat(pris), rnd);
    return { choix: tous, juste: [tous.indexOf(rep)] };
  }

  // ====================================================================== suite logique
  function suiteDe(a, n, pas) { var t = [a]; while (t.length < n) t.push(pas(t[t.length - 1], t.length - 1)); return t; }

  /** Valeurs que les règles connues prédisent après les termes montrés. Un casse-tête n'est gardé que s'il n'y en a qu'une. */
  function predire(v) {
    var n = v.length, d = [], p = [], i, x, ok;
    function aj(y) { if (y != null && y === Math.round(y) && p.indexOf(y) < 0) p.push(y); }
    function arith(t) {
      if (t.length < 3) return null;
      for (var k = 2; k < t.length; k++) if (t[k] - t[k - 1] !== t[1] - t[0]) return null;
      return t[t.length - 1] + t[1] - t[0];
    }
    function geo(t) {
      var k;
      if (t.length < 3 || t[0] === t[1]) return null;
      for (k = 0; k < t.length; k++) if (t[k] === 0) return null;
      for (k = 2; k < t.length; k++) if (t[k] * t[k - 2] !== t[k - 1] * t[k - 1]) return null;
      return t[t.length - 1] * t[t.length - 1] / t[t.length - 2];
    }
    function affine(par) {   // pas d'indice de parité `par` : x -> m·x + c, m dans {1, 2, 3}, confirmé au moins deux fois
      var pas = [], sol = [];
      for (var k = par; k + 1 < n; k += 2) pas.push([v[k], v[k + 1]]);
      if (pas.length < 2) return sol;
      [1, 2, 3].forEach(function (m) {
        var c = pas[0][1] - m * pas[0][0];
        if (pas.every(function (q) { return q[1] === m * q[0] + c; })) sol.push([m, c]);
      });
      return sol;
    }
    for (i = 1; i < n; i++) d.push(v[i] - v[i - 1]);
    aj(arith(v)); aj(geo(v));
    if (n >= 4) {
      if ((x = arith(d)) != null) aj(v[n - 1] + x);                 // écarts en progression arithmétique (carrés, +1 +2 +3…)
      if ((x = geo(d)) != null) aj(v[n - 1] + x);                   // écarts en progression géométrique (×2 + 1…)
      ok = true; for (i = 2; i < n; i++) if (v[i] !== v[i - 1] + v[i - 2]) ok = false;
      if (ok) aj(v[n - 1] + v[n - 2]);                              // chaque terme est la somme des deux précédents
    }
    if (n >= 5) {                                                    // deux opérations alternées
      var f = affine(0), g = affine(1);
      if (f.length && g.length) ((n - 1) % 2 === 0 ? f : g).forEach(function (s) { aj(s[0] * v[n - 1] + s[1]); });
    }
    if (n >= 6) {                                                    // deux suites entrelacées
      var s1 = [], s2 = [];
      v.forEach(function (y, k) { (k % 2 === n % 2 ? s1 : s2).push(y); });   // s1 : celle qui reçoit le terme suivant
      if (arith(s2) != null || geo(s2) != null) { aj(arith(s1)); aj(geo(s1)); }
    }
    return p;
  }

  // [id, niveau min, niveau max, tirage(rnd, niveau) -> termes montrés + réponse]
  var SUITES = [
    ['plus', 1, 4, function (r, niv) { var d = niv <= 2 ? E(r, 1, 3) : E(r, 2, 6); return suiteDe(E(r, 1, 9), 5, function (x) { return x + d; }); }],
    ['moins', 3, 4, function (r) { var d = E(r, 2, 5); return suiteDe(E(r, 24, 45), 5, function (x) { return x - d; }); }],
    ['grand_plus', 5, 8, function (r) { var d = E(r, 6, 12); return suiteDe(E(r, 3, 30), 5, function (x) { return x + d; }); }],
    ['grand_moins', 5, 8, function (r) { var d = E(r, 6, 12); return suiteDe(E(r, 60, 99), 5, function (x) { return x - d; }); }],
    ['double', 5, 8, function (r) { return suiteDe(E(r, 1, 6), 5, function (x) { return x * 2; }); }],
    ['ecarts', 6, 9, function (r) { var k = E(r, 1, 3); return suiteDe(E(r, 1, 9), 6, function (x, i) { return x + k + i; }); }],
    ['pas_long', 9, 12, function (r) { var s = r() < 0.5 ? 1 : -1, d = s * E(r, 13, 19); return suiteDe(s > 0 ? E(r, 8, 40) : E(r, 85, 120), 5, function (x) { return x + d; }); }],
    ['ecarts_pas', 9, 12, function (r) { var k = E(r, 1, 5), s = E(r, 2, 3); return suiteDe(E(r, 1, 12), 6, function (x, i) { return x + k + i * s; }); }],
    ['triple', 9, 12, function (r) { return suiteDe(E(r, 1, 4), 5, function (x) { return x * 3; }); }],
    ['moitie', 9, 12, function (r) { return suiteDe((2 * E(r, 0, 4) + 1) * 16, 5, function (x) { return x / 2; }); }],
    ['alterne', 10, 14, function (r) { var a = E(r, 3, 9), b = E(r, 1, a - 1); return suiteDe(E(r, 1, 15), 6, function (x, i) { return i % 2 ? x - b : x + a; }); }],
    ['sous_zero', 11, 14, function (r) { var d = E(r, 3, 6); return suiteDe(E(r, 5, 13), 5, function (x) { return x - d; }); }],
    ['carres', 11, 15, function (r) { var n0 = E(r, 1, 4), c = E(r, -1, 3); return suiteDe(n0 * n0 + c, 6, function (x, i) { var m = n0 + i + 1; return m * m + c; }); }],
    ['somme', 13, 16, function (r) { var a = E(r, 1, 5), t = [a, E(r, a + 1, a + 4)]; while (t.length < 6) t.push(t[t.length - 1] + t[t.length - 2]); return t; }],
    ['double_plus', 13, 17, function (r) { var c = U.choisir([-3, -2, -1, 1, 2, 3], r); return suiteDe(E(r, Math.max(2, 2 - c), 6), 5, function (x) { return 2 * x + c; }); }],
    ['fois_moins', 13, 17, function (r) {
      var k = E(r, 1, 3);
      return r() < 0.5 ? suiteDe(E(r, 2, 5), 7, function (x, i) { return i % 2 ? x - k : x * 2; }) : suiteDe(E(r, 1, 4), 7, function (x, i) { return i % 2 ? x * 2 : x + k; });
    }],
    ['ecarts_desc', 14, 18, function (r) { var k = E(r, 1, 3), s = E(r, 1, 3); return suiteDe(E(r, 60, 99), 6, function (x, i) { return x - k - i * s; }); }],
    ['entrelacees', 17, 20, function (r) {
      var a = E(r, 2, 15), da = E(r, 2, 6), b = E(r, 30, 60), db = (r() < 0.5 ? -1 : 1) * E(r, 2, 7), t = [], i;
      for (i = 0; i < 7; i++) t.push(i % 2 ? b + ((i - 1) / 2) * db : a + (i / 2) * da);
      return t;
    }],
    ['triple_plus', 17, 20, function (r) { var c = U.choisir([-2, -1, 1, 2], r); return suiteDe(E(r, c < 0 ? 2 : 1, 3), 5, function (x) { return 3 * x + c; }); }],
    ['somme_grande', 17, 20, function (r) { var a = E(r, 3, 9), t = [a, E(r, a + 1, a + 8)]; while (t.length < 6) t.push(t[t.length - 1] + t[t.length - 2]); return t; }],
    ['fois_plus', 17, 20, function (r) {
      var k = E(r, 2, 5), v = E(r, 0, 2);
      if (v === 0) return suiteDe(E(r, 2, 3), 7, function (x, i) { return i % 2 ? x - k : x * 3; });
      if (v === 1) return suiteDe(E(r, 3, 7), 7, function (x, i) { return i % 2 ? x + k : x * 2; });
      return suiteDe(E(r, 7, 12), 7, function (x, i) { return i % 2 ? x * 2 : x - k; });
    }]
  ];

  function genSuite(niv, rnd) {
    var dispo = SUITES.filter(function (s) { return niv >= s[1] && niv <= s[2]; }), k, s, t, vus, rep, pr, id, secours = false;
    for (k = 0; k < 80; k++) {
      s = U.choisir(dispo, rnd); t = s[3](rnd, niv); vus = t.slice(0, -1); rep = t[t.length - 1]; id = s[0];
      if (t.some(function (x, i) { return x !== Math.round(x) || Math.abs(x) > 999 || t.indexOf(x) !== i || (x <= 0 && id !== 'sous_zero'); })) continue;
      pr = predire(vus);
      if (pr.length === 1 && pr[0] === rep) break;
      vus = null;
    }
    if (!vus) { k = E(rnd, 2, 5); t = suiteDe(E(rnd, 1, 9), 5, function (x) { return x + k; }); vus = t.slice(0, -1); rep = t[4]; id = 'plus'; secours = true; }
    var n = vus.length, der = vus[n - 1], d1 = der - vus[n - 2], d2 = vus[n - 2] - vus[n - 3];
    var pieges = [der + d1, der + d2, 2 * rep - der, der + 2 * d1];
    if (n >= 6) pieges.push(2 * der - vus[n - 3]);
    if (/double|triple|fois/.test(id)) pieges.push(der * 2, rep + d1);
    var voisins = [rep - 1, rep + 1, rep - 2, rep + 2, rep + 3];
    if (Math.abs(rep) >= 30) voisins.push(rep - 10, rep + 10);
    var l = leurres(rep, pieges, voisins, rnd, Math.min.apply(null, t) >= 0 ? 0 : null, der);
    return { variante: id, termes: vus, choix: l.choix, juste: l.juste, secours: secours };
  }

  // ====================================================================== calcul mental
  function genCalcul(niv, rnd) {
    var p = palier(niv), a, b, c, d, txt, val, pg = [], v;
    var formes = [
      niv <= 2 ? ['+'] : ['+d', '-'],
      niv <= 6 ? ['x', '++', '--'] : ['X', '++', '--', '+-'],
      niv <= 10 ? ['+r', '-r', ':', 'x+'] : ['+r', '-r', ':', 'x+', 'x-', 'Ax'],
      niv <= 14 ? ['xx', '()x', 'x-2', '100', '+x'] : ['xx', '()x', 'x-2', '100', '+x', 'Bx'],
      niv <= 18 ? ['Bx+', '()()', 'xxx', '-x'] : ['Bx+', '()()', 'xxx', '-x', 'AB', 'c-']
    ][p];
    v = U.choisir(formes, rnd);
    switch (v) {
      case '+': a = E(rnd, 2, 9); b = E(rnd, 2, 9); txt = a + ' + ' + b; val = a + b; break;
      case '+d': a = E(rnd, 11, 29); b = E(rnd, 3, 9); txt = a + ' + ' + b; val = a + b; pg = [val - 10, val + 10]; break;
      case '-': a = E(rnd, 11, 20); b = E(rnd, 2, 9); txt = a + ' − ' + b; val = a - b; pg = [val + 10, val + 2 * b - 10]; break;
      case 'x': case 'X': a = v === 'x' ? E(rnd, 2, 5) : E(rnd, 4, 9); b = E(rnd, 3, 9); txt = a + ' × ' + b; val = a * b; pg = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b]; break;
      case '++': a = E(rnd, 12, 49); b = E(rnd, 11, 39); txt = a + ' + ' + b; val = a + b; pg = [val - 10, val + 10]; break;
      case '--': a = E(rnd, 31, 80); b = E(rnd, 6, 19); txt = a + ' − ' + b; val = a - b; pg = [val - 10, val + 10]; break;
      case '+-': a = E(rnd, 15, 40); b = E(rnd, 6, 19); c = E(rnd, 3, 12); txt = a + ' + ' + b + ' − ' + c; val = a + b - c; pg = [val - 10, val + 10, a + b + c]; break;
      case '+r': do { a = E(rnd, 27, 68); b = E(rnd, 15, 49); } while (a % 10 + b % 10 < 10); txt = a + ' + ' + b; val = a + b; pg = [val - 10, val + 10]; break;
      case '-r': do { a = E(rnd, 42, 95); b = E(rnd, 14, 38); } while (a % 10 >= b % 10); txt = a + ' − ' + b; val = a - b; pg = [val + 10, val - 10]; break;
      case ':': b = E(rnd, 3, 9); val = E(rnd, 4, 12); txt = (b * val) + ' ÷ ' + b; pg = [val - 1, val + 1, val + 2]; break;
      case 'x+': a = E(rnd, 3, 9); b = E(rnd, 3, 9); c = E(rnd, 3, 19); txt = a + ' × ' + b + ' + ' + c; val = a * b + c; pg = [val - 10, val + 10, val + a, val - a]; break;
      case 'x-': a = E(rnd, 5, 9); b = E(rnd, 5, 9); c = E(rnd, 3, 19); txt = a + ' × ' + b + ' − ' + c; val = a * b - c; pg = [val - 10, val + 10, val + a, val - a]; break;
      case 'Ax': a = E(rnd, 11, 19); b = E(rnd, 3, 6); txt = a + ' × ' + b; val = a * b; pg = [val - 10, val + 10, val + b, val - b]; break;
      case 'xx': a = E(rnd, 3, 7); b = E(rnd, 3, 7); c = E(rnd, 2, 6); d = E(rnd, 2, 6); txt = a + ' × ' + b + ' + ' + c + ' × ' + d; val = a * b + c * d; pg = [val - 10, val + 10, val + c, val - d]; break;
      case '()x': a = E(rnd, 3, 9); b = E(rnd, 3, 9); c = E(rnd, 3, 8); txt = '(' + a + ' + ' + b + ') × ' + c; val = (a + b) * c; pg = [a + b * c, val - c, val + c, val - 10, val + 10]; break;
      case 'x-2': a = E(rnd, 6, 9); b = E(rnd, 6, 9); c = E(rnd, 11, 29); txt = a + ' × ' + b + ' − ' + c; val = a * b - c; pg = [val - 10, val + 10, val + a, val - b]; break;
      case '100': a = E(rnd, 3, 9); b = E(rnd, 3, 9); txt = '100 − ' + a + ' × ' + b; val = 100 - a * b; pg = [val - 10, val + 10, val + a, val - b]; break;
      case '+x': c = E(rnd, 5, 20); a = E(rnd, 3, 9); b = E(rnd, 3, 9); txt = c + ' + ' + a + ' × ' + b; val = c + a * b; pg = [(c + a) * b, val - 10, val + 10, val + b]; break;
      case 'Bx': a = E(rnd, 12, 29); b = E(rnd, 3, 8); txt = a + ' × ' + b; val = a * b; pg = [val - 10, val + 10, val + b, val - b]; break;
      case 'Bx+':
        a = E(rnd, 13, 29); b = E(rnd, 4, 9); c = E(rnd, 15, 60); d = rnd() < 0.5 && c < a * b - 5 ? -1 : 1;
        txt = a + ' × ' + b + (d > 0 ? ' + ' : ' − ') + c; val = a * b + d * c; pg = [val - 10, val + 10, val + b, val - b, val + 20]; break;
      case '()()': a = E(rnd, 4, 9); b = E(rnd, 4, 9); c = E(rnd, 9, 15); d = E(rnd, 2, 6); txt = '(' + a + ' + ' + b + ') × (' + c + ' − ' + d + ')'; val = (a + b) * (c - d); pg = [val - (a + b), val + (a + b), val - (c - d), val + (c - d), val - 10, val + 10]; break;
      case 'xxx': a = E(rnd, 3, 9); b = E(rnd, 3, 9); c = E(rnd, 2, 5); txt = a + ' × ' + b + ' × ' + c; val = a * b * c; pg = [val - a * b, val + a * b, val - 10, val + 10, val + c * a]; break;
      case '-x': a = E(rnd, 12, 19); b = E(rnd, 4, 9); c = a * b + E(rnd, 15, 120); txt = c + ' − ' + a + ' × ' + b; val = c - a * b; pg = [val - 10, val + 10, val + b, val - b]; break;
      case 'AB': a = E(rnd, 12, 19); b = E(rnd, 11, 16); txt = a + ' × ' + b; val = a * b; pg = [val - 10, val + 10, val - a, val + b, val + 20]; break;
      default: a = E(rnd, 12, 19); c = E(rnd, 11, 40); txt = a + '² − ' + c; val = a * a - c; pg = [val - 10, val + 10, val + a, val - a, val + 20]; v = 'c-';
    }
    var l = leurres(val, pg, [val - 1, val + 1, val - 2, val + 2], rnd, 0);
    return { variante: v, txt: txt, choix: l.choix, juste: l.juste };
  }

  // ====================================================================== balance : comparer deux expressions
  function eNb(a) { return { txt: String(a), val: a, cle: 'n' + a }; }
  function ePlus(a, b) { return { txt: a + ' + ' + b, val: a + b, cle: '+' + Math.min(a, b) + ',' + Math.max(a, b) }; }
  function eMoins(a, b) { return { txt: a + ' − ' + b, val: a - b, cle: '-' + a + ',' + b }; }
  function eFois(a, b, r) { if (r() < 0.5) { var t = a; a = b; b = t; } return { txt: a + ' × ' + b, val: a * b, cle: a === b ? 'c' + a : 'x' + Math.min(a, b) + ',' + Math.max(a, b), ops: [a, b] }; }
  function eFoisPlus(a, b, c, s) { return { txt: a + ' × ' + b + (s > 0 ? ' + ' : ' − ') + c, val: a * b + s * c, cle: 'y' + Math.min(a, b) + ',' + Math.max(a, b) + ',' + s * c }; }
  function eCarre(a) { return { txt: a + '²', val: a * a, cle: 'c' + a }; }

  // formes d'expression par palier : t = type, puis bornes des opérandes
  var FORMES = [
    [{ t: '+', a: [1, 9], b: [1, 9] }, { t: '+', a: [1, 9], b: [1, 9] }, { t: 'n', a: [3, 18] }, { t: '-', a: [8, 20], b: [1, 7] }],
    [{ t: 'x', a: [2, 9], b: [2, 9] }, { t: '+', a: [11, 49], b: [5, 29] }, { t: '-', a: [25, 80], b: [6, 29] }],
    [{ t: 'x', a: [3, 9], b: [4, 9] }, { t: 'x+', a: [3, 9], b: [3, 9], c: [2, 12] }, { t: 'x-', a: [4, 9], b: [4, 9], c: [2, 12] }, { t: '+', a: [17, 59], b: [14, 48] }, { t: '-', a: [41, 99], b: [13, 47] }],
    [{ t: 'x', a: [11, 19], b: [3, 8] }, { t: 'x', a: [6, 9], b: [6, 9] }, { t: 'x+', a: [6, 9], b: [6, 9], c: [5, 19] }, { t: 'x-', a: [6, 9], b: [6, 9], c: [5, 19] }],
    [{ t: 'x', a: [12, 29], b: [4, 9] }, { t: 'c', a: [11, 16] }, { t: 'x', a: [11, 15], b: [11, 15] }, { t: 'x+', a: [12, 19], b: [4, 9], c: [5, 30] }, { t: 'x-', a: [12, 19], b: [4, 9], c: [5, 30] }]
  ];

  function exprTirer(F, r) {
    var a, b, c;
    switch (F.t) {
      case 'n': return eNb(E(r, F.a[0], F.a[1]));
      case '+': return ePlus(E(r, F.a[0], F.a[1]), E(r, F.b[0], F.b[1]));
      case '-': b = E(r, F.b[0], F.b[1]); return eMoins(E(r, Math.max(F.a[0], b + 1), F.a[1]), b);
      case 'x': return eFois(E(r, F.a[0], F.a[1]), E(r, F.b[0], F.b[1]), r);
      case 'c': return eCarre(E(r, F.a[0], F.a[1]));
      default: a = E(r, F.a[0], F.a[1]); b = E(r, F.b[0], F.b[1]); c = E(r, F.c[0], F.c[1]); return eFoisPlus(a, b, c, F.t === 'x+' ? 1 : -1);
    }
  }
  /** Expression de la forme F qui vaut exactement v, ou null. */
  function exprViser(F, v, r) {
    var a, b, c, lo, hi, k, cand, e, s;
    switch (F.t) {
      case 'n': return v >= F.a[0] && v <= F.a[1] ? eNb(v) : null;
      case '+': lo = Math.max(F.a[0], v - F.b[1]); hi = Math.min(F.a[1], v - F.b[0]); if (lo > hi) return null; a = E(r, lo, hi); return ePlus(a, v - a);
      case '-': lo = Math.max(F.b[0], F.a[0] - v); hi = Math.min(F.b[1], F.a[1] - v); if (lo > hi) return null; b = E(r, lo, hi); return eMoins(v + b, b);
      case 'x':
        cand = []; for (a = F.a[0]; a <= F.a[1]; a++) if (v % a === 0 && v / a >= F.b[0] && v / a <= F.b[1]) cand.push(a);
        if (!cand.length) return null; a = U.choisir(cand, r); return eFois(a, v / a, r);
      case 'c': a = Math.round(Math.sqrt(v)); return a * a === v && a >= F.a[0] && a <= F.a[1] ? eCarre(a) : null;
      default:
        s = F.t === 'x+' ? 1 : -1; cand = []; for (c = F.c[0]; c <= F.c[1]; c++) cand.push(c); cand = U.melanger(cand, r);
        for (k = 0; k < cand.length; k++) { e = exprViser({ t: 'x', a: F.a, b: F.b }, v - s * cand[k], r); if (e) return eFoisPlus(e.ops[0], e.ops[1], cand[k], s); }
        return null;
    }
  }
  function pgcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

  function genFractions(niv, rnd) {
    var dur = niv >= 17, dMax = dur ? 12 : 9, egales = rnd() < 0.2, a, b, c, d, k, e, t, f;
    for (k = 0; k < 600; k++) {
      if (egales) {
        b = E(rnd, 2, dur ? 6 : 5); a = E(rnd, 1, b - 1); if (pgcd(a, b) !== 1) continue;
        e = E(rnd, 2, 3); c = a * e; d = b * e;
      } else {
        b = E(rnd, 3, dMax); d = E(rnd, 3, dMax); a = E(rnd, 1, b - 1); c = E(rnd, 1, d - 1);
        if (b === d || a * d === c * b || pgcd(a, b) !== 1 || pgcd(c, d) !== 1 || (dur && a === c)) continue;
        e = Math.abs(a / b - c / d);
        if (dur ? e > 0.09 : (e < 0.04 || e > 0.2)) continue;
      }
      if (rnd() < 0.5) { t = a; a = c; c = t; t = b; b = d; d = t; }
      f = a * d - c * b;
      return { variante: f ? 'fractions' : 'fractions_egales', choix: [{ frac: [a, b], val: a / b }, { frac: [c, d], val: c / d }, { egal: true }], juste: [f > 0 ? 0 : f < 0 ? 1 : 2] };
    }
    return null;
  }

  function genComparaison(niv, rnd) {
    var p = palier(niv), F = niv <= 2 ? FORMES[0].slice(0, 3) : FORMES[p], k, g, d, ec, t;
    if (p >= 3 && rnd() < 0.4 && (t = genFractions(niv, rnd))) return t;
    var ecMax = [niv <= 2 ? 6 : 5, 6, 5, 4, 3][p], ecMin = niv <= 2 ? 2 : 1, pEgal = niv <= 2 ? 0 : 0.18, secours = false;
    for (k = 0; k < 400; k++) {
      g = exprTirer(U.choisir(F, rnd), rnd);
      ec = rnd() < pEgal ? 0 : (rnd() < 0.5 ? -1 : 1) * E(rnd, ecMin, ecMax);
      d = g.val + ec >= 1 ? exprViser(U.choisir(F, rnd), g.val + ec, rnd) : null;
      if (d && d.cle !== g.cle && !(g.cle.charAt(0) === 'n' && d.cle.charAt(0) === 'n')) break;
      d = null;
    }
    if (!d) { g = ePlus(E(rnd, 2, 9), E(rnd, 2, 9)); d = eNb(g.val + (rnd() < 0.5 ? -2 : 2)); secours = true; }
    if (rnd() < 0.5) { t = g; g = d; d = t; }
    return {
      variante: g.val === d.val ? 'egales' : 'entiers', secours: secours,
      choix: [{ txt: g.txt, val: g.val }, { txt: d.txt, val: d.val }, { egal: true }],
      juste: [g.val > d.val ? 0 : g.val < d.val ? 1 : 2]
    };
  }

  // ====================================================================== ordre croissant
  function genOrdre(niv, rnd) {
    var vals, v, k, i, d;
    function tirage(n, f) { var vu = {}, t = [], g = 0, x; while (t.length < n && g++ < 2000) { x = f(); if (!vu[x]) { vu[x] = 1; t.push(x); } } return t; }
    function signes(n, m, pas) {   // au moins deux négatifs et deux positifs
      var t, g = 0;
      do { t = tirage(n, function () { return E(rnd, -m, m) / pas; }); } while (g++ < 200 && (t.filter(function (x) { return x < 0; }).length < 2 || t.filter(function (x) { return x > 0; }).length < 2));
      return t;
    }
    if (niv <= 2) { vals = tirage(3, function () { return E(rnd, 1, 9); }); v = 'unites'; }
    else if (niv <= 4) { vals = tirage(4, function () { return E(rnd, 1, 20); }); v = 'petits'; }
    else if (niv <= 6) { vals = tirage(4, function () { return E(rnd, 10, 99); }); v = 'dizaines'; }
    else if (niv <= 8) { vals = tirage(5, function () { return E(rnd, 1, 60); }); v = 'cinq'; }
    else if (niv <= 10) { k = E(rnd, 25, 85); vals = tirage(5, function () { return k + E(rnd, -12, 12); }); v = 'proches'; }
    else if (niv <= 12) { vals = signes(5, 15, 1); v = 'negatifs'; }
    else if (niv <= 14) { vals = signes(6, 25, 1); v = 'negatifs6'; }
    else if (niv <= 16) {
      if (rnd() < 0.5) {
        d = U.melanger([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd).slice(0, 3);
        vals = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(function (q) { return d[q[0]] * 100 + d[q[1]] * 10 + d[q[2]]; });
        v = 'chiffres';
      } else { vals = signes(6, 60, 1); v = 'negatifs_grands'; }
    }
    else if (niv <= 18) { vals = tirage(6, function () { return E(rnd, 1, 20) / 4; }); v = 'quarts'; }
    else if (rnd() < 0.5) { vals = signes(6, 12, 4); v = 'quarts_signes'; }
    else {                                       // dixièmes et centièmes mêlés : 0,3 est plus grand que 0,25
      vals = tirage(3, function () { return E(rnd, 1, 9) / 10; }); i = 0;
      while (vals.length < 6 && i++ < 500) { k = E(rnd, 1, 19) * 5 / 100; if (vals.indexOf(k) < 0) vals.push(k); }
      v = 'decimales';
    }
    vals = U.melanger(vals, rnd);
    var ordre = vals.map(function (x, j) { return j; }).sort(function (a, b) { return vals[a] - vals[b]; });
    return { variante: v, choix: vals, juste: ordre };
  }

  // ====================================================================== intrus
  function estPremier(x) { if (x < 2) return false; for (var i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }
  function estCarre(x) { var r = Math.round(Math.sqrt(x)); return r * r === x; }
  /** Propriétés « naturelles » d'un nombre : si toutes les tuiles sauf une en partagent une, cette tuile doit être l'intrus. */
  var PROPS = (function () {
    var p = {
      pair: { nom: 'nombres pairs', f: function (x) { return x % 2 === 0; } },
      impair: { nom: 'nombres impairs', f: function (x) { return x % 2 === 1; } },
      carre: { nom: 'carrés', f: estCarre },
      premier: { nom: 'nombres premiers', f: estPremier },
      compose: { nom: 'nombres composés', f: function (x) { return x > 1 && !estPremier(x); } }
    };
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].forEach(function (k) { p['m' + k] = { nom: 'multiples de ' + k, f: function (x) { return x % k === 0; } }; });
    [1, 2, 3].forEach(function (k) { p['ch' + k] = { f: function (x) { return String(x).length === k; } }; });
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (d) {
      p['u' + d] = { f: function (x) { return x % 10 === d; } };                                   // même chiffre des unités
      if (d) p['d' + d] = { f: function (x) { return x >= 10 && Math.floor(x / 10) % 10 === d; } };   // même chiffre des dizaines
      if (d) p['c' + d] = { f: function (x) { return x >= 100 && Math.floor(x / 100) === d; } };      // même chiffre des centaines
    });
    return p;
  })();
  var PROPS_IDS = Object.keys(PROPS), PROPS_FACILES = ['pair', 'impair', 'ch1', 'ch2', 'ch3', 'm5', 'm10'];

  function intrusUnique(vals, k) {
    var n = vals.length, i, j, nbr, hors;
    for (i = 0; i < PROPS_IDS.length; i++) {
      nbr = 0; hors = -1;
      for (j = 0; j < n; j++) { if (PROPS[PROPS_IDS[i]].f(vals[j])) nbr++; else hors = j; }
      if (nbr === n - 1 && hors !== k) return false;
    }
    return true;
  }
  /** L'intrus saute-t-il aux yeux pour une raison plus simple que la règle visée (parité, longueur, finit par 0 ou 5) ? */
  function intrusFacile(vals, k, idP) {
    var n = vals.length;
    return PROPS_FACILES.some(function (id) {
      if (id === idP) return false;
      var f = PROPS[id].f, nbr = vals.filter(f).length;
      return (nbr === n - 1 && !f(vals[k])) || (nbr === 1 && f(vals[k]));
    });
  }
  // [niveau min, niveau max, propriété partagée, valeur min, valeur max]
  var INTRUS = [
    [1, 2, 'pair', 2, 12], [1, 2, 'impair', 1, 13],
    [3, 4, 'pair', 10, 48], [3, 4, 'impair', 11, 49], [3, 4, 'm10', 10, 90],
    [5, 8, 'm5', 5, 70], [5, 8, 'm3', 3, 36], [5, 6, 'pair', 30, 98], [7, 8, 'impair', 31, 99], [7, 8, 'm4', 4, 48],
    [9, 12, 'm4', 12, 72], [9, 12, 'm6', 6, 78], [9, 12, 'm9', 9, 99], [9, 12, 'carre', 1, 100], [9, 12, 'm3', 27, 75],
    [13, 16, 'm7', 7, 91], [13, 16, 'm8', 8, 104], [13, 16, 'premier', 3, 59], [13, 16, 'carre', 16, 169], [13, 16, 'm6', 42, 132],
    [17, 20, 'm7', 49, 154], [17, 20, 'm8', 56, 168], [17, 20, 'm9', 63, 189], [17, 20, 'premier', 11, 97], [17, 20, 'm12', 36, 168], [17, 20, 'm13', 26, 156], [17, 20, 'm11', 99, 220]
  ];

  function genIntrus(niv, rnd) {
    var n = niv <= 8 ? 4 : niv <= 16 ? 5 : 6, p = palier(niv), dispo = INTRUS.filter(function (s) { return niv >= s[0] && niv <= s[1]; });
    var k, s, f, dedans, dehors, vals, x, pos, ok = false;
    for (k = 0; k < 900 && !ok; k++) {
      if (k % 90 === 0) {
        s = U.choisir(dispo, rnd); f = PROPS[s[2]].f; dedans = []; dehors = [];
        for (x = s[3]; x <= s[4]; x++) (f(x) ? dedans : dehors).push(x);
      }
      if (dedans.length < n - 1 || !dehors.length) continue;
      vals = U.melanger(dedans, rnd).slice(0, n - 1); pos = E(rnd, 0, n - 1); vals.splice(pos, 0, U.choisir(dehors, rnd));
      ok = intrusUnique(vals, pos) && !(p >= 2 && intrusFacile(vals, pos, s[2]));
    }
    if (!ok) { s = [0, 0, 'pair']; vals = [4, 8, 14, 20, 26, 32].slice(0, n - 1); pos = E(rnd, 0, n - 1); vals.splice(pos, 0, 11); }
    return { variante: s[2], regle: PROPS[s[2]].nom, choix: vals, juste: [pos], secours: !ok };
  }

  // ====================================================================== motif de runes
  var RUNES = [
    'M7 21V4L17 10V21',                         // uruz
    'M6 4L18 20M18 4L6 20',                     // gebo
    'M12 3L20 12L12 21L4 12Z',                  // ingwaz
    'M12 3V21M12 12L6 5M12 12L18 5',            // algiz
    'M16 3L8 9L16 15L8 21',                     // sowilo
    'M12 3V21M6 9L12 3L18 9',                   // tiwaz
    'M5 4V20L19 4V20Z',                         // dagaz
    'M8 21V3L16 8L8 13L16 21',                  // raido
    'M8 3V21M8 10L16 5M8 15L16 10',             // fehu
    'M6 21L17 9L12 3L7 9L18 21',                // othala
    'M6 21V4L12 10L18 4V21',                    // ehwaz
    'M7 3V21M17 3V21M7 9L17 15'                 // hagalaz
  ];
  var MOTIFS = [['AB'], ['ABC', 'AAB', 'ABB'], ['ABAC', 'AABC', 'ABCD', 'ABBC', 'AABB', 'ABCB']];

  function periodique(s) {   // période q attestée au moins trois fois
    for (var q = 1, n = s.length; q <= n - 3; q++) { var ok = true; for (var i = q; i < n; i++) if (s[i] !== s[i - q]) { ok = false; break; } if (ok) return true; }
    return false;
  }
  /** Le motif complet est-il régulier ? Ligne : runes et teintes périodiques. Grille : chaque rangée et chaque colonne tout pareil ou tout différent. */
  function motifRegulier(forme, cases) {
    return ['r', 'c'].every(function (cle) {
      var s = cases.map(function (k) { return k[cle]; }), i, a, b;
      if (forme !== 'grille') return periodique(s);
      for (i = 0; i < 3; i++) {
        a = {}; b = {}; a[s[3 * i]] = a[s[3 * i + 1]] = a[s[3 * i + 2]] = 1; b[s[i]] = b[s[i + 3]] = b[s[i + 6]] = 1;
        if (Object.keys(a).length === 2 || Object.keys(b).length === 2) return false;
      }
      return true;
    });
  }

  function genMotif(niv, rnd) {
    var p = palier(niv), k, R, C, m, n, i, cases, trou, bon, choix, forme, v, ok = false, autreR, autreC, pr, pc, lettres, juste;
    for (k = 0; k < 300 && !ok; k++) {
      R = U.melanger(RUNES.map(function (x, j) { return j; }), rnd); C = U.melanger([0, 1, 2], rnd); forme = 'ligne';
      if (p <= 2) {
        m = p === 0 && niv >= 3 && rnd() < 0.5 ? U.choisir(MOTIFS[1].slice(1), rnd) : U.choisir(MOTIFS[p], rnd);
        n = m.length === 2 ? 6 : m.length === 3 ? 7 : 8; v = m; cases = [];
        for (i = 0; i < n; i++) cases.push({ r: R[m.charCodeAt(i % m.length) - 65], c: 0 });
        trou = (niv <= 2 || (p === 0 && m.length === 3) || (p === 1 && niv <= 6)) ? n - 1 : p === 2 && niv <= 10 ? E(rnd, n - 2, n - 1) : E(rnd, 1, n - 1);
        lettres = []; for (i = 0; i < m.length; i++) if (lettres.indexOf(R[m.charCodeAt(i) - 65]) < 0) lettres.push(R[m.charCodeAt(i) - 65]);
        for (i = 0; lettres.length < 4; i++) if (lettres.indexOf(R[i]) < 0) lettres.push(R[i]);
        choix = lettres.map(function (r) { return { r: r, c: 0 }; });
      } else {
        if (p === 3) {
          pr = rnd() < 0.5 ? 2 : 3; pc = 5 - pr; n = 7; v = 'deux_' + pr + pc; cases = [];
          for (i = 0; i < n; i++) cases.push({ r: R[i % pr], c: C[i % pc] });
          trou = niv <= 14 ? n - 1 : E(rnd, 2, n - 1);
        } else {
          forme = 'grille'; v = niv <= 18 ? 'grille_colonnes' : 'grille_latine'; cases = [];
          for (i = 0; i < 9; i++) cases.push({ r: R[(i % 3 + Math.floor(i / 3)) % 3], c: C[niv <= 18 ? i % 3 : (i % 3 + 2 * Math.floor(i / 3)) % 3] });
          trou = niv <= 18 ? 8 : E(rnd, 0, 8);
        }
        bon = cases[trou];
        autreR = U.choisir(cases.filter(function (x) { return x.r !== bon.r; }), rnd).r;
        autreC = U.choisir(cases.filter(function (x) { return x.c !== bon.c; }), rnd).c;
        choix = [{ r: bon.r, c: bon.c }, { r: bon.r, c: autreC }, { r: autreR, c: bon.c }, { r: autreR, c: autreC }];
      }
      bon = cases[trou]; choix = U.melanger(choix, rnd);
      juste = -1; ok = true;
      for (i = 0; i < 4; i++) {
        var plein = cases.slice(); plein[trou] = choix[i];
        if (choix[i].r === bon.r && choix[i].c === bon.c) { juste = i; if (!motifRegulier(forme, plein)) ok = false; }
        else if (motifRegulier(forme, plein)) ok = false;
      }
      if (juste < 0) ok = false;
    }
    if (!ok) {
      cases = [0, 1, 0, 1, 0, 1].map(function (x) { return { r: R[x], c: 0 }; }); trou = 5; forme = 'ligne'; v = 'AB';
      choix = [{ r: R[1], c: 0 }, { r: R[0], c: 0 }, { r: R[2], c: 0 }, { r: R[3], c: 0 }]; juste = 0;
    }
    cases = cases.map(function (x, j) { return j === trou ? null : x; });
    return { variante: v, forme: forme, cases: cases, choix: choix, juste: [juste], secours: !ok };
  }

  // ====================================================================== fabrique commune
  var GENERATEURS = { suite: genSuite, calcul: genCalcul, comparaison: genComparaison, ordre: genOrdre, intrus: genIntrus, motif: genMotif };

  /** Casse-tête du niveau `niv` pour la famille donnée : données pures (sérialisables), bonne réponse dans `juste` (indices de `choix`). */
  function generer(niv, rnd, famille) {
    var c = GENERATEURS[famille](niv, rnd);
    c.famille = famille; c.niveau = niv; c.mode = famille === 'ordre' ? 'ordre' : 'choix';
    c.limite = tempsLimite(niv, c);
    return c;
  }

  /** Ordre des familles : un sac des six, mélangé, vidé puis rempli à nouveau ; jamais deux fois de suite la même. */
  function tirageFamilles(rnd) {
    var sac = [], derniere = null;
    return function () {
      if (!sac.length) { sac = U.melanger(FAMILLES, rnd); if (sac[sac.length - 1] === derniere) { sac[sac.length - 1] = sac[0]; sac[0] = derniere; } }
      return (derniere = sac.pop());
    };
  }

  // ====================================================================== dessin
  /** Rune gravée : ombre décalée, halo large et trait, sans filtre (léger à dessiner). */
  function rune(r, c) {
    var d = RUNES[r];
    return '<svg class="jx-rune jx-c' + c + '" viewBox="0 0 24 24" aria-hidden="true"><path class="jx-ombre" d="' + d + '" transform="translate(0 1.3)"/><path class="jx-halo" d="' + d + '"/><path d="' + d + '"/></svg>';
  }
  var SVG_SABLIER = '<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M2.5 1.5h11M2.5 16.5h11M4 1.5c0 5 4 5.5 4 7.5s-4 2.5-4 7.5M12 1.5c0 5-4 5.5-4 7.5s4 2.5 4 7.5"/></svg>';
  var SVG_BALANCE = '<svg viewBox="0 0 120 74" aria-hidden="true"><path d="M60 14V62M42 66H78M48 62H72"/><g class="jx-fleau"><path d="M20 14H100M20 14L8 42M20 14L32 42M100 14L88 42M100 14L112 42"/><path class="jx-plateau" d="M5 42H35Q20 56 5 42ZM85 42H115Q100 56 85 42Z"/></g><circle cx="60" cy="14" r="4"/></svg>';
  var SVG_LOUPE = '<svg viewBox="0 0 80 74" aria-hidden="true"><circle cx="34" cy="31" r="21"/><path d="M50 47L70 67"/><path class="jx-fin" d="M27 26c0-5 3-8 7-8s7 3 7 7c0 6-7 5-7 11M34 43v.5"/></svg>';

  var CSS = [
    '.jx{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:6px 14px 14px;--jx-ht:96px;--jx-case:44px;--jx-pmax:320px}',
    '.jx-enonce{flex:1 1 auto;min-height:128px;max-height:var(--jx-pmax);display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 10px 12px;text-align:center}',
    '.jx-famille{flex:0 0 auto;display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:800;letter-spacing:.04em;color:var(--encre2)}',
    '.jx-famille::before,.jx-famille::after{content:"";width:28px;height:2px;border-radius:1px;background:linear-gradient(90deg,transparent,var(--or3))}',
    '.jx-famille::after{transform:scaleX(-1)}',
    '.jx-consigne{flex:0 0 auto;font-family:var(--f-titre);font-weight:800;font-size:27px;line-height:1.05;color:var(--encre)}',
    '.jx-contenu{flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}',
    '.jx-ligne{flex:0 0 auto;display:inline-flex;align-items:center;gap:.4em;white-space:nowrap;font-family:var(--f-titre);font-weight:800;font-size:46px;line-height:1;color:var(--encre)}',
    '.jx-egal{color:var(--encre2)}',
    '.jx-trou{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:1.3em;height:1.3em;padding:0 .14em;border:2px dashed var(--or3);border-radius:8px;background:rgba(255,248,220,.62);color:var(--or3);font-family:var(--f-titre);font-weight:800}',
    '.jx-trou.jx-ok{border:2px solid #1C6A3E;color:#145231;background:rgba(150,235,185,.6)}',
    '.jx-trou.jx-ko{border:2px solid var(--rouge2);color:var(--rouge2);background:rgba(255,205,185,.6)}',
    '.jx-regle{font-size:19px;font-weight:800;line-height:1.15;color:var(--encre);padding:0 6px}',
    '.jx-regle small{display:block;font-size:14px;font-weight:700;color:var(--encre2)}',
    /* motif : petites tablettes de pierre sur le parchemin */
    '.jx-file{flex:0 0 auto;display:flex;gap:5px}',
    '.jx-grille{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,var(--jx-case));gap:5px}',
    '.jx-case{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:var(--jx-case);height:var(--jx-case);border-radius:7px;background:linear-gradient(170deg,#5A5361,#3A3441 55%,#2A2530);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -2px 0 rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.45)}',
    '.jx-case.jx-trou{min-width:0;padding:0;background:rgba(255,248,220,.62);box-shadow:none;font-size:calc(var(--jx-case)*.62);line-height:1}',
    '.jx-case.jx-ok,.jx-case.jx-ko{background:linear-gradient(170deg,#5A5361,#3A3441 55%,#2A2530)}',
    '.jx-case.jx-ok{border-color:#3FBF78;box-shadow:0 0 8px rgba(52,168,102,.9)}',
    '.jx-case.jx-ko{border-color:#E8533F;box-shadow:0 0 8px rgba(200,60,40,.8)}',
    '.jx-rune{display:block;width:76%;height:76%;fill:none;stroke:currentColor;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round;overflow:visible}',
    '.jx-rune .jx-ombre{stroke:rgba(0,0,0,.8)}.jx-rune .jx-halo{stroke-width:6.5;opacity:.2}',
    '.jx-c0{color:#FFD469}.jx-c1{color:#FF7254}.jx-c2{color:#7CB8FF}',
    /* illustrations à l\'encre */
    '.jx-balance,.jx-loupe{flex:0 0 auto;height:min(100%,96px);aspect-ratio:120/74}',
    '.jx-loupe{aspect-ratio:80/74;height:min(100%,84px)}',
    '.jx-balance svg,.jx-loupe svg{display:block;width:100%;height:100%;overflow:visible;fill:none;stroke:var(--encre2);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}',
    '.jx-balance circle{fill:var(--or2);stroke:var(--encre)}',
    '.jx-plateau{fill:rgba(169,112,15,.4)}',
    '.jx-loupe circle{fill:rgba(255,248,220,.55)}.jx-loupe .jx-fin{stroke-width:3.6;stroke:var(--or3)}',
    '.jx-fleau{transform-box:view-box;transform-origin:60px 14px;transition:transform .28s cubic-bezier(.3,1.6,.5,1)}',
    '.jx-balance.jx-g .jx-fleau{transform:rotate(-9deg)}.jx-balance.jx-d .jx-fleau{transform:rotate(9deg)}',
    '.jx-marches{flex:0 0 auto;display:flex;align-items:flex-end;gap:8px;height:min(100%,84px)}',
    '.jx-marches i{display:block;width:26px;border-radius:4px 4px 2px 2px;background:rgba(90,64,40,.22);box-shadow:inset 0 0 0 2px var(--encre2);transition:background .12s}',
    '.jx-marches i.jx-ok{background:linear-gradient(180deg,#FFE08A,#D9A236 60%,#A9700F);box-shadow:inset 0 0 0 2px #5A3606,0 0 10px rgba(255,200,80,.75)}',
    '.jx-marches i.jx-ko{background:rgba(181,48,31,.45);box-shadow:inset 0 0 0 2px var(--rouge2)}',
    /* jauge du casse-tête */
    '.jx-sablier{flex:0 0 auto;display:flex;align-items:center;gap:8px}',
    '.jx-ico{flex:0 0 auto;display:block;width:14px;height:17px}',
    '.jx-ico svg{display:block;width:100%;height:100%;fill:none;stroke:var(--or);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
    '.jx .jx-jauge{flex:1 1 auto;height:12px}.jx .jx-jauge>i{transition:none;width:100%}',
    '.jx-sablier.jx-presse .jx-ico{animation:jx-bat .4s infinite alternate}',
    /* tuiles de réponse */
    '.jx-reponses{flex:0 0 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:var(--jx-ht);gap:10px;height:calc(var(--jx-ht)*2 + 10px);align-content:center}',
    '.jx-reponses.jx-trois{grid-template-columns:repeat(6,minmax(0,1fr))}',
    '.jx-reponses.jx-trois .jx-tuile{grid-column:span 2;font-size:33px}',
    '.jx-reponses.jx-duel{grid-template-rows:minmax(0,1fr) 60px}',
    '.jx-reponses.jx-duel .jx-tuile{font-size:34px}',
    '.jx-reponses.jx-duel .jx-egales{grid-column:1 / span 2;flex-direction:row;gap:10px;font-family:var(--f-texte);font-size:20px;font-weight:800}',
    '.jx-egales .jx-txt{gap:10px}',
    '.jx-egales b{font-family:var(--f-titre);font-size:30px;line-height:.8;color:var(--or)}',
    '.jx-tuile{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;box-sizing:border-box;font-family:var(--f-titre);font-weight:800;font-size:40px;line-height:1;cursor:pointer;-webkit-user-select:none;user-select:none;transition:transform .06s,opacity .15s}',
    '.jx-tuile.bois{color:var(--ivoire);text-shadow:0 -1px 0 rgba(0,0,0,.85),0 1px 0 rgba(255,225,170,.3)}',
    '.jx-pierre{background:radial-gradient(130% 90% at 28% 10%,rgba(255,255,255,.2),transparent 58%),linear-gradient(172deg,#7C7684 0%,#5A5462 48%,#3C3743 100%);border:1px solid #15101A;border-radius:10px;box-shadow:inset 0 2px 0 rgba(255,255,255,.24),inset 0 -4px 0 rgba(0,0,0,.34),0 4px 0 #120E16,0 8px 14px rgba(0,0,0,.5);color:var(--ivoire);text-shadow:0 -1px 0 rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.2)}',
    '.jx-txt{display:inline-flex;align-items:center;white-space:nowrap}',
    '.jx-grav{display:flex;align-items:center;justify-content:center;width:calc(var(--jx-ht)*.66);height:calc(var(--jx-ht)*.66)}',
    '.jx-frac{display:inline-flex;flex-direction:column;align-items:center;line-height:1}',
    '.jx-frac b{padding:0 .3em}.jx-frac b:first-child{padding-bottom:.06em;border-bottom:3px solid currentColor;margin-bottom:.08em}',
    '.jx-valeur{font-family:var(--f-texte);font-size:15px;font-weight:800;color:var(--or);text-shadow:0 1px 0 rgba(0,0,0,.8)}',
    '.jx-rang{position:absolute;right:6px;top:5px;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:var(--or);color:#3A2108;font:800 13px/20px var(--f-texte);text-shadow:none;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.6)}',
    '.jx-touche{display:none;position:absolute;left:6px;top:5px;min-width:18px;height:18px;border-radius:4px;background:rgba(0,0,0,.42);color:var(--ivoire2);font:700 12px/18px var(--f-texte);text-shadow:none;text-align:center}',
    '@media (hover:hover) and (pointer:fine){.jx-touche{display:block}}',
    '.jx-tuile.jx-enfonce{transform:translateY(3px)}',
    '.jx-tuile.jx-fait{color:var(--or);box-shadow:0 0 0 2px var(--or2),0 0 16px rgba(255,190,70,.7),inset 0 0 18px rgba(255,190,70,.25)}',
    '.jx-tuile.jx-bon{color:#DFFFEA;box-shadow:0 0 0 2px #7BE3A4,0 0 18px rgba(95,220,140,.9),inset 0 0 20px rgba(52,168,102,.6)}',
    '.jx-tuile.jx-faux{box-shadow:0 0 0 2px #FF8A70,0 0 16px rgba(240,80,60,.85),inset 0 0 20px rgba(142,36,24,.7);animation:jx-secoue .32s}',
    '.jx-tuile.jx-juste{box-shadow:0 0 0 2px var(--or),0 0 18px rgba(255,190,70,.9),inset 0 0 16px rgba(255,190,70,.3)}',
    '.jx-tuile.jx-eteinte{opacity:.42}',
    '.jx-neuf .jx-contenu>*,.jx-neuf .jx-tuile{animation:jx-entree .16s ease-out backwards}',
    '@keyframes jx-entree{from{opacity:0;transform:translateY(7px)}}',
    '@keyframes jx-secoue{20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}',
    '@keyframes jx-bat{to{transform:scale(1.25)}}'
  ].join('\n');

  function styles() {
    if (document.getElementById('jx-style')) return;
    var s = document.createElement('style'); s.id = 'jx-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  // ====================================================================== séance
  function lancer(zone, opts) {
    styles();
    opts = opts || {};
    var hud = opts.hud, rnd = U.rng(opts.graine);
    var arrete = false, rendu = false, raf = 0, minuteries = [], observateur = null;
    var etat = 'decompte';                       // 'decompte' | 'actif' | 'retour' | 'fin'
    var niveau = 1, reussis = 0, vies = VIES, serie = 0, meilleure = 0, erreurs = 0, tardifs = 0, sommeTemps = 0;
    var numero = 0, casse = null, etape = 0, faits = [], tuiles = [], trou = null, tDebut = 0, tCasse = 0, limite = 0;
    var prochaineFamille = tirageFamilles(rnd);

    // ----- structure fixe : parchemin de l'énoncé, jauge du casse-tête, tuiles de réponse
    var eFamille = el('div', { class: 'jx-famille', text: 'Réflexion' });
    var eConsigne = el('div', { class: 'jx-consigne', text: 'Touche la bonne réponse' });
    var eContenu = el('div', { class: 'jx-contenu' }, el('div', { class: 'jx-file', style: '--jx-case:50px' }, [3, 5, 9].map(function (r, i) { return el('span', { class: 'jx-case', html: rune(r, i) }); })));
    var eJauge = el('i');
    var eBarre = el('div', { class: 'jauge bleue jx-jauge' }, eJauge);
    var eSablier = el('div', { class: 'jx-sablier' }, el('span', { class: 'jx-ico', html: SVG_SABLIER }), eBarre);
    var eReponses = el('div', { class: 'jx-reponses' });
    var racine = el('div', { class: 'jx' }, el('div', { class: 'jx-enonce parch' }, eFamille, eConsigne, eContenu), eSablier, eReponses);
    zone.appendChild(racine);

    function apres(ms, f) {
      var id = setTimeout(function () { minuteries.splice(minuteries.indexOf(id), 1); if (!arrete) f(); }, ms);
      minuteries.push(id);
    }
    function viderMinuteries() { minuteries.forEach(clearTimeout); minuteries = []; }

    // ----- tailles : tout se déduit de la zone
    function retrecir(noeud, base, mini, largeur) {
      var t = base, k;
      noeud.style.fontSize = t + 'px';
      for (k = 0; k < 8 && t > mini && noeud.offsetWidth > largeur; k++) { t = Math.max(mini, Math.floor(t * largeur / noeud.offsetWidth)); noeud.style.fontSize = t + 'px'; }
    }
    /** Laisse libre, si la place le permet, la bande où le bandeau fait clignoter ses messages (34 % du cadre) :
        « Niveau 5 » ou « Raté » ne masquent alors ni l'énoncé ni la solution. Renvoie la hauteur utile du contenu. */
    function degager() {
      var cadre = hud.racine || zone.parentNode, besoin = casse && casse.forme === 'grille' ? 134 : 100, r, bas, c, marge = 0;
      eContenu.style.paddingTop = '0px';
      if (cadre && cadre.getBoundingClientRect) {
        r = cadre.getBoundingClientRect(); bas = r.top + 0.34 * r.height + 54; c = eContenu.getBoundingClientRect();
        if (bas > c.top && c.bottom - bas >= besoin) { marge = Math.round(bas - c.top); eContenu.style.paddingTop = marge + 'px'; }
      }
      return eContenu.clientHeight - marge;
    }
    function ajuster() {
      var L = eContenu.clientWidth - 6, H = degager(), x, n;
      if (L <= 0) return;
      if ((x = eContenu.querySelector('.jx-ligne'))) retrecir(x, 46, 16, L);
      if (casse && casse.famille === 'motif' && (x = eContenu.firstChild)) {
        n = casse.cases.length;
        x.style.setProperty('--jx-case', Math.max(24, Math.floor(casse.forme === 'grille' ? Math.min(52, (H - 12) / 3) : Math.min(52, (L - (n - 1) * 5) / n))) + 'px');
      }
      tuiles.forEach(function (t) {
        var s = t.firstChild, trois = eReponses.className.indexOf('jx-trois') >= 0, duel = eReponses.className.indexOf('jx-duel') >= 0;
        if (s && s.className === 'jx-txt' && t.className.indexOf('jx-egales') < 0) retrecir(s, duel ? 34 : trois ? 33 : 40, 15, t.clientWidth - 22);
      });
    }
    function mesurer() {
      var H = zone.clientHeight;
      if (!H) return;
      racine.style.setProperty('--jx-ht', Math.round(U.borner(H * 0.16, 58, 112)) + 'px');
      racine.style.setProperty('--jx-pmax', Math.round(Math.max(200, H * 0.46)) + 'px');
      ajuster();
    }
    if (typeof ResizeObserver === 'function') { observateur = new ResizeObserver(mesurer); observateur.observe(zone); }
    else window.addEventListener('resize', mesurer);
    mesurer();

    // ----- affichage d'un casse-tête
    function tuile(i, classe, contenu) {
      var t = el('div', { class: 'jx-tuile ' + classe, role: 'button', 'data-i': i }, el('span', { class: 'jx-txt' }, contenu), el('span', { class: 'jx-touche', text: String(i + 1) }));
      t.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); toucher(i);
      });
      return t;
    }
    function expression(x) {
      if (x.frac) return el('span', { class: 'jx-frac' }, el('b', { text: String(x.frac[0]) }), el('b', { text: String(x.frac[1]) }));
      return x.txt;
    }
    function afficher(c) {
      var n = c.choix.length, i, ligne, t, ch;
      AG.vider(eContenu); AG.vider(eReponses); tuiles = []; trou = null;
      eFamille.textContent = NOMS[c.famille]; eConsigne.textContent = CONSIGNES[c.famille];
      eReponses.className = 'jx-reponses' + (c.famille === 'comparaison' ? ' jx-duel' : n === 4 ? '' : ' jx-trois');
      if (c.famille === 'suite' || c.famille === 'calcul') {
        trou = el('span', { class: 'jx-trou', text: '?' }); ligne = el('div', { class: 'jx-ligne' });
        if (c.famille === 'suite') c.termes.forEach(function (x) { ligne.appendChild(el('span', { text: nb(x) })); });
        else { ligne.appendChild(el('span', { text: c.txt })); ligne.appendChild(el('span', { class: 'jx-egal', text: '=' })); }
        ligne.appendChild(trou); eContenu.appendChild(ligne);
      } else if (c.famille === 'comparaison') eContenu.appendChild(el('div', { class: 'jx-balance', html: SVG_BALANCE }));
      else if (c.famille === 'intrus') eContenu.appendChild(el('div', { class: 'jx-loupe', html: SVG_LOUPE }));
      else if (c.famille === 'ordre') {
        ligne = el('div', { class: 'jx-marches' });
        for (i = 0; i < n; i++) ligne.appendChild(el('i', { style: 'height:' + Math.round(30 + 70 * i / (n - 1)) + '%' }));
        eContenu.appendChild(ligne);
      } else {
        ligne = el('div', { class: c.forme === 'grille' ? 'jx-grille' : 'jx-file' });
        c.cases.forEach(function (k) {
          if (k) ligne.appendChild(el('span', { class: 'jx-case', html: rune(k.r, k.c) }));
          else { trou = el('span', { class: 'jx-case jx-trou', text: '?' }); ligne.appendChild(trou); }
        });
        eContenu.appendChild(ligne);
      }
      for (i = 0; i < n; i++) {
        ch = c.choix[i];
        if (c.famille === 'comparaison') t = ch.egal ? tuile(i, 'jx-pierre jx-egales', [el('b', { text: '=' }), 'Égales']) : tuile(i, 'bois', expression(ch));
        else if (c.famille === 'motif') t = tuile(i, 'jx-pierre', el('span', { class: 'jx-grav', html: rune(ch.r, ch.c) }));
        else t = tuile(i, c.famille === 'ordre' ? 'jx-pierre' : 'bois', nb(ch));
        if (n === 5 && i >= 3) t.style.gridColumn = (i === 3 ? 2 : 4) + ' / span 2';
        tuiles.push(t); eReponses.appendChild(t);
      }
      racine.classList.remove('jx-neuf'); void racine.offsetWidth; racine.classList.add('jx-neuf');
      jauge(1); ajuster();
    }
    function jauge(f) {
      eJauge.style.width = (U.borner(f, 0, 1) * 100).toFixed(1) + '%';
      var presse = f < 0.3;
      if (presse !== (eBarre.className.indexOf('rouge') >= 0)) {
        eBarre.className = 'jauge jx-jauge ' + (presse ? 'rouge' : 'bleue');
        eSablier.className = 'jx-sablier' + (presse ? ' jx-presse' : '');
      }
    }

    // ----- déroulement
    function suivant() {
      if (arrete || etat === 'fin') return;
      casse = generer(niveau, rnd, prochaineFamille());
      numero++; etape = 0; faits = []; limite = casse.limite * 1000;
      afficher(casse);
      tCasse = performance.now(); etat = 'actif';
    }
    function marquerRang(i, rang) { tuiles[i].appendChild(el('span', { class: 'jx-rang', text: String(rang) })); }

    function toucher(i) {
      var c = casse, t = performance.now(), n;
      if (etat !== 'actif' || !c || i < 0 || i >= tuiles.length || t - tCasse < GARDE) return;
      if (c.mode !== 'ordre') { if (i === c.juste[0]) reussir(i); else echouer('erreur', i); return; }
      if (faits[i]) return;
      if (i !== c.juste[etape]) { echouer('erreur', i); return; }
      n = c.juste.length;
      faits[i] = true; etape++; tuiles[i].classList.add('jx-fait'); marquerRang(i, etape);
      if (eContenu.firstChild && eContenu.firstChild.children[etape - 1]) eContenu.firstChild.children[etape - 1].className = 'jx-ok';
      if (etape >= n - 1) {                       // la dernière pierre va de soi
        if (etape === n - 1) { faits[c.juste[n - 1]] = true; tuiles[c.juste[n - 1]].classList.add('jx-fait'); marquerRang(c.juste[n - 1], n); if (eContenu.firstChild.children[n - 1]) eContenu.firstChild.children[n - 1].className = 'jx-ok'; etape = n; }
        reussir(i);
      } else AG.son.jouer('ok');
    }

    /** Montre la solution dans l'énoncé et sur les tuiles. */
    function reveler(bon, touchee) {
      var c = casse, j = c.juste[0], x;
      if (c.mode === 'ordre') {
        c.juste.forEach(function (idx, rang) {
          if (!faits[idx]) { marquerRang(idx, rang + 1); if (!bon && eContenu.firstChild.children[rang]) eContenu.firstChild.children[rang].className = 'jx-ko'; }
          tuiles[idx].classList.add(bon ? 'jx-bon' : idx === touchee ? 'jx-faux' : faits[idx] ? 'jx-fait' : 'jx-juste');
        });
        return;
      }
      tuiles.forEach(function (t, i) { t.classList.add(i === j ? (bon ? 'jx-bon' : 'jx-juste') : i === touchee ? 'jx-faux' : 'jx-eteinte'); });
      if (c.famille === 'suite' || c.famille === 'calcul') { trou.textContent = nb(c.choix[j]); trou.classList.add(bon ? 'jx-ok' : 'jx-ko'); ajuster(); }
      else if (c.famille === 'motif') { trou.innerHTML = rune(c.choix[j].r, c.choix[j].c); trou.classList.add(bon ? 'jx-ok' : 'jx-ko'); }
      else if (c.famille === 'intrus') { AG.vider(eContenu); eContenu.appendChild(el('div', { class: 'jx-regle' }, el('small', { text: 'Les autres sont des' }), c.regle)); }
      else {
        eContenu.firstChild.classList.add(j === 0 ? 'jx-g' : j === 1 ? 'jx-d' : 'jx-eq');
        for (x = 0; x < 2; x++) if (c.choix[x].frac || !/^\d+$/.test(c.choix[x].txt)) tuiles[x].appendChild(el('span', { class: 'jx-valeur', text: c.choix[x].frac ? '≈ ' + U.dec(c.choix[x].val, 2) : '= ' + nb(c.choix[x].val) }));
      }
    }

    function reussir(i) {
      etat = 'retour'; sommeTemps += performance.now() - tCasse;
      reussis = niveau; serie++; if (serie > meilleure) meilleure = serie;
      reveler(true, i);
      hud.score(serie >= 2 ? 'Série ' + serie : '');
      if (niveau >= NIVEAUX) { hud.message('Parfait !'); AG.son.jouer('parfait'); finir(); return; }
      niveau++; hud.niveau(niveau); hud.message('Niveau ' + niveau); AG.son.jouer('niveau');
      apres(T_BON, suivant);
    }
    function echouer(cause, i) {
      etat = 'retour'; vies--; serie = 0;
      if (cause === 'temps') tardifs++; else erreurs++;
      hud.vies(vies, VIES); hud.score('');
      hud.message(cause === 'temps' ? 'Trop tard' : 'Raté', 'mauvais');
      reveler(false, i);
      if (vies <= 0) { finir(); return; }
      AG.son.jouer('rate');
      apres(T_RATE, suivant);
    }
    function finir() {
      if (etat === 'fin') return;
      var avance = reussis < NIVEAUX && casse && casse.mode === 'ordre' && etape < casse.juste.length ? Math.min(0.9, etape / casse.juste.length) : 0;
      etat = 'fin'; viderMinuteries(); cancelAnimationFrame(raf); raf = 0;
      window.removeEventListener('keydown', surTouche);
      if (reussis < NIVEAUX) AG.son.jouer('fin');
      var resultat = {
        niveau: reussis, progression: Math.round(avance * 100) / 100,
        details: {
          'Casse-têtes résolus': reussis, 'Erreurs': erreurs, 'Temps écoulés': tardifs, 'Meilleure série': meilleure,
          'Temps moyen de réponse': reussis ? U.dec(sommeTemps / reussis / 1000, 1) + ' s' : '—'
        }
      };
      apres(T_FIN, function () { if (rendu) return; rendu = true; if (typeof opts.surFin === 'function') opts.surFin(resultat); });
    }

    function boucle() {
      if (arrete || etat === 'fin') return;
      raf = requestAnimationFrame(boucle);
      var t = performance.now(), ecoule = t - tDebut, f;
      hud.temps(1 - ecoule / DUREE);
      if (ecoule >= DUREE) { hud.message('Temps écoulé', 'mauvais'); if (etat === 'actif') reveler(false, -1); finir(); return; }
      if (etat === 'actif') { f = 1 - (t - tCasse) / limite; jauge(f); if (f <= 0) echouer('temps', -1); }
    }

    function surTouche(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || etat !== 'actif' || !casse) return;
      var i = -1;
      if (/^[1-9]$/.test(e.key)) i = parseInt(e.key, 10) - 1;
      else if (casse.famille === 'comparaison') i = e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowDown' || e.key === '=') ? 2 : -1;
      if (i < 0 || i >= tuiles.length) return;
      e.preventDefault(); toucher(i);
    }

    hud.niveau(1); hud.temps(1); hud.vies(VIES, VIES); hud.score('');
    window.addEventListener('keydown', surTouche);
    Promise.resolve(hud.decompte()).then(function () {
      if (arrete) return;
      tDebut = performance.now(); raf = requestAnimationFrame(boucle); suivant();
    });

    return {
      arreter: function () {
        if (arrete) return;
        arrete = true; etat = 'fin';
        viderMinuteries(); cancelAnimationFrame(raf); raf = 0;
        if (typeof hud._stopDecompte === 'function') { try { hud._stopDecompte(); } catch (e) { /* rien */ } }
        window.removeEventListener('keydown', surTouche);
        if (observateur) observateur.disconnect(); else window.removeEventListener('resize', mesurer);
        AG.vider(zone);
      },
      /** Pour les essais automatiques : état courant et casse-tête affiché (la bonne réponse est dans casse.juste). */
      essai: function () {
        return {
          numero: numero, etat: etat, niveau: niveau, reussis: reussis, vies: vies, etape: etape, limite: limite / 1000,
          restant: etat === 'actif' ? Math.max(0, (limite - (performance.now() - tCasse)) / 1000) : 0, casse: casse
        };
      }
    };
  }

  AG.jeux.definir({
    id: 'reflexion',
    stat: 'intelligence',
    nom: 'Casse-têtes runiques',
    resume: 'Résous de courts casse-têtes contre la montre.',
    regles: [
      'Touche la bonne réponse avant que la petite jauge ne se vide.',
      'Chaque casse-tête résolu fait monter d’un niveau.',
      'Une erreur ou un temps écoulé coûte une vie : tu en as trois.'
    ],
    lancer: lancer,
    /** Pour les essais : fabrique un casse-tête sans rien afficher. */
    essai: {
      familles: FAMILLES.slice(),
      generer: function (niveau, graine, famille) { var r = U.rng(graine); return generer(niveau, r, famille || U.choisir(FAMILLES, r)); },
      /** Les vingt casse-têtes que voit, pour cette graine, un joueur qui ne se trompe jamais. */
      parcours: function (graine) { var r = U.rng(graine), f = tirageFamilles(r), t = [], n; for (n = 1; n <= NIVEAUX; n++) t.push(generer(n, r, f())); return t; }
    }
  });
})();
