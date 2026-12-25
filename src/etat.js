/* Aguerri — état du jeu, règles (énergie, repos, entraînement, rangs, tour, quêtes) et sauvegarde. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;

  // ---------- constantes
  AG.version = '1.0';
  AG.STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];
  AG.NOMS_STAT = { force: 'Force', precision: 'Précision', intelligence: 'Intelligence', reflexes: 'Réflexes', endurance: 'Endurance', memoire: 'Mémoire' };
  AG.EFFET_STAT = { force: 'Dégâts physiques', precision: 'Chances de toucher, coups critiques', intelligence: 'Dégâts magiques, puissance des soins', reflexes: 'Esquive, vitesse d\'attaque', endurance: 'Points de vie, résistance', memoire: 'Mana, temps de recharge' };
  AG.RANGS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+'];
  /** Total de caractéristiques qui ouvre l'épreuve du rang i. */
  AG.SEUILS_RANG = [0, 90, 180, 330, 530, 780, 1080, 1430, 1830];
  /** Niveau à atteindre dans chacun des trois mini-jeux de l'épreuve du rang i. */
  AG.NIVEAU_EPREUVE = [0, 5, 6, 7, 8, 9, 10, 12, 13];
  AG.RACES = {
    humain: { nom: 'Humain', f: 'Humaine', bonus: 'intelligence', desc: 'Tenace, inventif, à l\'aise partout.' },
    elfe: { nom: 'Elfe', f: 'Elfe', bonus: 'precision', desc: 'Élancé, l\'œil sûr et le geste léger.' },
    nain: { nom: 'Nain', f: 'Naine', bonus: 'endurance', desc: 'Trapu, dur au mal, jamais pressé.' },
    orc: { nom: 'Orc', f: 'Orque', bonus: 'reflexes', desc: 'Massif et vif, né pour la mêlée.' },
    minotaure: { nom: 'Minotaure', f: 'Minotaure', bonus: 'force', desc: 'Le plus grand, une force de bélier.' },
    revenant: { nom: 'Revenant', f: 'Revenante', bonus: 'memoire', desc: 'Revenu des morts, il n\'oublie rien.' }
  };
  AG.ORDRE_RACES = ['humain', 'elfe', 'nain', 'orc', 'minotaure', 'revenant'];
  AG.CLASSES = {
    guerrier: { nom: 'Guerrier', f: 'Guerrière', stats: ['force', 'endurance'], style: 'Mêlée robuste, encaisse et use l\'adversaire.' },
    assassin: { nom: 'Assassin', f: 'Assassin', stats: ['force', 'reflexes'], style: 'Dégâts en rafale, esquive, fragile.' },
    archer: { nom: 'Archer', f: 'Archère', stats: ['precision', 'reflexes'], style: 'Distance, critiques, attaques rapides.' },
    barde: { nom: 'Barde', f: 'Barde', stats: ['precision', 'memoire'], style: 'Bonus et malus, prépare les combos.' },
    mage: { nom: 'Mage', f: 'Mage', stats: ['intelligence', 'memoire'], style: 'Gros sorts à long temps de recharge.' },
    paladin: { nom: 'Paladin', f: 'Paladin', stats: ['intelligence', 'endurance'], style: 'Soins et boucliers, combats longs.' }
  };
  AG.ORDRE_CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'];
  AG.ENERGIE_MAX = 100; AG.COUT_SEANCE = 10; AG.COUT_COMBAT = 5; AG.MAX_PERSOS = 3;
  AG.PARTS_JOUR = [1, 0.5, 0.25, 0.1, 0.01];
  /** Jours de jeu minimum entre deux accueils de retour après une absence. */
  AG.ACCUEIL_INTERVALLE = 30;
  /** Programme du jour : chaque jour deux programmes de nature différente sont proposés (on en suit un, avant la première séance).
     etude : une caractéristique à l'honneur, ses séances rapportent ×1,5 (le programme ne retire rien aux autres) ;
     combat : l'or gagné dans la tour est multiplié par 1,5 (premières victoires et rejeux) ;
     repos : l'énergie éveillée remonte deux fois plus vite (6 par heure) et jusqu'à 60 au lieu de 40.
     `honneur` est le facteur du jour d'étude ; `fatigue` (1) n'est plus utilisé : aucune caractéristique n'est pénalisée. */
  AG.PROGRAMME = { honneur: 1.5, fatigue: 1, etude: 1.5, combat: 1.5, repos: { fois: 2, plafond: 60 } };
  AG.TYPES_PROGRAMME = { etude: 'Jour d\'étude', combat: 'Jour de combat', repos: 'Jour de repos' };
  /** Énergie qui remonte hors sommeil (par heure), jusqu'au plafond ; au-delà, seul le repos au lit remplit. */
  AG.REGEN = { parHeure: 3, plafond: 40 };
  /** Repos au lit : énergie rendue selon les heures dormies (index = heures, 0 à 8) ; le rendement par heure croît avec la durée (5 pour une heure, 12,5 pour une nuit de 8 h).
     « Bien reposé » (bonus d'entraînement 5 % par heure, 40 % au plus) n'est accordé qu'à partir de `min` heures, une seule fois par jour de jeu. */
  AG.REPOS = { energie: [0, 5, 12, 20, 30, 42, 56, 75, 100], bien: { min: 4, parHeure: 0.05, max: 0.4 } };
  /** Échecs d'épreuve de rang après lesquels le niveau exigé baisse d'un cran (cumulatif, quatre crans : -1, -2, -3, -4 ; plancher 4 ; remis à zéro à la réussite). */
  AG.EPREUVE_AIDE = [1, 2, 4, 6];
  /** Reliques (puits d'or de haut rang) : chacune donne +1,5 % à toutes les caractéristiques effectives ; l'une après l'autre, à partir du rang S. */
  AG.RELIQUES = [
    { nom: 'Sceau des Veilleurs', prix: 20000, rang: 4, pct: 0.015 }, { nom: 'Couronne de cendre', prix: 50000, rang: 5, pct: 0.015 },
    { nom: 'Étendard du Premier Roi', prix: 110000, rang: 6, pct: 0.015 }, { nom: 'Cœur de la Tour', prix: 220000, rang: 7, pct: 0.015 },
    { nom: 'Œil des Âges', prix: 400000, rang: 8, pct: 0.015 }
  ];
  /** Horloge : un recul de l'heure gèle le jeu jusqu'au rattrapage ; au-delà de `pardon` de retard, l'écart est ramené à `pardon` au plus (une fois par `intervalle`),
     et jamais au-delà de `plafond`. */
  AG.HORLOGE = { pardon: 7 * 86400000, intervalle: 30 * 86400000, plafond: 30 * 86400000 };
  /** Récompense des étages déjà vaincus : part de la première victoire, qui décroît à chaque rejeu du même étage dans la journée ; l'étage du jour est bonifié. */
  AG.REJEU = { base: 0.25, decroit: [1, 0.6, 0.35, 0.2, 0.1], plancher: 0.05, jour: 3, fois: 3 };
  AG.LIGUES = [{ nom: 'Bronze', min: 0 }, { nom: 'Argent', min: 1100 }, { nom: 'Or', min: 1300 }, { nom: 'Platine', min: 1550 }, { nom: 'Diamant', min: 1850 }, { nom: 'Légende', min: 2200 }];

  // ---------- temps
  /** Horloge du jeu : ne recule jamais. Remonter l'heure de l'appareil ne redonne ni repos, ni énergie, ni parts du jour, ni quêtes :
     le jeu garde la dernière heure vue (`vu`) et reste figé jusqu'à ce que l'horloge la rattrape. Avancer l'heure ne fait donc rien gagner de plus qu'attendre ce temps,
     puisqu'il faut ensuite attendre le même temps avant de pouvoir rejouer.
     Pour qu'un joueur honnête ne reste jamais bloqué (appareil resté très en avance, puis corrigé) : si le retard dépasse AG.HORLOGE.pardon (7 jours), le jeu décale son heure
     d'un nombre entier de jours (`dec`) de façon à ne plus attendre que 6 à 7 jours ; ce pardon ne sert qu'une fois par AG.HORLOGE.intervalle (30 jours), et le blocage ne dépasse
     jamais AG.HORLOGE.plafond (30 jours). Le pardon ne rend aucune progression : l'heure du jeu ne recule jamais. `h` : l'objet qui porte `vu`, `dec` et `pardon` (l'état). */
  AG.horloge = function (h, n) {
    if (!h || typeof h !== 'object' || !isFinite(n)) return n;
    var J = 86400000, H = AG.HORLOGE, dec = typeof h.dec === 'number' && isFinite(h.dec) && h.dec > 0 ? h.dec : 0;
    var vu = typeof h.vu === 'number' && isFinite(h.vu) ? h.vu : 0, g = n + dec;
    if (g >= vu) { h.vu = g; return g; }
    var retard = vu - g, libre = !(typeof h.pardon === 'number') || vu - h.pardon >= H.intervalle, coupe = 0;
    if (retard > H.pardon && libre) { coupe = Math.ceil((retard - H.pardon) / J) * J; h.pardon = vu; }
    else if (retard > H.plafond) coupe = Math.ceil((retard - H.plafond) / J) * J;
    if (coupe > 0) {
      h.dec = dec + coupe; g = n + h.dec;
      if (g >= vu) { h.vu = g; return g; }
    }
    return vu;
  };
  AG.maintenant = function () { return AG.horloge(AG.etat, Date.now()); };
  /** Jour de jeu (remise à zéro à 4 h du matin, heure locale) : '2026-11-13'. */
  AG.jour = function (ts) {
    var d = new Date((ts || AG.maintenant()) - 4 * 3600000);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  };
  /** Semaine de jeu (lundi 4 h) : entier croissant. */
  AG.semaine = function (ts) { var t = (ts || AG.maintenant()) - new Date().getTimezoneOffset() * 60000 - 4 * 3600000 + 3 * 86400000; return Math.floor(t / (7 * 86400000)); };
  /** Millisecondes avant la prochaine remise à zéro quotidienne (4 h). */
  AG.avantMinuit = function () { var n = AG.maintenant(), d = new Date(n); var c = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 4, 0, 0, 0).getTime(); if (c <= n) c += 86400000; return c - n; };
  /** Numéro du jour de jeu (entier croissant) à partir de la chaîne AG.jour(). */
  AG.numJour = function (j) { var m = /^(\d+)-(\d+)-(\d+)$/.exec(j || AG.jour()); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : 0; };

  // ---------- état
  AG.etat = null;
  AG.nouvelEtat = function () {
    return { v: 1, maj: 0, or: 100, coffre: [], persos: [], actif: null, amis: [], guilde: null, boutique: null, reglages: { son: true }, graine: U.graine(), guide: { etape: 0 }, fragV: 2 };
  };
  /** Personnage actif (ou null). */
  AG.perso = function () {
    var e = AG.etat; if (!e) return null;
    for (var i = 0; i < e.persos.length; i++) if (e.persos[i].id === e.actif) return e.persos[i];
    return e.persos[0] || null;
  };
  /** Identifiant d'image d'un personnage : 'orc-h'. */
  AG.sprite = function (p) { return p.race + '-' + p.sexe; };
  /** « Guerrière humaine », « Mage revenant ». */
  AG.titrePerso = function (p) {
    var c = AG.CLASSES[p.cls], r = AG.RACES[p.race], f = p.sexe === 'f';
    return (f ? c.f : c.nom) + ' ' + (f ? r.f : r.nom).toLowerCase();
  };

  var R = AG.regles = {};

  R.creerPerso = function (o) {
    var stats = {}, n = {};
    AG.STATS.forEach(function (s) { stats[s] = 5; n[s] = 0; });
    var p = {
      id: 'p_' + U.id(), nom: o.nom, race: o.race, sexe: o.sexe, cls: o.cls, rang: 0, cree: AG.maintenant(),
      stats: stats, energie: AG.ENERGIE_MAX, repos: null, bonusRepos: null,
      entr: { jour: AG.jour(), n: n },
      equip: { arme: null, casque: null, armure: null, gants: null, bottes: null, anneau: null, amulette: null },
      comps: { niv: {}, equipees: [], defense: null },
      tour: { max: 0 },
      arene: { points: 1000, journal: [], jour: '', attaques: {}, vuJusqua: 0 },
      epreuve: { bloquee: false, tiers: null },
      quetes: { jour: '', liste: [] },
      suivi: { seances: 0, combats: 0, victoires: 0 }
    };
    p.comps.equipees = R.configDefaut(p);
    lierEnergie(p); p.energieT = AG.maintenant();
    AG.etat.persos.push(p); AG.etat.actif = p.id;
    return p;
  };

  // ---------- caractéristiques
  R.total = function (p) { var t = 0; AG.STATS.forEach(function (s) { t += p.stats[s]; }); return t; };
  R.objetsPortes = function (p) { var l = []; for (var k in p.equip) if (p.equip[k]) l.push(p.equip[k]); return l; };
  /** Caractéristiques effectives (équipement et reliques compris) + effets d'équipement. `bonus` = points ajoutés aux caractéristiques de base (équipement + reliques),
     `reliques` = la part des reliques seule, `pctReliques` = leur bonus en fraction (0,015 par relique). */
  R.statsEff = function (p) {
    var c = AG.objets ? AG.objets.cumul(R.objetsPortes(p)) : { bonus: {}, effets: [] }, s = {}, bonus = {}, rel = {}, pct = R.bonusReliques(p);
    AG.STATS.forEach(function (k) {
      var b = p.stats[k] + (c.bonus[k] || 0), r = pct ? Math.round(b * pct * 100) / 100 : 0;
      rel[k] = r; bonus[k] = (c.bonus[k] || 0) + r; s[k] = p.stats[k] + bonus[k];
    });
    return { stats: s, effets: c.effets || [], bonus: bonus, reliques: rel, pctReliques: pct };
  };
  // ---------- reliques : puits d'or de prestige, utile et borné (cinq, +1,5 % chacune, l'une après l'autre)
  /** Nombre de reliques du personnage (0 à AG.RELIQUES.length). */
  R.nbReliques = function (p) { var n = p && Number(p.reliques); return n > 0 ? Math.min(AG.RELIQUES.length, Math.floor(n)) : 0; };
  /** Bonus total des reliques, en fraction des caractéristiques. */
  R.bonusReliques = function (p) { var t = 0, n = R.nbReliques(p); for (var i = 0; i < n; i++) t += AG.RELIQUES[i].pct; return Math.round(t * 1000) / 1000; };
  /** La prochaine relique : { index, nom, prix, rang, pct, ok, raison } ou null quand toutes sont acquises. */
  R.relique = function (p) {
    var n = R.nbReliques(p), d = AG.RELIQUES[n]; if (!d) return null;
    var raison = p.rang < d.rang ? 'Rang ' + AG.RANGS[d.rang] + ' requis' : AG.etat.or < d.prix ? 'Il te manque ' + U.fmt(d.prix - AG.etat.or) + ' pièces d\'or' : '';
    return { index: n, nom: d.nom, prix: d.prix, rang: d.rang, pct: d.pct, ok: !raison, raison: raison };
  };
  /** Achète la prochaine relique. -> { ok, raison, nom, prix } */
  R.acheterRelique = function (p) {
    var r = R.relique(p); if (!r) return { ok: false, raison: 'Toutes les reliques sont acquises.' };
    if (!r.ok) return { ok: false, raison: r.raison };
    AG.etat.or -= r.prix; p.reliques = r.index + 1; AG.sauver();
    return { ok: true, raison: '', nom: r.nom, prix: r.prix };
  };
  /** Nombre de compétences équipables : 3 au rang D, 4 au rang B, 5 au rang S. */
  R.emplacements = function (p) { return p.rang >= 4 ? 5 : p.rang >= 2 ? 4 : 3; };
  /** Définitions des compétences connues du personnage (3 au départ, +1 par boss des étages 10 à 90 : 12 à l'étage 90). */
  R.connues = function (p) {
    var l = AG.competences.deClasse(p.cls), n = 3 + Math.min(l.length - 3, Math.floor((p.tour.max || 0) / 10));
    return l.slice(0, n);
  };
  R.nivComp = function (p, id) { return p.comps.niv[id] || 1; };
  R.configDefaut = function (p) {
    if (!AG.competences) return [];
    var connues = {}; R.connues(p).forEach(function (d) { connues[d.id] = 1; });
    var c = AG.competences.configParDefaut(p.cls, R.emplacements(p)).filter(function (x) { return connues[x.id]; });
    return c.map(function (x) { return { id: x.id, mode: x.mode || 'auto', prio: x.prio || 1, debut: x.debut || 0, intervalle: x.intervalle || 0 }; });
  };
  /** Nettoie la liste équipée (compétences inconnues, trop nombreuses). */
  R.validerComps = function (p, liste) {
    var connues = {}; R.connues(p).forEach(function (d) { connues[d.id] = 1; });
    var vus = {}, out = [];
    (liste || []).forEach(function (x) { if (connues[x.id] && !vus[x.id] && out.length < R.emplacements(p)) { vus[x.id] = 1; out.push(x); } });
    return out;
  };
  // ---------- réglages nommés (presets) : p.comps.presets = [{nom, liste|null}], p.comps.actif = indice chargé, p.comps.usage = {tour, attaque, defense}
  R.NB_PRESETS = 6;
  R.USAGES = { tour: 'Tour', attaque: 'Arène : attaque', defense: 'Arène : défense' };
  function copieListe(l) { return (l || []).map(function (x) { var o = { id: x.id, mode: x.mode || 'auto', prio: x.prio || 1, debut: x.debut || 0, intervalle: x.intervalle || 0 }; if (x.cond && x.cond.t) o.cond = { t: x.cond.t, v: x.cond.v == null ? null : x.cond.v }; return o; }); }
  R.copieListe = copieListe;
  /** Les emplacements de réglages (toujours R.NB_PRESETS) ; crée ce qui manque. */
  R.presets = function (p) {
    var c = p.comps, i;
    if (!Array.isArray(c.presets)) c.presets = [];
    for (i = 0; i < R.NB_PRESETS; i++) {
      if (!c.presets[i] || typeof c.presets[i] !== 'object') c.presets[i] = { nom: 'Réglage ' + (i + 1), liste: null };
      if (typeof c.presets[i].nom !== 'string' || !c.presets[i].nom) c.presets[i].nom = 'Réglage ' + (i + 1);
      if (c.presets[i].liste != null && !Array.isArray(c.presets[i].liste)) c.presets[i].liste = null;
    }
    c.presets.length = R.NB_PRESETS;
    if (!c.usage || typeof c.usage !== 'object') c.usage = {};
    if (typeof c.actif !== 'number' || c.actif < 0 || c.actif >= R.NB_PRESETS) c.actif = -1;
    return c.presets;
  };
  /** Range le réglage en cours dans l'emplacement i (et le charge comme réglage actif). */
  R.rangerPreset = function (p, i, nom) {
    var L = R.presets(p); if (!L[i]) return false;
    L[i].liste = copieListe(R.validerComps(p, p.comps.equipees)); if (nom) L[i].nom = String(nom).slice(0, 18);
    p.comps.actif = i; R.syncUsages(p, i); AG.sauver(); return true;
  };
  /** Charge l'emplacement i comme réglage en cours (en un geste). Faux si l'emplacement est vide. */
  R.chargerPreset = function (p, i) {
    var L = R.presets(p); if (!L[i] || !L[i].liste) return false;
    p.comps.equipees = copieListe(R.validerComps(p, L[i].liste)); p.comps.actif = i; AG.sauver(); return true;
  };
  /** À appeler après toute modification du réglage en cours : le réglage chargé reste à jour (c'est un profil vivant). */
  R.majPreset = function (p) {
    var L = R.presets(p), i = p.comps.actif;
    if (i >= 0 && L[i]) { L[i].liste = copieListe(R.validerComps(p, p.comps.equipees)); R.syncUsages(p, i); }
  };
  R.syncUsages = function (p, i) {
    var L = R.presets(p);
    if (p.comps.usage.defense === i && L[i] && L[i].liste) p.comps.defense = copieListe(R.validerComps(p, L[i].liste));
  };
  /** Désigne l'emplacement i pour un usage ('tour', 'attaque', 'defense') ; i = -1 retire la désignation. */
  R.designer = function (p, usage, i) {
    var L = R.presets(p); if (!R.USAGES[usage]) return false;
    if (i < 0) { delete p.comps.usage[usage]; if (usage === 'defense') p.comps.defense = null; AG.sauver(); return true; }
    if (!L[i] || !L[i].liste) return false;
    p.comps.usage[usage] = i; if (usage === 'defense') p.comps.defense = copieListe(R.validerComps(p, L[i].liste));
    AG.sauver(); return true;
  };
  R.usageDe = function (p, usage) { R.presets(p); var i = p.comps.usage[usage]; return typeof i === 'number' && p.comps.presets[i] && p.comps.presets[i].liste ? i : -1; };
  /** Usage déduit de l'écran courant quand l'appelant ne le précise pas. */
  function usageCourant() {
    var e = AG.ecranCourant ? AG.ecranCourant() : null;
    return e === 'tour' || e === 'profondeurs' ? 'tour' : (e === 'arene' || e === 'guilde' || e === 'amis' || e === 'classements') ? 'attaque' : null;
  }
  /** Adopte un réglage proposé (liste du moteur) : le range là où il sert (réglage désigné pour l'usage, sinon réglage en cours). */
  R.adopterReglage = function (p, comps, usage) {
    var liste = copieListe(R.validerComps(p, (comps || []).map(function (c) { return { id: c.id, mode: c.mode, prio: c.prio, debut: c.debut, intervalle: c.intervalle, cond: c.cond }; }))), i = usage ? R.usageDe(p, usage) : -1;
    if (!liste.length) return false;
    if (i >= 0) { p.comps.presets[i].liste = liste; if (p.comps.actif === i) p.comps.equipees = copieListe(liste); R.syncUsages(p, i); }
    else { p.comps.equipees = liste; R.majPreset(p); }
    AG.sauver(); return true;
  };
  /** Combattant prêt pour AG.combat.simuler. options.defense : réglage de défense s'il existe ; options.usage ('tour', 'attaque') ou l'écran courant : réglage désigné pour cet usage. */
  R.combattant = function (p, options) {
    var e = R.statsEff(p), usage = options && options.usage || (options && options.defense ? 'defense' : usageCourant()), liste = p.comps.equipees, i;
    if (usage === 'defense') { if (p.comps.defense) liste = p.comps.defense; }
    else if (usage && (i = R.usageDe(p, usage)) >= 0) liste = p.comps.presets[i].liste;
    liste = R.validerComps(p, liste);
    return {
      nom: p.nom, cls: p.cls, stats: e.stats, effets: e.effets,
      competences: liste.map(function (x) { var o = { id: x.id, niv: R.nivComp(p, x.id), mode: x.mode, prio: x.prio, debut: x.debut, intervalle: x.intervalle }; if (x.cond) o.cond = x.cond; return o; })
    };
  };
  /** Puissance d'un combattant, niveaux de compétence 11 à 20 compris : le moteur plafonne la puissance au niveau 10 de chaque sort ; chaque niveau au-delà (cinq sorts au plus)
     ajoute 0,14 % (tous les sorts au niveau 20 : +7 %, soit l'effet mesuré en combat de dix niveaux de maîtrise). */
  R.puissanceDe = function (c) {
    if (!AG.combat) return 1;
    var base = AG.combat.puissance(c), s = 0, l = (c && c.competences) || [];
    for (var i = 0; i < l.length && i < 5; i++) s += Math.max(0, Math.min(20, Math.floor(Number(l[i] && l[i].niv) || 0)) - 10);
    return Math.max(1, Math.round(base * (1 + 0.0014 * s)));
  };
  R.puissance = function (p) { return AG.combat ? R.puissanceDe(R.combattant(p)) : Math.round(R.total(p)); };

  // ---------- énergie et repos
  /** Début (heure du jeu) du jour de jeu qui contient t : la remise à zéro de 4 h, heure locale. */
  function jourDebut(t) { var d = new Date(t); var c = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 4, 0, 0, 0).getTime(); return c > t ? c - 86400000 : c; }
  /** Régénération éveillée du personnage aujourd'hui : { parHeure, plafond } (le programme « jour de repos » la double et relève le plafond). */
  R.regen = function (p) {
    var g = AG.REGEN, pg = p && AG.etat ? R.programme(p) : null;
    return pg && pg.type === 'repos' ? { parHeure: g.parHeure * AG.PROGRAMME.repos.fois, plafond: AG.PROGRAMME.repos.plafond } : { parHeure: g.parHeure, plafond: g.plafond };
  };
  /** `p.energie` se lit et s'écrit comme un nombre, toujours entre 0 et AG.ENERGIE_MAX, mais se met à jour tout seul : hors sommeil, elle remonte de AG.REGEN.parHeure par heure
     jusqu'à AG.REGEN.plafond (un retour dans la journée vaut donc la peine) ; seul le repos au lit va plus haut (jusqu'à 100, voir AG.REPOS).
     Le calcul part de `p.energieT` (heure de la dernière mise à jour, jamais en arrière : voir AG.horloge). Le programme « jour de repos » ne compte que pour le temps écoulé depuis le début du jour de jeu. */
  function lierEnergie(p) {
    var d = Object.getOwnPropertyDescriptor(p, 'energie');
    if (d && d.get) return p;
    var base = typeof p.energie === 'number' && isFinite(p.energie) ? U.borner(p.energie, 0, AG.ENERGIE_MAX) : AG.ENERGIE_MAX;
    Object.defineProperty(p, 'energie', {
      enumerable: true, configurable: true,
      get: function () {
        if (!p.repos) {
          var t = AG.maintenant();
          if (typeof p.energieT !== 'number' || !isFinite(p.energieT)) p.energieT = t;
          else if (t > p.energieT) {
            var g = AG.REGEN, r = R.regen(p), j0 = jourDebut(t), h0 = Math.max(0, Math.min(t, j0) - p.energieT) / 3600000, h1 = (t - Math.max(p.energieT, j0)) / 3600000;
            if (base < g.plafond) base = Math.min(g.plafond, base + h0 * g.parHeure);
            if (base < r.plafond) base = Math.min(r.plafond, base + h1 * r.parHeure);
            base = U.borner(base, 0, AG.ENERGIE_MAX);
            p.energieT = t;
          }
        }
        return base;
      },
      set: function (v) { v = Number(v); base = isFinite(v) ? U.borner(v, 0, AG.ENERGIE_MAX) : 0; p.energieT = AG.maintenant(); }
    });
    return p;
  }
  R.dort = function (p) { return !!p.repos; };
  /** État du repos : {enCours, fini, reste (ms), ecoule (ms), heures}. `ecoule` reste entre 0 et la durée choisie, quelle que soit l'horloge. */
  R.etatRepos = function (p) {
    R.visite(p);
    if (!p.repos) return { enCours: false };
    var heures = U.borner(Number(p.repos.heures) || 1, 1, 8), total = heures * 3600000, ecoule = U.borner(AG.maintenant() - (Number(p.repos.debut) || 0), 0, total);
    return { enCours: true, fini: ecoule >= total, reste: total - ecoule, ecoule: ecoule, heures: heures };
  };
  R.coucher = function (p, heures) { R.visite(p); var e = p.energie; p.energie = e; p.repos = { debut: AG.maintenant(), heures: U.borner(Math.round(heures), 1, 8) }; AG.sauver(); };
  /** Énergie rendue par h heures de repos (entier de 0 à 8) : 5, 12, 20, 30, 42, 56, 75, 100. */
  R.energieRepos = function (h) { h = Math.floor(Number(h)); return AG.REPOS.energie[isFinite(h) ? U.borner(h, 0, 8) : 0]; };
  /** Le bonus « Bien reposé » d'un repos complet de h heures (sans la guilde) : 0 sous AG.REPOS.bien.min heures. */
  R.bonusBienRepose = function (h) { var b = AG.REPOS.bien; return h >= b.min ? Math.min(b.max, b.parHeure * h) : 0; };
  /** Bonus « Bien reposé » déjà accordé aujourd'hui (un seul par jour de jeu) ? */
  R.bienReposeDejaPris = function (p) { return !!p && p.reposBonusJour === AG.jour(); };
  /** Aperçu de ce que rapporte un repos de h heures : { energie (à l'arrivée), gain, bonus (0 sous 4 h ou si déjà pris aujourd'hui), bonusBrut, dejaPris }. */
  R.apercuRepos = function (p, h) {
    var bg = R.bonusGuilde(), gain = R.energieRepos(h), brut = R.bonusBienRepose(h) * (1 + bg.repos), deja = R.bienReposeDejaPris(p);
    return { energie: Math.min(AG.ENERGIE_MAX, p.energie + gain), gain: gain, bonus: deja ? 0 : brut, bonusBrut: brut, dejaPris: deja && brut > 0 };
  };
  /** Réveille le personnage. Repos complet : énergie + bonus « Bien reposé » (à partir de 4 h, une fois par jour). Réveil anticipé : énergie des heures complètes, pas de bonus.
     Les heures prises en compte restent entre 0 et la durée choisie, l'énergie entre 0 et 100, quelle que soit l'horloge. */
  R.reveiller = function (p) {
    var r = R.etatRepos(p); if (!r.enCours) return null;
    var heures = U.borner(r.fini ? r.heures : Math.floor(r.ecoule / 3600000), 0, r.heures), res = { complet: r.fini, heures: heures, energie: 0, bonus: 0, dejaPris: false };
    var avant = p.energie; p.energie = Math.min(AG.ENERGIE_MAX, Math.max(avant, avant + R.energieRepos(heures))); res.energie = p.energie - avant;
    if (r.fini) {
      var reste = {}; AG.STATS.forEach(function (s) { reste[s] = true; });
      var brut = R.bonusBienRepose(r.heures) * (1 + R.bonusGuilde().repos);
      if (brut > 0 && R.bienReposeDejaPris(p)) { res.dejaPris = true; brut = 0; }
      res.bonus = brut;
      if (brut > 0) {
        p.reposBonusJour = AG.jour();
        if (p.bonusRepos && p.bonusRepos.retour && p.bonusRepos.val >= brut) res.bonus = p.bonusRepos.val;   // l'accueil de retour (voir R.visite) n'est pas écrasé par un repos plus court
        else p.bonusRepos = { val: brut, reste: reste };
      }
      p.epreuve.bloquee = false; p.epreuve.tiers = null;
      if (r.heures >= 4) AG.quetes.signal(p, 'repos', 1);
    }
    p.repos = null; AG.sauver();
    return res;
  };
  /** Dépense de l'énergie ; false si impossible (pas assez, ou le personnage dort). */
  R.depenser = function (p, n) {
    R.visite(p);
    if (p.repos || p.energie < n) return false;
    p.energie = Math.round((p.energie - n) * 10) / 10; return true;
  };
  R.peutAgir = function (p, cout) { R.visite(p); return !p.repos && p.energie >= cout; };
  /** Première action de la journée : série de jours consécutifs, et accueil de retour après une absence d'au moins deux jours entiers.
     L'accueil : énergie pleine et « Bien reposé » de 10 % par jour manqué (35 % au plus, sur sept jours au plus) pour la première séance de chaque
     caractéristique. Il rend une petite partie de la progression d'une absence ; rester absent pour en profiter coûte toujours bien plus.
     Il ne sert qu'une fois par AG.ACCUEIL_INTERVALLE jours de jeu (30) : avancer l'heure ne le rejoue pas. */
  R.visite = function (p) {
    if (!p) return null;
    var j = AG.jour(), v = p.visite;
    if (v && v.jour === j) return null;
    if (!v || typeof v.jour !== 'string') { p.visite = { jour: j, serie: 1, retour: null }; if (AG.objectifs) AG.objectifs.signal(p, 'jour', 1); return null; }
    var ecart = AG.numJour(j) - AG.numJour(v.jour), retour = null;
    p.visite = { jour: j, serie: ecart === 1 ? (v.serie || 1) + 1 : 1, retour: null };
    var nj = AG.numJour(j);
    if (ecart >= 3 && (typeof p.accueilJ !== 'number' || nj - p.accueilJ >= AG.ACCUEIL_INTERVALLE)) {
      p.accueilJ = nj;
      var manques = Math.min(7, ecart - 1), val = Math.min(0.35, 0.1 * manques), reste = {};
      AG.STATS.forEach(function (s) { reste[s] = true; });
      if (!p.bonusRepos || p.bonusRepos.val < val) p.bonusRepos = { val: val, reste: reste, retour: true };
      if (!p.repos) p.energie = Math.max(p.energie, AG.ENERGIE_MAX);
      retour = p.visite.retour = { jours: manques, val: val };
    }
    if (AG.objectifs) AG.objectifs.signal(p, 'jour', 1);
    return retour;
  };

  // ---------- entraînement
  function majJour(p) {
    var j = AG.jour();
    R.visite(p);
    if (p.entr.jour !== j) { p.entr.jour = j; AG.STATS.forEach(function (s) { p.entr.n[s] = 0; }); }
  }
  var PAIRES = [['etude', 'combat'], ['etude', 'repos'], ['combat', 'repos']];
  function decrire(g) {
    var P = AG.PROGRAMME;
    if (g.type === 'etude') { g.nom = AG.TYPES_PROGRAMME.etude; g.texte = AG.NOMS_STAT[g.honneur] + ' à l\'honneur : ses séances rapportent ×' + U.dec(P.etude, 1) + '.'; }
    else if (g.type === 'combat') { g.nom = AG.TYPES_PROGRAMME.combat; g.texte = 'L\'or gagné dans la tour est multiplié par ' + U.dec(P.combat, 1) + '.'; }
    else { g.nom = AG.TYPES_PROGRAMME.repos; g.texte = 'L\'énergie remonte deux fois plus vite (' + U.dec(AG.REGEN.parHeure * P.repos.fois, 0) + ' par heure) et jusqu\'à ' + P.repos.plafond + ' au lieu de ' + AG.REGEN.plafond + '.'; }
    return g;
  }
  /** Les deux programmes proposés aujourd'hui : [{ type, nom, texte, honneur }, …], de nature différente (jour d'étude, de combat ou de repos), tirés de la date et de l'identifiant.
     `honneur` n'existe que pour le jour d'étude (la caractéristique à +50 %), `fatigue` est toujours null. */
  R.programmes = function (p) {
    var j = AG.jour(), rnd = U.rng(U.hash('programme2|' + j + '|' + p.id)), paire = PAIRES[Math.floor(rnd() * PAIRES.length)].slice(), liste = [];
    if (rnd() < 0.5) paire.reverse();
    paire.forEach(function (t) { var g = { type: t, honneur: null, fatigue: null }; if (t === 'etude') g.honneur = AG.STATS[Math.floor(rnd() * AG.STATS.length)]; liste.push(decrire(g)); });
    return liste;
  };
  /** Programme du jour du personnage : { jour, type, nom, texte, honneur, fatigue, choix } : celui qu'il a choisi (le premier par défaut). */
  R.programme = function (p) {
    var j = AG.jour(), l = R.programmes(p), c = p.progChoix && p.progChoix.jour === j && p.progChoix.idx === 1 ? 1 : 0, g = l[c];
    return { jour: j, type: g.type, nom: g.nom, texte: g.texte, honneur: g.honneur, fatigue: null, choix: c };
  };
  /** Choisit le programme du jour (0 ou 1) : possible tant qu'aucune séance n'a été faite aujourd'hui. -> { ok, raison } */
  R.choisirProgramme = function (p, idx) {
    majJour(p);
    if (AG.STATS.some(function (s) { return p.entr.n[s] > 0; })) return { ok: false, raison: 'Une séance est déjà faite aujourd\'hui : le programme est figé.' };
    p.progChoix = { jour: AG.jour(), idx: idx === 1 ? 1 : 0 }; AG.sauver(); return { ok: true };
  };
  /** Multiplicateur du programme du jour pour une caractéristique : ×1,5 pour la caractéristique du jour d'étude, 1 sinon (et pour les autres programmes). */
  R.coefProgramme = function (p, stat) { var g = R.programme(p); return g.type === 'etude' && g.honneur === stat ? AG.PROGRAMME.etude : 1; };
  /** Multiplicateur de l'or de la tour aujourd'hui : ×1,5 le jour de combat. */
  R.coefOrTour = function (p) { return R.programme(p).type === 'combat' ? AG.PROGRAMME.combat : 1; };
  /** Part du gain pour la prochaine séance du jour sur cette caractéristique : 1, 0.5, 0.25, 0.1 puis 0.01, multipliée par le programme du jour (jour d'étude : 1,5 sur la caractéristique à l'honneur). */
  R.partDuJour = function (p, stat) { majJour(p); return AG.PARTS_JOUR[Math.min(p.entr.n[stat], AG.PARTS_JOUR.length - 1)] * R.coefProgramme(p, stat); };
  R.bonusReposPour = function (p, stat) { return (p.bonusRepos && p.bonusRepos.reste[stat]) ? p.bonusRepos.val : 0; };
  /** Points gagnés pour un niveau atteint, avant les multiplicateurs : plus la caractéristique est haute, plus il faut aller loin. */
  R.pointsNiveau = function (niveau, progression, valeurStat) {
    return Math.max(0, (niveau + 0.5 * (progression || 0)) - valeurStat / 40) * 0.2;
  };
  /** Détail du gain d'une séance. */
  R.calculGain = function (p, stat, resultat) {
    var base = R.pointsNiveau(resultat.niveau || 0, resultat.progression || 0, p.stats[stat]);
    var part = R.partDuJour(p, stat), repos = R.bonusReposPour(p, stat), race = AG.RACES[p.race].bonus === stat ? 0.05 : 0, guilde = R.bonusGuilde().entrainement;
    var gain = Math.min(5, base * part * (1 + repos) * (1 + race) * (1 + guilde));
    return { base: base, part: part, repos: repos, race: race, guilde: guilde, programme: R.coefProgramme(p, stat), gain: Math.round(gain * 100) / 100 };
  };
  /** Applique une séance terminée (l'énergie a été dépensée au départ). */
  R.terminerSeance = function (p, stat, resultat) {
    var g = R.calculGain(p, stat, resultat);
    p.stats[stat] = Math.round((p.stats[stat] + g.gain) * 100) / 100;
    p.entr.n[stat]++;
    if (p.bonusRepos && p.bonusRepos.reste[stat]) {
      p.bonusRepos.reste[stat] = false;
      if (!AG.STATS.some(function (s) { return p.bonusRepos.reste[s]; })) p.bonusRepos = null;
    }
    p.suivi.seances++;
    // meilleur niveau et derniers niveaux atteints par mini-jeu (lisibilité de l'épreuve : R.resumeEpreuve)
    var nv = resultat.niveau || 0, hm = p.meilleur = p.meilleur || {}, hn = p.histNiv = p.histNiv || {};
    hm[stat] = Math.max(hm[stat] || 0, nv); (hn[stat] = hn[stat] || []).push(nv); if (hn[stat].length > 8) hn[stat].shift();
    AG.quetes.signal(p, 'seance', 1); AG.quetes.signal(p, 'niveau', nv, true);
    if (AG.objectifs) AG.objectifs.signal(p, 'gain', g.gain);
    R.contribuer(3);
    AG.sauver();
    return g;
  };

  // ---------- rangs
  R.rangSuivant = function (p) { return p.rang < AG.RANGS.length - 1 ? p.rang + 1 : null; };
  R.epreuveOuverte = function (p) { var r = R.rangSuivant(p); return r != null && R.total(p) >= AG.SEUILS_RANG[r]; };
  /** Les trois mini-jeux de l'épreuve : les deux caractéristiques de la classe et une troisième tirée au sort. */
  R.jeuxEpreuve = function (p) {
    var princ = AG.CLASSES[p.cls].stats;
    if (!p.epreuve.tiers || princ.indexOf(p.epreuve.tiers) >= 0) {
      var autres = AG.STATS.filter(function (s) { return princ.indexOf(s) < 0; });
      p.epreuve.tiers = U.choisir(autres, Math.random);
    }
    return [princ[0], princ[1], p.epreuve.tiers];
  };
  /** Échecs d'épreuve cumulés pour le rang visé (remis à zéro à la réussite). */
  R.echecsEpreuve = function (p) { return (p.epreuve && p.epreuve.echecs) || 0; };
  /** Niveaux retirés au niveau exigé par l'aide progressive (0 à 4, selon AG.EPREUVE_AIDE). */
  R.aideEpreuve = function (p) { var n = R.echecsEpreuve(p), a = 0; AG.EPREUVE_AIDE.forEach(function (x) { if (n >= x) a++; }); return a; };
  /** Niveau à atteindre dans chacun des trois mini-jeux de l'épreuve du rang suivant, aide comprise (null au rang maximal). */
  R.seuilEpreuve = function (p) { var s = R.rangSuivant(p); return s == null ? null : Math.max(4, AG.NIVEAU_EPREUVE[s] - R.aideEpreuve(p)); };
  /** Règles de l'épreuve en clair, pour l'écran : { rang, base, seuil, aide, echecs, avantAide, jeux: [ { stat, nom, requis, meilleur, atteint, chance } ], chance, cout, lignes }.
     `meilleur` est le meilleur niveau atteint à l'entraînement dans ce mini-jeu, `chance` la part des derniers résultats qui atteignent le niveau exigé (null sans assez d'essais). */
  R.resumeEpreuve = function (p) {
    var suiv = R.rangSuivant(p); if (suiv == null) return null;
    var base = AG.NIVEAU_EPREUVE[suiv], seuil = R.seuilEpreuve(p), echecs = R.echecsEpreuve(p), aide = R.aideEpreuve(p);
    var prochain = AG.EPREUVE_AIDE.filter(function (x) { return x > echecs; })[0];
    var jeux = R.jeuxEpreuve(p).map(function (s) {
      var d = AG.jeux && AG.jeux.parStat ? AG.jeux.parStat(s) : null, h = (p.histNiv && p.histNiv[s]) || [], m = (p.meilleur && p.meilleur[s]) || 0;
      var ok = h.filter(function (n) { return n >= seuil; }).length;
      return { stat: s, nom: d ? d.nom : AG.NOMS_STAT[s], requis: seuil, meilleur: m, atteint: m >= seuil, chance: h.length >= 3 ? ok / h.length : null };
    });
    var chance = jeux.every(function (j) { return j.chance != null; }) ? jeux.reduce(function (a, j) { return a * j.chance; }, 1) : null;
    var lignes = ['Trois mini-jeux à la suite : niveau ' + seuil + ' à atteindre dans chacun.'];
    if (aide) lignes.push('Aide : ' + aide + (aide > 1 ? ' niveaux' : ' niveau') + ' en moins (' + base + ' au départ), après ' + echecs + ' échecs.');
    else lignes.push('Le niveau exigé baisse d\'un cran après ' + AG.EPREUVE_AIDE[0] + (AG.EPREUVE_AIDE[0] > 1 ? ' échecs.' : ' échec.'));
    if (prochain != null) lignes.push('Encore ' + (prochain - echecs) + (prochain - echecs > 1 ? ' échecs' : ' échec') + ' avant le prochain cran.');
    lignes.push('Un échec ferme l\'épreuve jusqu\'à un repos complet. Aucune énergie n\'est dépensée.');
    return { rang: suiv, base: base, seuil: seuil, aide: aide, echecs: echecs, avantAide: prochain != null ? prochain - echecs : null, jeux: jeux, chance: chance,
      cout: 'Un échec ferme l\'épreuve jusqu\'à un repos complet ; il compte pour l\'aide.', lignes: lignes };
  };
  R.reussirEpreuve = function (p) {
    p.rang++; p.epreuve.tiers = null; p.epreuve.bloquee = false; p.epreuve.echecs = 0;
    var prime = 150 * p.rang * p.rang; AG.etat.or += prime;
    p.comps.equipees = R.validerComps(p, p.comps.equipees);
    R.contribuer(40); AG.sauver();
    if (AG.objectifs) AG.objectifs.signal(p, 'rang', 1);
    return { rang: p.rang, or: prime };
  };
  R.echouerEpreuve = function (p) { p.epreuve.bloquee = true; p.epreuve.tiers = null; p.epreuve.echecs = (p.epreuve.echecs || 0) + 1; AG.sauver(); };
  R.coutClasse = function (p) { return 300 * (p.rang + 1) * (p.rang + 1); };
  R.changerClasse = function (p, cls) {
    var c = R.coutClasse(p); if (AG.etat.or < c || cls === p.cls) return false;
    AG.etat.or -= c; p.cls = cls; p.comps.equipees = R.configDefaut(p); p.comps.defense = null; p.comps.presets = []; p.comps.usage = {}; p.comps.actif = -1; p.epreuve.tiers = null;
    AG.sauver(); return true;
  };

  // ---------- tour
  /** Peut-on tenter l'étage n ? Renvoie null si oui, sinon la raison. */
  R.blocageEtage = function (p, n) {
    if (n > p.tour.max + 1) return 'Étage verrouillé';
    var rr = AG.tour.rangRequis(n);
    if (p.rang < rr) return 'Rang ' + AG.RANGS[rr] + ' requis';
    return null;
  };
  // ---------- récompense des étages déjà vaincus
  /** Rejeux de la journée : { jour, n: { étage: nombre de victoires } } (remis à zéro chaque jour à 4 h). */
  R.rejeuxDuJour = function (p) {
    var j = AG.jour(), t = p.tour;
    if (!t.rej || t.rej.jour !== j || typeof t.rej.n !== 'object') t.rej = { jour: j, n: {} };
    return t.rej;
  };
  /** Étage du jour : un étage déjà vaincu (2 à 9 étages sous le plus haut), tiré chaque jour ; ses trois premiers rejeux sont bonifiés. null avant l'étage 4. */
  R.etageDuJour = function (p) {
    var m = p.tour.max || 0; if (m < 4) return null;
    var rnd = U.rng(U.hash('etagejour|' + AG.jour() + '|' + p.id));
    return Math.max(1, m - 2 - Math.floor(rnd() * Math.min(8, m - 2)));
  };
  /** Récompense du prochain combat gagné à l'étage n : { premiere, mult (part de la récompense de la première victoire), jour (étage du jour), rang (nombre de victoires déjà
     obtenues aujourd'hui à cet étage), butin (multiplicateur de la chance de butin des rejeux) }. */
  R.recompenseEtage = function (p, n) {
    if (n > (p.tour.max || 0)) return { premiere: n === (p.tour.max || 0) + 1, mult: 1, jour: false, rang: 0, butin: 1 };
    var c = R.rejeuxDuJour(p).n[n] || 0, d = AG.REJEU.decroit, f = c < d.length ? d[c] : AG.REJEU.plancher / AG.REJEU.base;
    var jour = R.etageDuJour(p) === n && c < AG.REJEU.fois;
    return { premiere: false, mult: AG.REJEU.base * f * (jour ? AG.REJEU.jour : 1), jour: jour, rang: c, butin: Math.max(0.3, f) * (jour ? 1.5 : 1) };
  };
  /** Poids de tirage des emplacements pour le butin : un emplacement vide pèse 3 ; sinon le poids est le rapport entre un objet Rare de l'étage et l'objet porté
     (bonus attendus : part de qualité × total de référence du niveau), de 0,3 à 3 : les objets les plus faibles reviennent plus souvent. */
  R.profilButin = function (p, etage) {
    var O = AG.objets, part = [0.08, 0.12, 0.16, 0.21, 0.25], ref = 0.12 * O.totalRef(Math.max(1, etage));
    return { cls: p.cls, stats: AG.CLASSES[p.cls].stats.slice(), qualites: O.SLOTS.map(function (sl) { return p.equip[sl] ? p.equip[sl].qualite : null; }), slots: O.SLOTS.map(function (sl) {
      var o = p.equip[sl]; if (!o) return 3;
      var v = part[o.qualite || 0] * O.totalRef(Math.max(1, o.niv || 1)) * (1 + 0.25 * (o.effets ? o.effets.length : 0));
      return Math.min(3, Math.max(0.3, ref / v));
    }) };
  };
  /** Nombre de combos (une compétence qui consomme un état posé) réalisés par le joueur dans un combat. */
  R.combos = function (resultat) {
    var n = 0; ((resultat && resultat.evts) || []).forEach(function (e) { if (e && e.src === 'a' && e.type === 'competence' && e.consomme) n++; });
    return n;
  };
  /** Règle la récompense d'un combat de tour gagné ou perdu. resultat = sortie de AG.combat.simuler (le joueur est « a »).
     Un étage déjà vaincu rapporte une part décroissante de sa première récompense (voir AG.REJEU, R.recompenseEtage). */
  R.finEtage = function (p, etage, resultat, graine) {
    var gagne = resultat.vainqueur === 'a', premiere = gagne && etage.n === p.tour.max + 1, res = { gagne: gagne, premiere: premiere, or: 0, objet: null, debloque: null, mult: 1, jour: false, rejeu: 0 };
    p.suivi.combats++;
    var cb = R.combos(resultat); if (cb && AG.objectifs) AG.objectifs.signal(p, 'combo', cb, true);
    if (!gagne) { AG.sauver(); return res; }
    if (AG.bestiaire) { res.etoiles = AG.bestiaire.noter(p, etage.n, resultat); AG.bestiaire.vaincu(p, etage.n); }   // avant de monter p.tour.max : un étage neuf n'a encore aucune étoile
    p.suivi.victoires++;
    var rec = R.recompenseEtage(p, etage.n);
    res.mult = rec.mult; res.jour = rec.jour; res.rejeu = rec.rang;
    if (!premiere) { var rj = R.rejeuxDuJour(p); rj.n[etage.n] = (rj.n[etage.n] || 0) + 1; }
    var or = etage.recompense.or * rec.mult * (1 + R.bonusGuilde().orTour) * R.coefOrTour(p);
    res.or = Math.round(or); AG.etat.or += res.or;
    if (premiere || U.rng(graine ^ 0x9E3779B9)() < 0.35 * rec.butin) {
      var o = AG.objets.butin({ etage: etage.n, boss: !!etage.boss && premiere, rang: AG.tour.rangRequis(etage.n), graine: graine ^ 0x51ED27, adapte: R.profilButin(p, etage.n) });
      if (o) { AG.etat.coffre.push(o); res.objet = o; if (AG.objectifs) AG.objectifs.signal(p, 'butin', 1); }
    }
    if (premiere) {
      var avant = R.connues(p).length; p.tour.max = etage.n; var apres = R.connues(p);
      if (apres.length > avant) res.debloque = apres[apres.length - 1];
      R.contribuer(etage.boss ? 25 : 6);
      if (AG.objectifs) AG.objectifs.signal(p, 'etage', 1);
    }
    AG.quetes.signal(p, 'tour', 1);
    AG.sauver();
    return res;
  };

  // ---------- objets
  R.equiper = function (p, objet) {
    var i = AG.etat.coffre.indexOf(objet); if (i < 0) return false;
    AG.objets.completer(objet);
    if (!AG.objets.peutPorter(objet, p).ok) return false;   // rang et prérequis de caractéristiques (de base, sans équipement)
    AG.etat.coffre.splice(i, 1);
    if (p.equip[objet.slot]) AG.etat.coffre.push(p.equip[objet.slot]);
    p.equip[objet.slot] = objet; AG.sauver(); return true;
  };
  /** Meilleur objet du coffre pour un emplacement, d'après la puissance (R.puissance) : { objet, gain } ou null si rien ne fait mieux que l'objet porté. */
  R.mieuxPour = function (p, slot) {
    var porte = p.equip[slot] || null, base = R.puissance(p), m = null, g = 0;
    AG.etat.coffre.forEach(function (o) {
      if (!o || o.slot !== slot || !AG.objets.peutPorter(o, p).ok) return;
      p.equip[slot] = o; var d = R.puissance(p) - base; if (d > g) { g = d; m = o; }
    });
    p.equip[slot] = porte; return m ? { objet: m, gain: g } : null;
  };
  /** Équipe, emplacement par emplacement, l'objet du coffre qui donne le plus de puissance. -> { objets, avant, apres } */
  R.equiperAuMieux = function (p) {
    var avant = R.puissance(p), l = [];
    AG.objets.SLOTS.forEach(function (s) { var m = R.mieuxPour(p, s); if (m && R.equiper(p, m.objet)) l.push(m.objet); });
    return { objets: l, avant: avant, apres: R.puissance(p) };
  };
  R.retirer = function (p, slot) { if (!p.equip[slot]) return; AG.etat.coffre.push(p.equip[slot]); p.equip[slot] = null; AG.sauver(); };
  R.vendre = function (objet) {
    var i = AG.etat.coffre.indexOf(objet); if (i < 0) return 0;
    AG.etat.coffre.splice(i, 1); var v = AG.objets.prixVente(objet); AG.etat.or += v; AG.sauver(); return v;
  };
  /** Stock de la boutique du jour pour le personnage (les objets achetés disparaissent). */
  R.boutique = function (p) {
    var j = AG.jour(), b = AG.etat.boutique;
    if (!b || b.jour !== j || b.perso !== p.id || b.rang !== p.rang) {
      b = AG.etat.boutique = { jour: j, perso: p.id, rang: p.rang, stock: AG.objets.boutique(j, p.rang, (AG.etat.graine ^ U.hash(p.id)) >>> 0) };
    }
    return b.stock;
  };
  R.acheter = function (objet) {
    var b = AG.etat.boutique, i = b ? b.stock.indexOf(objet) : -1;
    if (i < 0 || AG.etat.or < objet.prix) return false;
    AG.etat.or -= objet.prix; b.stock.splice(i, 1); AG.etat.coffre.push(objet); AG.sauver();
    if (AG.objectifs) AG.objectifs.signal(AG.perso(), 'achat', 1);
    return true;
  };
  /** Prix de la prochaine relance de la boutique du jour : 30 × (1 + rang)² or, +50 % à chaque relance du jour (D : 30, A : 480, SS : 1 080, avant majoration). */
  R.coutRelanceBoutique = function (p) {
    var b = AG.etat.boutique, n = (b && b.jour === AG.jour() && b.perso === p.id && b.rang === p.rang && b.relances) || 0;
    return Math.round(30 * (1 + p.rang) * (1 + p.rang) * (1 + 0.5 * n) / 5) * 5;
  };
  /** Relance la boutique du jour (nouvelles pièces, mêmes règles de rang). Paie l'or ; false si impossible. */
  R.relancerBoutique = function (p) {
    R.boutique(p);
    var b = AG.etat.boutique, c = R.coutRelanceBoutique(p);
    if (AG.etat.or < c) return false;
    AG.etat.or -= c; b.relances = (b.relances || 0) + 1;
    b.stock = AG.objets.boutique(b.jour, p.rang, ((AG.etat.graine ^ U.hash(p.id)) + U.hash('relance|' + b.relances)) >>> 0);
    AG.sauver(); return true;
  };
  // ---------- objets mystère
  /** Limites d'achat mystère du personnage : niveau maximal (étage maximal atteint + 5, borné par la fourchette de son rang comme la boutique ;
     sans borne au rang SSSS+), meilleure qualité ouverte (Légendaire dès le rang B, Mythique dès le rang S) et raisons des qualités fermées. */
  R.limitesMystere = function (p) {
    var O = AG.objets, nivMax = Math.max(1, (p.tour.max || 0) + 5), qMax = 0, raisons = [];
    if (p.rang < 8) nivMax = Math.min(nivMax, p.rang * 10 + 10);
    for (var q = 0; q < 5; q++) {
      if (p.rang >= O.MYST_RANG_QUALITE[q]) qMax = q; else raisons[q] = 'Rang ' + AG.RANGS[O.MYST_RANG_QUALITE[q]] + ' requis';
    }
    return { nivMax: nivMax, qualiteMax: qMax, raisons: raisons };
  };
  /** Prix d'un objet mystère du niveau niv et de la qualité payée (tient compte de la chance de montée ouverte à ce personnage). */
  R.prixMystere = function (p, niv, qualite) {
    var O = AG.objets, lim = R.limitesMystere(p);
    return O.prixMystere(niv, qualite, O.chanceMonte(qualite, lim.qualiteMax));
  };
  /** Achète un objet mystère : débite l'or, tire l'objet (graine = compteur de l'état, jamais deux fois la même), l'ajoute au coffre et sauvegarde.
     -> { ok, raison, objet, prix, monte, valeur, niv }. */
  R.acheterMystere = function (p, niv, qualite) {
    var O = AG.objets, non = function (r) { return { ok: false, raison: r, objet: null }; };
    if (!p || !AG.etat) return non('Aucun personnage.');
    if (typeof niv !== 'number' || typeof qualite !== 'number' || niv % 1 !== 0 || qualite % 1 !== 0) return non('Choix invalide.');
    var lim = R.limitesMystere(p);
    if (qualite < 0 || qualite > 4) return non('Qualité inconnue.');
    if (qualite > lim.qualiteMax) return non(lim.raisons[qualite] + ' pour cette qualité.');
    if (niv < 1) return non('Le niveau minimal est 1.');
    if (niv > lim.nivMax) return non('Niveau trop élevé : ton maximum est ' + lim.nivMax + '.');
    var prix = R.prixMystere(p, niv, qualite), e = AG.etat;
    if (e.or < prix) return non('Il te manque ' + U.fmt(prix - e.or) + ' pièces d\'or.');
    var m = e.mystere = (e.mystere && typeof e.mystere.n === 'number') ? e.mystere : { n: 0, hist: [] };
    if (!Array.isArray(m.hist)) m.hist = [];
    var graine = U.hash('mystere|' + e.graine + '|' + m.n);
    m.n++;   // le compteur avance avec le paiement : le même tirage ne peut pas être rejoué
    var t = O.tirerMystere({ niv: niv, qualite: qualite, graine: graine, max: lim.nivMax, qMax: lim.qualiteMax }), valeur = O.valeur(t.objet);
    e.or -= prix; e.coffre.push(t.objet);
    m.hist.unshift({ niv: niv, payee: qualite, prix: prix, nom: t.objet.nom, qualite: t.objet.qualite, nivObjet: t.objet.niv, valeur: valeur });
    m.hist.length = Math.min(m.hist.length, 5);
    AG.sauver();
    return { ok: true, raison: '', objet: t.objet, prix: prix, monte: t.monte, valeur: valeur, niv: niv };
  };
  // ---------- forge : or + fragments (obtenus en démantelant les objets inutiles), relance du tirage
  /** Fragments de forge en stock (champ facultatif de l'état). */
  R.fragments = function () { return (AG.etat && AG.etat.fragments) | 0; };
  /** Démantèle un objet du coffre en fragments de forge (jamais d'objet porté) ; renvoie le nombre de fragments, 0 si impossible. */
  R.demanteler = function (objet) {
    var i = AG.etat.coffre.indexOf(objet); if (i < 0) return 0;
    var f = AG.objets.fragmentsDe(objet); AG.etat.coffre.splice(i, 1); AG.etat.fragments = R.fragments() + f; AG.sauver();
    if (AG.objectifs) AG.objectifs.signal(AG.perso(), 'demantele', 1);
    return f;
  };
  /** Forge d'un niveau : coûte de l'or et des fragments (AG.objets.coutForge, AG.objets.fragmentsForge). */
  R.forger = function (objet) {
    var c = AG.objets.coutForge(objet), f = AG.objets.fragmentsForge(objet);
    if (c == null || AG.etat.or < c || R.fragments() < f) return false;
    AG.etat.or -= c; AG.etat.fragments = R.fragments() - f; AG.objets.forger(objet); AG.sauver();
    if (AG.objectifs) AG.objectifs.signal(AG.perso(), 'forge', 1);
    return true;
  };
  /** Relance du tirage d'un objet (forge avancée) : tire de nouvelles valeurs dans les mêmes fourchettes et garde le meilleur des deux tirages. -> { ok, raison, ameliore, avant, apres, cout } */
  R.relancer = function (objet) {
    var O = AG.objets, c = O.coutRelance(objet);
    if (c == null) return { ok: false, raison: 'Objet introuvable.' };
    if (AG.etat.or < c) return { ok: false, raison: 'Il te manque ' + U.fmt(c - AG.etat.or) + ' pièces d\'or.' };
    AG.etat.or -= c; var r = O.relancer(objet); r.ok = true; r.cout = c; AG.sauver();
    if (AG.objectifs) AG.objectifs.signal(AG.perso(), 'forge', 1);
    return r;
  };
  /** Coût d'un niveau de compétence au-delà du 10e : ×1,2 par niveau (au lieu de ×1,3) à partir du prix du passage 10 -> 11 (5 500 or avant le facteur d'ordre) : passer un sort
     de 10 à 20 coûte environ 143 000 or (ordre 1) au lieu de 234 000. Le calcul d'origine reste dans competences.js (même résultat jusqu'au niveau 10) : cette fonction
     remplace AG.competences.coutAmelioration au chargement, tant que le fichier d'origine utilise encore ×1,3 ; si son auteur reprend le ×1,2, elle ne fait plus rien. */
  (function () {
    var C = AG.competences; if (!C || !C.coutAmelioration || C._cout12) return;
    var orig = C.coutAmelioration;
    C.coutAmelioration = function (id, n) {
      var c = orig(id, n); if (c == null) return c;
      n = Math.round(Number(n) || 1); if (n <= 10) return c;
      var a = orig(id, 11), b = orig(id, 12); if (!(a > 0 && b > 0) || Math.abs(b / a - 1.3) > 0.03) return c;   // déjà revu par l'auteur du fichier
      return Math.round(orig(id, 10) * Math.pow(1.2, n - 10) / 5) * 5;
    };
    C._cout12 = true;
  })();
  R.ameliorerComp = function (p, id) {
    var n = R.nivComp(p, id), c = AG.competences.coutAmelioration(id, n);
    if (c == null || AG.etat.or < c) return false;
    AG.etat.or -= c; p.comps.niv[id] = n + 1; AG.sauver(); return true;
  };

  // ---------- guilde (les bonus ; le reste est dans social.js)
  /** Bonus permanents de la guilde du joueur : {entrainement, repos, orTour} en fraction. Surchargé par social.js. */
  R.bonusGuilde = function () { return (AG.social && AG.social.bonus) ? AG.social.bonus() : { entrainement: 0, repos: 0, orTour: 0 }; };
  /** Ajoute des points d'activité à la guilde du joueur. */
  R.contribuer = function (pts) { if (AG.social && AG.social.contribuer) AG.social.contribuer(pts); };

  // ---------- quêtes quotidiennes
  var MODELES = [
    { type: 'seance', but: 3, texte: 'Fais 3 séances d\'entraînement' },
    { type: 'seance', but: 5, texte: 'Fais 5 séances d\'entraînement' },
    { type: 'tour', but: 2, texte: 'Gagne 2 combats dans la tour' },
    { type: 'tour', but: 4, texte: 'Gagne 4 combats dans la tour' },
    { type: 'arene', but: 2, texte: 'Attaque 2 fois en arène' },
    { type: 'niveau', but: 6, texte: 'Atteins le niveau 6 à un mini-jeu' },
    { type: 'niveau', but: 8, texte: 'Atteins le niveau 8 à un mini-jeu' },
    { type: 'repos', but: 1, texte: 'Repose-toi au moins 4 heures' },
    { type: 'boss', but: 1, texte: 'Affronte le boss de guilde' }
  ];
  AG.quetes = {
    /** Les trois quêtes du jour du personnage (créées au besoin). */
    duJour: function (p) {
      R.visite(p);
      var j = AG.jour();
      if (p.quetes.jour !== j) {
        var rnd = U.rng(U.hash(j + p.id)), choix = [], types = {};
        U.melanger(MODELES, rnd).forEach(function (m) { if (choix.length < 3 && !types[m.type]) { types[m.type] = 1; choix.push({ type: m.type, but: m.but, texte: m.texte, prog: 0, recu: false, or: 30 + 20 * p.rang + 10 * m.but }); } });
        p.quetes = { jour: j, liste: choix };
      }
      return p.quetes.liste;
    },
    /** Signale un événement. max = true : la progression prend le maximum au lieu d'additionner. */
    signal: function (p, type, n, max) {
      AG.quetes.duJour(p).forEach(function (q) { if (q.type === type && !q.recu) q.prog = max ? Math.max(q.prog, n) : q.prog + n; });
      if (AG.objectifs) AG.objectifs.signal(p, type, n, max);   // les objectifs de la semaine et les hauts faits suivent les mêmes événements
    },
    recevoir: function (p, q) {
      if (q.recu || q.prog < q.but) return 0;
      q.recu = true; AG.etat.or += q.or; AG.sauver();
      if (AG.objectifs) AG.objectifs.signal(p, 'quete', 1);
      return q.or;
    },
    aRecevoir: function (p) { return AG.quetes.duJour(p).filter(function (q) { return !q.recu && q.prog >= q.but; }).length; }
  };

  // ---------- sauvegarde : copie locale immédiate + base de l'artefact (durable, d'un appareil à l'autre)
  var CLE = 'aguerri.sauvegarde.v1';
  var S = AG.store = {
    /** 'attente' | 'actif' | 'absent' | 'deconnecte' (serveur du jeu joignable, mais personne n'est connecté) */
    nuage: 'attente', uid: null, db: null, user: null, _doc: null, _ecrit: false, _sale: false, _minuterie: null,
    /** 'artefact' (base de l'artefact Claude) | 'serveur' (serveur du jeu, comptes par pseudo) | null */
    mode: null, compte: null, inscriptions: true,
    /** Vrai quand le serveur du jeu ne répond pas : la partie reste sur l'appareil et partira au retour du réseau (voir AG.demarrer). */
    horsLigne: false,
    /** Appel au serveur du jeu : résout toujours avec { statut, corps } (statut 0 si le serveur est injoignable). */
    appel: function (methode, chemin, corps) {
      var o = { method: methode, credentials: 'same-origin', headers: { 'X-Aguerri': '1' } };
      if (corps !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corps); }
      try {
        return fetch(chemin, o).then(function (r) {
          return r.text().then(function (t) { var c = null; try { c = t ? JSON.parse(t) : null; } catch (e) {} return { statut: r.status, corps: c }; });
        }).catch(function () { return { statut: 0, corps: null }; });
      } catch (e) { return Promise.resolve({ statut: 0, corps: null }); }
    },
    /** Serveur du jeu : y a-t-il une session ? Résout avec la sauvegarde du compte (ou null). */
    _initServeur: function () {
      if (typeof fetch !== 'function' || !/^https?:$/.test(location.protocol)) { S.nuage = 'absent'; return Promise.resolve(null); }
      return S.appel('GET', 'api/moi').then(function (r) {
        S.horsLigne = r.statut === 0 || r.statut >= 500;
        if (r.statut !== 200 || !r.corps || !('compte' in r.corps)) { S.nuage = 'absent'; return null; }
        S.mode = 'serveur'; S._horsLigne(); S.inscriptions = r.corps.inscriptions !== false;
        if (!r.corps.compte) { S.nuage = 'deconnecte'; return null; }
        return S._ouvrirCompte(r.corps.compte);
      });
    },
    /** Installe le service worker du serveur (serveur/hors_ligne.js) et, au calme, lui fait copier toutes les images (sauf économie de données). */
    _horsLigne: function () {
      try {
        if (S._sw || !navigator.serviceWorker || !window.isSecureContext) return; S._sw = true;
        navigator.serviceWorker.register('sw.js').catch(function () {});
        if (navigator.connection && navigator.connection.saveData) return;
        navigator.serviceWorker.ready.then(function (r) { setTimeout(function () { if (r.active) r.active.postMessage('complet'); }, 6000); }, function () {});
      } catch (e) {}
    },
    /** Envoie la sauvegarde tout de suite et dit si le serveur l'a reçue (à demander avant d'effacer la copie de l'appareil). */
    confirmer: function () {
      if (S.mode !== 'serveur' || S.nuage !== 'actif' || !AG.etat) return Promise.resolve(false);
      return S.appel('PUT', 'api/sauvegarde', { v: 1, maj: AG.etat.maj, etat: JSON.parse(JSON.stringify(AG.etat)) }).then(function (r) { return r.statut === 200; });
    },
    _ouvrirCompte: function (compte) {
      S.compte = compte; S.uid = compte.id;
      return S.appel('GET', 'api/sauvegarde').then(function (r) {
        if (r.statut !== 200) { S.nuage = r.statut === 401 ? 'deconnecte' : 'absent'; return null; }
        S.nuage = 'actif'; return r.corps && r.corps.etat ? r.corps.etat : null;
      });
    },
    /** Inscription ou connexion sur le serveur du jeu : résout avec { ok, message, etat } (etat = sauvegarde du compte, ou null s'il est neuf). */
    entrerCompte: function (creation, pseudo, motDePasse, email) {
      var corps = { pseudo: pseudo, motDePasse: motDePasse }; if (creation && email) corps.email = email;
      return S.appel('POST', creation ? 'api/inscription' : 'api/connexion', corps).then(function (r) {
        if (r.statut === 0) return { ok: false, message: 'Le serveur ne répond pas. Vérifie ta connexion.' };
        if (r.statut >= 300 || !r.corps || !r.corps.compte) return { ok: false, message: (r.corps && r.corps.message) || 'Connexion impossible.' };
        return S._ouvrirCompte(r.corps.compte).then(function (etat) { return { ok: S.nuage === 'actif', etat: etat, message: S.nuage === 'actif' ? '' : 'Connexion impossible.' }; });
      });
    },
    quitterCompte: function () {
      return S.appel('POST', 'api/deconnexion', {}).then(function () { S.compte = null; S.uid = null; S.nuage = 'deconnecte'; return true; });
    },
    changerMotDePasse: function (ancien, nouveau) {
      return S.appel('POST', 'api/mot-de-passe', { ancien: ancien, nouveau: nouveau }).then(function (r) { return { ok: r.statut === 200, message: r.statut === 200 ? '' : (r.corps && r.corps.message) || 'Changement impossible.' }; });
    },
    effacerCompte: function (motDePasse) {
      return S.appel('DELETE', 'api/compte', { motDePasse: motDePasse }).then(function (r) {
        if (r.statut !== 200) return { ok: false, message: (r.corps && r.corps.message) || 'Suppression impossible.' };
        S.compte = null; S.uid = null; S.nuage = 'deconnecte'; return { ok: true };
      });
    },
    effacerLocal: function () { try { localStorage.removeItem(CLE); } catch (e) {} },
    lireLocal: function () { try { var s = localStorage.getItem(CLE); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
    ecrireLocal: function () { try { localStorage.setItem(CLE, JSON.stringify(AG.etat)); } catch (e) {} },
    /** Se connecte à la base de l'artefact. Résout avec l'état sauvegardé en ligne (ou null). Ne rejette jamais. */
    initNuage: function () {
      return new Promise(function (ok) {
        var fini = false, finir = function (v) { if (!fini) { fini = true; ok(v); } };
        var limite = setTimeout(function () { if (S.nuage === 'attente') S.nuage = 'absent'; finir(null); }, 9000);
        try {
          if (!window.claude || typeof window.claude.use !== 'function') {   // hors de l'artefact : serveur du jeu, s'il y en a un
            return S._initServeur().then(function (etat) { clearTimeout(limite); finir(etat ? JSON.parse(JSON.stringify(etat)) : null); }, function () { S.nuage = 'absent'; clearTimeout(limite); finir(null); });
          }
          S.mode = 'artefact';
          Promise.all([window.claude.use('db'), window.claude.use('user')]).then(function (r) {
            S.db = r[0]; S.user = r[1];
            if (!S.db || !S.user) throw new Error('indisponible');
            return S.user.id();
          }).then(function (id) {
            if (!id) throw new Error('anonyme');
            S.uid = id; S._doc = S.db.doc('data/users/' + id + '/sauvegarde');
            return S._doc.get();
          }).then(function (snap) {
            S.nuage = 'actif'; clearTimeout(limite);
            var d = snap && snap.exists ? snap.data() : null;
            finir(d && d.etat ? JSON.parse(JSON.stringify(d.etat)) : null);
          }).catch(function () { S.nuage = 'absent'; clearTimeout(limite); finir(null); });
        } catch (e) { S.nuage = 'absent'; clearTimeout(limite); finir(null); }
      });
    },
    planifier: function (delai) {
      if (S.nuage !== 'actif') return;
      clearTimeout(S._minuterie); S._minuterie = setTimeout(function () { S._minuterie = null; S.pousser(); }, delai == null ? 1500 : delai);
    },
    pousser: function () {
      if (S.nuage !== 'actif' || !AG.etat) return;
      if (S._ecrit) { S._sale = true; return; }
      S._ecrit = true;
      var corps; try { corps = { v: 1, maj: AG.etat.maj, etat: JSON.parse(JSON.stringify(AG.etat)) }; } catch (e) { S._ecrit = false; return; }
      if (S.mode === 'serveur') {
        S.appel('PUT', 'api/sauvegarde', corps).then(function (r) {
          if (r.statut === 401) { S.nuage = 'deconnecte'; S.compte = null; if (S.surDeconnexion) { try { S.surDeconnexion(); } catch (e) {} } }
          var perdu = S.horsLigne = r.statut === 0 || r.statut >= 500;   // réseau coupé : on garde la partie ici et on réessaie
          S._ecrit = false; if (S._sale || perdu) { S._sale = false; S.planifier(perdu ? 20000 : 800); }
        });
        return;
      }
      S._doc.set(corps).catch(function (e) {
        if (e && (e.code === 'revoked' || e.code === 'not_granted' || e.code === 'invalid_argument')) S.nuage = 'absent';
      }).then(function () { S._ecrit = false; if (S._sale) { S._sale = false; S.planifier(800); } });
    },
    /** Écrit le document partagé collection/<moi> (visible des autres joueurs). Sans effet hors ligne. */
    publier: function (collection, donnees) {
      if (S.nuage !== 'actif') return Promise.resolve(false);
      if (S.mode === 'serveur') {   // la sauvegarde part d'abord : le serveur vérifie le document publié contre elle
        var envoi = function () { return S.appel('PUT', 'api/partage/' + collection, { donnees: donnees }).then(function (r) { return r.statut === 200; }); };
        if (S._ecrit || S._minuterie) { return new Promise(function (ok) { setTimeout(function () { envoi().then(ok); }, 2600); }); }
        return envoi();
      }
      try { return S.db.doc(collection + '/' + S.uid).set(JSON.parse(JSON.stringify(donnees))).then(function () { return true; }, function () { return false; }); }
      catch (e) { return Promise.resolve(false); }
    },
    /** Lit tous les documents d'une collection partagée : [{id, ...donnees}] ; [] hors ligne ou en cas d'erreur. */
    lister: function (collection, max) {
      if (S.nuage !== 'actif') return Promise.resolve([]);
      if (S.mode === 'serveur') return S.appel('GET', 'api/partage/' + collection + '?max=' + (max || 300)).then(function (r) { return r.statut === 200 && r.corps && Array.isArray(r.corps.docs) ? r.corps.docs : []; });
      try {
        return S.db.collection(collection).limit(max || 300).get().then(function (q) {
          return q.docs.map(function (d) { var o = JSON.parse(JSON.stringify(d.data() || {})); o.id = d.id; return o; });
        }, function () { return []; });
      } catch (e) { return Promise.resolve([]); }
    }
  };
  /** À appeler après chaque changement d'état : copie locale immédiate, envoi en ligne regroupé. */
  AG.sauver = function () {
    if (!AG.etat) return;
    AG.etat.maj = Date.now(); S.ecrireLocal(); S.planifier();
  };
  /** Remet un état chargé aux normes (champs ajoutés depuis). */
  AG.normaliser = function (e) {
    if (!e || typeof e !== 'object' || !Array.isArray(e.persos)) return null;
    // guide du débutant : absent d'une ancienne sauvegarde -> inactif si un personnage a déjà joué (voir AG.guide dans ecrans_base.js)
    if (!e.guide || typeof e.guide !== 'object') e.guide = e.persos.some(function (p) { return p && ((p.suivi && (p.suivi.seances > 0 || p.suivi.combats > 0)) || p.rang > 0 || (p.tour && p.tour.max > 0)); }) ? { etape: 0, fini: true } : { etape: 0 };
    if (e.fragV !== 2) { if (typeof e.fragments === 'number' && e.fragments > 0) e.fragments = Math.round(e.fragments * 4); e.fragV = 2; }   // l'unité de fragment est devenue fixe (voir objets.js) : l'ancien stock garde sa valeur au niveau 40
    var base = AG.nouvelEtat(), k;
    for (k in base) if (e[k] === undefined) e[k] = base[k];
    var cO = AG.objets && AG.objets.completer;
    if (cO) {   // anciens objets : niveau d'objet, type, prérequis et fourchettes ajoutés sans toucher aux bonus (l'ancien `niv` devient `forge`)
      if (Array.isArray(e.coffre)) e.coffre.forEach(function (o) { cO(o); });
      if (e.boutique && Array.isArray(e.boutique.stock)) e.boutique.stock.forEach(function (o) { cO(o); });
    }
    if (!e.mystere || typeof e.mystere.n !== 'number' || !(e.mystere.n >= 0)) e.mystere = { n: 0, hist: [] };   // sauvegardes d'avant les objets mystère
    if (!Array.isArray(e.mystere.hist)) e.mystere.hist = [];
    e.mystere.hist = e.mystere.hist.slice(0, 5);
    if (typeof e.fragments !== 'number' || !(e.fragments >= 0)) e.fragments = 0;   // fragments de forge (démantèlement)
    e.persos.forEach(function (p) {
      lierEnergie(p);   // l'énergie se régénère toute seule hors sommeil
      if (cO && p.equip) for (var sl in p.equip) if (p.equip[sl]) cO(p.equip[sl]);
      if (!p.equip) p.equip = {};
      ['arme', 'casque', 'armure', 'gants', 'bottes', 'anneau', 'amulette'].forEach(function (s) { if (p.equip[s] === undefined) p.equip[s] = null; });
      if (!p.comps) p.comps = { niv: {}, equipees: [], defense: null };
      R.presets(p);   // réglages nommés (sauvegardes d'avant : créés vides)
      if (!p.tour) p.tour = { max: 0 };
      if (!p.arene) p.arene = { points: 1000, journal: [], jour: '', attaques: {}, vuJusqua: 0 };
      if (!p.epreuve) p.epreuve = { bloquee: false, tiers: null };
      if (!p.quetes) p.quetes = { jour: '', liste: [] };
      if (!p.suivi) p.suivi = { seances: 0, combats: 0, victoires: 0 };
      if (!p.entr) p.entr = { jour: '', n: {} };
      AG.STATS.forEach(function (s) { if (typeof p.stats[s] !== 'number') p.stats[s] = 5; if (typeof p.entr.n[s] !== 'number') p.entr.n[s] = 0; });
    });
    return e;
  };
})();
