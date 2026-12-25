/* Aguerri — objectifs de la semaine (à paliers) et hauts faits durables.
   Logique seulement : l'écran `objectifs` est dans ecrans_objectifs.js.
   État facultatif, par personnage : p.obj = { sem, liste: [ { id, prog, pal } ], cpt: { compteurs durables }, faits: { id: jour }, bilan }.
   Les événements arrivent par AG.objectifs.signal(p, type, n, max) : les mêmes que les quêtes du jour (seance, tour, arene, niveau, repos, boss),
   plus jour, gain, rang, etage, butin, combo, forge, demantele, achat, quete, arenev, bossvaincu. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, R = AG.regles;

  // ---------- objectifs de la semaine
  /* Chaque modèle : type d'événement, trois paliers (buts), phrase. `echelle` : les buts grandissent avec le rang. `max` : la progression prend le maximum. */
  var MODELES = [
    { id: 'seances', type: 'seance', buts: [20, 40, 70], texte: function (n) { return 'Fais ' + n + ' séances d\'entraînement'; } },
    { id: 'tour', type: 'tour', buts: [8, 16, 30], texte: function (n) { return 'Gagne ' + n + ' combats dans la tour'; } },
    { id: 'etages', type: 'etage', buts: [1, 3, 6], texte: function (n) { return n === 1 ? 'Franchis un nouvel étage' : 'Franchis ' + n + ' nouveaux étages'; } },
    { id: 'arene', type: 'arenev', buts: [3, 7, 12], texte: function (n) { return 'Gagne ' + n + ' combats d\'arène'; } },
    { id: 'niveau', type: 'niveau', buts: [7, 9, 11], max: true, texte: function (n) { return 'Atteins le niveau ' + n + ' à un mini-jeu'; } },
    { id: 'repos', type: 'repos', buts: [2, 4, 6], texte: function (n) { return 'Fais ' + n + ' nuits de repos complètes (4 h ou plus)'; } },
    { id: 'boss', type: 'boss', buts: [2, 4, 6], guilde: true, texte: function (n) { return 'Affronte ' + n + ' fois le boss de guilde'; } },
    { id: 'combo', type: 'combo', buts: [4, 8, 14], max: true, texte: function (n) { return 'Réalise ' + n + ' combos dans un seul combat'; } },
    { id: 'points', type: 'gain', buts: [6, 12, 20], echelle: true, texte: function (n) { return 'Gagne ' + n + ' points de caractéristiques'; } },
    { id: 'forge', type: 'forge', buts: [1, 3, 5], texte: function (n) { return n === 1 ? 'Forge ou affine un objet' : 'Forge ou affine ' + n + ' fois'; } },
    { id: 'demantele', type: 'demantele', buts: [3, 6, 10], texte: function (n) { return 'Démantèle ' + n + ' objets'; } },
    { id: 'butin', type: 'butin', buts: [2, 4, 7], texte: function (n) { return 'Trouve ' + n + ' objets dans la tour'; } },
    { id: 'quetes', type: 'quete', buts: [3, 6, 10], texte: function (n) { return 'Termine ' + n + ' quêtes du jour'; } },
    { id: 'profondeur', type: 'profondeur', buts: [4, 7, 10], max: true, si: function (p) { return (p.tour.max || 0) >= 5; }, texte: function (n) { return 'Atteins la profondeur ' + n + ' en une descente'; } },
    { id: 'jours', type: 'jour', buts: [3, 5, 7], fixe: true, texte: function (n) { return 'Joue ' + n + ' jours cette semaine'; } }
  ];
  var PAR_ID = {}; MODELES.forEach(function (m) { PAR_ID[m.id] = m; });
  var NB_OBJECTIFS = 6;

  /* Récompenses par place dans la liste de la semaine (6 places) et par palier. m = 1 + rang. Au total, un joueur qui atteint tous les paliers touche environ
     un quart du revenu d'une semaine de jeu normale ; un joueur régulier en atteint la moitié ou les deux tiers. */
  var RECOMPENSES = [
    [{ or: 10 }, { or: 25 }, { mystere: 1 }],
    [{ or: 10 }, { objet: 1 }, { or: 60 }],
    [{ or: 10 }, { or: 30 }, { objet: 2 }],
    [{ or: 10 }, { or: 25 }, { or: 55 }],
    [{ or: 10 }, { objet: 1 }, { or: 60 }],
    [{ or: 10 }, { or: 30 }, { or: 55 }]
  ];
  /** Palier de récompense : de l'or (proportionnel au rang), un objet de bonne qualité garanti, ou un objet mystère offert. */
  function recompense(p, place, pal) {
    var m = 1 + p.rang, r = RECOMPENSES[place % RECOMPENSES.length][pal - 1];
    if (r.or) return { type: 'or', or: r.or * m };
    if (r.mystere) return { type: 'mystere', qualite: p.rang >= 4 ? 2 : 1 };
    return { type: 'objet', qualite: Math.min(r.objet, p.rang >= 2 ? r.objet : 1) };
  }
  function nomRecompense(r) {
    if (!r) return '';
    if (r.type === 'or') return U.fmt(r.or) + ' pièces d\'or';
    if (r.type === 'objet') return 'Un objet ' + AG.objets.QUALITES[r.qualite].nom.toLowerCase() + ' garanti';
    return 'Un objet mystère offert';
  }
  function etat(p) {
    var o = p.obj;
    if (!o || typeof o !== 'object') o = p.obj = { sem: null, liste: [], cpt: {}, faits: {} };
    if (!o.cpt) o.cpt = {}; if (!o.faits) o.faits = {}; if (!Array.isArray(o.liste)) o.liste = [];
    return o;
  }
  function buts(m, p) {
    var f = m.echelle ? 1 + 0.35 * p.rang : 1;
    return m.buts.map(function (b) { return m.echelle ? Math.round(b * f) : b; });
  }
  /** Tire les objectifs de la semaine (déterministe : semaine et personnage). */
  function tirer(p) {
    var rnd = U.rng(U.hash('objectifs|' + AG.semaine() + '|' + p.id)), garde = U.melanger(MODELES.filter(function (m) { return !m.fixe && (!m.guilde || AG.etat.guilde) && (!m.si || m.si(p)); }), rnd).slice(0, NB_OBJECTIFS - 1);
    // un objectif de régularité chaque semaine, puis cinq autres ; l'ordre est mélangé
    return U.melanger(garde.concat([PAR_ID.jours]), rnd).map(function (m) { return { id: m.id, prog: 0, pal: 0 }; });
  }

  var Ob = AG.objectifs = {
    MODELES: MODELES,
    /** Objectifs de la semaine du personnage (créés au besoin ; à la nouvelle semaine, les paliers atteints et non récupérés sont versés d'office). */
    semaine: function (p) {
      var o = etat(p), sem = AG.semaine();
      if (o.sem !== sem) {
        if (o.sem != null && o.liste.length) { var r = verser(p, o.liste, o.sem); if (r.n) o.bilan = { or: r.or, objets: r.objets.length, vu: false }; }
        o.sem = sem; o.liste = tirer(p);
        if (p.visite && p.visite.jour === AG.jour()) o.liste.forEach(function (x) { if (x.id === 'jours') x.prog = 1; });   // le jour déjà commencé compte
      }
      return o.liste.map(function (x) {
        var m = PAR_ID[x.id], b = buts(m, p);
        return { id: x.id, type: m.type, texte: m.texte(b[Math.min(2, x.pal)]), prog: x.prog, pal: x.pal, buts: b, textes: b.map(function (n) { return m.texte(n); }),
          paliers: b.map(function (but, i) { var place = o.liste.indexOf(x), rec = recompense(p, place, i + 1); return { but: but, recompense: rec, texte: nomRecompense(rec), atteint: x.prog >= but, reclame: x.pal > i }; }) };
      });
    },
    /** Nombre de récompenses prêtes à être récupérées (objectifs de la semaine et hauts faits). */
    aRecuperer: function (p) {
      var n = 0;
      Ob.semaine(p).forEach(function (x) { x.paliers.forEach(function (pl) { if (pl.atteint && !pl.reclame) n++; }); });
      Ob.hautsFaits(p).forEach(function (h) { if (h.fait && !h.reclame) n++; });
      return n;
    },
    /** Signale un événement du jeu. max : la progression prend le maximum au lieu d'additionner. */
    signal: function (p, type, n, max) {
      if (!p || !AG.etat) return;
      var o = etat(p), c = o.cpt;
      n = Number(n); if (!isFinite(n)) return;
      if (type === 'combo' || type === 'niveau') c[type] = Math.max(c[type] || 0, n);
      else c[type] = (c[type] || 0) + n;
      if (type === 'jour' && p.visite) c.serie = Math.max(c.serie || 0, p.visite.serie || 1);
      Ob.semaine(p);
      o.liste.forEach(function (x) {
        var m = PAR_ID[x.id]; if (m.type !== type) return;
        x.prog = (max || m.max) ? Math.max(x.prog, n) : x.prog + n;
        if (m.type === 'gain') x.prog = Math.round(x.prog * 100) / 100;
      });
    },
    /** Verse le palier `i` (0 à 2) de l'objectif `id` s'il est atteint et pas encore récupéré. -> { ok, or, objet, texte } */
    reclamer: function (p, id, i) {
      var o = etat(p); Ob.semaine(p);
      var x = o.liste.filter(function (y) { return y.id === id; })[0]; if (!x) return { ok: false };
      var m = PAR_ID[id], b = buts(m, p);
      if (i !== x.pal || x.prog < b[i]) return { ok: false };
      var rec = recompense(p, o.liste.indexOf(x), i + 1), res = donner(p, rec, 'obj|' + AG.semaine() + '|' + id + '|' + i);
      x.pal = i + 1; AG.sauver(); res.ok = true; res.texte = nomRecompense(rec);
      return res;
    },
    /** Verse toutes les récompenses prêtes (objectifs puis hauts faits). -> { or, objets: [objet], n } */
    reclamerTout: function (p) {
      var o = etat(p); Ob.semaine(p);
      var tot = verser(p, o.liste, o.sem);
      Ob.hautsFaits(p).forEach(function (h) { if (h.fait && !h.reclame) { var r = Ob.reclamerHautFait(p, h.id); if (r.ok) { tot.or += r.or || 0; tot.n++; } } });
      if (tot.n) AG.sauver();
      return tot;
    },
    /** Temps avant la prochaine semaine (ms). */
    avantFinSemaine: function () { return AG.social ? Math.round((1 - AG.social.avancementSemaine()) * 7 * 86400000) : 0; },
    /** Bilan de la semaine passée, une seule fois ({ or, objets }) ou null. */
    bilanAVoir: function (p) { var o = etat(p); if (!o.bilan || o.bilan.vu) return null; o.bilan.vu = true; return o.bilan; },

    // ---------- hauts faits
    /** Les hauts faits durables : [{ id, nom, texte, prog, but, fait, reclame, or, groupe }]. */
    hautsFaits: function (p) {
      var o = etat(p);
      return HAUTS.map(function (h) {
        var prog = Math.min(h.but, Math.floor(h.mesure(p, o.cpt))), fait = prog >= h.but;
        return { id: h.id, nom: h.nom, texte: h.texte, prog: prog, but: h.but, fait: fait, reclame: !!o.faits[h.id], or: h.or, groupe: h.groupe };
      });
    },
    reclamerHautFait: function (p, id) {
      var o = etat(p), h = Ob.hautsFaits(p).filter(function (x) { return x.id === id; })[0];
      if (!h || !h.fait || h.reclame) return { ok: false };
      o.faits[id] = AG.jour(); AG.etat.or += h.or; AG.sauver(); return { ok: true, or: h.or };
    }
  };

  /** Verse tous les paliers atteints d'une liste d'objectifs (semaine `sem`). -> { or, objets, n } */
  function verser(p, liste, sem) {
    var tot = { or: 0, objets: [], n: 0 };
    liste.forEach(function (x, place) {
      var m = PAR_ID[x.id]; if (!m) return;
      for (var i = x.pal; i < 3; i++) {
        if (x.prog < buts(m, p)[i]) break;
        var r = donner(p, recompense(p, place, i + 1), 'obj|' + sem + '|' + x.id + '|' + i);
        x.pal = i + 1; tot.or += r.or || 0; if (r.objet) tot.objets.push(r.objet); tot.n++;
      }
    });
    return tot;
  }
  /** Verse une récompense. -> { or, objet } */
  function donner(p, rec, graine) {
    var res = { or: 0, objet: null };
    if (rec.type === 'or') { AG.etat.or += rec.or; res.or = rec.or; return res; }
    var O = AG.objets;
    if (rec.type === 'objet') res.objet = O.generer({ niv: Math.max(1, p.tour.max || 1), qualite: rec.qualite, graine: U.hash(graine + '|' + p.id) });
    else {
      var lim = R.limitesMystere(p), q = Math.min(rec.qualite, lim.qualiteMax);
      res.objet = O.tirerMystere({ niv: lim.nivMax, qualite: q, graine: U.hash(graine + '|' + p.id), max: lim.nivMax, qMax: lim.qualiteMax }).objet;
    }
    AG.etat.coffre.push(res.objet);
    return res;
  }

  function etoiles(p) { return AG.bestiaire ? AG.bestiaire.total(p) : 0; }
  function profondeur(p) { return AG.profondeurs ? AG.profondeurs.record(p) : 0; }
  function maxEquip(p) { var m = -1; AG.objets.SLOTS.forEach(function (s) { if (p.equip[s]) m = Math.max(m, p.equip[s].qualite); }); return m + 1; }
  function niveauMax(p) { var m = 0; if (p.meilleur) for (var k in p.meilleur) m = Math.max(m, p.meilleur[k]); return m; }
  function compMax(p) { var m = 1; if (p.comps && p.comps.niv) for (var k in p.comps.niv) m = Math.max(m, p.comps.niv[k]); return m; }
  var RN = ['Débutant', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'];
  var HAUTS = [
    { id: 'etage10', groupe: 'Tour', nom: 'Premier boss', texte: 'Vaincre le boss de l\'étage 10', but: 10, mesure: function (p) { return p.tour.max || 0; }, or: 50 },
    { id: 'etage30', groupe: 'Tour', nom: 'Trois sections', texte: 'Atteindre l\'étage 30', but: 30, mesure: function (p) { return p.tour.max || 0; }, or: 130 },
    { id: 'etage50', groupe: 'Tour', nom: 'À mi-chemin', texte: 'Atteindre l\'étage 50', but: 50, mesure: function (p) { return p.tour.max || 0; }, or: 330 },
    { id: 'etage75', groupe: 'Tour', nom: 'Grimpeur', texte: 'Atteindre l\'étage 75', but: 75, mesure: function (p) { return p.tour.max || 0; }, or: 830 },
    { id: 'etage100', groupe: 'Tour', nom: 'Sommet de la tour', texte: 'Atteindre l\'étage 100', but: 100, mesure: function (p) { return p.tour.max || 0; }, or: 2000 }
  ];
  [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (r) {
    HAUTS.push({ id: 'rang' + r, groupe: 'Rang', nom: 'Rang ' + RN[r], texte: 'Atteindre le rang ' + RN[r], but: r, mesure: function (p) { return p.rang; }, or: 30 * r * r });
  });
  [
    ['combo10', 'Enchaîneur', 'Réaliser 10 combos dans un seul combat', 10, function (p, c) { return c.combo || 0; }, 100, 'Combat'],
    ['combo20', 'Maître des combos', 'Réaliser 20 combos dans un seul combat', 20, function (p, c) { return c.combo || 0; }, 300, 'Combat'],
    ['seances100', 'Assidu', 'Faire 100 séances d\'entraînement', 100, function (p) { return p.suivi.seances || 0; }, 100, 'Entraînement'],
    ['seances500', 'Infatigable', 'Faire 500 séances d\'entraînement', 500, function (p) { return p.suivi.seances || 0; }, 500, 'Entraînement'],
    ['niveau10', 'Doigts d\'or', 'Atteindre le niveau 10 à un mini-jeu', 10, niveauMax, 130, 'Entraînement'],
    ['niveau13', 'Virtuose', 'Atteindre le niveau 13 à un mini-jeu', 13, niveauMax, 500, 'Entraînement'],
    ['total500', 'Bien bâti', 'Atteindre 500 points de caractéristiques', 500, function (p) { return R.total(p); }, 170, 'Entraînement'],
    ['total1000', 'Colosse', 'Atteindre 1 000 points de caractéristiques', 1000, function (p) { return R.total(p); }, 500, 'Entraînement'],
    ['arene25', 'Gladiateur', 'Gagner 25 combats d\'arène', 25, function (p, c) { return c.arenev || 0; }, 130, 'Arène'],
    ['arene100', 'Champion d\'arène', 'Gagner 100 combats d\'arène', 100, function (p, c) { return c.arenev || 0; }, 500, 'Arène'],
    ['ligueOr', 'Ligue d\'or', 'Atteindre 1 300 points d\'arène', 1300, function (p) { return p.arene.points; }, 130, 'Arène'],
    ['ligueDiamant', 'Ligue de diamant', 'Atteindre 1 850 points d\'arène', 1850, function (p) { return p.arene.points; }, 500, 'Arène'],
    ['forge1', 'Premier coup de marteau', 'Forger ou affiner un objet', 1, function (p, c) { return c.forge || 0; }, 30, 'Équipement'],
    ['forge25', 'Forgeron', 'Forger ou affiner 25 fois', 25, function (p, c) { return c.forge || 0; }, 270, 'Équipement'],
    ['demantele25', 'Démanteleur', 'Démanteler 25 objets', 25, function (p, c) { return c.demantele || 0; }, 100, 'Équipement'],
    ['mystere1', 'Curieux', 'Ouvrir un objet mystère', 1, function () { return (AG.etat.mystere && AG.etat.mystere.n) || 0; }, 30, 'Équipement'],
    ['legendaire', 'Armé de légende', 'Porter un objet légendaire', 3, maxEquip, 200, 'Équipement'],
    ['mythique', 'Armé de mythe', 'Porter un objet mythique', 4, maxEquip, 670, 'Équipement'],
    ['maitrise10', 'Sorts affûtés', 'Amener une compétence au niveau 10', 10, compMax, 100, 'Compétences'],
    ['maitrise15', 'Maîtrise', 'Amener une compétence au niveau 15', 15, compMax, 500, 'Compétences'],
    ['maitrise20', 'Grand maître', 'Amener une compétence au niveau 20', 20, compMax, 1670, 'Compétences'],
    ['etoiles30', 'Ciel dégagé', 'Réunir 30 étoiles dans la tour', 30, etoiles, 60, 'Étoiles'],
    ['etoiles100', 'Constellation', 'Réunir 100 étoiles dans la tour', 100, etoiles, 330, 'Étoiles'],
    ['etoiles200', 'Nuit claire', 'Réunir 200 étoiles dans la tour', 200, etoiles, 1000, 'Étoiles'],
    ['etoiles300', 'Tout le ciel', 'Réunir les 300 étoiles de la tour', 300, etoiles, 3000, 'Étoiles'],
    ['prof5', 'Premier gardien', 'Franchir la profondeur 5', 5, profondeur, 60, 'Profondeurs'],
    ['prof10', 'Sous les racines', 'Franchir la profondeur 10', 10, profondeur, 170, 'Profondeurs'],
    ['prof15', 'Loin de la lumière', 'Franchir la profondeur 15', 15, profondeur, 400, 'Profondeurs'],
    ['prof20', 'Lampe basse', 'Franchir la profondeur 20', 20, profondeur, 830, 'Profondeurs'],
    ['prof30', 'Là où la tour prend racine', 'Franchir la profondeur 30', 30, profondeur, 2000, 'Profondeurs'],
    ['bossGuilde', 'Chasseur de boss', 'Vaincre un boss de guilde', 1, function (p, c) { return c.bossvaincu || 0; }, 170, 'Guilde'],
    ['serie7', 'Une semaine de suite', 'Jouer 7 jours de suite', 7, function (p, c) { return Math.max(c.serie || 0, (p.visite && p.visite.serie) || 0); }, 100, 'Régularité'],
    ['serie30', 'Un mois de suite', 'Jouer 30 jours de suite', 30, function (p, c) { return Math.max(c.serie || 0, (p.visite && p.visite.serie) || 0); }, 670, 'Régularité'],
    ['fortune', 'Bourse pleine', 'Avoir 10 000 pièces d\'or en même temps', 10000, function () { return AG.etat.or; }, 170, 'Fortune']
  ].forEach(function (h) { HAUTS.push({ id: h[0], nom: h[1], texte: h[2], but: h[3], mesure: h[4], or: h[5], groupe: h[6] }); });
})();
