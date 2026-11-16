/* Aguerri — arène en différé, guildes, classements, amis. Adversaires gérés par le jeu + vrais joueurs via la base partagée de l'artefact. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, R = AG.regles, S = AG.store;

  var NOMS_F = ['Maëlle', 'Aelis', 'Aliénor', 'Ermeline', 'Brunehaut', 'Sibylle', 'Oriane', 'Mahaut', 'Hersende', 'Yseult', 'Clothilde', 'Isaure', 'Berthe', 'Edwige', 'Flore', 'Gersende', 'Héloïse', 'Ludivine', 'Mélisande', 'Ombeline', 'Pernelle', 'Rosemonde', 'Tiphaine', 'Aude'];
  var NOMS_H = ['Garin', 'Thibaut', 'Odon', 'Corentin', 'Enguerrand', 'Baudouin', 'Aymeric', 'Foulques', 'Gontran', 'Hugues', 'Lambert', 'Renaud', 'Tancrède', 'Anselme', 'Bertrand', 'Eudes', 'Godefroy', 'Guilhem', 'Josselin', 'Lothaire', 'Milon', 'Raoul', 'Sigebert', 'Amaury'];
  var GUILDES = [
    { id: 'veilleurs', nom: 'Les Veilleurs de l\'Aube', base: 5 }, { id: 'lames', nom: 'Les Lames d\'Ambre', base: 6 }, { id: 'corbeaux', nom: 'Les Corbeaux du Nord', base: 4 },
    { id: 'chene', nom: 'Le Cercle du Chêne', base: 3 }, { id: 'braise', nom: 'La Compagnie de Braise', base: 7 }
  ];
  var BOSS = [
    { nom: 'Le Chevalier de givre', sprite: 'e_chevaliergivre', teinte: null, cls: 'paladin' },
    { nom: 'La Reine des cendres', sprite: 'e_reinecendres', teinte: null, cls: 'mage' },
    { nom: 'Le Taureau de fer', sprite: 'e_taureaufer', teinte: null, cls: 'guerrier' },
    { nom: 'Le Roi des pillards', sprite: 'e_roipillards', teinte: null, cls: 'assassin' }
  ];
  var MAX_PAR_JOUR = 3, ESSAIS_GUERRE = 3;

  function repartition(cls, total, rnd) {
    var princ = AG.CLASSES[cls].stats, s = {}, poids = {}, somme = 0;
    var fort = total < 60 ? 0.2 : total < 120 ? 0.25 : 0.3, faible = (1 - 2 * fort) / 4;   // les débutants sont peu spécialisés
    AG.STATS.forEach(function (k) { poids[k] = (princ.indexOf(k) >= 0 ? fort : faible) * (0.85 + 0.3 * rnd()); somme += poids[k]; });
    AG.STATS.forEach(function (k) { s[k] = Math.max(4, Math.round(total * poids[k] / somme)); });
    return s;
  }
  function plage(rang) { var lo = rang === 0 ? 24 : AG.SEUILS_RANG[rang], hi = rang < 8 ? AG.SEUILS_RANG[rang + 1] : 2400; return [lo, hi]; }
  function rangDe(total) { var r = 0; for (var i = 1; i < AG.SEUILS_RANG.length; i++) if (total >= AG.SEUILS_RANG[i]) r = i; return r; }
  /** Rang continu (rang + avancement dans le rang) : sert aux points d'arène et à l'étage de tour. */
  function rangContinu(total) { var r = rangDe(total), pl = plage(r); return r + Math.min(0.999, Math.max(0, (total - pl[0]) / (pl[1] - pl[0]))); }
  /** Niveau des compétences d'un personnage géré par le jeu : il monte avec le rang (1 + rang continu), puis avec le total au-delà de 1 000 (+0,7 niveau par 100 points),
     jusqu'au niveau 20 : un personnage de 1 430 points est au niveau 11, un de 2 400 au niveau 19 (voir competences.js, niveaux 11 à 20). */
  function niveauComp(total) { return U.borner(Math.round(1 + rangContinu(total) + 0.007 * Math.max(0, total - 1000)), 1, 20); }
  /** Un combattant géré par le jeu à un total donné (déterministe : même bot, même total, même fiche). */
  function fabriquer(o, total) {
    var rnd = U.rng(U.hash('bot' + o.id)), rang = rangDe(total);
    var stats = repartition(o.cls, Math.round(total * (o.debutant ? (0.88 + 0.1 * rnd()) : (0.95 + 0.17 * rnd()))), rnd);
    var nb = rang >= 4 ? 5 : rang >= 2 ? 4 : 3, nc = niveauComp(total);
    var comps = AG.competences.configParDefaut(o.cls, nb).map(function (c) { return { id: c.id, niv: nc, mode: c.mode || 'auto', prio: c.prio || 1, debut: c.debut || 0, intervalle: c.intervalle || 0 }; });
    var c = { nom: o.nom, cls: o.cls, stats: stats, competences: comps, effets: [] };
    return { id: o.id, nom: o.nom, race: o.race, sexe: o.sexe, cls: o.cls, rang: rang, total: Math.round(total), combattant: c, puissance: R.puissanceDe(c), reel: false };
  }
  /** Rythmes de progression des personnages gérés par le jeu : `pts` = points de total gagnés par jour de jeu actif quand le total vaut 300 (même le rythme « stagnant » avance, lentement). */
  var RYTHMES = [
    { nom: 'stagnant', part: 0.22, pts: 0.25 }, { nom: 'lent', part: 0.30, pts: 1.8 }, { nom: 'régulier', part: 0.26, pts: 3.8 },
    { nom: 'rapide', part: 0.16, pts: 7.1 }, { nom: 'fusée', part: 0.06, pts: 12.2 }
  ];
  /** Croissance : gain quotidien = pts × (total / 300)^0,5 / (1 + (total / 2 000)²) : un peu plus de points en valeur absolue à haut niveau (comme un vrai joueur), mais freinée en douceur
     (asymptotique, aucun plafond : deux personnages n'arrivent jamais au même total). Les débutants gérés par le jeu avancent très lentement pendant leurs 20 premiers jours
     (ils restent à portée d'un personnage neuf). */
  var FREIN = 2000, EXPOSANT = 0.5, JOURS_DEBUTANT = 20;
  /** Les 48 personnages au jour 0 : 8 débutants (26 à 40 points), 4 petits (52 à 94), 30 de 100 à 1 100 (échelle logarithmique), 6 au sommet (1 150 à 2 300), mêlés au hasard. */
  function baseBots() {
    var rnd = U.rng(20261113), totaux = [], deb = [], i, l = [];
    for (i = 0; i < 8; i++) { totaux.push(26 + i * 2); deb.push(true); }                         // débutants : 26 à 40 (à portée d'un personnage neuf)
    for (i = 0; i < 4; i++) { totaux.push(52 + i * 14); deb.push(false); }                        // petits : 52 à 94
    for (i = 0; i < 30; i++) { totaux.push(100 * Math.pow(11, (i + 0.5) / 30) * (0.95 + 0.1 * rnd())); deb.push(false); }   // 100 à 1 100
    for (i = 0; i < 6; i++) { totaux.push(1150 * Math.pow(2, (i + 0.5) / 6)); deb.push(false); } // sommet : 1 150 à 2 300
    var ordre = U.melanger(totaux.map(function (t, k) { return k; }), rnd);
    for (i = 0; i < 48; i++) {
      var k0 = ordre[i];
      var f = i % 2 === 0, nom = f ? NOMS_F[i >> 1] : NOMS_H[i >> 1], race = AG.ORDRE_RACES[Math.floor(rnd() * 6)], cls = AG.ORDRE_CLASSES[Math.floor(rnd() * 6)];
      var x = rnd(), cum = 0, ry = RYTHMES[RYTHMES.length - 1];
      for (var k = 0; k < RYTHMES.length; k++) { cum += RYTHMES[k].part; if (x < cum) { ry = RYTHMES[k]; break; } }
      l.push({ id: 'bot' + i, nom: nom, race: race, sexe: f ? 'f' : 'h', cls: cls, total0: totaux[k0], debutant: deb[k0], rythme: ry, bruit: (rnd() - 0.5) * 70, phase: i,
        guilde: GUILDES[i % GUILDES.length].id, activite: 0.5 + rnd(), regularite: 0.55 + 0.4 * rnd() });
    }
    return l;
  }
  var _base = null, _courbes = {};
  /** Total du personnage `b` au jour `d` du monde (jours depuis la création du personnage du joueur) : produit de petits gains quotidiens tirés de (identifiant, jour). */
  function totalAuJour(b, d) {
    var c = _courbes[b.id] || (_courbes[b.id] = [b.total0]);
    while (c.length <= d) {
      var j = c.length, r = U.rng(U.hash('crois|' + b.id + '|' + j)), actif = r() < b.regularite, aleas = r(), t = c[j - 1];
      var gain = actif ? b.rythme.pts * Math.pow(t / 300, EXPOSANT) / (1 + Math.pow(t / FREIN, 2)) / b.regularite * (0.4 + 1.2 * aleas) * (b.debutant && j <= JOURS_DEBUTANT ? 0.15 : 1) : 0;
      c.push(t + gain);
    }
    return c[d];
  }
  /** Jour du monde : jours écoulés depuis la création du personnage actif (0 sans personnage). */
  function jourMonde() {
    var p = AG.perso(); if (!p || !p.cree) return 0;
    return Math.max(0, AG.numJour(AG.jour()) - AG.numJour(AG.jour(p.cree)));
  }

  /** Étage de tour d'un personnage de rang continu `ri` : le rang C ouvre l'étage 19, B le 29… (voir AG.tour.rangRequis : le rang est exigé 8 étages après le début de la section). */
  function etageDeRang(ri) { var r = Math.floor(ri), f = ri - r; return Math.max(1, Math.min(100, r < 1 ? 1 + Math.floor(f * 18) : 9 + 10 * r + Math.floor(f * 10))); }
  var _bots = null, _botsCle = '', _reels = [], _reelsMaj = 0;
  var So = AG.social = {
    GUILDES: GUILDES,
    /** Les combattants gérés par le jeu (48). Ils progressent de jour en jour, à des rythmes variés (certains stagnent, d'autres montent vite), de façon déterministe :
       leur état ne dépend que du jour du monde (jours depuis la création du personnage actif) et de la semaine. Caractéristiques, rang, points d'arène et étage de tour suivent. */
    bots: function () {
      var d = jourMonde(), sem = AG.semaine(), cle = d + '|' + sem;
      if (_bots && _botsCle === cle) return _bots;
      if (!_base) _base = baseBots();
      _bots = _base.map(function (o) {
        var total = totalAuJour(o, d), b = fabriquer(o, total), ri = rangContinu(total);
        b.points = Math.round(975 + ri * 165 + o.bruit + 15 * Math.sin(sem * 0.9 + o.phase));
        b.etage = etageDeRang(ri);
        b.guilde = o.guilde; b.activite = o.activite; b.rythme = o.rythme.nom; b.progres = Math.round(total - totalAuJour(o, Math.max(0, d - 7)));
        return b;
      });
      _botsCle = cle;
      return _bots;
    },
    /** Personnages gérés par le jeu dont le total est à moins de `marge` (0,25 = ±25 %) de celui du personnage. */
    rivaux: function (p, marge) {
      var t = R.total(p), m = marge == null ? 0.25 : marge;
      return So.bots().filter(function (b) { return Math.abs(b.total - t) <= m * Math.max(t, 30); });
    },
    /** Les autres vrais joueurs (lus dans la base partagée, au plus toutes les 60 s). */
    chargerReels: function (force) {
      if (S.nuage !== 'actif' || (!force && Date.now() - _reelsMaj < 60000)) return Promise.resolve(_reels);
      _reelsMaj = Date.now();
      return S.lister('arene', 300).then(function (docs) {
        _reels = docs.filter(function (d) { return d.id !== S.uid && d.nom && d.combattant && d.combattant.stats && AG.CLASSES[d.cls] && AG.RACES[d.race]; }).map(function (d) {
          var c = { nom: String(d.nom).slice(0, 14), cls: d.cls, stats: {}, competences: [], effets: [] };
          AG.STATS.forEach(function (k) { c.stats[k] = U.borner(Number(d.combattant.stats[k]) || 5, 1, 5000); });
          (d.combattant.competences || []).slice(0, 5).forEach(function (x) { if (x && AG.competences.liste[x.id]) c.competences.push({ id: x.id, niv: U.borner(x.niv | 0, 1, 20), mode: x.mode === 'timer' ? 'timer' : 'auto', prio: x.prio | 0, debut: Number(x.debut) || 0, intervalle: Number(x.intervalle) || 0 }); });
          (d.combattant.effets || []).slice(0, 12).forEach(function (x) { if (x && typeof x.id === 'string' && isFinite(x.val)) c.effets.push({ id: x.id, val: Number(x.val) }); });
          return { id: 'j_' + d.id, uid: d.id, nom: c.nom, race: d.race, sexe: d.sexe === 'h' ? 'h' : 'f', cls: d.cls, rang: U.borner(d.rang | 0, 0, 8), total: Number(d.total) || 30, combattant: c, puissance: R.puissanceDe(c), points: U.borner(Number(d.points) || 1000, 0, 9999), etage: d.etage | 0, guilde: d.guilde || null, contrib: d.contrib || null, boss: d.boss || null, dort: !!d.dort, reel: true };
        });
        return _reels;
      });
    },
    reels: function () { return _reels; },
    /** Tous les autres combattants connus. */
    tous: function () { return So.bots().concat(_reels); },
    trouver: function (id) { var l = So.tous(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; },
    /** Fiche du joueur au même format que les autres. */
    moi: function (p) {
      var c = R.combattant(p, { defense: true });
      return { id: 'moi', nom: p.nom, race: p.race, sexe: p.sexe, cls: p.cls, rang: p.rang, total: Math.floor(R.total(p)), combattant: c, puissance: R.puissanceDe(c), points: p.arene.points, etage: p.tour.max, guilde: AG.etat.guilde ? AG.etat.guilde.id : null, moi: true, reel: true };
    },
    dort: function (e) { if (e.moi) return !!AG.perso().repos; if (e.reel) return !!e.dort; return U.hash(e.id + Math.floor(AG.maintenant() / (3 * 3600000))) % 3 === 0; },
    /** Publie la fiche du personnage actif pour les autres joueurs (au plus toutes les 20 s). */
    _pub: 0,
    publier: function (force) {
      var p = AG.perso(); if (!p || S.nuage !== 'actif' || !AG.competences || !AG.combat || (!force && Date.now() - So._pub < 20000)) return;
      So._pub = Date.now(); var m, g = AG.etat.guilde;
      try { m = So.moi(p); } catch (e) { return; }
      S.publier('arene', { nom: m.nom, race: m.race, sexe: m.sexe, cls: m.cls, rang: m.rang, total: m.total, points: m.points, etage: m.etage, guilde: m.guilde, combattant: m.combattant, dort: !!p.repos,
        contrib: g ? { sem: g.sem, pts: g.pts } : null, boss: g ? { sem: g.sem, deg: g.bossDeg } : null, maj: Date.now() });
    },
    surConnexion: function () { if (!AG.competences || !AG.combat) return; So.chargerReels(true).then(function () { So.publier(true); }, function () {}); },

    // ---------- arène
    ligue: function (points) { var l = AG.LIGUES[0]; AG.LIGUES.forEach(function (x) { if (points >= x.min) l = x; }); return l; },
    saison: function () { return Math.floor(AG.semaine() / 4); },
    /** Millisecondes avant la fin de la saison (4 semaines). */
    finSaison: function () { return (((So.saison() + 1) * 4 - AG.semaine()) - So.avancementSemaine()) * 7 * 86400000; },
    /** Change de saison si besoin : remise à niveau partielle + récompense. Renvoie {ligue, or} ou null. */
    majSaison: function (p) {
      var s = So.saison(), a = p.arene;
      if (a.saison == null) { a.saison = s; return null; }
      if (a.saison === s) return null;
      var l = So.ligue(a.points), rang = AG.LIGUES.indexOf(l), or = 100 + 150 * rang * (rang + 1) / 2;
      a.saison = s; a.points = Math.round(1000 + (a.points - 1000) * 0.5); AG.etat.or += or; AG.sauver();
      return { ligue: l, or: or };
    },
    majJourArene: function (p) { var j = AG.jour(); if (p.arene.jour !== j) { p.arene.jour = j; p.arene.attaques = {}; } },
    attaquesRestantes: function (p, adv) { So.majJourArene(p); return MAX_PAR_JOUR - (p.arene.attaques[adv.id] || 0); },
    /** Un adversaire est « à la portée » du joueur quand sa puissance ne dépasse pas la sienne de plus de 6 %. */
    aPortee: function (p, e, maP) { return e.puissance <= (maP == null ? R.puissance(p) : maP) * 1.06; },
    /** Trois adversaires proches en points. `tour` fait varier la proposition. Toujours au moins un adversaire à la portée du joueur (s'il en existe parmi les 14 plus proches),
       et au moins deux pendant ses 30 premiers combats d'arène (il y en a toujours : huit débutants gérés par le jeu, voir baseBots). */
    adversaires: function (p, tour) {
      So.majJourArene(p);
      var moi = p.arene.points, l = So.tous().filter(function (e) { return So.attaquesRestantes(p, e) > 0; });
      l.sort(function (a, b) { return Math.abs(a.points - moi) - Math.abs(b.points - moi); });
      var proches = l.slice(0, 9), rnd = U.rng(U.hash(AG.jour() + p.id + (tour || 0)));
      var choix = U.melanger(proches, rnd).slice(0, 3), maP = R.puissance(p), debutant = (p.arene.nb | 0) < 30, besoin = debutant ? 2 : 1;
      var jouables = l.slice(0, 14).filter(function (e) { return So.aPortee(p, e, maP); });
      if (debutant && jouables.length < besoin) jouables = l.filter(function (e) { return So.aPortee(p, e, maP); }).slice(0, 6);
      var deja = choix.filter(function (e) { return So.aPortee(p, e, maP); }).length;
      for (var k = choix.length - 1; k >= 0 && deja < Math.min(besoin, jouables.length); k--) {
        if (So.aPortee(p, choix[k], maP)) continue;
        var autres = jouables.filter(function (e) { return choix.indexOf(e) < 0; }); if (!autres.length) break;
        choix[k] = autres[Math.floor(rnd() * autres.length)]; deja++;
      }
      return choix.sort(function (a, b) { return a.points - b.points; });
    },
    gainVictoire: function (moi, adv) { return U.borner(Math.round(16 + (adv - moi) / 25), 6, 30); },
    perteDefaite: function (moi, adv) { return U.borner(Math.round(12 - (adv - moi) / 30), 4, 20); },
    /** Règle une attaque du joueur (il est « a »). */
    finAttaque: function (p, adv, resultat, graine, cfgA) {
      var gagne = resultat.vainqueur === 'a', a = p.arene, delta = gagne ? So.gainVictoire(a.points, adv.points) : -So.perteDefaite(a.points, adv.points), or = gagne ? 15 + 6 * p.rang : 0;
      So.majJourArene(p); a.attaques[adv.id] = (a.attaques[adv.id] || 0) + 1;
      a.points = Math.max(0, a.points + delta); AG.etat.or += or; a.nb = (a.nb | 0) + 1;
      p.suivi.combats++; if (gagne) p.suivi.victoires++;
      a.journal.unshift({ t: AG.maintenant(), type: 'attaque', id: adv.id, nom: adv.nom, sprite: adv.race + '-' + adv.sexe, gagne: gagne, delta: delta, graine: graine, ca: cfgA || null, cb: adv.combattant });
      a.journal = a.journal.slice(0, 16);
      AG.quetes.signal(p, 'arene', 1); if (gagne && AG.objectifs) AG.objectifs.signal(p, 'arenev', 1);
      var cb = R.combos(resultat); if (cb && AG.objectifs) AG.objectifs.signal(p, 'combo', cb, true);
      R.contribuer(gagne ? 5 : 2); AG.sauver(); So.publier(true);
      if (adv.reel && adv.uid && S.nuage === 'actif') {
        var entree = { cible: adv.uid, nom: p.nom, gagne: gagne, graine: graine, t: Date.now(), points: a.points };
        So._journalPublic = (So._journalPublic || []).concat([entree]).slice(-30);
        S.publier('journal', { liste: So._journalPublic, maj: Date.now() });
      }
      return { gagne: gagne, delta: delta, or: or, points: a.points };
    },
    /** Attaques reçues pendant l'absence : des adversaires gérés par le jeu viennent tester la défense (une toutes les 4 h environ, 5 au plus). */
    rattraper: function (p) {
      var a = p.arene, maintenant = AG.maintenant(), pas = 4 * 3600000, nouveaux = [];
      if (!a.vuJusqua) { a.vuJusqua = maintenant; return nouveaux; }
      var debut = Math.max(a.vuJusqua, maintenant - 5 * pas), k0 = Math.floor(debut / pas) + 1, k1 = Math.floor(maintenant / pas);
      var def = R.combattant(p, { defense: true });
      for (var k = k0; k <= k1; k++) {
        var rnd = U.rng(U.hash(p.id + ':' + k)); if (rnd() < 0.3) continue;
        var cands = So.bots().slice().sort(function (x, y) { return Math.abs(x.points - a.points) - Math.abs(y.points - a.points); }).slice(0, 8), adv = cands[Math.floor(rnd() * cands.length)];
        var graine = U.hash('def' + p.id + k), res = AG.combat.simuler(adv.combattant, def, graine), tenu = res.vainqueur === 'b';
        var delta = tenu ? 4 : -Math.round(So.perteDefaite(a.points, adv.points) / 2);
        a.points = Math.max(0, a.points + delta);
        var e = { t: k * pas + Math.floor(rnd() * pas * 0.9), type: 'defense', id: adv.id, nom: adv.nom, sprite: adv.race + '-' + adv.sexe, gagne: tenu, delta: delta, graine: graine, ca: adv.combattant, cb: def };
        a.journal.unshift(e); nouveaux.push(e);
      }
      a.journal.sort(function (x, y) { return y.t - x.t; }); a.journal = a.journal.slice(0, 16); a.vuJusqua = maintenant;
      if (nouveaux.length) { AG.sauver(); So.publier(true); }
      return nouveaux;
    },
    /** Attaques reçues de vrais joueurs (lues dans leurs journaux publics). */
    rattraperReels: function (p) {
      if (S.nuage !== 'actif') return Promise.resolve([]);
      return S.lister('journal', 300).then(function (docs) {
        var a = p.arene, vu = a.vuReels || 0, nouveaux = [], plusRecent = vu;
        docs.forEach(function (d) {
          if (d.id === S.uid || !Array.isArray(d.liste)) { if (d.id === S.uid && Array.isArray(d.liste)) So._journalPublic = d.liste; return; }
          d.liste.forEach(function (x) {
            if (!x || x.cible !== S.uid || !(x.t > vu) || x.t > Date.now() + 60000) return;
            var tenu = !x.gagne, delta = tenu ? 4 : -Math.round(So.perteDefaite(a.points, Number(x.points) || a.points) / 2);
            a.points = Math.max(0, a.points + delta);
            var e = { t: x.t, type: 'defense', id: 'j_' + d.id, nom: String(x.nom || 'Un joueur').slice(0, 14), sprite: null, gagne: tenu, delta: delta, graine: x.graine >>> 0 };
            a.journal.unshift(e); nouveaux.push(e); if (x.t > plusRecent) plusRecent = x.t;
          });
        });
        if (nouveaux.length) { a.vuReels = plusRecent; a.journal.sort(function (x, y) { return y.t - x.t; }); a.journal = a.journal.slice(0, 16); AG.sauver(); So.publier(true); }
        return nouveaux;
      });
    },

    // ---------- guilde
    guilde: function () { var g = AG.etat.guilde; if (!g) return null; for (var i = 0; i < GUILDES.length; i++) if (GUILDES[i].id === g.id) return GUILDES[i]; return null; },
    majSemaineGuilde: function () {
      var g = AG.etat.guilde; if (!g) return null;
      var sem = AG.semaine(), j = AG.jour(), fin = null;
      if (g.sem !== sem) {
        if (g.sem != null) {
          var p = AG.perso(), prime = p ? So.verifierBoss(p, g.sem, 0.9999) : null;   // dernière chance de la prime du boss pour la semaine qui se termine
          fin = So.bilanSemaine(g); if (fin && prime) fin.prime = prime;
          if (fin) { g.dernierBilan = fin; g.dernierBilan.vu = false; }
        }
        g.sem = sem; g.pts = 0; g.bossDeg = 0; g.guerreV = 0; g.bossN = 0; g.bossPv = null; g.bossPrime = false;
      }
      if (g.jour !== j) { g.jour = j; g.bossFait = false; g.guerreFaits = 0; }
      return fin;
    },
    /** Bilan de la semaine passée s'il n'a pas encore été montré (ou null) ; le marque comme vu. */
    bilanAVoir: function () {
      var g = AG.etat.guilde, b = g && g.dernierBilan; if (!b || b.vu) return null;
      b.vu = true; return b;
    },
    /** Récompense de fin de semaine (boss + guerre). */
    bilanSemaine: function (g) {
      var niv = So.niveauGuilde(g.id), or = 60 * niv + Math.round(Math.min(600, g.bossDeg / 150)) + 40 * (g.guerreV || 0);
      if (g.pts <= 0 && !g.bossDeg && !g.guerreV) return null;
      AG.etat.or += or; return { or: or, boss: g.bossDeg, victoires: g.guerreV || 0, vaincu: !!g.bossPrime };
    },
    rejoindre: function (id) { AG.etat.guilde = { id: id, depuis: AG.maintenant(), total: 0, sem: AG.semaine(), pts: 0, bossDeg: 0, guerreV: 0, jour: AG.jour(), bossFait: false, guerreFaits: 0, bossN: 0, bossPv: null, bossPrime: false }; AG.sauver(); So.publier(true); },
    quitter: function () { AG.etat.guilde = null; AG.sauver(); So.publier(true); },
    contribuer: function (pts) { var g = AG.etat.guilde; if (!g) return; So.majSemaineGuilde(); g.pts += pts; g.total = (g.total || 0) + pts; },
    /** Niveau d'une guilde (1 à 8) : son ancienneté + l'apport du joueur s'il en est membre. */
    niveauGuilde: function (id) {
      var d = GUILDES.filter(function (x) { return x.id === id; })[0], g = AG.etat.guilde, n = d.base + ((AG.semaine() + U.hash(id)) % 2);
      if (g && g.id === id) n += Math.floor((g.total || 0) / 500);
      return U.borner(n, 1, 8);
    },
    bonusNiveau: function (n) { return { entrainement: Math.min(0.10, 0.0125 * n), repos: Math.min(0.10, 0.0125 * n), orTour: Math.min(0.15, 0.01875 * n) }; },
    bonus: function () { var g = AG.etat && AG.etat.guilde; return g ? So.bonusNiveau(So.niveauGuilde(g.id)) : { entrainement: 0, repos: 0, orTour: 0 }; },
    /** Avancement de la semaine, 0..1 (lundi 4 h → lundi 4 h). */
    avancementSemaine: function () { var t = AG.maintenant() - new Date().getTimezoneOffset() * 60000 - 4 * 3600000 + 3 * 86400000; return (t % (7 * 86400000)) / (7 * 86400000); },
    /** Membres d'une guilde avec leur activité de la semaine : [{e, pts, boss}] triés par points. `sem` et `av` (avancement 0..1) permettent de rejouer une semaine passée. */
    membres: function (id, sem, av) {
      if (av == null) av = So.avancementSemaine(); if (sem == null) sem = AG.semaine();
      var l = [];
      So.bots().forEach(function (b) { if (b.guilde === id) { var r = U.rng(U.hash(b.id + sem)); l.push({ e: b, pts: Math.round(b.activite * 220 * av * (0.7 + 0.6 * r())), boss: Math.round(b.puissance * 9 * Math.floor(av * 7 + r()) * (0.6 + 0.8 * r())) }); } });
      _reels.forEach(function (j) { if (j.guilde === id) l.push({ e: j, pts: (j.contrib && j.contrib.sem === sem) ? (j.contrib.pts | 0) : 0, boss: (j.boss && j.boss.sem === sem) ? (j.boss.deg | 0) : 0 }); });
      var g = AG.etat.guilde, p = AG.perso();
      if (g && g.id === id && p && g.sem === sem) l.push({ e: So.moi(p), pts: g.pts, boss: g.bossDeg });
      return l.sort(function (a, b) { return b.pts - a.pts; });
    },
    /** Combattant du boss de la semaine pour un personnage de rang `rang`. */
    _combattantBoss: function (sem, rang) {
      var d = BOSS[((sem % BOSS.length) + BOSS.length) % BOSS.length], pl = plage(rang), rnd = U.rng(U.hash('boss' + sem));
      var stats = repartition(d.cls, Math.round(pl[1] * 1.15), rnd), nb = rang >= 4 ? 5 : rang >= 2 ? 4 : 3;
      return { def: d, combattant: { nom: d.nom, cls: d.cls, stats: stats, effets: [], mods: { pv: 25, degats: 0.85 }, competences: AG.competences.configParDefaut(d.cls, nb).map(function (x) { return { id: x.id, niv: niveauComp(Math.round(pl[0])), mode: 'auto', prio: x.prio || 1 }; }) } };
    },
    /** Points de vie du boss de la semaine, fixés à la première consultation de la semaine : 88 % de ce que la guilde inflige en une semaine d'activité normale
       (les membres gérés par le jeu : 7 attaques de 9 fois leur puissance) plus ce que 7 attaques d'un personnage STANDARD du rang du joueur infligent
       (total au milieu du rang, même classe, compétences au niveau d'un personnage de ce total). Rien n'en dépend de l'équipement, des sorts ni des caractéristiques du moment
       du joueur : se déséquiper avant la première consultation ne change plus rien. Le chiffre est ensuite figé dans `bossPv`. */
    _standard: function (p) {
      var pl = plage(p.rang), total = Math.round((pl[0] + pl[1]) / 2);
      return fabriquer({ id: 'std_' + p.cls, nom: 'Standard', cls: p.cls, race: 'humain', sexe: 'h' }, total).combattant;
    },
    _pvBoss: function (p, g, sem) {
      if (g.bossPv > 0 && g.sem === sem) return g.bossPv;
      var bots = 0; So.bots().forEach(function (b) { if (b.guilde === g.id) bots += b.puissance * 9 * 7; });
      var bo = So._combattantBoss(sem, p.rang), res = AG.combat.simuler(So._standard(p), bo.combattant, U.hash('pvboss' + sem + p.cls + p.rang), { sansJournal: true });
      var pv = Math.round(0.88 * (bots + 7 * (res.a.degats || 0)) / 100) * 100;
      if (g.sem === sem) g.bossPv = pv;
      return pv;
    },
    /** Boss de la semaine pour la guilde du joueur. -> { nom, sprite, teinte, combattant, pvMax, degats, reste, vaincu, moi, place, fait, participations, prime } */
    boss: function (sem, av) {
      var g = AG.etat.guilde, p = AG.perso(); if (sem == null) sem = AG.semaine();
      var bd = So._combattantBoss(sem, p.rang), d = bd.def;
      var m = So.membres(g.id, sem, av), total = 0; m.forEach(function (x) { total += x.boss; });
      var pvMax = So._pvBoss(p, g, sem);
      var classement = m.slice().sort(function (a, b) { return b.boss - a.boss; }), place = 0; classement.forEach(function (x, i) { if (x.e.moi) place = i + 1; });
      return { nom: d.nom, sprite: d.sprite, teinte: d.teinte, combattant: bd.combattant, pvMax: pvMax, degats: Math.min(total, pvMax), reste: Math.max(0, 1 - total / pvMax), vaincu: total >= pvMax,
        moi: g.bossDeg, place: place, fait: !!g.bossFait, participations: g.bossN || 0, prime: So.primeBoss(p) };
    },
    /** Prime collective si le boss tombe (au moins 3 attaques du joueur dans la semaine) : de l'or et un objet d'Épique (Rare avant le rang B) au niveau de son étage. */
    primeBoss: function (p) {
      var rang = p.rang, q = rang >= 2 ? 2 : 1;
      return { or: Math.round(150 * Math.pow(1 + rang, 1.5) / 10) * 10, qualite: q, participations: 3 };
    },
    /** Verse la prime du boss si la guilde l'a vaincu et que le joueur a attaqué au moins trois fois dans la semaine (une seule fois par semaine).
       -> { or, objet } ou null. `sem` et `av` pour juger une semaine qui vient de se terminer. */
    verifierBoss: function (p, sem, av) {
      var g = AG.etat.guilde; if (!g || g.bossPrime || (g.bossN | 0) < 3 || g.sem !== (sem == null ? AG.semaine() : sem)) return null;
      var bo = So.boss(sem, av); if (!bo.vaincu) return null;
      var pr = bo.prime, objet = AG.objets.generer({ niv: Math.max(1, p.tour.max || 1), qualite: pr.qualite, graine: U.hash('primeboss|' + g.sem + '|' + p.id) });
      g.bossPrime = true; AG.etat.or += pr.or; AG.etat.coffre.push(objet); AG.sauver();
      if (AG.objectifs) AG.objectifs.signal(p, 'bossvaincu', 1);
      return { or: pr.or, objet: objet };
    },
    finBoss: function (p, resultat) {
      var g = AG.etat.guilde, deg = Math.round(resultat.a.degats || 0);
      So.majSemaineGuilde(); g.bossFait = true; g.bossDeg += deg; g.bossN = (g.bossN || 0) + 1; So.contribuer(15); AG.quetes.signal(p, 'boss', 1);
      var cb = R.combos(resultat); if (cb && AG.objectifs) AG.objectifs.signal(p, 'combo', cb, true);
      var prime = So.verifierBoss(p); AG.sauver(); So.publier(true);
      return { degats: deg, total: g.bossDeg, prime: prime, vaincu: So.boss().vaincu };
    },
    /** Guerre de la semaine : guilde adverse, score des deux camps, adversaires du jour. */
    guerre: function () {
      var g = AG.etat.guilde, sem = AG.semaine(), autres = GUILDES.filter(function (x) { return x.id !== g.id; }), adv = autres[((sem + U.hash(g.id)) % autres.length + autres.length) % autres.length];
      var av = So.avancementSemaine(), r = U.rng(U.hash('guerre' + sem + g.id));
      var nous = Math.round(26 * av * (0.8 + 0.4 * r())) + (g.guerreV || 0), eux = Math.round(26 * av * (0.8 + 0.4 * r()));
      var p = AG.perso(), cibles = So.bots().filter(function (b) { return b.guilde === adv.id; }).sort(function (x, y) { return Math.abs(x.puissance - R.puissance(p)) - Math.abs(y.puissance - R.puissance(p)); }).slice(0, 5);
      var rj = U.rng(U.hash('gj' + AG.jour() + g.id));
      return { adversaire: adv, nous: nous, eux: eux, restants: ESSAIS_GUERRE - (g.guerreFaits || 0), cibles: U.melanger(cibles, rj).slice(0, 3) };
    },
    finGuerre: function (p, resultat) {
      var g = AG.etat.guilde, gagne = resultat.vainqueur === 'a';
      So.majSemaineGuilde(); g.guerreFaits = (g.guerreFaits || 0) + 1; if (gagne) g.guerreV = (g.guerreV || 0) + 1;
      So.contribuer(gagne ? 10 : 4); AG.sauver(); So.publier(true);
      return { gagne: gagne };
    },

    // ---------- classements et amis
    /** type : 'rang' | 'arene' | 'tour' | 'guildes' ; portee : 'monde' | 'amis' | 'guilde'. */
    classement: function (type, portee) {
      var p = AG.perso(), moi = So.moi(p);
      if (type === 'guildes') {
        return GUILDES.map(function (d) { var m = So.membres(d.id), pts = 0; m.forEach(function (x) { pts += x.pts; }); return { guilde: d, niveau: So.niveauGuilde(d.id), pts: pts, membres: m.length, moi: !!(AG.etat.guilde && AG.etat.guilde.id === d.id) }; })
          .sort(function (a, b) { return b.niveau - a.niveau || b.pts - a.pts; });
      }
      var l = So.tous().concat([moi]);
      if (portee === 'amis') l = l.filter(function (e) { return e.moi || AG.etat.amis.indexOf(e.id) >= 0; });
      if (portee === 'guilde') l = l.filter(function (e) { return moi.guilde && e.guilde === moi.guilde; });
      var cle = type === 'arene' ? function (e) { return e.points; } : type === 'tour' ? function (e) { return e.etage; } : function (e) { return e.rang * 100000 + e.total; };
      return l.sort(function (a, b) { return cle(b) - cle(a); });
    },
    estAmi: function (id) { return AG.etat.amis.indexOf(id) >= 0; },
    /** Cherche un combattant par son nom (insensible à la casse et aux accents). */
    chercher: function (nom) {
      var n = String(nom || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (!n) return [];
      return So.tous().filter(function (e) { return e.nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(n) === 0; }).slice(0, 8);
    },
    ajouterAmi: function (id) { if (!So.estAmi(id) && AG.etat.amis.length < 50) { AG.etat.amis.push(id); AG.sauver(); } },
    retirerAmi: function (id) { var i = AG.etat.amis.indexOf(id); if (i >= 0) { AG.etat.amis.splice(i, 1); AG.sauver(); } }
  };
})();
