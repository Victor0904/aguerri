/* Aguerri — écran des Profondeurs : seuil, portes, bénédictions, feu de camp, autel, colporteur et bilan. Les règles sont dans profondeurs.js.
 * Matières : pierre noyée (sarcelle éteinte), bronze, cire à cacheter ; une seule lumière chaude, celle de la lanterne ou du feu. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles, D = AG.profondeurs;

  var CSS = [
    '.gf-page{flex:1 0 auto;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(12,22,24,0) 0,#121C1F 300px,#0E1518 100%)}',
    '.gf-scene{position:relative;flex-shrink:0;overflow:hidden;background:#0B1214}',
    '.gf-fond{position:absolute;inset:-14px;background-size:cover;background-position:center 40%}',
    '.gf-scene .bas{position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(0deg,#121C1F,rgba(18,28,31,0));pointer-events:none}',
    '.gf-tete{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;gap:10px;padding:14px 16px 26px;background:linear-gradient(180deg,rgba(8,14,16,.88),rgba(8,14,16,0))}',
    '.gf-tete .titre{font-size:32px}',
    '.gf-sous{font-size:14.5px;font-weight:700;text-shadow:0 1px 3px #000}',
    '.gf-heros{position:absolute;left:50%;bottom:7%;height:66%;transform:translateX(-50%);filter:drop-shadow(0 8px 6px rgba(0,0,0,.65))}',
    '.gf-ombre{position:absolute;left:50%;bottom:5%;width:112px;height:16px;transform:translateX(-50%);border-radius:50%;background:rgba(0,0,0,.6);filter:blur(4px)}',
    // chemin jusqu'au gardien
    '.gf-piste{position:absolute;left:16px;right:16px;bottom:8px;display:flex;align-items:center}',
    '.gf-piste i{flex:1 1 0;height:4px;background:#2C3B3E;border-top:1px solid #0A1012}',
    '.gf-piste i.fait{background:linear-gradient(180deg,#FFD98C,#C98A2E)}',
    '.gf-pas{display:flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 4px;border-radius:13px;background:linear-gradient(180deg,#4B5E60,#27363A);border:2px solid #0A1012;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 3px 6px rgba(0,0,0,.6);font-size:13px;font-weight:800;color:#C6D2D0}',
    '.gf-pas.fait{background:linear-gradient(180deg,#E9B65A,#8E5C18);color:#2A1804}',
    '.gf-pas.ici{background:linear-gradient(180deg,#FFF0B8,#E3A236);color:#2A1804;box-shadow:0 0 0 2px #FFD469,0 0 14px rgba(255,180,80,.8)}',
    '.gf-pas.gard{border-radius:6px;background:linear-gradient(180deg,#B5503A,#6A1C12);color:#FFE9D0}',
    '.gf-vie{margin:10px 16px 0;padding:8px 12px 8px 8px}',
    // portes
    '.gf-portes{display:grid;gap:10px;padding:12px 16px 0;align-items:start}',
    '.gf-porte{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;padding:0 0 2px;background:none;border:none;color:var(--ivoire);text-align:center}',
    '.gf-arche{position:relative;display:block;width:100%;height:148px;padding:7px 7px 0;border-radius:64px 64px 5px 5px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 2px,rgba(0,0,0,0) 2px 21px),linear-gradient(100deg,#6B7C7B,#46565A 45%,#2B383C);border:2px solid #0A1012;border-bottom:none;box-shadow:inset 0 2px 0 rgba(255,255,255,.22),0 8px 16px rgba(0,0,0,.55)}',
    '.gf-dedans{position:relative;display:block;width:100%;height:100%;overflow:hidden;border-radius:56px 56px 0 0;background:radial-gradient(75% 60% at 50% 68%,rgba(255,172,84,.42),rgba(255,172,84,0)),linear-gradient(180deg,#0B1315,#16262A 70%,#22363A);box-shadow:inset 0 8px 16px rgba(0,0,0,.85),inset 0 0 0 2px #0A1012}',
    '.gf-dedans img{position:absolute;left:50%;top:9%;height:176%;max-width:none;transform:translateX(-50%)}',
    '.gf-dedans svg{position:absolute;left:0;top:0;width:100%;height:100%}',
    '.gf-seuil{display:block;width:calc(100% + 8px);height:11px;margin-top:-6px;border-radius:3px;background:linear-gradient(180deg,#78898A,#36464A);border:2px solid #0A1012;box-shadow:0 7px 10px rgba(0,0,0,.6)}',
    '.gf-porte b{font-size:15px;line-height:1.1;overflow-wrap:anywhere}',
    '.gf-porte small{font-size:12.5px;font-weight:700;color:#B9C8C6;line-height:1.1}',
    '.gf-porte[aria-checked=true] .gf-arche{border-color:#FFD469;box-shadow:inset 0 2px 0 rgba(255,255,255,.3),0 0 0 2px #0A1012,0 0 20px rgba(255,186,90,.6)}',
    '.gf-porte[aria-checked=true] .gf-seuil{border-color:#FFD469}',
    '.gf-porte[aria-checked=true] b{color:var(--or)}',
    '.gf-porte.elite .gf-arche{background:repeating-linear-gradient(0deg,rgba(0,0,0,.24) 0 2px,rgba(0,0,0,0) 2px 21px),linear-gradient(100deg,#A0634C,#6E3426 45%,#3E1A13)}',
    '.gf-portes.seule{grid-template-columns:minmax(0,230px)!important;justify-content:center}',
    '.gf-portes.seule .gf-arche{height:176px;border-radius:112px 112px 6px 6px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.24) 0 2px,rgba(0,0,0,0) 2px 21px),linear-gradient(100deg,#A0634C,#6E3426 45%,#3E1A13)}',
    '.gf-portes.seule .gf-dedans{border-radius:104px 104px 0 0}',
    '.gf-portes.seule b{font-size:19px}',
    '@media (max-height:700px){.gf-arche{height:118px}.gf-portes.seule .gf-arche{height:150px}}',
    '.gf-fiche{margin:12px 16px 0;padding:10px 12px 12px;display:flex;flex-direction:column;gap:7px}',
    '.gf-chips{display:flex;flex-wrap:wrap;gap:6px}',
    '.gf-chip{display:inline-flex;align-items:center;gap:5px;border-radius:6px;padding:3px 9px;font-size:14px;font-weight:700;line-height:1.2;border:1.5px solid rgba(90,58,22,.55);background:rgba(90,58,22,.12);color:var(--encre)}',
    '.gf-chip.rouge{border-color:#8E2418;color:#7C1D12;background:rgba(142,36,24,.1)}',
    // cartes à choisir
    '.gf-liste{display:flex;flex-direction:column;gap:10px;padding:12px 16px 0}',
    '.gf-carte{display:flex;align-items:center;gap:12px;width:100%;padding:9px 12px 10px 9px;text-align:left;color:var(--encre);font-size:15px;line-height:1.25}',
    '.gf-carte .t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}',
    '.gf-carte .n{font-family:var(--f-titre);font-weight:800;font-size:22px;line-height:1.05}',
    '.gf-carte .m{font-size:13.5px;font-weight:700}',
    '.gf-carte[aria-checked=true]{box-shadow:0 0 0 3px #FFD469,0 0 22px rgba(255,186,90,.6),inset 0 0 20px rgba(120,66,16,.4)}',
    '.gf-carte:disabled{filter:grayscale(.5) brightness(.8)}',
    '.gf-don{color:#1C6A3E;font-weight:800}.gf-prix{color:#8E2418;font-weight:800}',
    '.gf-sceaux{display:flex;flex-wrap:wrap;gap:4px;align-items:center}',
    '.gf-rec{display:flex;align-items:flex-start;gap:10px;font-size:15px;line-height:1.28}',
    '.gf-rec svg{flex-shrink:0}',
    '.gf-page .tr-action{background:linear-gradient(rgba(14,21,24,0),rgba(14,21,24,.95) 24%)}',
    '.gf-info{font-size:14px;font-weight:700;text-align:center;text-shadow:0 1px 2px #000}',
    '.gf-entree{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:78px;padding:10px 14px;overflow:hidden;text-align:left;border-radius:10px;border:2px solid #0A1012;background:#0F191B;color:var(--ivoire);box-shadow:inset 0 0 0 1px rgba(150,176,172,.35),0 5px 12px rgba(0,0,0,.55)}',
    '.gf-entree .gf-fond{background-position:center 30%}',
    '.gf-entree .v{position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,14,16,.92) 34%,rgba(8,14,16,.25))}',
    '.gf-entree .x{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}',
    '.gf-entree .titre{font-size:23px}',
    '@keyframes gf-pose{0%{opacity:0;transform:translateY(16px)}100%{opacity:1;transform:none}}',
    '.gf-anim>*{animation:gf-pose .3s ease-out backwards}.gf-anim>*:nth-child(2){animation-delay:.07s}.gf-anim>*:nth-child(3){animation-delay:.14s}.gf-anim>*:nth-child(4){animation-delay:.2s}',
    '@media (prefers-reduced-motion:reduce){.gf-anim>*{animation:none}}'
  ].join('');
  (function () { if (document.getElementById('css-gf')) return; var s = document.createElement('style'); s.id = 'css-gf'; s.textContent = CSS; document.head.appendChild(s); })();

  // ---------- état local de la visite
  var L = { sel: null, phase: null };
  function relire() { AG.rafraichir(); }
  function pct(x) { return Math.round(x * 100) + ' %'; }
  function pluriel(n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); }
  var ROMAIN = ['', 'I', 'II', 'III', 'IV'];

  // =====================================================================
  //  Dessins : sceaux de cire et portes
  // =====================================================================
  var PICTO = { sang: 'goutte', acier: 'bouclier', tempete: 'eclair', astre: 'lune', braise: 'flamme' }, N = '#0F0C10', nid = 0;
  function svg(vb, html, attr) {
    var d = document.createElement('div'); d.innerHTML = '<svg viewBox="' + vb + '" focusable="false" ' + (attr || 'aria-hidden="true"') + '>' + html + '</svg>'; return d.firstChild;
  }
  /** Sceau de cire d'une famille : la couleur dit la famille, le liseré la rareté. */
  function sceau(fam, taille, rarete) {
    var f = D.FAMILLES[fam], q = rarete ? 'var(--qb' + D.RARETES[rarete].q + ')' : null;
    var s = svg('0 0 44 44', '<path d="M22 2.4c4 0 5.4 2.4 8.6 3.4 3.400 1 6.400.8 8 4s-.2 5.700.8 9c1 3.200 3.300 5 2.200 8.600s-4.400 4-6.200 6.800c-1.900 2.900-2 6-5.600 7.200-3.400 1.100-5-.9-8.400-.7-3.300.2-5.500 2.500-8.700.6s-2.900-4.900-5.300-7.300C5 31.600 2 30.600 2 27s2.600-4.800 3.200-8c.6-3.300-1.200-6.200 1-9s5.200-1.900 8-3.400S18.200 2.400 22 2.400z" fill="' + f.couleur + '" stroke="' + N + '" stroke-width="2.4"/>' +
      '<circle cx="22" cy="22" r="14" fill="#000" fill-opacity=".2" stroke="' + (q || 'rgba(255,255,255,.28)') + '" stroke-width="' + (q ? 2.6 : 1.6) + '"/><path d="M8 13c2-4 6-6.500 10-7" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<g transform="translate(12.2 12.200) scale(.82)" fill="#FBEBCB" stroke="none">' + (AG.competences.PICTOS[PICTO[fam]] || '') + '</g>');
    s.setAttribute('width', taille); s.setAttribute('height', taille); s.style.flexShrink = '0'; s.style.filter = 'drop-shadow(0 2px 2px rgba(0,0,0,.45))';
    return s;
  }
  function lueur(id, cx, cy, r, c) { return '<defs><radialGradient id="' + id + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".7"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + id + ')"/>'; }
  var SCENES = {
    repos: function (g) {
      return lueur(g, 50, 84, 52, '#FF9A3C') + '<ellipse cx="50" cy="116" rx="36" ry="7" fill="#000" opacity=".5"/>' +
        '<g stroke="' + N + '" stroke-width="3" stroke-linejoin="round"><path d="M50 40c5 14 20 20 20 40a20 20 0 0 1-40 0c0-9 5-14 9-19 0 7 3 10 6 11-1-13 0-22 5-32z" fill="#E8652A"/><path d="M51 62c3 8 10 12 10 22a11 11 0 0 1-22 0c0-5 2-8 5-11 1 3 2 4 4 5 0-6 1-11 3-16z" fill="#FFC44E" stroke="none"/><path d="M50 80c2 4 5 6 5 10a5.500 5.500 0 0 1-11 0c0-4 4-5 6-10z" fill="#FFF3C8" stroke="none"/>' +
        '<path d="M22 102l54-13 4 10-54 14z" fill="#6B452A"/><path d="M78 103L25 89l-4 10 53 15z" fill="#855632"/><path d="M27 94l44 12M31 105l44-11" stroke="#3A2416" stroke-width="2"/></g>' +
        '<g fill="#66777A" stroke="' + N + '" stroke-width="2.600"><ellipse cx="16" cy="113" rx="9" ry="6.500"/><ellipse cx="34" cy="118" rx="10" ry="6"/><ellipse cx="64" cy="118" rx="10" ry="6"/><ellipse cx="84" cy="113" rx="9" ry="6.500"/></g>';
    },
    tresor: function (g) {
      return lueur(g, 50, 74, 46, '#FFC552') + '<ellipse cx="50" cy="115" rx="42" ry="7" fill="#000" opacity=".5"/>' +
        '<g stroke="' + N + '" stroke-width="3" stroke-linejoin="round"><path d="M14 70c0-20 10-30 24-30h24c14 0 24 10 24 30z" fill="#7A4A28"/><path d="M20 78h60l-3-10c-8-6-14-2-20-6s-14 0-20 2-12 6-17 14z" fill="#F2B63A"/><circle cx="36" cy="70" r="6" fill="#FFD977"/><circle cx="56" cy="67" r="6" fill="#FFD977"/><circle cx="68" cy="72" r="5" fill="#E9A02C"/><path d="M14 78h72v34H14z" fill="#8E5830"/><path d="M14 78h72v8H14z" fill="#5E3A1E"/><path d="M26 78v34M74 78v34" stroke="#C8963E" stroke-width="6"/><path d="M26 78v34M74 78v34M26 46v24M74 46v24" stroke="#8A5F1E" stroke-width="2"/><path d="M43 82h14v16l-7 5-7-5z" fill="#D9A236"/><circle cx="50" cy="90" r="2.600" fill="' + N + '" stroke="none"/></g>';
    },
    autel: function (g) {
      return lueur(g, 50, 60, 46, '#FFB25A') + '<ellipse cx="50" cy="116" rx="42" ry="6" fill="#000" opacity=".5"/>' +
        '<g stroke="' + N + '" stroke-width="3" stroke-linejoin="round"><path d="M22 86h56l5 28H17z" fill="#596A6D"/><path d="M12 74h76v13H12z" fill="#7D8F90"/><path d="M42 92h16l3 16H39z" fill="#A62B20" /><path d="M50 95l3 4-3 5-3-5z" fill="#E9B65A" stroke-width="1.600"/><path d="M34 60h32c0 9-6 14-16 14s-16-5-16-14z" fill="#B9822E"/><ellipse cx="50" cy="60" rx="16" ry="4" fill="#5E130C"/>' +
        '<path d="M16 50h10v24H16zM74 44h10v30H74z" fill="#EBDDBA"/><path d="M21 32c4 5 5 8 5 11a5 5 0 0 1-10 0c0-4 4-6 5-11zM79 26c4 5 5 8 5 11a5 5 0 0 1-10 0c0-4 4-6 5-11z" fill="#FFC44E" stroke-width="2.200"/></g><path d="M18 88l64 0" stroke="#fff" stroke-opacity=".2" stroke-width="2"/>';
    },
    colporteur: function (g) {
      return lueur(g, 76, 52, 40, '#FFC166') + '<ellipse cx="48" cy="116" rx="38" ry="7" fill="#000" opacity=".5"/>' +
        '<g stroke="' + N + '" stroke-width="3" stroke-linejoin="round"><path d="M24 52c0-16 10-24 23-24s23 8 23 24v58c0 3-2 4-5 4H29c-3 0-5-1-5-4z" fill="#7A5232"/><path d="M24 60h46v18c-14 8-32 8-46 0z" fill="#93683E"/><path d="M40 72h14v14H40z" fill="#C8963E"/><path d="M14 80h14v28H18c-3 0-4-2-4-5zM66 80h14v23c0 3-1 5-4 5H66z" fill="#5E3E26"/>' +
        '<rect x="16" y="20" width="62" height="15" rx="7.500" fill="#4F6E62"/><path d="M28 20v15M66 20v15" stroke="#C8963E" stroke-width="4"/><path d="M78 27h8v10" fill="none" stroke-width="3"/><path d="M78 40h16l-2 20H80z" fill="#FFCB73"/><path d="M76 60h20v5H76zM80 40l6-5 6 5z" fill="#55656A" stroke-width="2.400"/></g><path d="M30 46c2-8 8-11 14-11" stroke="#fff" stroke-opacity=".25" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
  };
  function adversaireDe(p, r, porte) { return porte.t === 'combat' || porte.t === 'elite' || porte.t === 'gardien' ? D.adversaire(p, r, porte) : null; }
  function dessinPorte(porte, adv) {
    if (adv) return el('img', { src: AG.img.corps(adv.sprite), alt: '', style: 'filter:' + (adv.teinte ? adv.teinte + ' ' : '') + 'saturate(.72) brightness(.94)' });
    return svg('0 0 100 124', SCENES[porte.t]('pfg' + (++nid)), 'aria-hidden="true" preserveAspectRatio="xMidYMax meet"');
  }

  // =====================================================================
  //  Morceaux communs
  // =====================================================================
  function scene(hauteur, contenu) {
    return el('div', { class: 'gf-scene', style: 'height:' + hauteur }, AG.decors.calques('profondeurs', 'gf-fond').slice(0, 2), el('div', { class: 'bas', 'aria-hidden': 'true' }), contenu);
  }
  function versTour() { AG.aller('tour', null, { racine: true }); }
  function tete(titre, sous, droite) {
    var b = el('button', { type: 'button', class: 'fer retour', 'aria-label': 'Retour à la tour', on: { click: function () { AG.son.jouer('clic'); versTour(); } } }, ui.icone('retour', 20));
    return el('header', { class: 'gf-tete' }, b, el('div', { class: 'grandir col', style: 'gap:0' }, el('h1', { class: 'titre', text: titre }), sous ? el('span', { class: 'gf-sous' }, sous) : null), droite || null);
  }
  function besace(r) {
    return el('div', { class: 'pastille-or', title: 'Ta besace' }, el('img', { src: AG.img.stat('or'), alt: 'Or de ta besace', width: 28, height: 28 }), el('span', { text: U.fmt(r.or) }));
  }
  /** Chemin des cinq profondeurs jusqu'au prochain gardien. */
  function piste(r) {
    var bas = Math.floor(r.prof / D.GARDIEN) * D.GARDIEN, l = [], i, n;
    for (i = 1; i <= D.GARDIEN; i++) {
      n = bas + i; if (i > 1) l.push(el('i', { class: n <= r.prof + 1 ? 'fait' : null }));
      l.push(el('span', { class: 'gf-pas' + (n <= r.prof ? ' fait' : n === r.prof + 1 ? ' ici' : i === D.GARDIEN ? ' gard' : ''), text: String(n) }));
    }
    return el('div', { class: 'gf-piste', role: 'img', 'aria-label': 'Prochaine profondeur : ' + (r.prof + 1) + '. Gardien à la profondeur ' + (bas + D.GARDIEN) }, l);
  }
  function vie(p, r) {
    return el('div', { class: 'bois ligne gf-vie' }, ui.portrait(AG.sprite(p), 44),
      el('div', { class: 'grandir col', style: 'gap:5px' },
        el('div', { class: 'ligne entre', style: 'font-size:15px' }, el('b', { text: p.nom }), el('b', { style: r.pv < 0.35 ? 'color:var(--erreur-sombre)' : '', text: Math.max(1, Math.round(r.pv * 100)) + ' % de vie' })),
        ui.jauge(r.pv, 1, r.pv < 0.35 ? 'rouge' : 'verte')));
  }
  function info(t) { return el('span', { class: 'gf-info', text: t }); }
  function barre(boutons, texte) { return el('div', { class: 'tr-action' }, el('div', { class: 'ligne' }, boutons), texte ? info(texte) : null); }

  /** Progression d'une famille vers sa prochaine résonance. */
  function resonance(fam, n) {
    var i = n >= D.PALIERS[1] ? 2 : n >= D.PALIERS[0] ? 1 : 0, f = D.FAMILLES[fam];
    if (i === 2) return { fait: true, court: f.nom + ' ' + n, texte: 'Résonances éveillées : ' + D.resonance(fam, 0) + ' ' + D.resonance(fam, 1) };
    return { fait: i > 0, court: f.nom + ' ' + n + ' sur ' + D.PALIERS[i], texte: (i ? 'Éveillée : ' + D.resonance(fam, 0) + ' ' : '') + 'À ' + D.PALIERS[i] + ' : ' + D.resonance(fam, i) };
  }
  function detailDons(b, m) {
    var dons = D.dons({ b: b, m: m }), l = [], fam = Object.keys(dons.fam).sort(function (x, y) { return dons.fam[y] - dons.fam[x]; });
    fam.forEach(function (f) {
      var re = resonance(f, dons.fam[f]);
      l.push(el('div', { class: 'gf-rec' }, sceau(f, 30), el('div', { class: 'col', style: 'gap:2px' }, el('b', { text: re.court }),
        Object.keys(b).filter(function (id) { return D.benediction(id) && D.benediction(id).famille === f; }).map(function (id) {
          var x = D.benediction(id, b[id]); return el('span', null, el('b', { class: 'nq q' + D.RARETES[x.rarete].q, text: x.nom + (x.max > 1 ? ' ' + ROMAIN[b[id]] : '') + '. ' }), x.texte);
        }), el('span', { class: 'doux', style: 'font-size:14px', text: re.texte }))));
    });
    Object.keys(m || {}).forEach(function (id) {
      var x = D.pacte(id); if (x) l.push(el('div', { class: 'gf-rec' }, ui.icone('fissure', 26, '#FF9E8A'), el('span', null, el('b', { text: 'Pacte, ' + x.nom + '. ' }), x.don + ' ' + x.prix)));
    });
    return l;
  }
  function nbDons(b) { var n = 0, k; for (k in b) n += b[k]; return n; }
  function rangee(b, m, taille) {
    var l = [];
    Object.keys(b).forEach(function (id) { var x = D.benediction(id); if (x) for (var i = 0; i < b[id]; i++) l.push(sceau(x.famille, taille || 24, x.rarete)); });
    Object.keys(m || {}).forEach(function () { l.push(ui.icone('fissure', 22, '#FF9E8A')); });
    return el('span', { class: 'gf-sceaux' }, l);
  }
  function sectionDons(r) {
    var n = nbDons(r.b), pactes = Object.keys(r.m).length;
    if (!n && !pactes) return el('p', { class: 'doux', style: 'margin:12px 16px 0;font-size:14.5px', text: 'Chaque combat gagné t\'offre une bénédiction. Trois de la même famille éveillent sa résonance.' });
    return el('div', { style: 'margin:12px 16px 0' }, ui.section('gf-dons', 'Tes bénédictions', el('div', { class: 'col', style: 'gap:12px' }, detailDons(r.b, r.m)), { matiere: 'bois', resume: rangee(r.b, r.m) }));
  }
  /** Carte à choisir (bouton radio). */
  function carte(id, gauche, contenu, o) {
    o = o || {};
    return el('button', { type: 'button', role: 'radio', class: 'parch gf-carte', 'data-multiligne': '1', 'data-choix': id, 'aria-checked': L.sel === id ? 'true' : 'false', disabled: !!o.desactive, on: { click: function () { AG.son.jouer('clic'); L.sel = id; relire(); } } }, gauche, el('span', { class: 't' }, contenu), o.droite || null);
  }
  function carteDon(r, id, o) {
    var niv = (r.b[id] || 0) + 1, x = D.benediction(id, niv), av = r.b[id] ? D.benediction(id, r.b[id]) : null, fam = D.dons(r).fam[x.famille] || 0, palier = D.PALIERS.indexOf(fam + 1);
    return carte((o && o.cle) || id, sceau(x.famille, 50, x.rarete), [
      el('span', { class: 'n nq q' + D.RARETES[x.rarete].q, text: x.nom + (x.max > 1 && (av || niv > 1) ? ' ' + ROMAIN[niv] : '') }),
      el('span', { class: 'm doux', text: D.FAMILLES[x.famille].nom + ' · ' + D.RARETES[x.rarete].nom + (av ? ' · renforce ta bénédiction' : '') }),
      el('span', { text: x.texte }),
      palier >= 0 ? el('span', { class: 'gf-don', style: 'font-size:14px', text: 'Éveille la résonance : ' + D.resonance(x.famille, palier) }) : null
    ], o);
  }

  // =====================================================================
  //  Phases
  // =====================================================================
  function combattre(p, r, i) {
    if (!ui.verrouiller(400)) return;   // le bouton prend la place de « Recevoir » : un double appui ne doit pas lancer le combat suivant
    if (R.dort(p)) { ui.toast(p.nom + ' dort : réveille-' + (p.sexe === 'f' ? 'la' : 'le') + ' d\'abord.'); return; }
    var c = D.preparer(p, i); if (!c) { relire(); return; }
    L.sel = null;
    AG.combatUI.jouer({
      titre: 'Profondeur ' + (r.prof + 1), a: c.a, b: c.b, graine: c.graine, spriteA: AG.sprite(p), spriteB: c.adv.sprite, teinteB: c.adv.teinte, decor: 'combat', ambiance: 'profondeurs', musique: c.adv.gardien ? 'boss' : 'combat',
      surFin: function (res) { return apresCombat(p, c, D.finCombat(p, c.porte, res)); }
    });
  }
  function apresCombat(p, c, f) {
    var l = [], r = D.run(p);
    if (f.gagne) {
      l.push(el('b', { style: 'font-size:17px', text: (c.adv.gardien ? 'Le gardien est tombé. ' : '') + 'Profondeur ' + r.prof + ' franchie.' }));
      l.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Dans ta besace' }), ui.prix(f.or)));
      if (f.objet) l.push(ui.objetGagne(f.objet));
      if (f.fragments) l.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Fragments de forge' }), el('b', { text: '+' + U.fmt(f.fragments) })));
      l.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Vie restante' }), el('b', { text: pct(r.pv) + ', dont +' + pct(f.soin) + ' après la victoire' })));
      if (f.record) l.push(el('b', { style: 'color:#1C6A3E', text: 'Nouveau record : profondeur ' + r.prof + '.' }));
      return { lignes: [el('div', { class: 'tr-bilan' }, l)], actions: [{ texte: r.ph === 'benir' ? 'Choisir une bénédiction' : 'Continuer la descente', surClic: function () { AG.aller('profondeurs', null, { racine: true }); } }] };
    }
    var b = f.fin;
    l.push(el('b', { style: 'font-size:17px', text: p.nom + ' tombe à la profondeur ' + (b.prof + 1) + '.' }));
    if (b.rec && b.besace) l.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Tu sauves la moitié de ta besace' }), ui.prix(b.or)));
    l.push(el('div', { class: 'col', style: 'gap:2px' }, el('b', { style: 'color:var(--rouge2)', text: 'Conseil' }), el('span', { text: conseilDe(c.adv) })));
    return { lignes: [el('div', { class: 'tr-bilan' }, l)], actions: [
      { texte: 'Voir le bilan', surClic: function () { AG.aller('profondeurs', { bilan: true }, { racine: true }); } },
      { texte: 'Retour à la tour', style: 'fer', surClic: versTour }] };
  }

  /** Ce qu'il faut savoir d'un écho. Le conseil d'un boss est réglé pour son étage : ici, on ne garde que son constat. */
  function conseilDe(a) { var c = a.gardien && AG.tour.conseilsDe(a.etage); return c && c.info ? c.info : AG.tour.etage(a.etage).conseil; }

  function phasePortes(p, r) {
    var portes = D.portes(r), i = typeof L.sel === 'number' && portes[L.sel] ? L.sel : 0, choisie = portes[i], advs = portes.map(function (x) { return adversaireDe(p, r, x); });
    var g = el('div', { class: 'gf-portes gf-anim' + (portes.length === 1 ? ' seule' : ''), role: 'radiogroup', 'aria-label': 'Choisis une porte', style: 'grid-template-columns:repeat(' + portes.length + ',minmax(0,1fr))' }, portes.map(function (x, k) {
      var a = advs[k], d = D.PORTES[x.t];
      return el('button', { type: 'button', role: 'radio', 'data-multiligne': '1', class: 'gf-porte ' + x.t, 'aria-checked': k === i ? 'true' : 'false', 'aria-label': d.nom + (a ? ' : ' + a.nom : ''), on: { click: function () { AG.son.jouer('clic'); L.sel = k; L.fixe = true; relire(); } } },
        el('span', { class: 'gf-arche' }, el('span', { class: 'gf-dedans' }, dessinPorte(x, a))), el('span', { class: 'gf-seuil', 'aria-hidden': 'true' }),
        el('b', { text: a ? a.nom : d.nom }), el('small', { text: a ? d.nom : x.t === 'repos' ? 'Se soigner' : x.t === 'tresor' ? 'Sans combat' : x.t === 'autel' ? 'Un pacte' : 'Acheter' }));
    }));
    if (L.fixe) g.classList.remove('gf-anim');
    var a = advs[i], d = D.PORTES[choisie.t], chips = [], or = D.orPorte(r, choisie.t);
    if (a) {
      if (a.affixe) chips.push(el('span', { class: 'gf-chip rouge', text: a.affixe.nom + ' : ' + a.affixe.texte }));
      if (r.rec) chips.push(el('span', { class: 'gf-chip' }, el('img', { src: AG.img.stat('or'), alt: '', width: 20, height: 20 }), el('span', { text: U.fmt(or) + ' pièces d\'or' })));
      chips.push(el('span', { class: 'gf-chip', text: choisie.t === 'gardien' ? 'Bénédiction rare ou épique' : choisie.t === 'elite' ? 'Meilleures bénédictions' : 'Une bénédiction' }));
      if (choisie.t === 'gardien' && r.rec) chips.push(el('span', { class: 'gf-chip', text: (r.prof + 1) % (2 * D.GARDIEN) === 0 ? 'Un objet garanti' : 'Fragments de forge' }));
    } else if (choisie.t === 'tresor') chips.push(el('span', { class: 'gf-chip' }, el('img', { src: AG.img.stat('or'), alt: '', width: 20, height: 20 }), el('span', { text: U.fmt(or) + ' pièces d\'or' })));
    var fiche = el('section', { class: 'parch gf-fiche' },
      el('div', { class: 'ligne entre', style: 'align-items:baseline;gap:8px' }, el('h2', { class: 'gotique', style: 'margin:0;font-size:23px', text: a ? a.nom : d.nom }), a ? el('span', { class: 'doux', style: 'font-size:14px;font-weight:700;white-space:nowrap', text: 'Écho de l\'étage ' + a.etage }) : null),
      a ? el('span', { style: 'font-size:15px', text: AG.CLASSES[a.combattant.cls].nom + '. ' + conseilDe(a) }) : el('span', { style: 'font-size:15px', text: d.texte + (choisie.t === 'repos' ? ' Dormir rend ' + pct(D.REPOS) + ' de vie.' : '') }),
      chips.length ? el('div', { class: 'gf-chips' }, chips) : null);
    function entrer() {
      if (a) { combattre(p, r, i); return; }
      if (!ui.verrouiller(350)) return;
      var res = D.franchir(p, i); L.sel = null; L.fixe = false; if (!res) { relire(); return; }
      if (res.type === 'tresor') { AG.son.jouer('or'); ui.toast('+' + U.fmt(res.or) + ' pièces d\'or dans ta besace.'); } else AG.son.jouer('porte');
      relire(); remonterVue();
    }
    var principal = ui.bouton(a ? 'Combattre' : choisie.t === 'tresor' ? 'Ouvrir le coffre' : 'Entrer', { classe: 'grandir', surClic: entrer }); principal.style.fontSize = '19px';
    return { corps: [g, fiche, sectionDons(r), el('div', { class: 'ligne', style: 'margin:12px 16px 0;gap:10px' },
      ui.bouton('Mes timers', { style: 'fer', petit: true, classe: 'grandir', surClic: function () { AG.aller('competences'); } }), ui.bouton('Équipement', { style: 'fer', petit: true, classe: 'grandir', surClic: function () { AG.aller('equipement'); } }))],
      barre: barre([principal, ui.bouton('Remonter', { style: 'fer', surClic: function () { remonter(p, r); } })], r.rec ? 'Remonter garde toute la besace, tomber en coûte la moitié.' : 'Descente libre : seul le record compte.') };
  }
  function remonterVue() { var v = document.getElementById('vue'); if (v) v.scrollTop = 0; }
  function remonter(p, r) {
    ui.confirmer(r.prof === 0 ? 'Tu n\'as encore franchi aucune profondeur. Quitter la descente maintenant ?' : 'Tu remontes de la profondeur ' + r.prof + (r.rec ? ' avec ' + U.fmt(r.or) + ' pièces d\'or. La prochaine descente récompensée sera pour demain.' : '. Ton record est gardé.'), function () {
      if (!ui.verrouiller()) return;
      if (D.remonter(p)) { AG.son.jouer('niveau'); AG.aller('profondeurs', { bilan: true }, { racine: true }); }
    }, { titre: 'Remonter', oui: 'Remonter', non: 'Rester' });
  }
  function apresDon(r, id) {
    var x = D.benediction(id), n = D.dons(r).fam[x.famille] || 0, pal = D.PALIERS.indexOf(n);
    L.sel = null; L.fixe = false; AG.son.jouer(pal >= 0 ? 'niveau' : 'magie');
    ui.toast(pal >= 0 ? 'Résonance éveillée, ' + D.FAMILLES[x.famille].nom + ' : ' + D.resonance(x.famille, pal) : x.nom + ' t\'accompagne.');
    relire(); remonterVue();
  }
  function titrePhase(t, droite) { return el('div', { class: 'ligne entre', style: 'padding:14px 16px 0;min-height:44px' }, el('h2', { class: 'titre t2', text: t }), droite || null); }
  function radio(l, nom, sans) { return el('div', { class: 'gf-liste' + (L.fixe || sans ? '' : ' gf-anim'), role: 'radiogroup', 'aria-label': nom }, l); }
  function valide(ids) { if (ids.indexOf(L.sel) < 0) L.sel = null; return L.sel; }

  function phaseBenir(p, r) {
    var veille = r.ph === 'veille', s = valide(r.ch);
    var prendre = ui.bouton(veille ? 'Renforcer' : 'Recevoir', { classe: 'grandir', desactive: !s, surClic: function () { if (!ui.verrouiller(350)) return; var id = L.sel; if (D.benir(p, id)) apresDon(r, id); else relire(); } });
    return {
      corps: [titrePhase(veille ? 'Que veux-tu renforcer ?' : 'Choisis une bénédiction', !veille && r.rel > 0 ? ui.bouton('Relancer (' + r.rel + ')', { style: 'fer', petit: true, icone: 'rejouer', surClic: function () { if (D.relancer(p)) { L.sel = null; L.fixe = false; relire(); } } }) : null),
        radio(r.ch.map(function (id) { return carteDon(r, id); }), 'Bénédictions proposées'), sectionDons(r)],
      barre: barre([prendre, ui.bouton(veille ? 'Repartir' : 'Souffler, +' + pct(D.SOUFFLE), { style: 'fer', surClic: function () { if (!ui.verrouiller(350)) return; D.benir(p, null); L.sel = null; L.fixe = false; relire(); remonterVue(); } })],
        s ? null : veille ? 'Touche une bénédiction pour la renforcer.' : 'Touche une bénédiction, ou souffle pour reprendre ' + pct(D.SOUFFLE) + ' de vie.')
    };
  }
  function phaseFeu(p, r) {
    var peut = D.renforcables(r).length, s = valide(peut ? ['dormir', 'veiller'] : ['dormir']);
    if (!s) s = L.sel = r.pv < 0.75 || !peut ? 'dormir' : null;
    return {
      corps: [titrePhase('Un feu de camp'), radio([
        carte('dormir', ui.icone('lune', 40, '#1F3F8F'), [el('span', { class: 'n', text: 'Dormir près du feu' }), el('span', { text: 'Tu reprends ' + pct(D.REPOS) + ' de vie : de ' + pct(r.pv) + ' à ' + pct(Math.min(1, r.pv + D.REPOS)) + '.' })]),
        carte('veiller', ui.icone('flamme', 40, '#B04A12'), [el('span', { class: 'n', text: 'Veiller' }), el('span', { text: peut ? 'Tu renforces d\'un niveau une bénédiction déjà reçue.' : 'Aucune de tes bénédictions ne peut être renforcée.' })], { desactive: !peut })
      ], 'Que faire près du feu'), sectionDons(r)],
      barre: barre([ui.bouton(s === 'veiller' ? 'Veiller' : 'Dormir', { classe: 'grandir', desactive: !s, surClic: function () {
        if (!ui.verrouiller(350)) return;
        if (L.sel === 'veiller') { D.veiller(p); L.sel = null; L.fixe = false; relire(); return; }
        var g = D.dormir(p); L.sel = null; L.fixe = false; AG.son.jouer('soin'); ui.toast('+' + pct(g) + ' de vie.'); relire(); remonterVue();
      } })], s ? null : 'Touche ton choix.')
    };
  }
  function phaseAutel(p, r) {
    var s = valide(r.ch);
    return {
      corps: [titrePhase('Un autel oublié'), el('p', { class: 'doux', style: 'margin:0 16px;font-size:15px', text: 'Un pacte dure jusqu\'à la fin de la descente.' }), radio(r.ch.map(function (id) {
        var x = D.pacte(id); return carte(id, ui.icone('fissure', 38, '#8E2418'), [el('span', { class: 'n', text: x.nom }), el('span', { class: 'gf-don', text: x.don }), el('span', { class: 'gf-prix', text: x.prix })]);
      }), 'Pactes proposés'), sectionDons(r)],
      barre: barre([ui.bouton('Sceller le pacte', { classe: 'grandir', desactive: !s, surClic: function () { if (!ui.verrouiller(350)) return; if (D.sceller(p, L.sel)) { AG.son.jouer('niveau'); ui.toast('Le pacte est scellé.'); } L.sel = null; L.fixe = false; relire(); remonterVue(); } }),
        ui.bouton('Refuser', { style: 'fer', surClic: function () { if (!ui.verrouiller(350)) return; D.sceller(p, null); L.sel = null; L.fixe = false; relire(); remonterVue(); } })], s ? null : 'Touche un pacte, ou refuse et passe ton chemin.')
    };
  }
  function phaseEtal(p, r) {
    var ids = r.ch.map(function (x, i) { return 'e' + i; }), s = valide(ids), x = s ? r.ch[ids.indexOf(s)] : null;
    if (x && x.vendu) { L.sel = s = x = null; }
    var trop = x && r.or < x.prix, plein = x && x.id === 'fiole' && r.pv >= 1;
    return {
      corps: [titrePhase('Le colporteur'), radio(r.ch.map(function (e, i) {
        var droite = e.vendu ? el('b', { class: 'doux', style: 'font-size:14px', text: 'Vendu' }) : ui.prix(e.prix, { manque: r.or < e.prix });
        if (e.id === 'fiole') return carte(ids[i], ui.icone('poison', 42, '#1C6A3E'), [el('span', { class: 'n', text: 'Fiole de soin' }), el('span', { text: 'Rend ' + pct(D.FIOLE) + ' de vie tout de suite.' })], { desactive: e.vendu, droite: droite });
        return carteDon(r, e.id, { cle: ids[i], desactive: e.vendu, droite: droite });
      }), 'Marchandises'), sectionDons(r)],
      barre: barre([ui.bouton('Acheter', { classe: 'grandir', desactive: !x || trop || plein, surClic: function () {
        if (!ui.verrouiller(350)) return;
        var i = ids.indexOf(L.sel), e = r.ch[i]; if (!D.acheter(p, i)) { relire(); return; }
        if (e.id === 'fiole') { L.sel = null; AG.son.jouer('soin'); ui.toast('+' + pct(D.FIOLE) + ' de vie.'); relire(); } else apresDon(r, e.id);
      } }), ui.bouton('Repartir', { style: 'fer', surClic: function () { if (!ui.verrouiller(350)) return; D.quitterEtal(p); L.sel = null; L.fixe = false; relire(); remonterVue(); } })],
        trop ? 'Ta besace ne suffit pas : il te manque ' + U.fmt(x.prix - r.or) + ' pièces d\'or.' : plein ? 'Ta vie est déjà pleine.' : x ? null : 'Tu paies avec l\'or de ta besace.')
    };
  }

  // =====================================================================
  //  Seuil et bilan
  // =====================================================================
  var REGLES = [
    ['tour', 'À chaque profondeur, choisis une porte. Toutes les cinq profondeurs, un gardien barre la route.'],
    ['coeur', 'Ta vie ne remonte pas entre deux combats. Un feu de camp, une fiole ou certaines bénédictions te soignent.'],
    ['etoile', 'Chaque victoire offre une bénédiction parmi trois. Trois de la même famille éveillent une résonance, cinq la seconde.'],
    ['coffre', 'L\'or gagné va dans ta besace. Remonte quand tu veux avec tout ; si tu tombes, tu en perds la moitié.'],
    ['horloge', 'Une descente par jour est récompensée. Les autres sont libres : ni énergie, ni gain, mais ton record compte.']
  ];
  function resumeBilan(b) {
    var l = [];
    if (b.rec) l.push(ui.ligne('Or rapporté', ui.prix(b.or)));
    if (b.rec && b.perdu > 0) l.push(ui.ligne('Perdu dans la chute', ui.prix(b.perdu, { manque: true })));
    if (b.objets) l.push(ui.ligne(b.objets > 1 ? 'Objets trouvés' : 'Objet trouvé', String(b.objets)));
    if (b.fragments) l.push(ui.ligne('Fragments de forge', '+' + U.fmt(b.fragments)));
    l.push(ui.ligne('Combats gagnés', String(b.vict)));
    if (!b.rec) l.push(el('span', { class: 'doux', style: 'font-size:14px', text: 'Descente libre : aucun gain, seul le record compte.' }));
    return l;
  }
  function boutonsDescente(p) {
    var x = D.peutDescendre(p), rec = D.recompensee(p), dort = R.dort(p);
    function partir(libre) { if (!ui.verrouiller(400)) return; if (!D.descendre(p, libre)) { relire(); return; } L.sel = null; L.fixe = false; AG.son.jouer('porte'); AG.aller('profondeurs', null, { racine: true }); }
    if (dort) return barre([ui.bouton('Voir le repos', { style: 'fer', classe: 'grandir', surClic: function () { AG.aller('repos'); } })], p.nom + ' dort : pas de descente pendant le repos.');
    if (rec && x.ok) return barre([ui.bouton('Descendre', { classe: 'grandir', surClic: function () { partir(false); } }), ui.bouton('Descente libre', { style: 'fer', surClic: function () { partir(true); } })], 'Descente du jour : ' + D.COUT + ' énergie · il t\'en reste ' + Math.floor(p.energie));
    if (rec) return barre([ui.bouton('Descente libre', { classe: 'grandir', surClic: function () { partir(true); } }), ui.bouton('Se reposer', { style: 'fer', surClic: function () { AG.aller('repos'); } })], 'Il faut ' + D.COUT + ' énergie pour la descente du jour, tu en as ' + Math.floor(p.energie) + '.');
    return barre([ui.bouton('Descente libre', { classe: 'grandir', surClic: function () { partir(true); } })], 'Descente du jour faite. Celle-ci est sans coût ni gain.');
  }
  function seuil(v, p, bilan) {
    var e = D.etat(p), rec = D.record(p), page = el('div', { class: 'gf-page' }), der = e.dernier;
    var chute = bilan && der && der.cause === 'chute';
    page.appendChild(scene('min(300px,38vh)', [AG.decors.lanterne('left:calc(50% - 170px);top:44px'),
      el('span', { class: 'gf-ombre', 'aria-hidden': 'true' }), el('img', { class: 'gf-heros', src: AG.img.corps(AG.sprite(p)), alt: '', style: chute ? 'filter:grayscale(.7) brightness(.7) drop-shadow(0 8px 6px rgba(0,0,0,.65))' : '' }),
      bilan && der ? tete(chute ? 'Tu es tombé' + (p.sexe === 'f' ? 'e' : '') : 'De retour', der.prof ? 'Profondeur ' + der.prof + ' franchie' : 'Aucune profondeur franchie')
        : tete('Les Profondeurs', rec ? 'Ton record : profondeur ' + rec : 'Sous la tour, là où elle prend racine')]));
    AG.ajouter(page, ui.avisSommeil(p));
    if (!D.ouvert(p)) {
      page.appendChild(el('div', { class: 'parch', style: 'margin:14px 16px 0' }, ui.vide('La trappe est scellée. Vaincs l\'étage ' + D.OUVERTURE + ' de la tour pour l\'ouvrir.', { bouton: { texte: 'Aller à la tour', surClic: versTour } })));
      v.appendChild(page); return;
    }
    if (bilan && der) {
      page.appendChild(el('section', { class: 'parch gf-fiche' }, der.record ? el('b', { style: 'color:#1C6A3E;font-size:17px', text: 'Nouveau record !' }) : rec ? el('span', { class: 'doux', style: 'font-weight:700', text: 'Ton record reste la profondeur ' + rec + '.' }) : null, resumeBilan(der)));
      if (nbDons(der.b) || Object.keys(der.m).length) page.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.section('gf-bilan', 'Tes bénédictions', el('div', { class: 'col', style: 'gap:12px' }, detailDons(der.b, der.m)), { matiere: 'bois', resume: rangee(der.b, der.m) })));
      page.appendChild(el('div', { style: 'margin:12px 16px 14px' }, ui.bouton('Retour à la tour', { style: 'fer', large: true, surClic: versTour })));
    } else {
      if (der) page.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.section('gf-der', 'Dernière descente', el('div', { class: 'col', style: 'gap:8px' }, resumeBilan(der)), { matiere: 'bois', resume: der.prof ? 'Profondeur ' + der.prof + (der.cause === 'chute' ? ', puis la chute' : ', remontée réussie') : 'Aucune profondeur franchie', ouvert: true })));
      page.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.section('gf-regles', 'Comment ça marche', el('div', { class: 'col', style: 'gap:10px' }, REGLES.map(function (x) { return el('div', { class: 'gf-rec' }, ui.icone(x[0], 24, '#7A4A12'), el('span', { text: x[1] })); })), { ouvert: !der })));
    }
    page.appendChild(boutonsDescente(p));
    v.appendChild(page);
  }

  // =====================================================================
  //  Écran
  // =====================================================================
  AG.ecran('profondeurs', {
    nav: 'tour',
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      var r = D.run(p);
      if (!r) { seuil(v, p, prm && prm.bilan); return; }
      var cle = r.g + '|' + r.prof + '|' + r.ph; if (L.phase !== cle) { L.phase = cle; L.sel = null; L.fixe = false; }
      var ph = r.ph === 'benir' || r.ph === 'veille' ? phaseBenir : r.ph === 'feu' ? phaseFeu : r.ph === 'autel' ? phaseAutel : r.ph === 'colporteur' ? phaseEtal : phasePortes, x = ph(p, r);
      var page = el('div', { class: 'gf-page' }, scene('150px', [tete('Profondeur ' + (r.ph === 'portes' ? r.prof + 1 : r.prof), r.rec ? 'Descente du jour' : 'Descente libre', besace(r)), piste(r)]), ui.avisSommeil(p), vie(p, r), x.corps, x.barre);
      v.appendChild(page);
      if (x.corps[0] && r.ph === 'portes') L.fixe = true;   // les portes ne se posent qu'une fois
    },
    quitter: function () { L.phase = null; }
  });

  /** Panneau d'entrée des Profondeurs (chambre) : null tant que la trappe est scellée. */
  AG.profondeurs.panneau = function (p) {
    if (!D.ouvert(p)) return null;
    var r = D.run(p), rec = D.recompensee(p), n = D.record(p);
    return el('button', { type: 'button', class: 'gf-entree', 'data-multiligne': '1', on: { click: function () { AG.son.init(); AG.son.jouer('clic'); AG.aller('profondeurs'); } } },
      AG.decors.calques('profondeurs', 'gf-fond').slice(0, 2), el('span', { class: 'v', 'aria-hidden': 'true' }),
      el('span', { class: 'x' }, el('span', { class: 'titre', text: 'Les Profondeurs' }),
        el('span', { style: 'font-size:14.5px;font-weight:700', text: r ? 'Descente en cours : profondeur ' + (r.prof + 1) : rec ? 'La descente du jour t\'attend' : 'Descente du jour faite' + (n ? ' · record ' + n : '') })),
      el('span', { style: 'position:relative;display:flex' }, ui.icone('fleche', 22, '#FFD469')));
  };
})();
