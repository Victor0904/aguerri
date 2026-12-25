/* Aguerri — coque de l'application : navigation entre écrans, composants d'interface, démarrage. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el;

  // ---------- images
  AG.img = {
    tete: function (sprite) { return 'img/t_' + sprite + '.jpg'; },
    buste: function (sprite) { return 'img/p_' + sprite + '.jpg'; },
    corps: function (sprite) { return 'img/c_' + sprite + '.webp'; },
    stat: function (stat) { return 'img/i_' + stat + '.png'; },
    decor: function (nom) { return 'img/d_' + nom + '.jpg'; }
  };

  // ---------- icônes (traits, viewBox 24)
  var IC = {
    retour: 'M15 5l-7 7 7 7', fermer: 'M6 6l12 12M18 6L6 18', coche: 'M5 12l5 5 9-10', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14',
    fleche: 'M9 5l7 7-7 7', lune: 'M13 3a8 8 0 1 0 8 11A7 7 0 0 1 13 3z', cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    chambre: 'M3 7v11M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', entrainement: 'M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12',
    tour: 'M7 21V9L5 8V4h3v2h2V4h4v2h2V4h3v4l-2 1v12zM10 21v-4a2 2 0 0 1 4 0v4', arene: 'M5 4l11 11M13 18l5-5M4 20l4-4M19 4L8 15M11 18l-5-5M20 20l-4-4',
    guilde: 'M6 3h12v14l-6 4-6-4zM9 8h6M9 12h6', competences: 'M4 6h9M4 12h16M4 18h6M17 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM14 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    equipement: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', personnages: 'M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20a6.5 6.5 0 0 1 13 0M17.5 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17 14.5a5 5 0 0 1 4.5 5',
    quetes: 'M7 3h11v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1M10 8h5M10 12h5', reglages: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    profil: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z', classements: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
    amis: 'M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM2 19a6 6 0 0 1 12 0M18 8v6M15 11h6', son: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', muet: 'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6',
    horloge: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', coffre: 'M3 10h18v9H3zM3 10l2-5h14l2 5M10 13h4v3h-4z', forge: 'M4 9h13l3 3h-5v3H7l-2-3H4zM8 15v5M14 15v5M6 20h10', boutique: 'M4 9l1-5h14l1 5M4 9v11h16V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M9 20v-6h6v6',
    marteau_vente: 'M9 3.5l6 6-3 3-6-6zM10 11.5L3.5 18M12.5 21h8.5M15 18.5h3.5',
    livre: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10M9 8h5',
    monter: 'M12 20V5M5 12l7-7 7 7', descente: 'M3 4h5v5h5v5h5v5h3M20 4v7M17 8l3 3 3-3',
    rejouer: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5', lecture: 'M7 5l12 7-12 7z', avance: 'M4 5l8 7-8 7zM13 5l8 7-8 7z', passer: 'M5 5l10 7-10 7zM18 5v14', mannequin: 'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM4 11h16M12 8v8M9 21l3-5 3 5',
    // compétences
    epee: 'M19 3l2 2-10 10-3 1 1-3zM8 13l3 3M5 19l3-3M4 15l5 5', dague: 'M14 3l7 0 0 7-9 6-4-4zM8 12l-5 5 4 4 5-5', arc: 'M5 3c8 2 14 8 16 16M5 3l16 16M5 3v7M5 3h7M17 15l4 4', luth: 'M14 4l6 6M17 7l-6 6M9 11a5 5 0 1 0 4 4zM7.5 15.5l1 1',
    baton: 'M6 21L16 7M16 7a3 3 0 1 0 0-4 3 3 0 0 0 0 4zM12 14l-3-1M13 11l2 3', marteau: 'M6 4h9l3 3v3H6zM10 10v11M8 21h4', bouclier: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 7v10M8 11h8',
    coeur: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', flamme: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z', givre: 'M12 2v20M4 6l16 12M20 6L4 18M9 3l3 3 3-3M9 21l3-3 3 3',
    cible: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11v2', fissure: 'M13 2l-4 7 4 2-5 6 3 1-2 4M17 8l-2 4 3 1', eclair: 'M13 2L5 13h6l-1 9 8-12h-6z',
    cri: 'M4 10v4l8 4V6zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12', ombre: 'M12 3a6 6 0 0 0-6 6v11l3-2 3 2 3-2 3 2V9a6 6 0 0 0-6-6zM9.5 10h.01M14.5 10h.01', etoile: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z',
    sablier: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9', poison: 'M9 3h6M10 3v5l-4 8a4 4 0 0 0 4 5h4a4 4 0 0 0 4-5l-4-8V3M8 15h8'
  };
  AG.ICONES = IC;

  // ---------- composants
  var ui = AG.ui = {
    /** Icône au trait. */
    icone: function (nom, taille, couleur) {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), t = taille || 24;
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', t); s.setAttribute('height', t); s.setAttribute('fill', 'none');
      s.setAttribute('stroke', couleur || 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
      s.style.flexShrink = '0';
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', IC[nom] || IC.etoile); s.appendChild(p);
      return s;
    },
    /** Bouton. o : {style:'or'|'fer', petit, large, surClic, desactive, icone, classe, danger, raison, aria}.
        Principal = 'or', secondaire = 'fer', destructif = style 'fer' + danger. Un bouton désactivé dit pourquoi : `raison` (texte) s'affiche juste dessous
        et le bouton renvoyé est alors enveloppé dans un bloc `.bouton-raison` (le bouton lui-même reste accessible par `.btn`). */
    bouton: function (texte, o) {
      o = o || {};
      var b = el('button', { type: 'button', class: (o.style || 'or') + ' btn' + (o.petit ? ' petit' : '') + (o.large ? ' large' : '') + (o.danger ? ' danger' : '') + (o.classe ? ' ' + o.classe : ''), disabled: !!o.desactive, 'aria-label': o.aria || null },
        o.icone ? ui.icone(o.icone, o.petit ? 18 : 22) : null, texte != null ? el('span', { text: texte }) : null);
      if (o.surClic) b.addEventListener('click', function (ev) { AG.son.init(); AG.son.jouer('clic'); o.surClic(ev); });
      if (o.desactive && o.raison) {
        var id = 'rs' + (++ui._n), r = el('span', { class: 'raison', id: id, text: o.raison });
        b.setAttribute('aria-describedby', id);
        return el('div', { class: 'bouton-raison' }, b, r);
      }
      return b;
    },
    _n: 0,
    /** Garde de réentrance : enveloppe l'action d'un bouton qui lance un combat ou paie quelque chose. Deux appels dans la même tâche (ou à moins de
        `delai` ms l'un de l'autre, quel que soit le bouton gardé) : seul le premier est exécuté. Renvoie la fonction gardée. */
    garde: function (fn, delai) {
      return function () { if (!ui.verrouiller(delai)) return undefined; return fn.apply(this, arguments); };
    },
    /** À appeler en tête d'une action qui lance un combat ou qui paie : renvoie false (et il faut s'arrêter là) si une autre action gardée vient d'être déclenchée
        (moins de `delai` ms, 600 par défaut), vrai sinon, et prend alors le verrou. Deux appuis dans la même tâche ne déclenchent donc qu'une seule action. */
    verrouiller: function (delai) {
      var t = Date.now(), g = ui._verrou;
      if (g && t - g.t < (delai || 600) && t >= g.t) return false;
      ui._verrou = { t: t }; return true;
    },
    _verrou: null,
    /** Dépliant discret : un bouton-texte « libellé » qui montre ou cache `corps` (nœud ou tableau). Renvoie un nœud. o : {ouvert, classe} */
    plus: function (libelle, corps, o) {
      o = o || {};
      var cid = 'pl' + (++ui._n), ouvert = !!o.ouvert, cont = el('div', { class: 'pl-corps col', id: cid, style: 'gap:6px' });
      AG.ajouter(cont, corps); cont.hidden = !ouvert;
      var chev = ui.icone('fleche', 16); chev.setAttribute('class', 'sec-chev');
      var b = el('button', { type: 'button', class: 'pl-bouton', 'aria-expanded': ouvert ? 'true' : 'false', 'aria-controls': cid }, el('span', { text: libelle }), chev);
      b.addEventListener('click', function () { var o2 = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', o2 ? 'true' : 'false'); cont.hidden = !o2; AG.son.jouer('clic'); });
      return el('div', { class: 'pl' + (o.classe ? ' ' + o.classe : ''), style: 'display:flex;flex-direction:column;gap:4px' }, b, cont);
    },
    /** Classes d'un nom d'objet : `class: ui.qual(objet)` → couleur de qualité lisible sur le fond de la carte (parchemin ou bois). */
    qual: function (o) { var q = o && typeof o === 'object' ? o.qualite : o; return 'nq q' + (q | 0); },
    /** Règle unique d'affichage d'une caractéristique ou d'un gain de caractéristique : deux décimales, virgule française (« 5,20 », « +0,18 » avec signe=true). */
    stat: function (x, signe) { var n = Number(x) || 0; return (signe && n >= 0 ? '+' : '') + U.dec(n, 2); },
    /** Rangée à défilement horizontal avec fondu de bord et barre fine. Renvoie le nœud. */
    defile: function (noeud) {
      noeud.classList.add('defile');
      function maj() { var g = noeud.scrollLeft > 2, d = noeud.scrollLeft + noeud.clientWidth < noeud.scrollWidth - 2; noeud.style.setProperty('--mg', g ? '30px' : '0px'); noeud.style.setProperty('--md', d ? '30px' : '0px'); }
      noeud.addEventListener('scroll', maj, { passive: true });
      requestAnimationFrame(function () { requestAnimationFrame(maj); });
      return noeud;
    },
    /** État vide : une phrase et le bouton qui permet d'avancer. o : {texte, bouton: {texte, surClic, style}, classe} */
    vide: function (texte, o) {
      o = o || {};
      return el('div', { class: 'etat-vide' + (o.classe ? ' ' + o.classe : '') }, el('p', { text: texte }),
        o.bouton ? ui.bouton(o.bouton.texte, { style: o.bouton.style || 'or', surClic: o.bouton.surClic }) : null);
    },
    /** Pastille de nombre. o : {coin: true} la pose dans l'angle du parent (qui doit être positionné). */
    pastille: function (n, o) { return el('span', { class: 'pastille-n' + (o && o.coin ? ' coin' : ''), text: String(n) }); },
    /** Section repliable. id : unique dans l'écran ; l'état (ouvert ou fermé) est gardé pendant toute la visite.
        o : {matiere:'parch'|'bois', ouvert:false, resume: texte ou nœud (affiché sous le titre), droite: nœud, classe}.
        corps : nœud ou tableau de nœuds. Renvoie la <section> ; `.sec-corps` porte le contenu. */
    section: function (id, titre, corps, o) {
      o = o || {};
      var cle = (AG.ecranCourant ? AG.ecranCourant() : '') + '|' + id, memo = ui._sections;
      var ouvert = cle in memo ? memo[cle] : !!o.ouvert;
      var sec = el('section', { class: (o.matiere || 'parch') + ' sec' + (o.classe ? ' ' + o.classe : '') });
      var cid = 'sc' + (++ui._n);
      var chev = ui.icone('fleche', 20); chev.setAttribute('class', 'sec-chev');
      var tete = el('button', { type: 'button', class: 'sec-tete', 'data-multiligne': '1', 'aria-expanded': ouvert ? 'true' : 'false', 'aria-controls': cid },
        el('span', { class: 'sec-txt' }, el('span', { class: 'sec-titre', text: titre }), o.resume ? el('span', { class: 'sec-resume' }, o.resume) : null),
        o.droite ? el('span', { class: 'sec-droite' }, o.droite) : null, chev);
      var cont = el('div', { class: 'sec-corps', id: cid }); AG.ajouter(cont, corps);
      if (!ouvert) cont.hidden = true;
      tete.addEventListener('click', function () {
        var o2 = tete.getAttribute('aria-expanded') !== 'true'; memo[cle] = o2; tete.setAttribute('aria-expanded', o2 ? 'true' : 'false'); cont.hidden = !o2; AG.son.jouer('clic');
      });
      sec.appendChild(el('h2', { class: 'sec-h' }, tete)); sec.appendChild(cont);
      return sec;
    },
    _sections: {}, _pages: {}, PAS_LISTE: 12,
    /** Liste longue : n'affiche que les `pas` premiers éléments, puis un bouton « Afficher la suite (N restants) » (12 lignes par défaut, `ui.PAS_LISTE`). L'état est gardé pendant la visite.
        id : clé de la liste (y mettre le filtre ou le tri pour que le compte reparte à zéro quand ils changent). rendre(x, i) → nœud. Renvoie un tableau de nœuds. */
    paginer: function (id, liste, rendre, pas) {
      pas = pas || ui.PAS_LISTE;
      var cle = (AG.ecranCourant ? AG.ecranCourant() : '') + '|' + id, n = Math.max(pas, ui._pages[cle] || 0), out = liste.slice(0, n).map(rendre);
      if (liste.length > n) {
        var b = ui.bouton('Afficher la suite (' + (liste.length - n) + (liste.length - n > 1 ? ' restants' : ' restant') + ')', { style: 'fer', large: true, surClic: function () { ui._pages[cle] = n + pas; AG.rafraichir(); } });
        b.setAttribute('data-plus', '1'); out.push(b);
      }
      return out;
    },
    /** En-tête d'écran : bouton retour, titre, élément à droite. o : {retour:true|fn, droite:noeud, sous:texte} */
    entete: function (titre, o) {
      o = o || {};
      var r = null;
      if (o.retour) { r = el('button', { type: 'button', class: 'fer retour', 'aria-label': 'Retour' }, ui.icone('retour', 20)); r.addEventListener('click', function () { AG.son.jouer('clic'); if (typeof o.retour === 'function') o.retour(); else AG.retour(); }); }
      return el('header', { class: 'entete' }, r,
        el('div', { class: 'grandir col', style: 'gap:2px' }, el('h1', { class: 'titre t1', text: titre }), o.sous ? el('span', { style: 'font-size:14px' }, o.sous) : null), o.droite || null);
    },
    jauge: function (val, max, couleur) { return el('div', { class: 'jauge ' + (couleur || 'verte') }, el('i', { style: 'width:' + (U.borner(max ? val / max : 0, 0, 1) * 100).toFixed(1) + '%' })); },
    /** Portrait rond d'un sprite ('orc-h', 'garde'). */
    portrait: function (sprite, taille, o) {
      var t = taille || 64;
      return el('img', { class: 'tete' + (o && o.classe ? ' ' + o.classe : ''), src: AG.img.tete(sprite), alt: (o && o.alt) || '', width: t, height: t, style: 'width:' + t + 'px;height:' + t + 'px' + (o && o.style ? ';' + o.style : '') });
    },
    /** Blason de rang. */
    blason: function (rang, taille) {
      var t = taille || 44, txt = AG.RANGS[rang] || '?', fs = txt.length >= 4 ? 11 : txt.length === 3 ? 14 : txt.length === 2 ? 19 : 25;
      var coul = [['#8E879A', '#3A3340'], ['#5FBF86', '#1C6A3E'], ['#4F86F0', '#1C3A8A'], ['#B88AE8', '#4A2A86'], ['#F0B43C', '#8A5A0F'], ['#F08A3C', '#8A4312'], ['#E8533F', '#8E1F16'], ['#E8533F', '#4a0f08'], ['#FFF0B8', '#B5301F']][rang] || ['#8E879A', '#3A3340'];
      var id = 'bl' + rang;
      var d = el('span', { style: 'display:inline-flex;flex-shrink:0;filter:drop-shadow(0 3px 4px rgba(0,0,0,.6))', role: 'img', 'aria-label': 'Rang ' + txt });
      d.innerHTML = '<svg width="' + t + '" height="' + Math.round(t * 50 / 44) + '" viewBox="0 0 44 50"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + coul[0] + '"/><stop offset="1" stop-color="' + coul[1] + '"/></linearGradient><linearGradient id="' + id + 'o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".45" stop-color="#E9AE3A"/><stop offset="1" stop-color="#8A5A0F"/></linearGradient></defs><path d="M3 3h38v24c0 12-9 18-19 21C12 45 3 39 3 27z" fill="url(#' + id + ')" stroke="url(#' + id + 'o)" stroke-width="3.5"/><path d="M7 7h30v8C27 11 17 11 7 15z" fill="#FFF" opacity=".25"/><text x="22" y="' + (24 + fs * 0.34) + '" text-anchor="middle" font-family="\'Grenze Gotisch\', Georgia, serif" font-weight="800" font-size="' + fs + '" fill="#FFF3D0" stroke="#1C1206" stroke-width="3" paint-order="stroke">' + txt + '</text></svg>';
      return d;
    },
    /** Pastille d'or : pièce + montant. */
    bourse: function (n) { return el('div', { class: 'pastille-or' }, el('img', { src: AG.img.stat('or'), alt: 'Pièces d\'or', width: 28, height: 28 }), el('span', { text: U.fmt(n == null ? AG.etat.or : n) })); },
    /** Petit montant d'or en ligne. */
    prix: function (n, o) { return el('span', { class: 'prix' + (o && o.manque ? ' manque' : '') }, el('img', { src: AG.img.stat('or'), alt: '', width: 20, height: 20 }), el('span', { text: U.fmt(n) })); },
    /** Onglets. liste : [{id, texte}] */
    onglets: function (liste, actif, surChoix, o) {
      var g = el('div', { class: 'bois onglets', role: 'group' }, liste.map(function (x) {
        return el('button', { type: 'button', 'aria-pressed': x.id === actif ? 'true' : 'false', text: x.texte, on: { click: function () { AG.son.jouer('clic'); surChoix(x.id); } } });
      }));
      if (o && o.defile) { g.className = 'bois onglets defile'; g.style.gridAutoColumns = 'minmax(' + (o.largeur || 96) + 'px,1fr)'; ui.defile(g); var a = g.querySelector('[aria-pressed=true]'); if (a) requestAnimationFrame(function () { g.scrollLeft = Math.max(0, a.offsetLeft - 40); }); }
      return g;
    },
    /** Modale. o : {titre, corps, actions:[{texte, style, surClic, garder}], fermable, matiere:'parch'|'bois', colonne (boutons l'un sous l'autre)} -> {fermer(), noeud}. Le corps défile ; le pied (actions) reste sous lui, sans rien recouvrir. */
    modale: function (o) {
      var voile = el('div', { class: 'voile' }), boite = el('div', { class: (o.matiere || 'parch') + ' modale', role: 'dialog', 'aria-modal': 'true' });
      var ctrl = { fermer: function () { if (voile.parentNode) voile.parentNode.removeChild(voile); if (o.surFermer) o.surFermer(); }, noeud: boite };
      if (o.titre) boite.appendChild(el('div', { class: 'ligne entre' }, el('h2', { class: 'gotique', style: 'font-size:26px;margin:0', text: o.titre }),
        o.fermable === false ? null : el('button', { type: 'button', class: 'vide', 'aria-label': 'Fermer', style: 'width:44px;height:44px;display:flex;align-items:center;justify-content:center', on: { click: ctrl.fermer } }, ui.icone('fermer', 22))));
      var corps = el('div', { class: 'col modale-corps' }); AG.ajouter(corps, typeof o.corps === 'string' ? el('span', { text: o.corps }) : o.corps); boite.appendChild(corps);
      if (o.actions && o.actions.length) boite.appendChild(el('div', { class: (o.actions.length > 1 && !o.colonne ? 'grille2' : 'col') + ' actions pied' }, o.actions.map(function (a) {
        return ui.bouton(a.texte, { style: a.style || 'or', desactive: a.desactive, surClic: function () { if (!a.garder) ctrl.fermer(); if (a.surClic) a.surClic(ctrl); } });
      })));
      if (o.fermable !== false) voile.addEventListener('click', function (ev) { if (ev.target === voile) ctrl.fermer(); });
      voile.appendChild(boite); document.getElementById('app').appendChild(voile);
      return ctrl;
    },
    confirmer: function (texte, surOui, o) {
      o = o || {};
      return ui.modale({ titre: o.titre || 'Confirmer', corps: texte, actions: [{ texte: o.non || 'Annuler', style: 'fer' }, { texte: o.oui || 'Confirmer', surClic: surOui }] });
    },
    toast: function (texte) {
      var z = document.getElementById('toasts'); if (!z) return;
      AG.vider(z);   // un seul retour à la fois : le nouveau remplace l'ancien ; ancré en bas, au-dessus de la barre ; un toucher le ferme
      var t = el('div', { class: 'toast', role: 'status', text: texte }); z.appendChild(t);
      t.addEventListener('click', function () { if (t.parentNode) t.parentNode.removeChild(t); });
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2600);
    },
    /** Ligne « libellé … valeur ». */
    ligne: function (libelle, valeur, o) { return el('div', { class: 'ligne entre', style: (o && o.style) || '' }, el('span', { text: libelle }), typeof valeur === 'string' || typeof valeur === 'number' ? el('b', { text: String(valeur) }) : valeur); },
    /** Bandeau « ton personnage dort » avec bouton vers la chambre ; renvoie null s'il est éveillé. */
    avisSommeil: function (p) {
      if (!p.repos) return null;
      return el('div', { class: 'bois ligne', style: 'margin:12px 16px 0;padding:10px 12px' }, ui.icone('lune', 22, '#9CC3FF'),
        el('span', { class: 'grandir', text: p.nom + ' dort. Ni entraînement ni combat pendant le repos.' }),
        ui.bouton('Voir', { style: 'fer', petit: true, surClic: function () { AG.aller('repos'); } }));
    }
  };

  // ---------- navigation
  AG.ecrans = {};
  /** Déclare un écran. def : {nav: id de l'onglet actif dans la barre (ou null pour la cacher), rendre(racine, params), quitter(), tic()} */
  AG.ecran = function (id, def) { AG.ecrans[id] = def; };
  var pile = [], courant = null, vue = null, barre = null;
  var NAV = [['chambre', 'Chambre', 'chambre'], ['entrainement', 'Entraînement', 'entrainement'], ['tour', 'Tour', 'tour'], ['arene', 'Arène', 'arene'], ['guilde', 'Guilde', 'guilde']];
  function dessinerNav(actif) {
    AG.vider(barre);
    if (!actif) { barre.style.display = 'none'; return; }
    barre.style.display = '';
    var cibleGuide = AG.guide && AG.guide.cibleNav ? AG.guide.cibleNav() : null;
    NAV.forEach(function (n) {
      barre.appendChild(el('button', { type: 'button', class: n[0] === cibleGuide ? 'mise-en-avant' : null, 'aria-current': n[0] === actif ? 'page' : null, on: { click: function () { AG.son.init(); AG.son.jouer('clic'); AG.aller(n[0], null, { racine: true }); } } }, ui.icone(n[2], 26), el('span', { text: n[1] })));
    });
  }
  function afficher(garderDefilement) {
    var def = AG.ecrans[courant.id]; if (!def) { courant = { id: 'chambre', params: {} }; def = AG.ecrans.chambre; }
    var y = garderDefilement ? vue.scrollTop : 0, air = garderDefilement ? undefined : AG.musique.pourEcran(courant.id); if (air !== undefined) AG.musique.jouer(air);
    AG.vider(vue); vue.className = 'ecran' + (garderDefilement ? '' : ' entree');
    dessinerNav(def.nav || null);
    try { def.rendre(vue, courant.params || {}); }
    catch (e) { console.error(e); vue.appendChild(el('div', { class: 'parch', style: 'margin:60px 16px;padding:14px' }, el('b', { text: 'Cet écran a rencontré un problème.' }), el('div', { class: 'doux', text: String(e && e.message || e) }), ui.bouton('Revenir à la chambre', { large: true, surClic: function () { AG.aller('chambre', null, { racine: true }); } }))); }
    vue.scrollTop = y;
  }
  /** Va à un écran. o.racine : vide l'historique ; o.remplacer : remplace l'écran courant. */
  AG.aller = function (id, params, o) {
    o = o || {};
    if (courant) { var d = AG.ecrans[courant.id]; if (d && d.quitter) { try { d.quitter(); } catch (e) {} } }
    if (o.racine) pile = []; else if (courant && !o.remplacer) pile.push(courant);
    courant = { id: id, params: params || {} };
    if (AG.guide && AG.guide.visite) { try { AG.guide.visite(id); } catch (e) {} }
    afficher(false);
  };
  AG.retour = function () {
    if (courant) { var d = AG.ecrans[courant.id]; if (d && d.quitter) { try { d.quitter(); } catch (e) {} } }
    courant = pile.pop() || { id: 'chambre', params: {} };
    afficher(false);
  };
  /** Redessine l'écran courant (après un changement d'état). */
  AG.rafraichir = function () { if (courant && vue) afficher(true); };
  AG.ecranCourant = function () { return courant ? courant.id : null; };

  // ---------- démarrage
  AG.demarrer = function () {
    var app = document.getElementById('app'); AG.vider(app);
    vue = el('main', { class: 'ecran', id: 'vue' }); barre = el('nav', { class: 'nav', 'aria-label': 'Navigation principale', style: 'display:none' });
    app.appendChild(el('div', { class: 'toasts', id: 'toasts' })); app.appendChild(vue); app.appendChild(barre);
    document.addEventListener('pointerdown', function () { AG.son.init(); }, { once: true });
    if (AG.installerCrochets) { try { AG.installerCrochets(); } catch (e) { console.error(e); } }

    var local = AG.normaliser(AG.store.lireLocal());
    function entrer() {
      AG.musique.appliquer();   // volumes et coupures choisis par le joueur
      AG.aller(AG.etat.persos.length ? 'chambre' : (AG.store.nuage === 'deconnecte' && AG.ecrans.compte ? 'compte' : 'bienvenue'), null, { racine: true });
    }
    // écran d'attente
    vue.appendChild(el('div', { style: 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px' },
      el('span', { class: 'titre', style: 'font-size:64px', text: 'Aguerri' }), el('span', { class: 'doux', text: 'Ouverture de la sauvegarde…' })));
    var entre = false;
    if (local && local.persos.length) { AG.etat = local; entre = true; entrer(); }
    function connecter() { return AG.store.initNuage().then(function (enLigne) {
      enLigne = AG.normaliser(enLigne);
      if (enLigne && (!AG.etat || (enLigne.maj || 0) > (AG.etat.maj || 0))) {
        var dejaLa = entre && AG.etat && AG.etat.persos.length;
        AG.etat = enLigne; AG.store.ecrireLocal();
        if (dejaLa) ui.toast('Sauvegarde en ligne plus récente : chargée.');
        entre = true; entrer();
      } else {
        if (!AG.etat) AG.etat = local || AG.nouvelEtat();
        if (!entre) { entre = true; entrer(); }
        if (AG.etat.persos.length) AG.store.planifier(200);
      }
      if (AG.social && AG.social.surConnexion) { try { AG.social.surConnexion(); } catch (e) {} }
    }); }
    connecter();
    // retour du réseau : on se reconnecte si la partie a commencé hors ligne, sinon on envoie ce qui attendait
    var reprise = false;
    function reseau() {
      var s = AG.store; if (!s.horsLigne || reprise) return;
      if (s.nuage === 'actif') { s.planifier(300); return; }
      if (s.nuage !== 'absent') return;
      reprise = true; connecter().then(function () { reprise = false; if (s.nuage === 'actif') ui.toast('De retour en ligne : ta partie est sauvegardée.'); }, function () { reprise = false; });
    }
    window.addEventListener('online', reseau);
    setInterval(function () { if (document.visibilityState !== 'hidden') reseau(); }, 30000);
    setInterval(function () { if (!courant) return; var d = AG.ecrans[courant.id]; if (d && d.tic) { try { d.tic(); } catch (e) {} } }, 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && AG.etat) { AG.store.ecrireLocal(); AG.store.pousser(); } });
  };
})();
