/* Aguerri — décors (AG.decors) : une ambiance par section de la tour, et celle des Profondeurs.
 *
 * Aucune image nouvelle : chaque ambiance reprend un fond peint du jeu, l'étalonne (filtre), y pose un voile de lumière, des silhouettes de premier plan
 * dessinées en SVG (chaînes, livres, lianes, cloche…) et ses propres particules, que la scène de combat anime (AG.decors.particule).
 * Règle de lumière : ambiance froide ou sombre, un seul foyer chaud ; jamais d'éclairage uniforme.
 */
(function () {
  'use strict';
  var AG = window.AG, D;

  /* img : fond ; f : filtre CSS ; voile : dégradés posés dessus ; props : silhouettes ; p : particules [type, nombre] ; sol : planches quand le fond n'a pas de sol */
  var LISTE = {
    combat: { img: 'combat', p: [['braise', 14], ['poussiere', 10]] },
    lieu_arene: { img: 'arene', p: [['braise', 10], ['poussiere', 14]] },
    lieu_guilde: { img: 'guilde', p: [['braise', 10], ['poussiere', 14]] },
    lieu_entrainement: { img: 'entrainement', p: [['poussiere', 18], ['petale', 3]] },
    caves: { img: 'combat', f: 'saturate(.62) brightness(.72)', voile: 'radial-gradient(60% 42% at 50% 62%,rgba(255,176,92,.2),rgba(255,176,92,0)),linear-gradient(180deg,rgba(16,20,24,.62),rgba(20,18,20,.12) 55%,rgba(10,10,12,.35))', props: 'stalactites', p: [['goutte', 9], ['poussiere', 12]] },
    remparts: { img: 'entrainement', f: 'saturate(.62) brightness(.66) hue-rotate(-14deg)', voile: 'linear-gradient(180deg,rgba(38,48,66,.6),rgba(60,52,60,.18) 50%,rgba(18,18,24,.42))', props: 'etendards', p: [['pluie', 26]] },
    forges: { img: 'combat', f: 'saturate(1.25) brightness(.86) contrast(1.06) hue-rotate(-10deg)', voile: 'radial-gradient(90% 55% at 50% 108%,rgba(255,96,24,.5),rgba(255,96,24,0)),linear-gradient(180deg,rgba(30,8,4,.55),rgba(30,8,4,0) 45%)', props: 'chaines', p: [['braise', 26], ['etincelle', 8]] },
    archives: { img: 'combat', f: 'sepia(.5) saturate(.72) brightness(.72)', voile: 'radial-gradient(46% 40% at 50% 36%,rgba(255,214,140,.26),rgba(255,214,140,0)),linear-gradient(180deg,rgba(24,18,12,.5),rgba(24,18,12,.1) 60%,rgba(12,9,6,.4))', props: 'rayonnages', p: [['page', 7], ['poussiere', 14]] },
    jardins: { img: 'entrainement', f: 'hue-rotate(38deg) saturate(.78) brightness(.62)', voile: 'linear-gradient(180deg,rgba(14,34,40,.62),rgba(16,40,34,.14) 52%,rgba(8,18,14,.45))', props: 'lianes', p: [['petale', 11], ['luciole', 10]] },
    geoles: { img: 'arene', f: 'grayscale(.55) brightness(.5) sepia(.18)', voile: 'radial-gradient(40% 36% at 50% 60%,rgba(255,168,84,.24),rgba(255,168,84,0)),linear-gradient(180deg,rgba(8,10,14,.72),rgba(10,10,14,.12) 60%,rgba(6,6,8,.45))', props: 'barreaux', p: [['goutte', 5], ['poussiere', 10], ['brume', 4]] },
    armes: { img: 'guilde', f: 'saturate(.82) brightness(.74)', voile: 'linear-gradient(180deg,rgba(22,16,20,.48),rgba(22,16,20,0) 45%,rgba(12,8,10,.35))', props: null, p: [['poussiere', 18], ['braise', 6]] },
    sanctuaire: { img: 'combat', f: 'saturate(.42) brightness(.92) sepia(.12)', voile: 'linear-gradient(180deg,rgba(255,240,206,.16),rgba(40,46,66,.3) 70%,rgba(20,20,30,.4))', props: 'rosace', p: [['plume', 6], ['orbe', 16]] },
    beffroi: { img: 'tour', f: 'brightness(.78) saturate(.55) hue-rotate(-22deg)', voile: 'radial-gradient(70% 30% at 50% 84%,rgba(255,170,96,.22),rgba(255,170,96,0)),linear-gradient(180deg,rgba(12,18,34,.45),rgba(12,18,34,0) 60%)', props: 'cloche', sol: true, p: [['neige', 24], ['plume', 3]] },
    trone: { img: 'arene', f: 'hue-rotate(-16deg) saturate(.95) brightness(.68)', voile: 'radial-gradient(50% 46% at 50% 30%,rgba(255,206,110,.3),rgba(255,206,110,0)),linear-gradient(180deg,rgba(40,8,12,.5),rgba(40,8,12,.06) 55%,rgba(14,6,8,.45))', props: 'tentures', p: [['orbe', 18], ['braise', 8]] },
    audela: { img: 'arene', f: 'saturate(.3) hue-rotate(172deg) brightness(.62) contrast(1.08)', voile: 'radial-gradient(40% 34% at 50% 20%,rgba(255,210,130,.34),rgba(255,210,130,0)),linear-gradient(180deg,rgba(8,12,20,.5),rgba(20,28,40,.1) 55%,rgba(6,8,14,.45))', props: 'ruines', p: [['cendre', 20], ['neige', 8], ['orbe', 6]] },
    profondeurs: { img: 'combat', f: 'hue-rotate(158deg) saturate(.4) brightness(.52)', voile: 'radial-gradient(44% 34% at 50% 26%,rgba(255,186,96,.34),rgba(255,186,96,0)),linear-gradient(180deg,rgba(6,18,20,.42),rgba(10,26,28,.1) 50%,rgba(4,12,14,.6))', props: 'lanterne', p: [['brume', 7], ['goutte', 7], ['poussiere', 8]] }
  };
  var PAR_SECTION = ['caves', 'remparts', 'forges', 'archives', 'jardins', 'geoles', 'armes', 'sanctuaire', 'beffroi', 'trone'];

  // ---------- silhouettes (SVG 390 × 400, posées en haut de la scène) ; trait sombre et deux tons, comme les fonds peints
  var N = '#0F0C10', G1 = '#241E24', G2 = '#3A3036';
  function chaine(x, y0, n, s) {
    var h = '', i; s = s || 1;
    for (i = 0; i < n; i++) h += i % 2 ? '<rect x="' + (x - 1.6 * s) + '" y="' + (y0 + i * 9 * s) + '" width="' + 3.2 * s + '" height="' + 12 * s + '" rx="1.6" fill="' + G2 + '" stroke="' + N + '" stroke-width="1.6"/>'
      : '<ellipse cx="' + x + '" cy="' + (y0 + 6 * s + i * 9 * s) + '" rx="' + 4.6 * s + '" ry="' + 6.6 * s + '" fill="none" stroke="' + N + '" stroke-width="' + 5 * s + '"/><ellipse cx="' + x + '" cy="' + (y0 + 6 * s + i * 9 * s) + '" rx="' + 4.6 * s + '" ry="' + 6.6 * s + '" fill="none" stroke="' + G2 + '" stroke-width="' + 2 * s + '"/>';
    return h;
  }
  function lanterne(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><circle r="62" cy="22" fill="url(#dcL)"/><path d="M0-14a7 7 0 1 1 .1 0M-13 0L0-9 13 0z" fill="' + G2 + '" stroke="' + N + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="-13" y="0" width="26" height="36" rx="3" fill="#FFCB73" stroke="' + N + '" stroke-width="3"/><path d="M0 8c5 6 7 10 7 15a7 7 0 0 1-14 0c0-5 3-7 4-10 1 3 2 4 3 4 1-3-1-5 0-9z" fill="#FFF1C4"/>' +
      '<path d="M-13 0v36M13 0v36M-5 0v36M5 0v36" stroke="' + N + '" stroke-width="2" opacity=".85"/><path d="M-16 36h32l-4 7h-24z" fill="' + G2 + '" stroke="' + N + '" stroke-width="2.6" stroke-linejoin="round"/></g>';
  }
  var PROPS = {
    stalactites: function () {
      var h = '<path d="M0 0h390v26l-14 40-9-34-13 12-8 58-12-62-20 10-9 34-10-40-24-6-10 22-9-24-38 4-9 40-10-36-30-8-8 20-11-18-30 6-8 46-11-44-22 2-10 66-12-60-16 4-7 22-9-30-11 30-10-44z" fill="' + G1 + '" stroke="' + N + '" stroke-width="3" stroke-linejoin="round"/>';
      return h + '<path d="M340 44l4 40M82 44l4 44M152 30l4 40M246 26l4 34" stroke="#5B5054" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>';
    },
    etendards: function () {
      function e(x, c, m) { return '<g transform="translate(' + x + ' 0) scale(' + m + ' 1)"><path d="M0 0v150" stroke="' + N + '" stroke-width="9"/><path d="M0 0v148" stroke="#4A3A30" stroke-width="4"/><path d="M4 14c26 10 40-4 66 6l-14 22 14 24c-26-8-40 6-66-4z" fill="' + c + '" stroke="' + N + '" stroke-width="3" stroke-linejoin="round"/><path d="M6 20c20 8 36-2 54 4" stroke="#fff" stroke-opacity=".16" stroke-width="4" fill="none"/></g>'; }
      return e(14, '#6E2A22', 1) + e(376, '#6E2A22', -1);
    },
    chaines: function () {
      return chaine(38, -8, 15, 1.15) + chaine(74, -10, 8, 0.9) + chaine(350, -8, 12, 1.15) + chaine(312, -10, 17, 0.8) +
        '<path d="M30 162c0 18 24 20 24 2" fill="none" stroke="' + N + '" stroke-width="8" stroke-linecap="round"/><path d="M30 162c0 18 24 20 24 2" fill="none" stroke="#7A5A48" stroke-width="3.4" stroke-linecap="round"/>' +
        '<g transform="translate(350 142)"><path d="M-22 0h44l-6 34h-32z" fill="#4A2A20" stroke="' + N + '" stroke-width="3" stroke-linejoin="round"/><path d="M-20 2h40l-2 8h-36z" fill="#FF8A34"/><path d="M-20 2h40" stroke="#FFD08A" stroke-width="2.4"/></g>';
    },
    rayonnages: function () {
      var cl = ['#5E2A22', '#3D4A3A', '#6A5024', '#2F3B52', '#54352A', '#4A2F48'], h = '', c, e, x, w, k = 7;
      function r() { k = (k * 73 + 41) % 997; return k / 997; }
      [0, 1].forEach(function (cote) {
        var X = cote ? 326 : 0;
        h += '<rect x="' + X + '" y="-4" width="64" height="250" fill="#2A1C14" stroke="' + N + '" stroke-width="3"/>';
        for (e = 0; e < 5; e++) {
          var y = 4 + e * 48; h += '<rect x="' + (X + 5) + '" y="' + y + '" width="54" height="40" fill="#120C0A"/>';
          for (x = X + 6; x < X + 54; x += w + 1) { w = 5 + Math.floor(r() * 5); c = 24 + r() * 13; if (r() < 0.12) continue; h += '<rect x="' + x + '" y="' + (y + 40 - c).toFixed(1) + '" width="' + w + '" height="' + c.toFixed(1) + '" fill="' + cl[Math.floor(r() * 6)] + '" stroke="#120C0A" stroke-width="1"/><path d="M' + (x + 1) + ' ' + (y + 46 - c).toFixed(1) + 'h' + (w - 2) + '" stroke="#C99A4A" stroke-opacity=".6"/>'; }
          h += '<rect x="' + X + '" y="' + (y + 40) + '" width="64" height="7" fill="#4A3222" stroke="' + N + '" stroke-width="1.6"/>';
        }
      });
      return h + '<path d="M195-6v40" stroke="' + N + '" stroke-width="3"/>' + lanterne(195, 52, 0.72);
    },
    lianes: function () {
      var h = '', i, x, L = [[8, 190], [34, 128], [62, 76], [98, 44], [292, 52], [328, 92], [356, 150], [384, 206]];
      L.forEach(function (l, j) {
        x = l[0]; h += '<path d="M' + x + '-4c' + (j % 2 ? 10 : -10) + ' ' + l[1] * 0.4 + ' ' + (j % 2 ? -8 : 8) + ' ' + l[1] * 0.7 + ' 0 ' + l[1] + '" fill="none" stroke="' + N + '" stroke-width="5"/><path d="M' + x + '-4c' + (j % 2 ? 10 : -10) + ' ' + l[1] * 0.4 + ' ' + (j % 2 ? -8 : 8) + ' ' + l[1] * 0.7 + ' 0 ' + l[1] + '" fill="none" stroke="#2F4A34" stroke-width="2.4"/>';
        for (i = 12; i < l[1]; i += 17) { var s = (i / 17 | 0) % 2 ? 1 : -1; h += '<path transform="translate(' + (x + s * 2) + ' ' + i + ') rotate(' + (s * 38) + ')" d="M0 0c' + 6 * s + '-8 ' + 14 * s + '-7 ' + 19 * s + '-1-5 7-13 8-19 1z" fill="' + (i % 3 ? '#3F6B45' : '#557A3E') + '" stroke="' + N + '" stroke-width="1.8"/>'; }
        if (j % 3 === 1) h += '<g transform="translate(' + x + ' ' + (l[1] + 4) + ')"><circle r="7" fill="#B8566A" stroke="' + N + '" stroke-width="2"/><circle r="2.6" fill="#F3D08A"/></g>';
      });
      return '<path d="M-4-4h398v22c-30 12-52-4-82 6s-60-8-92 2-70-10-104 0-60-6-82 2-24 4-38-2z" fill="#24382A" stroke="' + N + '" stroke-width="3"/>' + h;
    },
    barreaux: function () {
      var h = '', i; for (i = 0; i < 4; i++) h += '<rect x="' + (6 + i * 20) + '" y="-4" width="8" height="' + (230 - i * 34) + '" rx="3" fill="' + G2 + '" stroke="' + N + '" stroke-width="2.4"/><rect x="' + (376 - i * 20) + '" y="-4" width="8" height="' + (230 - i * 34) + '" rx="3" fill="' + G2 + '" stroke="' + N + '" stroke-width="2.4"/>';
      return h + '<path d="M0 44h84M390 44h-84M0 108h62M390 108h-62" stroke="' + N + '" stroke-width="11"/><path d="M0 44h83M390 44h-83M0 108h61M390 108h-61" stroke="' + G2 + '" stroke-width="6"/>' + chaine(128, -8, 9, 0.9) + chaine(266, -8, 13, 0.9) +
        '<path d="M118 78a10 10 0 1 0 20 0" fill="none" stroke="' + N + '" stroke-width="7"/><path d="M118 78a10 10 0 1 0 20 0" fill="none" stroke="#6A5E62" stroke-width="3"/>';
    },
    rosace: function () {
      var h = '<g opacity=".9"><path d="M118 0h52l-74 400H-60z" fill="url(#dcR)"/><path d="M182 0h36l34 400h-110z" fill="url(#dcR)" opacity=".8"/><path d="M226 0h50l176 400H296z" fill="url(#dcR)"/></g><g transform="translate(195 18)"><circle r="58" fill="#1C1A22" stroke="' + N + '" stroke-width="5"/>', i, c = ['#C9A24A', '#7E8FB0', '#B06A4A', '#8FA88A'];
      for (i = 0; i < 12; i++) h += '<path transform="rotate(' + i * 30 + ')" d="M0-20l9-28a50 50 0 0 0-18 0z" fill="' + c[i % 4] + '" stroke="#1C1A22" stroke-width="3" opacity=".92"/>';
      return h + '<circle r="17" fill="#F0DCA6" stroke="#1C1A22" stroke-width="4"/></g>';
    },
    cloche: function () {
      function roue(x, y, r, n) { var h = '<g transform="translate(' + x + ' ' + y + ')">', i; for (i = 0; i < n; i++) h += '<rect x="-6" y="' + (-r - 9) + '" width="12" height="16" rx="2" transform="rotate(' + i * 360 / n + ')" fill="#4A3828" stroke="' + N + '" stroke-width="2.4"/>'; return h + '<circle r="' + r + '" fill="none" stroke="' + N + '" stroke-width="18"/><circle r="' + r + '" fill="none" stroke="#5C4630" stroke-width="12"/><path d="M' + -r + ' 0h' + 2 * r + 'M0 ' + -r + 'v' + 2 * r + '" stroke="' + N + '" stroke-width="10"/><path d="M' + -r + ' 0h' + 2 * r + 'M0 ' + -r + 'v' + 2 * r + '" stroke="#4A3828" stroke-width="5"/><circle r="11" fill="#7A5E3A" stroke="' + N + '" stroke-width="3"/></g>'; }
      return roue(20, 96, 46, 12) + roue(376, 70, 34, 10) + '<rect x="-6" y="-4" width="402" height="20" fill="#3A2A1E" stroke="' + N + '" stroke-width="3"/><path d="M0 9h390" stroke="#5C4630" stroke-width="2"/>' +
        '<g transform="translate(195 16)"><path d="M-12 0h24v12h-24z" fill="#3A2A1E" stroke="' + N + '" stroke-width="3"/><path d="M-18 12h36c10 10 10 40 24 58h-84c14-18 14-48 24-58z" fill="#8A6A34" stroke="' + N + '" stroke-width="3.6" stroke-linejoin="round"/><path d="M-10 18c-6 14-6 32-14 46" stroke="#D9B262" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-36 58h72" stroke="#5E4620" stroke-width="4"/><circle cy="78" r="8" fill="#4A3828" stroke="' + N + '" stroke-width="3"/></g>';
    },
    tentures: function () {
      function t(m, x) { return '<g transform="translate(' + x + ' 0) scale(' + m + ' 1)"><path d="M-6-4h112c-8 26-38 40-58 76-14 26-14 70-30 118-8-6-18-8-24-4z" fill="#6E1A1E" stroke="' + N + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M14 0c0 60-6 120-6 170M36 0c-2 50-14 90-20 130M62 0c-6 30-24 46-34 74" stroke="#3E0C10" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M104-2c-10 28-40 42-58 76-14 26-14 70-30 116" stroke="#D9A236" stroke-width="4" fill="none"/></g>'; }
      return t(1, 0) + t(-1, 390) + '<path d="M90-4h210c-20 26-60 34-105 34S110 22 90-4z" fill="#7E2024" stroke="' + N + '" stroke-width="3.4"/><path d="M96 2c22 20 60 26 99 26s77-6 99-26" stroke="#D9A236" stroke-width="4" fill="none"/>' +
        '<g transform="translate(195 30)" fill="#E3B24A" stroke="' + N + '" stroke-width="2.6" stroke-linejoin="round"><path d="M-20 14l-4-22 12 9 12-17 12 17 12-9-4 22z"/><path d="M-20 14h40v7h-40z"/></g>';
    },
    ruines: function () {   // clefs de voûte brisées et couronne tombée : ce qui reste au-dessus du trône
      return '<path d="M-6-6h402v34l-26 20-10-14-22 26-16-30-30 6-8 22-20-26-26 2-14-14-28 4-10 18-22-20-34 6-8 26-18-22-24 4-14 30-18-24-22 18-32-30z" fill="' + G1 + '" stroke="' + N + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M20 22l12 14M64 26l10 16M330 20l8 22M280 22l-6 14" stroke="#4A4048" stroke-width="3" stroke-linecap="round"/>' + chaine(196, 14, 5, 0.8) +
        '<g transform="translate(196 66) rotate(9)"><circle cy="6" r="44" fill="url(#dcL)" opacity=".7"/><path d="M-20 14l-4-22 12 9 12-17 12 17 12-9-4 22z" fill="#C99A3E" stroke="' + N + '" stroke-width="2.8" stroke-linejoin="round"/><path d="M-20 14h40v7h-40z" fill="#A97C2C" stroke="' + N + '" stroke-width="2.6"/></g>';
    },
    lanterne: function () {
      return '<path d="M-6-6h402v60c-26-16-40 6-62-8-18-12-30-22-52-20-30 2-50 14-88 14s-62-14-92-14c-22 0-32 12-50 22-22 12-36-8-58 6z" fill="#10181A" stroke="#070B0C" stroke-width="4"/><path d="M8 40c24-12 34 6 54-6M330 36c18 12 32-6 52 4" stroke="#33484A" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M195 0v34" stroke="#070B0C" stroke-width="4"/>' + chaine(70, 24, 8, 0.9) + chaine(322, 22, 11, 0.9) + lanterne(195, 54, 0.9);
    }
  };
  var DEFS = '<defs><radialGradient id="dcL"><stop offset="0" stop-color="#FFC36A" stop-opacity=".6"/><stop offset=".45" stop-color="#FF9A3C" stop-opacity=".2"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient><linearGradient id="dcR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0C8" stop-opacity=".42"/><stop offset="1" stop-color="#FFF0C8" stop-opacity="0"/></linearGradient></defs>';
  function svg(contenu) {
    var d = document.createElement('div'); d.innerHTML = '<svg viewBox="0 0 390 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none">' + DEFS + contenu + '</svg>';
    return d.firstChild;
  }
  function plancher() {   // sol de planches vu en perspective, pour les fonds de ciel
    var h = '<path d="M-10 318h410v90H-10z" fill="#3A2A1E" stroke="' + N + '" stroke-width="4"/>', i;
    for (i = -3; i <= 14; i++) h += '<path d="M' + (195 + (i - 5.5) * 30) + ' 318L' + (195 + (i - 5.5) * 62) + ' 402" stroke="#1C130D" stroke-width="3"/>';
    return h + '<path d="M-10 322h410" stroke="#7A5C40" stroke-width="3"/>';
  }

  D = AG.decors = {
    LISTE: LISTE,
    existe: function (id) { return !!LISTE[id]; },
    /** Ambiance de l'étage n : sa section, puis l'au-delà du trône. */
    deEtage: function (n) { return n > 100 ? 'audela' : PAR_SECTION[Math.floor((Math.max(1, n) - 1) / 10)]; },
    /** Calques d'une ambiance (fond étalonné, voile, silhouettes), à poser dans un conteneur en position relative. Renvoie un tableau de nœuds. */
    calques: function (id, classe) {
      var a = LISTE[id] || LISTE.combat, el = AG.el, l = [el('div', { class: classe || 'dc-fond', style: 'background-image:url(' + AG.img.decor(a.img) + ')' + (a.f ? ';filter:' + a.f : '') })];
      if (a.voile) l.push(el('div', { 'aria-hidden': 'true', style: 'position:absolute;inset:-14px;pointer-events:none;background:' + a.voile }));
      if (a.sol) l.push(svg(plancher()));
      if (a.props && PROPS[a.props]) l.push(svg(PROPS[a.props]()));
      return l;
    },
    /** Lanterne seule (lumière chaude d'une scène) : svg de 124 × 150, à placer par l'écran. */
    lanterne: function (style) {
      var d = document.createElement('div'); d.innerHTML = '<svg viewBox="-62 -62 124 150" aria-hidden="true" focusable="false" style="position:absolute;width:124px;height:150px;pointer-events:none;' + (style || '') + '">' + DEFS + '<path d="M0-62v36" stroke="#070B0C" stroke-width="4"/>' + lanterne(0, 0, 1) + '</svg>';
      return d.firstChild;
    },
    /** Particules d'une ambiance : liste de types, un par particule. */
    particules: function (id) {
      var a = LISTE[id] || LISTE.combat, l = [];
      a.p.forEach(function (x) { for (var i = 0; i < x[1]; i++) l.push(x[0]); });
      return l;
    }
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* Mouvement de chaque type : v = [vitesse x, vitesse y] en largeurs ou hauteurs de scène par seconde (négatif : vers la gauche ou le haut), s = taille, o = balancement */
  var TYPES = {
    braise: { vx: 0, vy: [-0.06, -0.02], s: [2, 5], o: 0.02 }, poussiere: { vx: 0, vy: [-0.05, -0.015], s: [2, 5], o: 0.025 },
    goutte: { vx: 0, vy: [0.7, 1], s: [7, 12], o: 0 }, pluie: { vx: [-0.14, -0.1], vy: [1.05, 1.5], s: [12, 20], o: 0 },
    etincelle: { vx: [-0.12, 0.12], vy: [-0.34, -0.16], s: [1.4, 2.4], o: 0.03 }, page: { vx: [-0.05, 0.05], vy: [0.05, 0.1], s: [8, 13], o: 0.05 },
    petale: { vx: [-0.06, -0.02], vy: [0.05, 0.1], s: [4, 7], o: 0.05 }, luciole: { vx: [-0.02, 0.02], vy: [-0.02, 0.02], s: [3, 5], o: 0.05 },
    brume: { vx: [0.008, 0.03], vy: 0, s: [90, 170], o: 0.01, bas: true }, plume: { vx: [-0.03, 0.03], vy: [0.03, 0.06], s: [8, 13], o: 0.07 },
    orbe: { vx: 0, vy: [-0.035, 0.02], s: [2, 4], o: 0.03 }, neige: { vx: [-0.12, -0.05], vy: [0.09, 0.2], s: [1.6, 3.4], o: 0.03 }, cendre: { vx: [-0.05, 0.03], vy: [0.03, 0.09], s: [1.8, 3.8], o: 0.03 }
  };
  function val(x) { return Array.isArray(x) ? rnd(x[0], x[1]) : x; }
  /** Crée une particule d'ambiance { x, y } en parts de la scène. */
  D.creer = function (type) {
    var t = TYPES[type] || TYPES.poussiere;
    return { type: type, x: Math.random(), y: t.bas ? rnd(0.74, 1) : Math.random(), vx: val(t.vx), vy: val(t.vy), s: val(t.s), o: t.o, w: rnd(0.5, 1.6), ph: rnd(0, 6.28), bas: !!t.bas };
  };
  /** Avance une particule de dt secondes (t : horloge de la scène). */
  D.avancer = function (a, dt, t) {
    a.y += a.vy * dt; a.x += (a.vx + Math.sin(t * a.w + a.ph) * a.o) * dt;
    if (a.vy < 0 && a.y < -0.05) { a.y = 1.02; a.x = Math.random(); } else if (a.vy > 0 && a.y > 1.05) { a.y = -0.05; a.x = Math.random(); }
    var m = a.bas ? 0.4 : 0.06; if (a.x < -m) a.x = 1 + m; else if (a.x > 1 + m) a.x = -m;
  };
  /** Dessine une particule (c : contexte 2D ; W, H : scène ; t : horloge ; lueur(couleur) : image de halo). */
  D.dessiner = function (c, a, W, H, t, lueur) {
    var x = a.x * W, y = a.y * H, s = a.s, r = Math.sin(t * a.w + a.ph), k;
    c.globalCompositeOperation = 'source-over';
    switch (a.type) {
      case 'braise': case 'etincelle': c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 6 + a.ph); c.drawImage(lueur('#FF8A3C'), x - s, y - s, 2 * s, 2 * s); break;
      case 'orbe': c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 + 0.3 * r; c.drawImage(lueur('#FFE2A0'), x - s * 1.4, y - s * 1.4, 2.8 * s, 2.8 * s); break;
      case 'luciole': k = Math.max(0, Math.sin(t * 1.7 * a.w + a.ph)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * k; c.drawImage(lueur('#E8E27A'), x - 2 * s, y - 2 * s, 4 * s, 4 * s); break;
      case 'poussiere': c.globalAlpha = 0.22; c.drawImage(lueur('#E8D9B8'), x - s, y - s, 2 * s, 2 * s); break;
      case 'brume': c.globalAlpha = 0.1 + 0.03 * r; c.drawImage(lueur('#A9C4C0'), x - s, y - s * 0.32, 2 * s, s * 0.64); break;
      case 'goutte': c.globalAlpha = 0.5; c.strokeStyle = '#BBD2D8'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + s); c.stroke(); break;
      case 'pluie': c.globalAlpha = 0.32; c.strokeStyle = '#C8D4E0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 0.12, y + s); c.stroke(); break;
      case 'neige': c.globalAlpha = 0.75; c.fillStyle = '#EDF1F6'; c.beginPath(); c.arc(x, y, s * 0.62, 0, 6.2832); c.fill(); break;
      case 'cendre': c.globalAlpha = 0.5; c.fillStyle = '#B9AEA8'; c.save(); c.translate(x, y); c.rotate(t * a.w + a.ph); c.fillRect(-s / 2, -s / 3, s, s * 0.66); c.restore(); break;
      case 'page': c.globalAlpha = 0.85; c.save(); c.translate(x, y); c.rotate(r * 0.7 + a.ph); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * a.w * 0.9 + a.ph)));
        c.fillStyle = '#E9D9B0'; c.fillRect(-s * 0.4, -s * 0.5, s * 0.8, s); c.fillStyle = 'rgba(70,46,24,.55)'; for (k = -0.3; k < 0.4; k += 0.2) c.fillRect(-s * 0.28, s * k, s * 0.56, 1); c.restore(); break;
      case 'petale': c.globalAlpha = 0.85; c.save(); c.translate(x, y); c.rotate(t * a.w + a.ph); c.scale(1, 0.45 + 0.4 * Math.abs(r)); c.fillStyle = a.ph > 3 ? '#C9697E' : '#E3B7A8'; c.beginPath(); c.ellipse(0, 0, s * 0.6, s * 0.36, 0, 0, 6.2832); c.fill(); c.restore(); break;
      case 'plume': c.globalAlpha = 0.8; c.save(); c.translate(x, y); c.rotate(0.9 * r + (a.ph - 3) * 0.2); c.fillStyle = '#EFE8DA'; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.5, s, 0); c.quadraticCurveTo(0, s * 0.4, -s, 0); c.fill(); c.strokeStyle = 'rgba(90,76,60,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-s * 1.2, 0); c.lineTo(s * 0.8, 0); c.stroke(); c.restore(); break;
    }
    c.globalAlpha = 1;
  };
})();
