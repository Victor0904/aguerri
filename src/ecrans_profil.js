/* Aguerri — écran « profil » enrichi : en-tête, caractéristiques, rang, fiche de combat, équipement, compétences, bonus, parcours, classe.
   Chargé après ecrans_base.js : redéfinit l'écran 'profil'. Ajoute un champ facultatif p.suivi.meilleurs = { stat: meilleur niveau }. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, el = AG.el, ui = AG.ui, R = AG.regles;

  // ---------- record du meilleur niveau par mini-jeu (enveloppe de R.terminerSeance)
  if (!R._profilEnveloppe) {
    R._profilEnveloppe = true;
    var originale = R.terminerSeance;
    R.terminerSeance = function (p, stat, resultat) {
      var g = originale.apply(R, arguments);
      try {
        var n = resultat && resultat.niveau | 0;
        if (p && p.suivi && n > 0) {
          if (!p.suivi.meilleurs || typeof p.suivi.meilleurs !== 'object') p.suivi.meilleurs = {};
          if (n > (p.suivi.meilleurs[stat] | 0)) { p.suivi.meilleurs[stat] = n; AG.sauver(); }
        }
      } catch (e) { /* sauvegarde ancienne : on ignore */ }
      return g;
    };
  }

  // ---------- CSS
  var css = [
    '.pf-page{padding:0 16px 20px;display:flex;flex-direction:column;gap:14px}',
    '.pf-sec{padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px}',
    '.pf-sec.bois .pf-t{color:var(--or)}',
    '.pf-t{font-family:var(--f-titre);font-weight:800;font-size:24px;line-height:1.05}',
    '.pf-tete{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.pf-haut{display:flex;gap:12px;align-items:stretch}',
    '.pf-buste{width:104px;height:128px;flex-shrink:0;object-fit:cover;object-position:50% 12%;border-radius:8px;border:3px solid var(--or3);box-shadow:0 3px 8px rgba(0,0,0,.55);background:#2E2733}',
    '.pf-id{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px}',
    '.pf-nom{font-family:var(--f-titre);font-weight:800;font-size:30px;line-height:1;overflow-wrap:anywhere}',
    '.pf-faits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.pf-fait{display:flex;flex-direction:column;gap:1px;padding:6px 10px;border-radius:8px;background:rgba(90,54,6,.14);border:1px solid rgba(90,54,6,.3);min-width:0}',
    '.pf-fait small{font-size:12.5px;color:var(--encre2);font-weight:700}',
    '.pf-fait b{font-size:17px;line-height:1.15;overflow-wrap:anywhere}',
    '.pf-stat{display:flex;flex-direction:column;gap:5px;padding:9px 0 9px 10px;border-top:1px solid rgba(90,54,6,.3);border-left:4px solid var(--sc,#999);margin-left:-2px}',
    '.pf-stat:first-of-type{border-top:none}',
    '.pf-stat.princ{background:linear-gradient(90deg,rgba(255,200,80,.28),rgba(255,200,80,0))}',
    '.pf-sl{display:flex;align-items:center;gap:10px}',
    '.pf-sl img{flex-shrink:0}',
    '.pf-val{font-family:var(--f-titre);font-weight:800;font-size:24px;line-height:1;white-space:nowrap;text-align:right;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:3px}',
    '.pf-val em{font-style:normal;color:#1C6A3E;font-size:16px}',
    '.pf-sl>.grandir{min-width:0}',
    '.pf-nm{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-weight:800;font-size:17px}',
    '.pf-sous{font-size:14px;color:var(--encre2);line-height:1.25}',
    '.pf-bad{background:var(--encre);color:var(--or)}',
    '.pf-bad.race{background:#1C6A3E;color:#E8FFF0}',
    '.pf-bad.repos{background:#1F3F8F;color:#E6EFFF}',
    '.pf-seances{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:14px;padding-left:46px}',
    '.pf-l{display:flex;flex-direction:column;gap:1px;padding:7px 0;border-top:1px solid rgba(90,54,6,.3)}',
    '.pf-l:first-of-type{border-top:none}',
    '.pf-l .h{display:flex;justify-content:space-between;align-items:baseline;gap:10px}',
    '.pf-l .h b{font-size:19px;white-space:nowrap}',
    '.pf-l .h span{font-weight:800}',
    '.pf-eq{display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));gap:6px 3px;width:100%;min-height:62px;padding:6px 4px;background:rgba(0,0,0,.28);border:1px solid rgba(255,220,160,.25);border-radius:8px}',
    '.pf-eq span.c{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;color:var(--q,#6a6070)}',
    '.pf-eq span.c.vide{opacity:.35;color:var(--ivoire2)}',
    '.pf-eq i{font-style:normal;font-size:12.5px;font-weight:700;letter-spacing:-.2px;color:var(--ivoire2);max-width:100%;overflow:hidden;text-overflow:clip;white-space:nowrap}',
    '.pf-eq .ic{display:flex;width:34px;height:34px;align-items:center;justify-content:center;border:2px solid currentColor;border-radius:8px;background:rgba(0,0,0,.35)}',
    '.pf-eq .ic svg{width:22px;height:22px}',
    '.pf-liste{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}',
    '.pf-liste li{font-size:15px;line-height:1.3;padding-left:12px;position:relative}',
    '.pf-liste li:before{content:"";position:absolute;left:0;top:.55em;width:5px;height:5px;background:var(--or2);transform:rotate(45deg)}',
    '.pf-comp{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid rgba(255,220,160,.2)}',
    '.pf-comp:first-of-type{border-top:none}',
    '.pf-comp .ic{display:flex;width:38px;height:38px;flex-shrink:0;align-items:center;justify-content:center;border-radius:8px;background:rgba(0,0,0,.4);border:1px solid var(--or2);color:var(--or)}',
    '.pf-bonus{display:flex;flex-direction:column;gap:2px;padding:8px 0;border-top:1px solid rgba(255,220,160,.2)}',
    '.pf-bonus:first-of-type{border-top:none}',
    '.pf-bonus b{color:var(--or);font-size:17px}',
    '.pf-bonus span{font-size:14.5px;color:var(--ivoire2)}',
    '.pf-rang{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:15px}',
    '.pf-comps2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.pf-lien{width:100%}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- outils
  function pct(x) { return Math.round(x * 100) + ' %'; }
  function nombre(x) { return AG.ui.stat(x); }
  function entier(x) { return U.fmt(Math.round(x)); }
  /** Section repliable (ui.section) : les `appendChild` des fonctions ci-dessous remplissent son corps. o : {ouvert, resume, droite}. */
  function section(id, titre, matiere, o) {
    o = o || {};
    var s = ui.section(id, titre, [], { matiere: matiere, ouvert: o.ouvert, resume: o.resume, droite: o.droite, classe: 'pf-sec' }), corps = s.querySelector('.sec-corps');
    s.appendChild = function (n) { return corps.appendChild(n); };
    return s;
  }
  function fait(libelle, valeur) { return el('div', { class: 'pf-fait' }, el('small', { text: libelle }), el('b', { text: valeur })); }
  function etiq(texte, classe) { return el('span', { class: 'etiquette pf-bad ' + (classe || ''), text: texte }); }
  function nomsStats(l) { return l.map(function (s) { return AG.NOMS_STAT[s]; }).join(', '); }
  function emplacementsA(rang) { return R.emplacements({ rang: rang }); }
  function dateFr(ts) {
    try { return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
  }

  // ---------- sections
  function enTete(p) {
    var sec = el('section', { class: 'parch pf-sec' });
    var ligue = AG.social && AG.social.ligue ? AG.social.ligue(p.arene.points) : null;
    var g = AG.social && AG.social.guilde ? AG.social.guilde() : null;
    sec.appendChild(el('div', { class: 'pf-haut' },
      el('img', { class: 'pf-buste', src: AG.img.buste(AG.sprite(p)), alt: '', width: 104, height: 128 }),
      el('div', { class: 'pf-id' },
        el('span', { class: 'pf-nom', text: p.nom }),
        el('span', { style: 'font-weight:700', text: AG.titrePerso(p) }),
        el('span', { class: 'doux', style: 'font-size:14px' }, ui.terme('rang', 'Rang'), ' ' + AG.RANGS[p.rang]),
        el('div', { style: 'margin-top:auto;align-self:flex-start' }, ui.blason(p.rang, 52)))));
    sec.appendChild(el('div', { class: 'pf-faits' },
      fait('Puissance', U.fmt(R.puissance(p))),
      fait('Étage de la tour', p.tour.max ? 'Étage ' + p.tour.max : 'Aucun'),
      fait('Ligue d\'arène', ligue ? ligue.nom + ', ' + U.fmt(p.arene.points) + ' pts' : U.fmt(p.arene.points) + ' pts'),
      fait('Guilde', g ? g.nom : 'Aucune')));
    return sec;
  }

  function caracteristiques(p, e) {
    var princ = AG.CLASSES[p.cls].stats, raceStat = AG.RACES[p.race].bonus;
    var sec = section('carac', 'Caractéristiques', 'parch', { ouvert: true, droite: el('b', { text: 'Total ' + U.fmt(Math.floor(R.total(p))) }) });
    var nbJoue = 0, intacts = 0;
    AG.STATS.forEach(function (s) {
      var b = e.bonus[s] || 0, n = p.entr && p.entr.jour === AG.jour() ? (p.entr.n[s] || 0) : 0, part = R.partDuJour(p, s), repos = R.bonusReposPour(p, s);
      var nm = el('div', { class: 'pf-nm' }, el('span', { text: AG.NOMS_STAT[s] }),
        princ.indexOf(s) >= 0 ? etiq('Principale') : null, s === raceStat ? etiq('Race, +5 %', 'race') : null, repos ? etiq('Bien reposé +' + pct(repos), 'repos') : null);
      if (n > 0) nbJoue++; else if (part >= 1) intacts++;
      var seances = n > 0 ? el('div', { class: 'pf-seances' },
        el('span', { text: 'Aujourd\'hui : ' + n + (n > 1 ? ' séances' : ' séance') + ', la prochaine compte pour ' + pct(part) })) : null;
      sec.appendChild(el('div', { class: 'pf-stat' + (princ.indexOf(s) >= 0 ? ' princ' : ''), style: '--sc:var(--c-' + s + ')' },
        el('div', { class: 'pf-sl' }, el('img', { src: AG.img.stat(s), alt: '', width: 36, height: 36 }),
          el('div', { class: 'grandir col', style: 'gap:1px' }, nm, el('span', { class: 'pf-sous', text: AG.EFFET_STAT[s] })),
          el('span', { class: 'pf-val' }, document.createTextNode(AG.ui.stat(p.stats[s])), b ? el('em', { text: '+ ' + nombre(b) }) : null)),
        seances));
    });
    if (intacts) sec.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: (nbJoue ? 'Les autres caractéristiques : ' : 'Aucune séance aujourd\'hui : ') + 'la prochaine séance compte pour 100 %' + (nbJoue ? '' : ' sur chacune') + '.' }));
    return sec;
  }

  function rang(p) {
    var total = R.total(p), suiv = R.rangSuivant(p), sec = section('rang', 'Progression de rang', 'parch', { droite: ui.blason(p.rang, 36), resume: suiv == null ? 'Rang ' + AG.RANGS[p.rang] + ', le plus haut' : 'Total ' + U.fmt(Math.floor(total)) + ' sur ' + U.fmt(AG.SEUILS_RANG[suiv]) + ' pour le rang ' + AG.RANGS[suiv] });
    if (suiv == null) {
      sec.appendChild(el('span', { text: 'Rang ' + AG.RANGS[p.rang] + ', le plus haut. Total ' + U.fmt(Math.floor(total)) + '.' }));
      sec.appendChild(el('div', { class: 'pf-faits' }, fait('Emplacements de compétences', String(R.emplacements(p))), fait('Prochain rang', 'Aucun')));
      return sec;
    }
    var seuil = AG.SEUILS_RANG[suiv], debut = AG.SEUILS_RANG[p.rang], ouverte = total >= seuil;
    sec.appendChild(el('div', { class: 'pf-rang' }, el('span', { text: 'Total ' }), el('b', { text: U.fmt(Math.floor(total)) }), el('span', { class: 'grandir' }),
      el('span', { text: 'Rang ' + AG.RANGS[suiv] + ' dès ' }), el('b', { text: U.fmt(seuil) })));
    sec.appendChild(ui.jauge(total - debut, seuil - debut, 'doree'));
    sec.appendChild(el('span', { class: 'doux', style: 'font-size:14.5px', text: ouverte ? 'L\'épreuve est ouverte.' : 'Encore ' + U.fmt(Math.ceil(seuil - total)) + ' points de caractéristiques avant l\'épreuve.' }));
    var ea = R.emplacements(p), en = emplacementsA(p.rang + 1);
    sec.appendChild(el('div', { class: 'pf-faits' },
      fait('Niveau exigé à l\'épreuve', 'Niveau ' + (R.seuilEpreuve ? R.seuilEpreuve(p) : AG.NIVEAU_EPREUVE[suiv]) + (R.seuilEpreuve && R.seuilEpreuve(p) < AG.NIVEAU_EPREUVE[suiv] ? ' (aide : ' + AG.NIVEAU_EPREUVE[suiv] + ' au départ)' : '')),
      fait('Emplacements', ea + (en > ea ? ', puis ' + en + ' au rang ' + AG.RANGS[suiv] : ', inchangés'))));
    var rs = R.resumeEpreuve ? R.resumeEpreuve(p) : null;
    if (rs && rs.aide) sec.appendChild(el('span', { class: 'doux', style: 'font-size:14.5px', text: rs.lignes[1] + (rs.lignes[2] ? ' ' + rs.lignes[2] : '') }));
    sec.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: 'L\'épreuve se joue sur trois mini-jeux : les deux caractéristiques principales de la classe et une troisième tirée au sort.' }));
    if (ouverte) sec.appendChild(ui.bouton(p.epreuve.bloquee ? 'Après un repos' : 'Passer l\'épreuve', { desactive: p.epreuve.bloquee, surClic: function () { AG.aller('epreuve'); } }));
    return sec;
  }

  function ficheCombat(p) {
    if (!AG.combat || !AG.combat.derive) return null;
    var d = AG.combat.derive(R.combattant(p)), mag = d.typeDegats === 'magique';
    var sec = section('combat', 'Fiche de combat', 'parch', { resume: entier(d.pvMax) + ' points de vie · critique ' + pct(d.critique) + ' · esquive ' + pct(d.esquive) });
    var lignes = [
      ['Points de vie', entier(d.pvMax), 'Endurance, et le total de tes caractéristiques.'],
      ['Dégâts par attaque', entier(d.degatsAttaque), (mag ? 'Intelligence' : 'Force') + ', et le total de tes caractéristiques.'],
      ['Entre deux attaques', U.dec(d.intervalleAttaque, 2) + ' s', 'Réflexes : plus ils sont hauts, plus tu frappes vite.'],
      ['Coup critique', pct(d.critique) + ', ×' + U.dec(d.multCritique, 1), 'Précision pour la chance ; le multiplicateur est fixe.'],
      ['Esquive', pct(d.esquive), 'Réflexes, face à la précision de l\'adversaire.'],
      ['Précision (toucher)', pct(d.toucher), 'Précision, face aux réflexes de l\'adversaire.'],
      ['Résistance', pct(d.resistance), 'Endurance : réduit les dégâts reçus.'],
      ['Mana maximal', entier(d.manaMax), 'Mémoire, et les objets qui donnent du mana.'],
      ['Régénération du mana', U.dec(d.regenMana, 1) + ' par s', 'Mémoire.'],
      ['Recharges', pct(1 - d.recharge) + ' plus courtes', 'Mémoire, et les objets qui réduisent les recharges.']
    ];
    lignes.forEach(function (l) {
      sec.appendChild(el('div', { class: 'pf-l' }, el('div', { class: 'h' }, el('span', { text: l[0] }), el('b', { text: l[1] })), el('span', { class: 'pf-sous', text: l[2] })));
    });
    sec.appendChild(el('span', { class: 'doux', style: 'font-size:14px', text: 'Valeurs contre un adversaire de ton niveau, équipement compris.' }));
    return sec;
  }

  function equipement(p, e) {
    var noms = AG.objets.NOMS_SLOT, q = AG.objets.QUALITES, nbp = R.objetsPortes(p).length;
    var sec = section('equip', 'Équipement porté', 'bois', { ouvert: true, resume: nbp + ' objet' + (nbp > 1 ? 's' : '') + ' sur ' + AG.objets.SLOTS.length });
    var rangee = el('button', { type: 'button', class: 'pf-eq', 'aria-label': 'Ouvrir l\'équipement', on: { click: function () { AG.son.jouer('clic'); AG.aller('equipement', { onglet: 'porte' }); } } },
      AG.objets.SLOTS.map(function (s) {
        var o = p.equip[s], c = el('span', { class: 'c' + (o ? ' q' + (o.qualite | 0) : ' vide') }, el('span', { class: 'ic' }), el('i', { text: s === 'amulette' ? 'Amul.' : noms[s] }));
        c.firstChild.innerHTML = AG.objets.icone(o || s);
        if (o) c.title = o.nom + ' (' + (q[o.qualite] ? q[o.qualite].nom : '') + ')';
        return c;
      }));
    sec.appendChild(rangee);
    var portes = R.objetsPortes(p);
    if (!portes.length) {
      sec.appendChild(el('span', { class: 'doux', text: 'Aucun objet porté. Le coffre et la boutique t\'attendent.' }));
    } else {
      var bon = AG.STATS.filter(function (s) { return e.bonus[s]; }).map(function (s) { return '+' + nombre(e.bonus[s]) + ' ' + AG.NOMS_STAT[s]; });
      sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: 'Total des bonus' }), el('span', { text: bon.length ? bon.join(', ') : 'Aucun' })));
      var eff = el('div', { class: 'pf-bonus' }, el('b', { text: 'Effets actifs' }));
      if (e.effets.length) { var ul = el('ul', { class: 'pf-liste' }); e.effets.forEach(function (f) { ul.appendChild(el('li', { text: AG.objets.texteEffet(f) })); }); eff.appendChild(ul); }
      else eff.appendChild(el('span', { text: 'Aucun effet. Les objets épiques et au-delà en portent.' }));
      sec.appendChild(eff);
    }
    sec.appendChild(ui.bouton('Gérer l\'équipement', { style: 'fer', classe: 'pf-lien', surClic: function () { AG.aller('equipement', { onglet: 'porte' }); } }));
    return sec;
  }

  function competences(p) {
    var liste = R.validerComps(p, p.comps.equipees);
    var sec = section('comps', 'Compétences équipées', 'bois', { droite: el('span', { class: 'doux', text: p.comps.equipees.length + ' sur ' + R.emplacements(p) }), resume: liste.map(function (x) { var d = AG.competences.liste[x.id]; return d ? d.nom : ''; }).filter(Boolean).join(', ') || 'Aucune' });
    if (!liste.length) sec.appendChild(el('span', { class: 'doux', text: 'Aucune compétence équipée.' }));
    liste.forEach(function (x) {
      var def = AG.competences.liste[x.id]; if (!def) return;
      var mode = x.mode === 'timer' ? 'Timer : dès ' + U.dec(x.debut || 0, 1) + ' s, puis toutes les ' + U.dec(x.intervalle || 0, 1) + ' s' : 'Auto, priorité ' + (x.prio || 1);
      var ic = el('span', { class: 'ic' }, ui.icone(def.icone, 22));
      sec.appendChild(el('div', { class: 'pf-comp' }, ic,
        el('div', { class: 'grandir col', style: 'gap:0' }, el('b', { text: def.nom + ', niveau ' + R.nivComp(p, x.id) }), el('span', { class: 'doux', style: 'font-size:14px', text: mode }))));
    });
    sec.appendChild(ui.bouton('Régler les compétences', { style: 'fer', classe: 'pf-lien', surClic: function () { AG.aller('competences'); } }));
    return sec;
  }

  function bonus(p) {
    var race = AG.RACES[p.race], bg = R.bonusGuilde(), g = AG.social && AG.social.guilde ? AG.social.guilde() : null;
    var sec = section('bonus', 'Bonus actifs', 'bois', { resume: (p.sexe === 'f' ? race.f : race.nom) + ' +5 % en ' + AG.NOMS_STAT[race.bonus] + (g ? ' · guilde ' + g.nom : ' · pas de guilde') });
    sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: (p.sexe === 'f' ? race.f : race.nom) + ' : +5 % en ' + AG.NOMS_STAT[race.bonus] }),
      el('span', { text: 'Sur le gain de chaque séance d\'entraînement de cette caractéristique.' })));
    if (g) {
      var niv = AG.social.niveauGuilde(g.id), parts = [];
      if (bg.entrainement) parts.push('+' + pct(bg.entrainement) + ' à l\'entraînement');
      if (bg.repos) parts.push('+' + pct(bg.repos) + ' au repos');
      if (bg.orTour) parts.push('+' + pct(bg.orTour) + ' d\'or dans la tour');
      sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: g.nom + ', niveau ' + niv }), el('span', { text: parts.join(', ') || 'Aucun bonus pour l\'instant.' })));
    } else {
      sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: 'Pas de guilde' }), el('span', { text: 'Une guilde donne un bonus à l\'entraînement, au repos et à l\'or de la tour.' })));
    }
    var br = p.bonusRepos;
    if (br && br.reste) {
      var rest = AG.STATS.filter(function (s) { return br.reste[s]; });
      sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: 'Bien reposé : +' + pct(br.val) }),
        el('span', { text: rest.length ? 'Prochaine séance sur : ' + nomsStats(rest) + '. Il s\'use caractéristique par caractéristique.' : 'Épuisé.' })));
    } else {
      sec.appendChild(el('div', { class: 'pf-bonus' }, el('b', { text: 'Pas de bonus de repos' }),
        el('span', { text: p.repos ? 'Il se repose : le bonus arrivera au réveil, si le repos va à son terme.' : 'Un repos complet donne un bonus à la prochaine séance de chaque caractéristique.' })));
    }
    return sec;
  }

  function parcours(p) {
    var s = p.suivi || {}, items = [], sec = section('parcours', 'Parcours', 'parch', { resume: U.fmt(s.seances | 0) + ' séances · ' + U.fmt(s.combats | 0) + ' combats · ' + U.fmt(s.victoires | 0) + ' victoires' });
    if (p.cree) items.push(fait('Création', dateFr(p.cree)));
    items.push(fait('Séances jouées', U.fmt(s.seances | 0)));
    items.push(fait('Combats', U.fmt(s.combats | 0)));
    var tx = (s.combats | 0) > 0 ? ' (' + pct((s.victoires | 0) / s.combats) + ')' : '';
    items.push(fait('Victoires', U.fmt(s.victoires | 0) + tx));
    sec.appendChild(el('div', { class: 'pf-faits' }, items));
    var m = s.meilleurs && typeof s.meilleurs === 'object' ? s.meilleurs : null;
    if (m) {
      var l = AG.STATS.filter(function (k) { return m[k] > 0; });
      if (l.length) {
        sec.appendChild(el('b', { style: 'font-size:17px', text: 'Meilleur niveau par mini-jeu' }));
        l.forEach(function (k) {
          var def = AG.jeux && AG.jeux.parStat ? AG.jeux.parStat(k) : null;
          sec.appendChild(el('div', { class: 'pf-l' }, el('div', { class: 'h' }, el('span', { class: 'ligne', style: 'gap:8px' }, el('img', { src: AG.img.stat(k), alt: '', width: 26, height: 26 }), el('span', { text: def && def.nom ? def.nom : AG.NOMS_STAT[k] })), el('b', { text: 'Niveau ' + m[k] }))));
        });
      }
    }
    sec.appendChild(el('div', { class: 'pf-l', style: 'border-top:none' }, el('div', { class: 'h' }, el('span', { text: 'Or possédé' }), ui.prix(AG.etat.or))));
    return sec;
  }

  function classe(p) {
    var cout = R.coutClasse(p), sec = section('classe', 'Changer de classe', 'bois', { resume: 'Coût : ' + U.fmt(cout) + ' pièces d\'or' });
    sec.appendChild(el('span', { class: 'doux', style: 'font-size:14.5px', text: 'Garde ses caractéristiques, son rang et son équipement. Seules les compétences changent ; leurs améliorations sont conservées si tu reviens.' }));
    sec.appendChild(ui.bouton('Choisir une classe', { style: 'fer', surClic: function () {
      var m = ui.modale({ titre: 'Changer de classe', corps: [ui.ligne('Coût', ui.prix(cout)), el('div', { class: 'col' }, AG.ORDRE_CLASSES.filter(function (k) { return k !== p.cls; }).map(function (k) {
        var c = AG.CLASSES[k];
        return el('button', { type: 'button', class: 'bois', style: 'padding:8px 12px;text-align:left;display:flex;flex-direction:column;min-height:56px', disabled: AG.etat.or < cout, on: { click: function () { if (R.changerClasse(p, k)) { m.fermer(); AG.son.jouer('or'); ui.toast(p.nom + ' devient ' + (p.sexe === 'f' ? c.f : c.nom).toLowerCase() + '.'); AG.rafraichir(); } } } },
          el('span', { class: 'gotique', style: 'font-size:21px;color:var(--or)', text: p.sexe === 'f' ? c.f : c.nom }), el('span', { class: 'doux', style: 'font-size:14px', text: AG.NOMS_STAT[c.stats[0]] + ', ' + AG.NOMS_STAT[c.stats[1]] + '. ' + c.style }));
      })), AG.etat.or < cout ? el('b', { style: 'color:var(--rouge2)', text: 'Pas assez d\'or.' }) : null] });
    } }));
    return sec;
  }

  // ---------- écran
  AG.ecran('profil', {
    nav: null,
    rendre: function (v) {
      var p = AG.perso(); if (!p) { AG.aller('bienvenue', null, { racine: true }); return; }
      var e = R.statsEff(p), page = el('div', { class: 'pf-page' });
      v.appendChild(ui.entete('Profil', { retour: true, droite: ui.bourse() }));
      page.style.paddingTop = '12px';
      [enTete(p), caracteristiques(p, e), rang(p), ficheCombat(p), equipement(p, e), competences(p), bonus(p), parcours(p), classe(p)].forEach(function (s) { if (s) page.appendChild(s); });
      v.appendChild(page);
    }
  });
})();
