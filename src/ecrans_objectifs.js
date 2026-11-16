/* Aguerri — écran des objectifs : programme du jour, objectifs de la semaine (trois paliers), hauts faits durables. Logique dans objectifs.js. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles, Ob = AG.objectifs;

  function resume(res) {
    var l = [];
    if (res.or) l.push(U.fmt(res.or) + ' pièces d\'or');
    if (res.objet) l.push(res.objet.nom || 'un objet');
    return l.join(' et ');
  }
  function recu(res) {
    AG.son.jouer('or');
    var t = resume(res); ui.toast(t ? 'Reçu : ' + t : 'Récompense reçue');
    AG.rafraichir();
  }

  /** Les deux programmes du jour : de nature différente (jour d'étude, de combat, de repos), un seul est suivi, au choix tant qu'aucune séance n'est faite.
     Textes et facteurs viennent de R.programmes / AG.PROGRAMME (etat.js). Cette carte remplace AG.programmeCarte de ecrans_base.js (chargé avant) : l'ancienne
     suppose une caractéristique « fatiguée » qui n'existe plus. */
  function blocProgramme(p) {
    R.partDuJour(p, AG.STATS[0]);   // remet à zéro les séances d'un jour passé
    var liste = R.programmes(p), cur = R.programme(p), figé = AG.STATS.some(function (s) { return p.entr.n[s] > 0; });
    var tete = el('div', { class: 'ligne entre' }, el('b', { style: 'font-size:17px' }, ui.terme('programme du jour', 'Programme du jour')), figé ? el('span', { class: 'etiquette', style: 'background:rgba(90,58,22,.2);color:var(--encre)', text: 'Choisi' }) : null);
    if (figé) return el('div', { class: 'parch col', style: 'margin:10px 16px 0;padding:10px 12px;gap:4px' }, tete, el('b', { style: 'font-size:15px', text: cur.nom }), el('span', { style: 'font-size:14.5px', text: cur.texte }), el('span', { class: 'doux', style: 'font-size:14px', text: 'Figé aujourd\'hui. Nouveau choix demain.' }));
    var carte = liste.map(function (g, i) {
      var actif = cur.choix === i;
      return el('button', { type: 'button', 'data-multiligne': '1', class: actif ? 'choisi' : '', 'aria-pressed': actif ? 'true' : 'false',
        style: 'display:flex;align-items:center;gap:8px;text-align:left;min-height:52px;padding:6px 10px;border-radius:10px;border:2px solid ' + (actif ? '#C98A1A' : 'rgba(90,54,6,.55)') + ';background:' + (actif ? 'rgba(201,138,26,.22)' : 'rgba(90,58,22,.06)') + ';color:var(--encre);font-size:14.5px;line-height:1.2',
        on: { click: function () { if (actif) return; var r = R.choisirProgramme(p, i); if (!r.ok) { ui.toast(r.raison); return; } AG.son.jouer('clic'); AG.rafraichir(); } } },
        el('span', { style: 'flex-shrink:0;width:22px;height:22px;border-radius:50%;border:2px solid #7A4A0C;display:flex;align-items:center;justify-content:center;background:' + (actif ? '#C98A1A' : 'transparent') }, actif ? ui.icone('coche', 14, '#fff') : null),
        el('span', { class: 'col', style: 'min-width:0;gap:1px' }, el('b', { text: g.nom }), el('span', { style: 'font-size:14px', text: g.texte })));
    });
    return el('div', { class: 'parch col', style: 'margin:10px 16px 0;padding:10px 12px;gap:6px' }, tete,
      el('span', { class: 'doux', style: 'font-size:14px', text: 'Choisis avant ta première séance du jour.' }), carte);
  }
  AG.programmeCarte = function (p) { return blocProgramme(p); };

  function blocRetour(p) {
    var r = p.visite && p.visite.retour; if (!r) return null;
    return el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:10px 14px;gap:2px' },
      el('b', { text: 'Bon retour' }),
      el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Après ' + r.jours + ' jours d\'absence, tu es bien reposé : +' + Math.round(r.val * 100) + ' % sur une séance de chaque caractéristique, énergie pleine.' }));
  }

  function ligneObjectif(p, x) {
    var pr = Math.min(x.prog, x.buts[x.buts.length - 1]);
    var cible = x.buts[Math.min(2, x.pal)];
    var paliers = x.paliers.map(function (pl, i) {
      var pret = pl.atteint && !pl.reclame && i === x.pal;
      var btn = pl.reclame ? el('b', { style: 'font-size:14px', text: 'Reçu' })
        : pret ? ui.bouton('Recevoir', { petit: true, classe: 'h44', surClic: function () { var r = Ob.reclamer(p, x.id, i); if (r.ok) recu(r); } })
        : el('span', { class: 'doux', style: 'font-size:14px', text: pl.atteint ? 'Après le palier précédent' : pl.but + '' });
      return el('div', { class: 'ligne entre', style: 'gap:8px;' + (pl.reclame ? 'opacity:.6' : '') },
        el('span', { style: 'font-size:14.5px;min-width:0', text: 'Palier ' + (i + 1) + ' : ' + x.textes[i] + ', ' + pl.texte }), btn);
    });
    return el('div', { class: 'parch col', style: 'margin:12px 16px 0;padding:10px 14px;gap:6px' },
      el('b', { style: 'font-size:17px', text: x.texte }),
      ui.jauge(Math.min(pr, cible), cible, 'doree'),
      el('span', { class: 'doux', style: 'font-size:14px', text: Math.min(Math.floor(x.prog), x.buts[2]) + ' sur ' + x.buts[2] + ' au total' }),
      paliers);
  }

  function ongletSemaine(v, p) {
    var l = Ob.semaine(p), pret = 0;
    l.forEach(function (x) { x.paliers.forEach(function (pl) { if (pl.atteint && !pl.reclame) pret++; }); });
    var b = Ob.bilanAVoir(p);
    if (b) ui.modale({ titre: 'Semaine passée', corps: [el('span', { text: 'Les paliers atteints ont été versés d\'office : ' + U.fmt(b.or) + ' pièces d\'or' + (b.objets ? ' et ' + b.objets + (b.objets > 1 ? ' objets' : ' objet') : '') + '.' })], actions: [{ texte: 'Continuer' }] });
    v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 0;font-size:14.5px', text: 'Six objectifs par semaine, chacun avec trois paliers. Tout palier atteint est versé en fin de semaine si tu ne l\'as pas pris. Nouveaux objectifs dans ' + U.duree(Ob.avantFinSemaine()) + '.' }));
    if (pret > 1) v.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.bouton('Tout recevoir (' + pret + ')', { classe: 'h44', surClic: function () { var r = Ob.reclamerTout(p); if (r.n) recu(r); } })));
    l.forEach(function (x) { v.appendChild(ligneObjectif(p, x)); });
  }

  function ongletHauts(v, p) {
    var l = Ob.hautsFaits(p), faits = l.filter(function (h) { return h.fait; }).length, groupe = null;
    v.appendChild(el('p', { class: 'doux', style: 'margin:12px 16px 0;font-size:14.5px', text: faits + ' hauts faits sur ' + l.length + '. Ils restent acquis, et chacun se récupère une seule fois.' }));
    var total = l.filter(function (h) { return h.fait && !h.reclame; }).length;
    if (total) v.appendChild(el('div', { style: 'margin:10px 16px 0' }, ui.bouton('Tout recevoir (' + total + ')', { large: true, surClic: function () {
      if (!ui.verrouiller()) return;
      var tot = { or: 0 }; l.forEach(function (h) { if (h.fait && !h.reclame) { var r = Ob.reclamerHautFait(p, h.id); if (r.ok) tot.or += r.or || 0; } }); recu(tot);
    } })));
    var groupes = [], parNom = {};
    l.forEach(function (h) { if (!parNom[h.groupe]) { parNom[h.groupe] = []; groupes.push(h.groupe); } parNom[h.groupe].push(h); });
    groupes.forEach(function (nom, gi) {
      var hs = parNom[nom], faitsG = hs.filter(function (h) { return h.fait; }).length, arecup = hs.filter(function (h) { return h.fait && !h.reclame; }).length;
      hs = hs.slice().sort(function (a, b) { return (b.fait && !b.reclame) - (a.fait && !a.reclame) || (a.reclame ? 1 : 0) - (b.reclame ? 1 : 0); });   // à recevoir d'abord, reçus à la fin
      var corps = ui.paginer('hauts-' + nom, hs, function (h) {
        return el('div', { class: 'col', style: 'gap:5px;padding:8px 0;border-top:1px solid rgba(90,54,6,.3);' + (h.reclame ? 'opacity:.6' : '') },
          el('div', { class: 'ligne entre', style: 'gap:8px' }, el('b', { style: 'font-size:16px;min-width:0', text: h.nom }), ui.prix(h.or)),
          el('span', { class: 'doux', style: 'font-size:14px', text: h.texte }),
          h.fait ? el('div', { class: 'ligne entre' }, el('span', { style: 'font-size:14px', text: h.reclame ? 'Récompense reçue' : 'Accompli' }),
            h.reclame ? null : ui.bouton('Recevoir', { petit: true, classe: 'h44', surClic: function () { var r = Ob.reclamerHautFait(p, h.id); if (r.ok) recu(r); } }))
            : el('div', { class: 'col', style: 'gap:3px' }, ui.jauge(h.prog, h.but, 'doree'), el('span', { class: 'doux', style: 'font-size:14px', text: U.fmt(h.prog) + ' sur ' + U.fmt(h.but) })));
      });
      v.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.section('haut-' + nom, nom, corps, { droite: arecup ? ui.pastille(arecup) : null, resume: faitsG + ' sur ' + hs.length + ' accomplis' })));
    });
    v.appendChild(el('div', { style: 'height:24px;flex-shrink:0' }));
  }

  AG.ecran('objectifs', {
    rendre: function (v, prm) {
      var p = AG.perso(), onglet = prm.onglet || 'semaine';
      R.visite(p);
      v.appendChild(ui.entete('Objectifs', { retour: true, droite: ui.bourse(), sous: [ui.terme('programme du jour', 'Programmes'), ' de la semaine et hauts faits'] }));
      v.appendChild(el('div', { style: 'padding:0 16px;margin-top:10px' }, ui.onglets([{ id: 'semaine', texte: 'Semaine' }, { id: 'hauts', texte: 'Hauts faits' }], onglet, function (id) { prm.onglet = id; AG.rafraichir(); })));
      if (onglet === 'hauts') { ongletHauts(v, p); return; }
      var r = blocRetour(p); if (r) v.appendChild(r);
      v.appendChild(AG.programmeCarte(p));
      ongletSemaine(v, p);
      v.appendChild(el('div', { style: 'height:24px;flex-shrink:0' }));
    }
  });
})();
