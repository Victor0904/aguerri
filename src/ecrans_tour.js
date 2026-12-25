/* Aguerri — écran de la tour : colonne des étages, fiche de l'étage choisi, combat et bilan. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles, T = AG.tour, O = AG.objets, PF = AG.profondeurs, B = AG.bestiaire;

  // ---------- style
  var CSS = [
    '.tr-page{flex:1 0 auto;display:flex;flex-direction:column;padding-bottom:0;',
    'background:linear-gradient(180deg,rgba(18,12,20,.62),rgba(18,12,20,0)) top/100% 170px no-repeat,',
    'linear-gradient(180deg,rgba(23,18,28,0) 0,rgba(23,18,28,0) 420px,#17121C 660px) top/100% 660px no-repeat,',
    'var(--tr-decor) top/100% auto no-repeat,#17121C}',
    '.tr-tete{display:flex;align-items:flex-start;gap:10px;padding:18px 16px 0}',
    '.tr-tete .titre{font-size:36px}',
    '.tr-sous{font-size:16px;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,.95)}',
    '.tr-sect{font-size:14px;font-style:italic;text-shadow:0 1px 3px rgba(0,0,0,.95);color:var(--ivoire)}',
    '.tr-sect.vide{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin:-6px 0 -10px;padding:0;text-align:left;font-family:inherit}',
    '.tr-energie{margin-left:auto}',
    '.tr-dit{padding:9px 12px;border-left:3px solid #8E2418;background:rgba(142,36,24,.1);font-size:15px;font-style:italic;line-height:1.35}',
    '.tr-bilan .et{display:flex;align-items:center;gap:12px;font-size:14.5px;line-height:1.25}',
    '.tr-bilan .rec{padding:10px 12px;border-radius:8px;background:rgba(90,58,22,.14);border:1px solid rgba(90,58,22,.45);display:flex;flex-direction:column;gap:6px;line-height:1.38}',
    '.tr-colonne{margin:8px auto 0;width:100%;max-width:300px;display:flex;flex-direction:column;align-items:center;gap:3px}',
    '.tr-cren{display:block;margin-bottom:-3px}',
    '.tr-dalle{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 12px;border:1px solid #1B1622;border-radius:3px;',
    'font-family:inherit;font-size:14px;line-height:1.1;text-align:left;text-shadow:0 1px 1px rgba(0,0,0,.7);',
    'box-shadow:inset 0 2px 0 rgba(255,255,255,.2),inset 0 -3px 0 rgba(0,0,0,.3),0 6px 14px rgba(0,0,0,.45)}',
    '.tr-dalle:active{transform:translateY(2px)}',
    '.tr-dalle .nom{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}',
    '.tr-dalle .nom b{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tr-dalle .nom small{font-size:12.5px;font-weight:700;opacity:.92}',
    '.tr-num{min-width:32px;flex-shrink:0;font-family:var(--f-titre);font-weight:800;font-size:24px}',
    '.tr-boss{width:284px;min-height:52px;color:#fff;background:repeating-linear-gradient(90deg,rgba(0,0,0,.2) 0 2px,rgba(0,0,0,0) 2px 62px),linear-gradient(180deg,#D4563A,#B5301F 55%,#6E150D);',
    'box-shadow:inset 0 2px 0 rgba(255,255,255,.3),inset 0 -3px 0 rgba(0,0,0,.3),0 0 22px 2px rgba(240,90,50,.7)}',
    '.tr-boss .nom b{font-size:15px}',
    '.tr-verrou{width:260px;color:#D9C59A;background:repeating-linear-gradient(90deg,rgba(0,0,0,.25) 0 2px,rgba(0,0,0,0) 2px 62px),linear-gradient(180deg,#5A5164,#3A3344 60%,#2A2432)}',
    '.tr-resume{width:260px;min-height:28px;justify-content:center;color:#D9C59A;font-size:14px;background:linear-gradient(180deg,#4A4256,#2A2432);opacity:.9}',
    '.tr-toi{width:100%;min-height:54px;border-radius:4px;color:#3A2108;text-shadow:0 1px 0 rgba(255,246,208,.7);',
    'background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);border-color:#5A3606;',
    'box-shadow:inset 0 1px 0 #FFF8DC,inset 0 -3px 0 rgba(120,72,8,.6),0 0 26px 4px rgba(255,190,70,.85)}',
    '.tr-toi .nom b{font-size:17px}',
    '.tr-toi.choisi{outline:2px solid #fff6d0;outline-offset:2px}',
    '.tr-fait{width:276px;color:#F6E8C8;background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,rgba(0,0,0,0) 2px 62px),linear-gradient(180deg,#7C7287,#5E5469 60%,#463C50)}',
    '.tr-fait.choisi{outline:2px solid var(--or);outline-offset:1px}',
    '.tr-lueur{width:7px;height:12px;flex-shrink:0;border-radius:4px 4px 1px 1px;background:#FFE29A;box-shadow:0 0 8px 2px rgba(255,190,70,.95)}',
    '.tr-plus{margin-top:4px;min-height:44px}',
    '.tr-fiche{margin:14px 16px 0;padding:10px 12px 14px;display:flex;flex-direction:column;gap:10px}',
    '.tr-chips{display:flex;flex-wrap:wrap;gap:6px 8px}',
    '.tr-chip{display:flex;align-items:center;gap:5px;border-radius:6px;padding:2px 10px;font-size:14px;font-weight:800;line-height:1.2;border:1.5px solid transparent}',
    '.tr-chip.tr-or{background:rgba(90,58,22,.16);border-color:#8A6A3C;padding-left:3px;color:var(--encre)}',
    '.tr-info{font-size:14px;font-weight:700;color:var(--ivoire);text-shadow:0 1px 2px #000;text-align:center}',
    '.tr-bilan{display:flex;flex-direction:column;gap:8px;font-size:15.5px}',
    '.tr-bilan .obj{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border-radius:8px;background:rgba(90,58,22,.14);border:1px solid rgba(90,58,22,.45)}',
    '.tr-bilan .obj svg{width:30px;height:30px;flex-shrink:0}',
    // un objet Épique ou mieux se pose avec un reflet de sa couleur
    '.tr-bilan .obj{position:relative;overflow:hidden}',
    '.tr-bilan .obj.r2,.tr-bilan .obj.r3,.tr-bilan .obj.r4{border-color:var(--c);animation:tr-butin .55s cubic-bezier(.2,1.4,.4,1) .35s both}',
    '.tr-bilan .obj.r2::after,.tr-bilan .obj.r3::after,.tr-bilan .obj.r4::after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:46%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),var(--c),transparent);opacity:0;pointer-events:none;animation:tr-reflet .9s ease-out .8s both}',
    '@keyframes tr-butin{0%{opacity:0;transform:scale(.86)}100%{opacity:1;transform:none}}',
    '@keyframes tr-reflet{0%{opacity:0;transform:translateX(-120%)}25%{opacity:.8}100%{opacity:0;transform:translateX(260%)}}',
    '@media (prefers-reduced-motion:reduce){.tr-bilan .obj{animation:none!important}.tr-bilan .obj::after{display:none}}'
  ].join('');
  (function () { if (document.getElementById('css-tr')) return; var s = document.createElement('style'); s.id = 'css-tr'; s.textContent = CSS; document.head.appendChild(s); })();
  document.getElementById('css-tr').textContent += ':root{--tr-decor:url(' + AG.img.decor('tour') + ')}';

  // ---------- état local (les params sont jetables quand l'écran est ouvert sans paramètres)
  var L = { pret: false, choix: null, nb: 3 };

  function nomRang(n) { return 'Rang ' + AG.RANGS[T.rangRequis(n)] + ' requis'; }
  function rangManque(p, n) { return T.rangRequis(n) > p.rang; }
  function choisir(n) {
    L.choix = n; AG.rafraichir();
    setTimeout(function () { var f = document.getElementById('tr-fiche'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30);
  }

  // ---------- colonne des étages
  function dalle(classe, num, nom, sous, droite, surClic, extra) {
    return el('button', { type: 'button', class: 'tr-dalle ' + classe + (extra ? ' ' + extra : ''), on: { click: function () { AG.son.jouer('clic'); surClic(); } } },
      el('span', { class: 'tr-num', text: String(num) }),
      el('span', { class: 'nom' }, sous ? el('small', { text: sous }) : null, el('b', { text: nom })),
      droite || null);
  }
  function crenel(couleur, larg) {
    var d = el('span', { 'aria-hidden': 'true' });
    d.innerHTML = '<svg class="tr-cren" width="' + larg + '" height="14" viewBox="0 0 252 14" preserveAspectRatio="none"><path d="M0 14V0h36v7h36V0h36v7h36V0h36v7h36V0h36v14z" fill="' + couleur + '" stroke="#1B1622" stroke-width="1"/></svg>';
    return d.firstChild;
  }
  function colonne(p, n0, choix) {
    var col = el('div', { class: 'tr-colonne' }), boss = Math.ceil(n0 / 10) * 10, i;
    function verrou(n) { ui.toast(n > n0 ? 'Étage verrouillé : vaincs d\'abord l\'étage ' + (n0) + '.' : 'Étage verrouillé.'); }
    function mention(n) { return rangManque(p, n) ? nomRang(n) : null; }
    // boss à venir
    if (boss > n0) {
      var eb = T.etage(boss);
      col.appendChild(crenel('#C2402C', 284));
      col.appendChild(dalle('tr-boss', boss, eb.nom, mention(boss) ? 'Boss · ' + mention(boss) : 'Boss', ui.icone('cadenas', 17, '#fff'), function () { verrou(boss); }));
      var nbV = window.innerHeight < 700 ? 1 : 3;   // petit écran : moins d'étages verrouillés montrés, pour que l'étage à toi reste visible au-dessus de la barre d'action
      var cache = boss - n0 - 1 - Math.min(nbV, boss - n0 - 1);
      if (cache > 0) col.appendChild(el('div', { class: 'tr-dalle tr-resume', text: cache === 1 ? 'Étage ' + (n0 + 1 + nbV) : 'Étages ' + (n0 + 1 + nbV) + ' à ' + (boss - 1) }));
      for (i = Math.min(boss - 1, n0 + nbV); i > n0; i--) (function (n) {
        col.appendChild(dalle('tr-verrou', n, mention(n) || 'Verrouillé', null, ui.icone('cadenas', 15), function () { verrou(n); }));
      })(i);
    } else col.appendChild(crenel('#8E879A', 300));
    // à toi
    var mq = rangManque(p, n0), eT = T.etage(n0);
    col.appendChild(dalle('tr-toi', n0, eT.nom, mq ? nomRang(n0) : (eT.boss ? 'À toi · Boss' : 'À toi'), mq ? ui.icone('cadenas', 18, '#3A2108') : null, function () { choisir(n0); }, choix === n0 ? 'choisi' : ''));
    // vaincus
    var nb = Math.max(L.nb, n0 - choix), bas = Math.max(1, n0 - nb);
    for (i = n0 - 1; i >= bas; i--) (function (n) {
      var e = T.etage(n);
      col.appendChild(dalle('tr-fait', n, e.nom, e.boss ? 'Boss' : null, n <= T.MAX ? ui.etoiles(B.etoiles(p, n), 17) : ui.icone('coche', 18, '#8FF0B4'), function () { choisir(n); }, choix === n ? 'choisi' : ''));
      col.lastChild.setAttribute('aria-label', 'Étage ' + n + ', vaincu' + (n <= T.MAX ? ', ' + B.nombre(B.etoiles(p, n)) + (B.nombre(B.etoiles(p, n)) > 1 ? ' étoiles' : ' étoile') + ' sur 3' : ''));
    })(i);
    if (bas > 1) col.appendChild(ui.bouton('Étages précédents', { style: 'fer', petit: true, classe: 'tr-plus', surClic: function () { L.nb = Math.min(n0 - 1, nb + 10); AG.rafraichir(); } }));
    return col;
  }

  // ---------- fiche de l'étage choisi
  function chip(texte, couleur, icone) {
    return el('span', { class: 'tr-chip', style: couleur ? 'color:' + couleur + ';border-color:' + couleur + ';background:rgba(90,58,22,.08)' : '' }, icone || null, el('span', { text: texte }));
  }
  function fiche(p, et) {
    var vaincu = et.n <= p.tour.max, bl = R.blocageEtage(p, et.n), rec = et.recompense;
    var rj = vaincu ? R.recompenseEtage(p, et.n) : null, or = Math.round(rec.or * (vaincu ? rj.mult : 1) * (1 + R.bonusGuilde().orTour));
    var chips = [];
    chips.push(el('span', { class: 'tr-chip tr-or' }, el('img', { src: AG.img.stat('or'), alt: '', width: 24, height: 24 }),
      el('span', { text: U.fmt(or) + ' pièces d\'or' + (vaincu ? (rj.jour ? ' (étage du jour)' : ' (' + Math.max(1, Math.round(rj.mult * 100)) + ' % : déjà vaincu)') : '') })));
    var b = rec.butin, qa = O.QUALITES[b.qualiteMin], qb = O.QUALITES[b.qualiteMax], garanti = et.boss && !vaincu;
    chips.push(chip((garanti ? 'Butin garanti' : 'Butin possible') + (vaincu ? '' : ' : ' + (qa === qb ? qa.nom : qa.nom + ' à ' + qb.nom)), 'var(--ql' + b.qualiteMax + ')'));
    if (rec.debloque && !vaincu) {
      var suite = AG.competences.deClasse(p.cls)[R.connues(p).length];
      chips.push(chip('Débloque une compétence' + (suite ? ' : ' + suite.nom : ''), '#1C6A3E', ui.icone('etoile', 16, '#1C6A3E')));
    }
    if (bl && /^Rang/.test(bl)) chips.push(chip(bl, '#8E2418', ui.icone('cadenas', 16, '#8E2418')));
    return el('section', { class: 'parch tr-fiche', id: 'tr-fiche' },
      el('div', { class: 'ligne', style: 'align-items:flex-start;gap:12px' },
        ui.portrait(et.sprite, 68, { style: 'border-width:2px;' + (et.teinte ? 'filter:' + et.teinte : '') , alt: 'Portrait : ' + et.nom }),
        el('div', { class: 'grandir col', style: 'gap:3px' },
          el('div', { class: 'ligne entre', style: 'align-items:baseline;gap:8px' },
            el('h2', { class: 'gotique', style: 'margin:0;font-size:24px', text: et.nom }),
            el('span', { style: 'font-size:14px;font-weight:800;color:#1C6A3E;white-space:nowrap', text: AG.COUT_COMBAT + ' énergie' })),
          el('div', { class: 'ligne', style: 'gap:6px;flex-wrap:wrap' },
            el('span', { style: 'font-size:14px;font-weight:700', class: 'doux', text: 'Étage ' + et.n }),
            et.boss ? el('span', { class: 'etiquette', style: 'background:var(--rouge2);color:#fff', text: 'Boss' }) : null),
          el('span', { style: 'font-size:15px;line-height:1.25', text: et.conseil }))),
      et.boss && !vaincu && et.n <= T.MAX ? el('div', { class: 'tr-dit', text: '« ' + B.SECTIONS[et.n / 10 - 1].avant + ' »' }) : null,
      el('div', { class: 'tr-chips' }, chips),
      et.n <= T.MAX && (vaincu || p.tour.max > 0) ? ui.conditionsEtoiles(et.n, B.etoiles(p, et.n), p.cls) : null);
  }
  /** Barre d'action collée en bas de l'écran : « Combattre » reste toujours visible, quelle que soit la taille de l'écran et le guide affiché. */
  function barreAction(p, et) {
    var guide = AG.guide && AG.guide.cible && AG.guide.cible() === 'tour';
    var attaque = ui.bouton('Combattre', { classe: 'grandir' + (guide && et.n === p.tour.max + 1 ? ' mise-en-avant' : ''), surClic: ui.garde(function () { combattre(p, et); }) });
    attaque.style.fontSize = '19px';
    return el('div', { class: 'tr-action' },
      el('div', { class: 'ligne' }, attaque, ui.bouton('Mes timers', { style: 'fer', surClic: function () { AG.aller('competences'); } })),
      el('span', { class: 'tr-info', text: 'Étage ' + et.n + ' · ' + AG.COUT_COMBAT + ' énergie · il t\'en reste ' + Math.floor(p.energie) }));
  }

  /** Bloc « objet gagné » d'un bilan de combat (à poser dans un `.tr-bilan`). */
  ui.objetGagne = function (o) {
    return el('div', { class: 'obj r' + o.qualite, style: '--c:' + ['#B9B2A6', '#4F86F0', '#B06CF0', '#F0A030', '#E9559E'][o.qualite] }, el('span', { html: O.icone(o), class: 'q' + o.qualite, style: 'display:inline-flex;width:52px;height:52px;flex-shrink:0;color:var(--q)' }),
      el('div', { class: 'col', style: 'gap:1px' },
        el('b', { class: ui.qual(o), style: 'font-size:17px', text: o.nom }),
        el('span', { class: 'doux', style: 'font-size:14px', text: O.QUALITES[o.qualite].nom + ' · ' + O.NOMS_SLOT[o.slot] + ' · rang ' + AG.RANGS[o.rang] }),
        O.lignes(o).map(function (t) { return el('span', { style: 'font-size:14.5px', text: t }); }),
        el('span', { class: 'doux', style: 'font-size:14px', text: 'Ajouté à ton coffre.' })));
  };

  // ---------- combat
  function jouerCombat(o) {
    if (AG.combatUI && typeof AG.combatUI.jouer === 'function') { AG.combatUI.jouer(o); return; }
    // repli sans visionneuse : simulation directe et résultat dans une modale
    var g = o.graine || U.graine(), res = AG.combat.simuler(o.a, o.b, g), fin = o.surFin(res, g), gagne = res.vainqueur === 'a';
    ui.modale({
      titre: gagne ? 'Victoire' : 'Défaite', fermable: false,
      corps: [el('span', { class: 'doux', text: o.titre + ' : combat de ' + U.dec(res.duree, 1) + ' secondes.' }), fin.lignes],
      actions: fin.actions.map(function (a) { return { texte: a.texte, style: a.style, surClic: a.surClic }; })
    });
  }
  function combattre(p, et) {
    if (R.dort(p)) {
      ui.modale({ titre: p.nom + ' dort', corps: 'Pas de combat pendant le repos. Réveille-' + (p.sexe === 'f' ? 'la' : 'le') + ' d\'abord, ou attends la fin de la nuit.', actions: [{ texte: 'Plus tard', style: 'fer' }, { texte: 'Voir le repos', surClic: function () { AG.aller('repos'); } }] });
      return;
    }
    if (!R.peutAgir(p, AG.COUT_COMBAT)) {
      ui.modale({ titre: 'Pas assez d\'énergie', corps: 'Un combat coûte ' + AG.COUT_COMBAT + ' énergie et ' + p.nom + ' n\'en a que ' + Math.floor(p.energie) + '. ' + AG.valeurs.phraseEnergie() , actions: [{ texte: 'Plus tard', style: 'fer' }, { texte: 'Aller se reposer', surClic: function () { AG.aller('repos'); } }] });
      return;
    }
    var bl = R.blocageEtage(p, et.n);
    if (bl) {
      ui.toast(/^Rang/.test(bl) ? bl + ' pour l\'étage ' + et.n + ' : passe l\'épreuve de rang.' : bl + ' : vaincs d\'abord l\'étage ' + (p.tour.max + 1) + '.');
      return;
    }
    if (!R.depenser(p, AG.COUT_COMBAT)) return;
    AG.sauver();
    jouerCombat({
      titre: 'Tour, étage ' + et.n, a: R.combattant(p), b: et.combattant, spriteA: AG.sprite(p), spriteB: et.sprite, teinteB: et.teinte, decor: 'combat', ambiance: AG.decors.deEtage(et.n), musique: et.boss ? 'boss' : 'combat', replique: et.boss && et.n <= T.MAX ? B.SECTIONS[et.n / 10 - 1].avant : null,
      surFin: function (resultat, graine) { return bilan(p, et, R.finEtage(p, et, resultat, graine)); }
    });
  }
  /** Étoiles de l'étage après un combat gagné : celles qui viennent de tomber, et ce qu'il reste à faire. */
  function etoilesDuCombat(p, et, x) {
    var m = x.masque, reste = [];
    if (!(m & 2)) reste.push('garder la moitié de ta vie'); if (!(m & 4)) reste.push('gagner en ' + B.duree(et.n, p.cls) + ' secondes');
    return el('div', { class: 'et' }, ui.etoiles(m, 30, x.nouvelles), el('span', { class: 'doux', text: reste.length ? 'Il te reste à ' + reste.join(' et ') + '.' : x.nouvelles ? 'Les trois étoiles sont à toi.' : 'Trois étoiles.' }));
  }
  /** Fin de chapitre : les mots du boss vaincu, puis l'arrivée dans la section suivante. s : nombre de chapitres finis. */
  function chapitre(p, s) {
    var suite = B.SECTIONS[s]; p.tour.lu = Math.max(p.tour.lu || 0, suite ? s + 1 : s); AG.sauver();
    return el('div', { class: 'rec' }, el('span', { style: 'font-style:italic', text: B.SECTIONS[s - 1].apres }),
      suite ? el('b', { class: 'gotique', style: 'font-size:20px', text: 'Chapitre ' + (s + 1) + ' : ' + T.etage(s * 10 + 1).section }) : null, el('span', { text: suite ? suite.recit : B.EPILOGUE }));
  }
  function bilan(p, et, fin) {
    var l = [], actions = [], suivant = et.n + 1;
    if (fin.gagne) {
      l.push(el('b', { style: 'font-size:17px', text: fin.premiere ? 'Étage ' + et.n + ' vaincu pour la première fois.' : 'Étage ' + et.n + ' vaincu de nouveau.' }));
      l.push(el('div', { class: 'ligne entre' }, el('span', { text: fin.premiere ? 'Récompense' : fin.jour ? 'Récompense (étage du jour)' : 'Récompense (' + Math.max(1, Math.round((fin.mult || 0.25) * 100)) + ' %, déjà vaincu)' }), ui.prix(fin.or)));
      if (fin.etoiles) l.splice(1, 0, etoilesDuCombat(p, et, fin.etoiles));
      if (fin.objet) l.push(ui.objetGagne(fin.objet)); else l.push(el('span', { class: 'doux', text: 'Pas de butin cette fois.' }));
      if (fin.debloque) l.push(el('div', { class: 'ligne', style: 'gap:8px;color:#1C6A3E;font-weight:800' }, ui.icone(fin.debloque.icone || 'etoile', 22), el('span', { text: 'Compétence débloquée : ' + fin.debloque.nom })));
      if (fin.premiere && et.boss && et.n <= T.MAX) l.push(chapitre(p, et.n / 10));
      if (fin.premiere && R.blocageEtage(p, suivant) == null && !T.etage(suivant).boss && R.peutAgir(p, AG.COUT_COMBAT) && !(AG.guide && AG.guide.cible && AG.guide.cible())) {
        // enchaîner sans repasser par la tour ; un boss se prépare : son conseil se lit d'abord
        l.push(el('span', { class: 'doux', text: 'Énergie : ' + Math.floor(p.energie) + ', de quoi mener ' + Math.floor(p.energie / AG.COUT_COMBAT) + (p.energie >= 2 * AG.COUT_COMBAT ? ' combats' : ' combat') + ' de plus.' }));
        actions.push({ texte: 'Combattre l\'étage ' + suivant, surClic: ui.garde(function () { AG.aller('tour', { choix: suivant }, { racine: true }); combattre(p, T.etage(suivant)); }) });
      } else if (R.blocageEtage(p, suivant) == null) actions.push({ texte: 'Étage suivant', surClic: function () { AG.aller('tour', { choix: suivant }, { racine: true }); } });
      else if (rangManque(p, suivant)) l.push(el('span', { class: 'doux', text: 'L\'étage ' + suivant + ' demande le rang ' + AG.RANGS[T.rangRequis(suivant)] + '.' }));
    } else {
      l.push(el('b', { style: 'font-size:17px', text: p.nom + ' est tombé' + (p.sexe === 'f' ? 'e' : '') + ' à l\'étage ' + et.n + '.' }));
      l.push(el('div', { class: 'col', style: 'gap:2px' }, el('b', { style: 'color:var(--rouge2)', text: 'Conseil' }), el('span', { text: et.conseil })));
      actions.push({
        texte: 'Régler mes timers', surClic: function () { AG.aller('tour', { choix: et.n }, { racine: true }); AG.aller('competences'); }
      });
    }
    actions.push({ texte: 'Retour à la tour', style: 'fer', surClic: function () { AG.aller('tour', fin.gagne && fin.premiere ? null : { choix: et.n }, { racine: true }); } });
    return { lignes: [el('div', { class: 'tr-bilan' }, l)], actions: actions };
  }

  // ---------- écran
  AG.ecran('tour', {
    nav: 'tour',
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      if (!L.pret) { L.pret = true; L.choix = (prm && prm.choix) || null; L.nb = 3; }
      var n0 = p.tour.max + 1, choix = L.choix;
      if (!choix || choix > n0 || choix < 1) choix = n0;
      var e0 = T.etage(n0), et = T.etage(choix);
      var page = el('div', { class: 'tr-page' });
      page.appendChild(el('header', { class: 'tr-tete' },
        el('div', { class: 'col', style: 'gap:0' },
          el('h1', { class: 'titre', text: 'La Tour' }),
          el('span', { class: 'tr-sous' }, ui.terme('étage', 'Étage'), n0 <= T.MAX ? ' ' + n0 + ' sur ' + T.MAX : ' ' + n0 + ', tour sans fin'),
          n0 <= T.MAX ? el('button', { type: 'button', class: 'vide tr-sect', 'data-multiligne': '1', 'aria-label': 'Lire le chapitre : ' + e0.section, on: { click: function () { AG.son.jouer('page'); B.recit(p, Math.floor((n0 - 1) / 10)); } } },
            ui.icone('livre', 17, '#E9D3A0'), el('span', { text: e0.section }), B.nonLu(p) ? el('span', { class: 'tr-lueur', 'aria-label': 'à lire' }) : null) : el('span', { class: 'tr-sect', text: e0.section })),
        el('div', { class: 'col tr-energie', style: 'align-items:flex-end;gap:6px' },
          el('div', { class: 'ligne', style: 'gap:6px' },
            p.tour.max > 0 ? el('button', { type: 'button', class: 'vide pastille-bouton tr-bt', 'aria-label': 'Bestiaire, ' + B.total(p) + ' étoiles', on: { click: function () { AG.son.jouer('clic'); AG.aller('bestiaire', B.aRecevoir(p) ? null : { section: Math.floor((choix - 1) / 10) }); } } }, ui.icone('etoile', 18, '#FFD469'), el('span', { text: B.total(p) }), B.aRecevoir(p) ? el('span', { class: 'tr-lueur', 'aria-label': 'récompense à recevoir' }) : null) : null,
            el('div', { class: 'pastille-or', title: 'Énergie' }, el('img', { src: AG.img.stat('energie'), alt: 'Énergie', width: 28, height: 28 }), el('span', { text: Math.floor(p.energie) }))),
          PF.ouvert(p) ? el('button', { type: 'button', class: 'vide pastille-bouton', on: { click: function () { AG.son.jouer('clic'); AG.aller('profondeurs'); } } }, ui.icone('descente', 20, '#FFD469'), el('span', { text: 'Profondeurs' }), PF.run(p) || PF.recompensee(p) ? el('span', { class: 'tr-lueur', 'aria-label': PF.run(p) ? 'descente en cours' : 'descente du jour disponible' }) : null) : null)));
      AG.ajouter(page, ui.avisSommeil(p));
      if (AG.guide && AG.guide.bandeau) AG.ajouter(page, AG.guide.bandeau('tour'));
      page.appendChild(colonne(p, n0, choix));
      page.appendChild(fiche(p, et));
      page.appendChild(barreAction(p, et));
      v.appendChild(page);
    },
    quitter: function () { L.pret = false; L.choix = null; }
  });
})();
