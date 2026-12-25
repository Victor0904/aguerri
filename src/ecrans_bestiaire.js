/* Aguerri — écran du bestiaire : dix chapitres (un par section de la tour), leur récit, leurs dix adversaires, leurs étoiles et leurs récompenses.
   Expose aussi ui.etoiles (rangée de trois étoiles) et AG.bestiaire.recit(s) (le chapitre dans une fenêtre). Règles et textes : bestiaire.js. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, T = AG.tour, B = AG.bestiaire;

  var CSS = [
    '.et-rang{display:inline-flex;align-items:center;gap:1px;flex-shrink:0;vertical-align:middle}',
    '.et-rang svg{display:block;flex-shrink:0}',
    '.et-rang .neuve{animation:et-pose .5s cubic-bezier(.2,1.5,.4,1) both}',
    '@keyframes et-pose{0%{transform:scale(2.4) rotate(-40deg);opacity:0}55%{opacity:1}100%{transform:none;opacity:1}}',
    '.bt-page{flex:1 0 auto;display:flex;flex-direction:column;background:linear-gradient(180deg,#17121C,#120E17);padding-bottom:28px}',
    '.bt-scene{position:relative;flex-shrink:0;overflow:hidden;height:216px;background:#0d0a10}',
    '.bt-fond{position:absolute;inset:-14px;background-size:cover;background-position:center 40%}',
    '.bt-scene .bas{position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(0deg,#17121C 4%,rgba(23,18,28,.72) 45%,rgba(23,18,28,0));pointer-events:none}',
    '.bt-scene .haut{position:absolute;left:0;right:0;top:0;padding:18px 16px 0;display:flex;align-items:center;gap:10px}',
    '.bt-scene .haut .titre{font-size:30px;flex:1 1 auto;min-width:0}',
    '.bt-chap{position:absolute;left:8px;right:8px;bottom:8px;display:flex;align-items:center;gap:6px}',
    '.bt-chap .txt{flex:1 1 auto;min-width:0;text-align:center;display:flex;flex-direction:column;gap:0;text-shadow:0 1px 4px #000}',
    '.bt-chap .txt small{font-size:14px;font-weight:700;color:#E9D3A0}',
    '.bt-chap .txt b{font-family:var(--f-titre);font-weight:800;font-size:25px;line-height:1.1;color:#FFE9B0}',
    '.bt-chap .fer{width:46px;height:46px;min-width:46px;padding:0;display:flex;align-items:center;justify-content:center}',
    '.bt-chap .fer[disabled]{opacity:.35}',
    '.bt-corps{display:flex;flex-direction:column;gap:14px;padding:12px 16px 0}',
    '.bt-recit{padding:12px 14px 14px;font-size:15.5px;line-height:1.42}',
    '.bt-recit p{margin:0}.bt-recit p+p{margin-top:8px}',
    '.bt-recit p:first-child::first-letter{font-family:var(--f-titre);font-weight:800;font-size:44px;line-height:.82;float:left;padding:3px 4px 0 0;color:#8E2418}',
    '.bt-recit .dit{font-style:italic}',
    '.bt-pal{padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px}',
    '.bt-pal .l{display:flex;align-items:center;gap:10px;min-height:46px}',
    '.bt-pal .l .g{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;font-size:14.5px;line-height:1.25}',
    '.bt-piste{position:relative;margin:2px 0 4px}',
    '.bt-piste .r{position:absolute;top:-3px;width:3px;height:20px;border-radius:2px;background:#FFF0B8;box-shadow:0 0 0 1px #3D2404}',
    '.bt-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.bt-carte{display:flex;align-items:center;gap:8px;min-height:74px;padding:6px 8px;text-align:left;color:var(--ivoire);font-family:inherit;border-radius:8px;border:1px solid #1B1622;background:repeating-linear-gradient(90deg,rgba(0,0,0,.16) 0 2px,rgba(0,0,0,0) 2px 58px),linear-gradient(180deg,#5E5469,#3C3346);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 4px 9px rgba(0,0,0,.45)}',
    '.bt-carte:active{transform:translateY(2px)}',
    '.bt-carte .tete{border-width:2px;border-color:var(--or2);flex-shrink:0}',
    '.bt-carte .n{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;align-items:flex-start}',
    '.bt-carte b{font-size:14px;line-height:1.14;font-weight:800;overflow-wrap:break-word;max-width:100%}',
    '.bt-carte small{font-size:12.5px;font-weight:700;color:#D9C59A}',
    '.bt-carte.boss{background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,rgba(0,0,0,0) 2px 58px),linear-gradient(180deg,#A93A28,#5E140D)}',
    '.bt-carte.inconnu{background:linear-gradient(180deg,#2E2735,#211B28);color:#B9A985}',
    '.bt-ombre{filter:brightness(0) opacity(.8)}',
    '.bt-sil{position:relative;width:50px;height:50px;flex-shrink:0;border-radius:50%;overflow:hidden;border:2px solid #57493A;background:radial-gradient(circle at 50% 30%,#8A7C93,#473C51)}',
    '.bt-sil img{position:absolute;left:50%;top:5px;height:128px;width:auto;max-width:none;transform:translateX(-50%);filter:brightness(0) opacity(.85)}',
    '.bt-fiche{position:relative;height:214px;margin:0 0 4px;border-radius:8px;overflow:hidden;background:#0d0a10;border:2px solid #3D2404}',
    '.bt-fiche .corps{position:absolute;left:50%;bottom:8px;height:192px;width:auto;transform:translateX(-50%);filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}',
    '.bt-fiche .sol{position:absolute;left:50%;bottom:2px;width:140px;height:22px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(0,0,0,.72),rgba(0,0,0,0))}',
    '.bt-cond{display:flex;flex-direction:column;gap:5px;font-size:14.5px}',
    '.bt-cond>div{display:flex;align-items:center;gap:8px;line-height:1.2}',
    '.hors-vue{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '@media (max-width:340px){.bt-carte{padding:6px;gap:6px}.bt-carte .tete,.bt-sil{width:42px!important;height:42px!important}.bt-carte b{font-size:13.5px}}',
    '@media (prefers-reduced-motion:reduce){.et-rang .neuve{animation:none}}'
  ].join('');
  (function () { if (document.getElementById('css-bt')) return; var s = document.createElement('style'); s.id = 'css-bt'; s.textContent = CSS; document.head.appendChild(s); })();

  // ---------- étoiles
  var TRACE = 'M12 1.8l3 6.5 7.1.9-5.2 4.9 1.3 7L12 17.7l-6.2 3.4 1.3-7L1.9 9.2 9 8.3z';
  /** Une étoile forgée : pleine (or battu) ou vide (empreinte gravée). */
  function etoile(pleine, taille) {
    return '<svg width="' + taille + '" height="' + taille + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      (pleine ? '<path d="' + TRACE + '" fill="#F2B632" stroke="#4A2A04" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 1.8l3 6.5 7.1.9L12 12z" fill="#FFE9A6"/><path d="M12 12l6.2 9.1-6.2-3.4-6.2 3.4z" fill="#B9790F" opacity=".75"/>'
        : '<path d="' + TRACE + '" fill="rgba(20,13,10,.5)" stroke="rgba(20,13,10,.55)" stroke-width="1.3" stroke-linejoin="round"/><path d="M5.9 20.6L12 17.3l6.2 3.4" fill="none" stroke="rgba(255,240,200,.35)" stroke-width="1"/>') + '</svg>';
  }
  /** Rangée de trois étoiles. m : masque (bit 1 vaincre, 2 vie, 4 vite) ; nouvelles : masque des étoiles qui se posent à l'instant. */
  ui.etoiles = function (m, taille, nouvelles) {
    var n = B.nombre(m), r = el('span', { class: 'et-rang', role: 'img', 'aria-label': n + (n > 1 ? ' étoiles' : ' étoile') + ' sur 3' }), i, rang = 0;
    for (i = 0; i < 3; i++) (function (i) {
      var a = !!(m >> i & 1), neuf = a && (nouvelles >> i & 1), s = el('span', { class: neuf ? 'neuve' : null, html: etoile(a, taille || 18), style: 'display:inline-flex' + (neuf ? ';animation-delay:' + (0.25 + 0.22 * rang++) + 's' : '') });
      r.appendChild(s);
    })(i);
    return r;
  };
  /** Les trois conditions de l'étage n, cochées selon le masque. */
  ui.conditionsEtoiles = function (n, m, cls) {
    var t = ['Vaincre l\'adversaire', 'Garder au moins la moitié de ta vie', 'Gagner en ' + B.duree(n, cls) + ' secondes au plus'];
    return el('div', { class: 'bt-cond' }, t.map(function (x, i) {
      var a = !!(m >> i & 1); return el('div', { style: a ? 'font-weight:700' : '' }, el('span', { html: etoile(a, 20), style: 'display:inline-flex;flex-shrink:0' }), el('span', { text: x }), a ? el('span', { class: 'hors-vue', text: ' : obtenue' }) : null);
    }));
  };

  // ---------- récit
  function atteinte(p, s) { return (p.tour.max || 0) >= s * 10; }
  function finie(p, s) { return (p.tour.max || 0) >= s * 10 + 10; }
  /** Paragraphes du chapitre s : l'arrivée, puis ce que laisse le maître des lieux une fois vaincu. */
  function texte(p, s) {
    var x = B.SECTIONS[s], l = [el('p', { text: x.recit })];
    if (finie(p, s)) l.push(el('p', { class: 'dit', text: x.apres }));
    if (s === 9 && finie(p, 9)) l.push(el('p', { text: B.EPILOGUE }));
    return l;
  }
  /** Ouvre le chapitre dans une fenêtre et le marque comme lu. */
  B.recit = function (p, s) {
    if (!(p.tour.lu >= s + 1)) { p.tour.lu = s + 1; AG.sauver(); }
    ui.modale({ titre: T.etage(s * 10 + 1).section, corps: el('div', { class: 'bt-recit', style: 'padding:0' }, texte(p, s)), surFermer: function () { AG.rafraichir(); }, actions: [{ texte: 'Fermer', style: 'fer' }, { texte: 'Bestiaire', surClic: function () { AG.aller('bestiaire', { section: s }); } }] });
  };
  B.nonLu = function (p) { var s = Math.floor((p.tour.max || 0) / 10); return s < 10 && !(p.tour.lu >= s + 1); };

  // ---------- fiche d'un adversaire
  function fiche(p, n) {
    var et = T.etage(n), s = Math.floor((n - 1) / 10), m = B.etoiles(p, n), v = B.victoires(p, n), connu = v > 0, ouvert = n <= (p.tour.max || 0) + 1;
    var scene = el('div', { class: 'bt-fiche' }, AG.decors.calques(AG.decors.deEtage(n), 'bt-fond').slice(0, 2), el('div', { class: 'sol' }),
      el('img', { class: 'corps' + (connu ? '' : ' bt-ombre'), src: AG.img.corps(et.sprite), alt: '', style: connu && et.teinte ? 'filter:' + et.teinte : '' }));
    var corps = [scene, el('span', { class: 'doux', style: 'font-size:14.5px;font-weight:700', text: 'Étage ' + n + ' · ' + AG.CLASSES[et.combattant.cls].nom + (et.boss ? ' · Boss' : '') + (v ? ' · vaincu ' + U.fmt(v) + ' fois' : '') })];
    if (connu) corps.push(el('span', { style: 'font-style:italic;font-size:15.5px;line-height:1.35', text: B.lore(n) }), el('span', { style: 'font-size:14.5px;line-height:1.3', text: et.conseil }), ui.conditionsEtoiles(n, m, p.cls));
    else corps.push(el('span', { text: ouvert ? 'C\'est ton prochain adversaire. Son portrait s\'écrira ici quand tu l\'auras vaincu.' : 'On ne sait encore rien de cette ombre. Monte jusqu\'à l\'étage ' + n + ' pour la rencontrer.' }));
    ui.modale({ titre: connu ? et.nom : 'Inconnu', corps: corps, actions: [{ texte: 'Fermer', style: 'fer' }].concat(ouvert ? [{ texte: 'Voir l\'étage', surClic: function () { AG.aller('tour', { choix: n }, { racine: true }); } }] : []) });
  }
  function carte(p, n) {
    var et = T.etage(n), connu = B.connu(p, n), m = B.etoiles(p, n);
    return el('button', { type: 'button', class: 'bt-carte' + (connu ? (et.boss ? ' boss' : '') : ' inconnu'), 'data-multiligne': '1', 'aria-label': connu ? et.nom + ', étage ' + n + ', ' + B.nombre(m) + (B.nombre(m) > 1 ? ' étoiles' : ' étoile') + ' sur 3' : 'Étage ' + n + ', adversaire inconnu', on: { click: function () { AG.son.jouer('clic'); fiche(p, n); } } },
      connu ? ui.portrait(et.sprite, 50, { alt: '', style: et.teinte ? 'filter:' + et.teinte : '' }) : el('span', { class: 'bt-sil' }, el('img', { src: AG.img.corps(et.sprite), alt: '', loading: 'lazy' })),
      el('span', { class: 'n' }, el('small', { text: 'Étage ' + n }), el('b', { text: connu ? et.nom : et.boss ? 'Boss inconnu' : 'Inconnu' }), connu ? ui.etoiles(m, 16) : null));
  }

  // ---------- paliers d'étoiles
  function annonce(r) {
    var l = [el('div', { class: 'ligne', style: 'gap:14px;flex-wrap:wrap' }, ui.prix(r.or), r.fragments ? el('b', { text: U.fmt(r.fragments) + ' fragments' }) : null)];
    if (r.objet) l.push(el('div', { class: 'tr-bilan' }, ui.objetGagne(r.objet)));
    AG.son.jouer('niveau'); ui.modale({ titre: 'Récompense', corps: l, actions: [{ texte: 'Continuer', surClic: function () {} }] });
  }
  function paliers(p, s) {
    var n = B.section(p, s);
    return el('section', { class: 'parch bt-pal', 'aria-label': 'Étoiles du chapitre' },
      el('div', { class: 'ligne entre' }, el('b', { class: 'gotique', style: 'font-size:21px', text: 'Étoiles du chapitre' }), el('b', { style: 'font-size:16px;white-space:nowrap', text: n + ' sur 30' })),
      el('div', { class: 'bt-piste' }, ui.jauge(n, 30, 'doree'), el('span', { class: 'r', style: 'left:50%' })),
      B.PALIERS.map(function (but, i) {
        var r = B.recompense(s, i), e = B.palier(p, s, i);
        return el('div', { class: 'l' }, el('span', { html: etoile(e !== 'attente', 30), style: 'display:inline-flex;flex-shrink:0' }),
          el('span', { class: 'g' }, el('b', { text: but + ' étoiles' }), el('span', { class: 'doux', text: U.fmt(r.or) + ' pièces d\'or' + (r.fragments ? ' et ' + U.fmt(r.fragments) + ' fragments' : ' et un objet épique ou mieux') })),
          e === 'pret' ? ui.bouton('Recevoir', { petit: true, classe: 'h44', surClic: function () { var x = B.recevoir(p, s, i); if (!x) return; AG.rafraichir(); annonce(x); } })
            : el('span', { class: 'etiquette', style: e === 'recu' ? 'background:#1C6A3E;color:#fff' : 'background:rgba(90,58,22,.2);color:var(--encre)', text: e === 'recu' ? 'Reçu' : 'Encore ' + (but - n) }));
      }));
  }

  // ---------- écran
  var L = { sec: null };
  AG.ecran('bestiaire', {
    nav: 'tour',
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      if (L.sec == null) {
        L.sec = prm && prm.section >= 0 ? Math.min(9, prm.section) : Math.min(9, Math.floor((p.tour.max || 0) / 10));
        if (!(prm && prm.section >= 0)) for (var k = 0; k < 10; k++) if (B.palier(p, k, 0) === 'pret' || B.palier(p, k, 1) === 'pret') { L.sec = k; break; }
      }
      var s = L.sec, ok = atteinte(p, s), i, cartes = [];
      if (ok && !(p.tour.lu >= s + 1)) { p.tour.lu = s + 1; AG.sauver(); }
      function vers(d, nom) { var x = s + d; return el('button', { type: 'button', class: 'fer', 'aria-label': nom, disabled: x < 0 || x > 9, on: { click: function () { AG.son.jouer('page'); L.sec = x; AG.rafraichir(); } } }, ui.icone(d < 0 ? 'retour' : 'fleche', 22)); }
      var retour = el('button', { type: 'button', class: 'fer retour', 'aria-label': 'Retour', on: { click: function () { AG.son.jouer('clic'); AG.retour(); } } }, ui.icone('retour', 20));
      for (i = 1; i <= 10; i++) cartes.push(carte(p, s * 10 + i));
      v.appendChild(el('div', { class: 'bt-page' },
        el('div', { class: 'bt-scene' }, AG.decors.calques(AG.decors.deEtage(s * 10 + 1), 'bt-fond').slice(0, 2), el('div', { class: 'bas', 'aria-hidden': 'true' }),
          el('header', { class: 'haut' }, retour, el('h1', { class: 'titre', text: 'Bestiaire' }), el('span', { class: 'pastille-or', title: 'Étoiles' }, el('span', { html: etoile(true, 24), style: 'display:inline-flex' }), el('span', { text: B.total(p) + ' / 300' }))),
          el('div', { class: 'bt-chap' }, vers(-1, 'Chapitre précédent'), el('div', { class: 'txt' }, el('small', { text: 'Chapitre ' + (s + 1) + ' sur 10 · étages ' + (s * 10 + 1) + ' à ' + (s * 10 + 10) }), el('b', { text: T.etage(s * 10 + 1).section })), vers(1, 'Chapitre suivant'))),
        el('div', { class: 'bt-corps' },
          el('section', { class: 'parch bt-recit', 'aria-label': 'Récit' }, ok ? texte(p, s) : el('span', { class: 'doux', text: 'La page est encore blanche. Elle s\'écrira quand tu auras vaincu l\'étage ' + s * 10 + '.' })),
          paliers(p, s),
          el('div', { class: 'ligne entre', style: 'align-items:baseline' }, el('h2', { class: 'titre t3', style: 'margin:0', text: 'Adversaires' }), el('span', { style: 'font-size:14.5px;font-weight:700', text: B.connus(p) + ' connus sur ' + T.MAX })),
          el('div', { class: 'bt-grille' }, cartes))));
    },
    quitter: function () { L.sec = null; }
  });
})();
