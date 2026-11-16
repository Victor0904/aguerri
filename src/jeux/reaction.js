/* Aguerri — mini-jeu « reaction » (réflexes) : la cour d'entraînement.
   Des cibles de paille surgissent dans la cour ; il faut les toucher avant qu'elles ne se dérobent,
   sans jamais toucher l'écuyer. Classes CSS préfixées .ja- */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el;

  var NIVEAUX = 20;       // nombre de niveaux
  var DUREE = 75000;      // durée maximale d'une séance (ms)
  var VIES = 3;
  var PAR_NIVEAU = 4;     // cibles à toucher pour réussir un niveau
  var TOLERANCE = 5;      // marge de toucher autour d'une cible (px)

  /** Réglages du niveau n (1..20). Durées en ms ; taille et vitesse en px pour une zone large de 390 px. */
  function reglages(n) {
    return {
      duree: Math.round(240 + 1060 * Math.pow(0.85, n - 1)),        // temps d'affichage d'une cible seule : 1 300 → 288 ms
      pause: Math.round(650 * Math.pow(200 / 650, (n - 1) / 19)),   // délai moyen avant la vague suivante : 650 → 200 ms
      taille: Math.round(88 - 32 * (n - 1) / 19),                   // diamètre : 88 → 56 px
      leurres: n < 2 ? 0 : n < 12 ? 1 : 2,                          // écuyers par niveau
      pAvec: n < 9 ? 0 : n < 12 ? 0.5 : 0.75,                       // l'écuyer surgit en même temps qu'une cible (sinon seul)
      pDouble: n < 12 ? 0 : n < 15 ? 0.3 : n < 18 ? 0.45 : 0.6,     // deux cibles surgissent ensemble
      pMobile: n < 14 ? 0 : n < 17 ? 0.4 : 0.7,                     // la vague se déplace
      vitesse: n < 14 ? 0 : 50 + 10 * (n - 14)                      // 50 → 110 px/s
    };
  }

  // ---------- dessins (viewBox centrée, rayon utile 50)
  var SVG_CIBLE =
    '<circle r="41" fill="#8A5A2B" stroke="#2B1608" stroke-width="3"/>' +
    '<circle r="38" fill="none" stroke="#B98148" stroke-width="1.6" opacity=".7"/>' +
    '<circle r="34.5" fill="#EFCB6C" stroke="#4A2C0A" stroke-width="2.5"/>' +
    '<circle r="29.5" fill="none" stroke="#C4912C" stroke-width="2" stroke-dasharray="4.6 3"/>' +
    '<circle r="24" fill="#DBA63C" stroke="#7A4E12" stroke-width="2"/>' +
    '<circle r="19" fill="none" stroke="#F8E3A0" stroke-width="1.8" stroke-dasharray="3.6 2.8"/>' +
    '<circle r="14" fill="#6B3F1D" stroke="#2B1608" stroke-width="2"/>' +
    '<circle r="7.5" fill="#FFD469" stroke="#3D2404" stroke-width="2"/>' +
    '<circle cx="-2.2" cy="-2.4" r="2.2" fill="#FFF6D0"/>' +
    '<path d="M-28 -13 A31 31 0 0 1 -9 -29.5" fill="none" stroke="#FFF6D0" stroke-width="3" stroke-linecap="round" opacity=".6"/>';

  var SVG_ECUYER =
    // bras levés
    '<path d="M-22 30 L-35 9 M22 30 L35 9" fill="none" stroke="#2B1608" stroke-width="15" stroke-linecap="round"/>' +
    '<path d="M-22 30 L-35 9 M22 30 L35 9" fill="none" stroke="#3F74DE" stroke-width="9.5" stroke-linecap="round"/>' +
    '<circle cx="-36.5" cy="4" r="7.5" fill="#F4CBA0" stroke="#2B1608" stroke-width="3"/>' +
    '<circle cx="36.5" cy="4" r="7.5" fill="#F4CBA0" stroke="#2B1608" stroke-width="3"/>' +
    // tunique
    '<path d="M-30 47 C-31 24 -19 15 0 15 C19 15 31 24 30 47 Z" fill="#4F86F0" stroke="#2B1608" stroke-width="3.5" stroke-linejoin="round"/>' +
    '<path d="M-27 44 C-27 30 -22 22 -12 18" fill="none" stroke="#9CC0FF" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>' +
    '<path d="M-11 15.5 L0 28 L11 15.5 Z" fill="#F6E8C8" stroke="#2B1608" stroke-width="2.5" stroke-linejoin="round"/>' +
    // tête
    '<circle cy="-9" r="22" fill="#F4CBA0" stroke="#2B1608" stroke-width="3.5"/>' +
    '<path d="M-23.5 -8 C-27 -40 27 -40 23.5 -8 C17 -19 8 -22 0 -22 C-8 -22 -17 -19 -23.5 -8 Z" fill="#7A4A1F" stroke="#2B1608" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="-8.5" cy="-6" r="3.1" fill="#2B1608"/><circle cx="8.5" cy="-6" r="3.1" fill="#2B1608"/>' +
    '<path d="M-14 -11.5 L-5.5 -14.5 M14 -11.5 L5.5 -14.5" fill="none" stroke="#2B1608" stroke-width="2.2" stroke-linecap="round"/>' +
    '<ellipse cy="5.5" rx="3.6" ry="4.4" fill="#6B2A1A"/>';

  var SVG_CROIX =
    '<path d="M-21 -21 L21 21 M21 -21 L-21 21" fill="none" stroke="#3A0B06" stroke-width="17" stroke-linecap="round"/>' +
    '<path d="M-21 -21 L21 21 M21 -21 L-21 21" fill="none" stroke="#F0553F" stroke-width="10" stroke-linecap="round"/>';

  // légende : écuyer dans un panneau d'interdiction (le visage reste lisible)
  var SVG_INTERDIT =
    '<circle r="46" fill="none" stroke="#3A0B06" stroke-width="13"/>' +
    '<circle r="46" fill="none" stroke="#F0553F" stroke-width="8"/>' +
    '<path d="M-32.5 32.5 L32.5 -32.5" fill="none" stroke="#3A0B06" stroke-width="13"/>' +
    '<path d="M-32.5 32.5 L32.5 -32.5" fill="none" stroke="#F0553F" stroke-width="8"/>';

  var SVG_TORCHE =
    '<svg viewBox="0 0 40 84" aria-hidden="true">' +
    '<g class="ja-flamme">' +
    '<path d="M20 2 C29 15 35 24 31 35 C28 44 12 44 9 35 C5 24 12 16 20 2 Z" fill="#F08A3C" stroke="#7A2A0A" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M20 15 C25 23 28 29 26 35 C24 40 16 40 14 35 C12 29 16 23 20 15 Z" fill="#FFD469"/>' +
    '<path d="M20 26 C22 30 23 33 22 36 C21 38 19 38 18 36 C17 33 18 30 20 26 Z" fill="#FFF6D0"/>' +
    '</g>' +
    '<path d="M11 38 L29 38 L26 50 L14 50 Z" fill="#4C4352" stroke="#120E16" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M13.5 41.5 L26.5 41.5" fill="none" stroke="#8C8094" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M16 50 L24 50 L22.5 80 L17.5 80 Z" fill="#7A4A1F" stroke="#2B1608" stroke-width="2" stroke-linejoin="round"/>' +
    '<rect x="11" y="60" width="18" height="6" rx="2" fill="#4C4352" stroke="#120E16" stroke-width="2"/>' +
    '</svg>';

  function svg(contenu, classe) {
    return '<svg' + (classe ? ' class="' + classe + '"' : '') + ' viewBox="-50 -50 100 100" aria-hidden="true">' + contenu + '</svg>';
  }

  // ---------- feuille de style du jeu (injectée une seule fois)
  var CSS = [
    '.ja-scene{position:absolute;inset:0;overflow:hidden;font-family:var(--f-texte)}',
    '.ja-cour{position:absolute;border-radius:10px;border:1px solid rgba(255,212,105,.24);background:radial-gradient(120% 75% at 50% 36%,rgba(255,176,84,.13),rgba(255,176,84,0) 64%),rgba(10,6,12,.46);box-shadow:inset 0 0 38px rgba(0,0,0,.75),inset 0 3px 0 rgba(0,0,0,.45),0 1px 0 rgba(255,255,255,.07)}',
    '.ja-enseigne{position:absolute;height:44px;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 10px;font-size:14px;font-weight:700;line-height:1}',
    '.ja-leg{display:flex;align-items:center;gap:5px;white-space:nowrap;text-shadow:0 1px 0 rgba(0,0,0,.7)}',
    '.ja-leg svg{display:block;width:30px;height:30px;flex:none;overflow:visible;filter:drop-shadow(0 1px 1px rgba(0,0,0,.7))}',
    '.ja-leg i{position:relative;display:block;width:32px;height:32px;flex:none}',
    '.ja-leg i svg{position:absolute;left:1px;top:1px}',
    '.ja-leg i svg:first-child{left:5px;top:5px;width:22px;height:22px}',
    '.ja-torche{position:absolute;width:36px;height:76px;pointer-events:none}',
    '.ja-torche::before{content:"";position:absolute;left:50%;top:20px;width:240px;height:240px;margin:-120px 0 0 -120px;border-radius:50%;background:radial-gradient(circle,rgba(255,170,70,.30),rgba(255,150,50,.11) 42%,rgba(255,150,50,0) 70%);animation:ja-lueur 1.7s ease-in-out infinite alternate}',
    '.ja-torche svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 3px rgba(0,0,0,.6))}',
    '.ja-flamme{transform-box:fill-box;transform-origin:50% 100%;animation:ja-flamme .8s ease-in-out infinite alternate}',
    '@keyframes ja-flamme{0%{transform:scale(1,1) skewX(0deg)}35%{transform:scale(.93,1.08) skewX(3deg)}70%{transform:scale(1.05,.94) skewX(-3deg)}100%{transform:scale(.97,1.05) skewX(1deg)}}',
    '@keyframes ja-lueur{from{opacity:.72}to{opacity:1}}',
    '.ja-leg.ja-non{color:#FFB3A3}',
    '.ja-pions{display:flex;gap:7px}',
    '.ja-pions i{display:block;width:13px;height:13px;border-radius:50%;background:#1A110D;box-shadow:inset 0 2px 3px rgba(0,0,0,.95),0 1px 0 rgba(255,230,170,.28)}',
    '.ja-pions i.ja-plein{background:radial-gradient(circle at 36% 30%,#FFF6D0,#FFD469 46%,#B37A12);box-shadow:0 0 8px rgba(255,200,80,.9),inset 0 -1px 0 rgba(120,72,8,.6)}',
    '.ja-calque{position:absolute;inset:0;pointer-events:none}',
    '.ja-objet{position:absolute;left:0;top:0;pointer-events:none;will-change:transform}',
    '.ja-corps{position:absolute;inset:0;animation:ja-surgit .12s cubic-bezier(.2,1.6,.5,1) both;filter:drop-shadow(0 5px 4px rgba(0,0,0,.6))}',
    '.ja-corps svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '@keyframes ja-surgit{from{transform:scale(.6);opacity:.5}to{transform:scale(1);opacity:1}}',
    '.ja-anneau circle{fill:none;stroke-width:3.4}',
    '.ja-anneau .ja-piste{stroke:rgba(0,0,0,.5)}',
    '.ja-anneau .ja-reste{stroke:var(--or);stroke-linecap:round;stroke-dasharray:100;transform:rotate(-90deg)}',
    '.ja-objet.ja-presse .ja-reste{stroke:#FF8A5C}',
    '.ja-objet.ja-touche .ja-corps{animation:ja-touche .2s ease-out forwards}',
    '@keyframes ja-touche{from{transform:scale(1);opacity:1;filter:brightness(1.7)}to{transform:scale(1.32);opacity:0;filter:brightness(2.4)}}',
    '.ja-objet.ja-fuit .ja-corps{animation:ja-fuit .28s ease-in forwards}',
    '@keyframes ja-fuit{from{transform:none;opacity:1;filter:saturate(.25) brightness(.75)}to{transform:translateY(18px) scale(.5);opacity:0;filter:saturate(0) brightness(.5)}}',
    '.ja-objet.ja-part .ja-corps{animation:ja-part .16s ease-in forwards}',
    '@keyframes ja-part{from{transform:none;opacity:1}to{transform:translateY(8px) scale(.55);opacity:0}}',
    '.ja-objet.ja-frappe .ja-corps{animation:ja-frappe .36s ease-out forwards}',
    '@keyframes ja-frappe{0%{transform:none;filter:sepia(1) saturate(6) hue-rotate(-35deg)}22%{transform:translateX(-7px) rotate(-7deg)}46%{transform:translateX(7px) rotate(7deg)}70%{transform:translateX(-3px);opacity:1}100%{transform:translateY(10px) scale(.7);opacity:0;filter:sepia(1) saturate(6) hue-rotate(-35deg)}}',
    '.ja-eclat{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}',
    '.ja-eclat i{position:absolute;border-radius:50%;border:4px solid var(--or);box-shadow:0 0 16px rgba(255,200,80,.95),inset 0 0 12px rgba(255,226,140,.8);animation:ja-onde .36s ease-out forwards}',
    '.ja-eclat.ja-mal i{border-color:#F0553F;box-shadow:0 0 18px rgba(240,80,60,.95),inset 0 0 14px rgba(240,80,60,.75)}',
    '@keyframes ja-onde{from{transform:scale(.6);opacity:1}to{transform:scale(1.5);opacity:0}}',
    '.ja-eclat b{position:absolute;left:-2px;top:-6px;width:4px;height:12px;border-radius:2px;background:linear-gradient(#FFF6D0,#FFD469 60%,#D9A236);box-shadow:0 0 6px rgba(255,200,80,.9);animation:ja-brin .4s ease-out forwards}',
    '@keyframes ja-brin{from{transform:rotate(var(--a)) translateY(var(--r0));opacity:1}to{transform:rotate(var(--a)) translateY(var(--r1)) scaleY(.4);opacity:0}}',
    '.ja-eclat svg{position:absolute;overflow:visible;animation:ja-croix .42s ease-out forwards}',
    '@keyframes ja-croix{0%{transform:scale(.5);opacity:0}25%{transform:scale(1.12);opacity:1}60%{transform:scale(1);opacity:1}100%{transform:scale(1);opacity:0}}',
    '.ja-ms{position:absolute;left:0;top:0;font-weight:800;font-size:14px;line-height:1;color:var(--ivoire);text-shadow:0 1px 0 #000,0 0 6px rgba(0,0,0,.95);white-space:nowrap;pointer-events:none}',
    '.ja-ms span{display:block;transform:translate(-50%,-50%);animation:ja-ms .6s ease-out forwards}',
    '@keyframes ja-ms{0%{opacity:0;transform:translate(-50%,-30%)}18%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-190%)}}',
    '.ja-vide{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}',
    '.ja-vide i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;border:2px solid rgba(246,232,200,.5);animation:ja-onde .24s ease-out forwards}',
    '.ja-voile{position:absolute;left:0;right:0;bottom:0;top:-90px;pointer-events:none;opacity:0;box-shadow:inset 0 0 70px 12px rgba(225,55,35,.8)}',
    '.ja-voile.ja-vu{animation:ja-voile .42s ease-out}',
    '@keyframes ja-voile{from{opacity:1}to{opacity:0}}'
  ].join('\n');

  function injecterStyle() {
    if (document.getElementById('ja-style')) return;
    var s = document.createElement('style'); s.id = 'ja-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ---------- le jeu
  function lancer(zone, opts) {
    injecterStyle();
    opts = opts || {};
    var hud = opts.hud, graine = (opts.graine >>> 0) || 1;
    var rndFx = U.rng((graine ^ 0x5F3759DF) >>> 0);     // aléa des effets visuels (n'influe pas sur le jeu)
    var rnd = U.rng(graine);                            // aléa du niveau en cours (réamorcé à chaque niveau)

    var stoppe = false, fini = false, rendu = false, enDecompte = false, enJeu = false;
    var raf = 0, minuteries = [], obs = null;
    var tJeu = 0, dernier = 0, dernierQuart = -1;       // horloge de jeu (ms) et instant réel de la dernière image
    var niveau = 1, reg = reglages(1), vies = VIES, touches = 0;
    var leurresPrevus = [], leurresFaits = {};
    var objets = [], numero = 0, enVague = false, vagueAvecCible = false, prochaine = 0, finMessage = -1;
    var touchees = 0, manquees = 0, leurresEvites = 0, leurresTouches = 0, serie = 0, meilleureSerie = 0, sommeReac = 0;
    var W = 0, H = 0, echelle = 1, cour = { x: 0, y: 0, l: 0, h: 0 }, dernierPoint = { x: 0, y: 0 };

    // ----- décor
    var elCour = el('div', { class: 'ja-cour' });
    var pions = [];
    for (var p = 0; p < PAR_NIVEAU; p++) pions.push(el('i'));
    var elEnseigne = el('div', { class: 'ja-enseigne bois' },
      el('span', { class: 'ja-leg', html: svg(SVG_CIBLE) + '<span>Touche</span>' }),
      el('span', { class: 'ja-pions', title: 'Cibles du niveau' }, pions),
      el('span', { class: 'ja-leg ja-non', html: '<span>Épargne</span><i>' + svg(SVG_ECUYER) + svg(SVG_INTERDIT) + '</i>' }));
    var torches = [el('div', { class: 'ja-torche', html: SVG_TORCHE }), el('div', { class: 'ja-torche', html: SVG_TORCHE })];
    var calque = el('div', { class: 'ja-calque' });
    var voile = el('div', { class: 'ja-voile' });
    var scene = el('div', { class: 'ja-scene' }, torches, elCour, elEnseigne, calque, voile);
    zone.appendChild(scene);

    function mesurer() {
      W = zone.clientWidth; H = zone.clientHeight;
      echelle = U.borner(W / 390, 0.8, 1.15);
      var marge = 10, bas = 12, hEns = 44, hautEns = 2, ecart = 8;
      var l = Math.max(120, Math.min(W - 2 * marge, 430));
      // la cour est calée en bas et limitée en hauteur : tout reste à portée de pouce
      var h = Math.max(140, Math.min(H - bas - hautEns - hEns - ecart, Math.round(470 * echelle)));
      cour = { x: Math.round((W - l) / 2), y: H - bas - h, l: l, h: h };
      elCour.style.cssText = 'left:' + cour.x + 'px;top:' + cour.y + 'px;width:' + cour.l + 'px;height:' + cour.h + 'px';
      elEnseigne.style.cssText = 'left:' + cour.x + 'px;top:' + hautEns + 'px;width:' + cour.l + 'px';
      var vide = cour.y - (hautEns + hEns), hT = 76;                       // mur libre entre l'enseigne et la cour
      for (var k = 0; k < torches.length; k++) {
        torches[k].style.cssText = vide < hT + 22 ? 'display:none'
          : 'left:' + Math.round(cour.x + cour.l * (k ? 0.83 : 0.17) - 18) + 'px;top:' + Math.round(hautEns + hEns + (vide - hT) / 2 - 2) + 'px';
      }
      for (var i = 0; i < objets.length; i++) { borner(objets[i]); poser(objets[i]); }
      if (!enJeu) dernierPoint = { x: cour.x + cour.l / 2, y: cour.y + cour.h * 0.6 };
    }
    mesurer();
    if (typeof ResizeObserver === 'function') { obs = new ResizeObserver(mesurer); obs.observe(zone); }
    else window.addEventListener('resize', mesurer);

    // ----- petits outils
    function apres(ms, fn) {
      var id = setTimeout(function () {
        var i = minuteries.indexOf(id); if (i >= 0) minuteries.splice(i, 1);
        if (!stoppe) fn();
      }, ms);
      minuteries.push(id);
    }
    function oublier(noeud, ms) { apres(ms, function () { if (noeud.parentNode) noeud.parentNode.removeChild(noeud); }); }
    function son(nom) { try { AG.son.jouer(nom); } catch (e) {} }
    function message(texte, ton) { hud.message(texte, ton); finMessage = tJeu + 800; }
    /** Bande de la zone occupée par le message central du bandeau (« Niveau 7 ») : on n'y fait rien surgir tant qu'il est affiché. */
    function bandeMessage() {
      if (tJeu >= finMessage) return null;
      var m = zone.parentNode && zone.parentNode.querySelector('.jeu-msg');
      if (!m) return null;
      var a = m.getBoundingClientRect(), z = zone.getBoundingClientRect();
      if (!a.height) return null;
      var milieu = (a.top + a.bottom) / 2 - z.top;
      return { y0: milieu - 30, y1: milieu + 30 };
    }
    function borner(o) {
      var m = o.d / 2 + 4;
      o.x = U.borner(o.x, cour.x + m, Math.max(cour.x + m, cour.x + cour.l - m));
      o.y = U.borner(o.y, cour.y + m, Math.max(cour.y + m, cour.y + cour.h - m));
    }
    function poser(o) { o.el.style.transform = 'translate3d(' + (o.x - o.d / 2).toFixed(1) + 'px,' + (o.y - o.d / 2).toFixed(1) + 'px,0)'; }
    function majPions() { for (var i = 0; i < pions.length; i++) pions[i].className = i < touches ? 'ja-plein' : ''; }

    // ----- effets
    function eclat(x, y, d, bon) {
      var r = d / 2, e = el('div', { class: 'ja-eclat' + (bon ? '' : ' ja-mal'), style: 'transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' });
      e.appendChild(el('i', { style: 'left:' + (-r) + 'px;top:' + (-r) + 'px;width:' + d + 'px;height:' + d + 'px' }));
      if (bon) {
        for (var k = 0; k < 8; k++) {
          e.appendChild(el('b', { style: '--a:' + (k * 45 + rndFx() * 30 - 15).toFixed(0) + 'deg;--r0:' + (-r * 0.75).toFixed(0) + 'px;--r1:' + (-(r * 1.3 + 8 + rndFx() * 14)).toFixed(0) + 'px' }));
        }
      } else {
        var c = d * 0.8;
        e.insertAdjacentHTML('beforeend', svg(SVG_CROIX));
        e.lastChild.style.cssText = 'left:' + (-c / 2) + 'px;top:' + (-c / 2) + 'px;width:' + c + 'px;height:' + c + 'px';
      }
      calque.appendChild(e); oublier(e, 480);
    }
    function etiquette(x, y, texte) {
      var e = el('div', { class: 'ja-ms', style: 'transform:translate(' + x.toFixed(1) + 'px,' + Math.max(12, y).toFixed(1) + 'px)' }, el('span', { text: texte }));
      calque.appendChild(e); oublier(e, 640);
    }
    function effetVide(x, y) {
      var e = el('div', { class: 'ja-vide', style: 'transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' }, el('i'));
      calque.appendChild(e); oublier(e, 280);
    }
    function flashRouge() { voile.className = 'ja-voile'; void voile.offsetWidth; voile.className = 'ja-voile ja-vu'; }

    // ----- niveaux et vagues
    function preparerNiveau() {
      reg = reglages(niveau);
      rnd = U.rng(U.hash(graine + '/' + niveau));
      leurresFaits = {};
      // rangs (nombre de cibles déjà touchées dans le niveau) auxquels surgit un écuyer ; jamais en ouverture des premiers niveaux
      var rangs = niveau < 9 ? [1, 2, 3] : [0, 1, 2, 3];
      leurresPrevus = U.melanger(rangs, rnd).slice(0, reg.leurres);
    }

    /** Tire une place entièrement dans la cour, à l'écart des objets de la vague et à distance raisonnable de `ancre`. */
    function placer(d, autres, ancre, dMin, dMax, bande) {
      var m = d / 2 + 4, x0 = cour.x + m, x1 = Math.max(x0, cour.x + cour.l - m), y0 = cour.y + m, y1 = Math.max(y0, cour.y + cour.h - m);
      var mieux = null, noteMieux = -Infinity;
      for (var k = 0; k < 30; k++) {
        var x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), note = Infinity, i, e;
        for (i = 0; i < autres.length; i++) note = Math.min(note, Math.hypot(x - autres[i].x, y - autres[i].y) - (d + autres[i].d) / 2 - 16);
        if (ancre) { e = Math.hypot(x - ancre.x, y - ancre.y); note = Math.min(note, e - dMin, dMax - e); }
        if (bande) note = Math.min(note, Math.max(bande.y0 - (y + d / 2), (y - d / 2) - bande.y1));
        if (note >= 0) return { x: x, y: y };
        if (note > noteMieux) { noteMieux = note; mieux = { x: x, y: y }; }
      }
      return mieux;
    }

    function creer(type, pos, d, duree, vx, vy) {
      var o = { id: ++numero, type: type, x: pos.x, y: pos.y, d: d, vx: vx, vy: vy, naissance: tJeu, duree: duree, fin: tJeu + duree, reel: performance.now(), presse: false, el: null, reste: null };
      var anneau = type === 'cible' ? '<svg class="ja-anneau" viewBox="-50 -50 100 100" aria-hidden="true"><circle class="ja-piste" r="47"/><circle class="ja-reste" r="47" pathLength="100"/></svg>' : '';
      o.el = el('div', { class: 'ja-objet ja-' + type, style: 'width:' + d + 'px;height:' + d + 'px' },
        el('div', { class: 'ja-corps', html: anneau + svg(type === 'cible' ? SVG_CIBLE : SVG_ECUYER) }));
      o.reste = o.el.querySelector('.ja-reste');
      borner(o); poser(o);
      calque.appendChild(o.el);
      objets.push(o);
      return o;
    }

    function lancerVague() {
      var manque = PAR_NIVEAU - touches, leurre = false, seul = false, nb = 1;
      if (leurresPrevus.indexOf(touches) >= 0 && !leurresFaits[touches]) { leurresFaits[touches] = true; leurre = true; seul = rnd() >= reg.pAvec; }
      if (leurre && seul) nb = 0;
      else if (manque >= 2 && rnd() < reg.pDouble) nb = 2;
      var d = Math.round(reg.taille * echelle);
      // un écuyer seul reste aussi longtemps qu'une cible ; deux cibles ensemble restent une fois et demie plus longtemps ;
      // un écuyer à côté d'une cible laisse un peu de marge pour choisir
      var duree = reg.duree * ((nb === 2 ? 1.5 : 1) + (leurre && nb ? 0.12 : 0));
      var vx = 0, vy = 0;
      if (rnd() < reg.pMobile) { var a = rnd() * Math.PI * 2, v = reg.vitesse * echelle * (0.8 + 0.4 * rnd()); vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
      var pres = 0.26 * cour.l, loin = 0.62 * cour.l, poses = [], bande = bandeMessage(), pos, i;
      for (i = 0; i < nb; i++) {
        pos = placer(d, poses, i === 0 ? dernierPoint : poses[0], i === 0 ? pres : 0, i === 0 ? loin : 0.7 * cour.l, bande);
        poses.push({ x: pos.x, y: pos.y, d: d });
        creer('cible', pos, d, duree, vx, vy);
      }
      if (leurre) {
        pos = placer(d, poses, dernierPoint, nb ? 0 : pres, nb ? Infinity : loin, bande);
        creer('leurre', pos, d, duree, vx, vy);
      }
      enVague = true; vagueAvecCible = nb > 0;
    }

    function retirer(o) { var i = objets.indexOf(o); if (i >= 0) objets.splice(i, 1); }
    function congedier(o) { retirer(o); o.el.classList.add('ja-part'); oublier(o.el, 200); }

    /** À appeler après chaque objet résolu : renvoie les écuyers restés seuls et programme la vague suivante. */
    function finVague() {
      if (vagueAvecCible && !objets.some(function (o) { return o.type === 'cible'; })) {
        objets.slice().forEach(function (o) { leurresEvites++; congedier(o); });
      }
      if (enVague && !objets.length) { enVague = false; prochaine = tJeu + reg.pause * (0.75 + 0.5 * rnd()); }
    }

    function niveauSuivant() {
      objets.slice().forEach(function (o) { leurresEvites++; congedier(o); });
      enVague = false;
      if (niveau >= NIVEAUX) { niveau = NIVEAUX + 1; touches = 0; terminer('maitre'); return; }
      niveau++; touches = 0;
      preparerNiveau();
      hud.niveau(niveau); message('Niveau ' + niveau); son('niveau');
      prochaine = tJeu + 180 + reg.pause * (0.75 + 0.5 * rnd());
      apres(240, majPions);                 // les quatre pions restent allumés un instant
    }

    function perdreVie() {
      vies--; serie = 0;
      hud.vies(Math.max(0, vies), VIES); hud.score('');
      flashRouge();
      if (vies <= 0) terminer('vies'); else son('rate');
    }

    function toucher(o, t) {
      retirer(o);
      if (o.type === 'cible') {
        var reac = Math.max(0, t - o.naissance);
        touchees++; touches++; serie++; sommeReac += reac;
        if (serie > meilleureSerie) meilleureSerie = serie;
        dernierPoint = { x: o.x, y: o.y };
        o.el.classList.add('ja-touche'); oublier(o.el, 230);
        eclat(o.x, o.y, o.d, true);
        etiquette(o.x, o.y - o.d / 2 - 10, Math.round(reac) + ' ms');
        hud.score(serie >= 2 ? 'Série ' + serie : '');
        majPions();
        if (touches >= PAR_NIVEAU) niveauSuivant();
        else { son(reac <= o.duree * 0.5 ? 'parfait' : 'ok'); finVague(); }
      } else {
        leurresTouches++;
        o.el.classList.add('ja-frappe'); oublier(o.el, 380);
        eclat(o.x, o.y, o.d, false);
        message('Pas l’écuyer !', 'mauvais');
        perdreVie();
        if (!fini) finVague();
      }
    }

    function expirer(o) {
      retirer(o);
      if (o.type === 'cible') {
        manquees++;
        o.el.classList.add('ja-fuit'); oublier(o.el, 300);
        eclat(o.x, o.y, o.d, false);
        perdreVie();
      } else {
        leurresEvites++;
        o.el.classList.add('ja-part'); oublier(o.el, 200);
      }
      if (!fini) finVague();
    }

    function resultat(cause) {
      var details = {
        'Cibles touchées': touchees,
        'Cibles manquées': manquees,
        'Écuyers épargnés': leurresEvites,
        'Écuyers touchés': leurresTouches,
        'Meilleure série': meilleureSerie
      };
      if (touchees) details['Réaction moyenne'] = Math.round(sommeReac / touchees) + ' ms';
      return {
        niveau: cause === 'maitre' ? NIVEAUX : niveau - 1,
        progression: cause === 'maitre' ? 0 : U.borner(touches / PAR_NIVEAU, 0, 1),
        details: details
      };
    }

    function terminer(cause) {
      if (fini) return;
      fini = true; enJeu = false;
      cancelAnimationFrame(raf);
      zone.removeEventListener('pointerdown', surPointeur);
      objets.slice().forEach(congedier);
      var res = resultat(cause);
      if (cause === 'maitre') { hud.message('Vingt niveaux !'); son('parfait'); }
      else { if (cause === 'temps') { hud.temps(0); hud.message('Temps écoulé'); } son('fin'); }
      apres(700, function () { if (!rendu) { rendu = true; if (opts.surFin) opts.surFin(res); } });
    }

    // ----- entrées
    function surPointeur(e) {
      if (!enJeu || fini || stoppe) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.cancelable) e.preventDefault();
      var r = zone.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var maintenant = performance.now(), ts = e.timeStamp;
      if (!(ts > 0) || Math.abs(maintenant - ts) > 500) ts = maintenant;       // horodatage douteux : heure courante
      var t = tJeu + U.borner(ts - dernier, -50, 100);
      var choisi = null, pres = Infinity, i, o, dist;
      for (i = 0; i < objets.length; i++) {
        o = objets[i]; dist = Math.hypot(x - o.x, y - o.y);
        if (dist <= o.d / 2 + TOLERANCE && dist < pres) { pres = dist; choisi = o; }
      }
      if (choisi) toucher(choisi, t); else effetVide(x, y);
    }

    // ----- boucle
    function image(t) {
      if (stoppe || fini) return;
      raf = requestAnimationFrame(image);
      var dt = t - dernier;
      if (dt <= 0) return;
      dernier = t;
      if (dt > 100) dt = 100;                 // onglet masqué, à-coup : le jeu ne fait pas de bond
      tJeu += dt;
      var i, o;
      for (i = objets.length - 1; i >= 0; i--) {
        o = objets[i];
        if (o && tJeu >= o.fin) { expirer(o); if (fini) return; }
      }
      for (i = 0; i < objets.length; i++) {
        o = objets[i];
        if (o.vx || o.vy) {
          var m = o.d / 2 + 4;
          o.x += o.vx * dt / 1000; o.y += o.vy * dt / 1000;
          if (o.x < cour.x + m) { o.x = cour.x + m; o.vx = Math.abs(o.vx); } else if (o.x > cour.x + cour.l - m) { o.x = cour.x + cour.l - m; o.vx = -Math.abs(o.vx); }
          if (o.y < cour.y + m) { o.y = cour.y + m; o.vy = Math.abs(o.vy); } else if (o.y > cour.y + cour.h - m) { o.y = cour.y + cour.h - m; o.vy = -Math.abs(o.vy); }
          poser(o);
        }
        if (o.reste) {
          var f = U.borner((o.fin - tJeu) / o.duree, 0, 1);
          o.reste.style.strokeDashoffset = (100 * (1 - f)).toFixed(1);
          if (!o.presse && f < 0.3) { o.presse = true; o.el.classList.add('ja-presse'); }
        }
      }
      if (!enVague && tJeu >= prochaine) lancerVague();
      var quart = Math.floor(tJeu / 250);
      if (quart !== dernierQuart) { dernierQuart = quart; hud.temps(1 - tJeu / DUREE); }
      if (tJeu >= DUREE) terminer('temps');
    }

    function demarrer() {
      enJeu = true;
      tJeu = 0; dernier = performance.now(); prochaine = 450;
      zone.addEventListener('pointerdown', surPointeur);
      raf = requestAnimationFrame(image);
    }

    function arreter() {
      if (stoppe) return;
      stoppe = true; fini = true; enJeu = false;
      cancelAnimationFrame(raf);
      minuteries.forEach(clearTimeout); minuteries = [];
      zone.removeEventListener('pointerdown', surPointeur);
      if (obs) obs.disconnect(); else window.removeEventListener('resize', mesurer);
      if (enDecompte) {                       // compte à rebours du bandeau encore en cours : on le coupe aussi
        if (typeof hud._stopDecompte === 'function') hud._stopDecompte();
        var d = zone.querySelector('.jeu-decompte'); if (d && d.parentNode) d.parentNode.removeChild(d);
      }
      objets = [];
      if (scene.parentNode) scene.parentNode.removeChild(scene);
    }

    // ----- mise en route
    preparerNiveau();
    hud.niveau(1); hud.vies(VIES, VIES); hud.temps(1); hud.score('');
    majPions();
    enDecompte = true;
    Promise.resolve(hud.decompte()).then(function () {
      enDecompte = false;
      if (!stoppe) demarrer();
    });

    return {
      arreter: arreter,
      /** Pour les essais : objets présents, en coordonnées de la fenêtre. `depuis` = ms réelles depuis l'apparition. */
      cibles: function () {
        var r = zone.getBoundingClientRect(), maintenant = performance.now();
        return objets.map(function (o) {
          return { id: o.id, type: o.type, x: r.left + o.x, y: r.top + o.y, rayon: o.d / 2, depuis: maintenant - o.reel, duree: o.duree, mobile: !!(o.vx || o.vy) };
        });
      },
      /** Pour les essais : état courant de la séance. */
      etat: function () {
        return { niveau: niveau, vies: vies, touches: touches, temps: tJeu, enJeu: enJeu, fini: fini, stoppe: stoppe,
          cour: { x: cour.x, y: cour.y, l: cour.l, h: cour.h }, zone: { l: W, h: H } };
      }
    };
  }

  AG.jeux.definir({
    id: 'reaction',
    stat: 'reflexes',
    nom: 'Jeu de réflexes',
    resume: 'Touche les cibles de paille avant qu’elles ne se dérobent.',
    regles: [
      'Touche chaque cible de paille dès qu’elle surgit dans la cour.',
      'Ne touche jamais l’écuyer : laisse-le filer.',
      'Une cible manquée ou un écuyer touché coûte une vie. Tu en as trois.',
      'Quatre cibles touchées font passer au niveau suivant.'
    ],
    lancer: lancer
  });
})();
