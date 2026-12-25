/* Aguerri — écrans de base : bienvenue, création, personnages, chambre, entraînement, séance, repos, profil, épreuve, quêtes, réglages. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles;

  var APPARENCES = {
    'humain-f': ['Tresse rousse', 'Regard dur'], 'humain-h': ['Barbe courte', 'Cape bleu nuit'], 'elfe-f': ['Chignon d\'argent', 'Bandeau de cuir'], 'elfe-h': ['Cheveux noirs', 'Sourire en coin'],
    'nain-f': ['Nattes rousses', 'Air buté'], 'nain-h': ['Barbe grise', 'Crâne tatoué'], 'orc-f': ['Crête noire', 'Peintures rouges'], 'orc-h': ['Balafré', 'Crâne rasé'],
    'minotaure-f': ['Pelage clair', 'Cornes fines'], 'minotaure-h': ['Pelage sombre', 'Anneau de fer'], 'revenant-f': ['Capuche', 'Yeux bleus'], 'revenant-h': ['Col relevé', 'Yeux verts']
  };
  function pct(x) { return Math.round(x * 100) + ' %'; }
  function plus(x) { return ui.stat(x, true); }
  function dec1(x) { return ui.stat(x); }
  /** Un gain s'écrit toujours avec deux décimales (« +0,18 »), comme dans le bilan de séance : jamais « +0,2 » ici et « +0,18 » là. */
  function gainTxt(x) { return ui.stat(x, true); }
  /** Une décimale sans arrondir vers le haut (89,97 reste « 89,9 » : on ne promet pas un seuil non atteint). */
  function tronque1(x) { return ui.stat(Math.floor(x * 100 + 1e-6) / 100); }
  function T(mot, lib) { return ui.terme(mot, lib); }
  /** Caractéristique principale de la classe qui a un mini-jeu. */
  function princ(p) { var j = AG.CLASSES[p.cls].stats.filter(function (s) { return AG.jeux.parStat(s); }); return j[0] || AG.CLASSES[p.cls].stats[0]; }
  /** Ligne « libellé … valeur » dont le libellé peut être un nœud (mot touchable). */
  function ligneT(lib, val, style) { return el('div', { class: 'ligne entre', style: style || '' }, el('span', null, lib), typeof val === 'string' || typeof val === 'number' ? el('b', { text: String(val) }) : val); }
  function aller(id, params) { return function () { AG.aller(id, params || null, { racine: true }); }; }

  /** Programme du jour : deux propositions, une choisie. Avant la première séance du jour on choisit (état coché) ; ensuite il est figé et résumé en une ligne.
      Les textes disent « à l'honneur » et « fatiguée » en toutes lettres ; les facteurs viennent de AG.PROGRAMME. */
  function adj(stat) { return stat === 'reflexes' ? 'fatigués' : 'fatiguée'; }
  function mult(x) { return '×' + U.dec(x, 1); }
  /** Réveille le personnage et affiche le bilan du réveil (un seul appui depuis la chambre quand le repos est terminé). */
  function reveil(p) {
    if (!R.etatRepos(p).enCours) return;
    var res = R.reveiller(p); AG.son.jouer('ok'); ui.modale({ titre: 'Réveil', corps: [ui.ligne('Énergie', '+' + Math.floor(res.energie)), res.complet ? ui.ligne('Bien reposé', '+' + pct(res.bonus) + ' d\'entraînement') : el('span', { class: 'doux', text: 'Réveil anticipé : pas de bonus d\'entraînement.' }), res.complet ? el('span', { class: 'doux', text: 'Le bonus vaut pour la première séance de chaque caractéristique.' }) : null], actions: [{ texte: 'Continuer', surClic: function () { AG.aller('chambre', null, { racine: true }); } }], fermable: false });
  }
  AG.programmeCarte = function (p, o) {
    if (!R.programmes || !AG.PROGRAMME) return null;
    R.partDuJour(p, AG.STATS[0]);   // remet à zéro les séances d'un jour passé
    var liste = R.programmes(p), cur = R.programme(p), fige = AG.STATS.some(function (s) { return p.entr.n[s] > 0; });
    function phrase(g) { return [el('b', { text: AG.NOMS_STAT[g.honneur] }), ' à l\'honneur (' + mult(AG.PROGRAMME.honneur) + '), ', el('b', { text: AG.NOMS_STAT[g.fatigue] }), ' ' + adj(g.fatigue) + ' (' + mult(AG.PROGRAMME.fatigue) + ')']; }
    var tete = el('div', { class: 'ligne entre' }, el('b', { style: 'font-size:17px' }, T('programme du jour', 'Programme du jour')), fige ? el('span', { class: 'etiquette', style: 'background:rgba(90,58,22,.2);color:var(--encre)', text: 'Choisi' }) : null);
    if (fige) return el('div', { class: 'parch col', style: 'margin:10px 16px 0;padding:10px 12px;gap:4px' }, tete, el('span', { style: 'font-size:14.5px' }, phrase(cur)), el('span', { class: 'doux', style: 'font-size:14px', text: 'Figé aujourd\'hui. Nouveau choix demain.' }));
    var choix = liste.map(function (g, i) {
      var actif = cur.choix === i;
      return el('button', { type: 'button', 'data-multiligne': '1', class: actif ? 'choisi' : '', 'aria-pressed': actif ? 'true' : 'false',
        style: 'display:flex;align-items:center;gap:8px;text-align:left;min-height:52px;padding:6px 10px;border-radius:10px;border:2px solid ' + (actif ? '#C98A1A' : 'rgba(90,54,6,.55)') + ';background:' + (actif ? 'rgba(201,138,26,.22)' : 'rgba(90,58,22,.06)') + ';color:var(--encre);font-size:14.5px;line-height:1.2',
        on: { click: function () { if (actif) return; var r = R.choisirProgramme(p, i); if (!r.ok) { ui.toast(r.raison); return; } AG.son.jouer('clic'); AG.rafraichir(); } } },
        el('span', { style: 'flex-shrink:0;width:22px;height:22px;border-radius:50%;border:2px solid #7A4A0C;display:flex;align-items:center;justify-content:center;background:' + (actif ? '#C98A1A' : 'transparent') }, actif ? ui.icone('coche', 14, '#fff') : null),
        el('span', { style: 'min-width:0' }, phrase(g)));
    });
    return el('div', { class: 'parch col', style: 'margin:10px 16px 0;padding:10px 12px;gap:6px' }, tete,
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Choisis avant ta première séance du jour.' }), choix);
  };

  // ---------- rang : ce qu'il demande, ce qu'il débloque (règles lues dans etat.js, tour.js et objets.js)
  var RG = AG.rang = {
    /** Ce que le rang r (1 à 8) débloque : liste de phrases. */
    debloque: function (r) {
      var l = [];
      // les étages qu'ouvre le rang : lus dans AG.tour.rangRequis, qui fait foi
      var T = AG.tour, n, debut = 0, fin = 0;
      for (n = 1; n <= 100 && T; n++) if (T.rangRequis(n) === r) { if (!debut) debut = n; fin = n; }
      l.push(r >= 8 ? 'Les étages 81 à 100 de la tour, puis la suite sans fin' : debut ? 'Les étages ' + debut + ' à ' + fin + ' de la tour' : 'De nouveaux étages de la tour');
      l.push('L\'équipement de rang ' + AG.RANGS[r] + ' devient portable');
      if (R.emplacements({ rang: r }) > R.emplacements({ rang: r - 1 })) l.push('Un emplacement de compétence de plus (' + R.emplacements({ rang: r }) + ' en tout)');
      l.push('Un meilleur butin dans la tour (qualités plus hautes plus souvent)');
      if (r === 2) l.push('Les objets Légendaires à l\'objet mystère');
      if (r === 4) l.push('Les objets Mythiques à l\'objet mystère');
      l.push('Une prime de ' + U.fmt(150 * r * r) + ' pièces d\'or');
      return l;
    },
    /** Estimation grossière du nombre de séances qui séparent du seuil (une séance bien jouée, première du jour). */
    seances: function (p) {
      var suiv = R.rangSuivant(p); if (suiv == null) return 0;
      var reste = AG.SEUILS_RANG[suiv] - R.total(p); if (reste <= 0) return 0;
      var somme = 0, n = 0;
      AG.STATS.forEach(function (s) { if (!AG.jeux.parStat(s)) return; somme += R.pointsNiveau(Math.ceil(p.stats[s] / 40) + 4, 0, p.stats[s]); n++; });
      var moy = n ? somme / n : 0.5;
      return Math.max(1, Math.ceil(reste / Math.max(0.05, moy)));
    },
    /** Phrase claire de l'objectif, avec mots touchables. */
    phrase: function (p) {
      var suiv = R.rangSuivant(p), total = R.total(p); if (suiv == null) return [];
      var seuil = AG.SEUILS_RANG[suiv];
      if (total >= seuil) return ['Total de tes ', T('caractéristique', 'caractéristiques'), ' : ', tronque1(total), ' (', U.fmt(seuil), ' demandés). L\'', T('épreuve'), ' du ', T('rang'), ' ' + AG.RANGS[suiv] + ' est ouverte.'];
      return ['Total de tes ', T('caractéristique', 'caractéristiques'), ' : ', tronque1(total), ' sur ', U.fmt(seuil), ' pour tenter l\'', T('épreuve'), ' du ', T('rang'), ' ' + AG.RANGS[suiv] + '.'];
    },
    /** Carte « prochain objectif » (chambre, fin de combat). o : {compact, sansBouton}. */
    carte: function (p, o) {
      o = o || {};
      var suiv = R.rangSuivant(p), total = R.total(p);
      if (suiv == null) return el('div', { class: 'parch col', style: 'padding:12px 14px;gap:4px' }, el('span', { class: 'gotique', style: 'font-size:22px', text: 'Rang ' + AG.RANGS[p.rang] + ' : le sommet' }), el('span', { class: 'doux', text: 'Il n\'y a plus d\'épreuve de rang. La tour continue à l\'infini : jusqu\'où iras-tu ?' }));
      var seuil = AG.SEUILS_RANG[suiv], base = AG.SEUILS_RANG[p.rang], ouverte = total >= seuil, ns = RG.seances(p);
      var bloc = el('div', { class: o.compact ? 'col' : 'parch col', style: o.compact ? 'padding:10px 12px;gap:6px;border-radius:8px;background:rgba(90,58,22,.14);border:1px solid rgba(90,58,22,.45)' : 'padding:12px 14px;gap:8px' },
        el('div', { class: 'ligne entre', style: 'align-items:baseline;gap:8px' }, el('span', { class: 'gotique', style: 'font-size:' + (o.compact ? 19 : 22) + 'px', text: 'Objectif : épreuve du rang\u00a0' + AG.RANGS[suiv] }), el('b', { style: 'white-space:nowrap', text: tronque1(total) + ' / ' + U.fmt(seuil) })),
        ui.jauge(total - base, seuil - base, 'doree'));
      // l'essentiel : une phrase ; le détail (total, ce que débloque le rang) derrière « Ce que débloque le rang X »
      if (ouverte) bloc.appendChild(el('span', { style: 'font-size:15px' }, 'Le total est atteint : l\'', T('épreuve'), ' est ouverte.'));
      else bloc.appendChild(el('span', { style: 'font-size:15px' }, 'Il te manque ' + U.fmt(Math.ceil(seuil - total)) + ' points, environ ' + ns + ' ', T('séance', ns > 1 ? 'séances' : 'séance'), '.'));
      if (o.liste) {
        bloc.appendChild(el('span', { class: 'doux', style: 'font-size:14.5px' }, RG.phrase(p)));
        bloc.appendChild(el('div', { class: 'col', style: 'gap:2px' }, el('b', { style: 'font-size:15px', text: 'Le rang ' + AG.RANGS[suiv] + ' débloque :' }), RG.debloque(suiv).map(function (t) { return el('span', { style: 'font-size:14.5px', text: '• ' + t }); })));
      } else if (!o.compact) {
        bloc.appendChild(ui.plus('Ce que débloque le rang ' + AG.RANGS[suiv], [el('span', { class: 'doux', style: 'font-size:14.5px' }, RG.phrase(p)),
          el('div', { class: 'col', style: 'gap:2px' }, RG.debloque(suiv).slice(0, 4).map(function (t) { return el('span', { style: 'font-size:14.5px', text: '• ' + t }); }))]));
      }
      if (!o.sansBouton) bloc.appendChild(ouverte
        ? ui.bouton(p.epreuve.bloquee ? 'Après un repos' : 'Passer l\'épreuve', { petit: true, classe: 'h44', desactive: !!p.epreuve.bloquee || !!p.repos, surClic: aller('epreuve') })
        : ui.bouton('S\'entraîner', { style: 'fer', petit: true, classe: 'h44', surClic: aller('entrainement') }));
      return bloc;
    }
  };
  /** Dans le panneau de fin d'un combat gagné, rappelle toujours l'objectif suivant (visionneuse de combat : on l'enveloppe sans la modifier). */
  AG.installerCrochets = function () {
    if (!AG.combatUI || AG.combatUI._objectif) return;
    var orig = AG.combatUI.jouer; AG.combatUI._objectif = true;
    AG.combatUI.jouer = function (o) {
      var sf = o && o.surFin;
      if (typeof sf === 'function' && !/mannequin/i.test(o.titre || '') && o.ambiance !== 'profondeurs') {   // une descente enchaîne les combats : pas de rappel d'objectif entre deux portes
        o.surFin = function (res, g) {
          var f = sf(res, g);
          try { var p = AG.perso(); if (p && res && res.vainqueur === 'a' && f && Array.isArray(f.lignes)) f.lignes.push(el('div', { style: 'margin-top:6px' }, RG.carte(p, { compact: true }))); } catch (e) { console.error(e); }
          return f;
        };
      }
      return orig.apply(this, arguments);
    };
  };

  // ---------- guidage de la première session (AG.etat.guide : facultatif, toléré absent)
  /* Cinq étapes, une consigne à la fois, jamais bloquantes. L'avancement se déduit de ce que le joueur fait vraiment
     (séances, combats : comparés à `base`, relevée au lancement) ou des écrans qu'il ouvre (profil, compétences, repos).
     État : { etape (0 à 5), masque, fini, force, vuProfil, vuComp, dormi, base: {seances, combats}, dernier: {stat, de, a} }. */
  /** Objet du coffre que le personnage peut porter tout de suite dans un emplacement libre (le plus récent), ou null. */
  function aEquiper(p) {
    var O = AG.objets, c = (AG.etat && AG.etat.coffre) || [], i, o;
    for (i = c.length - 1; i >= 0; i--) { o = c[i]; if (o && !p.equip[o.slot] && O.peutPorter(o, p).ok) return o; }
    return null;
  }
  function nbPortes(p) { var n = 0; for (var k in p.equip) if (p.equip[k]) n++; return n; }
  var ETAPES = [
    { cible: 'entrainer', principal: true, fait: function (p, g) { return p.suivi.seances > g.base.seances; },
      texte: function (p) { return 'Entraîne-toi une première fois : lance une séance de ' + AG.NOMS_STAT[princ(p)] + ', la {caractéristique} principale de ta classe.'; } },
    { cible: 'tour', principal: true, fait: function (p, g) { return p.suivi.combats > g.base.combats; }, bouton: ['Monter dans la tour', aller('tour')],
      texte: function () { return 'Monte dans la tour et lance ton premier combat : c\'est là que tes points servent.'; } },
    // l'objet gagné au premier combat ne sert à rien tant qu'il dort au coffre ; sans objet à porter, l'étape passe toute seule
    { cible: 'equiper', fait: function (p, g) { return nbPortes(p) > (g.base.equip || 0) || !aEquiper(p); }, bouton: ['Équipement', aller('equipement')],
      texte: function (p) { var o = aEquiper(p); return 'Équipe l\'objet que tu viens de gagner' + (o ? ' : ' + o.nom + ' (' + AG.objets.NOMS_SLOT[o.slot].toLowerCase() + ')' : '') + '. Il ajoute des points à tes caractéristiques.'; } },
    { cible: 'competences', fait: function (p, g) { return !!g.vuComp; }, bouton: ['Voir mes compétences', aller('competences')],
      texte: function () { return 'Regarde tes {compétence|compétences} : ce sont elles qui se battent pour toi pendant le combat.'; } },
    { cible: 'dormir', principal: true, fait: function (p, g) { return !!g.dormi || !!p.repos; }, bouton: ['Dormir', aller('repos')],
      texte: function () { return 'Va dormir : le repos rend ton {énergie} et te donne un bonus pour ton prochain entraînement.'; } }
  ];
  function etatGuide() {
    var e = AG.etat; if (!e) return null;
    if (!e.guide || typeof e.guide !== 'object') e.guide = { etape: 0 };
    var g = e.guide, p = AG.perso();
    if (typeof g.etape !== 'number') g.etape = 0;
    if (!g.base) g.base = { seances: p ? p.suivi.seances : 0, combats: p ? p.suivi.combats : 0, equip: p ? nbPortes(p) : 0 };
    if (typeof g.base.equip !== 'number') g.base.equip = p ? nbPortes(p) : 0;
    return g;
  }
  function avancer(g, p) {
    var n = g.etape;
    while (g.etape < ETAPES.length && ETAPES[g.etape].fait(p, g)) g.etape++;
    if (g.etape !== n) AG.sauver();
  }
  var GD = AG.guide = {
    ETAPES: ETAPES,
    /** État du guide s'il est à montrer (ni fini ni masqué), sinon null. Fait avancer les étapes accomplies. */
    actif: function () {
      var g = etatGuide(), p = AG.perso(); if (!g || !p || g.fini || g.masque) return null;
      if (!g.force && (p.rang > 0 || p.tour.max >= 3 || p.suivi.seances >= 12)) { g.fini = true; AG.sauver(); return null; }   // joueur déjà avancé : jamais de guide
      avancer(g, p);
      return g;
    },
    /** Cible de l'étape courante : 'entrainer' | 'tour' | 'equiper' | 'competences' | 'dormir' (null si rien à montrer). */
    cible: function () { var g = GD.actif(); return g && g.etape < ETAPES.length ? ETAPES[g.etape].cible : null; },
    /** Onglet de la barre du bas à mettre en évidence. */
    cibleNav: function () { var c = GD.cible(); return c === 'entrainer' ? 'entrainement' : c === 'tour' ? 'tour' : null; },
    /** Objet à équiper à l'étape « équipement » (ou null). */
    objetAEquiper: function () { var p = AG.perso(); return p ? aEquiper(p) : null; },
    /** Appelé à chaque changement d'écran. */
    visite: function (id) {
      var g = etatGuide(), p = AG.perso(); if (!g || !p || g.fini) return;
      var avant = g.etape; avancer(g, p);
      if (id === 'competences' && g.etape === 3) g.vuComp = true;
      if (id === 'chambre' && avant >= ETAPES.length) g.fini = true;   // le message de fin n'est montré qu'une fois
      if (g.vuProfil || g.vuComp || g.fini) { avancer(g, p); AG.sauver(); }
    },
    noterSeance: function (stat, de, a) { var g = etatGuide(); if (g && !g.fini) { g.dernier = { stat: stat, de: de, a: a }; AG.sauver(); } },
    noterSommeil: function () { var g = etatGuide(); if (g && !g.fini) { g.dormi = true; AG.sauver(); } },
    masquer: function () { var g = etatGuide(); if (g) { g.masque = true; AG.sauver(); } },
    afficher: function () { var g = etatGuide(); if (g) { g.masque = false; AG.sauver(); } },
    /** Relance depuis le début (réglages). */
    relancer: function () {
      var p = AG.perso();
      AG.etat.guide = { etape: 0, force: true, masque: false, fini: false, vuProfil: false, vuComp: false, dormi: false, base: { seances: p ? p.suivi.seances : 0, combats: p ? p.suivi.combats : 0, equip: p ? nbPortes(p) : 0 } };
      AG.sauver();
    },
    /** Bandeau de consigne pour l'écran 'chambre', 'entrainement' ou 'tour' (null si rien à dire ici). */
    bandeau: function (ecran) {
      var g = GD.actif(); if (!g) return null;
      var fin = g.etape >= ETAPES.length, e = fin ? null : ETAPES[g.etape], p = AG.perso();
      if (fin && ecran !== 'chambre') return null;
      if (ecran === 'entrainement' && g.etape > 0) return null;
      if (ecran === 'tour' && (fin || e.cible !== 'tour')) return null;
      if (ecran === 'equipement' && (fin || e.cible !== 'equiper')) return null;
      var points = el('span', { class: 'g-points', 'aria-hidden': 'true' }, ETAPES.map(function (x, i) { return el('i', { class: i < g.etape ? 'fait' : '' }); }));
      var corps = el('div', { class: 'bois guide', role: 'note' },
        el('div', { class: 'g-haut' }, el('span', { text: fin ? 'Guide terminé' : 'Guide · étape ' + (g.etape + 1) + ' sur ' + ETAPES.length }), points),
        el('span', { class: 'g-texte' }, fin ? ui.texteT('Tu connais la boucle : t\'entraîner, combattre, te reposer. Le guide s\'efface. Un mot t\'échappe ? Le lexique est dans les réglages.') : ui.texteT(e.texte(p, g))));
      var bas = el('div', { class: 'g-bas' });
      if (fin) bas.appendChild(ui.bouton('Compris', { petit: true, classe: 'h44', surClic: function () { g.fini = true; AG.sauver(); AG.rafraichir(); } }));
      else {
        if (e.bouton && ecran !== 'tour' && ecran !== 'equipement' && (ecran !== 'chambre' || !e.principal)) bas.appendChild(ui.bouton(e.bouton[0], { petit: true, classe: 'h44', surClic: e.bouton[1] }));
        else bas.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: ecran === 'chambre' ? 'Le bouton qui brille t\'attend.' : ecran === 'tour' ? 'Le bouton « Combattre » est en bas.' : ecran === 'equipement' ? 'Touche l\'emplacement, puis « Équiper ».' : 'La carte qui brille t\'attend.' }));
        bas.appendChild(el('button', { type: 'button', class: 'g-masquer', text: 'Masquer le guide', on: { click: function () { GD.masquer(); ui.toast('Guide masqué. Tu peux le relancer dans les réglages.'); AG.rafraichir(); } } }));
      }
      corps.appendChild(bas);
      return corps;
    }
  };

  /** Tuile du second plan de la chambre. */
  function tuile(icone, texte, surClic, pastille, mise) {
    return el('button', { type: 'button', 'data-multiligne': '1', class: 'bois' + (mise ? ' mise-en-avant' : ''), style: 'position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:64px;padding:4px 2px;font-size:14px;font-weight:700;line-height:1.1;text-align:center', 'aria-label': texte + (pastille ? ', ' + pastille + ' à voir' : ''), on: { click: function () { AG.son.jouer('clic'); surClic(); } } },
      ui.icone(icone, 22, '#FFD469'), el('span', { text: texte }),
      pastille ? ui.pastille(pastille, { coin: true }) : null);
  }

  /** Scène : décor + personnage en pied. */
  function scene(decor, sprite, hauteur, o) {
    o = o || {};
    return el('div', { style: 'position:relative;height:' + hauteur + ';flex-shrink:0;overflow:hidden;background:#0d0a10 url(' + AG.img.decor(decor) + ') ' + (o.position || 'center 30%') + '/cover' },
      sprite ? el('img', { src: AG.img.corps(sprite), alt: '', style: 'position:absolute;left:' + (o.x || '50%') + ';bottom:' + (o.bas || '4%') + ';height:' + (o.taille || '76%') + ';transform:translateX(-50%);filter:drop-shadow(0 10px 8px rgba(0,0,0,.6))' }) : null,
      el('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;top:0;height:42%;background:linear-gradient(180deg,rgba(18,12,20,.92),rgba(18,12,20,0))' }),
      el('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;bottom:0;height:26%;background:linear-gradient(0deg,#17121C,rgba(23,18,28,0))' }));
  }

  // ---------- bienvenue
  AG.ecran('bienvenue', {
    rendre: function (v) {
      v.appendChild(el('div', { style: 'flex:1;display:flex;flex-direction:column;justify-content:flex-end;background:#0d0a10 url(' + AG.img.decor('arene') + ') center/cover' },
        el('div', { style: 'padding:60px 20px 26px;background:linear-gradient(0deg,#17121C 55%,rgba(23,18,28,0));display:flex;flex-direction:column;gap:12px' },
          el('h1', { class: 'titre', style: 'font-size:72px', text: 'Aguerri' }),
          el('p', { style: 'margin:0;font-size:18px', text: 'Entraîne ton personnage toi-même, règle ses compétences, puis envoie-le se battre dans la tour et l\'arène.' }),
          ui.bouton('Créer mon personnage', { large: true, surClic: function () { AG.aller('creation'); } }))));
    }
  });

  // ---------- création
  AG.ecran('creation', {
    rendre: function (v, prm) {
      var c = prm.choix || (prm.choix = { nom: '', race: 'humain', sexe: 'f', cls: 'guerrier' });
      var sprite = c.race + '-' + c.sexe, race = AG.RACES[c.race];
      function maj() { var i = document.getElementById('nom'); if (i) c.nom = i.value; AG.rafraichir(); }
      var champ = el('input', { id: 'nom', class: 'parch', type: 'text', maxlength: 14, placeholder: 'Écris-le ici', value: c.nom, autocomplete: 'off', style: 'min-width:0;width:100%;height:44px;flex:0 0 auto;padding:0 12px;font-family:var(--f-titre);font-size:22px;font-weight:800' });
      var creer = ui.bouton('Créer le personnage', {
        large: true, surClic: function () {
          var nom = champ.value.trim().replace(/\s+/g, ' ');
          if (nom.length < 2) { ui.toast('Donne-lui un nom d\'au moins deux lettres.'); champ.focus(); return; }
          if (!AG.etat) AG.etat = AG.nouvelEtat();
          if (AG.etat.persos.length >= AG.MAX_PERSOS) { ui.toast('Les trois emplacements sont pris.'); return; }
          R.creerPerso({ nom: nom, race: c.race, sexe: c.sexe, cls: c.cls }); AG.sauver();
          AG.aller('chambre', null, { racine: true });
        }
      });
      AG.ajouter(v, [
        ui.entete('Nouveau personnage', { retour: AG.etat && AG.etat.persos.length ? true : function () { AG.aller('bienvenue', null, { racine: true }); } }),
        el('div', { style: 'margin:8px 16px 0;display:flex;gap:10px;flex-shrink:0' },
          el('div', { style: 'flex:0 0 40%;height:214px;border-radius:10px;overflow:hidden;border:2px solid var(--or2);box-shadow:0 0 0 1px var(--or4),0 8px 18px rgba(0,0,0,.6);background:linear-gradient(rgba(13,10,16,.35),rgba(13,10,16,.7)),url(' + AG.img.decor('chambre') + ') center/cover' },
            el('img', { src: AG.img.corps(sprite), alt: '', style: 'display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;padding:6px 4px 4px;filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))' })),
          el('div', { class: 'col grandir', style: 'gap:6px;min-width:0;justify-content:center' },
            el('label', { for: 'nom', style: 'font-weight:700', text: 'Son nom' }), champ,
            el('span', { class: 'gotique', style: 'font-size:21px;color:var(--or);line-height:1.1;margin-top:4px', text: (c.sexe === 'f' ? AG.CLASSES[c.cls].f : AG.CLASSES[c.cls].nom) + ' ' + (c.sexe === 'f' && race.f ? race.f : race.nom).toLowerCase() }),
            el('span', { class: 'doux', style: 'font-size:14px;line-height:1.25', text: APPARENCES[sprite] ? APPARENCES[sprite][0] + ', ' + APPARENCES[sprite][1].toLowerCase() + '.' : '' }))),
        el('h2', { class: 'titre t2', style: 'margin:10px 16px 0', text: 'Race' }),
        el('div', { style: 'padding:6px 16px 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' }, AG.ORDRE_RACES.map(function (r) {
          return el('button', { type: 'button', class: 'bois' + (r === c.race ? ' choisi' : ''), 'aria-pressed': r === c.race ? 'true' : 'false', style: 'display:flex;flex-direction:column;align-items:center;gap:2px;min-height:104px;padding:6px 2px 6px;font-weight:700;white-space:nowrap;color:' + (r === c.race ? 'var(--or)' : 'var(--ivoire)'), on: { click: function () { c.race = r; maj(); } } },
            ui.portrait(r + '-' + c.sexe, 60, { style: 'border-width:2px' }), el('span', { style: 'font-size:15px', text: AG.RACES[r].nom }), el('span', { style: 'font-size:12.5px;font-weight:600;color:var(--ivoire2)', text: AG.NOMS_STAT[AG.RACES[r].bonus] + (AG.valeurs.bonusRace() ? ' +' + pct(AG.valeurs.bonusRace()) : '') }));
        })),
        el('p', { class: 'doux', style: 'margin:6px 16px 0;font-size:14px', text: race.nom + ' : ' + race.desc + (AG.valeurs.bonusRace() ? ' +' + pct(AG.valeurs.bonusRace()) + ' de ' : ' Bonus de ') + AG.NOMS_STAT[race.bonus] + ' à l\'entraînement.' }),
        el('h2', { class: 'titre t2', style: 'margin:10px 16px 0', text: 'Apparence' }),
        el('div', { class: 'grille2', style: 'padding:6px 16px 0;gap:8px' }, ['f', 'h'].map(function (s) {
          var a = APPARENCES[c.race + '-' + s];
          return el('button', { type: 'button', class: 'bois' + (s === c.sexe ? ' choisi' : ''), 'aria-pressed': s === c.sexe ? 'true' : 'false', style: 'display:flex;align-items:center;gap:10px;min-height:72px;padding:5px 10px;text-align:left', on: { click: function () { c.sexe = s; maj(); } } },
            ui.portrait(c.race + '-' + s, 58, { style: 'border-width:2px' }),
            el('span', { class: 'col', style: 'gap:2px;font-size:15px;font-weight:800;line-height:1.1;color:' + (s === c.sexe ? 'var(--or)' : 'var(--ivoire)') }, a[0], el('span', { class: 'doux', style: 'font-size:14px;font-weight:400', text: a[1] })));
        })),
        el('h2', { class: 'titre t2', style: 'margin:10px 16px 0', text: 'Classe' }),
        el('div', { class: 'grille3', style: 'padding:6px 16px 0' }, AG.ORDRE_CLASSES.map(function (k) {
          var d = AG.CLASSES[k];
          return el('button', { type: 'button', class: 'bois' + (k === c.cls ? ' choisi' : ''), 'aria-pressed': k === c.cls ? 'true' : 'false', style: 'display:flex;flex-direction:column;align-items:flex-start;min-height:58px;padding:4px 10px 5px;text-align:left', on: { click: function () { c.cls = k; maj(); } } },
            el('span', { class: 'gotique', style: 'font-size:21px;color:var(--or)', text: c.sexe === 'f' ? d.f : d.nom }),
            el('span', { class: 'doux', style: 'font-size:14px;line-height:1.15' }, AG.NOMS_STAT[d.stats[0]], el('br'), AG.NOMS_STAT[d.stats[1]]));
        })),
        el('p', { class: 'doux', style: 'margin:6px 16px 0;font-size:14px', text: AG.CLASSES[c.cls].style }),
        el('div', { style: 'margin-top:auto;position:sticky;bottom:0;z-index:5;flex-shrink:0;padding:14px 16px 14px;background:linear-gradient(rgba(23,18,28,0),rgba(23,18,28,.96) 30%)' }, creer)
      ]);
    }
  });

  // ---------- personnages
  AG.ecran('persos', {
    rendre: function (v) {
      var e = AG.etat, actif = AG.perso();
      AG.ajouter(v, [ui.entete('Tes personnages', { retour: true }),
        el('p', { style: 'margin:6px 16px 0', text: AG.MAX_PERSOS + ' emplacements. L\'or et le coffre sont communs à tous.' })]);
      e.persos.forEach(function (p) {
        var r = R.etatRepos(p), estActif = p === actif, suiv = R.rangSuivant(p);
        var etat = r.enCours ? (r.fini ? 'Repos terminé' : 'Dort encore ' + U.duree(r.reste)) : (p.sexe === 'f' ? 'Éveillée, ' : 'Éveillé, ') + Math.floor(p.energie) + ' d\'énergie';
        v.appendChild(el('div', { class: 'parch col' + (estActif ? ' choisi' : ''), style: 'margin:12px 16px 0;padding:10px 12px;gap:8px' },
          el('div', { class: 'ligne', style: 'gap:12px' },
            ui.portrait(AG.sprite(p), 72),
            el('div', { class: 'grandir col', style: 'gap:2px' },
              el('div', { class: 'ligne', style: 'gap:8px' }, el('span', { class: 'gotique', style: 'font-size:25px;color:' + (estActif ? 'var(--rouge2)' : 'var(--encre)'), text: p.nom }), estActif ? el('span', { class: 'etiquette or', text: 'En jeu' }) : null),
              el('span', { style: 'font-size:14.5px' }, AG.titrePerso(p) + ', ', T('rang'), ' ' + AG.RANGS[p.rang]),
              el('span', { style: 'font-size:14.5px;font-weight:700', text: etat }),
              el('span', { class: 'doux', style: 'font-size:14px', text: suiv != null ? 'Total ' + tronque1(R.total(p)) + ' sur ' + U.fmt(AG.SEUILS_RANG[suiv]) + ' pour l\'épreuve du rang ' + AG.RANGS[suiv] : 'Rang maximal' }))),
          el('div', { class: estActif ? 'col' : 'grille2' },
            estActif ? null : ui.bouton('Choisir', { petit: true, classe: 'h44', surClic: function () { e.actif = p.id; AG.sauver(); AG.aller('chambre', null, { racine: true }); } }),
            ui.bouton('Supprimer', { style: 'fer', petit: true, classe: 'h44', surClic: function () {
              ui.confirmer('Supprimer ' + p.nom + ' ? Ses caractéristiques, son rang et son équipement porté seront perdus.', function () {
                e.persos.splice(e.persos.indexOf(p), 1); if (e.actif === p.id) e.actif = e.persos[0] ? e.persos[0].id : null; AG.sauver();
                if (!e.persos.length) AG.aller('bienvenue', null, { racine: true }); else AG.rafraichir();
              }, { titre: 'Supprimer', oui: 'Supprimer' });
            } }))));
      });
      if (e.persos.length < AG.MAX_PERSOS) v.appendChild(el('button', { type: 'button', style: 'margin:12px 16px 0;min-height:80px;border:2px dashed var(--or2);border-radius:10px;background:rgba(18,12,20,.5);font-size:18px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px', on: { click: function () { AG.aller('creation'); } } }, ui.icone('plus', 22, '#FFD469'), 'Créer un personnage'));
      v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 16px;font-size:14.5px', text: 'Chaque personnage a sa propre énergie, son repos, son rang et son équipement porté.' }));
    }
  });

  // ---------- chambre (accueil)
  /** Gros bouton d'action principale. a : {texte, sous, icone, va, mise} */
  function gros(a) {
    return el('button', { type: 'button', class: 'or btn large' + (a.mise ? ' mise-en-avant' : ''), style: 'min-height:68px;flex-direction:row;justify-content:flex-start;gap:12px;text-align:left;padding:8px 16px', on: { click: function () { AG.son.init(); AG.son.jouer('clic'); a.va(); } } },
      ui.icone(a.icone, 30),
      el('span', { class: 'col', style: 'gap:1px' }, el('span', { style: 'font-size:21px;font-weight:800;line-height:1.1', text: a.texte }), a.sous ? el('span', { style: 'font-size:14px;font-weight:600;line-height:1.2', text: a.sous }) : null));
  }
  AG.ecran('chambre', {
    nav: 'chambre',
    rendre: function (v) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      var rp = R.etatRepos(p), total = R.total(p), suiv = R.rangSuivant(p);
      var cible = AG.guide.cible();
      var haut = scene(rp.enCours ? 'chambre_nuit' : 'chambre', rp.enCours ? null : AG.sprite(p), 'min(340px,40vh)', { taille: '72%', bas: '16%' });
      haut.appendChild(el('header', { style: 'position:absolute;left:16px;right:16px;top:16px;display:flex;align-items:center;gap:12px' },
        ui.blason(p.rang, 44),
        el('div', { class: 'grandir col', style: 'gap:0' }, el('span', { class: 'titre', style: 'font-size:clamp(26px,8.2vw,32px);overflow-wrap:anywhere', text: p.nom }), el('span', { style: 'font-size:15px;font-weight:500;text-shadow:0 1px 2px rgba(0,0,0,.8)' }, T('rang', 'Rang ' + AG.RANGS[p.rang]), ' · ' + AG.titrePerso(p))),
        el('div', { class: 'col', style: 'align-items:flex-end;gap:6px' }, ui.bourse(),
          el('button', { type: 'button', class: 'vide pastille-bouton', on: { click: function () { AG.son.jouer('clic'); AG.aller('reglages'); } } }, ui.icone('reglages', 20, '#FFD469'), el('span', { text: 'Réglages' })))));
      if (rp.enCours) haut.appendChild(el('div', { class: 'parch ligne', style: 'position:absolute;left:16px;bottom:70px;gap:8px;padding:5px 12px 5px 9px;border-radius:18px;font-size:14px;font-weight:700;white-space:nowrap' }, ui.icone('lune', 16, '#1F3F8F'), el('span', { id: 'ch-repos', text: rp.fini ? 'Repos terminé' : 'Dort encore ' + U.duree(rp.reste) })));
      else if (p.bonusRepos) haut.appendChild(el('div', { class: 'parch ligne', style: 'position:absolute;left:16px;bottom:70px;gap:8px;padding:5px 12px 5px 9px;border-radius:18px;font-size:14px;font-weight:700' }, ui.icone('lune', 16, '#1F3F8F'), el('span', null, T('bien reposé', p.sexe === 'f' ? 'Bien reposée' : 'Bien reposé'), ' : +' + pct(p.bonusRepos.val) + ' d\'entraînement')));
      haut.appendChild(el('div', { class: 'bois ligne', style: 'position:absolute;left:16px;right:16px;bottom:6px;padding:8px 12px 8px 8px' },
        el('img', { src: AG.img.stat('energie'), alt: '', width: 36, height: 36 }),
        el('div', { class: 'grandir col', style: 'gap:5px' }, el('div', { class: 'ligne entre', style: 'font-size:15px' }, el('b', null, T('énergie', 'Énergie')), el('b', { text: Math.floor(p.energie) + ' / ' + AG.ENERGIE_MAX })), ui.jauge(p.energie, AG.ENERGIE_MAX, 'verte'))));
      v.appendChild(haut);
      AG.ajouter(v, AG.guide.bandeau('chambre'));

      // action principale du moment
      var nq = AG.quetes.aRecevoir(p), ne = AG.encheres && AG.encheres.nbARecuperer ? (AG.encheres.nbARecuperer() || 0) : 0;
      var ouverte = suiv != null && total >= AG.SEUILS_RANG[suiv], peutEntr = R.peutAgir(p, AG.COUT_SEANCE);
      var ACT = {
        entrainer: { id: 'entrainer', texte: 'S\'entraîner', court: 'S\'entraîner', icone: 'entrainement', sous: 'Énergie ' + Math.floor(p.energie) + ' / ' + AG.ENERGIE_MAX + ' · ' + AG.COUT_SEANCE + ' par séance', va: aller('entrainement') },
        tour: { id: 'tour', texte: 'Monter dans la tour', court: 'La tour', icone: 'tour', sous: 'Un combat coûte ' + AG.COUT_COMBAT + ' d\'énergie', va: aller('tour') },
        repos: { id: 'repos', texte: rp.enCours ? (rp.fini ? 'Réveiller ' + p.nom : 'Voir le repos') : 'Dormir', court: rp.enCours ? (rp.fini ? 'Réveiller' : 'Le repos') : 'Se reposer', icone: 'lune', sous: rp.enCours ? (rp.fini ? 'Le repos est terminé' : 'Dort encore ' + U.duree(rp.reste)) : 'Le repos rend l\'énergie et donne un bonus d\'entraînement', va: rp.enCours && rp.fini ? ui.garde(function () { reveil(p); }) : function () { AG.aller('repos'); } }
      };
      var prin = null;
      if (rp.enCours) prin = ACT.repos;
      else if (cible === 'entrainer' && peutEntr) prin = ACT.entrainer;
      else if (cible === 'tour') prin = ACT.tour;
      else if (cible === 'dormir') prin = ACT.repos;
      else if (ouverte && !p.epreuve.bloquee) prin = { id: 'epreuve', texte: 'Passer l\'épreuve du rang ' + AG.RANGS[suiv], icone: 'etoile', sous: 'Trois mini-jeux, sans coût d\'énergie', va: function () { AG.aller('epreuve'); } };
      else if (nq || ne) prin = { id: 'recuperer', texte: 'Récupérer tes gains', icone: 'coffre', sous: nq ? (nq + (nq > 1 ? ' quêtes terminées' : ' quête terminée')) : (ne + (ne > 1 ? ' objets' : ' objet') + ' à l\'hôtel des ventes'), va: function () { AG.aller(nq ? 'quetes' : 'encheres'); } };
      else if (peutEntr) prin = ACT.entrainer;
      else { prin = ACT.repos; prin.sous = 'Il faut ' + AG.COUT_SEANCE + ' d\'énergie pour une séance : ' + p.nom + ' est trop fatigué' + (p.sexe === 'f' ? 'e' : '') + '.'; }
      prin.mise = !!cible && (cible === prin.id || (cible === 'dormir' && prin.id === 'repos') || (cible === 'entrainer' && prin.id === 'entrainer'));
      v.appendChild(el('div', { style: 'padding:14px 16px 0' }, gros(prin)));
      var sec = ['entrainer', 'tour', 'repos'].filter(function (k) { return k !== prin.id; });
      v.appendChild(el('div', { style: 'padding:10px 16px 0;display:grid;gap:10px;grid-template-columns:repeat(' + sec.length + ',minmax(0,1fr))' }, sec.map(function (k) {
        return ui.bouton(ACT[k].court, { style: 'fer', petit: true, classe: 'h44', surClic: ACT[k].va });
      })));

      var prof = AG.profondeurs.panneau(p); if (prof) v.appendChild(el('div', { style: 'padding:14px 16px 0' }, prof));

      // objectif de rang : toujours visible
      v.appendChild(el('div', { style: 'margin:16px 16px 0' }, RG.carte(p, { sansBouton: prin.id === 'epreuve' || prin.id === 'entrainer' })));

      // le reste, en second plan
      v.appendChild(el('h2', { class: 'titre t3', style: 'margin:16px 16px 0', text: 'Le reste' }));
      var enchRecup = AG.encheres ? AG.encheres.nbARecuperer() || null : null;
      v.appendChild(el('div', { class: 'grille3', style: 'padding:8px 16px 0;gap:8px' },
        tuile('competences', 'Compétences', function () { AG.aller('competences'); }, null, cible === 'competences'),
        tuile('equipement', 'Équipement', function () { AG.aller('equipement'); }, AG.objets.SLOTS.filter(function (s) { return R.mieuxPour(p, s); }).length || null, cible === 'equiper'),
        tuile('marteau_vente', 'Hôtel des ventes', function () { AG.aller('encheres'); }, enchRecup),
        tuile('profil', 'Profil', function () { AG.aller('profil'); }),
        tuile('quetes', 'Quêtes', function () { AG.aller('quetes'); }, nq || null),
        tuile('classements', 'Classements', function () { AG.aller('classements'); }),
        tuile('etoile', 'Objectifs', function () { AG.aller('objectifs'); }, (AG.objectifs && AG.objectifs.aRecuperer(p)) || null),
        tuile('personnages', 'Personnages', function () { AG.aller('persos'); }),
        tuile('livre', 'Lexique', function () { AG.aller('lexique'); })));
      v.appendChild(el('div', { style: 'height:24px;flex-shrink:0' }));
    },
    tic: function () { var p = AG.perso(), s = document.getElementById('ch-repos'); if (p && s) { var r = R.etatRepos(p); s.textContent = r.fini ? 'Repos terminé' : 'Dort encore ' + U.duree(r.reste); } }
  });

  // ---------- entraînement
  /** Fait monter le chiffre d'une carte de de à a et remplit la barre (retour de séance). */
  function animerGain(val, barre, de, a) {
    var d = 900, t0 = null;
    function pas(t) {
      if (!val.isConnected) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / d);
      val.textContent = ui.stat(de + (a - de) * k);
      if (k < 1) requestAnimationFrame(pas); else val.textContent = ui.stat(a);
    }
    setTimeout(function () { if (!val.isConnected) return; requestAnimationFrame(pas); barre.style.width = ((a - Math.floor(a)) * 100).toFixed(1) + '%'; }, 350);
  }
  /** Explication des cartes d'entraînement (ouverte par le « ? ») : les mots du jeu y restent touchables. */
  function expliquerCartes() {
    ui.modale({ titre: 'Lire les cartes', corps: [
      el('span', null, 'Le grand chiffre est ta valeur actuelle ; la barre dorée montre le chemin jusqu\'au point entier suivant.'),
      el('span', null, '« Gain 100 % » est ta ', T('part du jour'), ' : la part du gain qui compte pour ta prochaine séance sur cette ', T('caractéristique'), '.', AG.PROGRAMME ? [' Le ', T('programme du jour'), ' peut la relever ou la baisser.'] : null),
      el('span', null, 'Chaque séance de plus sur une même caractéristique rapporte moins : ' + AG.valeurs.parts() + '. Tout repart à 100 % ' + AG.valeurs.nuit() + '. Plus ton ', T('niveau', 'niveau'), ' est haut dans le mini-jeu, plus tu gagnes.')
    ], actions: [{ texte: 'Compris' }] });
  }
  AG.ecran('entrainement', {
    nav: 'entrainement',
    rendre: function (v, prm) {
      var p = AG.perso(), cible = AG.guide.cible(), mon = princ(p), gain = prm && prm.gain && !prm.gain.vu ? prm.gain : null;
      if (gain) gain.vu = true;
      var haut = scene('entrainement', AG.sprite(p), '170px', { taille: '74%', bas: '2%', x: '78%', position: 'center 60%' });
      haut.appendChild(el('div', { style: 'position:absolute;left:16px;right:16px;top:16px' }, el('h1', { class: 'titre t1', text: 'Salle d\'entraînement' }),
        el('span', { style: 'font-size:15px;text-shadow:0 1px 2px #000' }, T('énergie', Math.floor(p.energie) + ' points d\'énergie'), '. Une ', T('séance'), ' en coûte ' + AG.COUT_SEANCE + '.')));
      v.appendChild(haut);
      AG.ajouter(v, ui.avisSommeil(p));
      AG.ajouter(v, AG.guide.bandeau('entrainement'));
      if (p.bonusRepos) v.appendChild(el('div', { class: 'bois ligne', style: 'margin:10px 16px 0;padding:8px 12px' }, ui.icone('lune', 20, '#9CC3FF'), el('span', null, T('bien reposé', p.sexe === 'f' ? 'Bien reposée' : 'Bien reposé'), ' : +' + pct(p.bonusRepos.val) + ' sur la première séance de chaque caractéristique.')));
      AG.ajouter(v, AG.programmeCarte(p));
      v.appendChild(el('div', { class: 'ligne', style: 'margin:6px 16px 0;gap:8px' },
        el('span', { class: 'doux grandir', style: 'font-size:14.5px' }, 'Touche une carte pour t\'entraîner. Valeur, progression et ', T('part du jour'), ' y sont indiquées.'),
        el('button', { type: 'button', class: 'fer aide-rond', 'aria-label': 'Comment lire ces cartes ?', text: '?', on: { click: function () { AG.son.jouer('clic'); expliquerCartes(); } } })));
      var g = el('div', { class: 'grille2', style: 'padding:12px 16px 0' });
      AG.STATS.forEach(function (s) {
        var def = AG.jeux.parStat(s), part = R.partDuJour(p, s), br = R.bonusReposPour(p, s), anim = gain && gain.stat === s && gain.a > gain.de;
        var val = el('span', { class: 'gotique stat-val', text: ui.stat(anim ? gain.de : p.stats[s]) });
        var vue = anim ? (Math.floor(gain.a) > Math.floor(gain.de) ? 0 : gain.de - Math.floor(gain.de)) : p.stats[s] - Math.floor(p.stats[s]);
        var barre = ui.jauge(vue, 1, 'doree'); barre.className += ' fine';
        if (anim) animerGain(val, barre.firstChild, gain.de, gain.a);
        g.appendChild(el('button', { type: 'button', class: 'parch' + (cible === 'entrainer' && s === mon ? ' mise-en-avant' : ''), disabled: !def, 'aria-label': AG.NOMS_STAT[s] + ' ' + ui.stat(p.stats[s]) + ', gain ' + pct(part), style: 'position:relative;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:8px 10px 10px;text-align:left;min-height:120px', on: { click: function () { ouvrirJeu(p, s); } } },
          el('div', { class: 'ligne entre', style: 'align-items:center' }, el('img', { src: AG.img.stat(s), alt: '', width: 46, height: 46 }), val),
          el('div', { class: 'col', style: 'gap:0;min-width:0' }, el('b', { style: 'font-size:17px', text: AG.NOMS_STAT[s] }), el('span', { class: 'doux', style: 'font-size:14px', text: def ? def.nom : 'Bientôt' })),
          barre,
          el('span', { class: 'etiquette gain-et', style: 'align-self:flex-start;background:' + (part >= 1 ? '#1C6A3E' : part >= 0.25 ? '#8A5A0F' : '#5A4028') + ';color:#fff', text: 'Gain ' + pct(part) + (br ? ' +' + pct(br) : '') }),
          anim ? el('span', { class: 'gain-vol', text: gainTxt(gain.a - gain.de) }) : null));
      });
      v.appendChild(g);
      v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' }));
      if (!R.peutAgir(p, AG.COUT_SEANCE) && !p.repos) v.appendChild(el('div', { style: 'padding:0 16px 16px' }, ui.bouton('Plus assez d\'énergie : aller dormir', { large: true, surClic: function () { AG.aller('repos'); } })));
    }
  });
  function ouvrirJeu(p, stat) {
    var def = AG.jeux.parStat(stat); if (!def) return;
    var part = R.partDuJour(p, stat), br = R.bonusReposPour(p, stat), peut = R.peutAgir(p, AG.COUT_SEANCE);
    var ref = Math.ceil(p.stats[stat] / 40) + 4, gRef = R.calculGain(p, stat, { niveau: ref, progression: 0 }).gain;
    var regles = [].concat((def.regles || []).map(function (r) { return el('span', { class: 'doux', text: r }); }),
      [el('span', { class: 'doux' }, 'En haut : ton ', T('niveau'), ' en cours et, en doré, le temps qui reste.' + (gRef > 0 ? ' Repère : le niveau ' + ref + ' rapporterait ' + gainTxt(gRef) + ' ici.' : ''))]);
    var m = ui.modale({
      titre: def.nom, colonne: true,
      corps: [el('div', { class: 'ligne' }, el('img', { src: AG.img.stat(stat), alt: '', width: 52, height: 52 }), el('div', { class: 'col', style: 'gap:2px' }, el('b', { text: AG.NOMS_STAT[stat] + ' : ' + dec1(p.stats[stat]) }), el('span', { class: 'doux', text: AG.EFFET_STAT[stat] }))),
        el('span', { text: def.resume }),
        el('div', { class: 'col', style: 'gap:4px;border-top:1px solid rgba(90,54,6,.45);padding-top:8px' },
          ligneT(T('part du jour', 'Gain du jour'), pct(part) + (br ? ' +' + pct(br) : '')), ligneT(T('énergie', 'Coût'), AG.COUT_SEANCE + ' énergie')),
        peut ? null : el('b', { style: 'color:var(--rouge2)', text: p.repos ? p.nom + ' dort : ni entraînement ni combat.' : 'Pas assez d\'énergie : il faut dormir pour en retrouver.' }),
        ui.plus('Règles du jeu et repère', regles)],
      actions: [peut ? { texte: 'Commencer', surClic: ui.garde(function () { if (R.depenser(p, AG.COUT_SEANCE)) { AG.sauver(); AG.aller('seance', { stat: stat }); } }) }
          : { texte: p.repos ? 'Voir le repos' : 'Aller dormir', surClic: function () { AG.aller('repos'); } },
        { texte: 'Fermer', style: 'fer' }]
    });
  }

  // ---------- séance de mini-jeu (entraînement ou épreuve)
  var seanceCtrl = null;
  /** Fenêtre de fin de séance : niveau réussi, détail du gain, avant → après, ce qui aurait donné plus. */
  function bilanSeance(p, stat, res, retour) {
    var avant = p.stats[stat], def = AG.jeux.parStat(stat), nom = AG.NOMS_STAT[stat];
    var ref = Math.ceil(avant / 40) + 5, niveauRef = res.niveau < ref ? ref : res.niveau + 2;
    var hypo = R.calculGain(p, stat, { niveau: niveauRef, progression: 0 }).gain;
    var partAvant = R.partDuJour(p, stat), rangDuJour = p.entr.n[stat] + 1, coef0 = R.coefProgramme ? R.coefProgramme(p, stat) : 1, partBase = partAvant / coef0;
    var g = R.terminerSeance(p, stat, res), apres = p.stats[stat], coef = coef0;
    AG.guide.noterSeance(stat, avant, apres);
    AG.son.jouer(g.gain > 0 ? 'niveau' : 'fin');
    var peut = R.peutAgir(p, AG.COUT_SEANCE), partSuite = R.partDuJour(p, stat), reste = Math.floor(apres) + 1 - apres;
    var mieux = [], rb = AG.valeurs.bonusRepos();
    if (hypo > g.gain + 0.005) mieux.push('Au niveau ' + niveauRef + ', tu aurais gagné ' + gainTxt(hypo) + ' au lieu de ' + plus(g.gain) + '.');
    if (partBase < 0.999 && g.gain > 0) mieux.push('Avec une part du jour à 100 %, cette séance aurait rapporté ' + gainTxt(g.gain / partBase) + '.');
    if (!g.repos && g.gain > 0 && rb) mieux.push('Un repos complet donne ' + pct(rb.max) + ' de plus sur la première séance de chaque caractéristique.');
    function retourEnt() { retour(avant, apres, g.gain)(); }
    // l'essentiel d'abord (niveau, gain, ce qui reste à faire) ; le détail du calcul derrière « Voir le détail »
    var detail = [
      el('span', { class: 'doux', text: res.niveau > 0 ? 'Le niveau ' + (res.niveau + 1) + ', affiché en haut pendant le jeu, n\'a pas été terminé.' : 'Aucun niveau terminé cette fois : le niveau 1 t\'a échappé.' }),
      el('div', { class: 'col', style: 'gap:4px' },
        ligneT('Points du niveau réussi', plus(g.base)),
        ligneT(T('part du jour', 'Part du jour'), '× ' + pct(coef ? g.part / coef : g.part)), el('span', { class: 'doux', style: 'font-size:14px;margin-top:-2px', text: rangDuJour + (rangDuJour === 1 ? 're' : 'e') + ' séance du jour en ' + nom + '.' }),
        coef !== 1 ? ligneT(T('programme du jour', 'Programme du jour'), '× ' + pct(coef) + (coef > 1 ? ' (à l\'honneur)' : ' (fatiguée)')) : null,
        g.repos ? ligneT(T('bien reposé', 'Bonus de repos'), '+' + pct(g.repos)) : null, g.race ? ligneT(T('avantage de race'), '+' + pct(g.race)) : null, g.guilde ? ligneT(T('bonus de guilde'), '+' + pct(g.guilde)) : null),
      mieux.length ? el('div', { class: 'col', style: 'gap:3px;padding:8px 10px;border-radius:8px;background:rgba(90,58,22,.14);border:1px solid rgba(90,58,22,.45)' }, el('b', { text: 'Ce qui aurait donné plus' }), mieux.map(function (t) { return el('span', { style: 'font-size:14.5px', text: t }); })) : null
    ];
    var m = ui.modale({
      titre: 'Séance terminée', fermable: false, colonne: true,
      corps: [el('div', { class: 'ligne', style: 'justify-content:center;gap:16px' }, el('img', { src: AG.img.stat(stat), alt: '', width: 56, height: 56 }),
        el('div', { class: 'col', style: 'gap:0;align-items:center' }, el('span', { class: 'doux', text: 'Dernier niveau réussi' }), el('span', { class: 'gotique', style: 'font-size:48px;color:var(--rouge2)', text: String(res.niveau) }))),
        el('div', { class: 'col', style: 'gap:6px' },
          el('div', { class: 'ligne entre', style: 'font-size:19px' }, el('b', { text: nom }), el('b', { style: 'color:#1C6A3E', text: ui.stat(avant) + ' → ' + ui.stat(apres) + '  (' + plus(g.gain) + ')' })),
          ui.jauge(apres - Math.floor(apres), 1, 'doree'),
          el('span', { class: 'doux', style: 'font-size:14px', text: g.gain > 0 ? 'Encore ' + ui.stat(reste) + ' pour atteindre ' + (Math.floor(apres) + 1) + '.' : 'À ce niveau de ' + nom + ', il faut aller plus loin pour progresser.' })),
        partSuite < 1 ? el('span', { class: 'doux', style: 'font-size:14px' }, 'Prochaine séance en ' + nom + ' : ' + pct(partSuite) + '.') : null,
        ui.plus('Voir le détail', detail)],
      actions: [peut ? { texte: 'Rejouer (gain ' + pct(partSuite) + ')', surClic: ui.garde(function () { if (R.depenser(p, AG.COUT_SEANCE)) { AG.sauver(); AG.aller('seance', { stat: stat }, { remplacer: true }); } }) }
          : { texte: 'Aller dormir', surClic: function () { AG.aller('repos'); } },
        { texte: 'Retour à l\'entraînement', style: 'fer', surClic: retourEnt }]
    });
  }
  AG.ecran('seance', {
    rendre: function (v, prm) {
      var p = AG.perso(), def = AG.jeux.parStat(prm.stat), ep = prm.epreuve || null, fini = false;
      var hud = AG.jeux.hud(v, { titre: def.nom, seuil: ep ? ep.seuil : null });
      hud.racine.appendChild(el('button', { type: 'button', class: 'vide', 'aria-label': 'Quitter', style: 'position:absolute;right:6px;top:58px;width:44px;height:44px;z-index:30;opacity:.75;display:flex;align-items:center;justify-content:center', on: { click: function () {
        ui.confirmer(ep ? 'Quitter fait échouer l\'épreuve.' : 'Quitter maintenant ? L\'énergie de la séance est perdue.', function () {
          fini = true; if (seanceCtrl) { try { seanceCtrl.arreter(); } catch (e) {} seanceCtrl = null; }
          if (ep) { R.echouerEpreuve(p); AG.aller('profil', null, { racine: true }); } else AG.aller('entrainement', null, { racine: true });
        }, { titre: 'Quitter', oui: 'Quitter' });
      } } }, ui.icone('fermer', 20)));
      if (!ep && p.suivi.seances < 3) hud.racine.appendChild(el('div', { class: 'aide-hud', text: 'En haut : ton niveau en cours à gauche, et la barre dorée, le temps qui reste.' }));
      function surFin(res) {
        if (fini) return; fini = true; seanceCtrl = null;
        res = res || {}; res.niveau = Math.max(0, Math.floor(res.niveau || 0)); res.progression = U.borner(res.progression || 0, 0, 1);
        if (ep) return finEpreuve(p, prm, res);
        bilanSeance(p, prm.stat, res, function (avant, apres, gain) { return function () { AG.aller('entrainement', { gain: { stat: prm.stat, de: avant, a: apres, g: gain } }, { racine: true }); }; });
      }
      try { seanceCtrl = def.lancer(hud.zone, { graine: U.graine(), hud: hud, seuil: ep ? ep.seuil : undefined, surFin: surFin }); }
      catch (e) { console.error(e); ui.toast('Le mini-jeu n\'a pas pu démarrer.'); if (!ep) { p.energie = Math.min(AG.ENERGIE_MAX, p.energie + AG.COUT_SEANCE); AG.sauver(); } AG.aller(ep ? 'profil' : 'entrainement', null, { racine: true }); }
    },
    quitter: function () { if (seanceCtrl) { try { seanceCtrl.arreter(); } catch (e) {} seanceCtrl = null; } }
  });
  function finEpreuve(p, prm, res) {
    var ep = prm.epreuve, ok = res.niveau >= ep.seuil;
    ep.resultats.push({ stat: prm.stat, niveau: res.niveau, ok: ok });
    if (!ok) {
      R.echouerEpreuve(p); AG.son.jouer('fin');
      ui.modale({ titre: 'Épreuve manquée', fermable: false, corps: [el('span', { text: AG.jeux.parStat(prm.stat).nom + ' : niveau ' + res.niveau + ' réussi, il fallait le niveau ' + ep.seuil + '.' }), el('span', { class: 'doux' }, 'Il faudra un repos complet avant de retenter. En attendant, entraîne-toi : chaque point de ', T('caractéristique'), ' rend l\'', T('épreuve'), ' plus facile.')],
        actions: [{ texte: 'Aller dormir', surClic: function () { AG.aller('repos', null, { racine: true }); } }, { texte: 'Retour', style: 'fer', surClic: function () { AG.aller('chambre', null, { racine: true }); } }] });
      return;
    }
    if (ep.resultats.length < ep.jeux.length) {
      var suiv = ep.jeux[ep.resultats.length];
      ui.modale({ titre: 'Manche réussie', fermable: false, corps: [el('span', { text: 'Niveau ' + res.niveau + ' atteint (objectif ' + ep.seuil + ').' }), el('b', { text: 'Manche ' + (ep.resultats.length + 1) + ' sur ' + ep.jeux.length + ' : ' + AG.jeux.parStat(suiv).nom })],
        actions: [{ texte: 'Continuer', surClic: function () { AG.aller('seance', { stat: suiv, epreuve: ep }, { remplacer: true }); } }] });
      return;
    }
    var r = R.reussirEpreuve(p); AG.son.jouer('parfait');
    ui.modale({ titre: 'Rang ' + AG.RANGS[r.rang] + ' obtenu', fermable: false,
      corps: [el('div', { style: 'display:flex;justify-content:center' }, ui.blason(r.rang, 80)), el('span', { text: p.nom + ' passe au rang ' + AG.RANGS[r.rang] + '.' }),
        ui.ligne('Prime', ui.prix(r.or)),
        el('b', { text: 'Ce que ce rang débloque' }), el('div', { class: 'col', style: 'gap:3px' }, RG.debloque(r.rang).slice(0, -1).map(function (t) { return el('span', { style: 'font-size:15px', text: '• ' + t }); }))],
      actions: [{ texte: 'Continuer', surClic: function () { AG.aller('chambre', null, { racine: true }); } }] });
  }

  // ---------- épreuve de rang
  AG.ecran('epreuve', {
    rendre: function (v) {
      var p = AG.perso(), suiv = R.rangSuivant(p);
      v.appendChild(ui.entete('Épreuve du rang ' + (suiv != null ? AG.RANGS[suiv] : ''), { retour: true }));
      if (suiv == null) {
        v.appendChild(el('p', { class: 'marge', style: 'margin-top:14px', text: 'Tu as atteint le plus haut rang : il n\'y a plus d\'épreuve.' }));
        v.appendChild(el('div', { style: 'padding:12px 16px 0' }, ui.bouton('Monter dans la tour', { large: true, surClic: aller('tour') })));
        return;
      }
      if (!R.epreuveOuverte(p)) {
        v.appendChild(el('p', { class: 'marge', style: 'margin:14px 0 0' }, 'L\'', T('épreuve'), ' n\'est pas encore ouverte.'));
        v.appendChild(el('div', { style: 'margin:12px 16px 0' }, RG.carte(p, { sansBouton: true, liste: true })));
        v.appendChild(el('div', { style: 'padding:14px 16px 0' }, ui.bouton('Aller m\'entraîner', { large: true, surClic: aller('entrainement') })));
        return;
      }
      var jeux = R.jeuxEpreuve(p), seuil = R.seuilEpreuve(p), resume = R.resumeEpreuve(p), manquants = jeux.filter(function (s) { return !AG.jeux.parStat(s); });
      v.appendChild(el('div', { class: 'parch col', style: 'margin:14px 16px 0;padding:14px' },
        el('span', null, 'Trois mini-jeux à enchaîner. Dans chacun, il faut atteindre le ', T('niveau'), ' ' + seuil + '. Un seul échec, et il faudra un repos avant de retenter.'),
        jeux.map(function (s, i) { var d = AG.jeux.parStat(s); return el('div', { class: 'ligne' }, el('img', { src: AG.img.stat(s), alt: '', width: 44, height: 44 }), el('div', { class: 'col', style: 'gap:0' }, el('b', { text: (i + 1) + '. ' + (d ? d.nom : AG.NOMS_STAT[s]) }), el('span', { class: 'doux', text: AG.NOMS_STAT[s] + (i === 2 ? ', tirée au sort' : ', caractéristique de ta classe') }))); }),
        el('span', { class: 'doux', text: 'L\'épreuve ne coûte pas d\'énergie.' })));
      v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 0;padding:10px 14px;gap:3px' },
        el('b', { style: 'color:var(--or)', text: 'Si tu réussis : le rang ' + AG.RANGS[suiv] }), RG.debloque(suiv).map(function (t) { return el('span', { style: 'font-size:14.5px', text: '• ' + t }); })));
      if (resume) v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 0;padding:10px 14px;gap:3px' }, resume.jeux.map(function (j) { return el('span', { style: 'font-size:14.5px', text: j.nom + ' : meilleur niveau ' + j.meilleur + ', ' + (j.atteint ? 'niveau exigé atteint' : 'il manque ' + (j.requis - j.meilleur)) }); }), resume.lignes.map(function (t) { return el('span', { class: 'doux', style: 'font-size:14px', text: t }); })));
      AG.ajouter(v, ui.avisSommeil(p));
      var bloque = p.epreuve.bloquee;
      v.appendChild(el('div', { style: 'margin-top:auto;padding:14px 16px 18px;display:flex;flex-direction:column;gap:10px' },
        bloque ? el('div', { class: 'bois', style: 'padding:12px' }, 'Épreuve manquée. Nouvelle tentative après un repos complet.') : null,
        bloque ? ui.bouton('Aller dormir', { large: true, surClic: function () { AG.aller('repos'); } })
          : ui.bouton('Commencer l\'épreuve', { large: true, desactive: !!p.repos || manquants.length > 0, surClic: function () { AG.aller('seance', { stat: jeux[0], epreuve: { jeux: jeux, seuil: seuil, resultats: [] } }); } })));
    }
  });

  // ---------- repos
  var reposChoix = 6;
  AG.ecran('repos', {
    nav: 'chambre',
    rendre: function (v) {
      var p = AG.perso(), r = R.etatRepos(p);
      var haut = scene('chambre_nuit', null, '220px', { position: 'left 40%' });
      haut.appendChild(el('div', { style: 'position:absolute;left:16px;right:16px;top:16px' }, el('h1', { class: 'titre t1', text: 'Repos' }), el('span', { style: 'font-size:15px;text-shadow:0 1px 2px #000' }, T('énergie', 'Énergie'), ' actuelle : ' + Math.floor(p.energie) + ' sur ' + AG.ENERGIE_MAX)));
      v.appendChild(haut);
      if (r.enCours) {
        var gain = Math.min(AG.ENERGIE_MAX - p.energie, (AG.valeurs.reposParHeure() || 0) * (r.fini ? r.heures : Math.floor(r.ecoule / 3600000)));
        v.appendChild(el('div', { class: 'parch col', style: 'margin:14px 16px 0;padding:14px' },
          el('span', { class: 'gotique', style: 'font-size:24px', id: 'rp-titre', text: r.fini ? p.nom + ' a fini de dormir' : p.nom + ' dort' }),
          el('div', { class: 'jauge bleue' }, el('i', { id: 'rp-jauge', style: 'width:' + (r.ecoule / (r.heures * 3600000) * 100).toFixed(1) + '%' })),
          ui.ligne('Repos prévu', r.heures + ' h'), ui.ligne('Temps restant', el('b', { id: 'rp-reste', text: r.fini ? 'Terminé' : U.duree(r.reste) })),
          ligneT(el('span', null, T('énergie', 'Énergie'), ' au réveil maintenant'), '+' + Math.floor(gain)),
          el('span', { class: 'doux' }, r.fini ? 'Le bonus ' : 'Un réveil anticipé garde l\'énergie des heures complètes, mais perd le bonus ', T('bien reposé', '« Bien reposé »'), r.fini ? ' l\'attend.' : ' d\'entraînement.')));
        v.appendChild(el('div', { style: 'padding:14px 16px 0' }, ui.bouton(r.fini ? 'Réveiller ' + p.nom : 'Réveiller maintenant', { large: true, style: r.fini ? 'or' : 'fer', surClic: function () {
          function faire() { reveil(p); }
          if (R.etatRepos(p).fini) faire(); else ui.confirmer('Réveiller ' + p.nom + ' avant la fin ? Le bonus d\'entraînement sera perdu.', faire, { titre: 'Réveil anticipé', oui: 'Réveiller' });
        } })));
        v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 16px;font-size:14.5px', text: 'Pendant le repos, ni entraînement ni combat. ' + p.nom + ' défend toujours en arène.' }));
        return;
      }
      var h = reposChoix, ap = R.apercuRepos(p, h), reveil = new Date(Date.now() + h * 3600000);
      v.appendChild(el('div', { class: 'parch col', style: 'margin:14px 16px 0;padding:12px 14px 14px' },
        el('span', { class: 'gotique', style: 'font-size:22px', text: 'Combien de temps ' + p.nom + ' dort-' + (p.sexe === 'f' ? 'elle' : 'il') + ' ?' }),
        el('div', { class: 'grille4' }, [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return ui.bouton(n + ' h', { style: n === h ? 'or' : 'fer', petit: true, classe: 'h44', surClic: function () { reposChoix = n; AG.rafraichir(); } }); })),
        el('span', { class: 'doux', style: 'font-size:14px', text: p.energie >= AG.ENERGIE_MAX ? 'Ton énergie est déjà pleine : seul le bonus d\'entraînement compte ici.' : 'Plus tu dors longtemps, plus tu récupères d\'énergie et de bonus.' })));
      v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 0;padding:10px 14px;gap:4px' },
        ligneT(T('énergie', 'Énergie au réveil'), el('b', { style: 'color:#8FE0A8', text: Math.floor(ap.energie) + ' sur ' + AG.ENERGIE_MAX })),
        ligneT(T('bien reposé', 'Bonus d\'entraînement'), el('b', { style: 'color:var(--or)', text: '+' + pct(ap.bonus) })),
        ui.ligne('Réveil', 'à ' + reveil.getHours() + ' h ' + ('0' + reveil.getMinutes()).slice(-2))));
      v.appendChild(el('div', { style: 'padding:14px 16px 0' }, ui.bouton('Dormir ' + h + (h > 1 ? ' heures' : ' heure'), { large: true, surClic: function () { R.coucher(p, h); AG.guide.noterSommeil(); AG.son.jouer('ok'); AG.aller('chambre', null, { racine: true }); } })));
      v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 16px;font-size:14.5px', text: (function () { var e = AG.valeurs.reposParHeure(), b = AG.valeurs.bonusRepos(); return 'Chaque heure rend ' + (e ? U.dec(e, 1).replace(/,0$/, '') + ' points d\'énergie' : 'de l\'énergie') + (b ? ' et ajoute ' + pct(b.heure) + ' de bonus, jusqu\'à ' + pct(b.max) : '') + '. Le repos ne peut jamais être accéléré.'; })() }));
    },
    tic: function () {
      var p = AG.perso(); if (!p || !p.repos) return; var r = R.etatRepos(p), a = document.getElementById('rp-reste'), j = document.getElementById('rp-jauge');
      if (a) a.textContent = r.fini ? 'Terminé' : U.duree(r.reste); if (j) j.style.width = (r.ecoule / (r.heures * 3600000) * 100).toFixed(1) + '%';
      if (r.fini && a && !a.dataset.fini) { a.dataset.fini = '1'; AG.rafraichir(); }
    }
  });

  // ---------- profil
  AG.ecran('profil', {
    rendre: function (v) {
      var p = AG.perso(), e = R.statsEff(p), total = R.total(p), suiv = R.rangSuivant(p), princ = AG.CLASSES[p.cls].stats;
      v.appendChild(ui.entete('Profil', { retour: true, droite: ui.bourse() }));
      v.appendChild(el('div', { class: 'parch ligne', style: 'margin:12px 16px 0;padding:10px 12px;gap:12px' }, ui.portrait(AG.sprite(p), 76), el('div', { class: 'grandir col', style: 'gap:2px' }, el('span', { class: 'gotique', style: 'font-size:28px', text: p.nom }), el('span', { text: AG.titrePerso(p) }), el('span', { class: 'doux', style: 'font-size:14px', text: 'Puissance ' + U.fmt(R.puissance(p)) + ' · étage ' + p.tour.max + ' de la tour' })), ui.blason(p.rang, 52)));
      var liste = el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:10px 12px;gap:6px' }, el('div', { class: 'ligne entre' }, el('span', { class: 'gotique', style: 'font-size:22px', text: 'Caractéristiques' }), el('b', { text: 'Total ' + U.fmt(Math.floor(total)) })));
      AG.STATS.forEach(function (s) {
        var b = e.bonus[s] || 0;
        liste.appendChild(el('div', { class: 'ligne', style: 'gap:10px' }, el('img', { src: AG.img.stat(s), alt: '', width: 38, height: 38 }),
          el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { text: AG.NOMS_STAT[s] + (princ.indexOf(s) >= 0 ? ' ★' : '') }), el('span', { class: 'doux', style: 'font-size:14px', text: AG.EFFET_STAT[s] })),
          el('span', { class: 'gotique', style: 'font-size:26px', text: ui.stat(p.stats[s]) }), b ? el('b', { style: 'color:#1C6A3E;min-width:34px;text-align:right', text: ui.stat(b, true) }) : el('span', { style: 'min-width:34px' })));
      });
      v.appendChild(liste);
      if (AG.combat && AG.combat.derive) {
        var d = AG.combat.derive(R.combattant(p));
        v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 0;padding:10px 14px;gap:4px' }, el('span', { class: 'gotique', style: 'font-size:20px;color:var(--or)', text: 'En combat' }),
          ui.ligne('Points de vie', U.fmt(d.pvMax)), ui.ligne('Mana', U.fmt(d.manaMax)), d.intervalleAttaque ? ui.ligne('Une attaque toutes les', U.dec(d.intervalleAttaque, 2) + ' s') : null,
          d.critique != null ? ui.ligne('Coup critique', pct(d.critique)) : null, d.esquive != null ? ui.ligne('Esquive', pct(d.esquive)) : null));
      }
      // rang
      var bloc = el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' });
      if (suiv != null) {
        var seuil = AG.SEUILS_RANG[suiv], ouverte = total >= seuil;
        AG.ajouter(bloc, [el('span', { class: 'gotique', style: 'font-size:22px', text: 'Épreuve du rang ' + AG.RANGS[suiv] }), ui.jauge(total - AG.SEUILS_RANG[p.rang], seuil - AG.SEUILS_RANG[p.rang], 'doree'),
          el('span', { class: 'doux', text: ouverte ? 'Trois mini-jeux, niveau ' + R.seuilEpreuve(p) + ' à atteindre dans chacun.' : U.fmt(Math.floor(total)) + ' sur ' + U.fmt(seuil) + ' points de caractéristiques.' }),
          ouverte ? ui.bouton(p.epreuve.bloquee ? 'Après un repos' : 'Passer l\'épreuve', { desactive: p.epreuve.bloquee, surClic: function () { AG.aller('epreuve'); } }) : null]);
      } else bloc.appendChild(el('span', { class: 'gotique', style: 'font-size:22px', text: 'Rang ' + AG.RANGS[p.rang] + ', le plus haut' }));
      v.appendChild(bloc);
      // classe
      var cout = R.coutClasse(p);
      v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 16px;padding:12px 14px' }, el('span', { class: 'gotique', style: 'font-size:20px;color:var(--or)', text: 'Changer de classe' }),
        el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Garde ses caractéristiques, son rang et son équipement. Seules les compétences changent ; leurs améliorations sont conservées si tu reviens.' }),
        ui.bouton('Choisir une classe', { style: 'fer', surClic: function () {
          var m = ui.modale({ titre: 'Changer de classe', corps: [ui.ligne('Coût', ui.prix(cout)), el('div', { class: 'col' }, AG.ORDRE_CLASSES.filter(function (k) { return k !== p.cls; }).map(function (k) {
            var c = AG.CLASSES[k];
            return el('button', { type: 'button', class: 'bois', style: 'padding:8px 12px;text-align:left;display:flex;flex-direction:column', disabled: AG.etat.or < cout, on: { click: function () { if (R.changerClasse(p, k)) { m.fermer(); AG.son.jouer('or'); ui.toast(p.nom + ' devient ' + (p.sexe === 'f' ? c.f : c.nom).toLowerCase() + '.'); AG.rafraichir(); } } } },
              el('span', { class: 'gotique', style: 'font-size:21px;color:var(--or)', text: p.sexe === 'f' ? c.f : c.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: AG.NOMS_STAT[c.stats[0]] + ', ' + AG.NOMS_STAT[c.stats[1]] + '. ' + c.style }));
          })), AG.etat.or < cout ? el('b', { style: 'color:var(--rouge2)', text: 'Pas assez d\'or.' }) : null] });
        } })));
    }
  });

  // ---------- quêtes
  var VERS = { seance: ['entrainement', 'S\'entraîner'], niveau: ['entrainement', 'S\'entraîner'], tour: ['tour', 'Aller à la tour'], arene: ['arene', 'Aller à l\'arène'], repos: ['repos', 'Aller dormir'], boss: ['guilde', 'Aller à la guilde'] };
  AG.ecran('quetes', {
    rendre: function (v) {
      var p = AG.perso(), l = AG.quetes.duJour(p);
      v.appendChild(ui.entete('Quêtes du jour', { retour: true, droite: ui.bourse() }));
      v.appendChild(el('p', { class: 'doux', style: 'margin:8px 16px 0;font-size:14.5px' }, 'Trois ', T('quête', 'quêtes'), ' par jour : fais ce qui est demandé, puis touche « Recevoir » pour l\'or.'));
      l.forEach(function (q) {
        var faite = q.prog >= q.but, vers = VERS[q.type], prog = Math.min(q.prog, q.but);
        v.appendChild(el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:10px 14px;gap:6px;' + (q.recu ? 'opacity:.6' : '') },
          el('div', { class: 'ligne entre' }, el('b', { style: 'font-size:17px', text: q.texte }), ui.prix(q.or)),
          ui.jauge(prog, q.but, 'doree'),
          el('div', { class: 'ligne entre' }, el('span', { class: 'doux', text: prog + ' sur ' + q.but }),
            q.recu ? el('b', { text: 'Récompense reçue' })
              : faite ? ui.bouton('Recevoir', { petit: true, classe: 'h44', surClic: function () { var g = AG.quetes.recevoir(p, q); if (g) { AG.son.jouer('or'); ui.toast('+' + g + ' pièces d\'or'); AG.rafraichir(); } } })
                : (vers ? ui.bouton(vers[1], { petit: true, classe: 'h44', style: 'fer', surClic: aller(vers[0]) } ) : ui.bouton('Recevoir (' + prog + '/' + q.but + ')', { petit: true, classe: 'h44', desactive: true })))));
      });
      v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 16px;font-size:14.5px', id: 'q-reste', text: 'Trois nouvelles quêtes dans ' + U.duree(AG.avantMinuit()) + '.' }));
    }
  });

  // ---------- réglages
  AG.ecran('reglages', {
    rendre: function (v) {
      var e = AG.etat, s = AG.store.nuage, g = e.guide || {}, p = AG.perso();
      /** Une ligne de réglage sonore : interrupteur, et curseur de volume quand c'est allumé. */
      function sonorite(nom, cle, vol) {
        var rg = e.reglages, m = AG.musique.reglages(), actif2 = rg[cle] !== false, val = Math.round((vol ? m[vol] : 0) * 100), aff = el('span', { class: 'doux', style: 'min-width:46px;text-align:right;font-weight:700', text: val + ' %' });
        function essai() { if (cle === 'son') AG.son.jouer('ok'); else if (cle === 'vibrations') AG.vibrer(40); }
        return el('div', { class: 'col', style: 'gap:2px' },
          el('div', { class: 'ligne entre' }, el('b', { text: nom }), ui.bouton(actif2 ? 'Activé' : 'Coupé', { petit: true, classe: 'h44', style: actif2 ? 'or' : 'fer', icone: vol ? (actif2 ? 'son' : 'muet') : null, aria: nom + ' : ' + (actif2 ? 'activé' : 'coupé'), surClic: function () { rg[cle] = !actif2; AG.musique.appliquer(); AG.sauver(); essai(); AG.rafraichir(); } })),
          vol && actif2 ? el('div', { class: 'ligne' }, el('input', { type: 'range', class: 'glissiere', min: 0, max: 100, step: 5, value: val, 'aria-label': 'Volume, ' + nom.toLowerCase(), on: {
            input: function (ev) { rg[vol] = Number(ev.target.value) / 100; aff.textContent = ev.target.value + ' %'; AG.musique.appliquer(); }, change: function () { AG.sauver(); essai(); } } }), aff) : null);
      }
      v.appendChild(ui.entete('Réglages', { retour: true }));
      v.appendChild(el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' },
        sonorite('Musique', 'musique', 'volMusique'), sonorite('Effets sonores', 'son', 'volSons'),
        AG.peutVibrer() ? sonorite('Vibrations', 'vibrations') : null,
        el('div', { class: 'col', style: 'gap:2px;border-top:1px solid rgba(90,54,6,.45);padding-top:10px' }, el('b', { text: 'Sauvegarde' }),
          el('span', { class: 'doux', text: AG.store.horsLigne ? 'Hors ligne : ta partie est gardée sur cet appareil et partira au retour du réseau.' : s === 'actif' ? 'En ligne : ta partie te suit d\'un appareil à l\'autre.' : s === 'attente' ? 'Connexion à la sauvegarde en ligne…' : s === 'deconnecte' ? 'Sur cet appareil seulement, tant que tu n\'es pas connecté à un compte.' : 'Sur cet appareil seulement : la sauvegarde en ligne n\'est pas disponible ici.' }))));
      var bc = AG.blocCompte ? AG.blocCompte() : null; if (bc) v.appendChild(bc);
      var actif = !g.fini && !g.masque, etat = g.fini ? 'Terminé' : g.masque ? 'Masqué' : 'Étape ' + Math.min(5, (g.etape || 0) + 1) + ' sur 5';
      v.appendChild(el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' },
        el('div', { class: 'ligne entre' }, el('b', { text: 'Guide du débutant' }), el('span', { class: 'etiquette', style: 'background:' + (actif ? '#1C6A3E' : '#5A4028') + ';color:#fff', text: etat })),
        el('span', { class: 'doux', text: 'Une consigne à la fois, sur la chambre, pour la première session. Il s\'efface seul.' }),
        el('div', { class: 'grille2' },
          g.masque && !g.fini ? ui.bouton('Afficher', { style: 'fer', petit: true, classe: 'h44', surClic: function () { AG.guide.afficher(); AG.rafraichir(); } }) : (actif ? ui.bouton('Masquer', { style: 'fer', petit: true, classe: 'h44', surClic: function () { AG.guide.masquer(); AG.rafraichir(); } }) : null),
          ui.bouton('Relancer le guide', { petit: true, classe: 'h44', desactive: !p, surClic: function () { AG.guide.relancer(); ui.toast('Guide relancé : retourne à la chambre.'); AG.rafraichir(); } }))));
      v.appendChild(el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:12px 14px' },
        el('b', { text: 'Lexique' }), el('span', { class: 'doux', text: 'Le sens de tous les mots du jeu : rang, énergie, mana, combo, tirage… Les mots soulignés en pointillés sont touchables.' }),
        ui.bouton('Ouvrir le lexique', { style: 'fer', petit: true, classe: 'h44', icone: 'livre', surClic: function () { AG.aller('lexique'); } })));
      v.appendChild(el('div', { class: 'bois col', style: 'margin:12px 16px 0;padding:12px 14px' }, el('b', { text: 'Recommencer à zéro' }), el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Efface tous les personnages, l\'or et le coffre.' }),
        ui.bouton('Tout effacer', { style: 'fer', petit: true, classe: 'h44', surClic: function () { ui.confirmer('Effacer toute la partie ? C\'est définitif.', function () { var g = AG.etat.graine; AG.etat = AG.nouvelEtat(); AG.etat.graine = g; AG.sauver(); AG.store.pousser(); AG.aller('bienvenue', null, { racine: true }); }, { titre: 'Tout effacer', oui: 'Effacer' }); } })));
      v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 16px;font-size:14px', text: 'Aguerri, version ' + AG.version + '. Jeu gratuit, sans achat.' }));
    }
  });
})();
