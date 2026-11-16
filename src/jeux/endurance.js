/* Aguerri — mini-jeu « endurance » : tenir une lourde charge en équilibre le plus longtemps possible.
   Le fichier est en deux parties : un modèle pur (physique à pas fixe, aléa tiré de la graine) et son habillage. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;

  // ============================================================ réglages
  var NB = 20;                    // niveaux
  var PALIER = 3.6;               // durée d'un palier (s) : 20 × 3,6 = 72 s de séance au plus
  var PAS = 1 / 240;              // pas fixe de la physique (s) : même résultat à 30 comme à 120 images par seconde
  var PAS_PALIER = Math.round(PALIER / PAS);
  var DUREE = NB * PALIER;
  var FONDU = 0.5;                // glissement (s) des réglages d'un niveau vers le suivant
  var RECUP = 24;                 // secondes dans la zone sûre pour regagner toute la jauge d'effort
  var CHUTE_SAC = 0.6;            // durée (s) de la chute d'un sac avant qu'il se pose sur la poutre
  var BIAIS = 0.07;               // part de la poussée du joueur que réclame un sac de déséquilibre
  var INCL = 16;                  // inclinaison de la charge (degrés) quand l'aiguille est en butée

  /** Réglages du niveau n (1..20). Unités : la jauge va de -1 à +1 ; forces en unités/s². */
  function reglages(n) {
    var k = (n - 1) / (NB - 1);
    var amort = 5.2 * Math.pow(1.15 / 5.2, k);            // frottement : il fond, l'élan dure (inertie)
    var bascule = 0.3 + 3.6 * Math.pow(k, 0.6);           // vitesse (1/s) à laquelle la charge part d'elle-même
    var inst = bascule * bascule + amort * bascule;       // force de bascule par unité d'écart
    var pouvoir = Math.max(9 + 4 * k, inst / 0.7);        // poussée du joueur à fond (rattrape toujours une butée)
    return {
      zone: 0.34 - 0.21 * Math.pow(k, 0.7),               // demi-largeur de la zone sûre : 0,34 → 0,13
      amort: amort, inst: inst, pouvoir: pouvoir,
      derive: (0.07 + 0.16 * k) * pouvoir,                // dérive lente (valeur efficace)
      rafale: (0.4 + 0.45 * k) * pouvoir,                 // force d'une bourrasque
      annonce: 0.65 - 0.3 * k,                            // délai entre la flèche et la bourrasque (s)
      pauseRafale: 3.3 - 2.3 * k,                         // repos moyen entre deux bourrasques (s)
      secousse: 0.45 + 1.15 * k,                          // à-coup d'une secousse (unités/s)
      pauseSecousse: 5 - 2.6 * k,                         // repos moyen entre deux secousses (s)
      sac: 0.5 + 0.7 * k,                                 // à-coup d'un sac qui se pose (unités/s)
      vidage: 5.5 - 2.7 * k                               // secondes en butée pour vider la jauge d'effort
    };
  }
  var REG = [null];
  for (var iReg = 1; iReg <= NB; iReg++) REG.push(reglages(iReg));

  // ============================================================ modèle (ni DOM, ni horloge, ni Math.random)
  /** Séance reproductible : tout le calendrier des perturbations est tiré de la graine à la création. */
  function creerModele(graine) {
    var rnd = U.rng(graine), i, n, t, r;

    // dérive lente : somme de sinusoïdes, fonction du temps seul
    var ondes = [], somme = 0;
    for (i = 0; i < 4; i++) {
      var amp = 0.6 + 0.4 * rnd();
      ondes.push({ w: 2 * Math.PI * (0.11 + 0.19 * i + 0.12 * rnd()), ph: 2 * Math.PI * rnd(), a: amp });
      somme += amp * amp / 2;
    }
    var norme = 1 / Math.sqrt(somme);

    // poids ajoutés : un sac au début de chaque niveau impair à partir du 3, du côté le moins chargé
    var sacs = [], nbG = 0, nbD = 0;
    for (n = 3; n <= NB; n += 2) {
      var cote = nbG > nbD ? 1 : nbD > nbG ? -1 : (rnd() < 0.5 ? -1 : 1);
      var rang = cote < 0 ? nbG++ : nbD++;
      t = (n - 1) * PALIER + 0.2;
      sacs.push({ t: t, pose: t + CHUTE_SAC, cote: cote, rang: rang, force: REG[n].sac * (0.85 + 0.3 * rnd()) });
    }
    function pendantSac(t0, t1) {
      for (var j = 0; j < sacs.length; j++) if (t1 > sacs[j].pose - 0.5 && t0 < sacs[j].pose + 0.5) return sacs[j].pose + 0.5;
      return 0;
    }

    // bourrasques annoncées, à partir du niveau 3
    var rafales = [], dir = rnd() < 0.5 ? -1 : 1;
    t = 2 * PALIER + 1.2 + 1.2 * rnd();
    while (t < DUREE - 0.4) {
      var dur = 0.55 + 0.3 * rnd(), apres = pendantSac(t, t + dur);
      if (apres) t = apres + 0.2 * rnd();
      r = REG[Math.min(NB, 1 + Math.floor(t / PALIER))];
      dir = rnd() < 0.62 ? -dir : dir;
      rafales.push({ t: t, dur: dur, dir: dir, force: r.rafale * (0.85 + 0.3 * rnd()), annonce: r.annonce });
      t += dur + r.pauseRafale * (0.75 + 0.5 * rnd());
    }

    // secousses sans préavis, à partir du niveau 6
    var secousses = [];
    t = 5 * PALIER + 0.8 + 2 * rnd();
    while (t < DUREE - 0.3) {
      r = REG[Math.min(NB, 1 + Math.floor(t / PALIER))];
      secousses.push({ t: t, dv: (rnd() < 0.5 ? -1 : 1) * r.secousse * (0.8 + 0.4 * rnd()) });
      t += r.pauseSecousse * (0.75 + 0.5 * rnd());
    }

    var m = {
      t: 0, x: 0, v: 0, u: 0, effort: 1, niveau: 1, zone: REG[1].zone, pouvoir: REG[1].pouvoir,
      fin: null,            // null | 'epuise' | 'temps'
      rafale: null,         // bourrasque en cours
      dedans: 0, sorties: 0, essuyees: 0,
      evts: [],             // événements pour l'habillage, à vider par l'appelant
      calendrier: { rafales: rafales, secousses: secousses, sacs: sacs }
    };
    var iPas = 0, reste = 0, iAnn = 0, iRaf = 0, iSec = 0, iSac = 0, iPose = 0, penche = 0, hors = false;

    function pas(u) {
      var t = iPas * PAS, n = Math.min(NB, 1 + Math.floor(iPas / PAS_PALIER));
      if (n !== m.niveau) { m.niveau = n; m.evts.push({ type: 'niveau', n: n }); }
      var f = Math.min(1, (t - (n - 1) * PALIER) / FONDU), a = REG[n > 1 ? n - 1 : 1], b = REG[n];
      var zone = a.zone + (b.zone - a.zone) * f, amort = a.amort + (b.amort - a.amort) * f, inst = a.inst + (b.inst - a.inst) * f;
      var pouvoir = a.pouvoir + (b.pouvoir - a.pouvoir) * f, derive = a.derive + (b.derive - a.derive) * f, vidage = a.vidage + (b.vidage - a.vidage) * f;

      // perturbations
      var force = 0, j, g;
      for (j = 0; j < 4; j++) force += ondes[j].a * Math.sin(ondes[j].w * t + ondes[j].ph);
      force *= norme * derive;
      if (iAnn < rafales.length && t >= rafales[iAnn].t - rafales[iAnn].annonce) {
        g = rafales[iAnn++];
        m.evts.push({ type: 'annonce', dir: g.dir, debut: g.t, dur: g.dur });
      }
      while (iRaf < rafales.length && t >= rafales[iRaf].t + rafales[iRaf].dur) { iRaf++; m.rafale = null; m.essuyees++; }
      if (iRaf < rafales.length && t >= rafales[iRaf].t) {
        g = rafales[iRaf];
        if (m.rafale !== g) { m.rafale = g; m.evts.push({ type: 'rafale', dir: g.dir, debut: g.t, dur: g.dur }); }
        var p = (t - g.t) / g.dur;
        force += g.dir * g.force * (p < 0.2 ? p / 0.2 : p > 0.7 ? (1 - p) / 0.3 : 1);
      }
      if (iSec < secousses.length && t >= secousses[iSec].t) {
        m.v += secousses[iSec].dv;
        m.evts.push({ type: 'secousse', dir: secousses[iSec].dv < 0 ? -1 : 1 });
        iSec++;
      }
      if (iSac < sacs.length && t >= sacs[iSac].t) { g = sacs[iSac++]; m.evts.push({ type: 'sac', cote: g.cote, rang: g.rang, debut: g.t, pose: g.pose }); }
      if (iPose < sacs.length && t >= sacs[iPose].pose) {
        g = sacs[iPose++]; penche += g.cote; m.v += g.cote * g.force;
        m.evts.push({ type: 'pose', cote: g.cote, rang: g.rang });
      }
      force += penche * BIAIS * pouvoir;

      // aiguille : bascule + poussée du joueur + perturbations - frottement (Euler semi-implicite)
      m.v += (inst * m.x + pouvoir * u + force - amort * m.v) * PAS;
      m.x += m.v * PAS;
      if (m.x > 1) { m.x = 1; if (m.v > 0) m.v = 0; } else if (m.x < -1) { m.x = -1; if (m.v < 0) m.v = 0; }

      // jauge d'effort
      var ecart = Math.abs(m.x);
      if (ecart <= zone) {
        m.effort = Math.min(1, m.effort + PAS / RECUP); m.dedans += PAS;
        if (hors) { hors = false; m.evts.push({ type: 'retour' }); }
      } else {
        m.effort -= PAS / vidage * (0.5 + 0.5 * (ecart - zone) / (1 - zone));
        if (!hors) { hors = true; m.sorties++; m.evts.push({ type: 'sortie' }); }
      }
      m.zone = zone; m.pouvoir = pouvoir; m.u = u;
      iPas++; m.t = iPas * PAS;
      if (m.effort <= 0) { m.effort = 0; m.fin = 'epuise'; }
      else if (iPas >= NB * PAS_PALIER) m.fin = 'temps';
    }

    /** Avance de dt secondes réelles avec la commande u (-1..1), par pas entiers ; le reliquat est reporté. */
    m.avancer = function (dt, u) {
      u = u > 1 ? 1 : u < -1 ? -1 : (u || 0);
      reste += dt;
      while (reste > PAS - 1e-9 && !m.fin) { pas(u); reste -= PAS; }
      if (m.fin || reste < 0) reste = 0;
    };
    /** Résultat au format du contrat : niveau = dernier palier entièrement tenu. */
    m.resultat = function () {
      var entiers = Math.floor(iPas / PAS_PALIER), tenu = m.fin === 'temps' ? NB : Math.min(NB, entiers);
      return {
        niveau: tenu,
        progression: tenu >= NB ? 0 : U.borner((iPas - entiers * PAS_PALIER) / PAS_PALIER, 0, 1),
        details: {
          'Temps tenu': U.dec(m.t, 1) + ' s',
          'Dans la zone sûre': Math.round(100 * m.dedans / Math.max(PAS, m.t)) + ' %',
          'Bourrasques essuyées': m.essuyees
        }
      };
    };
    return m;
  }

  // ============================================================ habillage
  var CONTOUR = '#1C120C', PEAU = '#E3AE82', TUNIQUE = '#C23B2B', BRAIES = '#5B4636';
  var MORT = 0.04;                // zone morte de la commande autour du centre (part de la course)
  var DELAI_FIN = 0.85;           // secondes entre la fin de la séance et l'appel de surFin (la charge retombe)
  var EMPLACEMENTS = [[28, -8], [54, -8], [80, -8], [41, -24.5], [67, -24.5]];   // sacs sur la poutre, par côté

  var CSS = [
    '.je-racine{position:absolute;inset:0;display:flex;flex-direction:column;--je-r:117px;padding-bottom:6px;font-family:var(--f-texte);color:var(--ivoire)}',
    '.je-racine,.je-racine *{pointer-events:none}',
    '.je-scene{position:relative;flex:1 1 auto;min-height:0}',
    '.je-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}',
    /* torches */
    '.je-torche{position:absolute;top:12px;width:46px;height:112px;display:none}',
    '.je-torche.g{left:6%}.je-torche.d{right:6%}',
    '.je-torches .je-torche{display:block}',
    '.je-torche::before{content:"";position:absolute;left:50%;top:28px;width:170px;height:170px;margin:-85px 0 0 -85px;background:radial-gradient(circle,rgba(255,176,80,.34),rgba(255,150,50,.1) 50%,rgba(255,150,50,0) 70%)}',
    '.je-torche svg{position:relative;display:block;width:100%;height:100%;overflow:visible}',
    '.je-flamme{transform-box:fill-box;transform-origin:50% 100%;animation:je-flamme .7s ease-in-out infinite alternate}',
    '.je-flamme.b{animation-duration:.45s;animation-delay:-.2s}',
    '@keyframes je-flamme{0%{transform:scale(1,1) skewX(-4deg)}50%{transform:scale(.9,1.12) skewX(5deg)}100%{transform:scale(1.06,.93) skewX(-1deg)}}',
    /* scène */
    '.je-secoue{animation:je-secoue .32s linear}',
    '@keyframes je-secoue{0%,100%{transform:translate(0,0)}15%{transform:translate(-5px,2px)}35%{transform:translate(5px,-2px)}55%{transform:translate(-4px,1px)}75%{transform:translate(3px,-1px)}}',
    '.je-alerte{opacity:0}.je-alerte.je-vu{opacity:1}',
    '.je-vu .je-alerte-in,.je-coup.je-vu svg{animation:je-alerte .26s ease-in-out infinite alternate}',
    '@keyframes je-alerte{from{transform:translateX(0);opacity:.6}to{transform:translateX(9px);opacity:1}}',
    /* cadran d'équilibre */
    '.je-cadran{position:relative;flex:0 0 auto;height:60px;margin:0 14px;padding:11px 14px}',
    '.je-piste{position:relative;height:100%;border-radius:5px;overflow:hidden;background:linear-gradient(90deg,#C8402F 0%,#74211A 15%,#2A151A 36%,#2A151A 64%,#74211A 85%,#C8402F 100%);box-shadow:inset 0 3px 6px rgba(0,0,0,.85),0 1px 0 rgba(255,220,160,.3)}',
    '.je-piste::after{content:"";position:absolute;left:0;right:0;top:0;height:30%;background:repeating-linear-gradient(90deg,rgba(246,232,200,.4) 0 2px,rgba(246,232,200,0) 2px 12.5%)}',
    '.je-sure{position:absolute;top:0;bottom:0;left:50%;width:34%;transform:translateX(-50%);background:linear-gradient(180deg,#B4F9D0,#34A866 52%,#1C6A3E);box-shadow:0 0 0 2px var(--or),0 0 16px rgba(95,220,140,.65)}',
    '.je-sure::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(14,46,26,.6)}',
    '.je-rail{position:absolute;left:14px;right:14px;top:11px;bottom:11px;will-change:transform}',
    '.je-aiguille{position:absolute;left:50%;top:-9px;bottom:-9px;width:8px;margin-left:-4px;border-radius:2px;background:linear-gradient(90deg,#FFF8DC,#F6C650 45%,#A9700F);box-shadow:0 0 0 2px #2B1403,0 0 12px rgba(255,210,100,.95)}',
    '.je-aiguille::before{content:"";position:absolute;left:50%;top:-8px;width:16px;height:16px;margin-left:-8px;transform:rotate(45deg);border-radius:2px;background:linear-gradient(135deg,#FFF8DC,#F6C650 50%,#A9700F);box-shadow:0 0 0 2px #2B1403}',
    '.je-cadran.je-hors{box-shadow:0 0 0 2px #E8533F,0 0 22px rgba(240,80,60,.85),inset 0 0 16px rgba(0,0,0,.55)}',
    '.je-hors .je-aiguille,.je-hors .je-aiguille::before{background:linear-gradient(90deg,#FFE0D2,#F0603C 45%,#8E1F16)}',
    '.je-hors .je-aiguille{box-shadow:0 0 0 2px #2B0803,0 0 14px rgba(255,90,60,.95)}',
    '.je-hors .je-sure{filter:saturate(.5) brightness(.78)}',
    '.je-palier .je-sure{animation:je-palier .5s ease-out}',
    '@keyframes je-palier{0%{box-shadow:0 0 0 5px #FFF0B8,0 0 30px rgba(255,220,120,1)}100%{box-shadow:0 0 0 2px var(--or),0 0 16px rgba(95,220,140,.65)}}',
    '.je-coup{position:absolute;top:50%;width:46px;height:22px;margin-top:-11px;opacity:0;color:#FFF6E0;filter:drop-shadow(0 0 2px #2B0803)}',
    '.je-coup.g{left:20px}.je-coup.d{right:20px;transform:scaleX(-1)}',
    '.je-coup svg{display:block;width:100%;height:100%}',
    '.je-coup.je-vu{opacity:1}',
    /* jauge d'effort */
    '.je-effort{flex:0 0 auto;display:flex;align-items:center;gap:10px;height:20px;margin:10px 18px 0}',
    '.je-effort b{font-size:14px;font-weight:800;letter-spacing:.02em;text-shadow:0 1px 0 rgba(0,0,0,.7)}',
    '.je-effort .jauge{flex:1 1 auto;height:16px;border-radius:8px}',
    '.je-effort .jauge>i{transition:none;border-radius:8px}',
    '.je-effort.je-bas .jauge{animation:je-pouls .4s ease-in-out infinite alternate}',
    '@keyframes je-pouls{from{box-shadow:inset 0 2px 4px rgba(0,0,0,.9),0 0 0 1px rgba(232,83,63,.4)}to{box-shadow:inset 0 2px 4px rgba(0,0,0,.9),0 0 0 2px #E8533F,0 0 14px rgba(240,80,60,.9)}}',
    /* commande : poignée d'or sur une corde */
    '.je-commande{position:relative;flex:0 0 auto;height:132px}',
    '.je-compact .je-commande{height:100px}',
    '.je-compact .je-cadran{height:54px;padding:9px 14px}.je-compact .je-rail{top:9px;bottom:9px}',
    '.je-corde{position:absolute;left:50%;top:50%;width:calc(var(--je-r)*2 + 52px);height:14px;transform:translate(-50%,-50%);border-radius:7px;background:repeating-linear-gradient(118deg,#E8CB93 0 5px,#B98F52 5px 8px,#86602E 8px 10px);box-shadow:0 0 0 2px #2B1D14,0 5px 10px rgba(0,0,0,.6),inset 0 2px 1px rgba(255,244,214,.5),inset 0 -3px 3px rgba(70,40,10,.6)}',
    '.je-corde::before,.je-corde::after{content:"";position:absolute;top:-6px;width:15px;height:26px;border-radius:4px;background:linear-gradient(180deg,#A79DAE,#5E5566 50%,#2E2733);box-shadow:0 0 0 2px #120E16,inset 0 1px 0 rgba(255,255,255,.35)}',
    '.je-corde::before{left:-5px}.je-corde::after{right:-5px}',
    '.je-pousse{position:absolute;top:50%;width:28px;height:44px;margin-top:-22px;color:#978BA0;opacity:.6}',
    '.je-pousse.g{left:4px}.je-pousse.d{right:4px;transform:scaleX(-1)}',
    '.je-pousse svg{display:block;width:100%;height:100%}',
    '.je-pousse.je-actif{color:var(--or);filter:drop-shadow(0 0 6px rgba(255,190,70,.9))}',
    '.je-glisse{position:absolute;left:50%;top:50%;width:0;height:0;will-change:transform}',
    '.je-glisse.je-indice{animation:je-indice 1.3s ease-in-out infinite alternate}',
    '@keyframes je-indice{from{transform:translateX(calc(var(--je-r) * -.62))}to{transform:translateX(calc(var(--je-r) * .62))}}',
    '.je-poignee{position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 36% 28%,#FFF8DC 0,#F8D06A 34%,#DE9C2C 68%,#A9700F 100%);border:2px solid #3D2404;box-shadow:inset 0 2px 0 rgba(255,250,225,.9),inset 0 -4px 0 rgba(120,72,8,.55),0 5px 0 #3D2404,0 11px 18px rgba(0,0,0,.6)}',
    '.je-poignee svg{display:block;width:42px;height:22px}',
    '.je-tenue .je-poignee{box-shadow:inset 0 2px 0 rgba(255,250,225,.9),inset 0 -4px 0 rgba(120,72,8,.55),0 2px 0 #3D2404,0 0 22px rgba(255,200,90,.85);top:-31px}',
    '.je-doigt{position:absolute;left:-22px;top:-2px;width:46px;height:58px;opacity:0;filter:drop-shadow(0 3px 4px rgba(0,0,0,.55))}',
    '.je-doigt svg{display:block;width:100%;height:100%}',
    '.je-indice .je-doigt{opacity:1}'
  ].join('\n');

  function poserStyle() {
    if (document.getElementById('je-style')) return;
    var s = document.createElement('style');
    s.id = 'je-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /** Un membre = deux tracés superposés (contour sombre puis couleur) qui partagent le même « d ». */
  function membre(cls, largeur, couleur) {
    var commun = '" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="';
    return '<path class="' + cls + commun + CONTOUR + '" stroke-width="' + (largeur + 5) + '"/>' +
      '<path class="' + cls + commun + couleur + '" stroke-width="' + largeur + '"/>';
  }
  var SAC = '<path d="M-12 0Q-16 -9 -10 -16Q-5 -19.5 0 -17.5Q5 -19.5 10 -16Q16 -9 12 0Z" fill="#D8B980" stroke="' + CONTOUR + '" stroke-width="2"/>' +
    '<path d="M4 -2.5Q10 -7 8.5 -13.5" fill="none" stroke="rgba(110,75,30,.55)" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M-4.5 -17.5L-2.2 -22.5L0 -18.5L2.2 -22.5L4.5 -17.5Z" fill="#B8935A" stroke="' + CONTOUR + '" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M-5.5 -16.8Q0 -14.6 5.5 -16.8" fill="none" stroke="#7A5526" stroke-width="2" stroke-linecap="round"/>';
  var TONNEAU = '<path d="M0 0V21" stroke="' + CONTOUR + '" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M0 0V21" stroke="#DDBB80" stroke-width="3" stroke-dasharray="3 2"/>' +
    '<path d="M-13 20Q-21 42 -13 64L13 64Q21 42 13 20Z" fill="url(#je-douve)" stroke="' + CONTOUR + '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M-5 21Q-8 42 -5 63M5 21Q8 42 5 63" fill="none" stroke="rgba(40,20,5,.55)" stroke-width="1.3"/>' +
    '<path d="M-15.4 28Q0 31.6 15.4 28M-15.4 56Q0 59.6 15.4 56" fill="none" stroke="' + CONTOUR + '" stroke-width="6"/>' +
    '<path d="M-15.4 28Q0 31.6 15.4 28M-15.4 56Q0 59.6 15.4 56" fill="none" stroke="#7B7084" stroke-width="3.4"/>' +
    '<ellipse cx="0" cy="20" rx="13" ry="3.2" fill="#6B4320" stroke="' + CONTOUR + '" stroke-width="2"/>';
  var CHEVRONS3 = '<svg viewBox="0 0 46 22"><path d="M4 3l8 8-8 8M18 3l8 8-8 8M32 3l8 8-8 8" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEVRONS2 = '<svg viewBox="0 0 28 44"><path d="M14 8L4 22l10 14M25 8L15 22l10 14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MAIN = '<svg viewBox="0 0 48 60"><path d="M19 31V9a5 5 0 0 1 10 0v15l10 2.6a6 6 0 0 1 4.5 6.6l-1.8 13a8 8 0 0 1-8 6.8H22a8 8 0 0 1-6.6-3.5L6.6 35.6a4.2 4.2 0 0 1 6.6-5.1L19 36z" fill="#F6E8C8" stroke="#2B1D14" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  var TORCHE = '<svg viewBox="0 0 46 112"><path class="je-flamme" d="M23 4C33 19 37 28 34 39C32 47 14 47 12 39C9 28 15 19 23 4Z" fill="#F08A3C"/>' +
    '<path class="je-flamme b" d="M23 17C29 26 31 32 29 38C27 43 19 43 17 38C15 32 18 26 23 17Z" fill="#FFD469"/>' +
    '<path d="M11 40H35L32 52H14Z" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<rect x="19" y="52" width="8" height="50" rx="2" fill="url(#je-bois)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
    '<rect x="13" y="78" width="20" height="9" rx="2" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/></svg>';

  function gabarit() {
    var i, vent = '', ys = [-238, -204, -166, -126, -84, -42];
    for (i = 0; i < ys.length; i++) vent += '<path class="je-souffle" data-y="' + ys[i] + '" d="M0 0q14 -6 28 0t28 0t28 0" fill="none" stroke="#F6E8C8" stroke-width="2.6" stroke-linecap="round" opacity="0"/>';
    var svg = '<svg class="je-svg" viewBox="-150 -262 300 284" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>' +
      '<linearGradient id="je-bois" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9A968"/><stop offset=".45" stop-color="#9A6A38"/><stop offset="1" stop-color="#55331A"/></linearGradient>' +
      '<linearGradient id="je-fer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A79DAE"/><stop offset=".5" stop-color="#5E5566"/><stop offset="1" stop-color="#2E2733"/></linearGradient>' +
      '<linearGradient id="je-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#F6C650"/><stop offset="1" stop-color="#A9700F"/></linearGradient>' +
      '<linearGradient id="je-douve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3518"/><stop offset=".35" stop-color="#C08A4E"/><stop offset=".7" stop-color="#8A5A2E"/><stop offset="1" stop-color="#4A2A12"/></linearGradient>' +
      '<radialGradient id="je-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB45A" stop-opacity=".28"/><stop offset=".6" stop-color="#FF9A3C" stop-opacity=".09"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<ellipse cx="0" cy="-118" rx="180" ry="165" fill="url(#je-halo)"/>' +
      '<g class="je-monde">' +
      // estrade de bois ferrée
      '<ellipse cx="0" cy="15" rx="120" ry="7" fill="rgba(0,0,0,.5)"/>' +
      '<rect x="-106" y="0" width="212" height="13" rx="2.5" fill="url(#je-bois)" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<path d="M-58 1V12M-6 1V12M50 1V12M-105 6.5H105" fill="none" stroke="rgba(40,20,5,.5)" stroke-width="1.4"/>' +
      '<rect x="-98" y="-1.5" width="11" height="16" rx="1.5" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<rect x="87" y="-1.5" width="11" height="16" rx="1.5" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<ellipse cx="0" cy="0.5" rx="44" ry="4" fill="rgba(0,0,0,.42)"/>' +
      // jambes et bottes
      membre('je-jg', 15, BRAIES) + membre('je-jd', 15, BRAIES) +
      '<path d="M-31 -15H-13V-1H-40Q-41 -9 -31 -15Z" fill="#2B1D14" stroke="' + CONTOUR + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M31 -15H13V-1H40Q41 -9 31 -15Z" fill="#2B1D14" stroke="' + CONTOUR + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      // buste
      '<g class="je-haut">' +
      '<path d="M-19 -94L-24 -67Q0 -61 24 -67L19 -94Z" fill="#A93324" stroke="' + CONTOUR + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="-6" y="-153" width="12" height="11" fill="#C98F63" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<path d="M-18 -92L-27 -128Q-28 -143 -15 -145L15 -145Q28 -143 27 -128L18 -92Z" fill="' + TUNIQUE + '" stroke="' + CONTOUR + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M-10 -145L0 -132L10 -145" fill="none" stroke="#F6C650" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="-20" y="-100" width="40" height="8.5" rx="1.5" fill="#3A2414" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<rect x="-6" y="-102" width="12" height="12.5" rx="2" fill="url(#je-or)" stroke="#3D2404" stroke-width="1.8"/>' +
      '<circle cx="-25" cy="-137" r="8.5" fill="' + TUNIQUE + '" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<circle cx="25" cy="-137" r="8.5" fill="' + TUNIQUE + '" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '</g>' +
      // charge : poutre ferrée, tonneaux pendus, sacs posés
      '<g class="je-charge">' +
      '<g class="je-pend g">' + TONNEAU + '</g><g class="je-pend d">' + TONNEAU + '</g>' +
      '<rect x="-122" y="-8" width="244" height="16" rx="3" fill="url(#je-bois)" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<path d="M-106 -3H-30M-70 3H-14M18 -2.5H96M46 3.5H106" fill="none" stroke="rgba(50,25,8,.5)" stroke-width="1.2" stroke-linecap="round"/>' +
      '<rect x="-123" y="-9.5" width="12" height="19" rx="2" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<rect x="111" y="-9.5" width="12" height="19" rx="2" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<rect x="-6" y="-9.5" width="12" height="19" rx="2" fill="url(#je-fer)" stroke="' + CONTOUR + '" stroke-width="2"/>' +
      '<g class="je-sacs"></g>' +
      '</g>' +
      // tête
      '<g class="je-haut">' +
      '<circle cx="0" cy="-163" r="15" fill="' + PEAU + '" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<circle class="je-joue" cx="-9.5" cy="-156.5" r="3.6" fill="#D0453A" opacity="0"/><circle class="je-joue" cx="9.5" cy="-156.5" r="3.6" fill="#D0453A" opacity="0"/>' +
      '<path d="M-15 -165Q-16 -180 0 -180Q16 -180 15 -165Q7 -172 0 -171Q-7 -172 -15 -165Z" fill="#4A2E18" stroke="' + CONTOUR + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M-14.4 -167.6Q0 -173.4 14.4 -167.6" fill="none" stroke="#F6E8C8" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="-5.5" cy="-161" r="1.9" fill="' + CONTOUR + '"/><circle cx="5.5" cy="-161" r="1.9" fill="' + CONTOUR + '"/>' +
      '<path d="M-9.6 -166L-3 -164.3M9.6 -166L3 -164.3M-4 -153.6H4" fill="none" stroke="' + CONTOUR + '" stroke-width="2" stroke-linecap="round"/>' +
      '</g>' +
      // bras et mains
      membre('je-bg', 11, PEAU) + membre('je-bd', 11, PEAU) +
      '<circle class="je-mg" r="7.5" fill="' + PEAU + '" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<circle class="je-md" r="7.5" fill="' + PEAU + '" stroke="' + CONTOUR + '" stroke-width="2.5"/>' +
      '<g class="je-sac-vol" display="none">' + SAC + '</g>' +
      '</g>' +
      '<g class="je-vent">' + vent + '</g>' +
      '<g class="je-alerte"><g class="je-alerte-in">' +
      '<path d="M0 -15L13 0L0 15M19 -15L32 0L19 15M38 -15L51 0L38 15" fill="none" stroke="' + CONTOUR + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M0 -15L13 0L0 15M19 -15L32 0L19 15M38 -15L51 0L38 15" fill="none" stroke="#F08A3C" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g></g></svg>';
    return '<div class="je-scene"><div class="je-torche g">' + TORCHE + '</div><div class="je-torche d">' + TORCHE + '</div>' + svg + '</div>' +
      '<div class="je-cadran bois"><div class="je-piste"><div class="je-sure"></div></div>' +
      '<div class="je-coup g">' + CHEVRONS3 + '</div><div class="je-coup d">' + CHEVRONS3 + '</div>' +
      '<div class="je-rail"><div class="je-aiguille"></div></div></div>' +
      '<div class="je-effort"><b>Effort</b><div class="jauge verte"><i style="width:100%"></i></div></div>' +
      '<div class="je-commande"><div class="je-pousse g">' + CHEVRONS2 + '</div><div class="je-pousse d">' + CHEVRONS2 + '</div><div class="je-corde"></div>' +
      '<div class="je-glisse je-indice"><div class="je-poignee"><svg viewBox="0 0 42 22"><path d="M14 2L3 11l11 9zM28 2l11 9-11 9z" fill="#3A2108"/><rect x="16" y="9" width="10" height="4" rx="1" fill="#3A2108"/></svg></div><div class="je-doigt">' + MAIN + '</div></div></div>';
  }

  function lancer(zone, opts) {
    poserStyle();
    var hud = opts.hud, m = creerModele(opts.graine);
    var arrete = false, rendu = false, phase = 'attente';   // attente (décompte) → jeu → fin → rendu
    var raf = 0, dernier = performance.now(), horloge = 0, tFin = 0;

    var racine = AG.el('div', { class: 'je-racine', html: gabarit() });
    zone.appendChild(racine);
    function q(s) { return racine.querySelector(s); }
    function qa(s) { return racine.querySelectorAll(s); }
    function attr(liste, nom, v) { for (var k = 0; k < liste.length; k++) liste[k].setAttribute(nom, v); }
    var scene = q('.je-scene'), monde = q('.je-monde'), cadran = q('.je-cadran'), sure = q('.je-sure'), rail = q('.je-rail');
    var blocEffort = q('.je-effort'), jauge = q('.je-effort .jauge'), niveauJauge = q('.je-effort i');
    var glisse = q('.je-glisse'), pousseG = q('.je-pousse.g'), pousseD = q('.je-pousse.d');
    var hauts = qa('.je-haut'), charge = q('.je-charge'), pendG = q('.je-pend.g'), pendD = q('.je-pend.d'), groupeSacs = q('.je-sacs');
    var jambeG = qa('.je-jg'), jambeD = qa('.je-jd'), brasG = qa('.je-bg'), brasD = qa('.je-bd'), mainG = q('.je-mg'), mainD = q('.je-md');
    var joues = qa('.je-joue'), sacVol = q('.je-sac-vol'), souffles = qa('.je-souffle'), alerte = q('.je-alerte'), coupG = q('.je-coup.g'), coupD = q('.je-coup.d');

    // ---------- mesures (la zone change de taille)
    var rayon = 117, centreX = 0;
    function mesurer() {
      var l = zone.clientWidth, h = zone.clientHeight;
      if (!l || !h) return;
      rayon = U.borner(0.3 * l, 80, 132);
      racine.style.setProperty('--je-r', rayon.toFixed(1) + 'px');
      racine.classList.toggle('je-compact', h < 540);
      var b = zone.getBoundingClientRect(), hs = scene.clientHeight;
      centreX = b.left + b.width / 2;
      racine.classList.toggle('je-torches', hs - 284 * Math.min(l / 300, hs / 284) > 100);
    }
    var guetteur = typeof ResizeObserver === 'function' ? new ResizeObserver(mesurer) : null;
    if (guetteur) guetteur.observe(zone); else window.addEventListener('resize', mesurer);
    mesurer();

    // ---------- commande : doigt ou souris (position par rapport au centre), flèches du clavier
    var pointeurs = [], touches = { g: false, d: false }, uClavier = 0, premier = false;
    function premierGeste() { if (!premier) { premier = true; glisse.classList.remove('je-indice'); } }
    function indice(id) { for (var k = 0; k < pointeurs.length; k++) if (pointeurs[k].id === id) return k; return -1; }
    function surAppui(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var b = zone.getBoundingClientRect(), k = indice(e.pointerId);
      centreX = b.left + b.width / 2;
      if (k >= 0) pointeurs.splice(k, 1);
      pointeurs.push({ id: e.pointerId, x: e.clientX });
      try { zone.setPointerCapture(e.pointerId); } catch (err) { /* pointeur de synthèse */ }
      premierGeste();
      if (e.cancelable) e.preventDefault();
    }
    function surMouvement(e) { var k = indice(e.pointerId); if (k >= 0) pointeurs[k].x = e.clientX; }
    function surLacher(e) { var k = indice(e.pointerId); if (k >= 0) pointeurs.splice(k, 1); }
    function surMenu(e) { e.preventDefault(); }
    function surTouche(e) {
      var bas = e.type === 'keydown';
      if (e.key === 'ArrowLeft' || e.key === 'Left') touches.g = bas;
      else if (e.key === 'ArrowRight' || e.key === 'Right') touches.d = bas;
      else return;
      if (bas) premierGeste();
      e.preventDefault();
    }
    function surFlou() { touches.g = touches.d = false; pointeurs.length = 0; }
    var ecoutes = [
      [zone, 'pointerdown', surAppui], [zone, 'pointermove', surMouvement], [zone, 'pointerup', surLacher], [zone, 'pointercancel', surLacher],
      [zone, 'lostpointercapture', surLacher], [zone, 'contextmenu', surMenu],
      [window, 'keydown', surTouche], [window, 'keyup', surTouche], [window, 'blur', surFlou]
    ];
    ecoutes.forEach(function (c) { c[0].addEventListener(c[1], c[2]); });
    function retirerEcoutes() {
      ecoutes.forEach(function (c) { c[0].removeEventListener(c[1], c[2]); });
      ecoutes = [];
      if (guetteur) { guetteur.disconnect(); guetteur = null; } else window.removeEventListener('resize', mesurer);
    }
    /** Commande courante -1..1 : le doigt prime ; le clavier monte et retombe en un dixième de seconde. */
    function commande(dt) {
      var cible = (touches.d ? 1 : 0) - (touches.g ? 1 : 0), pente = cible ? 10 : 14;
      uClavier += U.borner(cible - uClavier, -pente * dt, pente * dt);
      if (!pointeurs.length) return uClavier;
      var brut = (pointeurs[pointeurs.length - 1].x - centreX) / rayon, a = Math.abs(brut);
      return a <= MORT ? 0 : (brut < 0 ? -1 : 1) * Math.min(1, (a - MORT) / (1 - MORT));
    }

    // ---------- événements du modèle : sons, messages, animations
    var alerteDir = 0, alerteFin = -1, alerteVue = 0, sacEnVol = null, ventVu = false;
    var tSecousse = -1, tPalier = -1, tPose = -9, tSorti = 0, tSonHors = -9, tSonRetour = -9, tCoeur = -9;
    function evenements() {
      for (var k = 0; k < m.evts.length; k++) {
        var e = m.evts[k];
        switch (e.type) {
          case 'niveau':
            hud.niveau(e.n); hud.message('Niveau ' + e.n); AG.son.jouer('niveau');
            cadran.classList.remove('je-palier'); void cadran.offsetWidth; cadran.classList.add('je-palier'); tPalier = horloge + 0.55;
            break;
          case 'annonce':
            alerteDir = e.dir; alerteFin = e.debut + 0.3 * e.dur;
            AG.son.bip(e.dir > 0 ? 587 : 440, 0.07, 'square', 0.07);
            if (AG.son.temps() != null) AG.son.bip(e.dir > 0 ? 587 : 440, 0.07, 'square', 0.07, AG.son.temps() + 0.11);
            break;
          case 'rafale': AG.son.bip(150, e.dur, 'sine', 0.16); break;
          case 'secousse':
            AG.son.jouer('coup');
            monde.classList.remove('je-secoue'); void monde.getBoundingClientRect(); monde.classList.add('je-secoue'); tSecousse = horloge + 0.34;
            break;
          case 'sac': sacEnVol = e; break;
          case 'pose':
            sacEnVol = null; sacVol.setAttribute('display', 'none'); tPose = horloge;
            var pl = EMPLACEMENTS[Math.min(e.rang, EMPLACEMENTS.length - 1)];
            var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('transform', 'translate(' + (e.cote * pl[0]) + ' ' + pl[1] + ')'); g.innerHTML = SAC;
            groupeSacs.appendChild(g);
            AG.son.bip(96, 0.14, 'sine', 0.3);
            break;
          case 'sortie':
            tSorti = m.t;
            if (horloge - tSonHors > 0.7) { AG.son.jouer('rate'); tSonHors = horloge; }
            break;
          case 'retour':
            if (m.t - tSorti > 0.35 && horloge - tSonRetour > 0.7) { AG.son.jouer('ok'); tSonRetour = horloge; }
            break;
        }
      }
      m.evts.length = 0;
    }

    // ---------- dessin
    var zoneVue = -1, horsVu = null, effortVu = -1, teinteVue = '', basVu = null, secondesVues = -1, uVu = 9, tenueVue = null;
    var angleTonneau = 0, vitesseTonneau = 0, vPrec = 0;
    var RAD = Math.PI / 180;
    function f1(v) { return v.toFixed(1); }
    function dessiner(dt, u) {
      var x = m.x, hors = Math.abs(x) > m.zone, chute = 0, k;
      if (phase === 'fin' || phase === 'rendu') chute = Math.min(1, tFin / 0.45);
      var affale = m.fin === 'epuise' ? 1 - (1 - chute) * (1 - chute) : 0;

      // cadran, jauge d'effort, bandeau
      rail.style.transform = 'translateX(' + (x * 50).toFixed(2) + '%)';
      if (m.zone !== zoneVue) { zoneVue = m.zone; sure.style.width = (m.zone * 100).toFixed(2) + '%'; }
      if (hors !== horsVu) { horsVu = hors; cadran.classList.toggle('je-hors', hors); }
      if (tPalier >= 0 && horloge > tPalier) { tPalier = -1; cadran.classList.remove('je-palier'); }
      if (Math.abs(m.effort - effortVu) > 0.002) {
        effortVu = m.effort; niveauJauge.style.width = (m.effort * 100).toFixed(1) + '%';
        var teinte = m.effort > 0.5 ? 'verte' : m.effort > 0.25 ? 'doree' : 'rouge', bas = m.effort < 0.25 && phase === 'jeu';
        if (teinte !== teinteVue) { teinteVue = teinte; jauge.className = 'jauge ' + teinte; }
        if (bas !== basVu) { basVu = bas; blocEffort.classList.toggle('je-bas', bas); }
      }
      if (phase !== 'attente') {
        hud.temps(1 - m.t / DUREE);
        var s = Math.floor(m.t);
        if (s !== secondesVues) { secondesVues = s; hud.score(s + ' s'); }
      }
      if (phase === 'jeu' && m.effort < 0.3 && horloge - tCoeur > 0.42) { tCoeur = horloge; AG.son.bip(84, 0.09, 'sine', 0.24); }

      // poignée et chevrons de poussée
      if (premier && Math.abs(u - uVu) > 0.004) {
        uVu = u;
        glisse.style.transform = 'translateX(' + f1(u * rayon) + 'px)';
        pousseG.classList.toggle('je-actif', u < -0.05); pousseD.classList.toggle('je-actif', u > 0.05);
        pousseG.style.opacity = u < -0.05 ? (0.55 + 0.45 * -u).toFixed(2) : ''; pousseD.style.opacity = u > 0.05 ? (0.55 + 0.45 * u).toFixed(2) : '';
      }
      var tenue = pointeurs.length > 0;
      if (tenue !== tenueVue) { tenueVue = tenue; glisse.classList.toggle('je-tenue', tenue); }

      // personnage : le buste suit la charge, les genoux plient avec la fatigue
      var th = x * INCL * RAD + (m.fin === 'epuise' ? (x < 0 ? -1 : 1) * 5 * RAD * affale : 0);
      if (m.fin === 'temps') th *= 1 - chute;
      var tremble = hors && phase === 'jeu' ? Math.sin(horloge * 58) * 1.1 : 0, souffle = phase === 'attente' ? Math.sin(horloge * 2.4) * 1.2 : 0;
      var bas2 = (1 - m.effort) * 9 + souffle + 30 * affale, thb = th * 0.22, cb = Math.cos(thb), sb = Math.sin(thb), cx = x * 7 + tremble;
      function haut(px, py) { var dy = py + 82; return [cx + px * cb - dy * sb, -82 + bas2 + px * sb + dy * cb]; }
      attr(hauts, 'transform', 'translate(' + f1(cx) + ' ' + f1(bas2) + ') rotate(' + (thb / RAD).toFixed(2) + ' 0 -82)');
      var hg = haut(-12, -82), hd = haut(12, -82), ecart = 3 + bas2 * 0.85;
      attr(jambeG, 'd', 'M' + f1(hg[0]) + ' ' + f1(hg[1]) + 'L' + f1((hg[0] - 22) / 2 - ecart) + ' ' + f1((hg[1] - 13) / 2) + 'L-22 -13');
      attr(jambeD, 'd', 'M' + f1(hd[0]) + ' ' + f1(hd[1]) + 'L' + f1((hd[0] + 22) / 2 + ecart) + ' ' + f1((hd[1] - 13) / 2) + 'L22 -13');

      // charge : la poutre penche comme l'aiguille, les tonneaux pendent et se balancent
      var enfonce = 3.5 * Math.exp(-(horloge - tPose) * 9);
      var p = haut(0, -196 + 42 * affale + enfonce), c = Math.cos(th), sn = Math.sin(th);
      p[0] += x * 6;
      charge.setAttribute('transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ') rotate(' + (th / RAD).toFixed(2) + ')');
      var acc = dt > 0 ? U.borner((m.v - vPrec) / dt, -40, 40) : 0;
      vPrec = m.v;
      vitesseTonneau += (-64 * angleTonneau - 6 * vitesseTonneau - 0.5 * acc) * dt;
      angleTonneau = U.borner(angleTonneau + vitesseTonneau * dt, -0.45, 0.45);
      var pend = ((angleTonneau - th) / RAD).toFixed(2);
      pendG.setAttribute('transform', 'translate(-106 9) rotate(' + pend + ')');
      pendD.setAttribute('transform', 'translate(106 9) rotate(' + pend + ')');

      // bras : de l'épaule à la main posée sous la poutre
      var eg = haut(-25, -137), ed = haut(25, -137);
      var mg = [p[0] - 40 * c - 7 * sn, p[1] - 40 * sn + 7 * c], md = [p[0] + 40 * c - 7 * sn, p[1] + 40 * sn + 7 * c];
      var coude = 5 + 13 * affale;
      attr(brasG, 'd', 'M' + f1(eg[0]) + ' ' + f1(eg[1]) + 'Q' + f1((eg[0] + mg[0]) / 2 - coude * 2) + ' ' + f1((eg[1] + mg[1]) / 2 + 6 * affale) + ' ' + f1(mg[0]) + ' ' + f1(mg[1]));
      attr(brasD, 'd', 'M' + f1(ed[0]) + ' ' + f1(ed[1]) + 'Q' + f1((ed[0] + md[0]) / 2 + coude * 2) + ' ' + f1((ed[1] + md[1]) / 2 + 6 * affale) + ' ' + f1(md[0]) + ' ' + f1(md[1]));
      mainG.setAttribute('cx', f1(mg[0])); mainG.setAttribute('cy', f1(mg[1]));
      mainD.setAttribute('cx', f1(md[0])); mainD.setAttribute('cy', f1(md[1]));
      attr(joues, 'opacity', Math.min(0.85, (1 - m.effort) * 0.9 + (hors ? 0.2 : 0)).toFixed(2));
      if (tSecousse >= 0 && horloge > tSecousse) { tSecousse = -1; monde.classList.remove('je-secoue'); }

      // sac qui tombe vers sa place sur la poutre
      if (sacEnVol) {
        var pl = EMPLACEMENTS[Math.min(sacEnVol.rang, EMPLACEMENTS.length - 1)], lx = sacEnVol.cote * pl[0], ly = pl[1];
        var av = U.borner((m.t - sacEnVol.debut) / (sacEnVol.pose - sacEnVol.debut), 0, 1);
        var bx = p[0] + lx * c - ly * sn, by = p[1] + lx * sn + ly * c;
        sacVol.setAttribute('display', '');
        sacVol.setAttribute('transform', 'translate(' + f1(bx) + ' ' + f1(by - 280 * (1 - av * av)) + ') rotate(' + f1(sacEnVol.cote * 14 * (1 - av)) + ')');
      }

      // vent : flèche d'annonce puis traînées
      var vue = phase === 'jeu' && m.t < alerteFin ? alerteDir : 0;
      if (vue !== alerteVue) {
        alerteVue = vue;
        alerte.classList.toggle('je-vu', vue !== 0); coupG.classList.toggle('je-vu', vue > 0); coupD.classList.toggle('je-vu', vue < 0);
        if (vue) alerte.setAttribute('transform', vue > 0 ? 'translate(-146 -232)' : 'translate(146 -232) scale(-1 1)');
      }
      var g = phase === 'jeu' ? m.rafale : null;
      if (g) {
        ventVu = true;
        var av2 = (m.t - g.t) / g.dur;
        for (k = 0; k < souffles.length; k++) {
          var qv = av2 * 1.4 - 0.07 * k, o = qv > 0 && qv < 1 ? Math.sin(Math.PI * qv) * 0.85 : 0;
          souffles[k].setAttribute('opacity', o.toFixed(2));
          souffles[k].setAttribute('transform', 'translate(' + f1(g.dir > 0 ? -235 + 385 * qv : 150 - 385 * qv) + ' ' + souffles[k].getAttribute('data-y') + ')');
        }
      } else if (ventVu) { ventVu = false; attr(souffles, 'opacity', '0'); }
    }

    // ---------- boucle : pas de temps réel, physique à pas fixe dans le modèle
    function image() {
      if (arrete || rendu) return;
      raf = requestAnimationFrame(image);
      var maintenant = performance.now(), dt = (maintenant - dernier) / 1000;
      dernier = maintenant;
      if (!(dt > 0)) dt = 0; else if (dt > 0.1) dt = 0.1;      // onglet masqué ou image très longue : le jeu attend, il ne saute pas
      horloge += dt;
      var u = commande(dt);
      if (phase === 'jeu') {
        m.avancer(dt, u);
        evenements();
        if (m.fin) {
          phase = 'fin'; tFin = 0;
          if (m.fin === 'epuise') { hud.message('Épuisé', 'mauvais'); AG.son.jouer('fin'); }
          else { hud.message('Tenu !'); AG.son.jouer('parfait'); }
        }
      } else if (phase === 'fin') tFin += dt;
      dessiner(dt, u);
      if (phase === 'fin' && tFin >= DELAI_FIN) {
        phase = 'rendu'; rendu = true;
        cancelAnimationFrame(raf); retirerEcoutes();
        opts.surFin(m.resultat());
      }
    }

    hud.niveau(1); hud.temps(1); hud.score('0 s');
    dessiner(0, 0);
    raf = requestAnimationFrame(image);
    Promise.resolve(hud.decompte()).then(function () {
      if (arrete || phase !== 'attente') return;
      phase = 'jeu'; dernier = performance.now();
    });

    return {
      /** Arrête tout (boucle, écouteurs, décompte) et vide la zone, sans appeler surFin. */
      arreter: function () {
        if (arrete) return;
        arrete = true;
        cancelAnimationFrame(raf); retirerEcoutes();
        if (phase === 'attente') {
          if (typeof hud._stopDecompte === 'function') hud._stopDecompte();
          var d = zone.querySelector('.jeu-decompte');
          if (d) d.parentNode.removeChild(d);
        }
        if (racine.parentNode) racine.parentNode.removeChild(racine);
      },
      /** Pour les essais : état courant de l'aiguille et repères de la commande (pixels). */
      etat: function () {
        return { phase: phase, t: m.t, x: m.x, v: m.v, u: m.u, zone: m.zone, effort: m.effort, niveau: m.niveau, pouvoir: m.pouvoir, fin: m.fin,
          centreX: centreX, rayon: rayon, mort: MORT };
      }
    };
  }

  AG.jeux.definir({
    id: 'endurance',
    stat: 'endurance',
    nom: 'Jeu d\'endurance',
    resume: 'Tiens la charge en équilibre le plus longtemps possible.',
    regles: [
      'Glisse le pouce à gauche ou à droite pour garder l\'aiguille dans la zone verte.',
      'Hors de la zone, ta jauge d\'effort se vide ; à zéro, la séance s\'arrête.',
      'Une flèche annonce chaque bourrasque : prépare-toi à compenser.'
    ],
    lancer: lancer,
    /** Modèle pur, pour les essais hors navigateur (tests/sim_endurance.js). */
    modele: { creer: creerModele, reglages: REG, NB: NB, PALIER: PALIER, PAS: PAS, DUREE: DUREE }
  });
})();
