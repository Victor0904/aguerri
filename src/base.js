/* Aguerri — socle : espace de noms AG, utilitaires, DOM, son, registre des mini-jeux. Aucune dépendance. */
(function () {
  'use strict';
  var AG = window.AG = window.AG || {};

  // ---------- utilitaires
  var U = AG.util = {
    /** Générateur pseudo-aléatoire reproductible : rng(graine)() -> [0,1[ */
    rng: function (graine) {
      var a = (graine >>> 0) || 1;
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    },
    graine: function () { return (Math.random() * 4294967296) >>> 0; },
    hash: function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    borner: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    entier: function (rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); },
    choisir: function (arr, rnd) { return arr[Math.floor((rnd || Math.random)() * arr.length)]; },
    melanger: function (arr, rnd) { var r = arr.slice(), f = rnd || Math.random; for (var i = r.length - 1; i > 0; i--) { var j = Math.floor(f() * (i + 1)); var t = r[i]; r[i] = r[j]; r[j] = t; } return r; },
    /** 1240 -> « 1 240 » (espace fine insécable) */
    fmt: function (n) { n = Math.round(n); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    /** nombre à une ou deux décimales, virgule française */
    dec: function (n, d) { return Number(n).toFixed(d == null ? 1 : d).replace('.', ','); },
    /** durée en ms -> « 2 h 40 », « 12 min », « 45 s » */
    duree: function (ms) {
      var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
      if (h > 0) return h + ' h ' + (m < 10 ? '0' : '') + m;
      if (m > 0) return m + ' min';
      return s + ' s';
    },
    copie: function (o) { return JSON.parse(JSON.stringify(o)); },
    id: function () { return Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36); }
  };

  // ---------- DOM
  /** el('div', {class:'x', style:{...}|'...', on:{click:fn}, text:'..', html:'..', attr...}, ...enfants) */
  AG.el = function (tag, attrs) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') { if (typeof v === 'string') e.style.cssText = v; else for (var s in v) e.style.setProperty(s.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }), v[s]); }
      else if (k === 'on') { for (var ev in v) e.addEventListener(ev, v[ev]); }
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'disabled' || k === 'checked') e[k] = !!v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) AG.ajouter(e, arguments[i]);
    return e;
  };
  AG.ajouter = function (parent, enfant) {
    if (enfant == null || enfant === false) return;
    if (Array.isArray(enfant)) { enfant.forEach(function (c) { AG.ajouter(parent, c); }); return; }
    parent.appendChild(enfant.nodeType ? enfant : document.createTextNode(String(enfant)));
  };
  AG.vider = function (n) { while (n.firstChild) n.removeChild(n.firstChild); return n; };

  // ---------- son (WebAudio, à initialiser dans un geste de l'utilisateur)
  /* Sons synthétisés dans l'univers du jeu : luth pincé pour les notes, bois pour les touches, tambour, enclume, cor, pièces.
     Aucun fichier audio. L'API d'origine (init, temps, bip, jouer) est conservée. */
  var S = AG.son = {
    actif: true, ctx: null, _sortie: null, _bruit: null,
    init: function () {
      if (S.ctx) { if (S.ctx.state === 'suspended') { try { S.ctx.resume(); } catch (e) {} } return; }
      try { var C = window.AudioContext || window.webkitAudioContext; if (C) S.ctx = new C(); } catch (e) { S.ctx = null; }
    },
    /** Temps audio courant en secondes (null si pas de son) : pour caler un rythme. */
    temps: function () { return S.ctx ? S.ctx.currentTime : null; },
    /** Sortie commune : un compresseur doux évite la saturation quand plusieurs sons se superposent. */
    sortie: function () {
      var c = S.ctx;
      if (S._sortie && S._sortie.context === c) return S._sortie;
      var g = c.createGain(); g.gain.value = 0.9 * (S.vol == null ? 1 : S.vol * S.vol);   // volume des effets : musique.js
      try {
        var k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 18; k.ratio.value = 5; k.attack.value = 0.004; k.release.value = 0.16;
        g.connect(k); k.connect(c.destination);
      } catch (e) { g.connect(c.destination); }
      S._sortie = g; S._bruit = null;
      return g;
    },
    _tamponBruit: function () {
      var c = S.ctx;
      if (S._bruit && S._bruit.sampleRate === c.sampleRate) return S._bruit;
      var n = Math.floor(c.sampleRate * 1.2), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), x = 22222, i;
      for (i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
      return (S._bruit = b);
    },
    /** Son pur d'origine : bip(fréquence Hz, durée s, forme, volume 0..1, quand = temps audio absolu ou 0 pour tout de suite).
        Les notes « triangle » au-dessus de 180 Hz sonnent comme une corde de luth. */
    bip: function (freq, dur, forme, vol, quand) {
      if (!S.actif || !S.ctx) return;
      if ((forme || 'sine') === 'triangle' && freq >= 180) return S.corde(freq, Math.max(0.16, (dur || 0.12) * 2.2), vol == null ? 0.2 : vol, quand);
      try {
        var t = quand || S.ctx.currentTime, o = S.ctx.createOscillator(), g = S.ctx.createGain();
        o.type = forme || 'sine'; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol == null ? 0.2 : vol)), t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.12));
        o.connect(g); g.connect(S.sortie()); o.start(t); o.stop(t + (dur || 0.12) + 0.03);
      } catch (e) {}
    },
    /** Corde pincée (luth) : fondamentale et harmoniques qui s'éteignent vite, filtre qui se referme. */
    corde: function (freq, dur, vol, quand) {
      if (!S.actif || !S.ctx) return;
      try {
        var c = S.ctx, t = quand || c.currentTime, d = dur || 0.4, v = vol == null ? 0.2 : vol;
        var f = c.createBiquadFilter(), g = c.createGain(), parts = [[1, 'triangle', 1], [2, 'sine', 0.42], [3, 'sine', 0.2], [4.02, 'sine', 0.08]], i, o, gp;
        f.type = 'lowpass'; f.Q.value = 0.8;
        f.frequency.setValueAtTime(Math.min(9000, freq * 7), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.6), t + d * 0.7);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.004);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * 0.32), t + d * 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        for (i = 0; i < parts.length; i++) {
          o = c.createOscillator(); gp = c.createGain(); o.type = parts[i][1];
          o.frequency.setValueAtTime(freq * parts[i][0] * (i === 0 ? 1.004 : 1), t); if (i === 0) o.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
          gp.gain.value = parts[i][2]; o.connect(gp); gp.connect(f); o.start(t); o.stop(t + d + 0.03);
        }
        f.connect(g); g.connect(S.sortie());
        S.souffle(0.018, v * 0.5, 'bandpass', Math.min(6000, freq * 4), 1.2, t);   // attaque de l'ongle sur la corde
      } catch (e) {}
    },
    /** Bruit filtré : souffle(durée, volume, type de filtre, fréquence, Q, quand, fréquence finale). */
    souffle: function (dur, vol, type, freq, q, quand, freqFin) {
      if (!S.actif || !S.ctx) return;
      try {
        var c = S.ctx, t = quand || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = S._tamponBruit(); f.type = type || 'lowpass'; f.Q.value = q || 0.7;
        f.frequency.setValueAtTime(freq || 1000, t); if (freqFin) f.frequency.exponentialRampToValueAtTime(freqFin, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.006, dur * 0.3));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(g); g.connect(S.sortie()); s.start(t, (t * 7.3) % 1); s.stop(t + dur + 0.02);
      } catch (e) {}
    },
    /** Peau de tambour : note grave qui chute, plus un claquement. */
    tambour: function (freq, dur, vol, quand) {
      if (!S.actif || !S.ctx) return;
      try {
        var c = S.ctx, t = quand || c.currentTime, o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.9, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.05); o.frequency.exponentialRampToValueAtTime(freq * 0.8, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(S.sortie()); o.start(t); o.stop(t + dur + 0.03);
        S.souffle(0.05, vol * 0.5, 'lowpass', 900, 0.7, t);
      } catch (e) {}
    },
    /** Métal frappé : partiels inharmoniques (enclume, lame, pièce). */
    metal: function (freq, dur, vol, quand) {
      if (!S.actif || !S.ctx) return;
      try {
        var c = S.ctx, t = quand || c.currentTime, rapports = [1, 1.506, 2.31, 2.76, 3.73], i, o, g;
        for (i = 0; i < rapports.length; i++) {
          o = c.createOscillator(); g = c.createGain(); o.type = 'sine'; o.frequency.value = freq * rapports[i];
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol / (1 + i * 0.7)), t + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + i * 0.45));
          o.connect(g); g.connect(S.sortie()); o.start(t); o.stop(t + dur + 0.03);
        }
        S.souffle(0.03, vol * 0.6, 'highpass', 3500, 0.7, t);
      } catch (e) {}
    },
    /** Cor : dents de scie adoucies, attaque lente, léger vibrato. */
    cor: function (freq, dur, vol, quand) {
      if (!S.actif || !S.ctx) return;
      try {
        var c = S.ctx, t = quand || c.currentTime, f = c.createBiquadFilter(), g = c.createGain(), i, o;
        f.type = 'lowpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(freq * 1.5, t); f.frequency.linearRampToValueAtTime(freq * 4.2, t + Math.min(0.09, dur * 0.4)); f.frequency.linearRampToValueAtTime(freq * 2.4, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.05, dur * 0.3));
        g.gain.setValueAtTime(Math.max(0.0002, vol), t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        for (i = 0; i < 2; i++) { o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * (i ? 1.006 : 0.997); o.connect(f); o.start(t); o.stop(t + dur + 0.03); }
        f.connect(g); g.connect(S.sortie());
      } catch (e) {}
    },
    /** Sons nommés. D'origine : 'clic','ok','parfait','rate','niveau','fin','coup','or'.
        Ajoutés : 'page','epee','magie','soin','bouclier','tambour','victoire','defaite','porte'. Un nom inconnu est ignoré. */
    jouer: function (nom) {
      var t = S.temps(); if (t == null || !S.actif) return;
      switch (nom) {
        case 'clic': S.souffle(0.035, 0.8, 'bandpass', 1700, 2); S.tambour(210, 0.06, 0.26); break;                    // touche de bois
        case 'ok': S.corde(587, 0.36, 0.32); break;                                                                       // une corde de luth
        case 'parfait': S.corde(587, 0.3, 0.2); S.corde(880, 0.5, 0.2, t + 0.07); S.metal(2640, 0.5, 0.045, t + 0.07); break;   // quinte de luth et clochette
        case 'rate': S.tambour(82, 0.3, 0.6); S.corde(147, 0.34, 0.2); S.corde(156, 0.34, 0.17, t + 0.01); break;         // peau grave et corde fausse
        case 'niveau': S.cor(392, 0.13, 0.13); S.cor(523, 0.13, 0.13, t + 0.11); S.cor(659, 0.3, 0.14, t + 0.22); S.tambour(110, 0.2, 0.22, t + 0.22); break;   // appel de cor
        case 'fin': S.corde(392, 0.4, 0.2); S.corde(330, 0.4, 0.2, t + 0.16); S.corde(262, 0.7, 0.2, t + 0.32); S.tambour(73, 0.4, 0.26, t + 0.32); break;
        case 'coup': S.metal(640, 0.42, 0.22); S.tambour(68, 0.22, 0.6); break;                                           // marteau sur l'enclume
        case 'or': S.metal(3100, 0.16, 0.1); S.metal(3900, 0.14, 0.09, t + 0.055); S.metal(3400, 0.2, 0.09, t + 0.12); break;   // pièces qui tintent
        case 'page': S.souffle(0.18, 0.6, 'bandpass', 2600, 0.8, t, 5200); break;                                      // parchemin qu'on tourne
        case 'epee': S.souffle(0.14, 0.7, 'bandpass', 900, 1.4, t, 4200); S.metal(1500, 0.22, 0.07, t + 0.09); break;    // lame qui fend l'air
        case 'magie': S.corde(988, 0.5, 0.1); S.corde(1319, 0.5, 0.09, t + 0.05); S.corde(1976, 0.6, 0.08, t + 0.1); S.souffle(0.4, 0.06, 'bandpass', 5000, 2, t, 9000); break;
        case 'soin': S.corde(523, 0.5, 0.12); S.corde(659, 0.5, 0.12, t + 0.09); S.corde(784, 0.7, 0.12, t + 0.18); break;
        case 'bouclier': S.metal(420, 0.5, 0.14); S.tambour(120, 0.14, 0.2); break;
        case 'tambour': S.tambour(96, 0.32, 0.65); break;
        case 'victoire': S.cor(392, 0.16, 0.13); S.cor(523, 0.16, 0.13, t + 0.15); S.cor(659, 0.16, 0.13, t + 0.3); S.cor(784, 0.6, 0.15, t + 0.45); S.cor(523, 0.6, 0.1, t + 0.45); S.tambour(98, 0.3, 0.3, t + 0.45); break;
        case 'defaite': S.cor(294, 0.35, 0.13); S.cor(262, 0.35, 0.13, t + 0.32); S.cor(196, 0.8, 0.14, t + 0.64); S.tambour(62, 0.6, 0.3, t + 0.64); break;
        case 'porte': S.tambour(70, 0.32, 0.55); S.souffle(0.22, 0.3, 'lowpass', 500, 0.7); break;
      }
    }
  };

  // ---------- registre des mini-jeux
  var J = AG.jeux = {
    liste: {}, ordre: [],
    /** def = {id, stat, nom, resume, regles:[..], lancer(zone, opts) -> {arreter()}} */
    definir: function (def) { if (!J.liste[def.id]) J.ordre.push(def.id); J.liste[def.id] = def; },
    parStat: function (stat) { for (var k in J.liste) if (J.liste[k].stat === stat) return J.liste[k]; return null; },
    /** Construit le cadre commun (HUD + zone de jeu) dans `conteneur` et renvoie l'objet hud. */
    hud: function (conteneur, o) {
      o = o || {};
      var el = AG.el;
      var bNiv = el('b', { text: '1' }), sTemps = el('i', { style: 'width:100%' }), sVies = el('span', { class: 'jeu-vies' }), sScore = el('span', { text: '' });
      var msg = el('div', { class: 'jeu-msg' });
      var zone = el('div', { class: 'jeu-zone' });
      var racine = el('div', { class: 'jeu' },
        el('div', { class: 'jeu-hud' },
          el('div', { class: 'jeu-niv parch' }, el('small', { text: 'Niveau' }), bNiv),
          el('div', { class: 'jeu-centre' },
            el('div', { class: 'l1' }, el('span', { text: o.titre || '' }), sVies, sScore),
            el('div', { class: 'jauge doree' }, sTemps)),
          o.seuil ? el('div', { class: 'jeu-niv bois', title: 'Niveau à atteindre' }, el('small', { text: 'Objectif' }), el('b', { text: String(o.seuil), style: 'color:var(--or)' })) : null),
        zone, msg);
      conteneur.appendChild(racine);
      var hud = {
        racine: racine, zone: zone,
        /** Affiche le niveau en cours (entier à partir de 1). */
        niveau: function (n) { bNiv.textContent = String(n); },
        /** Jauge de temps : fraction restante 0..1. */
        temps: function (f) { sTemps.style.width = (U.borner(f, 0, 1) * 100).toFixed(1) + '%'; },
        /** Vies restantes sur un maximum (cœurs). Ne pas appeler si le jeu n'a pas de vies. */
        vies: function (n, max) { AG.vider(sVies); for (var i = 0; i < max; i++) sVies.appendChild(el('span', { class: i < n ? '' : 'perdue', text: '♥' })); },
        /** Petit texte libre à droite de la première ligne (score, combo…). */
        score: function (txt) { sScore.textContent = txt; },
        /** Message central bref (« Parfait ! », « Raté »). ton : 'bon' (défaut) ou 'mauvais'. */
        message: function (txt, ton) { msg.textContent = txt; msg.className = 'jeu-msg' + (ton === 'mauvais' ? ' mauvais' : ''); void msg.offsetWidth; msg.className += ' vu'; },
        /** Compte à rebours 3-2-1 au centre de la zone ; renvoie une promesse résolue au départ. */
        decompte: function () {
          return new Promise(function (ok) {
            var d = el('div', { class: 'jeu-decompte', text: '3' }), n = 3; zone.appendChild(d); S.bip(440, 0.08, 'triangle', 0.15);
            var t = setInterval(function () {
              n--; if (n <= 0) { clearInterval(t); if (d.parentNode) d.parentNode.removeChild(d); S.bip(880, 0.14, 'triangle', 0.18); ok(); }
              else { d.textContent = String(n); S.bip(440, 0.08, 'triangle', 0.15); }
            }, 600);
            hud._stopDecompte = function () { clearInterval(t); };
          });
        }
      };
      return hud;
    }
  };
})();
