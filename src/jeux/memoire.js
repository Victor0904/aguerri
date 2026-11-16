/* Aguerri — mini-jeu « memoire » (caractéristique mémoire) : pierres runiques à rallumer dans l'ordre.
   Des pierres s'illuminent l'une après l'autre, chacune avec sa note ; le joueur rejoue la séquence.
   Le sablier de la séance ne s'écoule que pendant les phases de réponse. Tout l'aléa vient de opts.graine. */
(function () {
  'use strict';
  var AG = window.AG;
  if (!AG || !AG.jeux) return;
  var U = AG.util, el = AG.el;

  // ---------- réglages
  var NIVEAUX = 20, VIES = 3;
  var BUDGET = 60000;      // temps de réponse total, en ms (le sablier ne coule que pendant la saisie)
  var T_ENTREE = 350;      // après le décompte, avant la première démonstration
  var T_SUITE = 440;       // entre une séquence réussie et la démonstration suivante
  var T_ENVERS = 320;      // rallonge quand la séquence sera à rejouer à l'envers
  var T_GRILLE = 280;      // rallonge quand de nouvelles pierres apparaissent
  var T_ECHEC = 650;       // après une erreur, avant de préparer une nouvelle séquence
  var T_REPRISE = 400;     // puis avant sa démonstration
  var T_FIN = 800;         // dernier retour visuel avant de rendre le résultat

  /** Difficulté du niveau n (1..20) : longueur de la séquence, nombre de pierres, pas de la démonstration (ms), variantes. */
  function reglage(n) {
    return {
      longueur: 3 + Math.floor((n - 1) / 2),                              // 3 3 4 4 5 5 … 12 12
      pierres: n < 6 ? 4 : n < 12 ? 6 : 9,                                // grille 2 × 2, puis 2 × 3, puis 3 × 3
      pas: Math.max(165, Math.round(460 * Math.pow(0.945, n - 1))),       // 460 ms au niveau 1, 276 au 10, 197 au 16, 165 au 20
      envers: n >= 14 && n % 2 === 0,                                     // niveaux 14, 16, 18, 20
      jumelles: n >= 17                                                   // pierres qui se ressemblent
    };
  }

  // ---------- pierres : une identité par touche du pavé numérique (1 en bas à gauche … 9 en haut à droite)
  var RUNES = {
    tiwaz: 'M50 16V86M22 44 50 16 78 44',
    gebo: 'M24 18 76 82M76 18 24 82',
    thurisaz: 'M34 12V88M34 30 70 50 34 70',
    ingwaz: 'M50 13 85 50 50 87 15 50Z',
    sowilo: 'M68 14 32 46 68 54 32 86',
    kenaz: 'M70 16 30 50 70 84',
    algiz: 'M50 14V86M20 18 50 50 80 18',
    dagaz: 'M22 22V78L78 22V78Z',
    fehu: 'M34 14V88M34 60 74 32M34 38 66 14'
  };
  var PIERRES = {
    1: { rune: 'tiwaz', lueur: '#FFD469' }, 2: { rune: 'gebo', lueur: '#FF6A52' }, 3: { rune: 'thurisaz', lueur: '#56E0C6' },
    4: { rune: 'ingwaz', lueur: '#7BE08F' }, 5: { rune: 'sowilo', lueur: '#6FAEFF' }, 6: { rune: 'kenaz', lueur: '#FFA13D' },
    7: { rune: 'algiz', lueur: '#C39BFF' }, 8: { rune: 'dagaz', lueur: '#D6F4FF' }, 9: { rune: 'fehu', lueur: '#FF8FCB' }
  };
  // pierres jumelles : une même hampe, un seul trait qui change de place ; même lueur dorée
  var JUMELLES = {
    1: 'M50 14V86M50 14 76 38', 2: 'M50 14V86M50 14 24 38', 3: 'M50 14V86M50 46 76 22',
    4: 'M50 14V86M50 46 24 22', 5: 'M50 14V86M32 38 68 62', 6: 'M50 14V86M32 62 68 38',
    7: 'M50 14V86M50 54 76 78', 8: 'M50 14V86M50 54 24 78', 9: 'M50 14V86M50 86 76 62'
  };
  // une note par pierre, du grave (en bas à gauche) à l'aigu (en haut à droite) ; les quatre premières pierres gardent leur note à six
  var GAMMES = {
    4: [261.63, 329.63, 392.00, 523.25],
    6: [261.63, 329.63, 392.00, 523.25, 659.25, 783.99],
    9: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99]
  };

  var ICONES = {
    oeil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>',
    main: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.5V4.6a1.6 1.6 0 0 1 3.2 0V10"/><path d="M12.2 10.4V9.2a1.6 1.6 0 0 1 3.2 0v1.9"/><path d="M15.4 11.3v-.6a1.6 1.6 0 0 1 3.2 0V15a6.5 6.5 0 0 1-6.5 6.5h-.8a6 6 0 0 1-4.6-2.1l-3.1-3.7a1.6 1.6 0 0 1 2.4-2.1L9 15.6"/></svg>',
    retour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>'
  };

  // ---------- style propre au jeu (classes .jm-…)
  var CSS = [
    '.jm{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:10px 14px 16px;font-family:var(--f-texte);color:var(--ivoire)}',
    /* bandeau de phase */
    '.jm-haut{flex:0 0 auto;width:100%;max-width:402px}',
    '.jm-phase{width:100%;min-height:68px;display:flex;align-items:center;gap:12px;padding:6px 14px 6px 10px}',
    '.jm-estompe{animation:jm-estompe .9s}',
    '.jm-phase.jm-jouer{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);border:3px solid #5A3606;border-radius:10px;box-shadow:inset 0 1px 0 #FFF8DC,inset 0 -3px 0 rgba(120,72,8,.55),0 0 22px rgba(255,190,70,.5),0 6px 14px rgba(0,0,0,.55);color:#3A2108}',
    '.jm-phase.jm-jouer.jm-inv{background:linear-gradient(180deg,#F08A6E 0%,#CC4632 36%,#A32B1C 68%,#701A10 100%);border-color:#3A0A05;box-shadow:inset 0 1px 0 #FFC4B0,inset 0 -3px 0 rgba(70,10,4,.55),0 0 22px rgba(240,90,60,.55),0 6px 14px rgba(0,0,0,.55);color:#FFF3E0}',
    '.jm-phase.jm-pop{animation:jm-pop .26s ease-out}',
    '.jm-ico{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:clamp(38px,11.8vw,46px);height:clamp(38px,11.8vw,46px);border-radius:50%;border:2px solid currentColor;background:rgba(255,255,255,.2)}',
    '.jm-ico svg{width:60%;height:60%;display:block}',
    '.jm-txt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}',
    '.jm-titre{font-family:var(--f-titre);font-weight:800;font-size:clamp(25px,7.7vw,30px);line-height:1}',
    '.jm-sous{font-size:clamp(12px,3.7vw,14.5px);font-weight:700;line-height:1.15;opacity:.86}',
    '.jm-sous.jm-alerte{display:flex;align-items:center;gap:5px;color:var(--rouge2);opacity:1;font-weight:800}',
    '.jm-sous.jm-alerte svg{width:17px;height:17px;flex:0 0 auto}',
    /* frise d'avancement */
    '.jm-frise{flex:0 0 auto;display:flex;justify-content:center;align-items:center;gap:clamp(5px,2.2vw,10px);height:30px;margin:auto 0 10px}',
    '.jm-case{flex:0 0 auto;width:clamp(10px,3.7vw,15px);height:clamp(10px,3.7vw,15px);transform:rotate(45deg);border-radius:2px;background:#0f0b13;border:1.5px solid #7a643c;box-shadow:inset 0 1px 2px rgba(0,0,0,.9)}',
    '.jm-case.jm-vue{background:var(--ivoire2);border-color:var(--ivoire);box-shadow:0 0 8px rgba(246,232,200,.65)}',
    '.jm-case.jm-ok{background:var(--or);border-color:#FFF0B8;box-shadow:0 0 10px rgba(255,200,80,.9)}',
    '.jm-inv .jm-case.jm-ok{background:#FF8A6C;border-color:#FFD0C2;box-shadow:0 0 10px rgba(255,110,80,.9)}',
    '.jm-case.jm-suiv{border-color:var(--or);animation:jm-suiv .8s ease-in-out infinite}',
    '.jm-frise.jm-finie .jm-case{animation:jm-finie .32s ease-out}',
    /* pierres */
    '.jm-grille{flex:0 0 auto;display:grid;grid-template-columns:repeat(var(--jm-c,2),var(--jm-t,120px));gap:var(--jm-e,12px);justify-content:center}',
    '.jm-pierre{position:relative;width:var(--jm-t,120px);height:var(--jm-t,120px);border-radius:10px;border:1px solid #0b080e;cursor:pointer;background:radial-gradient(130% 100% at 28% 10%,rgba(255,255,255,.14),rgba(255,255,255,0) 54%),linear-gradient(155deg,#544c5b 0%,#3a3340 42%,#231e29 100%);box-shadow:inset 0 2px 0 rgba(255,255,255,.17),inset 0 -6px 0 rgba(0,0,0,.36),inset 0 0 22px rgba(0,0,0,.45),0 5px 0 #0b080e,0 12px 18px rgba(0,0,0,.6);transition:box-shadow .16s}',
    '.jm-pret .jm-pierre{box-shadow:inset 0 2px 0 rgba(255,255,255,.2),inset 0 -6px 0 rgba(0,0,0,.36),inset 0 0 22px rgba(0,0,0,.4),0 0 0 2px var(--or2),0 5px 0 #0b080e,0 12px 18px rgba(0,0,0,.6)}',
    '.jm-pierre::before,.jm-pierre::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0}',
    '.jm-pierre::before{background:radial-gradient(circle at 50% 50%,var(--jm-l) 0%,rgba(0,0,0,0) 76%)}',
    '.jm-pierre::after{box-shadow:0 0 0 2px var(--jm-l),0 0 28px 5px var(--jm-l),inset 0 0 20px -6px var(--jm-l)}',
    '.jm-pierre svg{position:absolute;left:19%;top:19%;width:62%;height:62%;overflow:visible;pointer-events:none;fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.jm-creux .jm-r1{stroke:rgba(255,255,255,.16);stroke-width:9}',
    '.jm-creux .jm-r2{stroke:#120e17;stroke-width:9}',
    '.jm-feu{opacity:0;stroke:var(--jm-l);stroke-width:8.5;filter:drop-shadow(0 0 5px var(--jm-l))}',
    '.jm-feu .jm-r3{stroke:#fff;stroke-width:2.6;opacity:.75}',
    '.jm-touche{display:none;position:absolute;left:7px;top:4px;font-size:12px;font-weight:800;color:var(--ivoire2);opacity:.5;pointer-events:none}',
    '@media (hover:hover) and (pointer:fine){.jm-touche{display:block}}',
    '.jm-pierre.jm-nait{animation:jm-nait .3s ease-out backwards;animation-delay:calc(var(--jm-o,0)*28ms)}',
    '.jm-pierre.jm-vif{animation:jm-bond var(--jm-d,300ms) ease-out}',
    '.jm-vif::before{animation:jm-face var(--jm-d,300ms) ease-out}',
    '.jm-vif::after,.jm-vif .jm-feu{animation:jm-halo var(--jm-d,300ms) ease-out}',
    '.jm-pierre.jm-faux{--jm-l:#FF4E3A!important;animation:jm-secousse .5s ease-out}',
    '.jm-faux::before{animation:jm-face .5s ease-out}',
    '.jm-faux::after,.jm-faux .jm-feu{animation:jm-halo .5s ease-out}',
    '@keyframes jm-face{0%{opacity:0}12%{opacity:.6}64%{opacity:.6}100%{opacity:0}}',
    '@keyframes jm-halo{0%{opacity:0}12%{opacity:1}64%{opacity:1}100%{opacity:0}}',
    '@keyframes jm-bond{0%{transform:scale(1)}14%{transform:scale(1.045)}64%{transform:scale(1.045)}100%{transform:scale(1)}}',
    '@keyframes jm-secousse{0%,100%{transform:translateX(0)}15%{transform:translateX(-7px)}35%{transform:translateX(6px)}55%{transform:translateX(-4px)}75%{transform:translateX(2px)}}',
    '@keyframes jm-nait{0%{opacity:0;transform:scale(.8)}100%{opacity:1;transform:scale(1)}}',
    '@keyframes jm-pop{0%{transform:scale(.95)}55%{transform:scale(1.03)}100%{transform:scale(1)}}',
    '@keyframes jm-suiv{0%,100%{box-shadow:0 0 0 0 rgba(255,212,105,.0),inset 0 1px 2px rgba(0,0,0,.9)}50%{box-shadow:0 0 9px 2px rgba(255,212,105,.75),inset 0 1px 2px rgba(0,0,0,.9)}}',
    '@keyframes jm-finie{0%{transform:rotate(45deg) scale(1)}45%{transform:rotate(45deg) scale(1.45)}100%{transform:rotate(45deg) scale(1)}}',
    '@keyframes jm-estompe{0%{opacity:1}14%{opacity:.14}66%{opacity:.14}100%{opacity:1}}'
  ].join('\n');

  function poserStyle() {
    if (document.getElementById('jm-style')) return;
    var s = document.createElement('style');
    s.id = 'jm-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function svgRune(d, classe, reflet) {
    return '<svg class="' + classe + '" viewBox="0 0 100 100" aria-hidden="true">' +
      (reflet ? '<path class="jm-r1" d="' + d + '" transform="translate(1.6 2.4)"/><path class="jm-r2" d="' + d + '"/>'
        : '<path d="' + d + '"/><path class="jm-r3" d="' + d + '"/>') + '</svg>';
  }

  // ---------- le jeu
  function lancer(zone, opts) {
    opts = opts || {};
    poserStyle();
    var hud = opts.hud || {};
    function H(nom, a, b) { try { if (typeof hud[nom] === 'function') return hud[nom](a, b); } catch (e) { /* le bandeau ne doit jamais bloquer le jeu */ } }
    var rnd = U.rng(opts.graine == null ? U.graine() : opts.graine);

    // état
    var phase = 'decompte';            // 'decompte' | 'attente' | 'demo' | 'reponse' | 'bilan' | 'fini'
    var niveau = 1, vies = VIES, restant = BUDGET;
    var reg = reglage(1), seq = [], attendu = [], pos = 0, meilleur = 0;
    var demoDebut = 0, demoVu = 0, demoSon = 0;
    var horloge = 0, dernier = 0, raf = 0, taches = [], dernierTemps = -1;
    var arrete = false, fini = false, rendu = false;
    var stat = { reussies: 0, erreurs: 0, touches: 0, plusLongue: 0 };
    var grilleNb = 0, grilleJum = null, cols = 2, rangs = 2, pierres = [], parTouche = {}, cases = [];

    // ----- DOM
    var ico = el('span', { class: 'jm-ico' }), titre = el('span', { class: 'jm-titre' }), sous = el('span', { class: 'jm-sous' });
    var bandeau = el('div', { class: 'jm-phase parch' }, ico, el('span', { class: 'jm-txt' }, titre, sous));
    var frise = el('div', { class: 'jm-frise' });
    var grille = el('div', { class: 'jm-grille' });
    var haut = el('div', { class: 'jm-haut' }, bandeau);
    var racine = el('div', { class: 'jm' }, haut, frise, grille);
    zone.appendChild(racine);

    function poserGrille(nb, jumelles) {
      grilleNb = nb; grilleJum = jumelles;
      cols = nb === 9 ? 3 : 2; rangs = nb / cols;
      // six pierres : deux colonnes de trois, ou trois colonnes de deux si l'écran est trop bas pour de belles pierres
      if (nb === 6 && taille(3, 2) > taille(2, 3) * 1.08) { cols = 3; rangs = 2; }
      AG.vider(grille); pierres = []; parTouche = {};
      var touches = [], r, c;
      for (r = 0; r < rangs; r++) for (c = 0; c < cols; c++) touches.push((rangs - 1 - r) * 3 + c + 1);
      var rang = touches.slice().sort(function (x, y) { return x - y; });
      touches.forEach(function (touche, i) {
        var d = jumelles ? JUMELLES[touche] : RUNES[PIERRES[touche].rune];
        var e = el('div', {
          class: 'jm-pierre jm-nait', 'data-i': i,
          style: { '--jm-l': jumelles ? '#FFD469' : PIERRES[touche].lueur, '--jm-o': i },
          html: svgRune(d, 'jm-creux', true) + svgRune(d, 'jm-feu', false) + '<span class="jm-touche">' + touche + '</span>'
        });
        grille.appendChild(e);
        pierres.push({ el: e, touche: touche, note: GAMMES[nb][rang.indexOf(touche)] });
        parTouche[touche] = i;
      });
      agencer();
    }

    /** Bande occupée par le flash central du bandeau commun (.jeu-msg), repérée dans la zone ; null si elle est introuvable. */
    function bandeMessage() {
      try {
        var cadre = hud.racine || zone.parentNode, m = cadre.querySelector('.jeu-msg');
        if (m && m.offsetParent === zone.offsetParent) { var h0 = m.offsetTop - zone.offsetTop; return { haut: h0, bas: h0 + Math.max(m.offsetHeight, 56) }; }
        var rc = cadre.getBoundingClientRect(), rz = zone.getBoundingClientRect(), h1 = rc.top + rc.height * 0.34 - rz.top;
        return { haut: h1, bas: h1 + 56 };
      } catch (err) { return null; }
    }

    /** Taille des pierres d'une grille de c colonnes et r rangs : la plus grande qui tient sous le bandeau de phase et, si possible, sous le flash central. */
    function taille(c, r) {
      var L = zone.clientWidth, Ht = zone.clientHeight;
      if (!L || !Ht) return 0;
      var e = c === 2 ? 14 : 12, frise0 = 40;                   // écart entre pierres ; frise et sa marge
      var tl = (Math.min(L, 430) - 28 - (c - 1) * e) / c;
      function hauteur(reserve) { return (Ht - 16 - reserve - (r - 1) * e) / r; }
      var th = hauteur(10 + haut.offsetHeight + 8 + frise0), bande = bandeMessage();
      if (bande && hauteur(bande.bas + frise0) >= 72) th = Math.min(th, hauteur(bande.bas + frise0));
      var t = Math.floor(Math.min(tl, th, c === 2 ? 168 : 122));
      return Math.max(t, Math.min(72, Math.floor(tl)));
    }
    function agencer() {
      var t = taille(cols, rangs);
      if (!t) return;
      racine.style.setProperty('--jm-t', t + 'px');
      racine.style.setProperty('--jm-e', (cols === 2 ? 14 : 12) + 'px');
      racine.style.setProperty('--jm-c', String(cols));
    }
    var obs = null;
    if (window.ResizeObserver) { obs = new ResizeObserver(agencer); obs.observe(zone); }
    else window.addEventListener('resize', agencer);

    function poserFrise(n) {
      AG.vider(frise); cases = [];
      frise.classList.remove('jm-finie');
      frise.classList.toggle('jm-inv', !!reg.envers);
      for (var i = 0; i < n; i++) { var c = el('i', { class: 'jm-case' }); frise.appendChild(c); cases.push(c); }
    }
    /** Case de la frise correspondant au p-ième symbole saisi (de droite à gauche quand on rejoue à l'envers). */
    function caseDe(p) { return cases[reg.envers ? cases.length - 1 - p : p]; }
    function majFrise() {
      for (var p = 0; p < cases.length; p++) {
        var c = caseDe(p);
        c.className = 'jm-case' + (p < pos ? ' jm-ok' : p === pos && phase === 'reponse' ? ' jm-suiv' : '');
      }
    }

    function afficherPhase(mode) {
      var jouer = mode === 'jouer', inv = !!reg.envers;
      bandeau.className = 'jm-phase ' + (jouer ? 'jm-jouer' + (inv ? ' jm-inv' : '') : 'parch');
      ico.innerHTML = jouer ? (inv ? ICONES.retour : ICONES.main) : ICONES.oeil;
      titre.textContent = jouer ? (inv ? 'À l\'envers' : 'À toi') : 'Observe';
      sous.className = 'jm-sous' + (!jouer && inv ? ' jm-alerte' : '');
      if (!jouer && inv) sous.innerHTML = ICONES.retour + '<span>Tu la rejoueras à l\'envers.</span>';
      else sous.textContent = jouer ? (inv ? 'De la dernière à la première.' : 'Touche-les dans le même ordre.') : 'Retiens l\'ordre des pierres.';
      grille.classList.toggle('jm-pret', jouer);
      void bandeau.offsetWidth; bandeau.classList.add('jm-pop');
    }

    function message(txt, ton) {
      H('message', txt, ton);
      // si le flash central passe devant le bandeau de phase ou la frise, ils s'effacent un instant
      var bande = bandeMessage();
      [haut, frise].forEach(function (x) {
        x.classList.remove('jm-estompe');
        if (!bande || x.offsetTop >= bande.bas || x.offsetTop + x.offsetHeight <= bande.haut) return;
        void x.offsetWidth; x.classList.add('jm-estompe');
      });
    }

    function allumer(i, duree, classe) {
      var p = pierres[i]; if (!p) return;
      p.el.style.setProperty('--jm-d', Math.round(duree) + 'ms');
      p.el.classList.remove('jm-vif', 'jm-faux', 'jm-nait');
      void p.el.offsetWidth;
      p.el.classList.add(classe || 'jm-vif');
    }
    function note(i, duree, dans) {
      var p = pierres[i], t = AG.son.temps();
      if (!p || t == null) return;
      AG.son.bip(p.note, duree, 'triangle', 0.22, t + Math.max(0, dans || 0));
    }

    // ----- minuteries : tout passe par l'horloge du jeu (requestAnimationFrame), rien ne survit à arreter()
    function plus(delai, fn) {
      var t = horloge + delai, k = taches.length;
      while (k > 0 && taches[k - 1].t > t) k--;
      taches.splice(k, 0, { t: t, fn: fn });
    }
    function majTemps(force) {
      var f = restant / BUDGET;
      if (!force && Math.abs(f - dernierTemps) < 0.002) return;
      dernierTemps = f; H('temps', f);
    }
    function image(t) {
      if (arrete) return;
      raf = requestAnimationFrame(image);
      var dt = t - dernier; dernier = t;
      if (!(dt > 0)) dt = 0; else if (dt > 250) dt = 250;      // onglet masqué ou image très en retard : le jeu ne saute pas
      horloge += dt;
      if (phase === 'reponse') {
        restant -= dt;
        if (restant <= 0) { restant = 0; majTemps(true); finir('temps'); return; }
        majTemps(false);
      }
      while (taches.length && taches[0].t <= horloge) { taches.shift().fn(); if (arrete) return; }
      if (phase === 'demo') avancerDemo();
    }

    // ----- séquences
    function tirer() {
      var s = [], doubles = 0;
      while (s.length < reg.longueur) {
        var k = U.entier(rnd, 0, reg.pierres - 1), n = s.length;
        if (n > 0 && s[n - 1] === k) {
          // une même pierre deux fois de suite : rare, jamais à cadence rapide, jamais trois fois
          if (reg.pas < 330 || doubles > 0 || (n > 1 && s[n - 2] === k)) continue;
          doubles++;
        }
        s.push(k);
      }
      return s;
    }

    function nouvelleManche(delai) {
      reg = reglage(niveau);
      if (reg.pierres !== grilleNb || reg.jumelles !== grilleJum) poserGrille(reg.pierres, reg.jumelles);
      seq = tirer();
      attendu = reg.envers ? seq.slice().reverse() : seq.slice();
      pos = 0; phase = 'attente';
      poserFrise(reg.longueur);
      afficherPhase('observer');
      H('score', '0/' + reg.longueur);
      plus(delai, function () { phase = 'demo'; demoDebut = horloge; demoVu = 0; demoSon = 0; avancerDemo(); });
    }

    function avancerDemo() {
      var e = horloge - demoDebut, pas = reg.pas, n = seq.length;
      // la note est programmée un peu en avance sur l'horloge audio, pour tomber juste sur l'allumage
      while (demoSon < n && e >= demoSon * pas - 30) { note(seq[demoSon], Math.min(0.32, pas * 0.9 / 1000), (demoSon * pas - e) / 1000); demoSon++; }
      while (demoVu < n && e >= demoVu * pas) {
        allumer(seq[demoVu], pas * 0.82);
        if (cases[demoVu]) cases[demoVu].classList.add('jm-vue');
        demoVu++;
      }
      if (e >= n * pas) ouvrirReponse();
    }

    function ouvrirReponse() {
      phase = 'reponse'; pos = 0;
      afficherPhase('jouer');
      majFrise(); majTemps(true);
    }

    /** Fin d'une phase de réponse : compte le temps écoulé depuis la dernière image. */
    function fermerReponse() {
      var d = performance.now() - dernier;
      if (d > 0) restant = Math.max(0, restant - Math.min(d, 250));
      majTemps(true);
      grille.classList.remove('jm-pret');
    }

    function toucher(i) {
      if (phase !== 'reponse' || !pierres[i]) return;         // démonstration, pause, fin : touches ignorées
      if (i !== attendu[pos]) { rater(i); return; }
      allumer(i, 260); note(i, 0.2);
      pos++; stat.touches++;
      if (pos > meilleur) meilleur = pos;
      H('score', pos + '/' + reg.longueur);
      if (pos === attendu.length) reussir(); else majFrise();
    }

    function reussir() {
      phase = 'bilan'; fermerReponse(); majFrise();
      frise.classList.add('jm-finie');
      stat.reussies++; stat.plusLongue = Math.max(stat.plusLongue, reg.longueur);
      if (niveau >= NIVEAUX) {
        niveau = NIVEAUX + 1; meilleur = 0;
        plus(90, function () { message('Maître des runes !'); AG.son.jouer('parfait'); });
        finir('maitre'); return;
      }
      niveau++; meilleur = 0;
      var suivant = reglage(niveau);
      var delai = T_SUITE + (suivant.envers ? T_ENVERS : 0) + (suivant.pierres !== grilleNb || suivant.jumelles !== grilleJum ? T_GRILLE : 0);
      var annonce = suivant.envers ? 'À l\'envers !' : suivant.jumelles && !grilleJum ? 'Pierres jumelles' : 'Niveau ' + niveau;
      plus(90, function () {
        H('niveau', niveau);
        nouvelleManche(delai - 90);
        message(annonce);
        AG.son.jouer('niveau');
      });
    }

    function rater(i) {
      phase = 'bilan'; fermerReponse();
      vies--; stat.erreurs++;
      H('vies', vies, VIES);
      allumer(i, 500, 'jm-faux');
      if (attendu[pos] !== i) allumer(attendu[pos], 720);       // montre la pierre qu'il fallait toucher
      AG.son.jouer('rate');
      message(vies > 0 ? 'Raté' : 'Plus de vie', 'mauvais');
      if (vies <= 0) { finir('vies'); return; }
      plus(T_ECHEC, function () { nouvelleManche(T_REPRISE); });  // nouvelle séquence, même niveau
    }

    function finir(raison) {
      if (fini) return;
      fini = true;
      var enReponse = phase === 'reponse';
      phase = 'fini';
      grille.classList.remove('jm-pret');
      retirerEcoutes();
      if (raison === 'temps') { message('Temps écoulé', 'mauvais'); AG.son.jouer('fin'); }
      else if (raison === 'vies') plus(420, function () { AG.son.jouer('fin'); });
      var reussi = Math.min(NIVEAUX, niveau - 1);
      var avance = reussi >= NIVEAUX ? 0 : U.borner((enReponse ? Math.max(meilleur, pos) : meilleur) / reg.longueur, 0, 0.99);
      var details = {
        'Séquences réussies': stat.reussies,
        'Plus longue séquence': stat.plusLongue ? stat.plusLongue + ' pierres' : 'aucune',
        'Erreurs': stat.erreurs,
        'Temps par pierre': stat.touches ? U.dec((BUDGET - restant) / 1000 / stat.touches, 2) + ' s' : '—'
      };
      plus(T_FIN, function () {
        cancelAnimationFrame(raf); raf = 0; taches = [];
        if (obs) { obs.disconnect(); obs = null; } else window.removeEventListener('resize', agencer);
        if (rendu || arrete) return;
        rendu = true;
        if (typeof opts.surFin === 'function') opts.surFin({ niveau: reussi, progression: Math.round(avance * 100) / 100, details: details });
      });
    }

    // ----- entrées
    function surPointeur(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var p = e.target && e.target.closest ? e.target.closest('.jm-pierre') : null;
      if (!p) return;
      e.preventDefault();
      toucher(Number(p.getAttribute('data-i')));
    }
    function surTouche(e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      var m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || ''), k = m ? Number(m[1]) : (/^[1-9]$/.test(e.key) ? Number(e.key) : 0);
      if (!k || parTouche[k] == null) return;                   // disposition du pavé numérique : 7 8 9 en haut, 1 2 3 en bas
      e.preventDefault();
      toucher(parTouche[k]);
    }
    var ecoutes = true;
    grille.addEventListener('pointerdown', surPointeur);
    window.addEventListener('keydown', surTouche);
    function retirerEcoutes() {
      if (!ecoutes) return;
      ecoutes = false;
      grille.removeEventListener('pointerdown', surPointeur);
      window.removeEventListener('keydown', surTouche);
    }

    function arreter() {
      if (arrete) return;
      arrete = true; fini = true;
      if (phase === 'decompte' && typeof hud._stopDecompte === 'function') {
        try { hud._stopDecompte(); } catch (e) { /* rien */ }
        var d = zone.querySelector('.jeu-decompte'); if (d && d.parentNode) d.parentNode.removeChild(d);
      }
      phase = 'fini';
      if (raf) cancelAnimationFrame(raf);
      raf = 0; taches = [];
      retirerEcoutes();
      if (obs) { obs.disconnect(); obs = null; } else window.removeEventListener('resize', agencer);
      if (racine.parentNode) racine.parentNode.removeChild(racine);
    }

    // ----- départ
    H('niveau', 1); H('vies', vies, VIES); H('temps', 1); H('score', '');
    poserGrille(reg.pierres, reg.jumelles);
    poserFrise(reg.longueur);
    afficherPhase('observer');
    var pret = typeof hud.decompte === 'function' ? hud.decompte() : Promise.resolve();
    Promise.resolve(pret).then(function () {
      if (arrete) return;
      dernier = performance.now();
      raf = requestAnimationFrame(image);
      nouvelleManche(T_ENTREE);
    });

    return {
      arreter: arreter,
      /** Pour les essais automatiques : phase en cours, séquence montrée, ordre attendu des pierres (indices data-i). */
      essai: function () {
        return {
          phase: phase, niveau: Math.min(niveau, NIVEAUX), vies: vies, pierres: grilleNb, envers: !!reg.envers, jumelles: !!reg.jumelles,
          pas: reg.pas, sequence: seq.slice(), attendu: attendu.slice(), position: pos, restant: restant, horloge: horloge
        };
      }
    };
  }

  AG.jeux.definir({
    id: 'memoire',
    stat: 'memoire',
    nom: 'Pierres runiques',
    resume: 'Rallume les pierres runiques dans le bon ordre.',
    regles: [
      'Observe les pierres qui s\'illuminent, puis touche-les dans le même ordre.',
      'La séquence s\'allonge et s\'accélère à chaque niveau.',
      'Une erreur coûte une vie : à la troisième, la séance s\'arrête.',
      'Le sablier ne s\'écoule que pendant ta réponse.'
    ],
    lancer: lancer
  });
})();
