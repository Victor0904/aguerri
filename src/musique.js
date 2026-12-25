/* Aguerri — musique (AG.musique) et vibrations (AG.vibrer). Aucun fichier son : de courtes pièces modales écrites ici, jouées par de petits instruments
 * de synthèse (luth, flûte, vielle, cor, cloche, tambour) à travers le contexte audio de AG.son.
 *
 * Une pièce : pas = durée d'une croche (s), mesure = croches par mesure, accords = un par mesure (la suite se répète), chant = « note durée … » en croches
 * (« - » : silence), et `jouer(mesure, tour)` ajoute l'accompagnement. Le séquenceur programme les notes avec 0,5 s d'avance, à partir de l'horloge audio.
 *
 * Quelle pièce : AG.musique.pourEcran(id) à chaque changement d'écran ; la scène de combat demande la sienne (AG.musique.jouer('boss')). Silence pendant les
 * mini-jeux (le rythme et la mémoire s'écoutent), quand la page est cachée, et tant que le joueur n'a rien touché (règle des navigateurs).
 * Réglages (facultatifs) : reglages.musique (booléen), volMusique et volSons (0 à 1), vibrations (booléen). */
(function () {
  'use strict';
  var AG = window.AG, S = AG.son;

  // ---------- notes
  var NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n) { var m = /^([A-G])(#|b)?(\d)$/.exec(n); return m ? 440 * Math.pow(2, (NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) - 4) - 9) / 12) : 0; }
  /** « A4 3 F4 1 - 2 » -> [[position, fréquence, durée], …] (croches) */
  function chant(t) { var l = t.trim().split(/\s+/), out = [], p = 0, i, d; for (i = 0; i < l.length; i += 2) { d = Number(l[i + 1]); if (l[i] !== '-') out.push([p, hz(l[i]), d]); p += d; } out.long = p; return out; }
  /** Accord : [basse, quinte, octave, tierce au-dessus] en fréquences. m : mineur. */
  function accord(n) { var m = /m$/.test(n), f = hz(n.replace(/m$/, '')); return [f, f * Math.pow(2, 7 / 12), f * 2, f * 2 * Math.pow(2, (m ? 3 : 4) / 12), f * 2 * Math.pow(2, 7 / 12)]; }

  // ---------- instruments : (contexte, sortie, fréquence, début, durée, volume)
  function env(c, t, a, v, d, tenue) {
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    if (tenue) { g.gain.setValueAtTime(v, t + Math.max(a, d * 0.7)); g.gain.linearRampToValueAtTime(0.0001, t + d); } else g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    return g;
  }
  function osc(c, type, f, t, d, dest) { var o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + d + 0.05); return o; }
  var I = {
    luth: function (c, s, f, t, d, v) {
      var dur = Math.max(0.7, d * 1.8), g = env(c, t, 0.006, v, dur), p = c.createBiquadFilter(), g2 = c.createGain();
      p.type = 'lowpass'; p.frequency.setValueAtTime(Math.min(6500, f * 8), t); p.frequency.exponentialRampToValueAtTime(Math.max(260, f * 1.7), t + dur * 0.6);
      g2.gain.value = 0.3; osc(c, 'triangle', f, t, dur, p); osc(c, 'sine', f * 2.003, t, dur * 0.6, g2); g2.connect(p); p.connect(g); g.connect(s);
    },
    flute: function (c, s, f, t, d, v) {
      var g = env(c, t, 0.07, v, d * 1.02, true), o = osc(c, 'sine', f, t, d, g), g2 = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      g2.gain.value = 0.16; osc(c, 'triangle', f * 2, t, d, g2); g2.connect(g);
      l.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, d)); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05);
      g.connect(s);
    },
    vielle: function (c, s, f, t, d, v) {   // bourdon
      var g = env(c, t, Math.min(1.2, d * 0.3), v, d, true), p = c.createBiquadFilter(); p.type = 'lowpass'; p.frequency.value = Math.min(900, f * 4.5); p.Q.value = 0.5;
      osc(c, 'sawtooth', f, t, d, p); osc(c, 'sawtooth', f * 1.004, t, d, p); p.connect(g); g.connect(s);
    },
    cor: function (c, s, f, t, d, v) {
      var g = env(c, t, 0.045, v, d * 0.96, true), p = c.createBiquadFilter(); p.type = 'lowpass';
      p.frequency.setValueAtTime(f * 1.4, t); p.frequency.linearRampToValueAtTime(f * 4, t + 0.09); p.frequency.linearRampToValueAtTime(f * 2.2, t + d);
      osc(c, 'sawtooth', f, t, d, p); osc(c, 'triangle', f * 1.003, t, d, p); p.connect(g); g.connect(s);
    },
    cloche: function (c, s, f, t, d, v) {
      [[1, 1, 3.2], [2.01, 0.4, 2.2], [2.76, 0.28, 1.5], [5.4, 0.1, 0.7]].forEach(function (x) { var g = env(c, t, 0.004, v * x[1], x[2]); osc(c, 'sine', f * x[0], t, x[2], g); g.connect(s); });
    },
    basse: function (c, s, f, t, d, v) { var g = env(c, t, 0.008, v, Math.max(0.22, d * 1.1)), p = c.createBiquadFilter(); p.type = 'lowpass'; p.frequency.value = 480; osc(c, 'triangle', f, t, d * 1.1 + 0.2, p); osc(c, 'square', f, t, 0.09, p); p.connect(g); g.connect(s); },
    tambour: function (c, s, f, t, d, v) { var g = env(c, t, 0.004, v, d), o = osc(c, 'sine', f * 1.7, t, d, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); g.connect(s); },
    peau: function (c, s, f, t, d, v) {   // petit coup sec, à la main
      var b = c.createBufferSource(), p = c.createBiquadFilter(), g = env(c, t, 0.002, v, d); b.buffer = bruit(c); p.type = 'bandpass'; p.frequency.value = f; p.Q.value = 1.1; b.connect(p); p.connect(g); g.connect(s); b.start(t); b.stop(t + d + 0.02);
    }
  };
  var _bruit = null;
  function bruit(c) {
    if (_bruit && _bruit.sampleRate === c.sampleRate) return _bruit;
    var n = Math.floor(c.sampleRate * 0.4), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), x = 9871, i; for (i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
    return (_bruit = b);
  }

  // ---------- pièces
  function arpege(P, m, motif, v) { var a = P.acc[m % P.acc.length]; return motif.map(function (k, i) { return k < 0 ? null : ['luth', a[k], i, 1.4, v * (i === 0 ? 1.25 : 1)]; }).filter(Boolean); }
  var PIECES = {
    /* Au coin du feu : ré dorien, à 6/8. */
    foyer: {
      pas: 0.31, mesure: 6, accords: 'D3m C3 D3m A2m F3 C3 G2 D3m F3 C3 D3m G2 F3 C3 A2m D3m', instrument: 'flute', vol: 0.085, repos: 1,
      chant: 'A4 3 F4 1 G4 1 A4 1  G4 3 E4 2 C4 1  D4 2 E4 1 F4 2 G4 1  E4 5 - 1  A4 3 C5 2 A4 1  G4 2 A4 1 G4 2 E4 1  G4 2 F4 1 E4 2 D4 1  D4 5 - 1 ' +
        'C5 3 A4 2 C5 1  G4 2 A4 1 G4 3  F4 2 G4 1 A4 2 F4 1  B4 3 A4 2 G4 1  A4 2 C5 1 D5 3  C5 2 G4 1 E4 3  A4 2 G4 1 E4 2 C4 1  D4 5 - 1',
      jouer: function (P, m, tour) { var l = arpege(P, m, [0, 1, 2, 3, 2, 1], 0.075); if (m % 4 === 0) l.push(['vielle', P.acc[m % 16][0], 0, 24, 0.012]); return l; }
    },
    /* L'ascension : la mineur, à 4/4. */
    tour: {
      pas: 0.33, mesure: 8, accords: 'A2m G2 F2 G2 A2m C3 G2 A2m', instrument: 'luth', vol: 0.14, repos: 1,
      chant: 'E5 3 D5 1 C5 2 A4 2  B4 3 G4 1 B4 4  A4 2 C5 2 F5 2 E5 2  D5 6 - 2  E5 3 G5 1 E5 2 C5 2  G4 2 C5 2 E5 4  D5 2 B4 2 G4 2 B4 2  A4 6 - 2',
      jouer: function (P, m, tour) {
        var l = arpege(P, m, [0, 1, 2, 3, 1, 3, 2, 1], 0.06); l.push(['tambour', 62, 0, 1.4, 0.13]); if (m % 2) l.push(['tambour', 62, 5, 1, 0.07]);
        if (tour % 2 && m % 2 === 0) l.push(['vielle', P.acc[m % 8][2], 0, 15, 0.011]); return l;
      }
    },
    /* Sous la tour : ré phrygien, lent et vide. */
    profondeurs: {
      pas: 0.44, mesure: 8, accords: 'D2m D2m D2m D2m D2m D2m G2m D2m', instrument: 'cloche', vol: 0.05, repos: 0,
      chant: 'A4 4 - 4  Bb4 2 A4 6  F4 4 - 4  Eb4 2 D4 6  A4 2 D5 6  C5 2 Bb4 2 A4 4  G4 4 Eb4 4  D4 6 - 2',
      jouer: function (P, m, tour) {
        var l = [], x = AG.util.rng(977 + m * 31 + tour * 7);
        if (m % 2 === 0) l.push(['vielle', P.acc[m % 8][0], 0, 17, 0.03], ['vielle', P.acc[m % 8][1], 0, 17, 0.014]);
        if (m % 4 === 2) l.push(['tambour', 48, 0, 4, 0.17]);
        for (var i = 0; i < 2; i++) if (x() < 0.55) l.push(['cloche', 1500 + x() * 900, Math.floor(x() * 8) + x() * 0.4, 0.2, 0.006]);   // gouttes au loin
        return l;
      }
    },
    /* La mêlée : ré mineur. */
    combat: {
      pas: 0.212, mesure: 8, accords: 'D2m D2m Bb2 C3 D2m D2m G2m A2', instrument: 'cor', vol: 0.05, repos: 1,
      chant: 'D4 3 F4 1 A4 4  G4 2 F4 2 E4 2 F4 2  D4 3 F4 1 Bb4 4  A4 2 G4 2 E4 4  D5 3 C5 1 A4 4  F4 2 G4 2 A4 2 C5 2  Bb4 3 A4 1 G4 4  A4 2 E4 2 C#4 4',
      jouer: function (P, m, tour) {
        var a = P.acc[m % 8], l = []; [0, 0, 1, 0, 2, 1, 0, 1].forEach(function (k, i) { l.push(['basse', a[k], i, 0.9, i % 4 ? 0.1 : 0.15]); });
        l.push(['tambour', 66, 0, 1.3, 0.24], ['tambour', 66, 3, 1, 0.14], ['tambour', 66, 4, 1.2, 0.2]); [2, 6].forEach(function (i) { l.push(['peau', 1500, i, 0.5, 0.1]); });
        if (m % 2) l.push(['peau', 2200, 5, 0.3, 0.05], ['peau', 2200, 7, 0.3, 0.07]);
        if (tour % 2 === 0) [0, 3, 6].forEach(function (i) { l.push(['luth', a[3] || a[2], i, 0.8, 0.05]); }); return l;
      }
    },
    /* Le maître des lieux : ré phrygien, lourd. */
    boss: {
      pas: 0.238, mesure: 8, accords: 'D2m Eb2 D2m C2 D2m Eb2 G2m A2', instrument: 'cor', vol: 0.06, repos: 0,
      chant: 'D4 4 Eb4 2 D4 2  G4 3 F4 1 Eb4 4  F4 3 G4 1 A4 4  C5 2 Bb4 2 G4 4  D5 4 Eb5 2 D5 2  Bb4 3 G4 1 Eb4 4  G4 2 Bb4 2 D5 2 C5 2  C#5 4 A4 4',
      jouer: function (P, m, tour) {
        var a = P.acc[m % 8], l = []; [0, -1, 0, 0, -1, 0, 1, 0].forEach(function (k, i) { if (k >= 0) l.push(['basse', a[k], i, 1, i ? 0.12 : 0.18]); });
        l.push(['tambour', 52, 0, 2, 0.32], ['tambour', 52, 3, 1.4, 0.2], ['tambour', 58, 6, 1.2, 0.2], ['tambour', 58, 7, 1, 0.16], ['peau', 1100, 4, 0.8, 0.13]);
        if (m % 2 === 0) l.push(['vielle', a[2], 0, 15, 0.016]); if (m % 8 === 0) l.push(['cloche', hz('D3'), 0, 1, 0.07]); return l;
      }
    }
  };
  Object.keys(PIECES).forEach(function (k) { var P = PIECES[k]; P.acc = P.accords.split(' ').map(accord); P.notes = chant(P.chant); P.nb = P.acc.length; });

  /** Programme la mesure m (comptée depuis le début) d'une pièce à l'instant t0. */
  function mesure(c, dest, P, m, t0) {
    var tour = Math.floor(m / P.nb), k = m % P.nb;
    P.jouer(P, k, tour).forEach(function (n) { I[n[0]](c, dest, n[1], t0 + n[2] * P.pas, n[3] * P.pas, n[4]); });
    if (P.repos && tour % (P.repos + 2) === P.repos + 1) return;   // un tour sur trois sans chant : l'accompagnement respire
    var a = k * P.mesure, b = a + P.mesure;
    P.notes.forEach(function (n) { if (n[0] >= a && n[0] < b) I[P.instrument](c, dest, n[1], t0 + (n[0] - a) * P.pas, n[2] * P.pas, P.vol * (n[0] === a ? 1.1 : 1)); });
  }
  /** Bus d'une pièce : léger écho de pierre, puis volume. */
  function bus(c, dest) {
    var e = c.createGain(), d = c.createDelay(1), r = c.createGain(), p = c.createBiquadFilter(), s = c.createGain();
    d.delayTime.value = 0.27; r.gain.value = 0.26; p.type = 'lowpass'; p.frequency.value = 1500;
    e.connect(s); e.connect(p); p.connect(d); d.connect(r); r.connect(p); r.connect(s); s.connect(dest); return { entree: e, sortie: s };
  }

  // ---------- séquenceur
  var M = AG.musique = {
    PIECES: PIECES, piece: null, _voulu: null, _b: null, _m: {}, _t: 0, _minuteur: 0,
    reglages: function () {
      var r = (AG.etat && AG.etat.reglages) || {};
      return { musique: r.musique !== false, volMusique: typeof r.volMusique === 'number' ? r.volMusique : 0.6, sons: r.son !== false, volSons: typeof r.volSons === 'number' ? r.volSons : 1, vibrations: r.vibrations !== false };
    },
    /** Relit les réglages (volumes, coupures) et les applique tout de suite. */
    appliquer: function () { var r = M.reglages(); S.actif = r.sons; S.volume(r.volSons); if (M._b && S.ctx) M._b.sortie.gain.setTargetAtTime(gain(), S.ctx.currentTime, 0.08); if (!r.musique) M._couper(0.3); else M.jouer(M._voulu); },
    /** Demande une pièce (null : silence). Elle reprend là où elle s'était arrêtée. */
    jouer: function (nom) {
      M._voulu = nom; if (!M._minuteur) M._minuteur = setInterval(M._tic, 140);
      var n = nom && M.reglages().musique ? nom : null; if (n === M.piece) return;
      M._couper(n ? 0.5 : 0.9); M.piece = n; M._tic();
    },
    /** Pièce d'un écran ; undefined = ne rien changer. */
    pourEcran: function (id) {
      if (id === 'combat') return undefined;                       // la scène demande la sienne
      if (id === 'seance') return null;
      if (id === 'profondeurs') return 'profondeurs';
      if (id === 'tour' || id === 'arene') return 'tour';
      if ((id === 'competences' || id === 'equipement' || id === 'analyse' || id === 'bestiaire') && M._voulu) return undefined;   // un détour ne coupe pas la musique du lieu
      return 'foyer';
    },
    _couper: function (d) {
      var b = M._b, c = S.ctx; M._b = null; M.piece = null; if (!b || !c) return;
      b.sortie.gain.cancelScheduledValues(c.currentTime); b.sortie.gain.setTargetAtTime(0.0001, c.currentTime, d / 3); setTimeout(function () { try { b.sortie.disconnect(); } catch (e) {} }, d * 1000 + 300);
    },
    _tic: function () {
      var c = S.ctx; if (!M.piece || !c || c.state !== 'running' || document.visibilityState === 'hidden') return;
      try {
        var P = PIECES[M.piece], n = M.piece;
        if (!M._b) { M._b = bus(c, c.destination); M._b.sortie.gain.setValueAtTime(0.0001, c.currentTime); M._b.sortie.gain.setTargetAtTime(gain(), c.currentTime, 0.35); M._t = c.currentTime + 0.12; }
        if (M._t < c.currentTime - 0.05) M._t = c.currentTime + 0.1;     // la page dormait : on repart sans rattraper
        while (M._t < c.currentTime + 0.5) { mesure(c, M._b.entree, P, M._m[n] || 0, M._t); M._m[n] = (M._m[n] || 0) + 1; M._t += P.mesure * P.pas; }
      } catch (e) { M.piece = null; }
    },
    /** Rendu hors ligne d'une pièce (mesures de niveau : tests/musique.py). -> promesse d'un AudioBuffer mono */
    rendre: function (nom, secondes) {
      var c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.floor(secondes * 44100), 44100), P = PIECES[nom], b = bus(c, c.destination), t = 0.05, m = 0; b.sortie.gain.value = gain();
      while (t < secondes) { mesure(c, b.entree, P, m++, t); t += P.mesure * P.pas; } return c.startRendering();
    }
  };
  function gain() { var v = M.reglages().volMusique; return 1.5 * v * v; }   // courbe douce : à moitié, on entend la moitié

  // ---------- volume des effets
  S.vol = 1;
  S.volume = function (v) { S.vol = v; if (S._sortie && S.ctx) S._sortie.gain.setTargetAtTime(0.9 * v * v, S.ctx.currentTime, 0.03); };

  // ---------- vibrations
  AG.peutVibrer = function () { return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'; };
  /** Petite secousse de l'appareil (ms, ou motif). Sans effet si l'appareil ne sait pas, si le joueur l'a coupée ou si la page est cachée. */
  AG.vibrer = function (motif) { if (!AG.peutVibrer() || !M.reglages().vibrations || document.visibilityState === 'hidden') return; try { navigator.vibrate(motif); } catch (e) {} };
  var SECOUSSES = { rate: 35, niveau: [18, 50, 18], victoire: [25, 60, 25, 60, 45], defaite: 110, parfait: 10 }, jouerSon = S.jouer;
  S.jouer = function (nom) { if (SECOUSSES[nom]) AG.vibrer(SECOUSSES[nom]); return jouerSon.apply(S, arguments); };

  // ---------- page cachée : tout se tait, la batterie dit merci
  document.addEventListener('visibilitychange', function () {
    if (!S.ctx) return;
    try { if (document.visibilityState === 'hidden') S.ctx.suspend(); else S.ctx.resume().then(function () { M._tic(); }, function () {}); } catch (e) {}
  });
})();
