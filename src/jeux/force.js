/* Aguerri — mini-jeu « force » (caractéristique force) : coup de marteau sur l'enclume.
   On maintient appuyé pour charger la jauge, on relâche quand l'aiguille est dans la zone dorée. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el;

  // ---------- règles
  var NIVEAUX = 20;          // niveaux d'une séance
  var VIES = 3;              // un coup raté coûte une vie
  var DUREE = 70000;         // ms de jeu ; le coup en cours quand le temps s'achève compte encore
  var POINTS = 2;            // points de forge par niveau : Parfait = 2, Bien = 1
  var PARFAIT = 0.4;         // part centrale de la zone dorée qui vaut « Parfait »
  var COURSE_1 = 2000, COURSE_PAR_NIVEAU = 0.94;     // ms pour parcourir toute la jauge à l'allure du niveau
  var FENETRE_1 = 150, FENETRE_PAR_NIVEAU = 0.875;   // demi-fenêtre de réussite en ms, à l'allure du niveau
  var CENTRE_FIXE = 0.68, NIVEAU_ZONE_MOBILE = 5;    // la zone ne bouge pas avant ce niveau
  var TAPE = 90;             // un appui plus bref que cela est ignoré : ce n'est pas un coup
  var CHUTE = 70, GEL = 260, REPOS = 400;            // ms après le relâchement : impact, dégel de la jauge, reprise
  var FINAL = 750;           // ms entre la fin de la séance et surFin, le temps de voir le dernier coup
  var ANGLE_REPOS = 14, ANGLE_MAX = 104;             // marteau : degrés au-dessus de l'enclume

  /** Réglage d'un niveau (1..20) : durée de course, demi-fenêtre en ms, demi-largeur de la zone (part de jauge). */
  function reglage(n) {
    var course = COURSE_1 * Math.pow(COURSE_PAR_NIVEAU, n - 1);
    var fenetre = FENETRE_1 * Math.pow(FENETRE_PAR_NIVEAU, n - 1);
    return { course: course, fenetre: fenetre, demi: fenetre / course };
  }

  /** Trajectoire de l'aiguille : clés [ms, position 0..1] reliées en ligne droite.
      etapes : [cible, facteur de vitesse] ou [null, pause en ms]. */
  function trajet(course, etapes) {
    var cles = [[0, 0]], t = 0, p = 0;
    etapes.forEach(function (e) {
      if (e[0] == null) t += e[1];
      else { t += Math.abs(e[0] - p) * course / e[1]; p = e[0]; }
      cles.push([t, p]);
    });
    return cles;
  }

  function tirerProfil(n, rnd) {
    var x = rnd();
    if (n <= 7) return 'regulier';
    if (n <= 9) return x < 0.5 ? 'regulier' : 'elan';
    if (n <= 11) return x < 0.25 ? 'regulier' : x < 0.65 ? 'elan' : 'palier';
    if (n <= 14) return x < 0.1 ? 'regulier' : x < 0.4 ? 'elan' : x < 0.65 ? 'palier' : 'retour';
    return x < 0.25 ? 'elan' : x < 0.5 ? 'palier' : 'retour';
  }

  /** Plan d'un coup : où est la zone et comment monte l'aiguille. L'aiguille traverse toujours la zone à l'allure du niveau. */
  function creerPlan(n, rnd, centrePrec) {
    var r = reglage(n), h = r.demi, c = CENTRE_FIXE, profil = tirerProfil(n, rnd), etapes, a, b, bas, i;
    if (n >= NIVEAU_ZONE_MOBILE) {
      for (i = 0; i < 6; i++) { c = 0.36 + rnd() * 0.5; if (centrePrec == null || Math.abs(c - centrePrec) >= 0.14) break; }
    }
    bas = c - h;
    if (profil === 'elan') {            // départ lent ou vif, puis l'allure du niveau avant la zone
      a = bas - 0.08 - rnd() * rnd() * (bas - 0.18);
      etapes = [[a, rnd() < 0.5 ? 0.45 : 1.9], [1, 1]];
    } else if (profil === 'palier') {   // l'aiguille marque un arrêt avant la zone
      a = bas - 0.06 - rnd() * rnd() * (bas - 0.16);
      etapes = [[a, 1], [null, 150 + rnd() * 200], [1, 1]];
    } else if (profil === 'retour') {
      if (rnd() < 0.5) {                // feinte : s'arrête juste sous la zone, recule, revient
        a = bas - 0.04 - rnd() * 0.07; b = Math.max(0.04, a - 0.12 - rnd() * 0.12);
        etapes = [[a, 1], [b, 1.3]];
        if (n >= 17 && rnd() < 0.4) etapes.push([a - 0.02, 1], [Math.max(0.04, b + 0.05), 1.3]);
        etapes.push([1, 1]);
      } else {                          // traversée : dépasse la zone, redescend dessous, remonte
        a = Math.min(0.97, c + h + 0.06 + rnd() * 0.08); b = Math.max(0.04, bas - 0.07 - rnd() * 0.1);
        etapes = [[a, 1], [b, 1], [1, 1]];
      }
    } else etapes = [[1, 1]];
    var cles = trajet(r.course, etapes), ideal = null;
    for (i = 1; i < cles.length && ideal == null; i++) {
      var p0 = cles[i - 1][1], p1 = cles[i][1];
      if (p0 !== p1 && (c - p0) * (c - p1) <= 0) ideal = cles[i - 1][0] + (c - p0) / (p1 - p0) * (cles[i][0] - cles[i - 1][0]);
    }
    return { niveau: n, profil: profil, centre: c, demi: h, cles: cles, fin: cles[cles.length - 1][0], ideal: ideal };
  }

  /** Position de l'aiguille après d ms de charge. */
  function position(plan, d) {
    var k = plan.cles, i;
    if (d <= 0) return 0;
    for (i = 1; i < k.length; i++) {
      if (d <= k[i][0]) {
        var dt = k[i][0] - k[i - 1][0];
        return dt > 0 ? k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (d - k[i - 1][0]) / dt : k[i][1];
      }
    }
    return 1;
  }

  // ---------- habillage
  var CSS = [
    '.jf-racine{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;cursor:pointer;-webkit-touch-callout:none}',
    '.jf-scene{position:relative;flex:1 1 auto;min-height:0}',
    '.jf-scene.jf-choc{animation:jf-choc .18s}',
    '.jf-scene.jf-choc2{animation:jf-choc2 .22s}',
    '.jf-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}',
    '.jf-toile{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6}',
    '.jf-eclat{opacity:0;transform-box:fill-box;transform-origin:center}',
    '.jf-eclat.jf-vu{animation:jf-eclat .2s ease-out}',
    '.jf-blanc{opacity:0}',
    '.jf-blanc.jf-vu{animation:jf-blanc .26s ease-out}',
    '.jf-lingot{transition:transform .12s}',
    '.jf-pupitre{position:relative;flex:0 0 auto;margin:0 14px;padding:19px 12px 9px;z-index:3}',
    '.jf-jauge{position:relative;padding:5px;border-radius:8px;background:linear-gradient(180deg,#8E8296 0%,#4C4352 45%,#2A232F 100%);border:1px solid #120E16;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.35),0 3px 8px rgba(0,0,0,.6)}',
    '.jf-jauge.jf-bon{animation:jf-bon .34s}',
    '.jf-jauge.jf-rate{animation:jf-rate .36s}',
    '.jf-rail{position:relative;height:40px}',
    '.jf-piste{position:absolute;inset:0;border-radius:4px;overflow:hidden;background:#0E0A12}',
    '.jf-braise{position:absolute;inset:0;background:linear-gradient(90deg,#4A0F08 0%,#8E2418 28%,#D0453A 62%,#F08A3C 100%)}',
    '.jf-cache{position:absolute;inset:0;background:#0E0A12;border-left:1px solid rgba(255,200,140,.5);will-change:transform}',
    '.jf-ombre{position:absolute;inset:0;border-radius:4px;box-shadow:inset 0 3px 6px rgba(0,0,0,.9),inset 0 -1px 0 rgba(255,255,255,.08);pointer-events:none}',
    '.jf-grad{position:absolute;left:0;right:0;bottom:0;height:8px;background:repeating-linear-gradient(90deg,rgba(246,232,200,.4) 0 1px,transparent 1px 10%)}',
    '.jf-zone{position:absolute;top:0;bottom:0;background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 36%,#D9A236 100%);box-shadow:0 0 0 1px #5A3606,0 0 12px rgba(255,200,80,.7);transition:left .13s ease-out,width .13s ease-out}',
    '.jf-zone i{position:absolute;top:0;bottom:0;left:30%;width:40%;background:linear-gradient(180deg,#FFFFFF 0%,#FFF8DC 50%,#FFE9A6 100%);box-shadow:0 0 8px rgba(255,255,255,.85)}',
    '.jf-dedans .jf-zone{box-shadow:0 0 0 1px #5A3606,0 0 22px 4px rgba(255,220,120,1);filter:brightness(1.12)}',
    '.jf-chariot{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;will-change:transform}',
    '.jf-aiguille{position:absolute;left:-3px;top:-8px;bottom:-8px;width:6px;border-radius:2px;background:#F6E8C8;border:1.5px solid #17121C;box-shadow:0 0 7px rgba(255,255,255,.65)}',
    '.jf-aiguille::before{content:"";position:absolute;left:50%;top:-12px;margin-left:-9px;border-left:9px solid transparent;border-right:9px solid transparent;border-top:11px solid #17121C}',
    '.jf-aiguille::after{content:"";position:absolute;left:50%;top:-11px;margin-left:-6.5px;border-left:6.5px solid transparent;border-right:6.5px solid transparent;border-top:8px solid #F6E8C8}',
    '.jf-verdict{position:absolute;top:-58px;transform:translateX(-50%);white-space:nowrap;font-family:var(--f-titre);font-weight:800;font-size:24px;line-height:1;color:var(--or);text-shadow:0 2px 0 var(--or4),0 0 14px rgba(0,0,0,.9);opacity:0;pointer-events:none}',
    '.jf-verdict.jf-moyen{color:var(--ivoire);text-shadow:0 2px 0 #2B1D14,0 0 14px rgba(0,0,0,.9)}',
    '.jf-verdict.jf-mauvais{color:#FF8A70;text-shadow:0 2px 0 #4a0f08,0 0 14px rgba(0,0,0,.9)}',
    '.jf-verdict.jf-vu{animation:jf-verdict .7s ease-out}',
    '.jf-pied{display:flex;align-items:center;justify-content:space-between;margin-top:9px;padding:0 4px;font-size:12.5px;font-weight:700;letter-spacing:.03em;color:var(--ivoire2);text-shadow:0 1px 0 rgba(0,0,0,.7)}',
    '.jf-pts{display:flex;gap:11px;align-items:center}',
    '.jf-pts i{display:block;width:13px;height:13px;transform:rotate(45deg);background:#241E29;border:1px solid #0E0A12;box-shadow:inset 0 1px 2px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.18)}',
    '.jf-pts i.jf-plein{background:linear-gradient(135deg,#FFF0B8,#F0B43C 55%,#A9700F);border-color:#5A3606;box-shadow:0 0 9px rgba(255,200,80,.85)}',
    '.jf-pts.jf-fete i{animation:jf-fete .3s}',
    '.jf-appui{flex:0 0 auto;height:25%;min-height:112px;max-height:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-align:center;pointer-events:none}',
    '.jf-doigt{position:relative;width:58px;height:58px;margin-bottom:3px;border-radius:50%;border:2px solid var(--or2);box-shadow:0 0 14px rgba(255,190,70,.35),inset 0 0 12px rgba(255,190,70,.25);animation:jf-pouls 1.4s ease-in-out infinite}',
    '.jf-doigt::after{content:"";position:absolute;left:15px;top:15px;right:15px;bottom:15px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#FFF0B8,#F0B43C 60%,#A9700F);box-shadow:0 0 10px rgba(255,200,80,.6);transition:transform .09s}',
    '.jf-charge .jf-doigt{animation:none;border-color:var(--or);box-shadow:0 0 22px rgba(255,190,70,.85),inset 0 0 14px rgba(255,190,70,.5)}',
    '.jf-charge .jf-doigt::after{transform:scale(1.6)}',
    '.jf-consigne{font-family:var(--f-titre);font-weight:800;font-size:23px;line-height:1.05;color:var(--ivoire);text-shadow:0 2px 0 rgba(0,0,0,.65)}',
    '.jf-charge .jf-consigne{color:var(--or);text-shadow:0 2px 0 var(--or4),0 0 16px rgba(255,190,70,.5)}',
    '.jf-sous{font-size:14.5px;color:var(--ivoire2);text-shadow:0 1px 0 rgba(0,0,0,.7)}',
    '.jf-fini{cursor:default}',
    '.jf-fini .jf-doigt{animation:none;opacity:.35}',
    '.jf-bas .jf-appui{height:auto;min-height:0;padding:8px 0 10px;gap:2px}',
    '.jf-bas .jf-doigt{display:none}',
    '@keyframes jf-choc{0%{transform:none}30%{transform:translateY(4px)}65%{transform:translateY(-2px)}100%{transform:none}}',
    '@keyframes jf-choc2{0%{transform:none}22%{transform:translate(-2px,7px)}50%{transform:translate(2px,-3px)}76%{transform:translate(-1px,2px)}100%{transform:none}}',
    '@keyframes jf-eclat{0%{opacity:1;transform:scale(.35)}100%{opacity:0;transform:scale(1.5)}}',
    '@keyframes jf-blanc{0%{opacity:1}100%{opacity:0}}',
    '@keyframes jf-bon{0%{box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 0 2px var(--or),0 0 26px rgba(255,200,80,.95)}100%{box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.35),0 3px 8px rgba(0,0,0,.6)}}',
    '@keyframes jf-rate{0%{transform:translateX(0);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 0 2px #E8533F,0 0 24px rgba(240,80,60,.9)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}100%{transform:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.35),0 3px 8px rgba(0,0,0,.6)}}',
    '@keyframes jf-verdict{0%{opacity:0;transform:translateX(-50%) translateY(10px) scale(.7)}16%{opacity:1;transform:translateX(-50%) translateY(0) scale(1.08)}70%{opacity:1;transform:translateX(-50%) translateY(-4px) scale(1)}100%{opacity:0;transform:translateX(-50%) translateY(-12px) scale(1)}}',
    '@keyframes jf-fete{0%{transform:rotate(45deg) scale(1)}45%{transform:rotate(45deg) scale(1.7)}100%{transform:rotate(45deg) scale(1)}}',
    '@keyframes jf-pouls{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}'
  ].join('\n');

  var SVG = [
    '<svg class="jf-svg" viewBox="0 0 400 420" preserveAspectRatio="xMidYMax meet" aria-hidden="true">',
    '<defs>',
    '<linearGradient id="jf-g-fer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B3A8BB"/><stop offset=".14" stop-color="#75697D"/><stop offset=".6" stop-color="#463D4C"/><stop offset="1" stop-color="#231D28"/></linearGradient>',
    '<linearGradient id="jf-g-tete" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A196A9"/><stop offset=".3" stop-color="#665B6E"/><stop offset="1" stop-color="#2A232F"/></linearGradient>',
    '<linearGradient id="jf-g-manche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2A066"/><stop offset=".5" stop-color="#9A6A36"/><stop offset="1" stop-color="#553316"/></linearGradient>',
    '<linearGradient id="jf-g-billot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3A2210"/><stop offset=".28" stop-color="#7E5229"/><stop offset=".7" stop-color="#6A421F"/><stop offset="1" stop-color="#2B180B"/></linearGradient>',
    '<linearGradient id="jf-g-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#F0B43C"/><stop offset="1" stop-color="#A9700F"/></linearGradient>',
    '<linearGradient id="jf-g-lingot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".45" stop-color="#FFB347"/><stop offset="1" stop-color="#C8421C"/></linearGradient>',
    '<radialGradient id="jf-g-lueur" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB24A" stop-opacity=".5"/><stop offset=".55" stop-color="#F08A3C" stop-opacity=".16"/><stop offset="1" stop-color="#F08A3C" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="jf-g-eclat" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#FFE9A6" stop-opacity=".9"/><stop offset="1" stop-color="#FFB24A" stop-opacity="0"/></radialGradient>',
    '</defs>',
    // lueur de la forge et ombre au sol
    '<ellipse cx="192" cy="262" rx="210" ry="170" fill="url(#jf-g-lueur)"/>',
    '<ellipse cx="190" cy="405" rx="150" ry="13" fill="#000" opacity=".5"/>',
    // billot
    '<path d="M118,326 L118,394 Q190,414 262,394 L262,326 Z" fill="url(#jf-g-billot)" stroke="#170D06" stroke-width="2" stroke-linejoin="round"/>',
    '<path d="M134,334 L134,396 M152,336 L152,401 M176,338 L176,404 M206,338 L206,404 M228,336 L228,401 M247,333 L247,397" stroke="#1F1209" stroke-width="1.5" opacity=".5" fill="none"/>',
    '<path d="M118,352 Q190,370 262,352 L262,365 Q190,383 118,365 Z" fill="url(#jf-g-fer)" stroke="#120E16" stroke-width="1.5"/>',
    '<circle cx="132" cy="361" r="2.2" fill="#D6CCDD"/><circle cx="190" cy="369" r="2.2" fill="#D6CCDD"/><circle cx="248" cy="361" r="2.2" fill="#D6CCDD"/>',
    '<ellipse cx="190" cy="326" rx="72" ry="11" fill="#B07C42" stroke="#3A2210" stroke-width="2"/>',
    '<ellipse cx="190" cy="326" rx="52" ry="7.5" fill="none" stroke="#7E5229" stroke-width="1.5"/>',
    '<ellipse cx="190" cy="326" rx="30" ry="4" fill="none" stroke="#7E5229" stroke-width="1.5"/>',
    // enclume
    '<g class="jf-enclume">',
    '<path d="M64,246 C84,238 100,236 120,236 L292,236 L292,250 C272,252 258,256 250,264 C232,268 222,274 220,286 C220,300 236,306 252,312 L256,327 L124,327 L128,312 C144,306 160,300 160,286 C158,274 146,268 128,264 C104,262 84,256 64,246 Z" fill="url(#jf-g-fer)" stroke="#120E16" stroke-width="2.5" stroke-linejoin="round"/>',
    '<path d="M72,244.5 C88,239.5 104,238.6 120,238.6 L289,238.6" fill="none" stroke="#E4DCEA" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>',
    '<path d="M131,313 L249,313" stroke="#120E16" stroke-width="1.5" opacity=".55"/>',
    '<path d="M168,280 C168,292 164,298 150,305" fill="none" stroke="#C9BFD1" stroke-width="2" stroke-linecap="round" opacity=".35"/>',
    '</g>',
    // lingot rougi
    '<ellipse cx="192" cy="230" rx="70" ry="24" fill="url(#jf-g-lueur)"/>',
    '<g class="jf-lingot">',
    '<rect x="158" y="222" width="68" height="14" rx="3" fill="url(#jf-g-lingot)" stroke="#7A2A10" stroke-width="1.5"/>',
    '<rect class="jf-blanc" x="158" y="222" width="68" height="14" rx="3" fill="#FFFFFF"/>',
    '</g>',
    '<g class="jf-eclat"><circle cx="192" cy="222" r="58" fill="url(#jf-g-eclat)"/><path d="M192,150 L199,215 L262,222 L199,229 L192,262 L185,229 L122,222 L185,215 Z" fill="#FFF8DC" opacity=".9"/></g>',
    // marteau (pivot en 330,198 ; angle 0 = tête posée sur le lingot)
    '<g class="jf-marteau" transform="rotate(14 330 198)">',
    '<rect x="196" y="192" width="150" height="12" rx="5" fill="url(#jf-g-manche)" stroke="#2A180D" stroke-width="1.5"/>',
    '<rect x="298" y="190.5" width="46" height="15" rx="6" fill="#4A2C12" stroke="#1A0F07" stroke-width="1.5"/>',
    '<path d="M309,191.5 L305,204.5 M319,191.5 L315,204.5 M329,191.5 L325,204.5 M339,191.5 L335,204.5" stroke="#C08F52" stroke-width="1.6" opacity=".75"/>',
    '<circle cx="348" cy="198" r="6.5" fill="url(#jf-g-or)" stroke="#5A3606" stroke-width="1.5"/>',
    '<rect x="177" y="171" width="30" height="12" rx="3" fill="url(#jf-g-tete)" stroke="#120E16" stroke-width="2"/>',
    '<rect x="172" y="179" width="40" height="34" rx="3" fill="url(#jf-g-tete)" stroke="#120E16" stroke-width="2"/>',
    '<rect x="167" y="208" width="50" height="14" rx="3" fill="url(#jf-g-tete)" stroke="#120E16" stroke-width="2"/>',
    '<rect x="172" y="186" width="40" height="7" fill="url(#jf-g-or)" stroke="#5A3606" stroke-width="1.2"/>',
    '<path d="M176.5,196 L176.5,206 M171.5,212 L171.5,218" stroke="#E4DCEA" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
    '<rect x="209" y="189" width="9" height="18" rx="2" fill="url(#jf-g-or)" stroke="#5A3606" stroke-width="1.2"/>',
    '</g>',
    '</svg>'
  ].join('');

  function poserStyle() {
    if (document.getElementById('jf-style')) return;
    document.head.appendChild(el('style', { id: 'jf-style', text: CSS }));
  }

  // ---------- une séance
  function lancer(zone, opts) {
    opts = opts || {};
    var hud = opts.hud || {};
    function H(nom, a, b) { if (typeof hud[nom] === 'function') return hud[nom](a, b); }
    function son(nom) { try { AG.son.jouer(nom); } catch (e) {} }
    function maintenant() { return performance.now(); }

    var graine = opts.graine == null ? 1 : opts.graine;
    var rnd = U.rng(graine);                         // aléa de jeu (zones, profils)
    var deco = U.rng((graine ^ 0x5F0C3A7) >>> 0);    // aléa de décor (étincelles), sans effet sur la partie

    poserStyle();
    var souris = false;
    try { souris = window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) {}
    var TXT_REPOS = souris ? 'pour charger le coup (ou barre d\'espace)' : 'pour charger le coup';

    // --- DOM
    var scene = el('div', { class: 'jf-scene', html: SVG });
    var toile = el('canvas', { class: 'jf-toile' });
    var cache = el('div', { class: 'jf-cache' });
    var zoneOr = el('div', { class: 'jf-zone' }, el('i'));
    var chariot = el('div', { class: 'jf-chariot' }, el('div', { class: 'jf-aiguille' }));
    var verdictEl = el('div', { class: 'jf-verdict' });
    var jauge = el('div', { class: 'jf-jauge' },
      el('div', { class: 'jf-rail' },
        el('div', { class: 'jf-piste' }, el('div', { class: 'jf-braise' }), cache, el('div', { class: 'jf-grad' }), zoneOr, el('div', { class: 'jf-ombre' })),
        chariot, verdictEl));
    var pips = [el('i'), el('i')];
    var ptsEl = el('span', { class: 'jf-pts' }, pips);
    var consigne = el('b', { class: 'jf-consigne', text: 'Maintiens appuyé' });
    var sous = el('span', { class: 'jf-sous', text: TXT_REPOS });
    var racine = el('div', { class: 'jf-racine' },
      scene,
      el('div', { class: 'jf-pupitre bois' }, jauge,
        el('div', { class: 'jf-pied' }, el('span', { text: 'Faible' }), ptsEl, el('span', { text: 'Fort' }))),
      el('div', { class: 'jf-appui' }, el('div', { class: 'jf-doigt' }), consigne, sous),
      toile);
    zone.appendChild(racine);
    var marteau = scene.querySelector('.jf-marteau'), lingot = scene.querySelector('.jf-lingot');
    var eclat = scene.querySelector('.jf-eclat'), blanc = scene.querySelector('.jf-blanc');
    var ctx = toile.getContext('2d');

    // --- état
    var etat = 'attente';            // attente (décompte) | pret | charge | frappe | fini
    var arrete = false, conclu = false, raf = 0, minuterieFin = null, decompteFini = false;
    var niveau = 1, reussi = 0, vies = VIES, points = 0, tempsJeu = 0;
    var plan = creerPlan(1, rnd, null);
    var appui = false, source = null;   // source de l'appui : 'c' (clavier) ou identifiant de pointeur
    var debut = 0, tFrappe = 0, coup = null, impactFait = true, suivantPret = true, sonNiveauA = 0;
    var nbParfaits = 0, nbBiens = 0, nbRates = 0, serie = 0, meilleureSerie = 0, sommePrecision = 0;
    var tPrec = maintenant(), tHud = 0;
    var etincelles = [], toileSale = false, largeur = 0, hauteur = 0;
    var vu = { p: -1, angle: -999, dedans: false, charge: false };

    H('niveau', 1); H('temps', 1); H('vies', vies, VIES); H('score', '');
    poserZone(); afficherPoints(0, false);

    // --- affichage
    function poserZone() {
      zoneOr.style.left = ((plan.centre - plan.demi) * 100).toFixed(3) + '%';
      zoneOr.style.width = (plan.demi * 200).toFixed(3) + '%';
    }
    function afficherPoints(n, fete) {
      pips[0].className = n >= 1 ? 'jf-plein' : ''; pips[1].className = n >= 2 ? 'jf-plein' : '';
      ptsEl.classList.remove('jf-fete');
      if (fete) { void ptsEl.offsetWidth; ptsEl.classList.add('jf-fete'); }
      var sx = n === 1 ? 1.14 : 1, sy = n === 1 ? 0.7 : 1;
      lingot.setAttribute('transform', 'translate(192 236) scale(' + sx + ' ' + sy + ') translate(-192 -236)');
    }
    function rejouer(noeud, classe) { noeud.classList.remove(classe); void noeud.getBoundingClientRect(); noeud.classList.add(classe); }
    function angleDe(p) { return ANGLE_REPOS + (ANGLE_MAX - ANGLE_REPOS) * Math.pow(U.borner(p, 0, 1), 0.8); }
    function ajuster() {
      var l = zone.clientWidth, h = zone.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
      if (!l || !h) return;
      largeur = l; hauteur = h;
      toile.width = Math.round(l * dpr); toile.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      racine.classList.toggle('jf-bas', h < 480);
    }
    function pointImpact() {
      var r = lingot.getBoundingClientRect(), z = racine.getBoundingClientRect(), d = scene.getBoundingClientRect();
      return { x: r.left + r.width / 2 - z.left, y: r.top - z.top + 2, k: Math.max(0.5, Math.min(d.width / 400, d.height / 420)) };
    }
    function gerbe(nombre, elan, braise) {
      var o = pointImpact(), i, a, v, cote;
      for (i = 0; i < nombre; i++) {
        cote = i % 2 ? 1 : -1;                                   // à gauche et à droite de la tête du marteau
        a = Math.PI * (0.04 + 0.4 * deco());                     // de presque à plat jusqu'à presque à la verticale
        v = elan * o.k * (0.35 + 0.65 * deco());
        etincelles.push({ x: o.x + cote * (22 + 8 * deco()) * o.k, y: o.y + 3 * o.k, vx: cote * Math.cos(a) * v, vy: -Math.sin(a) * v, age: 0, vie: 0.22 + deco() * 0.26, braise: braise });
      }
    }
    function animerEtincelles(dt) {
      if (!etincelles.length) { if (toileSale) { ctx.clearRect(0, 0, largeur, hauteur); toileSale = false; } return; }
      ctx.clearRect(0, 0, largeur, hauteur); toileSale = true;
      ctx.lineCap = 'round';
      var s = dt / 1000, i, e, k, restantes = [];
      for (i = 0; i < etincelles.length; i++) {
        e = etincelles[i]; e.age += s;
        if (e.age >= e.vie) continue;
        e.vy += 1500 * s; e.x += e.vx * s; e.y += e.vy * s; k = 1 - e.age / e.vie;
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.strokeStyle = e.braise ? (k > 0.6 ? '#FFFFFF' : k > 0.3 ? '#FFD469' : '#F08A3C') : '#9A8FA3';
        ctx.lineWidth = e.braise ? 1.2 + 1.6 * k : 2;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 0.028, e.y - e.vy * 0.028); ctx.stroke();
        restantes.push(e);
      }
      ctx.globalAlpha = 1; etincelles = restantes;
    }
    function dessiner(t, dt) {
      var p = 0, angle, a, x, dedans = false, charge = etat === 'charge';
      if (charge) {
        p = position(plan, t - debut); angle = angleDe(p);
        dedans = Math.abs(p - plan.centre) <= plan.demi;
        if (p > plan.centre + plan.demi) angle += Math.sin(t / 14) * 1.3;
      } else if (coup && (etat === 'frappe' || etat === 'fini')) {
        a = t - tFrappe;
        p = a < GEL ? coup.p : coup.p * (1 - U.borner((a - GEL) / (REPOS - GEL - 30), 0, 1));
        if (a < CHUTE) { x = a / CHUTE; angle = coup.angle * (1 - x * x); }
        else { x = U.borner((a - CHUTE) / (REPOS - CHUTE), 0, 1); angle = ANGLE_REPOS * x + 7 * Math.sin(Math.PI * x); }
      } else angle = ANGLE_REPOS + 1.6 * Math.sin(t / 520);
      if (Math.abs(p - vu.p) > 0.0004) {
        vu.p = p;
        var tx = 'translateX(' + (p * 100).toFixed(2) + '%)';
        chariot.style.transform = tx; cache.style.transform = tx;
      }
      if (Math.abs(angle - vu.angle) > 0.05) { vu.angle = angle; marteau.setAttribute('transform', 'rotate(' + angle.toFixed(2) + ' 330 198)'); }
      if (dedans !== vu.dedans) { vu.dedans = dedans; jauge.classList.toggle('jf-dedans', dedans); }
      if (charge !== vu.charge) {
        vu.charge = charge; racine.classList.toggle('jf-charge', charge);
        if (etat !== 'fini') { consigne.textContent = charge ? 'Relâche dans l\'or !' : 'Maintiens appuyé'; sous.textContent = charge ? 'pour frapper' : TXT_REPOS; }
      }
      animerEtincelles(dt);
    }

    // --- déroulement
    function commencerCharge(t) { etat = 'charge'; debut = t; }
    function annulerCharge() { if (etat === 'charge') etat = 'pret'; }
    function frapper(p, t) {
      var ecart = p - plan.centre, dist = Math.abs(ecart);
      etat = 'frappe'; tFrappe = t; impactFait = false; suivantPret = false;
      coup = {
        p: p, angle: angleDe(p), ecart: ecart,
        verdict: dist <= plan.demi * PARFAIT ? 'parfait' : dist <= plan.demi ? 'bien' : 'rate',
        precision: Math.max(0, 1 - dist / plan.demi)
      };
      verdictEl.textContent = coup.verdict === 'parfait' ? 'Parfait' : coup.verdict === 'bien' ? 'Bien' : ecart < 0 ? 'Trop faible' : 'Trop fort';
      verdictEl.className = 'jf-verdict' + (coup.verdict === 'rate' ? ' jf-mauvais' : coup.verdict === 'bien' ? ' jf-moyen' : '');
      verdictEl.style.left = (U.borner(p, 0.13, 0.87) * 100).toFixed(1) + '%';
      rejouer(verdictEl, 'jf-vu');
    }
    function impact() {
      impactFait = true;
      sommePrecision += coup.precision;
      if (coup.verdict === 'rate') {
        vies--; nbRates++; serie = 0;
        son('rate'); H('vies', vies, VIES); H('message', 'Raté', 'mauvais');
        rejouer(jauge, 'jf-rate'); rejouer(scene, 'jf-choc'); gerbe(6, 230, false);
        H('score', '');
        if (vies <= 0) finir('vies');
        return;
      }
      var parfait = coup.verdict === 'parfait', monte = false;
      if (parfait) nbParfaits++; else nbBiens++;
      serie++; if (serie > meilleureSerie) meilleureSerie = serie;
      points += parfait ? 2 : 1;
      son('coup'); son(parfait ? 'parfait' : 'ok');
      rejouer(jauge, 'jf-bon'); rejouer(scene, parfait ? 'jf-choc2' : 'jf-choc'); rejouer(eclat, 'jf-vu'); rejouer(blanc, 'jf-vu');
      gerbe(parfait ? 30 : 15, parfait ? 640 : 460, true);
      if (points >= POINTS) { points = 0; reussi = niveau; monte = true; }
      afficherPoints(monte ? POINTS : points, monte);
      H('score', serie >= 2 ? (largeur < 350 || (opts.seuil && largeur < 400) ? '×' + serie : 'Série ' + serie) : '');
      if (!monte) { H('message', parfait ? 'Parfait !' : 'Bien'); return; }
      if (reussi >= NIVEAUX) { finir('victoire'); return; }
      niveau = reussi + 1;
      H('niveau', niveau); H('message', 'Niveau ' + niveau);
      sonNiveauA = tFrappe + CHUTE + 150;
    }
    function preparerSuivant() {
      suivantPret = true;
      plan = creerPlan(niveau, rnd, plan.centre);
      poserZone(); afficherPoints(points, false);
    }
    function resultat() {
      var coups = nbParfaits + nbBiens + nbRates;
      return {
        niveau: reussi,
        progression: reussi >= NIVEAUX ? 0 : points / POINTS,
        details: {
          'Coups parfaits': nbParfaits,
          'Bons coups': nbBiens,
          'Coups ratés': nbRates,
          'Meilleure série': meilleureSerie,
          'Précision moyenne': (coups ? Math.round(100 * sommePrecision / coups) : 0) + ' %'
        }
      };
    }
    function finir(raison) {
      if (etat === 'fini' || arrete) return;
      etat = 'fini'; appui = false; source = null;
      retirerEcouteurs();
      racine.classList.add('jf-fini');
      consigne.textContent = raison === 'victoire' ? 'Vingt niveaux forgés' : raison === 'temps' ? 'Temps écoulé' : 'Séance terminée';
      sous.textContent = '';
      if (raison === 'temps') { H('temps', 0); H('message', 'Temps écoulé'); son('fin'); }
      else if (raison === 'victoire') { H('message', 'Maître forgeron !'); sonNiveauA = 0; son('niveau'); son('or'); }
      else son('fin');
      minuterieFin = setTimeout(conclure, FINAL);
    }
    function conclure() {
      minuterieFin = null;
      if (arrete || conclu) return;
      conclu = true;
      cancelAnimationFrame(raf); raf = 0;
      debrancher();
      if (typeof opts.surFin === 'function') opts.surFin(resultat());
    }
    function boucle() {
      if (arrete || conclu) return;
      raf = requestAnimationFrame(boucle);
      var t = maintenant(), dt = U.borner(t - tPrec, 0, 100), a;
      tPrec = t;
      if (etat !== 'attente' && etat !== 'fini') {
        tempsJeu += dt;
        if (t - tHud > 90) { tHud = t; H('temps', 1 - tempsJeu / DUREE); }
      }
      if (etat === 'charge' && t - debut >= plan.fin) frapper(1, debut + plan.fin);   // jauge pleine : le coup part tout seul
      if (etat === 'frappe') {
        a = t - tFrappe;
        if (!impactFait && a >= CHUTE) impact();
        if (etat === 'frappe' && !suivantPret && a >= GEL) preparerSuivant();
        if (etat === 'frappe' && a >= REPOS) {
          if (tempsJeu >= DUREE) finir('temps');
          else { etat = 'pret'; if (appui) commencerCharge(Math.max(tFrappe + REPOS, t - 50)); }
        }
      } else if (etat === 'pret' && tempsJeu >= DUREE) finir('temps');
      if (sonNiveauA && t >= sonNiveauA) { sonNiveauA = 0; if (etat !== 'fini') son('niveau'); }
      dessiner(t, dt);
    }

    // --- entrées
    function instant(e) {      // horodatage de l'événement s'il est dans la même base que performance.now()
      var n = maintenant(), s = e && e.timeStamp;
      return (typeof s === 'number' && s <= n + 1 && s > n - 250) ? s : n;
    }
    function presser(src, t) {
      if (appui || etat === 'attente' || etat === 'fini') return;
      appui = true; source = src;
      if (etat === 'pret') commencerCharge(t);
    }
    function relacher(src, t) {
      if (!appui || source !== src) return;
      appui = false; source = null;
      if (etat !== 'charge') return;
      var d = t - debut;
      if (d < TAPE) annulerCharge();
      else if (d >= plan.fin) frapper(1, debut + plan.fin);
      else frapper(position(plan, d), t);
    }
    function lacher() { appui = false; source = null; annulerCharge(); }   // appui interrompu : pas de coup, pas de pénalité
    function surPointeurBas(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.cancelable) e.preventDefault();
      if (appui) return;
      try { zone.setPointerCapture(e.pointerId); } catch (x) {}
      presser(e.pointerId, instant(e));
    }
    function surPointeurHaut(e) { relacher(e.pointerId, instant(e)); }
    function surPointeurPerdu(e) { if (appui && source === e.pointerId) lacher(); }
    function surToucheBas(e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.cancelable) e.preventDefault();
      if (!e.repeat) presser('c', instant(e));
    }
    function surToucheHaut(e) {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.cancelable) e.preventDefault();
      relacher('c', instant(e));
    }
    function surMenu(e) { e.preventDefault(); }
    function surSortie() { if (appui) lacher(); }
    function surVisibilite() { if (document.hidden) surSortie(); }
    var ecoute = false;
    function poserEcouteurs() {
      ecoute = true;
      zone.addEventListener('pointerdown', surPointeurBas);
      zone.addEventListener('contextmenu', surMenu);
      window.addEventListener('pointerup', surPointeurHaut);
      window.addEventListener('pointercancel', surPointeurPerdu);
      window.addEventListener('keydown', surToucheBas);
      window.addEventListener('keyup', surToucheHaut);
      window.addEventListener('blur', surSortie);
      document.addEventListener('visibilitychange', surVisibilite);
    }
    function retirerEcouteurs() {
      if (!ecoute) return;
      ecoute = false;
      zone.removeEventListener('pointerdown', surPointeurBas);
      zone.removeEventListener('contextmenu', surMenu);
      window.removeEventListener('pointerup', surPointeurHaut);
      window.removeEventListener('pointercancel', surPointeurPerdu);
      window.removeEventListener('keydown', surToucheBas);
      window.removeEventListener('keyup', surToucheHaut);
      window.removeEventListener('blur', surSortie);
      document.removeEventListener('visibilitychange', surVisibilite);
    }

    // --- mise en route
    var observateur = null, branche = true;
    if (typeof ResizeObserver === 'function') { observateur = new ResizeObserver(ajuster); observateur.observe(zone); }
    window.addEventListener('resize', ajuster);
    function debrancher() {
      if (!branche) return;
      branche = false;
      if (observateur) { observateur.disconnect(); observateur = null; }
      window.removeEventListener('resize', ajuster);
    }
    ajuster();
    poserEcouteurs();
    raf = requestAnimationFrame(boucle);
    var depart = typeof hud.decompte === 'function' ? hud.decompte() : Promise.resolve();
    Promise.resolve(depart).then(function () {
      decompteFini = true;
      if (arrete || etat !== 'attente') return;
      etat = 'pret'; tPrec = maintenant();
    });

    return {
      /** Arrête tout (boucle, minuteries, écouteurs) et vide la zone, sans appeler surFin. */
      arreter: function () {
        if (arrete) return;
        arrete = true; etat = 'fini'; appui = false; source = null;
        cancelAnimationFrame(raf); raf = 0;
        if (minuterieFin != null) { clearTimeout(minuterieFin); minuterieFin = null; }
        retirerEcouteurs(); debrancher();
        if (!decompteFini && typeof hud._stopDecompte === 'function') {
          hud._stopDecompte();
          var d = zone.querySelector('.jeu-decompte'); if (d) zone.removeChild(d);
        }
        etincelles = [];
        if (racine.parentNode) racine.parentNode.removeChild(racine);
      },
      /** Pour les essais automatiques : photographie de la partie (lecture seule). */
      essai: function () {
        var t = maintenant();
        return {
          etat: etat, niveau: niveau, reussi: reussi, vies: vies, points: points, temps: tempsJeu,
          appui: appui, profil: plan.profil, centre: plan.centre, demi: plan.demi, ideal: plan.ideal, fin: plan.fin,
          fenetre: reglage(niveau).fenetre, course: reglage(niveau).course,
          aiguille: etat === 'charge' ? position(plan, t - debut) : 0,
          repos: etat === 'frappe' ? Math.max(0, tFrappe + REPOS - t) : 0,
          arrete: arrete, conclu: conclu
        };
      }
    };
  }

  AG.jeux.definir({
    id: 'force',
    stat: 'force',
    nom: 'La forge',
    resume: 'Charge ton coup et frappe au bon moment.',
    regles: [
      'Maintiens appuyé pour charger la jauge, puis relâche quand l\'aiguille est dans la zone dorée.',
      'Un coup en plein centre, ou deux bons coups, et tu passes au niveau suivant.',
      'Trois coups ratés et la séance s\'arrête.'
    ],
    lancer: lancer
  });
})();
