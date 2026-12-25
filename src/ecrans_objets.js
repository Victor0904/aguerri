/* Aguerri — écran de l'équipement : objets portés, coffre, forge et boutique. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles, O = AG.objets, Q = O.QUALITES;

  // ---------- style des objets mystère (classes .ob-my-)
  var CSS_MY = [
    '.ob-onglets5 button{font-size:14px;padding:0 1px;min-height:44px;letter-spacing:0;overflow:hidden;white-space:nowrap}',
    '.onglets.ob-onglets5{gap:6px;padding:5px}.onglets.ob-onglets5 button{padding-inline:4px}',
    '@media (max-width:380px){.ob-onglets5 button{font-size:14px}}',
    '.ob-my-entete{padding:10px 12px;display:flex;flex-direction:column;gap:3px}',
    '.ob-my-sec{padding:10px 12px;display:flex;flex-direction:column;gap:8px}',
    '.ob-my-niv{display:flex;align-items:center;gap:6px}',
    '.ob-my-pas{flex:0 0 44px;width:44px;height:44px;min-height:44px;padding:0;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center;border-radius:8px}',
    '.ob-my-pas:disabled{opacity:.4}',
    '.ob-my-val{flex:1 1 auto;min-width:0;text-align:center;font-family:var(--f-titre);font-weight:800;font-size:38px;line-height:1;color:var(--encre)}',
    '.ob-my-val small{display:block;font-family:var(--f-texte);font-size:12.5px;font-weight:700;color:var(--encre2);margin-top:2px}',
    '.ob-my-q3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    '.ob-my-q{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:58px;padding:5px 2px;border-radius:8px;border:2px solid var(--q);background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(0,0,0,.3)),#2A2230;color:var(--ivoire);font-family:inherit;line-height:1.1}',
    '.ob-my-q b{display:flex;align-items:center;gap:5px;font-size:14px}',
    '.ob-my-q b i{width:12px;height:12px;transform:rotate(45deg);background:var(--q);border:1.5px solid rgba(255,255,255,.55);display:block;flex-shrink:0}',
    '.ob-my-q span{font-size:12.5px;font-weight:700;color:var(--ivoire2)}',
    '.ob-my-q.on{background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(0,0,0,.1)),#4A3C58;box-shadow:0 0 0 2px var(--or),0 0 14px rgba(255,190,70,.7)}',
    '.ob-my-q.ferme{filter:grayscale(1);opacity:.55;border-style:dashed}',
    '.ob-my-q.ferme span{color:var(--ivoire)}',
    '.ob-my-phrase{font-size:15.5px;line-height:1.3}',
    '.ob-my-phrase b{font-weight:800}',
    '.ob-my-pari{font-size:14px;line-height:1.25;color:var(--encre2)}',
    '.ob-my-achat{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;gap:10px;padding:8px 10px;margin:0 -4px;box-shadow:0 -6px 14px rgba(0,0,0,.5)}',
    '.ob-my-achat .px{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}',
    '.ob-my-achat .px b{font-family:var(--f-titre);font-size:28px;line-height:1;color:var(--or);display:flex;align-items:center;gap:6px}',
    '.ob-my-achat .px b img{width:24px;height:24px}',
    '.ob-my-achat .px>span{font-size:14px;color:var(--ivoire2)}',
    '.ob-my-achat .px .manque{color:#FF9A8A;font-weight:800}',
    '.ob-my-achat .btn{flex:0 0 auto;min-width:130px}',
    '.ob-my-hist{display:flex;align-items:center;gap:8px;font-size:14px;line-height:1.2}',
    '.ob-my-hist i{width:11px;height:11px;transform:rotate(45deg);flex-shrink:0;background:var(--q);border:1.5px solid rgba(43,29,20,.55)}',
    '.ob-my-hist .fl{color:var(--encre2);font-weight:800}',
    '.ob-my-voile{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 45%,rgba(52,38,62,.985),rgba(8,5,10,.995));animation:ag-fondu .12s;border:0;padding:0;width:100%;cursor:pointer;overflow:hidden}',
    '.ob-my-scene{position:relative;width:200px;height:190px;display:flex;align-items:center;justify-content:center}',
    '.ob-my-coffre{width:190px;height:auto;overflow:visible;animation:ob-my-trem .65s ease-in both;filter:drop-shadow(0 10px 14px rgba(0,0,0,.6))}',
    '.ob-my-couvercle{transform-origin:20px 62px;animation:ob-my-ouvre .22s cubic-bezier(.2,.9,.3,1.2) .62s both}',
    '.ob-my-eclat{position:absolute;left:50%;top:44%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--q) 38%,rgba(0,0,0,0) 70%);opacity:0;animation:ob-my-eclat .5s ease-out .62s both;pointer-events:none}',
    '.ob-my-anneau{position:absolute;left:50%;top:44%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;border:5px solid var(--q);box-shadow:0 0 22px 4px var(--q);opacity:0;pointer-events:none}',
    '.ob-my-voile.fort .ob-my-eclat{animation-name:ob-my-eclat-f;animation-duration:.55s;background:radial-gradient(circle,#fff 0,#FFE9A0 22%,var(--q) 45%,rgba(0,0,0,0) 72%)}',
    '.ob-my-voile.fort .ob-my-anneau{animation:ob-my-anneau .55s ease-out .66s both}',
    '.ob-my-voile.fort .ob-my-coffre{animation-name:ob-my-trem-f}',
    '.ob-my-passer{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:14px;color:var(--ivoire2);opacity:.8}',
    '.ob-my-banniere{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;font-weight:800;font-size:15px;line-height:1.2;background:rgba(255,200,80,.25);border:1.5px solid #A9700F;color:#5A3606}',
    '.ob-my-bilan{display:flex;flex-direction:column;gap:3px;padding:8px 10px;border-radius:8px;background:rgba(90,58,22,.13);border:1px solid rgba(90,58,22,.45)}',
    '.ob-my-verdict{font-weight:800;font-size:15px}',
    '.ob-my-verdict.plus{color:#17603A}',
    '.ob-my-verdict.moins{color:#8E2418}',
    '@keyframes ob-my-trem{0%{transform:rotate(0) scale(1)}15%{transform:rotate(-3deg)}30%{transform:rotate(3.5deg)}45%{transform:rotate(-5deg) scale(1.03)}60%{transform:rotate(5.5deg) scale(1.05)}80%{transform:rotate(-6deg) scale(1.07)}100%{transform:rotate(0) scale(1.08)}}',
    '@keyframes ob-my-trem-f{0%{transform:rotate(0) scale(1)}15%{transform:rotate(-4deg)}30%{transform:rotate(5deg)}45%{transform:rotate(-7deg) scale(1.05)}60%{transform:rotate(8deg) scale(1.08)}80%{transform:rotate(-9deg) scale(1.11)}100%{transform:rotate(0) scale(1.12)}}',
    '@keyframes ob-my-ouvre{from{transform:rotate(0)}to{transform:rotate(-38deg)}}',
    '@keyframes ob-my-eclat{0%{opacity:0;transform:scale(.2)}35%{opacity:1}100%{opacity:0;transform:scale(5.5)}}',
    '@keyframes ob-my-eclat-f{0%{opacity:0;transform:scale(.2)}30%{opacity:1}100%{opacity:0;transform:scale(8)}}',
    '@keyframes ob-my-anneau{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(5)}}',
    '@media (prefers-reduced-motion:reduce){.ob-my-coffre,.ob-my-couvercle,.ob-my-eclat,.ob-my-anneau,.ob-my-voile{animation:none!important}.ob-my-eclat{opacity:.7;transform:scale(2)}}'
  ];

  // ---------- style
  var CSS = [
    '.ob-page{flex:0 0 auto;display:flex;flex-direction:column;gap:10px;padding:12px 16px 24px}',
    '.ob-page>*{flex-shrink:0}',
    '.ob-tuile{display:flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:8px;background:radial-gradient(circle at 50% 35%,#4A4056,#1C1624 80%);border:2px solid var(--q,#B9B2A6);box-shadow:inset 0 0 10px rgba(0,0,0,.7),0 2px 5px rgba(0,0,0,.45);color:var(--q,#B9B2A6)}',
    '.ob-tuile svg{width:62%;height:62%}',
    '.ob-tuile img{width:88%!important;height:88%!important}',
    '.ob-tuile.vide{background:rgba(43,29,20,.1);border:2px dashed rgba(90,64,40,.55);box-shadow:none;color:rgba(90,64,40,.55)}',
    '.ob-ligne{display:flex;align-items:center;gap:10px;width:100%;min-height:62px;padding:8px 10px;text-align:left;font-family:inherit;font-size:15px;color:var(--encre)}',
    '.ob-ligne:not(.parch){background:none;border:0}',
    '.ob-ligne:active{filter:brightness(.94)}',
    '.ob-ligne .nom{font-weight:800;font-size:16.5px;line-height:1.15}',
    '.ob-ligne .sous{font-size:14px;line-height:1.2;color:var(--encre2)}',
    '.ob-ligne .bon{font-size:14px;line-height:1.2}',
    '.ob-fleche{color:var(--encre2);flex-shrink:0}',
    '.ob-rang{display:inline-flex;align-items:center;gap:4px;color:var(--rouge2);font-weight:800;font-size:14px}',
    '.ob-pips{display:inline-flex;gap:3px;align-items:center}',
    '.ob-pips i{width:9px;height:9px;transform:rotate(45deg);border:1.5px solid rgba(90,64,40,.7);background:rgba(43,29,20,.12);display:block}',
    '.ob-pips i.on{background:linear-gradient(135deg,#F6C650,#A9700F);border-color:#5A3606;box-shadow:0 0 4px rgba(255,190,70,.7)}',
    '.ob-etq{display:inline-flex;align-items:center;gap:4px;border-radius:5px;padding:0 6px;font-size:12.5px;font-weight:800;border:1.5px solid currentColor;line-height:1.35;white-space:nowrap}',
    '.ob-diffs{display:flex;flex-wrap:wrap;gap:4px 6px}',
    '.ob-diff{border-radius:5px;padding:0 7px;font-size:14px;font-weight:800;line-height:1.4;white-space:nowrap}',
    '.ob-diff.plus{color:#0D4527;background:rgba(52,168,102,.16)}',
    '.ob-diff.moins{color:#751A10;background:rgba(181,48,31,.12)}',
    '.ob-diff.egal{color:var(--encre2);background:rgba(90,64,40,.12);font-weight:700}',
    '.ob-sil{position:relative;height:404px;overflow:hidden;border-radius:10px;border:2px solid var(--or2);background:#0d0a10;box-shadow:0 0 0 1px var(--or4),0 5px 14px rgba(0,0,0,.6)}',
    '.ob-sil-fond{position:absolute;inset:-14px;background-size:cover;background-position:center 60%}',
    '.ob-sil .ombre{position:absolute;inset:0;background:linear-gradient(90deg,rgba(12,9,16,.82),rgba(12,9,16,0) 36%,rgba(12,9,16,0) 64%,rgba(12,9,16,.82)),linear-gradient(180deg,rgba(12,9,16,.8),rgba(12,9,16,0) 24%)}',
    '.ob-sil .sol{position:absolute;left:50%;bottom:8px;width:178px;height:26px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(0,0,0,.78),rgba(0,0,0,0))}',
    '.ob-sil .corps{position:absolute;left:50%;bottom:18px;height:318px;width:auto;max-width:none;transform:translateX(-50%);filter:drop-shadow(0 3px 3px rgba(0,0,0,.55))}',
    '.ob-sil .plaque{position:absolute;left:92px;right:92px;top:10px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center;text-shadow:0 1px 3px #000;font-size:14px;font-weight:700;line-height:1.2}',
    '.ob-sil .plaque .gotique{font-size:26px;line-height:1.05;color:var(--or);max-width:100%;overflow-wrap:anywhere}',
    '.ob-col{position:absolute;top:8px;bottom:8px;width:84px;display:flex;flex-direction:column;justify-content:space-between}',
    '.ob-col.g{left:4px}.ob-col.d{right:4px}',
    '.ob-cel{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:90px;padding:2px;background:none;border:0;border-radius:8px;color:var(--ivoire);font-family:inherit;font-size:13px;font-weight:700;text-shadow:0 1px 3px #000,0 0 2px #000}',
    '.ob-cel:active{transform:translateY(2px)}',
    '.ob-cel .ob-tuile.vide{background:rgba(12,9,16,.62);border-color:rgba(233,211,160,.5);color:rgba(233,211,160,.6)}',
    '.ob-cel .f{position:absolute;right:9px;bottom:22px;min-width:24px;padding:0 4px;border-radius:5px;background:#2B1D14;border:1px solid var(--or2);color:#FFE9B0;font-size:12.5px;font-weight:800;line-height:1.35;text-shadow:none}',
    '.ob-cel .m{position:absolute;left:8px;top:2px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#5FBF86,#1C6A3E);border:2px solid #0D2A19;box-shadow:0 2px 4px rgba(0,0,0,.6)}',
    '.ob-cel.ko .ob-tuile{border-color:#E0604E;filter:saturate(.5)}',
    '.ob-lignes{display:flex;flex-direction:column;gap:2px}',
    '.ob-lignes .ob-ligne{background:none;border:0;box-shadow:none;border-top:1px solid rgba(90,54,6,.3);border-radius:0;padding:8px 0}.ob-lignes .ob-ligne:first-child{border-top:0}',
    '@media (max-width:340px){.ob-col{width:74px}.ob-sil .plaque{left:78px;right:78px}.ob-sil .corps{height:290px}}',
    '.ob-sec{margin:6px 0 0;font-size:22px}',
    '.ob-bonus{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;padding:10px 12px}',
    '.ob-stat{display:flex;align-items:center;gap:8px;min-width:0}',
    '.ob-stat img{width:30px;height:30px;flex-shrink:0}',
    '.ob-stat span{font-size:14px;font-weight:700;line-height:1.1;display:block}',
    '.ob-stat b{font-family:var(--f-titre);font-size:23px;line-height:1}',
    '.ob-stat em{font-style:normal;font-weight:800;font-size:14px;margin-left:5px}',
    '.ob-filtres{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
    '.ob-filtre{display:flex;align-items:center;justify-content:center;gap:3px;min-height:44px;padding:0 2px;font-size:14px;font-weight:700;color:var(--ivoire)}',
    '.ob-filtre svg{width:16px;height:16px;flex-shrink:0}',
    '.ob-vide{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:22px 18px}',
    '.ob-feuille{border-radius:14px 14px 0 0;padding-bottom:20px;animation:ob-monte .22s ease-out}',
    '.ob-cand{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:8px;background:rgba(90,58,22,.13);border:1px solid rgba(90,58,22,.45)}',
    '.ob-forge{padding:12px;display:flex;flex-direction:column;gap:10px}',
    '.ob-forge.flash{animation:ob-flash .7s}',
    '.ob-avap{display:grid;grid-template-columns:1fr auto;gap:5px 10px;align-items:center;font-size:15.5px}',
    '.ob-avap .fl{color:var(--encre2);font-weight:800;margin:0 4px}',
    '.ob-req{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:14px;line-height:1.25;font-weight:800}',
    '.ob-req .ok{color:#17603A}',
    '.ob-req .ko{color:var(--rouge2)}',
    '.ob-req .lead{color:var(--encre2);font-weight:700}',
    '.ob-bl{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}',
    '.ob-bl b{font-size:16px}',
    '.ob-bl small{font-size:14px;color:var(--encre2);font-weight:700}',
    '.ob-tir{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:800}',
    '.ob-tir .jauge{flex:1;min-width:60px;height:10px}',
    '.ob-raison{color:var(--rouge2);font-weight:800;font-size:14px;line-height:1.25}',
    '.ob-tris{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
    '@keyframes ob-monte{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}',
    '@keyframes ob-flash{0%{box-shadow:inset 0 0 20px rgba(120,66,16,.4),0 0 0 rgba(255,200,80,0)}30%{box-shadow:inset 0 0 20px rgba(120,66,16,.4),0 0 28px 6px rgba(255,200,80,.95)}100%{box-shadow:inset 0 0 20px rgba(120,66,16,.4),0 6px 14px rgba(0,0,0,.55)}}'
  ].concat(CSS_MY).join('');
  (function () { if (document.getElementById('css-ob')) return; var s = document.createElement('style'); s.id = 'css-ob'; s.textContent = CSS; document.head.appendChild(s); })();

  // ---------- état local de l'écran (les params sont jetables quand il est ouvert sans paramètres)
  var S = { pret: false, onglet: 'porte', filtre: null, tri: 'qualite', forge: null, flash: false, my: { niv: null, q: null, verrou: false, scene: null } };
  var CLAIRES = ['#B9B2A6', '#4F86F0', '#B06CF0', '#F0A030', '#E9559E'];   // couleurs de qualité sur fond sombre

  // ---------- éléments communs
  function haut() { var v = document.getElementById('vue'); if (v) v.scrollTop = 0; }
  function forge(o) { return O.niveauForge(o); }
  function tri(a, b) { return b.qualite - a.qualite || b.rang - a.rang || (b.niv || 0) - (a.niv || 0) || forge(b) - forge(a) || String(a.nom).localeCompare(String(b.nom), 'fr'); }
  var TRIS = [{ id: 'qualite', texte: 'Qualité' }, { id: 'niveau', texte: 'Niveau' }, { id: 'tirage', texte: 'Tirage' }, { id: 'valeur', texte: 'Valeur' }];
  /** Liste triée du coffre : qualité (puis rang, niveau), niveau d'objet, tirage ou valeur estimée, du plus haut au plus bas. */
  function trier(liste, par) {
    var v = {};
    if (par === 'valeur') liste.forEach(function (o) { v[o.id] = O.valeur(o); });
    return liste.slice().sort(function (a, b) {
      if (par === 'niveau') return (b.niv || 0) - (a.niv || 0) || tri(a, b);
      if (par === 'tirage') return (b.tirage || 0) - (a.tirage || 0) || tri(a, b);
      if (par === 'valeur') return v[b.id] - v[a.id] || tri(a, b);
      return tri(a, b);
    });
  }
  function nomType(o) { var d = O.TYPES[o.type]; return d ? d.nom : O.NOMS_SLOT[o.slot]; }
  function tuile(o, t) {
    return el('span', { class: 'ob-tuile', style: 'width:' + t + 'px;height:' + t + 'px;--q:' + CLAIRES[o.qualite], html: O.icone(o) });
  }
  function tuileVide(slot, t) { return el('span', { class: 'ob-tuile vide', style: 'width:' + t + 'px;height:' + t + 'px', html: O.icone(slot) }); }
  function nomObjet(o) { return o.nom + (forge(o) ? ' +' + forge(o) : ''); }
  function etq(texte, couleur, classe) { return el('span', { class: 'ob-etq' + (classe ? ' ' + classe : ''), style: 'color:' + couleur, text: texte }); }
  function pips(niv) {
    var s = el('span', { class: 'ob-pips', role: 'img', 'aria-label': 'Forge niveau ' + niv + ' sur ' + O.NIV_MAX });
    for (var i = 0; i < O.NIV_MAX; i++) s.appendChild(el('i', { class: i < niv ? 'on' : '' }));
    return s;
  }
  function manqueRang(p, o) { return o.rang > p.rang; }
  /** Prérequis d'un objet pour le personnage : { ok, manque (par caractéristique), lignes: [ { stat, nom, requis, actuel, ok } ] }. Caractéristiques de base, sans équipement. */
  function etatRequis(p, o) {
    var r = O.peutPorter(o, p), m = {};
    r.manque.forEach(function (x) { m[x.stat] = x; });
    return { ok: r.ok, rang: !!m.rang, manque: r.manque, lignes: O.detail(o).requis.map(function (q) {
      return { stat: q.stat, nom: q.nom, requis: q.requis, actuel: Math.floor(p.stats[q.stat] || 0), ok: !m[q.stat] };
    }) };
  }
  /** Raison, en texte, pour laquelle l'objet ne peut pas être porté ('' s'il le peut). */
  function raison(p, o) {
    var e = etatRequis(p, o);
    return e.ok ? '' : e.manque.map(function (x) { return x.stat === 'rang' ? O.texteRequis('rang', x.requis) : O.texteRequis(x.stat, x.requis, Math.floor(x.actuel)); }).join(' ; ');
  }
  /** Prérequis en vert (rempli) ou rouge (« Requiert Force 85, tu as 62 »). compact : une seule ligne « Requiert Force 85 · Endurance 60 (tu as 31) ». */
  function blocRequis(p, o, compact) {
    var e = etatRequis(p, o);
    if (!e.lignes.length && !e.rang) return null;
    if (compact) {
      var l = [];
      if (e.lignes.length) l.push(el('span', { class: 'lead', text: 'Requiert' }));
      e.lignes.forEach(function (q) { l.push(el('span', { class: q.ok ? 'ok' : 'ko', text: q.nom + ' ' + q.requis + (q.ok ? '' : ' (tu as ' + q.actuel + ')') })); });
      if (e.rang) l.push(el('span', { class: 'ko' }, ui.icone('cadenas', 14), ' Rang ' + AG.RANGS[o.rang] + ' requis'));
      return el('div', { class: 'ob-req' }, l);
    }
    var lignes = e.lignes.map(function (q) {
      return el('span', { class: q.ok ? 'ok' : 'ko', style: 'font-weight:800;font-size:15px;line-height:1.25;color:' + (q.ok ? '#17603A' : 'var(--rouge2)'),
        text: q.ok ? 'Requiert ' + q.nom + ' ' + q.requis + ' : rempli (tu as ' + q.actuel + ')' : O.texteRequis(q.stat, q.requis, q.actuel) });
    });
    if (e.rang) lignes.push(mentionRang(o));
    return el('div', { class: 'col', style: 'gap:2px' }, lignes);
  }
  /** Comparaison avec l'objet porté : niveau et tirage. */
  function repere(o) { return nomType(o) + ', niveau ' + (o.niv || 1) + ', tirage ' + (o.tirage == null ? 50 : o.tirage) + ' %'; }
  function mentionRang(o) { return el('span', { class: 'ob-rang' }, ui.icone('cadenas', 15), 'Rang ' + AG.RANGS[o.rang] + ' requis'); }
  function nbBonus(o) { return Object.keys(O.bonus(o)).length; }
  function resumeBonus(o) {
    var l = O.lignes(o, { court: true }), n = nbBonus(o), eff = (o.effets || []).map(function (e) { return (O.EFFETS[e.id] || {}).nom || e.id; });
    return l.slice(0, n).join(', ') + (eff.length ? (n ? ' · ' : '') + eff.join(', ') : '');
  }
  /** Chips « +3 Force » (vert) / « −2 Réflexes » (rouge) de neuf par rapport à ancien (peut être null). */
  function diffs(neuf, ancien) {
    var a = O.bonus(neuf), b = ancien ? O.bonus(ancien) : {}, l = [];
    AG.STATS.forEach(function (s) { var d = (a[s] || 0) - (b[s] || 0); if (d) l.push({ d: d, t: (d > 0 ? '+' : '−') + Math.abs(d) + ' ' + O.NOMS_STAT[s] }); });
    var ea = {}, eb = {};
    (neuf.effets || []).forEach(function (e) { ea[e.id] = 1; }); ((ancien && ancien.effets) || []).forEach(function (e) { eb[e.id] = 1; });
    Object.keys(ea).forEach(function (id) { if (!eb[id]) l.push({ d: 0.5, t: '+ ' + ((O.EFFETS[id] || {}).nom || id) }); });
    Object.keys(eb).forEach(function (id) { if (!ea[id]) l.push({ d: -0.5, t: '− ' + ((O.EFFETS[id] || {}).nom || id) }); });
    l.sort(function (x, y) { return y.d - x.d; });
    if (!l.length) return el('div', { class: 'ob-diffs' }, el('span', { class: 'ob-diff egal', text: 'Mêmes bonus' }));
    return el('div', { class: 'ob-diffs' }, l.map(function (x) { return el('span', { class: 'ob-diff ' + (x.d > 0 ? 'plus' : 'moins'), text: x.t }); }));
  }
  /** Fiche détaillée d'un objet : type, niveau, bonus avec leur fourchette, effets, tirage, prérequis. */
  function carte(p, o) {
    var q = Q[o.qualite], d = O.detail(o), n = d.bonus.length;
    var lignes = d.bonus.map(function (b) {
      return el('div', { class: 'ob-bl' }, el('b', { text: '+' + U.fmt(b.val) + ' ' + b.nom }),
        b.min != null ? el('small', { text: '(' + (b.min === b.max ? U.fmt(b.min) : b.min + ' à ' + b.max) + (d.forge ? ', forgé' : '') + ')' }) : null);
    });
    d.effets.forEach(function (e) {
      lignes.push(el('span', { class: 'q' + o.qualite, style: 'font-size:14.5px;line-height:1.25;padding-left:10px;border-left:3px solid var(--q)' }, e.texte,
        e.plage ? el('small', { style: 'font-size:14px;color:var(--encre2);font-weight:700', text: ' (' + e.plage + ')' }) : null));
    });
    return el('div', { class: 'col', style: 'gap:8px' },
      el('div', { class: 'ligne', style: 'align-items:flex-start;gap:12px' }, tuile(o, 54),
        el('div', { class: 'grandir col', style: 'gap:4px' },
          el('b', { class: ui.qual(o), style: 'font-size:20px;line-height:1.1', text: nomObjet(o) }),
          el('div', { class: 'ligne', style: 'gap:6px;flex-wrap:wrap' }, etq(q.nom, 'var(--qc)', 'q' + o.qualite), etq(d.nomType || O.NOMS_SLOT[o.slot], 'var(--encre2)'), etq('Niveau ' + (o.niv || 1), 'var(--encre2)'), etq('Rang ' + AG.RANGS[o.rang], 'var(--encre2)')),
          el('div', { class: 'ligne', style: 'gap:8px' }, pips(d.forge), el('span', { class: 'doux', style: 'font-size:14px', text: 'Forge ' + d.forge + ' sur ' + O.NIV_MAX })))),
      el('div', { class: 'col', style: 'gap:4px' }, lignes),
      el('div', { class: 'ob-tir', title: 'Où tombent les valeurs de cet objet dans leurs fourchettes : 50 % est un tirage moyen' },
        el('span', { style: 'color:' + (d.tirage >= 75 ? '#A9700F' : 'var(--encre)') }, ui.terme('tirage', 'Tirage'), ' ' + d.tirage + ' %'),
        el('div', { class: 'jauge ' + (d.tirage >= 75 ? 'doree' : d.tirage >= 40 ? 'verte' : 'bleue'), role: 'img', 'aria-label': 'Tirage ' + d.tirage + ' pour cent' }, el('i', { style: 'width:' + d.tirage + '%' }))),
      blocRequis(p, o, false));
  }
  /** Feuille qui monte du bas. */
  function feuille(titre, corps, actions) {
    var m = ui.modale({ titre: titre, corps: corps, actions: actions });
    var voile = m.noeud.parentNode;
    voile.style.alignItems = 'flex-end'; voile.style.padding = '0';
    m.noeud.className += ' ob-feuille'; m.noeud.style.maxHeight = '90%';
    return m;
  }
  function manque(n) { return 'Il te manque ' + U.fmt(n) + ' pièces d\'or.'; }

  // ---------- actions
  function equiper(p, o) {
    var rs = raison(p, o);
    if (rs) { ui.toast('Impossible : ' + rs + '.'); return false; }
    if (!R.equiper(p, o)) { ui.toast('Impossible d\'équiper cet objet.'); return false; }
    AG.son.jouer('ok'); ui.toast(o.nom + ' équipé.'); AG.rafraichir(); return true;
  }
  function vendre(o) {
    var prix = O.prixVente(o);
    function fait() {
      var v = R.vendre(o);
      if (v) { AG.son.jouer('or'); ui.toast(o.nom + ' vendu : ' + U.fmt(v) + ' pièces d\'or.'); AG.rafraichir(); }
    }
    if (o.qualite >= 2) ui.confirmer('Vendre « ' + nomObjet(o) + ' » (' + Q[o.qualite].nom + (forge(o) ? ', forgé' : '') + ') pour ' + U.fmt(prix) + ' pièces d\'or ? Tu ne pourras pas le racheter à ce prix.', fait, { titre: 'Vendre un objet ' + Q[o.qualite].nom.toLowerCase(), oui: 'Vendre' });
    else fait();
  }
  function acheter(o) {
    if (!ui.verrouiller()) return false;   // un seul achat par appui, même si le bouton reçoit deux clics d'affilée
    if (AG.etat.or < o.prix) { ui.toast(manque(o.prix - AG.etat.or)); return false; }
    if (!R.acheter(o)) { ui.toast('Cet objet n\'est plus en vente.'); return false; }
    AG.son.jouer('or'); ui.toast(o.nom + ' acheté : il est dans ton coffre.'); AG.rafraichir(); return true;
  }
  /** Démantèle un objet du coffre en fragments de forge (confirmation à partir de la qualité Épique). */
  function demanteler(o, fermer) {
    var f = O.fragmentsDe(o);
    function fait() { var n = R.demanteler(o); if (n) { AG.son.jouer('coup'); ui.toast(nomObjet(o) + ' démantelé : ' + n + (n > 1 ? ' fragments' : ' fragment') + ' de forge.'); if (fermer) fermer(); AG.rafraichir(); } }
    if (o.qualite >= 2) ui.confirmer('Démanteler « ' + nomObjet(o) + ' » (' + Q[o.qualite].nom + ') en ' + f + ' fragments de forge ? L\'objet disparaît.', fait, { titre: 'Démanteler', oui: 'Démanteler' });
    else fait();
  }
  function demanteleCommuns() {
    var l = AG.etat.coffre.filter(function (x) { return x.qualite === 0 && !x.enchere; }), tot = 0;
    l.forEach(function (x) { tot += R.demanteler(x); });
    if (tot) { AG.son.jouer('coup'); ui.toast(l.length + (l.length > 1 ? ' objets communs démantelés' : ' objet commun démantelé') + ' : ' + tot + ' fragments.'); AG.rafraichir(); }
  }
  function relancer(o) {
    if (!ui.verrouiller()) return;
    var c = O.coutRelance(o);
    if (AG.etat.or < c) { ui.toast(manque(c - AG.etat.or).replace('.', ' pour relancer.')); return; }
    var r = R.relancer(o); if (!r.ok) { ui.toast(r.raison); return; }
    AG.son.jouer(r.ameliore ? 'ok' : 'clic'); ui.toast(r.ameliore ? 'Meilleur tirage : ' + r.avant + ' devient ' + r.apres + ' sur 100.' : 'Pas mieux : l\'objet garde son tirage (' + r.avant + ' sur 100).'); S.flash = r.ameliore; AG.rafraichir();
  }
  function forger(o) {
    if (!ui.verrouiller()) return;
    var c = O.coutForge(o);
    if (c != null && R.fragments() < O.fragmentsForge(o)) { ui.toast('Il te manque ' + (O.fragmentsForge(o) - R.fragments()) + ' fragments : démantèle des objets du coffre.'); return; }
    if (c == null) { ui.toast('Cet objet est déjà au niveau de forge maximum.'); return; }
    if (AG.etat.or < c) { ui.toast(manque(c - AG.etat.or).replace('.', ' pour forger.')); return; }
    if (R.forger(o)) { AG.son.jouer('coup'); ui.toast(o.nom + ' passe au niveau de forge ' + forge(o) + '.'); S.flash = true; AG.rafraichir(); }
  }
  function versOnglet(id) { S.onglet = id; AG.rafraichir(); haut(); }

  // ---------- feuilles
  /** Détail d'un objet du coffre ou de la boutique. mode : 'coffre' | 'boutique' */
  function feuilleObjet(p, o, mode) {
    var porte = p.equip[o.slot], corps = [carte(p, o)];
    if (porte !== o) {
      corps.push(el('div', { class: 'col', style: 'gap:4px' }, el('span', { class: 'doux', style: 'font-size:14px;font-weight:700', text: porte ? 'Par rapport à ' + nomObjet(porte) + ' (' + repere(porte) + '), porté :' : 'Rien n\'est porté à cet emplacement :' }), diffs(o, porte)));
    }
    var actions;
    if (mode === 'boutique') {
      corps.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Prix' }), ui.prix(o.prix)));
      corps.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Dans ta bourse' }), ui.prix(AG.etat.or)));
      if (raison(p, o)) corps.push(el('span', { class: 'ob-raison', role: 'status', text: 'Tu peux l\'acheter, mais pas le porter tout de suite : ' + raison(p, o) + '.' }));
      actions = [{ texte: 'Fermer', style: 'fer' }, { texte: 'Acheter', garder: true, surClic: function (m) { if (acheter(o)) m.fermer(); } }];
    } else {
      corps.push(el('div', { class: 'ligne entre' }, el('span', { text: 'Prix de vente' }), ui.prix(O.prixVente(o))));
      corps.push(el('div', { class: 'ligne entre doux', style: 'font-size:14px' }, el('span', { text: 'Valeur estimée' }), ui.prix(O.valeur(o))));
      corps.push(ui.bouton('Aller à la forge', { style: 'fer', petit: true, icone: 'forge', surClic: function () { m.fermer(); S.forge = o.id; versOnglet('forge'); } }));
      corps.push(ui.bouton('Démanteler (' + O.fragmentsDe(o) + ' fragments)', { style: 'fer', petit: true, icone: 'forge', surClic: function () { demanteler(o, function () { m.fermer(); }); } }));
      if (AG.encheres) corps.push(ui.bouton('Mettre aux enchères', { style: 'fer', petit: true, icone: 'marteau_vente', surClic: function () { m.fermer(); AG.aller('encheres', { onglet: 'vendre', objet: o.id }); } }));
      var rs = raison(p, o);
      if (rs) corps.push(el('span', { class: 'ob-raison', role: 'status', text: 'Équiper est impossible : ' + rs + '.' }));
      actions = [{ texte: 'Vendre', style: 'fer', surClic: function () { vendre(o); } },
        { texte: 'Équiper', desactive: !!rs, surClic: function () { equiper(p, o); } }];
    }
    var m = feuille(mode === 'boutique' ? 'En boutique' : 'Objet du coffre', corps, actions);
    return m;
  }
  /** Feuille d'un emplacement : objet porté et candidats du coffre. */
  function feuilleSlot(p, slot) {
    var porte = p.equip[slot], cands = trier(AG.etat.coffre.filter(function (o) { return o.slot === slot; }), S.tri), corps = [];
    if (porte) {
      corps.push(carte(p, porte));
      if (!etatRequis(p, porte).ok) corps.push(el('span', { class: 'ob-raison', text: 'Tu le portes encore, mais tu ne remplis plus ses prérequis : ' + raison(p, porte) + '.' }));
      corps.push(ui.bouton('Retirer', { style: 'fer', petit: true, surClic: function () { R.retirer(p, slot); AG.son.jouer('clic'); ui.toast(porte.nom + ' rangé dans le coffre.'); m.fermer(); AG.rafraichir(); } }));
    } else corps.push(el('span', { class: 'doux', text: 'Emplacement libre.' }));
    corps.push(el('h3', { class: 'gotique', style: 'margin:6px 0 0;font-size:21px', text: 'Dans le coffre' }));
    if (!cands.length) corps.push(ui.vide('Aucun objet de ce type dans le coffre.', { bouton: { texte: 'Chercher en boutique', surClic: function () { m.fermer(); versOnglet('boutique'); } } }),
      ui.bouton('Monter dans la tour', { style: 'fer', surClic: function () { m.fermer(); AG.aller('tour'); } }));
    cands.forEach(function (o) {
      var q = Q[o.qualite], rs = raison(p, o);
      corps.push(el('div', { class: 'ob-cand' },
        el('div', { class: 'ligne', style: 'align-items:flex-start' }, tuile(o, 42),
          el('div', { class: 'grandir col', style: 'gap:1px' }, el('b', { class: ui.qual(o), style: 'font-size:16.5px;line-height:1.15', text: nomObjet(o) }),
            el('span', { class: 'doux', style: 'font-size:14px', text: q.nom + ' · ' + nomType(o) + ' · niveau ' + (o.niv || 1) + ' · forge ' + forge(o) + '/' + O.NIV_MAX }),
            el('span', { class: 'doux', style: 'font-size:14px', text: 'Tirage ' + (o.tirage == null ? 50 : o.tirage) + ' %' }))),
        diffs(o, porte),
        blocRequis(p, o, true),
        el('div', { class: 'ligne entre' }, rs ? el('span', { class: 'ob-raison', text: 'Équiper impossible' }) : el('span'), ui.bouton('Équiper', { petit: true, desactive: !!rs, surClic: function () { if (equiper(p, o)) m.fermer(); } }))));
    });
    var m = feuille(O.NOMS_SLOT[slot], corps, null);
    return m;
  }

  // ---------- onglet « Porté »
  function ligneSlot(p, slot) {
    var o = p.equip[slot], q = o ? Q[o.qualite] : null, n = AG.etat.coffre.filter(function (x) { return x.slot === slot; }).length;
    return el('button', { type: 'button', class: 'parch ob-ligne', 'aria-label': O.NOMS_SLOT[slot] + (o ? ' : ' + o.nom : ' : libre'), on: { click: function () { AG.son.jouer('clic'); feuilleSlot(p, slot); } } },
      o ? tuile(o, 46) : tuileVide(slot, 46),
      el('div', { class: 'grandir col', style: 'gap:1px;min-width:0' },
        el('span', { class: 'sous', style: 'font-weight:700;font-size:12.5px', text: O.NOMS_SLOT[slot] }),
        o ? el('span', { class: 'nom ' + ui.qual(o), text: o.nom }) : el('span', { class: 'nom', style: 'color:var(--encre2);font-weight:700', text: 'Emplacement libre' }),
        o ? el('span', { class: 'sous ligne', style: 'gap:8px' }, pips(forge(o)), el('span', { text: nomType(o) + ' · niv. ' + (o.niv || 1) + ' · forge ' + forge(o) + '/' + O.NIV_MAX }))
          : el('span', { class: 'sous', text: n ? n + (n > 1 ? ' objets' : ' objet') + ' dans le coffre' : 'Rien dans le coffre' }),
        o && !etatRequis(p, o).ok ? el('span', { class: 'ob-raison', style: 'font-size:14px', text: 'Prérequis non remplis' }) : null),
      el('span', { class: 'ob-fleche' }, ui.icone('fleche', 18)));
  }
  /** Le personnage debout, un emplacement de chaque côté : quatre pièces d'armure à gauche, l'arme et les bijoux à droite. Flèche verte : le coffre contient mieux. */
  function silhouette(p, sp, mieux) {
    function cellule(slot) {
      var o = p.equip[slot], ko = o && !etatRequis(p, o).ok, m = mieux[slot];
      return el('button', { type: 'button', class: 'ob-cel' + (ko ? ' ko' : ''), 'data-multiligne': '1', 'aria-label': O.NOMS_SLOT[slot] + (o ? ' : ' + nomObjet(o) : ' : libre') + (ko ? ', prérequis non remplis' : '') + (m ? ', mieux dans le coffre' : ''), on: { click: function () { AG.son.jouer('clic'); feuilleSlot(p, slot); } } },
        o ? tuile(o, 60) : tuileVide(slot, 60), el('span', { text: O.NOMS_SLOT[slot] }), o && forge(o) ? el('span', { class: 'f', text: '+' + forge(o) }) : null, m ? el('span', { class: 'm' }, ui.icone('monter', 14, '#fff')) : null);
    }
    return el('div', { class: 'ob-sil' }, AG.decors.calques('armes', 'ob-sil-fond').slice(0, 2), el('div', { class: 'ombre' }), el('div', { class: 'sol' }),
      el('img', { class: 'corps', src: AG.img.corps(sp), alt: p.nom + ' en pied' }),
      el('div', { class: 'plaque' }, el('span', { class: 'gotique', text: p.nom }), el('span', { text: 'Rang ' + AG.RANGS[p.rang] }), el('span', { text: 'Puissance ' + U.fmt(R.puissance(p)) })),
      el('div', { class: 'ob-col g' }, ['casque', 'armure', 'gants', 'bottes'].map(cellule)), el('div', { class: 'ob-col d' }, ['arme', 'anneau', 'amulette'].map(cellule)));
  }
  function ongletPorte(p, page) {
    var sp = AG.sprite(p), eff = R.statsEff(p), portes = R.objetsPortes(p), cum = O.cumul(portes), mieux = {}, nbM = 0;
    O.SLOTS.forEach(function (s) { if ((mieux[s] = R.mieuxPour(p, s))) nbM++; });
    page.appendChild(silhouette(p, sp, mieux));
    if (nbM) page.appendChild(ui.bouton('Équiper au mieux', { large: true, icone: 'monter', surClic: ui.garde(function () {
      var r = R.equiperAuMieux(p); AG.son.jouer('ok'); AG.rafraichir();
      ui.toast(r.objets.length + (r.objets.length > 1 ? ' objets équipés' : ' objet équipé') + ' : puissance ' + U.fmt(r.avant) + ' → ' + U.fmt(r.apres) + '.');
    }) }));
    page.appendChild(ui.section('portes', 'Objets portés', el('div', { class: 'ob-lignes' }, O.SLOTS.map(function (s) { return ligneSlot(p, s); })), { resume: portes.length + ' sur ' + O.SLOTS.length + (nbM ? ' · mieux dans le coffre : ' + nbM : '') }));
    var bn = [];
    bn.push(el('div', { class: 'ob-bonus', style: 'padding:0' }, AG.STATS.map(function (s) {
      var b = cum.bonus[s] || 0;
      return el('div', { class: 'ob-stat' }, el('img', { src: AG.img.stat(s), alt: '' }),
        el('div', { style: 'min-width:0' }, el('span', { text: O.NOMS_STAT[s] }),
          el('div', { style: 'display:flex;align-items:baseline' }, el('b', { text: ui.stat(eff.stats[s]) }), el('em', { style: 'color:' + (b ? '#17603A' : 'var(--encre2)'), text: ui.stat(b, true) }))));
    })));
    bn.push(el('div', { class: 'col', style: 'gap:8px;border-top:1px solid rgba(90,54,6,.35);padding-top:10px' }, el('b', { text: 'Effets actifs' }), cum.effets.length ? cum.effets.map(function (e) {
      var d = O.EFFETS[e.id] || {}, t = O.texteEffet(e), i = t.indexOf(' : ');
      return el('div', { class: 'ligne', style: 'align-items:flex-start;gap:8px' },
        etq(d.type === 'majeur' ? 'Majeur' : 'Mineur', d.type === 'majeur' ? '#A9700F' : 'var(--encre2)'),
        el('span', { class: 'grandir', style: 'font-size:15px;line-height:1.25' }, el('b', { text: i > 0 ? t.slice(0, i) + ' : ' : '' }), i > 0 ? t.slice(i + 3) : t));
    }) : [el('span', { class: 'doux', text: 'Aucun effet pour l\'instant. Les objets Épiques et mieux en portent.' })]));
    var tot = AG.STATS.filter(function (x) { return cum.bonus[x]; }).map(function (x) { return '+' + U.fmt(cum.bonus[x]) + ' ' + O.NOMS_STAT[x]; });
    page.appendChild(ui.section('bonus', 'Bonus de l\'équipement', bn, { resume: (tot.join(', ') || 'Aucun bonus') + (cum.effets.length ? ' · ' + cum.effets.length + (cum.effets.length > 1 ? ' effets' : ' effet') : '') }));
    var rel = blocReliques(p); if (rel) page.appendChild(rel);
  }
  /** Reliques : puits d'or de prestige (R.relique, R.acheterRelique), visibles à partir du rang A pour annoncer le but. */
  function blocReliques(p) {
    if (!R.relique || p.rang < 3) return null;
    var n = R.nbReliques(p), tot = AG.RELIQUES.length, r = R.relique(p), pct = Math.round(R.bonusReliques(p) * 1000) / 10;
    var liste = AG.RELIQUES.map(function (d, i) {
      var a = i < n;
      return el('div', { class: 'ligne entre', style: 'gap:8px;font-size:15px;opacity:' + (a ? 1 : 0.75) },
        el('span', { class: 'ligne', style: 'gap:8px;min-width:0' }, el('img', { src: 'img/o_' + (['r_sceau', 'r_couronne', 'r_etendard', 'r_coeur', 'r_oeil'][i] || 'r_sceau') + '.webp', alt: '', style: 'width:40px;height:40px;flex-shrink:0' + (a ? '' : ';filter:grayscale(.75) brightness(.8)') }), ui.icone(a ? 'coche' : 'cadenas', 16), el('b', { text: d.nom })),
        el('span', { class: 'doux', style: 'white-space:nowrap', text: a ? '+' + U.dec(d.pct * 100, 1) + ' % acquis' : U.fmt(d.prix) + ' or · rang ' + AG.RANGS[d.rang] }));
    });
    var corps = [el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Chaque relique donne +' + U.dec(AG.RELIQUES[0].pct * 100, 1) + ' % à toutes tes caractéristiques, pour toujours. On les acquiert dans l\'ordre, une fois chacune.' })].concat(liste);
    if (r) {
      corps.push(ui.bouton(r.ok ? 'Acquérir : ' + r.nom + ' (' + U.fmt(r.prix) + ' or)' : r.nom + ' : ' + U.fmt(r.prix) + ' or', { petit: false, desactive: !r.ok, raison: r.ok ? null : r.raison, surClic: function () {
        ui.confirmer('Acquérir « ' + r.nom + ' » pour ' + U.fmt(r.prix) + ' pièces d\'or ? Toutes tes caractéristiques gagnent ' + U.dec(r.pct * 100, 1) + ' %.', ui.garde(function () {
          var res = R.acheterRelique(p); if (res.ok) { AG.son.jouer('ok'); ui.toast(res.nom + ' acquise.'); AG.rafraichir(); } else ui.toast(res.raison);
        }), { titre: 'Relique', oui: 'Acquérir' });
      } }));
    }
    return ui.section('reliques', 'Reliques', corps, { resume: n + ' sur ' + tot + (pct ? ' · +' + U.dec(pct, 1) + ' %' : '') });
  }

  // ---------- onglet « Coffre »
  function vide(titre, texte, boutons) {
    return el('div', { class: 'bois etat-vide' }, ui.icone('coffre', 56, '#FFD469'), el('span', { class: 't-carte', text: titre }),
      el('p', { text: texte }), boutons ? el('div', { class: 'col', style: 'width:100%;margin-top:6px' }, boutons) : null);
  }
  function ligneObjet(p, o, surClic, droite, plat) {
    var q = Q[o.qualite];
    return el('button', { type: 'button', class: (plat ? '' : 'parch ') + 'ob-ligne', on: { click: function () { AG.son.jouer('clic'); surClic(); } } },
      tuile(o, 48),
      el('div', { class: 'grandir col', style: 'gap:2px;min-width:0' },
        el('span', { class: 'nom ' + ui.qual(o), text: nomObjet(o) }),
        el('span', { class: 'sous', text: q.nom + ' · ' + nomType(o) + ' · niv. ' + (o.niv || 1) + ' · tirage ' + (o.tirage == null ? 50 : o.tirage) + ' %' + (forge(o) ? ' · forge ' + forge(o) : '') }),
        el('span', { class: 'bon', text: resumeBonus(o) }),
        blocRequis(p, o, true)),
      droite || null);
  }
  function ongletCoffre(p, page) {
    var tous = AG.etat.coffre;
    var ctrl = [];
    ctrl.push(el('div', { class: 'ob-filtres' }, [null].concat(O.SLOTS).map(function (s) {
      var on = S.filtre === s;
      return el('button', { type: 'button', class: 'bois ob-filtre' + (on ? ' choisi' : ''), 'aria-pressed': on ? 'true' : 'false', style: on ? 'color:var(--or)' : '', on: { click: function () { AG.son.jouer('clic'); S.filtre = s; AG.rafraichir(); } } },
        s ? el('span', { html: O.icone(s), style: 'display:flex' }) : null, el('span', { text: s ? O.NOMS_SLOT[s] : 'Tous' }));
    })));
    if (!tous.length) {
      page.appendChild(vide('Ton coffre est vide', 'Les objets viennent des étages de la tour (un boss en donne toujours un) et de la boutique. Le coffre est commun à tous tes personnages.', [
        ui.bouton('Voir la boutique', { surClic: function () { versOnglet('boutique'); } }), ui.bouton('Monter dans la tour', { style: 'fer', surClic: function () { AG.aller('tour'); } })]));
      return;
    }
    ctrl.push(el('div', { class: 'col', style: 'gap:4px' }, el('span', { class: 'doux', style: 'font-size:14px;font-weight:700', text: 'Trier par' }),
      el('div', { class: 'ob-tris', role: 'group', 'aria-label': 'Trier le coffre' }, TRIS.map(function (t) {
        var on = S.tri === t.id;
        return el('button', { type: 'button', class: 'bois ob-filtre' + (on ? ' choisi' : ''), 'aria-pressed': on ? 'true' : 'false', style: on ? 'color:var(--or)' : '', on: { click: function () { AG.son.jouer('clic'); S.tri = t.id; AG.rafraichir(); } } }, el('span', { text: t.texte }));
      }))));
    page.appendChild(ui.section('filtres', 'Filtres et tri', ctrl, { matiere: 'bois', resume: (S.filtre ? O.NOMS_SLOT[S.filtre] : 'Tous les emplacements') + ' · tri : ' + TRIS.filter(function (t) { return t.id === S.tri; })[0].texte.toLowerCase() }));
    var l = trier(tous.filter(function (o) { return !S.filtre || o.slot === S.filtre; }), S.tri);
    page.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: tous.length + ' objet' + (tous.length > 1 ? 's' : '') + ' dans le coffre commun' + (S.filtre ? ', ' + l.length + ' pour « ' + O.NOMS_SLOT[S.filtre].toLowerCase() + ' ».' : '.') }));
    if (!l.length) { page.appendChild(vide('Rien ici', 'Aucun objet de ce type dans le coffre.', [ui.bouton('Voir tous les objets', { style: 'fer', petit: true, surClic: function () { S.filtre = null; AG.rafraichir(); } })])); return; }
    AG.ajouter(page, ui.paginer('coffre|' + (S.filtre || '') + '|' + S.tri, l, function (o) {
      return ligneObjet(p, o, function () { feuilleObjet(p, o, 'coffre'); }, el('div', { class: 'col', style: 'align-items:flex-end;gap:4px;flex-shrink:0' },
        S.tri === 'valeur' ? el('span', { style: 'font-size:14px' }, ui.prix(O.valeur(o))) : null, el('span', { class: 'ob-fleche' }, ui.icone('fleche', 18))));
    }, 10));
  }

  // ---------- onglet « Forge »
  /** Relance du tirage : de nouvelles valeurs dans les mêmes fourchettes, on garde la meilleure version. */
  function relanceBloc(o) {
    var c = O.coutRelance(o), t = (O.completer(o), o.tirage == null ? null : Math.round(o.tirage));
    return el('div', { class: 'col', style: 'gap:4px;border-top:1px solid rgba(90,54,6,.45);padding-top:8px' },
      el('b', { text: 'Relancer le tirage' }),
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Retire les valeurs de l\'objet dans leurs fourchettes et garde la meilleure version' + (t != null ? ' (tirage actuel : ' + t + ' sur 100)' : '') + '. Le prix monte à chaque essai.' }),
      el('div', { class: 'ligne entre' }, el('span', { text: 'Coût' }), ui.prix(c)),
      ui.bouton('Relancer', { style: 'fer', petit: true, classe: 'h44', desactive: AG.etat.or < c, surClic: function () { relancer(o); } }));
  }
  function ongletForge(p, page) {
    var portes = R.objetsPortes(p).sort(tri), coffre = AG.etat.coffre.slice().sort(tri), tous = portes.concat(coffre);
    if (!tous.length) {
      page.appendChild(vide('Rien à forger', 'La forge améliore un objet porté ou rangé dans le coffre. Trouve ou achète ton premier objet.', [ui.bouton('Voir la boutique', { surClic: function () { versOnglet('boutique'); } })]));
      return;
    }
    var communs = AG.etat.coffre.filter(function (x) { return x.qualite === 0; });
    page.appendChild(el('div', { class: 'bois col', style: 'padding:10px 12px;gap:4px' },
      el('div', { class: 'ligne entre' }, el('b', { text: 'Fragments de forge' }), el('b', { style: 'font-size:18px;color:var(--or)', text: String(R.fragments()) })),
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Chaque niveau de forge demande de l\'or et des fragments. Démantèle les objets du coffre dont tu n\'as plus l\'usage.' }),
      communs.length ? ui.bouton('Démanteler les ' + communs.length + ' objets communs', { style: 'fer', petit: true, classe: 'h44', surClic: demanteleCommuns }) : null));
    var o = tous.filter(function (x) { return x.id === S.forge; })[0];
    if (!o) o = tous.filter(function (x) { return forge(x) < O.NIV_MAX; })[0] || tous[0];
    S.forge = o.id;
    var q = Q[o.qualite], cout = O.coutForge(o), max = cout == null, av = O.bonus(o), ap = av, riche = !max && AG.etat.or >= cout, nfrag = max ? 0 : O.fragmentsForge(o), assez = max || R.fragments() >= nfrag;
    if (!max) { var c = U.copie(o); O.forger(c); ap = O.bonus(c); }
    var cles = AG.STATS.filter(function (s) { return av[s] || ap[s]; });
    var panneau = el('div', { class: 'parch ob-forge' + (S.flash ? ' flash' : '') },
      el('div', { class: 'ligne', style: 'align-items:flex-start;gap:12px' }, tuile(o, 56),
        el('div', { class: 'grandir col', style: 'gap:4px' },
          el('b', { class: ui.qual(o), style: 'font-size:20px;line-height:1.1', text: nomObjet(o) }),
          el('span', { class: 'doux', style: 'font-size:14px', text: q.nom + ' · ' + nomType(o) + ' · niveau d\'objet ' + (o.niv || 1) + (p.equip[o.slot] === o ? ' · porté' : ' · dans le coffre') }),
          el('div', { class: 'ligne', style: 'gap:8px' }, pips(forge(o)), el('b', { style: 'font-size:14px', text: 'Forge ' + forge(o) + ' sur ' + O.NIV_MAX })))),
      el('div', { class: 'ob-avap' }, cles.map(function (s) {
        return [el('span', { style: 'font-weight:700', text: O.NOMS_STAT[s] }),
          el('span', { style: 'text-align:right;font-weight:800;white-space:nowrap' }, String(av[s] || 0), el('span', { class: 'fl', text: max ? '' : '→' }),
            max ? null : el('span', { style: 'color:' + (ap[s] > av[s] ? '#17603A' : 'var(--encre)'), text: String(ap[s] || 0) }))];
      })),
      (o.effets || []).length ? el('span', { class: 'doux', style: 'font-size:14px', text: 'Les effets spéciaux ne changent pas.' }) : null,
      max ? el('div', { class: 'ligne', style: 'gap:8px;font-weight:800;color:#A9700F' }, ui.icone('etoile', 20), el('span', { text: 'Niveau maximum atteint : cet objet ne peut plus être forgé.' }))
        : el('div', { class: 'col', style: 'gap:2px' },
          el('div', { class: 'ligne entre' }, el('span', { text: 'Coût' }), ui.prix(cout)),
          el('div', { class: 'ligne entre' }, el('span', { text: 'Fragments de forge' }), el('b', { style: assez ? '' : 'color:var(--rouge2)', text: nfrag + ' (tu en as ' + R.fragments() + ')' })),
          el('div', { class: 'ligne entre doux', style: 'font-size:14px' }, el('span', { text: 'Dans ta bourse' }), el('b', { style: riche ? '' : 'color:var(--rouge2)', text: U.fmt(AG.etat.or) + (riche ? '' : ' (il manque ' + U.fmt(cout - AG.etat.or) + ')') })),
          assez ? null : el('span', { class: 'ob-raison', role: 'status', text: 'Démantèle des objets du coffre pour obtenir des fragments.' })),
      ui.bouton(max ? 'Niveau maximum' : 'Forger', { large: true, desactive: max, icone: 'forge', surClic: function () { forger(o); } }),
      relanceBloc(o));
    S.flash = false;
    page.appendChild(panneau);
    page.appendChild(el('h2', { class: 'titre t3 ob-sec', text: 'Choisis un objet' }));
    AG.ajouter(page, ui.paginer('forge', tous, function (x) {
      var qx = Q[x.qualite], on = x.id === o.id;
      return (el('button', { type: 'button', class: 'parch ob-ligne' + (on ? ' choisi' : ''), style: 'min-height:56px', 'aria-pressed': on ? 'true' : 'false', on: { click: function () { AG.son.jouer('clic'); S.forge = x.id; AG.rafraichir(); haut(); } } },
        tuile(x, 40),
        el('div', { class: 'grandir col', style: 'gap:1px;min-width:0' }, el('span', { class: 'nom ' + ui.qual(x), style: 'font-size:15.5px', text: x.nom }),
          el('span', { class: 'sous ligne', style: 'gap:8px' }, pips(forge(x)), el('span', { text: nomType(x) + ' · niv. ' + (x.niv || 1) + (p.equip[x.slot] === x ? ' · porté' : '') + (forge(x) >= O.NIV_MAX ? ' · maximum' : '') })))));
    }, 8));
  }

  // ---------- onglet « Boutique »
  function ongletBoutique(p, page) {
    var stock = R.boutique(p);
    page.appendChild(el('div', { class: 'bois col', style: 'padding:10px 12px;gap:2px' },
      el('div', { class: 'ligne entre' }, el('span', { class: 'gotique', style: 'font-size:23px;color:var(--or)', text: 'Stock du jour' }), el('span', { class: 'ligne', style: 'gap:6px;font-size:14px;font-weight:700' }, ui.icone('horloge', 18, '#FFD469'), 'encore ' + U.duree(AG.avantMinuit()))),
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Le stock change chaque nuit à 4 h.' })));
    var cr = R.coutRelanceBoutique(p);
    page.appendChild(ui.bouton('Renouveler l\'étal : ' + U.fmt(cr) + ' or', { style: 'fer', petit: true, classe: 'h44', desactive: AG.etat.or < cr, surClic: function () { if (!ui.verrouiller()) return; if (R.relancerBoutique(p)) { AG.son.jouer('or'); ui.toast('Nouvel étal.'); AG.rafraichir(); } } }));
    if (!stock.length) { page.appendChild(vide('Tout est vendu', 'Reviens après 4 h : l\'étal sera garni de nouveau.', null)); return; }
    stock.forEach(function (o) {
      var porte = p.equip[o.slot], ok = AG.etat.or >= o.prix;
      page.appendChild(el('div', { class: 'parch col', style: 'padding:0 0 10px;gap:0' },
        ligneObjet(p, o, function () { feuilleObjet(p, o, 'boutique'); }, null, true),
        el('div', { class: 'ligne entre', style: 'padding:0 10px;align-items:flex-end;gap:10px' },
          el('div', { class: 'grandir col', style: 'gap:3px;min-width:0' }, el('span', { class: 'doux', style: 'font-size:14px;font-weight:700', text: porte ? 'Par rapport à l\'objet porté' : 'Emplacement libre' }), diffs(o, porte)),
          el('div', { class: 'col', style: 'align-items:flex-end;gap:4px;flex-shrink:0' },
            el('span', { style: 'font-size:16px;' + (ok ? '' : 'color:var(--rouge2)') }, ui.prix(o.prix)),
            ui.bouton('Acheter', { petit: true, surClic: function () { acheter(o); } })))));
    });
  }

  // ---------- onglet « Mystère »
  var COFFRE_SVG = '<svg class="ob-my-coffre" viewBox="0 0 160 140" aria-hidden="true">' +
    '<ellipse cx="80" cy="128" rx="68" ry="9" fill="rgba(0,0,0,.45)"/>' +
    '<rect x="20" y="62" width="120" height="62" rx="6" fill="#6B4423" stroke="#2B1A0C" stroke-width="3"/>' +
    '<path d="M22 84H138M22 104H138" stroke="#3E2610" stroke-width="2.5" opacity=".7"/>' +
    '<rect x="38" y="62" width="14" height="62" fill="#4C4352" stroke="#17121C" stroke-width="2"/><rect x="108" y="62" width="14" height="62" fill="#4C4352" stroke="#17121C" stroke-width="2"/>' +
    '<g class="ob-my-couvercle"><path d="M20 62V46Q20 24 80 24Q140 24 140 46V62Z" fill="#7C522C" stroke="#2B1A0C" stroke-width="3"/>' +
    '<path d="M30 40Q80 22 130 40" fill="none" stroke="#9B6A3C" stroke-width="3" opacity=".7"/>' +
    '<rect x="38" y="28" width="14" height="34" fill="#4C4352" stroke="#17121C" stroke-width="2"/><rect x="108" y="28" width="14" height="34" fill="#4C4352" stroke="#17121C" stroke-width="2"/></g>' +
    '<rect x="68" y="56" width="24" height="26" rx="4" fill="#F6C650" stroke="#5A3606" stroke-width="3"/><circle cx="80" cy="66" r="3.6" fill="#3A2108"/><rect x="78.4" y="66" width="3.2" height="9" fill="#3A2108"/></svg>';

  function ecartTexte(niv, lim) { var e = O.ecartMystere(niv, lim.nivMax); return e ? 'de niveau ' + (niv - e) + ' à ' + (niv + e) : 'de niveau ' + niv; }
  function phraseMystere(p, niv, q, lim) {
    var chance = O.chanceMonte(q, lim.qualiteMax), nom = Q[q].nom, nb = Math.round(chance * 100);
    var l = [el('span', { text: 'Un objet ' }), el('b', { class: ui.qual(q), text: nom }), el('span', { text: (q < 4 ? ' au moins' : '') + ', ' + ecartTexte(niv, lim) + ', emplacement au hasard.' })];
    if (chance > 0) l.push(el('span', { text: ' ' + nb + ' % de chances qu\'il soit ' }), el('b', { class: ui.qual(q + 1), text: Q[q + 1].nom }), el('span', { text: '.' }));
    else if (q < 4) l.push(el('span', { class: 'doux', text: ' Pas de montée possible : ' + Q[q + 1].nom + ' demande le rang ' + AG.RANGS[O.MYST_RANG_QUALITE[q + 1]] + '.' }));
    return el('p', { class: 'ob-my-phrase', style: 'margin:0' }, l);
  }
  function pasNiveau(p, d, lim) {
    var n = Math.max(1, Math.min(lim.nivMax, S.my.niv + d));
    if (n !== S.my.niv) { S.my.niv = n; AG.rafraichir(); }
  }
  function ongletMystere(p, page) {
    var lim = R.limitesMystere(p), m = S.my;
    if (m.niv == null || m.niv > lim.nivMax) m.niv = lim.nivMax;
    if (m.niv < 1) m.niv = 1;
    if (m.q == null || m.q > lim.qualiteMax) m.q = Math.min(2, lim.qualiteMax);
    var niv = m.niv, q = m.q, prix = R.prixMystere(p, niv, q), or = AG.etat.or, riche = or >= prix;
    page.appendChild(el('div', { class: 'bois ob-my-entete' },
      el('span', { class: 'gotique', style: 'font-size:23px;color:var(--or)', text: 'Objets mystère' }),
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Tu paies, tu ne sais pas ce qu\'il y a dedans. Plus le niveau et la qualité sont hauts, plus c\'est cher.' })));
    // niveau
    var pas = function (txt, d, label) {
      var coupe = d < 0 ? niv <= 1 : niv >= lim.nivMax;
      return el('button', { type: 'button', class: 'fer ob-my-pas', disabled: coupe, 'aria-label': label, text: txt, on: { click: function () { AG.son.init(); AG.son.jouer('clic'); pasNiveau(p, d, lim); } } });
    };
    page.appendChild(el('div', { class: 'parch ob-my-sec' },
      el('div', { class: 'ligne entre' }, el('b', { style: 'font-size:17px', text: 'Niveau de l\'objet' }), el('span', { class: 'doux', style: 'font-size:14px', text: 'de 1 à ' + lim.nivMax })),
      el('div', { class: 'ob-my-niv' }, pas('−5', -5, 'Baisser de cinq niveaux'), pas('−1', -1, 'Baisser d\'un niveau'),
        el('div', { class: 'ob-my-val', role: 'status', 'aria-live': 'polite' }, String(niv), el('small', { text: 'Rang ' + AG.RANGS[O.rangDeNiv(niv)] })),
        pas('+1', 1, 'Monter d\'un niveau'), pas('+5', 5, 'Monter de cinq niveaux')),
      ui.bouton('Mon niveau (' + lim.nivMax + ')', { style: 'fer', petit: true, desactive: niv === lim.nivMax, surClic: function () { m.niv = lim.nivMax; AG.rafraichir(); } }),
      el('span', { class: 'doux', style: 'font-size:14px;line-height:1.25', text: 'Ton maximum : ton étage le plus haut dans la tour (' + (p.tour.max || 0) + ') plus 5, sans dépasser les niveaux de ton rang.' })));
    // qualité
    page.appendChild(el('div', { class: 'bois ob-my-sec' }, el('b', { style: 'font-size:16.5px;color:var(--or)', text: 'Qualité visée' }),
      el('div', { class: 'ob-my-q3', role: 'group', 'aria-label': 'Qualité visée' }, Q.map(function (qu, i) {
        var ferme = i > lim.qualiteMax, on = i === q;
        return el('button', { type: 'button', class: 'ob-my-q' + (on ? ' on' : '') + (ferme ? ' ferme' : ''), style: '--q:' + CLAIRES[i], 'aria-pressed': on ? 'true' : 'false', 'aria-disabled': ferme ? 'true' : 'false',
          'aria-label': qu.nom + (ferme ? ', ' + lim.raisons[i] : ', ' + U.fmt(R.prixMystere(p, niv, i)) + ' pièces d\'or'),
          on: { click: function () { if (ferme) { AG.son.jouer('rate'); ui.toast(qu.nom + ' : ' + lim.raisons[i].toLowerCase() + '.'); return; } AG.son.init(); AG.son.jouer('clic'); m.q = i; AG.rafraichir(); } } },
          el('b', null, el('i'), qu.nom), el('span', { text: ferme ? lim.raisons[i] : U.fmt(R.prixMystere(p, niv, i)) + ' or' }));
      }))));
    // ce qu'on peut obtenir
    page.appendChild(el('div', { class: 'parch ob-my-sec' }, phraseMystere(p, niv, q, lim),
      el('span', { class: 'ob-my-pari', text: 'C\'est un pari : en moyenne, l\'objet obtenu se revend à environ ' + Math.round(100 / O.MYST_MARGE) + ' % du prix. ' + (q < 4 ? 'Un beau tirage ou une montée de qualité peut rapporter bien plus.' : 'Un très beau tirage peut rapporter plus.') })));
    // achat (collé en bas)
    page.appendChild(el('div', { class: 'bois ob-my-achat' },
      el('div', { class: 'px' }, el('b', null, el('img', { src: AG.img.stat('or'), alt: '' }), el('span', { text: U.fmt(prix) })),
        riche ? el('span', { text: 'Tu as ' + U.fmt(or) + ' pièces d\'or' }) : el('span', { class: 'manque', role: 'status', text: 'Il te manque ' + U.fmt(prix - or) + ' pièces d\'or (tu as ' + U.fmt(or) + ')' })),
      ui.bouton('Acheter', { desactive: !riche, surClic: function () { acheterMystere(p, niv, q); } })));
    // historique
    var h = (AG.etat.mystere && AG.etat.mystere.hist) || [];
    page.appendChild(el('h2', { class: 'titre t3 ob-sec', text: 'Derniers achats' }));
    page.appendChild(el('div', { class: 'parch ob-my-sec' }, h.length ? h.map(function (x) {
      var qo = Q[x.qualite] || Q[0], qp = Q[x.payee] || Q[0];
      return el('div', { class: 'col', style: 'gap:1px' },
        el('div', { class: 'ob-my-hist q' + (x.payee | 0) }, el('i'), el('span', { text: qp.nom }), el('span', { class: 'fl', text: '→' }), el('b', { class: ui.qual(x), style: 'min-width:0', text: x.nom })),
        el('span', { class: 'doux', style: 'font-size:14px;padding-left:19px', text: qo.nom + (x.qualite > x.payee ? ' (un cran de mieux)' : '') + ' · niveau ' + x.nivObjet + ' · payé ' + U.fmt(x.prix) + ', valeur ' + U.fmt(x.valeur) }));
    }) : [el('span', { class: 'doux', text: 'Aucun achat pour l\'instant.' })]));
  }

  function reduit() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function acheterMystere(p, niv, q) {
    if (!ui.verrouiller()) return;
    var m = S.my;
    if (m.verrou) return;   // un seul achat à la fois : le verrou tient jusqu'à la fiche
    var prix = R.prixMystere(p, niv, q);
    if (AG.etat.or < prix) { ui.toast(manque(prix - AG.etat.or)); return; }
    m.verrou = true;
    var r = R.acheterMystere(p, niv, q);
    if (!r.ok) { m.verrou = false; ui.toast(r.raison); return; }
    AG.son.init(); AG.son.jouer('or');
    AG.rafraichir();
    revelation(p, r, niv, q);
  }
  /** Mise en scène de 1,2 s au plus (passable d'un toucher), puis la fiche. Sans animation si l'utilisateur la réduit. */
  function revelation(p, r, niv, q) {
    var m = S.my, o = r.objet, fini = false, ouvert = false, t1 = null, t2 = null, voile = null;
    function ouvrir() { if (ouvert) return; ouvert = true; AG.son.jouer('coup'); if (r.monte) AG.son.jouer('parfait'); }
    function montrer() {
      if (fini) return; fini = true; clearTimeout(t1); clearTimeout(t2); ouvrir();
      if (voile && voile.parentNode) voile.parentNode.removeChild(voile);
      m.scene = null; m.verrou = false;
      ficheMystere(p, r, niv, q);
    }
    if (reduit()) { montrer(); return; }
    voile = el('button', { type: 'button', class: 'ob-my-voile' + (r.monte ? ' fort' : ''), style: '--q:' + CLAIRES[o.qualite], 'aria-label': 'Ouverture du coffre mystère. Touche pour passer.', on: { click: montrer } },
      el('div', { class: 'ob-my-scene' }, el('div', { class: 'ob-my-eclat' }), el('div', { class: 'ob-my-anneau' }), el('span', { html: COFFRE_SVG, style: 'display:flex' })),
      el('span', { class: 'ob-my-passer', text: 'Touche pour passer' }));
    m.scene = voile; document.getElementById('app').appendChild(voile);
    t1 = setTimeout(ouvrir, 640); t2 = setTimeout(montrer, 1150);
  }
  /** Fiche de l'objet obtenu. */
  function ficheMystere(p, r, niv, q) {
    var o = r.objet, porte = p.equip[o.slot], qo = Q[o.qualite], rs = raison(p, o), plus = r.valeur - r.prix, pct = Math.round(100 * r.valeur / r.prix);
    var corps = [];
    if (r.monte) corps.push(el('div', { class: 'ob-my-banniere' }, ui.icone('etoile', 22), el('span', { text: 'Un cran de mieux : ' + qo.nom + ' au lieu de ' + Q[q].nom + ' !' })));
    corps.push(carte(p, o));
    corps.push(el('div', { class: 'col', style: 'gap:4px' }, el('span', { class: 'doux', style: 'font-size:14px;font-weight:700', text: porte ? 'Par rapport à ' + nomObjet(porte) + ' (' + repere(porte) + '), porté :' : 'Rien n\'est porté à cet emplacement :' }), diffs(o, porte)));
    var gagne = r.valeur > r.prix;
    corps.push(el('div', { class: 'ob-my-bilan' },
      el('div', { class: 'ligne entre' }, el('span', { text: 'Prix payé' }), ui.prix(r.prix)),
      el('div', { class: 'ligne entre' }, el('span', { text: 'Valeur estimée' }), ui.prix(r.valeur)),
      el('span', { class: 'ob-my-verdict ' + (gagne ? 'plus' : 'moins'), role: 'status', text: r.valeur === r.prix ? 'Autant que le prix payé.' : gagne ? 'Bon tirage : ' + U.fmt(plus) + ' pièces d\'or de plus que le prix (' + pct + ' %).' : 'Moins que le prix : ' + U.fmt(-plus) + ' pièces d\'or de moins (' + pct + ' %).' })));
    if (rs) corps.push(el('span', { class: 'ob-raison', role: 'status', text: 'Équiper est impossible : ' + rs + '.' }));
    var encore = R.prixMystere(p, niv, q), peut = AG.etat.or >= encore;
    corps.push(el('span', { class: 'doux', style: 'font-size:14px', text: peut ? 'Encore un : ' + U.fmt(encore) + ' pièces d\'or (tu en as ' + U.fmt(AG.etat.or) + ').' : 'Encore un : ' + U.fmt(encore) + ' pièces d\'or. ' + manque(encore - AG.etat.or) }));
    var actions = [{ texte: 'Équiper', desactive: !!rs, surClic: function () { equiper(p, o); } }];
    if (AG.encheres) actions.push({ texte: 'Mettre aux enchères', style: 'fer', surClic: function () { AG.aller('encheres', { onglet: 'vendre', objet: o.id }); } });
    actions.push({ texte: 'Encore un', style: 'fer', desactive: !peut, surClic: function () { acheterMystere(p, niv, q); } });
    actions.push({ texte: 'Fermer', style: 'fer' });
    var f = feuille('Objet mystère', corps, actions);
    f.noeud.classList.add('q' + (o.qualite | 0)); f.noeud.style.borderTop = '4px solid var(--q)';
    return f;
  }

  // ---------- écran
  AG.ecran('equipement', {
    nav: null,
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      if (!S.pret) { S.pret = true; S.onglet = (prm && prm.onglet) || 'porte'; S.filtre = null; S.forge = (prm && prm.objet) || null; S.flash = false; }
      var page = el('div', { class: 'ob-page' });
      v.appendChild(ui.entete('Équipement', { retour: true, droite: ui.bourse() }));
      if (AG.guide && AG.guide.bandeau) AG.ajouter(v, AG.guide.bandeau('equipement'));
      var rangee = ui.onglets([{ id: 'porte', texte: 'Porté' }, { id: 'coffre', texte: 'Coffre' }, { id: 'forge', texte: 'Forge' }, { id: 'boutique', texte: 'Boutique' }, { id: 'mystere', texte: 'Mystère' }], S.onglet, versOnglet);
      rangee.className += ' ob-onglets5'; ui.defile(rangee); page.appendChild(rangee);
      if (S.onglet === 'coffre') ongletCoffre(p, page);
      else if (S.onglet === 'forge') ongletForge(p, page);
      else if (S.onglet === 'boutique') ongletBoutique(p, page);
      else if (S.onglet === 'mystere') ongletMystere(p, page);
      else ongletPorte(p, page);
      v.appendChild(page);
    },
    quitter: function () { S.pret = false; S.my.verrou = false; if (S.my.scene && S.my.scene.parentNode) S.my.scene.parentNode.removeChild(S.my.scene); S.my.scene = null; }
  });
})();
