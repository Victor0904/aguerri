/* Aguerri — écran de l'hôtel des ventes : acheter, mes offres, vendre, à récupérer (logique dans encheres.js). */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, O = AG.objets, Q = O.QUALITES, Ae = AG.encheres;

  // ---------- style
  var CSS = [
    '.ev-page{flex:0 0 auto;display:flex;flex-direction:column;gap:10px;padding:10px 16px 24px}',
    '.ev-page>*{flex-shrink:0}',
    '.ev-base{display:flex;align-items:center;gap:8px;font-size:14px;line-height:1.25;color:var(--ivoire2);padding:0 2px}',
    '.ev-base i{width:9px;height:9px;border-radius:50%;flex-shrink:0;background:#8E879A}',
    '.ev-base.on i{background:#5FBF86;box-shadow:0 0 6px #5FBF86}',
    '.ev-tabs button{position:relative;font-size:14px;padding:0 1px;white-space:nowrap}',
    '@media (max-width:380px){.ev-entete .titre.t1{font-size:max(14px,5.8vw)}}',
    '.ev-pastille{position:absolute;top:-7px;right:-1px;min-width:20px;height:20px;border-radius:10px;background:#B5301F;border:2px solid #FFD469;color:#fff;font-size:12.5px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}',
    '.ev-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '.ev-chips::-webkit-scrollbar{display:none}',
    '.ev-chip{display:flex;align-items:center;justify-content:center;gap:5px;flex:0 0 auto;min-height:44px;padding:0 12px;font-size:14px;font-weight:700;color:var(--ivoire);white-space:nowrap}',
    '.ev-chip svg{width:18px;height:18px}',
    '.ev-chip.choisi{color:var(--or)}',
    '.ev-outils{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.ev-select{min-height:44px;border-radius:10px;border:2px solid var(--or3,#A9700F);background:#2A180D;color:var(--ivoire);font-size:14.5px;font-weight:700;padding:0 8px;width:100%}',
    '.ev-tuile{display:flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:8px;background:radial-gradient(circle at 50% 35%,#4A4056,#1C1624 80%);border:2px solid var(--q,#B9B2A6);box-shadow:inset 0 0 10px rgba(0,0,0,.7),0 2px 5px rgba(0,0,0,.45);color:var(--q,#B9B2A6)}',
    '.ev-tuile svg{width:62%;height:62%}',
    '.ev-tuile img{width:88%!important;height:88%!important}',
    '.ev-ligne{display:flex;align-items:center;gap:10px;width:100%;min-height:76px;padding:8px 10px;text-align:left;font-family:inherit;font-size:15px;color:var(--encre)}',
    '.ev-ligne:active{filter:brightness(.94)}',
    '.ev-ligne:not(.parch){background:none;border:0}',
    '.ev-nom{font-weight:800;font-size:16px;line-height:1.15}',
    '.ev-sous{font-size:14px;line-height:1.25;color:var(--encre2)}',
    '.ev-prix{font-size:14.5px;line-height:1.25;font-weight:700}',
    '.ev-droite{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;text-align:right}',
    '.ev-t{font-weight:800;font-size:15px;white-space:nowrap}',
    '.ev-t.vite{color:var(--rouge2)}',
    '.ev-etq{display:inline-flex;align-items:center;border-radius:5px;padding:0 6px;font-size:12.5px;font-weight:800;border:1.5px solid currentColor;line-height:1.35;white-space:nowrap}',
    '.ev-etq.ok{color:#17603A}.ev-etq.ko{color:var(--rouge2)}.ev-etq.joueur{color:#1C3A8A}.ev-etq.gris{color:var(--encre2)}',
    '.ev-vide{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:20px 18px}',
    '.ev-feuille{border-radius:14px 14px 0 0;padding-bottom:20px;animation:ev-monte .22s ease-out}',
    '.ev-bloc{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:8px;background:rgba(90,58,22,.13);border:1px solid rgba(90,58,22,.45)}',
    '.ev-grille{display:grid;grid-template-columns:44px 1fr 44px;gap:6px;align-items:center}',
    '.ev-champ{min-height:48px;border-radius:8px;border:2px solid #7A4A0C;background:#FFF6DA;color:var(--encre);font-size:20px;font-weight:800;text-align:center;width:100%;min-width:0}',
    '.ev-pm{min-width:44px;min-height:48px;padding:0}',
    '.ev-lignes{display:flex;flex-direction:column;gap:2px;font-size:14.5px;line-height:1.3}',
    '.ev-req .ok{color:#17603A;font-weight:800}.ev-req .ko{color:var(--rouge2);font-weight:800}',
    '.ev-diffs{display:flex;flex-wrap:wrap;gap:4px 6px}',
    '.ev-diff{border-radius:5px;padding:0 7px;font-size:14px;font-weight:800;line-height:1.4;white-space:nowrap}',
    '.ev-diff.plus{color:#17603A;background:rgba(52,168,102,.2)}.ev-diff.moins{color:#8E2418;background:rgba(181,48,31,.15)}.ev-diff.egal{color:var(--encre2);background:rgba(90,64,40,.12)}',
    '.ev-msg{font-size:14px;font-weight:800;line-height:1.25;color:var(--rouge2)}',
    '.ev-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    '.ev-seg button{min-height:46px;border-radius:8px;font-weight:800;font-size:15px;border:2px solid #7A4A0C;background:rgba(255,246,218,.6);color:var(--encre)}',
    '.ev-seg button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8,#F6C650 40%,#DE9C2C 70%,#A9700F);color:#3A2108}',
    '.ev-rapide{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    '.ev-jr{display:flex;gap:8px;font-size:14px;line-height:1.3;padding:5px 0;border-bottom:1px solid rgba(90,64,40,.25)}',
    '.ev-jr:last-child{border-bottom:0}.ev-jr b{flex-shrink:0;color:var(--encre2);font-weight:700;min-width:62px}',
    '@keyframes ev-monte{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}'
  ].join('');
  (function () { if (document.getElementById('css-ev')) return; var s = document.createElement('style'); s.id = 'css-ev'; s.textContent = CSS; document.head.appendChild(s); })();

  var CLAIRES = ['#B9B2A6', '#4F86F0', '#B06CF0', '#F0A030', '#E9559E'];
  var ST = { onglet: 'acheter', slot: null, qual: null, portable: false, tri: 'fin', fiche: null, chargeFait: false };

  // ---------- éléments communs
  function fmt(n) { return U.fmt(n); }
  function forge(o) { return O.niveauForge(o); }
  function nomObjet(o) { return o.nom + (forge(o) ? ' +' + forge(o) : ''); }
  function nomType(o) { var d = O.TYPES[o.type]; return d ? d.nom : O.NOMS_SLOT[o.slot]; }
  function tuile(o, t) { return el('span', { class: 'ev-tuile', style: 'width:' + t + 'px;height:' + t + 'px;--q:' + CLAIRES[o.qualite], html: O.icone(o) }); }
  function etq(texte, cls) { return el('span', { class: 'ev-etq ' + (cls || 'gris'), text: texte }); }
  function temps(fin) { var ms = fin - Ae.maintenant(); return ms <= 0 ? 'Terminée' : U.duree(ms); }
  function spanTemps(fin) { var ms = fin - Ae.maintenant(); return el('span', { class: 'ev-t' + (ms < 600000 ? ' vite' : ''), 'data-fin': String(fin), text: temps(fin) }); }
  function nomMeneur(x, moi) {
    if (x.meneur == null) return '';
    if (x.meneur === 'moi') return 'toi';
    if (x.meneur === 'sim') return 'un acheteur du marché';
    var d = Ae._docs()[x.meneur]; return d ? d.nom : 'un joueur';
  }
  function vendeurTexte(x) { return x.src === 'joueur' ? x.vendeur.nom : x.src === 'jeu' ? x.vendeur.nom : 'toi'; }
  function chipsClic(on, cls, texte, icone, surClic, couleur) {
    return el('button', { type: 'button', class: 'bois ev-chip' + (on ? ' choisi' : ''), 'aria-pressed': on ? 'true' : 'false', style: couleur ? 'color:' + couleur : '', on: { click: function () { AG.son.jouer('clic'); surClic(); } } },
      icone ? el('span', { html: icone, style: 'display:flex' }) : null, el('span', { text: texte }));
  }
  function vide(titre, texte) {
    return el('div', { class: 'bois etat-vide' }, ui.icone('marteau_vente', 54, '#FFD469'), el('span', { class: 't-carte', text: titre }), el('p', { text: texte }));
  }
  function feuille(titre, corps, actions) {
    var m = ui.modale({ titre: titre, corps: corps, actions: actions });
    var voile = m.noeud.parentNode; voile.style.alignItems = 'flex-end'; voile.style.padding = '0';
    m.noeud.className += ' ev-feuille'; m.noeud.style.maxHeight = '92%';
    return m;
  }
  function diffs(neuf, ancien) {
    var a = O.bonus(neuf), b = ancien ? O.bonus(ancien) : {}, l = [];
    AG.STATS.forEach(function (s) { var d = (a[s] || 0) - (b[s] || 0); if (d) l.push({ d: d, t: (d > 0 ? '+' : '−') + Math.abs(d) + ' ' + O.NOMS_STAT[s] }); });
    var ea = {}, eb = {};
    (neuf.effets || []).forEach(function (e) { ea[e.id] = 1; }); ((ancien && ancien.effets) || []).forEach(function (e) { eb[e.id] = 1; });
    Object.keys(ea).forEach(function (id) { if (!eb[id]) l.push({ d: 0.5, t: '+ ' + ((O.EFFETS[id] || {}).nom || id) }); });
    Object.keys(eb).forEach(function (id) { if (!ea[id]) l.push({ d: -0.5, t: '− ' + ((O.EFFETS[id] || {}).nom || id) }); });
    l.sort(function (x, y) { return y.d - x.d; });
    if (!l.length) return el('div', { class: 'ev-diffs' }, el('span', { class: 'ev-diff egal', text: 'Mêmes bonus' }));
    return el('div', { class: 'ev-diffs' }, l.map(function (x) { return el('span', { class: 'ev-diff ' + (x.d > 0 ? 'plus' : 'moins'), text: x.t }); }));
  }
  function requisBloc(p, o) {
    var r = O.peutPorter(o, p), m = {}, l = [];
    r.manque.forEach(function (x) { m[x.stat] = x; });
    O.detail(o).requis.forEach(function (q) {
      var ok = !m[q.stat];
      l.push(el('span', { class: ok ? 'ok' : 'ko', text: ok ? 'Requiert ' + q.nom + ' ' + q.requis + ' : rempli (tu as ' + Math.floor(p.stats[q.stat] || 0) + ')' : O.texteRequis(q.stat, q.requis, Math.floor(p.stats[q.stat] || 0)) }));
    });
    if (m.rang) l.push(el('span', { class: 'ko', text: O.texteRequis('rang', o.rang) }));
    return l.length ? el('div', { class: 'ev-lignes ev-req' }, l) : null;
  }
  function entree(valeurInitiale) {
    return el('input', { type: 'text', inputmode: 'numeric', class: 'ev-champ', autocomplete: 'off', value: String(valeurInitiale), 'aria-label': 'Montant en pièces d\'or' });
  }
  function lire(champ) { return Math.floor(Number(String(champ.value).replace(/[^\d]/g, '')) || 0); }
  /** − / champ / + ; le pas suit la taille du montant. */
  function groupe(champ, pas, bornes) {
    var moins = ui.bouton(null, { style: 'fer', icone: 'moins', classe: 'ev-pm', surClic: function () { champ.value = String(Math.max(bornes().min || 1, lire(champ) - pas())); } });
    var plus = ui.bouton(null, { style: 'fer', icone: 'plus', classe: 'ev-pm', surClic: function () { champ.value = String(lire(champ) + pas()); } });
    moins.setAttribute('aria-label', 'Moins'); plus.setAttribute('aria-label', 'Plus');
    return el('div', { class: 'ev-grille' }, moins, champ, plus);
  }

  // ---------- ligne de vente
  function statutChip(x) {
    if (x.src === 'jeu') return null;
    return etq('Joueur', 'joueur');
  }
  function ligneVente(x, p, surClic, extra, plat) {
    var o = x.objet, q = Q[o.qualite], offre = x.n > 0 ? 'Offre : ' + fmt(x.prix) + ' (' + x.n + (x.n > 1 ? ' offres' : ' offre') + ')' : 'Mise : ' + fmt(x.mise) + ', aucune offre';
    var droite = el('div', { class: 'ev-droite' }, spanTemps(x.fin), extra ? null : x.enTete ? etq('En tête', 'ok') : (x.monOffre ? etq(x.monOffre.etat === 'depasse' ? 'Dépassé' : 'Offre', x.monOffre.etat === 'depasse' ? 'ko' : 'gris') : null), x.achat > 0 && !extra ? el('span', { class: 'ev-sous', text: 'Achat ' + fmt(x.achat) }) : null);
    return el('button', { type: 'button', class: (plat ? '' : 'parch ') + 'ev-ligne', 'aria-label': nomObjet(o) + ', ' + offre, on: { click: function () { AG.son.jouer('clic'); surClic(x); } } },
      tuile(o, 48),
      el('div', { class: 'grandir col', style: 'gap:2px;min-width:0' },
        el('span', { class: 'ev-nom ' + ui.qual(o), text: nomObjet(o) }),
        el('span', { class: 'ev-sous', text: 'Niv. ' + (o.niv || 1) + ' · tirage ' + (o.tirage == null ? 50 : o.tirage) + ' % · ' + nomType(o) }),
        el('span', { class: 'ev-prix', text: offre }),
        el('span', { class: 'ev-sous ligne', style: 'gap:6px' }, statutChip(x), el('span', { text: vendeurTexte(x) }))),
      droite);
  }

  // ---------- fiche d'une vente (achat)
  function ouvrirFiche(cle) {
    var p = AG.perso(), x0 = Ae.vue(cle);
    if (!x0) { ui.toast('Cette vente n\'existe plus.'); return; }
    var o = x0.objet, q = Q[o.qualite], porte = p.equip[o.slot], d = O.detail(o), live = el('div', { class: 'col', style: 'gap:6px' });
    var champ = entree(x0.minimum), message = el('div', { class: 'ev-msg', role: 'status' });
    var zoneOffre = el('div', { class: 'col', style: 'gap:8px' });
    var btnOffrir, btnAchat, btnMin;
    var corps = [
      el('div', { class: 'ligne', style: 'align-items:flex-start;gap:12px' }, tuile(o, 54),
        el('div', { class: 'grandir col', style: 'gap:4px' },
          el('b', { class: ui.qual(o), style: 'font-size:20px;line-height:1.1', text: nomObjet(o) }),
          el('div', { class: 'ligne', style: 'gap:6px;flex-wrap:wrap' }, etq(q.nom, 'gris'), etq(nomType(o), 'gris'), etq('Niveau ' + (o.niv || 1), 'gris'), etq('Rang ' + AG.RANGS[o.rang], 'gris')))),
      el('div', { class: 'ev-lignes' }, O.lignes(o).map(function (t) { return el('span', { text: t }); })),
      requisBloc(p, o),
      el('div', { class: 'col', style: 'gap:4px' }, el('span', { class: 'doux', style: 'font-size:14px;font-weight:700', text: porte ? 'Par rapport à ' + nomObjet(porte) + ' (porté) :' : 'Rien n\'est porté à cet emplacement :' }), diffs(o, porte)),
      el('div', { class: 'ligne entre' }, el('span', { text: 'Valeur estimée' }), ui.prix(x0.valeur)),
      live, zoneOffre, message
    ];
    var m = feuille('Vente', corps, [{ texte: 'Fermer', style: 'fer' }]);
    function majFiche() {
      var x = Ae.vue(cle); if (!x) return;
      AG.vider(live);
      live.appendChild(ui.ligne('Vendeur', el('span', { class: 'ligne', style: 'gap:6px' }, statutChip(x), el('b', { text: vendeurTexte(x) }))));
      live.appendChild(ui.ligne('Offre en cours', x.n > 0 ? el('b', { text: fmt(x.prix) + ' (' + x.n + (x.n > 1 ? ' offres' : ' offre') + (x.enTete ? ', à toi' : '') + ')' }) : el('b', { text: 'aucune (mise ' + fmt(x.mise) + ')' })));
      live.appendChild(ui.ligne('Temps restant', spanTemps(x.fin)));
      if (x.src === 'joueur') live.appendChild(el('span', { class: 'doux', style: 'font-size:14px;line-height:1.25', text: 'Vente d\'un autre joueur : les offres ferment une minute avant la fin, et l\'objet t\'est remis quand le vendeur a réglé la vente (au plus tard 24 h après).' }));
      if (x.monOffre && x.monOffre.etat === 'depasse' || (x.monOffre && !x.enTete && x.monOffre.bloque === 0)) live.appendChild(el('span', { class: 'ev-msg', text: 'Tu as été dépassé : surenchéris pour revenir en tête.' }));
      if (x.enTete) live.appendChild(el('span', { style: 'font-weight:800;color:#17603A', text: 'Tu es en tête avec ' + fmt(x.monOffre.montant) + ' (or bloqué jusqu\'à la fin).' }));
      var fini = x.terminee, tete = x.enTete, hors = x.src === 'joueur' && x.finPrevue - Ae.maintenant() < x.fermeture;
      if (btnOffrir) { btnOffrir.disabled = fini || tete || hors; btnMin.disabled = fini || tete || hors; }
      if (btnAchat) btnAchat.disabled = fini || tete;
      var b = { min: x.minimum }; zoneOffre.style.display = fini ? 'none' : '';
      majFiche.min = x.minimum; majFiche.pas = Math.max(1, Math.round(x.minimum * 0.05));
      var boite = Ae.aRecuperer();
      if (!fini && AG.etat.or < x.minimum) message.textContent = 'Il te manque ' + fmt(x.minimum - AG.etat.or) + ' pièces d\'or pour l\'offre minimale.' + (boite.or ? ' ' + fmt(boite.or) + ' t\'attendent dans « À récupérer ».' : '');
      else if (message.dataset.tmp !== '1') message.textContent = '';
    }
    majFiche.min = x0.minimum; majFiche.pas = Math.max(1, Math.round(x0.minimum * 0.05));
    zoneOffre.appendChild(el('span', { style: 'font-weight:800', text: 'Ton offre' }));
    zoneOffre.appendChild(groupe(champ, function () { return majFiche.pas || 1; }, function () { return { min: majFiche.min }; }));
    btnMin = ui.bouton('Offre minimale', { style: 'fer', petit: true, surClic: function () { champ.value = String(majFiche.min); } });
    btnOffrir = ui.bouton('Faire l\'offre', { surClic: function () {
      if (!ui.verrouiller()) return;
      var r = Ae.encherir(cle, lire(champ));
      message.dataset.tmp = '1';
      if (r.ok) { AG.son.jouer('or'); message.dataset.tmp = ''; message.textContent = ''; ui.toast('Offre de ' + fmt(r.prix) + ' enregistrée : ton or est bloqué jusqu\'à la fin.'); AG.rafraichir(); }
      else message.textContent = r.raison;
      majFiche();
    } });
    zoneOffre.appendChild(el('div', { class: 'grille2' }, btnMin, btnOffrir));
    if (x0.achat > 0) {
      btnAchat = ui.bouton('Achat immédiat : ' + fmt(x0.achat), { style: 'or', surClic: function () {
        ui.confirmer('Acheter « ' + nomObjet(o) + ' » tout de suite pour ' + fmt(x0.achat) + ' pièces d\'or ?' + (x0.src === 'joueur' ? ' L\'objet te sera remis quand le vendeur aura réglé la vente.' : ''), function () {
          if (!ui.verrouiller()) return;
          var r = Ae.acheterMaintenant(cle);
          if (r.ok) { AG.son.jouer('coup'); AG.son.jouer('or'); ui.toast(r.immediat ? nomObjet(o) + ' acheté : il est dans ton coffre.' : 'Achat demandé : ton or est bloqué jusqu\'au règlement.'); m.fermer(); ST.fiche = null; AG.rafraichir(); }
          else { message.dataset.tmp = '1'; message.textContent = r.raison; majFiche(); }
        }, { titre: 'Achat immédiat', oui: 'Acheter' });
      } });
      zoneOffre.appendChild(btnAchat);
    }
    majFiche();
    ST.fiche = { cle: cle, m: m, maj: majFiche };
    return m;
  }

  // ---------- onglet « Acheter »
  function ongletAcheter(p, page) {
    var toutes = Ae.ventes(), l = toutes.filter(function (x) {
      return (!ST.slot || x.objet.slot === ST.slot) && (ST.qual == null || x.objet.qualite === ST.qual) && (!ST.portable || O.peutPorter(x.objet, p).ok);
    });
    var ctrl = [];
    ctrl.push(ui.defile(el('div', { class: 'ev-chips', role: 'group', 'aria-label': 'Emplacement' }, [null].concat(O.SLOTS).map(function (s) {
      return chipsClic(ST.slot === s, '', s ? O.NOMS_SLOT[s] : 'Tous', s ? O.icone(s) : null, function () { ST.slot = s; AG.rafraichir(); });
    }))));
    ctrl.push(ui.defile(el('div', { class: 'ev-chips', role: 'group', 'aria-label': 'Qualité' }, [null].concat([0, 1, 2, 3, 4]).map(function (qq) {
      return chipsClic(ST.qual === qq, '', qq == null ? 'Toutes qualités' : Q[qq].nom, null, function () { ST.qual = qq; AG.rafraichir(); }, qq == null ? null : 'var(--qd' + qq + ')');
    }))));
    var sel = el('select', { class: 'ev-select', 'aria-label': 'Trier par' }, [['fin', 'Fin proche'], ['prix', 'Prix croissant'], ['valeur', 'Valeur décroissante'], ['tirage', 'Tirage décroissant']].map(function (t) {
      return el('option', { value: t[0], text: 'Trier : ' + t[1], selected: ST.tri === t[0] });
    }));
    sel.value = ST.tri; sel.addEventListener('change', function () { ST.tri = sel.value; AG.rafraichir(); });
    ctrl.push(el('div', { class: 'ev-outils' },
      chipsClic(ST.portable, '', 'Portable par ' + p.nom, null, function () { ST.portable = !ST.portable; AG.rafraichir(); }), sel));
    var nf = (ST.slot ? 1 : 0) + (ST.qual != null ? 1 : 0) + (ST.portable ? 1 : 0);
    page.appendChild(ui.section('filtres', 'Filtres et tri', ctrl, { matiere: 'bois', resume: (nf ? nf + (nf > 1 ? ' filtres actifs' : ' filtre actif') : 'Aucun filtre') + ' · ' + sel.options[sel.selectedIndex].textContent.toLowerCase() }));
    l.sort(function (a, b) {
      if (ST.tri === 'prix') return (a.prix || a.mise) - (b.prix || b.mise) || a.fin - b.fin;
      if (ST.tri === 'valeur') return b.valeur - a.valeur || a.fin - b.fin;
      if (ST.tri === 'tirage') return (b.objet.tirage || 0) - (a.objet.tirage || 0) || a.fin - b.fin;
      return a.fin - b.fin;
    });
    page.appendChild(el('span', { class: 'doux', style: 'font-size:14px' }, ui.terme('hôtel des ventes', 'Hôtel des ventes'), ' : ' + l.length + ' vente' + (l.length > 1 ? 's' : '') + ' sur ' + toutes.length + '. Les enchères montent avec le temps.'));
    if (!l.length) { page.appendChild(vide('Rien ici', 'Aucune vente ne correspond à ces filtres.')); return; }
    AG.ajouter(page, ui.paginer('acheter|' + (ST.slot || '') + (ST.qual == null ? '' : ST.qual) + ST.tri + ST.portable, l, function (x) { return ligneVente(x, p, function (v) { ouvrirFiche(v.cle); }); }, 8));
  }

  // ---------- onglet « Mes offres »
  function ongletOffres(p, page) {
    var l = Ae.mesOffres(), bloque = Ae.bloque();
    page.appendChild(el('div', { class: 'bois ligne entre', style: 'padding:8px 12px' }, el('span', { text: 'Or bloqué dans tes offres' }), ui.prix(bloque)));
    if (!l.length) { page.appendChild(vide('Aucune offre', 'Tes offres en cours apparaissent ici : en tête, dépassées, ou en attente de règlement. Va dans « Acheter » pour enchérir.')); return; }
    l.forEach(function (x) {
      var o = x.offre, etat = x.etat;
      var ligne = ligneVente(x, p, function (v) { if (v.terminee) { ui.toast('Cette vente est terminée : elle sera réglée à la clôture.'); return; } ouvrirFiche(v.cle); }, true, true);
      var bas = el('div', { class: 'ligne entre', style: 'gap:8px;padding:0 4px' },
        etat === 'depasse' ? etq('Dépassé', 'ko') : etat === 'attente' ? etq('Attente du règlement', 'gris') : etq('En tête', 'ok'),
        el('span', { class: 'ev-sous', text: etat === 'depasse' ? 'Ton or t\'a été rendu.' : 'Ton offre : ' + fmt(o.montant) }),
        etat === 'depasse' && !x.terminee ? ui.bouton('Surenchérir', { petit: true, surClic: function () { ouvrirFiche(x.cle); } }) : null);
      page.appendChild(el('div', { class: 'parch col', style: 'gap:0;padding:0 0 8px' }, ligne, bas));
    });
  }

  // ---------- onglet « Vendre »
  function ongletVendre(p, page) {
    var ventes = Ae.mesVentes(), coffre = AG.etat.coffre.slice().sort(function (a, b) { return O.valeur(b) - O.valeur(a); });
    page.appendChild(el('div', { class: 'bois col', style: 'padding:10px 12px;gap:4px;font-size:14px;line-height:1.3' },
      el('b', { text: 'Ventes en cours : ' + ventes.length + ' sur ' + Ae.MAX_VENTES }),
      el('span', { text: 'Dépôt de ' + Ae.DEPOT + ' % de la mise, non remboursé. Taxe de ' + Ae.TAXE + ' % sur le prix de vente. Retrait possible tant qu\'il n\'y a aucune offre.' })));
    if (ventes.length) page.appendChild(el('h2', { class: 'titre t3', style: 'margin:4px 0 0;font-size:22px', text: 'Mes ventes' }));
    ventes.forEach(function (x) {
      var o = x.objet, q = Q[o.qualite], par = x.meneur ? (x.meneur === 'sim' ? 'un acheteur du marché' : nomMeneur(x, false)) : '';
      var carte = el('div', { class: 'parch col', style: 'padding:8px 10px;gap:6px' },
        el('div', { class: 'ligne', style: 'align-items:flex-start' }, tuile(o, 44),
          el('div', { class: 'grandir col', style: 'gap:2px;min-width:0' },
            el('span', { class: 'ev-nom ' + ui.qual(o), text: nomObjet(o) }),
            el('span', { class: 'ev-sous', text: 'Mise ' + fmt(x.mise) + (x.achat ? ' · achat immédiat ' + fmt(x.achat) : '') }),
            el('span', { class: 'ev-prix', text: x.n > 0 ? 'Offre : ' + fmt(x.prix) + ' par ' + par + ' (' + x.n + (x.n > 1 ? ' offres' : ' offre') + ')' : 'Aucune offre pour l\'instant' }),
            x.n > 0 ? el('span', { class: 'ev-sous', text: 'Tu recevrais ' + fmt(Ae.netVendeur(x.prix)) + ' après la taxe.' }) : null),
          el('div', { class: 'ev-droite' }, x.terminee ? el('span', { class: 'ev-t', text: 'Règlement' }) : spanTemps(x.fin))),
        x.retirable ? ui.bouton('Retirer la vente', { style: 'fer', petit: true, surClic: function () {
          var r = Ae.retirer(x.vente.id); if (r.ok) { AG.son.jouer('clic'); ui.toast('Vente retirée : ' + nomObjet(o) + ' est dans ton coffre.'); } else ui.toast(r.raison); AG.rafraichir();
        } }) : el('span', { class: 'ev-sous', text: x.terminee ? 'La vente est terminée : le résultat arrive dans « À récupérer ».' : 'Des offres ont été faites : retrait impossible.' }));
      page.appendChild(carte);
    });
    page.appendChild(el('h2', { class: 'titre t3', style: 'margin:4px 0 0;font-size:22px', text: 'Mettre un objet en vente' }));
    if (!coffre.length) { page.appendChild(vide('Coffre vide', 'Seuls les objets rangés dans le coffre peuvent être vendus, pas ceux que tu portes.')); return; }
    AG.ajouter(page, ui.paginer('vendre', coffre, function (o) {
      var q = Q[o.qualite];
      return (el('button', { type: 'button', class: 'parch ev-ligne', style: 'min-height:66px', on: { click: function () { AG.son.jouer('clic'); ouvrirFormulaire(o); } } },
        tuile(o, 44), el('div', { class: 'grandir col', style: 'gap:2px;min-width:0' },
          el('span', { class: 'ev-nom ' + ui.qual(o), text: nomObjet(o) }),
          el('span', { class: 'ev-sous', text: q.nom + ' · niv. ' + (o.niv || 1) + ' · tirage ' + (o.tirage == null ? 50 : o.tirage) + ' %' })),
        el('div', { class: 'ev-droite' }, el('span', { class: 'ev-sous', text: 'Valeur estimée' }), ui.prix(O.valeur(o)))));
    }, 8));
  }
  function ouvrirFormulaire(o) {
    var V = O.valeur(o), q = Q[o.qualite], st = { duree: 8, achatOn: false };
    var champMise = entree(Ae.miseDefaut(o)), champAchat = entree(Math.ceil(Ae.miseDefaut(o) * 2));
    var recap = el('div', { class: 'col', style: 'gap:4px' }), msg = el('div', { class: 'ev-msg', role: 'status' }), zoneAchat = el('div', { class: 'col', style: 'gap:6px' });
    var seg = el('div', { class: 'ev-seg', role: 'group', 'aria-label': 'Durée' });
    function majSeg() { AG.vider(seg); Ae.DUREES.forEach(function (h) { seg.appendChild(el('button', { type: 'button', 'aria-pressed': st.duree === h ? 'true' : 'false', text: h + ' h', on: { click: function () { AG.son.jouer('clic'); st.duree = h; majSeg(); majRecap(); } } })); }); }
    function majRecap() {
      var mise = lire(champMise), achat = st.achatOn ? lire(champAchat) : 0, mn = Ae.miseMin(o), err = '';
      AG.vider(recap);
      recap.appendChild(ui.ligne('Valeur estimée', ui.prix(V)));
      recap.appendChild(ui.ligne('Dépôt à payer (non remboursé)', ui.prix(Ae.depotDe(Math.max(1, mise)))));
      recap.appendChild(ui.ligne('Si adjugé à la mise, tu reçois', ui.prix(Ae.netVendeur(mise))));
      if (mise < mn) err = 'La mise de départ doit valoir au moins ' + fmt(mn) + ' (20 % de la valeur).';
      else if (mise > V * 1.05) err = 'Au-dessus de la valeur estimée, il est probable qu\'aucun acheteur ne se présente.';
      if (st.achatOn && achat < Ae.achatMin(mise)) err = 'L\'achat immédiat doit valoir au moins ' + fmt(Ae.achatMin(mise)) + ' (1,5 × la mise).';
      msg.textContent = err; msg.style.color = (mise >= mn && !(st.achatOn && achat < Ae.achatMin(mise))) ? 'var(--encre2)' : '';
      return !err || (mise >= mn && !(st.achatOn && achat < Ae.achatMin(mise)));
    }
    function majAchat() {
      AG.vider(zoneAchat);
      zoneAchat.appendChild(ui.bouton(st.achatOn ? 'Achat immédiat : oui' : 'Ajouter un achat immédiat', { style: 'fer', petit: true, surClic: function () { st.achatOn = !st.achatOn; majAchat(); majRecap(); } }));
      if (st.achatOn) zoneAchat.appendChild(groupe(champAchat, function () { return Math.max(1, Math.round(lire(champAchat) * 0.05)); }, function () { return { min: Ae.achatMin(lire(champMise)) }; }));
    }
    champMise.addEventListener('input', majRecap); champAchat.addEventListener('input', majRecap);
    function rapide(part, texte) { return ui.bouton(texte, { style: 'fer', petit: true, surClic: function () { champMise.value = String(Math.max(Ae.miseMin(o), Math.round(V * part))); majRecap(); } }); }
    var corps = [
      el('div', { class: 'ligne', style: 'gap:12px' }, tuile(o, 50), el('div', { class: 'col', style: 'gap:2px' }, el('b', { class: ui.qual(o), style: 'font-size:18px', text: nomObjet(o) }), el('span', { class: 'doux', style: 'font-size:14px', text: q.nom + ' · niv. ' + (o.niv || 1) + ' · tirage ' + (o.tirage == null ? 50 : o.tirage) + ' %' }))),
      el('span', { style: 'font-weight:800', text: 'Mise de départ' }),
      groupe(champMise, function () { return Math.max(1, Math.round(lire(champMise) * 0.05)); }, function () { return { min: Ae.miseMin(o) }; }),
      el('div', { class: 'ev-rapide' }, rapide(0.2, '20 %'), rapide(0.6, '60 %'), rapide(1, '100 %')),
      zoneAchat, el('span', { style: 'font-weight:800', text: 'Durée' }), seg, recap, msg
    ];
    majSeg(); majAchat(); majRecap();
    feuille('Mettre en vente', corps, [{ texte: 'Annuler', style: 'fer' }, { texte: 'Mettre en vente', garder: true, surClic: function (m) {
      if (!ui.verrouiller()) return;
      var r = Ae.mettreEnVente(o, { mise: lire(champMise), achat: st.achatOn ? lire(champAchat) : 0, duree: st.duree });
      if (r.ok) { AG.son.jouer('or'); ui.toast(nomObjet(o) + ' est en vente.'); m.fermer(); ST.onglet = 'vendre'; AG.rafraichir(); }
      else { msg.textContent = r.raison; msg.style.color = ''; }
    } }]);
  }

  // ---------- onglet « À récupérer »
  function ongletBoite(p, page) {
    var b = Ae.boite(), a = Ae.aRecuperer();
    page.appendChild(el('div', { class: 'bois col', style: 'padding:10px 12px;gap:8px' },
      el('b', { style: 'font-size:16px', text: b.length ? (a.or ? fmt(a.or) + ' pièces d\'or' : '') + (a.or && a.objets ? ' et ' : '') + (a.objets ? a.objets + ' objet' + (a.objets > 1 ? 's' : '') : '') + ' à récupérer' : 'Rien à récupérer' }),
      ui.bouton('Tout récupérer', { large: true, desactive: !b.length, surClic: function () {
        if (!ui.verrouiller()) return;
        var r = Ae.recuperer(); if (r.or || r.objets) { AG.son.jouer('or'); ui.toast('Récupéré : ' + (r.or ? fmt(r.or) + ' pièces d\'or' : '') + (r.or && r.objets ? ' et ' : '') + (r.objets ? r.objets + ' objet' + (r.objets > 1 ? 's' : '') : '') + '.'); }
        AG.rafraichir();
      } })));
    var NOMS = { vente: 'Vente adjugée', rendu: 'Or rendu' };
    b.forEach(function (x) {
      if (x.k === 'objet') {
        var o = x.objet, q = Q[o.qualite];
        page.appendChild(el('div', { class: 'parch ev-ligne', style: 'min-height:62px' }, tuile(o, 42), el('div', { class: 'grandir col', style: 'gap:1px' }, el('span', { class: 'ev-nom ' + ui.qual(o), text: nomObjet(o) }), el('span', { class: 'ev-sous', text: 'Objet gagné' + (x.de ? ' · vendeur ' + x.de : '') }))));
      } else {
        page.appendChild(el('div', { class: 'parch ev-ligne', style: 'min-height:56px' }, ui.icone('marteau_vente', 30, '#7A4A0C'), el('div', { class: 'grandir col', style: 'gap:1px' }, el('span', { class: 'ev-nom', text: NOMS[x.raison] || 'Or' }), el('span', { class: 'ev-sous', text: x.nom || '' })), ui.prix(x.montant)));
      }
    });
    page.appendChild(el('h2', { class: 'titre t3', style: 'margin:6px 0 0;font-size:22px', text: 'Journal' }));
    var j = Ae.journal();
    page.appendChild(el('div', { class: 'parch col', style: 'padding:8px 12px;gap:0' }, j.length ? j.map(function (e) {
      var d = new Date(e.t);
      return el('div', { class: 'ev-jr' }, el('b', { text: ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) }), el('span', { text: e.txt }));
    }) : [el('span', { class: 'doux', text: 'Aucune opération pour l\'instant.' })]));
  }

  // ---------- écran
  function aVoile() { return !!document.querySelector('#app .voile'); }
  AG.ecran('encheres', {
    nav: null,
    rendre: function (v, prm) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      Ae.regler();
      if (!ST.chargeFait) {
        ST.chargeFait = true;
        Ae.charger(true).then(function () { Ae.regler(); Ae.publier(); if (AG.ecranCourant() === 'encheres' && !aVoile()) AG.rafraichir(); });
      }
      if (prm && prm.onglet && !prm.vu) { prm.vu = true; ST.onglet = prm.onglet; }
      if (prm && prm.objet && !prm.ouvert) {
        prm.ouvert = true;
        var cible = AG.etat.coffre.filter(function (o) { return o.id === prm.objet; })[0];
        if (cible) setTimeout(function () { if (AG.ecranCourant() === 'encheres') ouvrirFormulaire(cible); }, 0);
      }
      var enteteEv = ui.entete('Hôtel des ventes', { retour: true, droite: ui.bourse() }); enteteEv.classList.add('ev-entete'); v.appendChild(enteteEv);
      var page = el('div', { class: 'ev-page' });
      var joueurs = Ae.statutBase() === 'joueurs';
      page.appendChild(el('div', { class: 'ev-base' + (joueurs ? ' on' : ''), role: 'status' }, el('i'),
        el('span', { text: joueurs ? 'Ventes des autres joueurs et des marchands (' + Ae.nbVentesJoueurs() + (Ae.nbVentesJoueurs() > 1 ? ' ventes de joueurs' : ' vente de joueur') + ').' : 'Seules les ventes des marchands sont visibles (base partagée indisponible).' })));
      var nb = Ae.nbARecuperer();
      page.appendChild(ui.defile(el('div', { class: 'bois onglets ev-tabs' }, [['acheter', 'Acheter'], ['offres', 'Mes offres'], ['vendre', 'Vendre'], ['boite', 'À récupérer']].map(function (t) {
        return el('button', { type: 'button', 'aria-pressed': ST.onglet === t[0] ? 'true' : 'false', on: { click: function () { AG.son.jouer('clic'); ST.onglet = t[0]; AG.rafraichir(); var vue = document.getElementById('vue'); if (vue) vue.scrollTop = 0; } } },
          el('span', { text: t[1] }), t[0] === 'boite' && nb ? el('span', { class: 'ev-pastille', text: String(nb) }) : null);
      }))));
      if (ST.onglet === 'offres') ongletOffres(p, page);
      else if (ST.onglet === 'vendre') ongletVendre(p, page);
      else if (ST.onglet === 'boite') ongletBoite(p, page);
      else ongletAcheter(p, page);
      v.appendChild(page);
      ST.compteur = 0;
    },
    tic: function () {
      var spans = document.querySelectorAll('.ev-t[data-fin]'), i;
      for (i = 0; i < spans.length; i++) { var f = Number(spans[i].getAttribute('data-fin')); spans[i].textContent = temps(f); if (f - Ae.maintenant() < 600000) spans[i].classList.add('vite'); }
      if (ST.fiche) { if (ST.fiche.m.noeud.isConnected) ST.fiche.maj(); else ST.fiche = null; }
      ST.compteur = (ST.compteur || 0) + 1;
      if (ST.compteur >= 20) {    // mise à jour des prix et règlement, sans toucher à ce que le joueur est en train de faire
        ST.compteur = 0;
        var ev = Ae.regler(); Ae.charger(false);
        if (!aVoile() && !(document.activeElement && document.activeElement.tagName === 'SELECT')) AG.rafraichir();
        else if (ev.length && !aVoile()) AG.rafraichir();
      }
    },
    quitter: function () { ST.chargeFait = false; ST.fiche = null; }
  });
})();
