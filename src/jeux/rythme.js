/* Aguerri — mini-jeu « rythme » (précision) : l'orgue d'ébène.
   Quatre colonnes comme un clavier d'orgue vu de dessus. De grandes tuiles d'ébène bordées d'or descendent en file continue,
   une rangée à la fois ; on touche la tuile la plus basse, elle s'éclaire et chante une note de la gamme pentatonique.
   Une faute (case vide, mauvaise tuile, tuile sortie par le bas) coûte un cœur ; trois cœurs par séance.
   Le fichier sépare un moteur pur (ni DOM ni horloge ni Math.random : rejouable et simulable) de l'habillage. Classes CSS préfixées .jr- */
(function () {
  'use strict';
  var AG = window.AG;
  if (!AG || !AG.jeux) return;
  var U = AG.util, el = AG.el, S = AG.son;

  // ---------- réglages
  var NIVEAUX = 20;
  var DUREE = 73;          // secondes de jeu effectif (le décompte ajoute 1,8 s : 75 s au plus)
  var VIES = 3;
  var COLS = 4;
  var LIGNES = 5;          // la zone montre cinq hauteurs de tuile
  var DEPART = 2.4;        // défilement initial (en hauteurs de tuile) : la première tuile arrive avec 1,4 s de marge
  var MANQUE = 5.5;        // une tuile est manquée quand le milieu de sa rangée basse sort par le bas
  var PAUSE = 0.6;         // arrêt après une faute
  var GRACE = 0.45;        // puis aucune tuile ne peut être perdue pendant ce délai
  var TENUE = 2 / 3;       // part d'une tuile longue à laisser passer en la maintenant
  var LONGUE_DEPUIS = 6, DOUBLE_DEPUIS = 12, REPETE_DEPUIS = 9;
  var DECALAGE = [0, 0, 0, 2, 2, 2, 4, 4, 4, 6, 6, 6, 8, 8, 8, 10, 10, 10, 12, 12];   // tonalité : un ton plus haut tous les trois niveaux
  var GAMME = [440, 523.25, 587.33, 659.25];    // la, do, ré, mi : pentatonique mineure, une note par colonne

  /** Réglages du niveau n (1..20). Vitesse en hauteurs de tuile par seconde (= tuiles par seconde pour des tuiles simples). */
  function reglage(n) {
    var t = n - 1;
    return {
      n: n,
      tuiles: 12 + Math.floor(t / 4),                                      // 12 tuiles aux niveaux 1-4, jusqu'à 16 au niveau 17+
      vitesse: 2.2 + 0.27 * t,                                             // 2,2 → 7,3
      pLongue: n < LONGUE_DEPUIS ? 0 : 0.1 + 0.012 * (n - LONGUE_DEPUIS),   // 10 % → 27 %
      pDouble: n < DOUBLE_DEPUIS ? 0 : 0.07 + 0.011 * (n - DOUBLE_DEPUIS),  // 7 % → 16 %
      saut: n < 5 ? 0.12 : n < 10 ? 0.25 : 0.4,                           // part de grands sauts de colonne
      repete: n >= REPETE_DEPUIS ? 0.12 : 0                                // même colonne deux fois de suite : interdit au début
    };
  }

  /** Moteur de la séance : pur. On l'avance avec avancer(T) ; toucher(c, y, id, T) et relacher(id, T) racontent le joueur.
      T en secondes depuis le départ ; y en hauteurs de tuile depuis le haut de la zone (0..5). emettre(type, données) raconte la suite. */
  function creerMoteur(graine, emettre) {
    emettre = emettre || function () {};
    var rnd = U.rng(U.hash('rythme/' + graine));
    var m = {
      T: 0, D: DEPART, fini: false, raison: null, niveau: 1, reussis: 0, vies: VIES,
      tuiles: [], bornes: [], tenues: [], pauseJusqua: 0, graceJusqua: 0,
      serie: 0, meilleure: 0, jouees: 0, fautes: 0, longues: 0, longuesTenues: 0, resultat: null
    };
    var comptes = {}, gen = { r: 0, n: 1, restantes: reglage(1).tuiles, col: -1, type: 'simple', id: 0 };

    // ----- écriture de la partition, tuile après tuile (le tirage est le même quoi que fasse le joueur)
    function colonneSuivante(r) {
      var c = gen.col;
      if (c < 0) return Math.floor(rnd() * COLS);
      if (r.repete && rnd() < r.repete) return c;
      var dir = rnd() < 0.5 ? -1 : 1, pas = rnd() < r.saut ? 3 : (rnd() < 0.35 ? 2 : 1);
      if (c === 0) dir = 1; else if (c === COLS - 1) dir = -1;
      var v = c + dir * pas;
      if (v < 0 || v >= COLS) v = c - dir * pas;
      if (v < 0 || v >= COLS || v === c) v = (c + 1 + Math.floor(rnd() * (COLS - 1))) % COLS;
      return v;
    }
    function produire() {
      var r = reglage(gen.n), u = rnd(), type = 'simple', len = 1, ajout = [], c, c2;
      if (!comptes[gen.n]) comptes[gen.n] = { total: r.tuiles, resolues: 0, jouees: 0 };
      if (gen.restantes === r.tuiles && gen.n > 1) m.bornes.push({ n: gen.n, r: gen.r });
      if (gen.type === 'simple' && u < r.pLongue) { type = 'longue'; len = 2; }
      else if (gen.type === 'simple' && gen.restantes >= 2 && u < r.pLongue + r.pDouble) type = 'double';
      c = colonneSuivante(r);
      if (type === 'double') {
        do { c2 = Math.floor(rnd() * COLS); } while (c2 === c);
        ajout.push({ c: Math.min(c, c2) }, { c: Math.max(c, c2) });
        gen.col = c;
      } else { ajout.push({ c: c }); gen.col = c; }
      ajout.forEach(function (a) {
        m.tuiles.push({ id: ++gen.id, r: gen.r, len: len, c: a.c, type: type, niveau: gen.n, etat: 0, sorti: false, el: null, tenue: null, jumelle: null });
      });
      if (type === 'double') { var k = m.tuiles.length; m.tuiles[k - 1].jumelle = m.tuiles[k - 2]; m.tuiles[k - 2].jumelle = m.tuiles[k - 1]; }
      gen.r += len; gen.type = type; gen.restantes -= ajout.length;
      if (gen.restantes <= 0) { gen.n++; if (gen.n <= NIVEAUX) gen.restantes = reglage(gen.n).tuiles; }
    }
    function generer() { while (gen.n <= NIVEAUX && gen.r < m.D + 3) produire(); }

    // ----- état
    /** Tuiles en attente de la rangée la plus basse (une, ou deux pour une double). */
    m.rangeeBasse = function () {
      var bas = [], r0 = 1e9;
      m.tuiles.forEach(function (t) { if (t.etat === 0 && t.r < r0) r0 = t.r; });
      m.tuiles.forEach(function (t) { if (t.etat === 0 && t.r === r0) bas.push(t); });
      return bas;
    };
    function resoudre(t, ok) {
      var c = comptes[t.niveau]; c.resolues++; if (ok) c.jouees++;
      while (!m.fini && comptes[m.niveau] && comptes[m.niveau].resolues >= comptes[m.niveau].total) {
        m.reussis = m.niveau;
        if (m.niveau >= NIVEAUX) { finir('victoire'); return; }
        m.niveau++;
        emettre('niveau', { n: m.niveau, r: reglage(m.niveau) });
      }
    }
    function faute(cause, info) {
      m.fautes++; m.serie = 0; m.vies--;
      info = info || {}; info.cause = cause; info.vies = m.vies;
      emettre('faute', info);
      if (m.vies <= 0) { finir('vies'); return; }
      m.pauseJusqua = m.T + PAUSE; m.graceJusqua = m.pauseJusqua + GRACE;
    }
    function manquer(lot) {
      lot.forEach(function (t) { t.etat = 2; });
      emettre('manque', { tuiles: lot });
      faute('manque', { tuiles: lot });
      if (!m.fini) lot.forEach(function (t) { resoudre(t, false); });
    }
    function finir(raison) {
      var c = comptes[m.niveau], victoire = raison === 'victoire';
      m.fini = true; m.raison = raison;
      m.resultat = {
        niveau: m.reussis,
        progression: victoire ? 1 : (c && c.total ? U.borner(c.jouees / c.total, 0, 0.99) : 0),
        details: {
          'Tuiles jouées': m.jouees,
          'Fautes': m.fautes,
          'Meilleure série': m.meilleure,
          'Tuiles longues tenues': m.longuesTenues + ' sur ' + m.longues
        }
      };
      emettre('fin', { raison: raison, resultat: m.resultat });
    }
    function verifierTenues() {
      m.tenues.forEach(function (h) {
        if (!h.atteinte && !h.relachee && m.D - h.D0 >= TENUE * h.tuile.len - 1e-9) { h.atteinte = true; m.longuesTenues++; emettre('tenue', { tuile: h.tuile }); }
      });
    }

    /** Avance jusqu'à T : défilement, tuiles sorties par le bas, fin du temps. */
    m.avancer = function (Tn) {
      var garde = 0;
      while (!m.fini && m.T < Tn - 1e-9 && garde++ < 400) {
        var cible = Math.min(Tn, DUREE);
        if (m.T < m.pauseJusqua) { m.T = Math.min(cible, m.pauseJusqua); if (m.T >= DUREE) break; continue; }
        var v = reglage(m.niveau).vitesse, bas = m.rangeeBasse(), t1 = cible, tm = 1e9;
        if (bas.length) {
          var Dm = bas[0].r + MANQUE, tc = m.D >= Dm ? m.T : m.T + (Dm - m.D) / v;
          tm = Math.max(tc, m.graceJusqua);
          if (tm < t1) t1 = tm;
        }
        m.D += v * (t1 - m.T); m.T = t1;
        verifierTenues();
        if (bas.length && m.T >= tm - 1e-9) manquer(bas);
        if (m.T >= DUREE) break;
      }
      if (!m.fini && m.T >= DUREE - 1e-9) { m.T = DUREE; finir('temps'); }
      generer();
      m.tuiles = m.tuiles.filter(function (t) {
        if (t.etat !== 0 && m.D - t.r - t.len > LIGNES + 1) { t.sorti = true; return false; }
        return true;
      });
      m.tenues = m.tenues.filter(function (h) { return !h.relachee; });
    };

    function tuileEn(c, y) {
      for (var i = 0; i < m.tuiles.length; i++) {
        var t = m.tuiles[i];
        if (t.c === c && y >= m.D - t.r - t.len && y < m.D - t.r) return t;
      }
      return null;
    }
    /** Le doigt se pose en (colonne c, hauteur y) à l'instant T. Renvoie 'ok', 'vide', 'mauvaise', 'ignore' ou 'pause'. */
    m.toucher = function (c, y, id, T) {
      m.avancer(T);
      if (m.fini) return 'ignore';
      if (m.T < m.pauseJusqua) return 'pause';
      var t = tuileEn(c, y);
      if (t && t.etat !== 0) return 'ignore';
      if (!t) { faute('vide', { c: c, r: Math.floor(m.D - y) }); return 'vide'; }
      var bas = m.rangeeBasse();
      if (!bas.length || t.r !== bas[0].r) { faute('mauvaise', { tuiles: [t], c: c }); return 'mauvaise'; }
      t.etat = 1; m.serie++; m.jouees++;
      if (m.serie > m.meilleure) m.meilleure = m.serie;
      if (t.type === 'longue') {
        m.longues++;
        var h = { tuile: t, id: id, D0: m.D, atteinte: false, relachee: false };
        t.tenue = h; m.tenues.push(h);
      }
      emettre('joue', { tuile: t });
      resoudre(t, true);
      return 'ok';
    };
    /** Visée au clavier : la colonne c, dans la rangée la plus basse. */
    m.toucherColonne = function (c, id, T) {
      m.avancer(T);
      var bas = m.rangeeBasse();
      var y = bas.length ? m.D - bas[0].r - 0.5 : 2.5;
      return m.toucher(c, y, id, T);
    };
    m.relacher = function (id, T) {
      m.avancer(T);
      m.tenues.forEach(function (h) {
        if (h.id !== id || h.relachee) return;
        h.relachee = true;
        emettre(h.atteinte ? 'lache' : 'lacheTot', { tuile: h.tuile });
      });
    };
    /** Progression (0..1) du maintien d'une tuile longue en cours. */
    m.progressionTenue = function (t) {
      return t.tenue ? U.borner((m.D - t.tenue.D0) / (TENUE * t.len), 0, 1) : 0;
    };
    m.comptes = comptes;
    generer();
    return m;
  }

  // ---------- habillage
  var CSS = [
    '.jr{position:absolute;inset:0;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer;background:#E9DCB8;--h:100px;border-top:3px solid #5A3606}',
    '.jr-cols{position:absolute;inset:0;display:flex}',
    '.jr-col{flex:1 1 0;position:relative;background:linear-gradient(90deg,#F7ECCD 0%,#EEDFB8 55%,#E6D4A8 100%);box-shadow:inset -3px 0 0 rgba(60,38,16,.38),inset 2px 0 0 rgba(255,255,255,.55)}',
    '.jr-col:nth-child(even){background:linear-gradient(90deg,#F2E5C2 0%,#E8D8AE 55%,#E0CD9E 100%)}',
    '.jr-lettre{display:none;position:absolute;left:0;right:0;bottom:8px;text-align:center;font-family:var(--f-titre);font-weight:800;font-size:22px;color:rgba(90,54,6,.55);pointer-events:none}',
    '@media (hover:hover) and (pointer:fine){.jr-lettre{display:block}}',
    '.jr-grille{position:absolute;left:0;right:0;top:calc(-1 * var(--h));height:calc(var(--h) * 6);pointer-events:none;will-change:transform;background:repeating-linear-gradient(180deg,rgba(0,0,0,0) 0,rgba(0,0,0,0) calc(var(--h) - 2px),rgba(90,58,24,.16) calc(var(--h) - 2px),rgba(90,58,24,.16) var(--h))}',
    '.jr-couche{position:absolute;left:0;right:0;top:0;height:0;will-change:transform}',
    '.jr-ombre{position:absolute;inset:0;pointer-events:none;z-index:6;background:linear-gradient(180deg,rgba(23,18,28,.5) 0%,rgba(23,18,28,0) 13%),linear-gradient(0deg,rgba(150,34,20,.34) 0%,rgba(150,34,20,0) 9%)}',
    '.jr-t{position:absolute;width:25%;padding:3px 4px;pointer-events:none}',
    '.jr-i{position:relative;width:100%;height:100%;border-radius:8px;border:2px solid #D9A236;overflow:hidden;background:linear-gradient(180deg,#4B4153 0%,#2F2736 38%,#1B1520 100%);box-shadow:inset 0 2px 0 rgba(255,232,160,.34),inset 0 -5px 0 rgba(0,0,0,.42),0 4px 0 #0B080E,0 8px 12px rgba(40,24,8,.45);transition:background .3s,border-color .3s,box-shadow .3s}',
    '.jr-i::before{content:"";position:absolute;left:50%;top:50%;width:min(30%,26px);aspect-ratio:1;transform:translate(-50%,-50%) rotate(45deg);border:2px solid #D9A236;border-radius:3px;background:rgba(0,0,0,.35);box-shadow:0 0 8px rgba(217,162,54,.4)}',
    '.jr-i::after{content:"";position:absolute;left:8%;right:8%;top:7%;height:2px;background:linear-gradient(90deg,transparent,rgba(255,224,140,.55),transparent)}',
    '.jr-long .jr-i::before{display:none}',
    '.jr-rail{position:absolute;left:50%;top:12%;bottom:12%;width:30%;max-width:30px;transform:translateX(-50%);border-radius:20px;background:rgba(0,0,0,.5);border:2px solid #A9700F;overflow:hidden}',
    '.jr-plein{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(180deg,#FFF0B8,#F6C650 60%,#DE9C2C)}',
    '.jr-repere{position:absolute;left:-4px;right:-4px;bottom:66.7%;height:3px;background:#FFD469;box-shadow:0 0 6px #FFD469;z-index:2}',
    '.jr-chev{position:absolute;left:0;right:0;bottom:5%;text-align:center;line-height:0;opacity:.8}',
    '.jr-dbl .jr-i{border-color:#FFE08A}',
    '.jr-lien{position:absolute;height:6px;margin-top:-3px;border-radius:3px;background:linear-gradient(180deg,#FFE08A,#A9700F);box-shadow:0 2px 0 rgba(40,24,8,.5);pointer-events:none}',
    '.jr-suiv .jr-i{box-shadow:inset 0 2px 0 rgba(255,232,160,.34),inset 0 -5px 0 rgba(0,0,0,.42),0 4px 0 #0B080E,0 0 0 2px #FFD469,0 0 16px 3px rgba(255,205,90,.75);animation:jr-pouls 1s ease-in-out infinite}',
    '@keyframes jr-pouls{0%,100%{box-shadow:inset 0 2px 0 rgba(255,232,160,.34),inset 0 -5px 0 rgba(0,0,0,.42),0 4px 0 #0B080E,0 0 0 2px #FFD469,0 0 8px 1px rgba(255,205,90,.5)}50%{box-shadow:inset 0 2px 0 rgba(255,232,160,.34),inset 0 -5px 0 rgba(0,0,0,.42),0 4px 0 #0B080E,0 0 0 2px #FFE9A0,0 0 22px 6px rgba(255,205,90,.95)}}',
    '.jr-jouee .jr-i{background:linear-gradient(180deg,#F6EBCB,#E6D5A8);border-color:rgba(217,162,54,.6);box-shadow:inset 0 2px 0 rgba(255,255,255,.6),0 0 0 rgba(0,0,0,0);animation:jr-allume .6s ease-out forwards}',
    '.jr-jouee .jr-i::before{border-color:rgba(217,162,54,.55);background:rgba(255,224,140,.4);box-shadow:none}',
    '.jr-jouee .jr-i::after{opacity:0}',
    '.jr-long.jr-jouee .jr-i{animation:none;background:linear-gradient(180deg,#FFF3C4,#F3DB90);border-color:#F2C24E;box-shadow:inset 0 2px 0 rgba(255,255,255,.7),0 0 18px rgba(255,205,90,.75)}',
    '.jr-long.jr-jouee.jr-lache .jr-i{background:linear-gradient(180deg,#F6EBCB,#E6D5A8);border-color:rgba(217,162,54,.6);box-shadow:none}',
    '.jr-long.jr-jouee .jr-rail{background:rgba(120,80,20,.35)}',
    '.jr-long.jr-tenue .jr-i{box-shadow:inset 0 2px 0 rgba(255,255,255,.7),0 0 26px 4px rgba(255,205,90,.95);animation:jr-eclat .5s ease-out}',
    '@keyframes jr-allume{0%{background:linear-gradient(180deg,#FFFBE6,#FFE08A);border-color:#FFD469;box-shadow:0 0 30px 8px rgba(255,205,90,.95);transform:scale(1.03)}35%{background:linear-gradient(180deg,#FFF3C4,#F6D77A);border-color:#F2C24E;box-shadow:0 0 18px 3px rgba(255,205,90,.7);transform:scale(1)}100%{transform:scale(1)}}',
    '@keyframes jr-eclat{0%{transform:scale(1.04)}100%{transform:scale(1)}}',
    '.jr-faute .jr-i{animation:jr-rouge .6s steps(1,end) forwards}',
    '@keyframes jr-rouge{0%{background:#D8412B;border-color:#FF9A84}20%{background:linear-gradient(180deg,#4B4153,#1B1520);border-color:#D9A236}40%{background:#D8412B;border-color:#FF9A84}60%{background:linear-gradient(180deg,#4B4153,#1B1520);border-color:#D9A236}80%{background:#D8412B;border-color:#FF9A84}100%{background:linear-gradient(180deg,#4B4153,#1B1520);border-color:#D9A236}}',
    '.jr-manquee .jr-i{background:linear-gradient(180deg,#B73A27,#6E1A10);border-color:#FF9A84;box-shadow:inset 0 2px 0 rgba(255,200,180,.4),0 0 14px rgba(240,80,50,.8);animation:jr-rouge2 .6s steps(1,end) forwards}',
    '.jr-manquee .jr-i::before{border-color:#FFB4A0;background:rgba(80,10,4,.4)}',
    '@keyframes jr-rouge2{0%{filter:brightness(1.5)}20%{filter:brightness(.7)}40%{filter:brightness(1.5)}60%{filter:brightness(.7)}80%{filter:brightness(1.5)}100%{filter:none}}',
    '.jr-vide{position:absolute;width:25%;padding:3px 4px;pointer-events:none;z-index:4}',
    '.jr-vide i{display:block;width:100%;height:100%;border-radius:8px;border:2px solid #FF9A84;background:rgba(216,65,43,.62);animation:jr-clig .6s steps(1,end) forwards}',
    '@keyframes jr-clig{0%{opacity:1}20%{opacity:.15}40%{opacity:1}60%{opacity:.15}80%{opacity:1}100%{opacity:0}}',
    '.jr-borne{position:absolute;left:0;right:0;height:4px;margin-top:-2px;background:linear-gradient(90deg,#A9700F,#FFE08A 50%,#A9700F);box-shadow:0 0 10px rgba(255,205,90,.9),0 2px 0 rgba(40,24,8,.4);pointer-events:none;z-index:2}',
    '.jr-borne b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:34px;padding:0 8px;line-height:26px;text-align:center;font-family:var(--f-titre);font-weight:800;font-size:20px;color:#3A2108;border-radius:13px;border:2px solid #5A3606;background:linear-gradient(180deg,#FFF0B8,#F6C650 50%,#DE9C2C)}'
  ].join('');
  function injecter() {
    if (document.getElementById('jr-style')) return;
    var s = document.createElement('style'); s.id = 'jr-style'; s.textContent = CSS; document.head.appendChild(s);
  }

  var SVG_CHEV = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#FFD469" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6l7 6 7-6M5 14l7 6 7-6"/></svg>';
  var TOUCHES = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };

  function lancer(zone, opts) {
    opts = opts || {};
    var hud = opts.hud || {};
    var H = function (nom) { if (typeof hud[nom] === 'function') return hud[nom].apply(hud, Array.prototype.slice.call(arguments, 1)); };
    injecter();
    var arrete = false, finEnvoyee = false, raf = 0, obs = null, minuteurs = [];
    var Tj = 0, dernier = 0, hpx = 100, moteur = null, largeur = 0;
    var tenusPar = {};     // pointerId -> true (pour les relâchements)
    var cols = [0, 1, 2, 3].map(function (c) { return el('div', { class: 'jr-col' }, el('span', { class: 'jr-lettre', text: 'DFJK'.charAt(c) })); });
    var grille = el('div', { class: 'jr-grille' });
    var couche = el('div', { class: 'jr-couche' });
    var racine = el('div', { class: 'jr' }, el('div', { class: 'jr-cols' }, cols), grille, couche, el('div', { class: 'jr-ombre' }));
    zone.appendChild(racine);
    var vivantes = [], bornesEl = [];

    function plus(ms, f) { var id = setTimeout(function () { var i = minuteurs.indexOf(id); if (i >= 0) minuteurs.splice(i, 1); if (!arrete) f(); }, ms); minuteurs.push(id); }
    function mesurer() {
      var r = racine.getBoundingClientRect();
      hpx = Math.max(40, r.height / LIGNES); largeur = r.width;
      racine.style.setProperty('--h', hpx + 'px');
      if (moteur) dessiner();
    }

    // ----- tuiles
    function fabriquer(t) {
      var cl = 'jr-t' + (t.type === 'longue' ? ' jr-long' : '') + (t.type === 'double' ? ' jr-dbl' : '');
      var face = el('div', { class: 'jr-i' });
      if (t.type === 'longue') {
        var plein = el('i', { class: 'jr-plein' });
        face.appendChild(el('div', { class: 'jr-rail' }, plein, el('b', { class: 'jr-repere' })));
        face.appendChild(el('div', { class: 'jr-chev', html: SVG_CHEV }));
        t.plein = plein;
      }
      var e = el('div', { class: cl, style: { left: (t.c * 25) + '%', top: 'calc(var(--h) * ' + (-(t.r + t.len)) + ')', height: 'calc(var(--h) * ' + t.len + ')' } }, face);
      couche.appendChild(e); t.el = e; vivantes.push(t);
      if (t.type === 'double' && t.jumelle && t.jumelle.el && !t.jumelle.lien) {
        var a = Math.min(t.c, t.jumelle.c), b = Math.max(t.c, t.jumelle.c);
        var lien = el('div', { class: 'jr-lien', style: { left: (a * 25 + 12.5) + '%', width: ((b - a) * 25) + '%', top: 'calc(var(--h) * ' + (-(t.r + 0.5)) + ')' } });
        couche.insertBefore(lien, couche.firstChild); t.lien = lien; t.jumelle.lien = lien;
      }
    }
    function dessiner() {
      var D = moteur.D;
      couche.style.transform = 'translate3d(0,' + (D * hpx).toFixed(2) + 'px,0)';
      grille.style.transform = 'translate3d(0,' + ((D % 1) * hpx).toFixed(2) + 'px,0)';
    }
    function synchroniser() {
      var bas = moteur.rangeeBasse();
      moteur.tuiles.forEach(function (t) { if (!t.el && moteur.D - t.r > -0.1 && moteur.D - t.r - t.len < LIGNES + 1) fabriquer(t); });
      moteur.bornes.forEach(function (b) {
        if (!b.el && moteur.D - b.r > -0.2) {
          b.el = el('div', { class: 'jr-borne', style: { top: 'calc(var(--h) * ' + (-b.r) + ')' } }, el('b', { text: String(b.n) }));
          couche.appendChild(b.el); bornesEl.push(b);
        }
      });
      for (var i = vivantes.length - 1; i >= 0; i--) {
        var t = vivantes[i];
        if (t.sorti) {
          if (t.el.parentNode) t.el.parentNode.removeChild(t.el);
          if (t.lien && t.lien.parentNode) t.lien.parentNode.removeChild(t.lien);
          t.el = null; vivantes.splice(i, 1); continue;
        }
        var suiv = t.etat === 0 && bas.indexOf(t) >= 0 && !moteur.fini;
        if (suiv !== !!t.suiv) { t.suiv = suiv; t.el.classList.toggle('jr-suiv', suiv); }
        if (t.plein && t.tenue && !t.tenue.relachee && !t.tenue.atteinte) t.plein.style.height = (moteur.progressionTenue(t) * 66.7).toFixed(1) + '%';
      }
      for (var j = bornesEl.length - 1; j >= 0; j--) {
        var b = bornesEl[j];
        if (moteur.D - b.r > LIGNES + 1) { if (b.el.parentNode) b.el.parentNode.removeChild(b.el); b.el = null; bornesEl.splice(j, 1); }
      }
    }

    // ----- sons
    function sonner(t, niveau) {
      var f = GAMME[t.c] * Math.pow(2, DECALAGE[Math.min(NIVEAUX, niveau) - 1] / 12);
      S.bip(f, t.type === 'longue' ? 0.6 : 0.26, 'triangle', 0.2);
      S.bip(f * 2, t.type === 'longue' ? 0.5 : 0.2, 'sine', 0.05);
    }

    // ----- événements du moteur
    function surEvt(type, d) {
      if (arrete) return;
      switch (type) {
        case 'joue':
          if (d.tuile.el) d.tuile.el.classList.add('jr-jouee');
          sonner(d.tuile, d.tuile.niveau);
          H('score', 'Série ' + moteur.serie);
          break;
        case 'tenue':
          if (d.tuile.el) { d.tuile.el.classList.add('jr-tenue'); if (d.tuile.plein) d.tuile.plein.style.height = '66.7%'; }
          S.jouer('or');
          break;
        case 'lacheTot':
          if (d.tuile.el) d.tuile.el.classList.add('jr-lache');
          break;
        case 'faute':
          S.jouer('rate');
          H('vies', Math.max(0, d.vies), VIES);
          H('score', 'Série 0');
          if (d.cause === 'vide') {
            var v = el('div', { class: 'jr-vide', style: { left: (d.c * 25) + '%', top: 'calc(var(--h) * ' + (-(d.r + 1)) + ')', height: 'var(--h)' } }, el('i'));
            couche.appendChild(v); plus(800, function () { if (v.parentNode) v.parentNode.removeChild(v); });
          } else if (d.cause === 'mauvaise') {
            d.tuiles.forEach(function (t) { if (t.el) { t.el.classList.remove('jr-faute'); void t.el.offsetWidth; t.el.classList.add('jr-faute'); } });
          }
          break;
        case 'manque':
          d.tuiles.forEach(function (t) { if (t.el) t.el.classList.add('jr-manquee'); });
          break;
        case 'niveau':
          H('niveau', d.n); H('message', 'Niveau ' + d.n); S.jouer('niveau');
          if (couche) { /* la borne dorée du niveau suit déjà la file */ }
          break;
        case 'fin':
          terminer(d);
          break;
      }
    }
    function terminer(d) {
      if (d.raison === 'victoire') { H('message', 'Vingt niveaux !'); S.jouer('or'); }
      else if (d.raison === 'temps') { H('message', 'Temps écoulé', 'mauvais'); S.jouer('fin'); }
      else S.jouer('fin');
      H('temps', Math.max(0, 1 - moteur.T / DUREE));
      retirerEcoutes();
      plus(d.raison === 'vies' ? 1000 : 900, function () {
        cancelAnimationFrame(raf); raf = 0;
        if (finEnvoyee) return;
        finEnvoyee = true;
        if (typeof opts.surFin === 'function') opts.surFin(d.resultat);
      });
    }

    // ----- horloge et boucle
    function temps() {
      var n = performance.now();
      Tj += Math.min(0.1, Math.max(0, (n - dernier) / 1000)); dernier = n;
      return Tj;
    }
    function image() {
      if (arrete) return;
      raf = requestAnimationFrame(image);
      moteur.avancer(temps());
      H('temps', Math.max(0, 1 - moteur.T / DUREE));
      dessiner(); synchroniser();
      if (moteur.fini) { cancelAnimationFrame(raf); raf = 0; }
    }

    // ----- entrées
    function surBas(e) {
      if (arrete || !moteur || moteur.fini) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      try { racine.setPointerCapture(e.pointerId); } catch (x) {}
      var r = racine.getBoundingClientRect();
      var c = U.borner(Math.floor((e.clientX - r.left) / (r.width / COLS)), 0, COLS - 1);
      var y = (e.clientY - r.top) / (r.height / LIGNES);
      tenusPar[e.pointerId] = true;
      moteur.toucher(c, y, e.pointerId, temps());
    }
    function surHaut(e) {
      if (!tenusPar[e.pointerId] || !moteur) return;
      delete tenusPar[e.pointerId];
      moteur.relacher(e.pointerId, temps());
    }
    function surTouche(e) {
      var c = TOUCHES[e.code];
      if (c == null || arrete || !moteur || moteur.fini) return;
      e.preventDefault();
      if (e.repeat) return;
      moteur.toucherColonne(c, 'k' + c, temps());
    }
    function surToucheHaut(e) {
      var c = TOUCHES[e.code];
      if (c == null || !moteur) return;
      moteur.relacher('k' + c, temps());
    }
    function surMenu(e) { e.preventDefault(); }
    function retirerEcoutes() {
      racine.removeEventListener('pointerdown', surBas);
      racine.removeEventListener('pointerup', surHaut);
      racine.removeEventListener('pointercancel', surHaut);
      racine.removeEventListener('contextmenu', surMenu);
      window.removeEventListener('keydown', surTouche);
      window.removeEventListener('keyup', surToucheHaut);
    }
    function couper() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      retirerEcoutes();
      if (obs) { obs.disconnect(); obs = null; }
      window.removeEventListener('resize', mesurer);
      minuteurs.forEach(clearTimeout); minuteurs = [];
    }
    function arreter() {
      if (arrete) return;
      arrete = true;
      couper();
      if (typeof hud._stopDecompte === 'function') { try { hud._stopDecompte(); } catch (e) {} }
      var reste = zone.querySelector('.jeu-decompte'); if (reste && reste.parentNode) reste.parentNode.removeChild(reste);
      if (racine.parentNode) racine.parentNode.removeChild(racine);
    }

    /** Pour les scripts d'essai : état du jeu et rectangles écran des tuiles. */
    function essai() {
      var r = racine.getBoundingClientRect();
      return {
        T: moteur ? moteur.T : 0, D: moteur ? moteur.D : 0, fini: !!(moteur && moteur.fini), raison: moteur && moteur.raison,
        niveau: moteur ? moteur.niveau : 1, vies: moteur ? moteur.vies : VIES, serie: moteur ? moteur.serie : 0,
        pause: !!(moteur && moteur.T < moteur.pauseJusqua), zone: { x: r.left, y: r.top, l: r.width, h: r.height },
        listeners: !!(raf || minuteurs.length),
        tuiles: moteur ? moteur.tuiles.map(function (t) {
          var b = t.el ? t.el.getBoundingClientRect() : null;
          return { id: t.id, c: t.c, r: t.r, len: t.len, type: t.type, etat: t.etat, x: b && b.left, y: b && b.top, l: b && b.width, h: b && b.height };
        }) : []
      };
    }

    // ----- démarrage : la scène est déjà dessinée pendant le décompte
    H('niveau', 1); H('vies', VIES, VIES); H('temps', 1); H('score', 'Série 0');
    moteur = creerMoteur((opts.graine >>> 0) || 1, surEvt);
    if (typeof ResizeObserver === 'function') { obs = new ResizeObserver(mesurer); obs.observe(racine); } else window.addEventListener('resize', mesurer);
    mesurer(); dessiner(); synchroniser();
    (async function () {
      if (typeof hud.decompte === 'function') await hud.decompte();
      if (arrete) return;
      racine.addEventListener('pointerdown', surBas);
      racine.addEventListener('pointerup', surHaut);
      racine.addEventListener('pointercancel', surHaut);
      racine.addEventListener('contextmenu', surMenu);
      window.addEventListener('keydown', surTouche);
      window.addEventListener('keyup', surToucheHaut);
      dernier = performance.now();
      raf = requestAnimationFrame(image);
    })();

    return { arreter: arreter, essai: essai };
  }

  AG.jeux.definir({
    id: 'rythme',
    stat: 'precision',
    nom: 'Orgue d\'ébène',
    resume: 'Joue la mélodie sur les touches sombres.',
    regles: [
      'Touche les tuiles sombres, toujours la plus basse : chacune chante sa note.',
      'Case vide ou tuile manquée : un cœur perdu. Garde le doigt sur les tuiles longues.'
    ],
    lancer: lancer
  });

  // Banc d'essai : accès au moteur, seulement si le script d'essai a posé AG._essai avant le chargement.
  if (AG._essai) AG._essai.rythme = { NIVEAUX: NIVEAUX, DUREE: DUREE, PAUSE: PAUSE, TENUE: TENUE, reglage: reglage, creerMoteur: creerMoteur };
})();
