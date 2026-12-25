/* Aguerri — écrans sociaux : arène, guilde, classements, amis. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles, So = AG.social;

  function pct(x) { return Math.round(x * 100) + ' %'; }
  function sprite(e) { return e.race + '-' + e.sexe; }
  function titre(e) { return AG.titrePerso(e); }
  function signe(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }
  /** Portrait avec le rang en médaillon. */
  function tete(e, taille) {
    var t = taille || 60;
    return el('span', { style: 'position:relative;display:inline-flex;flex-shrink:0' }, ui.portrait(sprite(e), t),
      el('span', { class: 'gotique', style: 'position:absolute;right:-5px;bottom:-4px;min-width:24px;height:24px;padding:0 4px;border-radius:6px;background:linear-gradient(180deg,#4F86F0,#1C3A8A);border:2px solid var(--or);color:#FFF3D0;font-size:' + (AG.RANGS[e.rang].length > 2 ? 12.5 : 14) + 'px;display:flex;align-items:center;justify-content:center;text-shadow:0 1px 0 #000', text: AG.RANGS[e.rang] }));
  }
  function entetImage(decor, hauteur, enfants) {
    var d = el('div', { style: 'position:relative;height:' + hauteur + 'px;flex-shrink:0;background:#0d0a10 url(' + AG.img.decor(decor) + ') center 55%/cover' },
      el('div', { 'aria-hidden': 'true', style: 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,12,20,.9),rgba(18,12,20,.25) 55%,#17121C)' }));
    d.appendChild(el('div', { style: 'position:absolute;left:16px;right:16px;top:16px;display:flex;flex-direction:column;gap:2px' }, enfants));
    return d;
  }
  /** Lance un combat dans la visionneuse (ou, à défaut, le simule et montre le résultat). */
  function combat(o) {
    if (AG.combatUI && AG.combatUI.jouer) return AG.combatUI.jouer(o);
    var g = o.graine != null ? o.graine : U.graine(), res = o.resultat || AG.combat.simuler(o.a, o.b, g), fin = o.surFin ? o.surFin(res, g) : null;
    ui.modale({ titre: res.vainqueur === 'a' ? 'Victoire' : 'Défaite', fermable: false, corps: (fin && fin.lignes) || [], actions: (fin && fin.actions) || [{ texte: 'Continuer' }] });
  }
  function duel(adv) {
    if (!ui.verrouiller()) return;
    var p = AG.perso();
    combat({ titre: 'Défi amical', a: R.combattant(p), b: adv.combattant, spriteA: AG.sprite(p), spriteB: sprite(adv), decor: 'arene',
      surFin: function () { return { lignes: [el('span', { class: 'doux', text: 'Défi amical : ni énergie dépensée, ni points en jeu.' })] }; } });
  }
  function fiche(e) {
    var ami = So.estAmi(e.id);
    ui.modale({
      titre: e.nom,
      corps: [el('div', { class: 'ligne', style: 'gap:14px' }, tete(e, 76), el('div', { class: 'col', style: 'gap:2px' }, el('b', { text: titre(e) + ', rang ' + AG.RANGS[e.rang] }), el('span', { class: 'doux', text: e.reel ? 'Joueur' : 'Combattant de la tour' }), el('span', { class: 'doux', text: So.dort(e) ? 'Au repos' : 'Éveillé' + (e.sexe === 'f' ? 'e' : '') }))),
        ui.ligne('Puissance', U.fmt(e.puissance)), ui.ligne('Points d\'arène', U.fmt(e.points) + ' (' + So.ligue(e.points).nom + ')'), ui.ligne('Étage de la tour', String(e.etage)),
        e.guilde ? ui.ligne('Guilde', (So.GUILDES.filter(function (g) { return g.id === e.guilde; })[0] || {}).nom || '—') : null],
      actions: e.moi ? [{ texte: 'Fermer', style: 'fer' }] : [{ texte: ami ? 'Retirer des amis' : 'Ajouter en ami', style: 'fer', surClic: function () { if (ami) So.retirerAmi(e.id); else { So.ajouterAmi(e.id); ui.toast(e.nom + ' rejoint tes amis.'); } AG.rafraichir(); } }, { texte: 'Défi amical', surClic: function () { duel(e); } }]
    });
  }

  // ---------- arène
  AG.ecran('arene', {
    nav: 'arene',
    rendre: function (v, prm) {
      var p = AG.perso(), a = p.arene, onglet = prm.onglet || 'combattre';
      var recu = So.rattraper(p), saison = So.majSaison(p);
      if (!prm.charge) { prm.charge = true; So.chargerReels().then(function () { return So.rattraperReels(p); }).then(function (n) { So.publier(); if (AG.ecranCourant() === 'arene' && (So.reels().length || (n && n.length))) AG.rafraichir(); }); }
      if (saison) ui.modale({ titre: 'Nouvelle saison', corps: [el('span', { text: 'La saison se termine en ligue ' + saison.ligue.nom + '.' }), ui.ligne('Récompense', ui.prix(saison.or)), el('span', { class: 'doux', text: 'Les points sont en partie remis à niveau.' })], actions: [{ texte: 'Continuer' }] });
      var ligue = So.ligue(a.points);
      v.appendChild(entetImage('arene', 132, [
        el('div', { class: 'ligne entre' }, el('h1', { class: 'titre t1', text: 'Arène' }), el('span', { class: 'ligne', style: 'gap:6px;font-weight:800;font-size:17px;text-shadow:0 1px 2px #000' }, ui.icone('profil', 22, '#FFD469'), el('span', { style: 'white-space:nowrap' }, ui.terme('ligue', 'Ligue'), ' ' + ligue.nom))),
        el('span', { style: 'font-size:15px;text-shadow:0 1px 2px #000', text: U.fmt(a.points) + ' points. Saison ' + Math.max(1, So.saison() - 740) + ', encore ' + Math.max(1, Math.ceil(So.finSaison() / 86400000)) + ' jours.' })]));
      v.appendChild(el('div', { style: 'padding:0 16px;margin-top:-18px;position:relative' }, ui.onglets([{ id: 'combattre', texte: 'Combattre' }, { id: 'journal', texte: 'Journal' }, { id: 'classement', texte: 'Classement' }], onglet, function (id) { if (id === 'classement') AG.aller('classements', { type: 'arene' }); else { prm.onglet = id; AG.rafraichir(); } })));
      AG.ajouter(v, ui.avisSommeil(p));
      if (onglet === 'journal') {
        if (!a.journal.length) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:14px', text: 'Rien pour l\'instant. Tes attaques et celles que tu reçois s\'inscrivent ici.' }));
        a.journal.forEach(function (e) { v.appendChild(ligneJournal(p, e)); });
        v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' }));
        return;
      }
      v.appendChild(el('div', { class: 'ligne entre', style: 'padding:12px 16px 0;align-items:baseline' }, el('h2', { class: 'titre t3', text: 'Choisis ton adversaire' }), el('span', { class: 'doux', style: 'font-size:14px', text: AG.COUT_COMBAT + ' énergie l\'attaque' })));
      var advs = So.adversaires(p, prm.tour || 0);
      var maP = R.puissance(p);
      advs.forEach(function (e) {
        v.appendChild(el('div', { class: 'parch ligne', style: 'margin:8px 16px 0;padding:8px 10px;gap:12px' },
          el('button', { type: 'button', class: 'vide', 'aria-label': 'Fiche de ' + e.nom, on: { click: function () { fiche(e); } } }, tete(e, 62)),
          el('div', { class: 'grandir col', style: 'gap:0' }, el('span', { class: 'gotique', style: 'font-size:23px', text: e.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(e) }), el('b', { style: 'font-size:15px', text: U.fmt(e.points) + ' points' }), el('span', { style: 'font-size:14px;font-weight:700;color:' + (e.puissance > maP * 1.08 ? 'var(--rouge2)' : e.puissance < maP * 0.92 ? '#2F6B33' : 'var(--encre2)'), text: 'Puissance ' + U.fmt(e.puissance) + (e.puissance > maP * 1.08 ? ', plus fort' : e.puissance < maP * 0.92 ? ', plus faible' : ', à ta portée') })),
          el('div', { class: 'col', style: 'align-items:flex-end;gap:4px' }, el('b', { style: 'color:#1C6A3E;font-size:14px', text: '+' + So.gainVictoire(a.points, e.points) + ' points' }),
            ui.bouton('Attaquer', { petit: true, surClic: function () { attaquer(p, e); } }))));
      });
      if (!advs.length) v.appendChild(el('p', { class: 'doux marge', text: 'Plus d\'adversaire disponible aujourd\'hui : chacun ne peut être attaqué que trois fois par jour.' }));
      v.appendChild(el('div', { class: 'grille2', style: 'padding:10px 16px 0' },
        ui.bouton('Autres adversaires', { style: 'fer', petit: true, surClic: function () { prm.tour = (prm.tour || 0) + 1; AG.rafraichir(); } }),
        ui.bouton('Ma défense', { style: 'fer', petit: true, surClic: function () { AG.aller('competences', { reglage: 'defense' }); } })));
      var def = a.journal.filter(function (e) { return e.type === 'defense'; }).slice(0, 3);
      v.appendChild(el('h2', { class: 'titre t3', style: 'margin:14px 16px 0', text: 'Pendant ton absence' }));
      if (!def.length) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:6px', text: p.nom + ' défend en arène même au repos. Les attaques reçues s\'afficheront ici.' }));
      def.forEach(function (e) { v.appendChild(ligneJournal(p, e)); });
      if (recu.length) ui.toast(recu.length + (recu.length > 1 ? ' attaques reçues' : ' attaque reçue') + ' pendant ton absence.');
      v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' }));
    }
  });
  function ligneJournal(p, e) {
    var def = e.type === 'defense', texte = def ? (e.gagne ? 'Tu as repoussé ' + e.nom : e.nom + ' t\'a battu' + (p.sexe === 'f' ? 'e' : '')) : (e.gagne ? 'Victoire contre ' + e.nom : 'Défaite contre ' + e.nom);
    var adv = So.trouver(e.id), rejouable = e.ca && e.cb && e.sprite;
    return el('div', { class: 'bois ligne', style: 'margin:8px 16px 0;padding:8px 12px;gap:8px' },
      ui.icone(e.gagne ? 'coche' : 'fermer', 18, e.gagne ? '#8FE0A8' : '#FF8A70'),
      el('span', { class: 'grandir', style: 'font-size:15px', text: texte }), el('b', { style: 'color:' + (e.delta >= 0 ? '#8FE0A8' : '#FF8A70'), text: signe(e.delta) }),
      def && !e.gagne && adv ? el('button', { type: 'button', class: 'vide', style: 'font-weight:800;color:var(--or);min-height:44px;padding:0 8px', text: 'Revanche', on: { click: function () { attaquer(p, adv); } } })
        : rejouable ? el('button', { type: 'button', class: 'vide', style: 'font-weight:800;color:var(--or);min-height:44px;padding:0 8px', text: 'Revoir', on: { click: function () {
          var moiA = !def; combat({ titre: def ? 'Défense contre ' + e.nom : 'Attaque contre ' + e.nom, a: moiA ? e.ca : e.cb, b: moiA ? e.cb : e.ca, spriteA: AG.sprite(p), spriteB: e.sprite, decor: 'arene', graine: e.graine,
            resultat: moiA ? AG.combat.simuler(e.ca, e.cb, e.graine) : inverser(AG.combat.simuler(e.ca, e.cb, e.graine)), surFin: function () { return { lignes: [el('span', { class: 'doux', text: 'Combat du journal, rejoué à l\'identique.' })] }; } });
        } } }) : null);
  }
  /** Échange les camps d'un résultat (pour revoir une défense avec le joueur à gauche). */
  function inverser(r) {
    var sw = function (c) { return c === 'a' ? 'b' : c === 'b' ? 'a' : c; }, paire = function (o) { return o ? { a: o.b, b: o.a } : o; };
    return { vainqueur: sw(r.vainqueur), duree: r.duree, fin: r.fin, a: r.b, b: r.a, evts: r.evts.map(function (e) { var n = {}; for (var k in e) n[k] = e[k]; n.src = sw(e.src); if (e.cible) n.cible = sw(e.cible); n.pv = paire(e.pv); n.bouclier = paire(e.bouclier); n.mana = paire(e.mana); return n; }) };
  }
  function attaquer(p, adv) {
    if (!ui.verrouiller()) return;
    if (So.attaquesRestantes(p, adv) <= 0) { ui.toast('Déjà attaqué trois fois aujourd\'hui.'); return; }
    if (!R.peutAgir(p, AG.COUT_COMBAT)) { ui.toast(p.repos ? p.nom + ' dort.' : 'Pas assez d\'énergie : il faut se reposer.'); return; }
    R.depenser(p, AG.COUT_COMBAT); AG.sauver();
    var cfg = R.combattant(p);
    combat({ titre: 'Arène : ' + adv.nom, a: cfg, b: adv.combattant, spriteA: AG.sprite(p), spriteB: sprite(adv), decor: 'arene',
      surFin: function (res, graine) {
        var r = So.finAttaque(p, adv, res, graine, cfg);
        return { lignes: [ui.ligne('Points d\'arène', el('b', { style: 'color:' + (r.delta >= 0 ? '#1C6A3E' : 'var(--rouge2)'), text: signe(r.delta) + '  →  ' + U.fmt(r.points) })), r.or ? ui.ligne('Butin', ui.prix(r.or)) : null, ui.ligne('Ligue', So.ligue(r.points).nom)],
          actions: [{ texte: 'Retour à l\'arène', surClic: function () { AG.aller('arene', null, { racine: true }); } }] };
      } });
  }

  // ---------- guilde
  AG.ecran('guilde', {
    nav: 'guilde',
    rendre: function (v, prm) {
      var p = AG.perso(), g = AG.etat.guilde;
      if (!prm.charge) { prm.charge = true; So.chargerReels().then(function () { if (AG.ecranCourant() === 'guilde' && So.reels().length) AG.rafraichir(); }); }
      if (!g) {
        v.appendChild(entetImage('guilde', 150, [el('h1', { class: 'titre t1', text: 'Guildes' }), el('span', { style: 'font-size:15px;text-shadow:0 1px 2px #000', text: 'Une guilde réunit jusqu\'à 30 membres et renforce l\'entraînement, le repos et l\'or de la tour.' })]));
        So.GUILDES.forEach(function (d) {
          var n = So.niveauGuilde(d.id), b = So.bonusNiveau(n), m = So.membres(d.id).length;
          v.appendChild(el('div', { class: 'parch col', style: 'margin:10px 16px 0;padding:10px 12px;gap:4px' },
            el('div', { class: 'ligne entre' }, el('span', { class: 'gotique', style: 'font-size:23px', text: d.nom }), el('span', { class: 'etiquette or', text: 'Niveau ' + n })),
            el('span', { class: 'doux', style: 'font-size:14.5px', text: m + ' membres sur 30. +' + pct(b.entrainement) + ' entraînement, +' + pct(b.repos) + ' repos, +' + pct(b.orTour) + ' or de la tour.' }),
            ui.bouton('Rejoindre', { petit: true, surClic: function () { So.rejoindre(d.id); AG.son.jouer('ok'); ui.toast('Bienvenue chez ' + d.nom + '.'); AG.rafraichir(); } })));
        });
        v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' }));
        return;
      }
      var bilan = So.majSemaineGuilde() || So.bilanAVoir(), d = So.guilde(), niv = So.niveauGuilde(d.id), b = So.bonusNiveau(niv), membres = So.membres(d.id), onglet = prm.onglet || 'accueil';
      if (bilan) { AG.sauver(); ui.modale({ titre: 'Semaine terminée', corps: [el('span', { text: 'La guilde partage le butin de la semaine.' }), ui.ligne('Dégâts au boss', U.fmt(bilan.boss)), ui.ligne('Victoires en guerre', String(bilan.victoires)), ui.ligne('Ta part', ui.prix(bilan.or)), bilan.prime ? ui.ligne('Prime du boss', ui.prix(bilan.prime.or)) : null, bilan.prime && bilan.prime.objet ? el('span', { class: 'doux', text: 'Un objet est dans ton coffre : ' + (bilan.prime.objet.nom || 'prime du boss') + '.' }) : null], actions: [{ texte: 'Continuer' }] }); }
      var cl = So.classement('guildes'), place = 1; cl.forEach(function (x, i) { if (x.moi) place = i + 1; });
      v.appendChild(entetImage('guilde', 150, [
        el('div', { class: 'ligne entre', style: 'align-items:flex-start' }, el('h1', { class: 'titre', style: 'font-size:27px', text: d.nom }), el('div', { class: 'bois col', style: 'padding:3px 10px;gap:0;align-items:center;flex-shrink:0' }, el('span', { class: 'gotique', style: 'font-size:22px;color:var(--or)', text: place + (place === 1 ? 're' : 'e') }), el('span', { style: 'font-size:12.5px', text: 'des guildes' }))),
        el('span', { style: 'font-size:15px;text-shadow:0 1px 2px #000', text: 'Niveau ' + niv + '. ' + membres.length + ' membres sur 30.' })]));
      v.appendChild(el('div', { style: 'padding:0 16px;margin-top:-18px;position:relative' }, ui.onglets([{ id: 'accueil', texte: 'Accueil' }, { id: 'membres', texte: 'Membres' }, { id: 'classement', texte: 'Classement' }], onglet, function (id) { if (id === 'classement') AG.aller('classements', { type: 'guildes' }); else { prm.onglet = id; AG.rafraichir(); } })));
      if (onglet === 'membres') {
        membres.forEach(function (m, i) {
          v.appendChild(el('button', { type: 'button', class: 'parch ligne' + (m.e.moi ? ' choisi' : ''), style: 'margin:8px 16px 0;padding:6px 10px;gap:10px;text-align:left', on: { click: function () { fiche(m.e); } } },
            el('span', { class: 'gotique', style: 'font-size:20px;min-width:22px', text: String(i + 1) }), tete(m.e, 46),
            el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { text: m.e.nom + (m.e.moi ? ' (toi)' : '') }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(m.e) })),
            el('div', { class: 'col', style: 'gap:0;align-items:flex-end' }, el('b', { text: U.fmt(m.pts) + ' pts' }), el('span', { class: 'doux', style: 'font-size:14px', text: U.fmt(m.boss) + ' au boss' }))));
        });
        v.appendChild(el('div', { style: 'padding:14px 16px 16px' }, ui.bouton('Quitter la guilde', { style: 'fer', petit: true, surClic: function () { ui.confirmer('Quitter ' + d.nom + ' ? Ses bonus s\'arrêtent et ta contribution est perdue.', function () { So.quitter(); AG.rafraichir(); }, { titre: 'Quitter', oui: 'Quitter' }); } })));
        return;
      }
      v.appendChild(el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:10px 12px 12px' }, el('span', { class: 'gotique', style: 'font-size:21px', text: 'Ce que la guilde t\'apporte' }),
        el('div', { class: 'grille3' }, [['force', b.entrainement, 'gain d\'entraînement'], ['energie', b.repos, 'bonus de repos'], ['or', b.orTour, 'or gagné dans la tour']].map(function (x) {
          return el('div', { class: 'col', style: 'align-items:center;gap:0;text-align:center' }, el('img', { src: AG.img.stat(x[0]), alt: '', width: 40, height: 40 }), el('span', { class: 'gotique', style: 'font-size:25px;color:var(--rouge2)', text: '+' + pct(x[1]) }), el('span', { class: 'doux', style: 'font-size:14px;line-height:1.15', text: x[2] }));
        })),
        el('span', { class: 'doux', style: 'font-size:14px', text: 'Le niveau monte avec l\'activité des membres : entraînements, étages franchis, victoires.' })));
      // boss
      var bo = So.boss();
      v.appendChild(el('section', { class: 'bois col', style: 'margin:12px 16px 0;padding:0 0 12px;overflow:hidden;gap:8px' },
        el('div', { style: 'position:relative;height:118px;background:#0d0a10 url(' + AG.img.decor('dragon') + ') center 30%/cover' },
          el('img', { src: AG.img.corps(bo.sprite), alt: '', style: 'position:absolute;right:16px;bottom:-34px;height:150px;transform:scaleX(-1);filter:' + (bo.teinte || 'none') + ' drop-shadow(0 6px 6px rgba(0,0,0,.6))' }),
          el('div', { 'aria-hidden': 'true', style: 'position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,12,20,.85),rgba(18,12,20,0) 75%)' }),
          el('div', { style: 'position:absolute;left:12px;top:8px;right:120px;display:flex;flex-direction:column' }, el('span', { class: 'gotique', style: 'font-size:20px;line-height:1.05;color:var(--or)', text: bo.nom }), el('span', { style: 'font-size:14px;font-weight:700' }, ui.terme('boss', 'Boss'), ' de la semaine'))),
        el('div', { class: 'col', style: 'padding:0 12px;gap:6px' }, ui.jauge(bo.reste, 1, 'bleue'),
          el('div', { class: 'ligne entre', style: 'font-size:14.5px' }, el('b', { text: bo.reste > 0 ? pct(bo.reste) + ' de vie restante' : 'Vaincu cette semaine' }), el('span', { text: 'Toi : ' + U.fmt(bo.moi) + ' dégâts' + (bo.place && bo.moi ? ', ' + bo.place + (bo.place === 1 ? 're' : 'e') : '') })),
          el('span', { class: 'doux', style: 'font-size:14px', text: bo.prime ? 'Prime si le boss tombe : ' + U.fmt(bo.prime.or) + ' pièces d\'or et un objet ' + AG.objets.QUALITES[bo.prime.qualite].nom.toLowerCase() + ', pour qui attaque au moins ' + bo.prime.participations + ' fois (' + Math.min(bo.participations, bo.prime.participations) + ' sur ' + bo.prime.participations + ').' : '' }),
          el('div', { class: 'ligne', style: 'gap:10px' }, ui.bouton(bo.fait ? 'Déjà affronté' : 'Attaquer le boss', { petit: true, desactive: bo.fait || !!p.repos, surClic: ui.garde(function () {
            combat({ titre: bo.nom, a: R.combattant(p), b: bo.combattant, spriteA: AG.sprite(p), spriteB: bo.sprite, teinteB: bo.teinte, decor: 'guilde',
              surFin: function (res) { var r = So.finBoss(p, res); return { lignes: [ui.ligne('Dégâts infligés', U.fmt(r.degats)), ui.ligne('Ton total de la semaine', U.fmt(r.total)), r.prime ? ui.ligne('Prime du boss', ui.prix(r.prime.or)) : null, r.prime ? el('span', { text: 'Le boss est vaincu. Un objet est dans ton coffre.' }) : el('span', { class: 'doux', text: r.vaincu ? 'Le boss est vaincu. La prime va à ceux qui ont attaqué au moins trois fois.' : 'Les dégâts de tous les membres s\'additionnent. Le butin se partage en fin de semaine.' })], actions: [{ texte: 'Retour à la guilde', surClic: function () { AG.aller('guilde', null, { racine: true }); } }] }; } });
          }) }), el('span', { class: 'doux grandir', style: 'font-size:14px;line-height:1.15', text: p.repos ? p.nom + ' dort.' : 'Un essai par jour, sans dépenser d\'énergie.' })))));
      // guerre
      var gu = So.guerre();
      v.appendChild(el('button', { type: 'button', class: 'bois ligne', style: 'margin:12px 16px 16px;padding:10px 12px;text-align:left', on: { click: function () { ouvrirGuerre(p, gu); } } },
        el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { style: 'font-size:17px', text: 'Guerre de guildes' }), el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Contre ' + gu.adversaire.nom + ' : ' + gu.nous + ' victoires à ' + gu.eux + '. ' + (gu.restants > 0 ? gu.restants + (gu.restants > 1 ? ' combats' : ' combat') + ' aujourd\'hui.' : 'Reviens demain.') })),
        ui.icone('fleche', 22, '#FFD469')));
    }
  });
  function ouvrirGuerre(p, gu) {
    var m = ui.modale({ titre: 'Guerre de guildes', corps: [el('span', { text: 'Contre ' + gu.adversaire.nom + '. Chaque victoire compte pour ta guilde. Trois combats par jour, sans énergie.' }),
      gu.restants <= 0 ? el('b', { text: 'Tes trois combats du jour sont faits.' }) : null, p.repos ? el('b', { style: 'color:var(--rouge2)', text: p.nom + ' dort.' }) : null,
      gu.cibles.map(function (e) {
        return el('div', { class: 'ligne', style: 'gap:10px' }, tete(e, 48), el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { text: e.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(e) + ' · puissance ' + U.fmt(e.puissance) })),
          ui.bouton('Défier', { petit: true, desactive: gu.restants <= 0 || !!p.repos, surClic: ui.garde(function () {
            m.fermer();
            combat({ titre: 'Guerre : ' + e.nom, a: R.combattant(p), b: e.combattant, spriteA: AG.sprite(p), spriteB: sprite(e), decor: 'arene',
              surFin: function (res) { var r = So.finGuerre(p, res); return { lignes: [el('span', { text: r.gagne ? 'Une victoire de plus pour ta guilde.' : 'La guilde adverse marque le point.' })], actions: [{ texte: 'Retour à la guilde', surClic: function () { AG.aller('guilde', null, { racine: true }); } }] }; } });
          }) }));
      })] });
  }

  // ---------- classements
  AG.ecran('classements', {
    rendre: function (v, prm) {
      var p = AG.perso(), type = prm.type || 'rang', portee = prm.portee || 'monde';
      if (!prm.charge) { prm.charge = true; So.chargerReels().then(function () { if (AG.ecranCourant() === 'classements' && So.reels().length) AG.rafraichir(); }); }
      v.appendChild(ui.entete('Classements', { retour: true }));
      v.appendChild(el('div', { style: 'padding:10px 16px 0' }, ui.onglets([{ id: 'rang', texte: 'Rang' }, { id: 'arene', texte: 'Arène' }, { id: 'tour', texte: 'Tour' }, { id: 'guildes', texte: 'Guildes' }], type, function (id) { prm.type = id; AG.rafraichir(); })));
      if (type === 'guildes') {
        So.classement('guildes').forEach(function (x, i) {
          v.appendChild(el('div', { class: 'parch ligne' + (x.moi ? ' choisi' : ''), style: 'margin:8px 16px 0;padding:8px 12px;gap:12px' }, el('span', { class: 'gotique', style: 'font-size:24px;min-width:24px', text: String(i + 1) }),
            el('div', { class: 'grandir col', style: 'gap:0' }, el('span', { class: 'gotique', style: 'font-size:20px', text: x.guilde.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: x.membres + ' membres · ' + U.fmt(x.pts) + ' points cette semaine' })),
            el('span', { class: 'etiquette or', text: 'Niveau ' + x.niveau })));
        });
        v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' })); return;
      }
      v.appendChild(el('div', { class: 'grille3', style: 'padding:10px 16px 0' }, [['monde', 'Monde'], ['amis', 'Amis'], ['guilde', 'Guilde']].map(function (x) { return ui.bouton(x[1], { style: x[0] === portee ? 'or' : 'fer', petit: true, surClic: function () { prm.portee = x[0]; AG.rafraichir(); } }); })));
      var l = So.classement(type, portee);
      if (portee === 'guilde' && !AG.etat.guilde) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:12px', text: 'Tu n\'as pas encore de guilde.' }));
      if (portee === 'amis' && l.length <= 1) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:12px', text: 'Ajoute des amis pour te comparer à eux.' }));
      var moiIdx = -1; l.forEach(function (e, i) { if (e.moi) moiIdx = i; });
      var vis = []; l.forEach(function (e, i) { if (i < 30 || Math.abs(i - moiIdx) <= 1) vis.push({ e: e, i: i }); });
      var cleP = 'classements|' + type + '|' + portee; if (!(('classements|' + cleP) in ui._pages)) ui._pages['classements|' + cleP] = Math.max(10, moiIdx >= 0 && moiIdx < 30 ? moiIdx + 2 : 10);
      AG.ajouter(v, ui.paginer(cleP, vis, function (x) {
        var e = x.e, i = x.i;
        var val = type === 'arene' ? U.fmt(e.points) : type === 'tour' ? 'Étage ' + e.etage : U.fmt(e.total);
        return (el('button', { type: 'button', class: 'parch ligne' + (e.moi ? ' choisi' : ''), style: 'margin:8px 16px 0;padding:5px 10px;gap:10px;text-align:left', on: { click: function () { fiche(e); } } },
          el('span', { class: 'gotique', style: 'font-size:22px;min-width:26px;color:' + (e.moi ? 'var(--rouge2)' : 'inherit'), text: String(i + 1) }), tete(e, 46),
          el('div', { class: 'grandir col', style: 'gap:0' }, el('span', { class: 'gotique', style: 'font-size:20px;color:' + (e.moi ? 'var(--rouge2)' : 'inherit'), text: e.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(e) })),
          el('b', { style: 'font-size:17px;white-space:nowrap', text: val }), e.moi ? el('b', { style: 'color:var(--rouge2);min-width:44px;text-align:center', text: 'Toi' }) : null));
      }, 10));
      v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:12px;font-size:14.5px', text: 'Touche un nom pour voir sa fiche, l\'ajouter en ami ou lui lancer un défi amical. Un défi ne coûte pas d\'énergie et ne rapporte aucun point.' }));
      v.appendChild(el('div', { style: 'padding:6px 16px 16px' }, ui.bouton('Mes amis', { style: 'fer', large: true, icone: 'amis', surClic: function () { AG.aller('amis'); } })));
    }
  });

  // ---------- amis
  AG.ecran('amis', {
    rendre: function (v, prm) {
      v.appendChild(ui.entete('Amis', { retour: true }));
      var champ = el('input', { id: 'ami', 'aria-label': 'Nom d\'un combattant', class: 'parch grandir', type: 'text', maxlength: 14, placeholder: 'Nom d\'un combattant', value: prm.q || '', autocomplete: 'off', style: 'min-width:0;height:44px;padding:0 12px;font-size:17px;font-weight:700' });
      v.appendChild(el('div', { class: 'ligne', style: 'padding:12px 16px 0' }, champ, ui.bouton('Chercher', { petit: true, surClic: function () { prm.q = champ.value; AG.rafraichir(); } })));
      champ.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { prm.q = champ.value; AG.rafraichir(); } });
      if (prm.q) {
        var res = So.chercher(prm.q);
        if (!res.length) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:10px', text: 'Personne ne porte ce nom.' }));
        res.forEach(function (e) {
          v.appendChild(el('div', { class: 'bois ligne', style: 'margin:8px 16px 0;padding:6px 10px;gap:10px' }, tete(e, 44), el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { text: e.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(e) })),
            So.estAmi(e.id) ? el('span', { class: 'doux', text: 'Déjà ami' }) : ui.bouton('Ajouter', { petit: true, surClic: function () { So.ajouterAmi(e.id); ui.toast(e.nom + ' rejoint tes amis.'); AG.rafraichir(); } })));
        });
      }
      v.appendChild(el('h2', { class: 'titre t3', style: 'margin:16px 16px 0', text: 'Tes amis' }));
      var amis = AG.etat.amis.map(So.trouver).filter(Boolean);
      if (!amis.length) v.appendChild(el('p', { class: 'doux marge', style: 'margin-top:6px', text: 'Aucun ami pour l\'instant. Cherche un nom ci-dessus, ou touche un combattant dans les classements.' }));
      amis.forEach(function (e) {
        v.appendChild(el('div', { class: 'parch ligne', style: 'margin:8px 16px 0;padding:6px 10px;gap:10px' }, el('button', { type: 'button', class: 'vide', 'aria-label': 'Fiche de ' + e.nom, on: { click: function () { fiche(e); } } }, tete(e, 52)),
          el('div', { class: 'grandir col', style: 'gap:0' }, el('span', { class: 'gotique', style: 'font-size:21px', text: e.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: titre(e) + ' · ' + (So.dort(e) ? 'au repos' : 'éveillé' + (e.sexe === 'f' ? 'e' : '')) })),
          ui.bouton('Défier', { petit: true, style: 'fer', surClic: function () { duel(e); } })));
      });
      v.appendChild(el('div', { style: 'height:16px;flex-shrink:0' }));
    }
  });
})();
