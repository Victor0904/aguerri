/* Aguerri — glossaire des mots de jeu, mots touchables (AG.ui.terme) et écran « Lexique ».
   Chargé après app.js (AG.ui existe) et avant les écrans. Les définitions tiennent en une ou deux phrases. */
(function () {
  'use strict';
  var AG = window.AG, el = AG.el, ui = AG.ui;

  var U = AG.util, R = AG.regles;
  function nb(x) { return Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : U.dec(x, 1); }
  function pc(x) { return nb(Math.round(x * 1000) / 10) + ' %'; }
  function liste(t) { return t.length > 1 ? t.slice(0, -1).join(', ') + ' et ' + t[t.length - 1] : t.join(''); }

  /** Valeurs de règle pour les textes : lues dans les règles AU MOMENT DE L'AFFICHAGE (AG.regles, AG.tour, constantes de etat.js), jamais recopiées.
      Une valeur que les règles n'exposent pas est déduite d'un appel de la règle (ex. R.apercuRepos) ; si elle manque, le texte l'omet (null). */
  var V = AG.valeurs = {
    /** Énergie rendue par une heure de repos au lit. */
    reposParHeure: function () { try { return R.apercuRepos({ energie: 0 }, 1).energie; } catch (e) { return null; } },
    /** Bonus « Bien reposé » par heure de repos et au plus (sans bonus de guilde). */
    bonusRepos: function () {
      try { var g = 1 + R.bonusGuilde().repos; return { heure: R.apercuRepos({ energie: 0 }, 1).bonus / g, max: R.apercuRepos({ energie: 0 }, 8).bonus / g }; } catch (e) { return null; }
    },
    /** Heure (0 à 23) où le jour de jeu change, lue dans AG.jour. */
    heureRemise: function () {
      try { for (var h = 0; h < 24; h++) { var a = new Date(2026, 5, 15, h, 30).getTime(), b = new Date(2026, 5, 15, h + 1, 30).getTime(); if (AG.jour(a) !== AG.jour(b)) return h + 1; } } catch (e) {}
      return null;
    },
    /** « chaque nuit à 4 h » (ou « chaque nuit » si l'heure est inconnue). */
    nuit: function () { var h = V.heureRemise(); return h == null ? 'chaque nuit' : 'chaque nuit à ' + (h === 24 ? 0 : h) + ' h'; },
    /** Phrase d'énergie hors sommeil et au lit. */
    phraseEnergie: function () {
      var rg = AG.REGEN, r = V.reposParHeure(), t = [];
      if (rg && rg.parHeure) t.push('Éveillé, elle remonte de ' + nb(rg.parHeure) + ' par heure, jusqu\'à ' + nb(rg.plafond) + '.');
      if (r) t.push('Seul le sommeil la ramène plus haut : ' + nb(r) + ' par heure de repos, jusqu\'à ' + nb(AG.ENERGIE_MAX) + '.');
      return t.join(' ');
    },
    /** Parts du jour : « 100 %, 50 %, 25 %, 10 % puis 1 % ». */
    parts: function () { var t = AG.PARTS_JOUR.map(pc); return t.slice(0, -1).join(', ') + ' puis ' + t[t.length - 1]; },
    /** Étages ouverts par rang : [{rang, de, a (null = sans fin)}], lus dans AG.tour.rangRequis. */
    etagesParRang: function () {
      var T = AG.tour, out = [], n, r, dernier = -1, fin = (T.MAX || 100) + 20;
      for (n = 1; n <= fin; n++) { r = T.rangRequis(n); if (r !== dernier) { out.push({ rang: AG.RANGS[r], de: n, a: null }); if (out.length > 1) out[out.length - 2].a = n - 1; dernier = r; } }
      return out;
    },
    /** « étages 1 à 18 au rang D, 19 à 28 au rang C… » : les `n` premiers rangs. */
    phraseEtages: function (n) {
      var l = V.etagesParRang().slice(0, n || 3);
      return l.map(function (x) { return 'étages ' + x.de + (x.a ? ' à ' + x.a : ' et plus') + ' au rang ' + x.rang; }).join(', ');
    },
    /** Premier étage qui demande le rang r (index). */
    etageDuRang: function (r) { var l = V.etagesParRang(); for (var i = 0; i < l.length; i++) if (l[i].rang === AG.RANGS[r]) return l[i].de; return null; },
    /** Rang à partir duquel on a k emplacements de compétence : { 3: 'D', 4: 'B', 5: 'S' }. */
    emplacements: function () {
      var out = {}, p, k;
      for (var r = 0; r < AG.RANGS.length; r++) { k = R.emplacements({ rang: r }); if (!(k in out)) out[k] = AG.RANGS[r]; }
      return out;
    },
    /** Nombre d'emplacements d'un personnage neuf. */
    emplacementsDepart: function () { return R.emplacements({ rang: 0 }); },
    /** Espacement des boss (tous les N étages), lu dans AG.tour.etage. */
    espaceBoss: function () { var a = [], n; for (n = 1; n <= 40 && a.length < 2; n++) if (AG.tour.etage(n).boss) a.push(n); return a.length === 2 ? a[1] - a[0] : (a[0] || null); },
    premierBoss: function () { for (var n = 1; n <= 40; n++) if (AG.tour.etage(n).boss) return n; return null; },
    /** Bonus de race à l'entraînement (0,05 = 5 %), déduit de R.calculGain pour le personnage actif. */
    bonusRace: function () {
      try {
        var j = AG.jour(), st = {}; AG.STATS.forEach(function (k) { st[k] = 5; });
        var fac = { id: 'valeurs', race: 'humain', stats: st, entr: { jour: j, n: {} }, visite: { jour: j, serie: 1, retour: null } };
        var g = R.calculGain(fac, AG.RACES.humain.bonus, { niveau: 5, progression: 0 }); return g.race || null;
      } catch (e) { return null; }
    },
    /** Niveau maximum de forge. */
    nivForge: function () { return AG.objets && AG.objets.NIV_MAX; }
  };

  var ET = function () { return (AG.combat && AG.combat.ETATS) || {}; };
  function etat(id, repli) { var e = ET()[id]; return (e && e.effet ? e.effet.replace(/\.$/, '') : repli) + '.'; }
  function CS() { return AG.COUT_SEANCE; }
  function CC() { return AG.COUT_COMBAT; }

  /** Groupes affichés dans le lexique, dans l'ordre. */
  var GROUPES = [
    ['Progression', ['caractéristique', 'rang', 'épreuve', 'énergie', 'séance', 'niveau', 'part du jour', 'programme du jour', 'bien reposé', 'avantage de race', 'bonus de guilde', 'puissance', 'classe', 'quête', 'objectif de la semaine', 'haut fait']],
    ['Combat', ['points de vie', 'mana', 'recharge', 'coup critique', 'esquive', 'bouclier', 'compétence', 'emplacement', 'préréglage', 'état', 'marqué', 'gelé', 'brisé', 'enflammé', 'sonné', 'épuisement', 'combo', 'lancer à vide', 'mode automatique', 'priorité', 'timer', 'condition de lancer']],
    ['Tour et arène', ['tour', 'étage', 'étage du jour', 'boss', 'section', 'butin', 'étoiles', 'bestiaire', 'mannequin', 'profondeurs', 'gardien', 'écho', 'besace', 'bénédiction', 'résonance', 'pacte', 'arène', 'ligue', 'guilde']],
    ['Équipement', ['coffre', 'qualité', 'niveau d\'objet', 'tirage', 'prérequis', 'forge', 'fragments de forge', 'objet mystère', 'hôtel des ventes']]
  ];

  /** Définitions : texte, ou fonction qui renvoie le texte (appelée à chaque lecture : les valeurs viennent des règles du moment). */
  var D = {
    'caractéristique': ['Caractéristique', function () { return 'Une des six valeurs de ton personnage : ' + liste(AG.STATS.map(function (s) { return AG.NOMS_STAT[s]; })) + '. Tu les fais monter en t\'entraînant, et chacune change tes combats.'; }],
    'rang': ['Rang', function () { return 'Ton grade, de ' + AG.RANGS[0] + ' à ' + AG.RANGS[AG.RANGS.length - 1] + '. Il monte quand tu réussis l\'épreuve de rang, une fois le total de tes caractéristiques assez haut. Chaque rang ouvre des étages de la tour et de l\'équipement plus fort.'; }],
    'épreuve': ['Épreuve de rang', 'Trois mini-jeux à la suite pour passer au rang suivant : dans chacun, il faut atteindre un niveau précis (écrit sur l\'écran de l\'épreuve). Elle ne coûte pas d\'énergie, mais un échec demande un repos avant de retenter, et après quelques échecs le niveau exigé baisse.'],
    'énergie': ['Énergie', function () { return 'Elle se dépense pour s\'entraîner (' + CS() + ' par séance) et combattre dans la tour (' + CC() + ' par combat). ' + V.phraseEnergie(); }],
    'séance': ['Séance', 'Une partie d\'un mini-jeu d\'entraînement, d\'environ une minute. Plus tu atteins un niveau élevé, plus ta caractéristique gagne de points.'],
    'niveau': ['Niveau (mini-jeu)', 'Dans un mini-jeu, la difficulté monte par niveaux. Plus tu en réussis, plus ta caractéristique gagne de points. Le niveau à atteindre dépend de la valeur de la caractéristique : la carte de séance donne un repère.'],
    'part du jour': ['Part du jour', function () { return 'Sur chaque caractéristique, les séances du jour comptent pour ' + V.parts() + ' du gain. Tout repart à 100 % ' + V.nuit() + '.'; }],
    'programme du jour': ['Programme du jour', function () { var P = AG.PROGRAMME || {}; return 'Chaque jour, une caractéristique est « à l\'honneur » : ses séances rapportent ' + pc(P.honneur) + '. Une autre est « fatiguée » : elles ne rapportent que ' + pc(P.fatigue) + '. Deux programmes te sont proposés ; tu choisis le tien dans la salle d\'entraînement, tant que tu n\'as pas fait de séance ce jour-là.'; }],
    'bien reposé': ['Bien reposé', function () {
      var b = V.bonusRepos(); return 'Bonus gagné en dormant' + (b ? ' : ' + pc(b.heure) + ' d\'entraînement en plus par heure de repos, jusqu\'à ' + pc(b.max) : '') + '. Il sert à la première séance de chaque caractéristique, puis disparaît ; un réveil anticipé le fait perdre.'; }],
    'avantage de race': ['Avantage de race', function () { var r = V.bonusRace(); return 'Chaque race gagne ' + (r ? pc(r) + ' de points ' : 'des points ') + 'en plus à l\'entraînement d\'une caractéristique (' + AG.NOMS_STAT[AG.RACES.nain.bonus] + ' pour le nain, par exemple).'; }],
    'bonus de guilde': ['Bonus de guilde', 'Avantages permanents donnés par ta guilde : entraînement, repos ou or de la tour un peu plus généreux.'],
    'puissance': ['Puissance', 'Un chiffre qui résume la force de ton personnage au combat (caractéristiques, équipement, compétences). Il sert à te comparer aux autres et à choisir un adversaire.'],
    'classe': ['Classe', 'Le style de combat de ton personnage (guerrier, mage, archer…). Elle donne ses compétences et ses deux caractéristiques principales ; tu peux en changer contre de l\'or.'],
    'quête': ['Quête', 'Des objectifs du jour (faire des séances, gagner des combats…). Chacun rapporte de l\'or une fois terminé ; de nouvelles quêtes arrivent ' + '{nuit}' + '.'],
    'objectif de la semaine': ['Objectif de la semaine', 'Six objectifs qui durent une semaine (séances, combats, étages…), chacun avec trois paliers. Ce que tu as accompli est versé à la fin de la semaine ; tu peux aussi le recevoir dès qu\'un palier est atteint. Ils sont dans « Objectifs ».'],
    'haut fait': ['Haut fait', 'Un exploit à long terme (monter d\'un rang, vaincre un boss, forger un objet…), rangé par catégories dans « Objectifs ». Chaque haut fait a plusieurs paliers et donne une récompense à recevoir une seule fois par palier.'],

    'points de vie': ['Points de vie', 'La barre de vie d\'un combattant (barre rouge ou verte). À zéro, il perd. L\'Endurance les augmente.'],
    'mana': ['Mana', 'Réserve magique du combat (barre bleue sous la vie). Chaque compétence en coûte ; elle se remplit seule, plus vite avec la Mémoire. Sans assez de mana, une compétence attend. Rien à voir avec l\'énergie.'],
    'recharge': ['Recharge', 'Temps à attendre avant de pouvoir relancer une compétence. La Mémoire le raccourcit.'],
    'coup critique': ['Coup critique', 'Un coup qui frappe plus fort que la normale. La Précision en augmente les chances.'],
    'esquive': ['Esquive', function () { var c = AG.combat && AG.combat.R; return c && c.EFFLEURE > 0 ? 'Chance d\'amortir un coup : une esquive réussie ne laisse passer que ' + pc(c.EFFLEURE) + ' des dégâts, sans coup critique. Elle augmente avec les Réflexes.' : 'Chance d\'éviter complètement un coup. Elle augmente avec les Réflexes.'; }],
    'épuisement': ['Épuisement', function () { var c = AG.combat && AG.combat.R; return c && c.USURE_DEBUT ? 'Un combat qui dure fatigue les deux camps : après ' + c.USURE_DEBUT + ' secondes, les dégâts montent de ' + pc(c.USURE_DEGATS) + ' et les soins et boucliers baissent de ' + pc(c.USURE_SOINS) + ' chaque seconde. Personne ne peut gagner en se soignant sans fin.' : 'Un combat qui dure fatigue les deux camps : les dégâts montent et les soins baissent.'; }],
    'bouclier': ['Bouclier', 'Une réserve de protection qui absorbe des dégâts avant que la vie baisse. Elle disparaît quand elle est épuisée.'],
    'compétence': ['Compétence', function () { return 'Une action spéciale de ton personnage en combat (coup, soin, protection…). Tu en équipes jusqu\'à ' + V.emplacementsDepart() + ' au début, plus avec le rang. Elles se lancent seules selon tes réglages.'; }],
    'emplacement': ['Emplacement de compétence', function () {
      var e = V.emplacements(), k = Object.keys(e).map(Number).sort(function (a, b) { return a - b; });
      return 'Une place pour équiper une compétence. Tu en as ' + k[0] + ' au départ' + k.slice(1).map(function (n, i) { return (i === k.length - 2 ? ' et ' : ', ') + n + ' au rang ' + e[n]; }).join('') + '.'; }],
    'préréglage': ['Préréglage', function () { return 'Un réglage de compétences rangé sous un nom (' + R.NB_PRESETS + ' places) : quelles compétences, dans quel ordre, avec quels timers et quelles conditions. Un appui le recharge. Tu peux en désigner un pour la tour, un pour l\'arène (attaque) et un pour la défense. Un préréglage chargé que tu modifies garde ses changements « non enregistrés » tant que tu ne l\'enregistres pas.'; }],
    'état': ['État', 'Un effet temporaire posé sur un combattant : Marqué, Gelé, Brisé ou Enflammé. Certaines compétences le posent, d\'autres le consomment pour frapper plus fort.'],
    'marqué': ['Marqué', function () { return 'État de la cible : ' + etat('marque', 'subit des coups critiques plus faciles'); }],
    'gelé': ['Gelé', function () { return 'État de la cible : ' + etat('gele', 'attaque plus lentement'); }],
    'brisé': ['Brisé', function () { return 'État de la cible : ' + etat('brise', 'subit plus de dégâts'); }],
    'enflammé': ['Enflammé', function () { return 'État de la cible : ' + etat('enflamme', 'brûle chaque seconde'); }],
    'sonné': ['Sonné', function () { var c = AG.combat && AG.combat.R; return 'Un combattant étourdi ne peut rien faire' + (c && c.SONNE ? ' et subit ' + pc(c.SONNE) + ' de dégâts en plus' : ' et subit plus de dégâts') + ' tant que l\'étourdissement dure. Frappe fort à ce moment-là.'; }],
    'combo': ['Combo', 'Une compétence qui consomme un état (Brisé, Gelé…) et qui trouve cet état sur la cible : son coup est renforcé et « Combo ! » s\'affiche.'],
    'lancer à vide': ['Lancer à vide', 'Une compétence qui consomme un état, lancée alors que la cible ne l\'a pas : elle part sans son effet renforcé et son mana est perdu pour presque rien.'],
    'mode automatique': ['Mode automatique', function () { var c = AG.combat && AG.combat.R; return 'La compétence part dès qu\'elle est prête et que le mana suffit, selon sa priorité. Une compétence qui consomme un état attend' + (c && c.ATTENTE_POSEUR ? ' jusqu\'à ' + nb(c.ATTENTE_POSEUR) + ' s' : ' un peu') + ' qu\'une compétence qui le pose soit prête, sauf si tu l\'autorises à partir à vide. L\'autre mode possible est le timer.'; }],
    'priorité': ['Priorité', 'En mode automatique, l\'ordre dans lequel tes compétences partent quand plusieurs sont prêtes : la priorité 1 passe avant la 2, puis la 3.'],
    'timer': ['Timer', 'Un réglage qui lance une compétence à heure fixe : un premier lancer à N secondes, puis toutes les M secondes. Il sert à poser un état juste avant de le consommer. Un timer passe avant les compétences automatiques.'],
    'condition de lancer': ['Condition de lancer', 'Un « seulement si » sur une compétence en mode automatique : seulement si l\'adversaire est Brisé, si ta vie est basse, après telle autre compétence… Sans condition, elle part dès qu\'elle est prête. Elle se règle dans la fiche de la compétence.'],

    'tour': ['La tour', function () { return 'Des étages (' + (AG.tour.MAX || 100) + ' d\'abord, puis une suite sans fin), chacun avec un ennemi à battre. Un combat coûte ' + CC() + ' énergie ; une victoire rapporte de l\'or et parfois un objet.'; }],
    'étage': ['Étage', function () { return 'Un niveau de la tour avec un ennemi. Tu montes d\'un étage à la fois, et chaque palier demande un rang plus haut : ' + V.phraseEtages(3) + '…'; }],
    'étage du jour': ['Étage du jour', function () { var j = AG.REJEU && AG.REJEU.jour, f = AG.REJEU && AG.REJEU.fois; return 'Chaque jour, un étage déjà vaincu est mis en avant dans la tour : ' + (f ? 'tes ' + f + ' premiers combats' : 'tes premiers combats') + ' y rapportent' + (j ? ' ' + nb(j) + ' fois la récompense de rejeu' : ' plus d\'or') + '. Il change ' + V.nuit() + '.'; }],
    'boss': ['Boss', function () { var e = V.espaceBoss(), b = V.premierBoss(); return 'L\'ennemi de l\'étage ' + (b || 10) + ', puis un tous les ' + (e || 10) + ' étages. Il garde toujours un objet (au moins Rare) et sa défaite débloque une nouvelle compétence.'; }],
    'section': ['Section', function () { var e = V.espaceBoss(); return 'Un groupe de ' + (e ? e + ' ' : '') + 'étages de la tour, avec son décor et ses ennemis. Les étages demandent un rang de plus en plus haut.'; }],
    'butin': ['Butin', 'L\'objet qui peut tomber après une victoire dans la tour. Il rejoint ton coffre.'],
    'mannequin': ['Mannequin', 'Un adversaire d\'entraînement qui n\'attaque pas, pour tester tes réglages de compétences sans risque.'],
    'profondeurs': ['Profondeurs', function () { var P = AG.profondeurs; return 'La descente sous la tour, ouverte après l\'étage ' + P.OUVERTURE + '. Tu enchaînes les profondeurs sans récupérer ta vie, et tu remontes quand tu veux. Une descente par jour est récompensée (' + P.COUT + ' énergie) ; les autres sont libres.'; }],
    'gardien': ['Gardien', function () { return 'Un boss de la tour qui barre la route toutes les ' + AG.profondeurs.GARDIEN + ' profondeurs. Sa chute rapporte beaucoup d\'or, des fragments ou un objet, et une bénédiction rare ou épique.'; }],
    'étoiles': ['Étoiles', function () { return 'Trois par étage de la tour : vaincre, garder au moins la moitié de sa vie, finir assez vite (la durée dépend de ta classe). Elles peuvent venir de combats différents. À ' + AG.bestiaire.PALIERS[0] + ' puis ' + AG.bestiaire.PALIERS[1] + ' étoiles, un chapitre offre une récompense.'; }],
    'bestiaire': ['Bestiaire', 'Le livre des cent adversaires de la tour, en dix chapitres. Une page s\'écrit la première fois que tu vaincs quelqu\'un, dans la tour ou dans les Profondeurs.'],
    'écho': ['Écho', 'Le reflet d\'un ennemi de la tour, croisé dans les Profondeurs. Il garde sa mécanique, mais sa force dépend de la profondeur et de ton propre niveau.'],
    'besace': ['Besace', function () { return 'L\'or ramassé pendant une descente. Remonter le met tout entier dans ta bourse ; tomber n\'en laisse que ' + pc(AG.profondeurs.CHUTE) + '.'; }],
    'bénédiction': ['Bénédiction', 'Un don reçu après chaque combat des Profondeurs, à choisir parmi trois. Il dure jusqu\'à la fin de la descente ; certaines bénédictions se renforcent si tu les reprends.'],
    'résonance': ['Résonance', function () { var n = AG.profondeurs.PALIERS; return 'Bonus éveillé quand tu réunis ' + n[0] + ' bénédictions d\'une même famille, puis un second à ' + n[1] + '. Les niveaux comptent.'; }],
    'pacte': ['Pacte', 'Marché conclu à un autel des Profondeurs : un grand don, contre un prix à payer jusqu\'à la fin de la descente.'],
    'arène': ['Arène', 'Des combats contre le personnage d\'autres joueurs. Gagner te donne des points, qui font monter ta ligue.'],
    'ligue': ['Ligue', function () { return 'Ton palier en arène selon tes points : ' + liste(AG.LIGUES.map(function (l) { return l.nom; })) + '. À chaque saison, une récompense en or dépend de ta ligue.'; }],
    'guilde': ['Guilde', 'Un groupe de joueurs. Ton activité fait monter la guilde, qui te donne en retour des bonus permanents.'],

    'coffre': ['Coffre', 'Ta réserve d\'objets, commune à tous tes personnages. Depuis l\'équipement, tu les équipes, les forges ou les vends.'],
    'qualité': ['Qualité', function () { return 'La rareté d\'un objet : ' + liste(AG.objets.QUALITES.map(function (q) { return q.nom; })) + '. Plus elle est haute, plus l\'objet a de bonus et d\'effets spéciaux.'; }],
    'niveau d\'objet': ['Niveau d\'objet', 'La force de base d\'un objet : plus il est haut, plus ses bonus sont grands. Dans la tour, il suit l\'étage où l\'objet est tombé.'],
    'tirage': ['Tirage', 'Où tombent les bonus d\'un objet dans leurs fourchettes, de 0 à 100 %. 50 % est un tirage moyen ; plus il est haut, meilleur est l\'objet pour son niveau (et plus il vaut cher).'],
    'prérequis': ['Prérequis', 'Les caractéristiques minimales pour porter un objet, en plus de son rang. Tant qu\'il te manque des points, l\'objet reste au coffre.'],
    'forge': ['Forge', function () { var n = V.nivForge(); return 'Améliore un objet contre de l\'or et des fragments' + (n ? ', jusqu\'à ' + n + ' fois' : '') + ' : ses bonus augmentent à chaque niveau de forge.'; }],
    'fragments de forge': ['Fragments de forge', 'La matière que rend un objet démantelé. Chaque niveau de forge coûte de l\'or et des fragments : démanteler les objets dont tu n\'as plus l\'usage les finance. Les fragments sont communs à tous tes personnages.'],
    'objet mystère': ['Objet mystère', 'Tu paies un niveau d\'objet et une qualité, et tu reçois un objet tiré au hasard : parfois moins, parfois bien plus que la mise.'],
    'hôtel des ventes': ['Hôtel des ventes', 'Les enchères entre joueurs : tu y achètes en faisant une offre, ou tu y mets tes objets en vente.']
  };

  function norm(s) { return String(s || '').toLowerCase().replace(/’/g, '\'').replace(/\s+/g, ' ').trim(); }
  var INDEX = {};
  function sansAccent(s) { return norm(s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  Object.keys(D).forEach(function (k) { INDEX[sansAccent(k)] = k; });
  var ALIAS = { 'caracteristiques': 'caractéristique', 'epreuve de rang': 'épreuve', 'competences': 'compétence', 'energie': 'énergie', 'etats': 'état', 'combos': 'combo', 'lancers a vide': 'lancer à vide', 'a vide': 'lancer à vide', 'timers': 'timer', 'priorites': 'priorité', 'qualites': 'qualité', 'ligues': 'ligue', 'rangs': 'rang', 'etages': 'étage', 'bien repose': 'bien reposé', 'mystere': 'objet mystère', 'encheres': 'hôtel des ventes', 'fragments': 'fragments de forge', 'fragment': 'fragments de forge', 'fragment de forge': 'fragments de forge', 'programme': 'programme du jour', 'hauts faits': 'haut fait', 'haut faits': 'haut fait', 'objectifs de la semaine': 'objectif de la semaine', 'objectifs': 'objectif de la semaine', 'prereglage': 'préréglage', 'prereglages': 'préréglage', 'reglages': 'préréglage', 'condition': 'condition de lancer', 'conditions de lancer': 'condition de lancer', 'conditions': 'condition de lancer', 'etage du jour': 'étage du jour', 'sonne': 'sonné', 'etourdi': 'sonné' };
  function cle(mot) { var s = sansAccent(mot); return INDEX[s] || (ALIAS[s] && ALIAS[s]) || null; }

  AG.glossaire = {};
  /** `def` est calculée à chaque lecture (les valeurs viennent des règles du moment). Le modèle {nuit} est remplacé par V.nuit(). */
  Object.keys(D).forEach(function (k) {
    var e = { mot: D[k][0] }, v = D[k][1];
    Object.defineProperty(e, 'def', { enumerable: true, get: function () { var t = typeof v === 'function' ? v() : v; return String(t).replace('{nuit}', V.nuit()); } });
    AG.glossaire[k] = e;
  });
  AG.glossaire.groupes = GROUPES;
  /** Définition d'un mot (clé ou mot affiché, accents ignorés) : {mot, def} ou null. */
  AG.glossaire.chercher = function (mot) { var k = cle(mot); return k ? AG.glossaire[k] : null; };

  // ---------- bulle
  var bulle = null, ecouteur = null;
  function fermerBulle() {
    if (bulle && bulle.parentNode) bulle.parentNode.removeChild(bulle);
    bulle = null;
    if (ecouteur) { document.removeEventListener('pointerdown', ecouteur, true); document.removeEventListener('keydown', ecouteur, true); ecouteur = null; }
  }
  AG.glossaire.fermer = fermerBulle;
  function ouvrirBulle(ancre, k) {
    fermerBulle();
    var d = AG.glossaire[k], app = document.getElementById('app'); if (!d || !app) return;
    var b = el('div', { class: 'bulle', role: 'dialog', 'aria-label': d.mot },
      el('b', { class: 'gotique', style: 'font-size:20px;color:var(--or)', text: d.mot }),
      el('span', { text: d.def }),
      el('button', { type: 'button', class: 'vide', style: 'align-self:flex-start;min-height:44px;padding:0 4px;color:var(--or);text-decoration:underline;font-weight:700', text: 'Tout le lexique', on: { click: function () { fermerBulle(); AG.aller('lexique', { mot: k }); } } }));
    app.appendChild(b); bulle = b;
    var ra = app.getBoundingClientRect(), rt = ancre.getBoundingClientRect(), w = Math.min(300, ra.width - 24), h = b.offsetHeight;
    b.style.width = w + 'px';
    h = b.offsetHeight;
    var gauche = Math.max(12, Math.min(ra.width - w - 12, rt.left - ra.left + rt.width / 2 - w / 2));
    var dessous = rt.bottom - ra.top + 8, dessus = rt.top - ra.top - h - 8;
    var haut = (dessous + h + 8 <= ra.height) ? dessous : Math.max(8, dessus);
    b.style.left = gauche + 'px'; b.style.top = haut + 'px';
    ecouteur = function (ev) {
      if (ev.type === 'keydown') { if (ev.key === 'Escape') fermerBulle(); return; }
      if (b.contains(ev.target)) return;
      fermerBulle();
    };
    setTimeout(function () { if (bulle === b) { document.addEventListener('pointerdown', ecouteur, true); document.addEventListener('keydown', ecouteur, true); } }, 0);
  }

  /** Mot de jeu touchable : souligné en pointillés, ouvre sa définition dans une petite bulle.
      AG.ui.terme('mana') ; AG.ui.terme('part du jour', 'Gain 100 %') affiche le libellé donné mais définit « part du jour ».
      Mot inconnu : simple texte, sans effet. À employer à la première apparition du mot dans un écran. */
  ui.terme = function (mot, libelle) {
    var k = cle(mot), txt = libelle != null ? libelle : mot;
    if (!k) return el('span', { text: txt });
    var s = el('span', { class: 'terme', role: 'button', tabindex: '0', 'aria-label': txt + ' : voir la définition', text: txt });
    function ouvrir(ev) { ev.preventDefault(); ev.stopPropagation(); AG.son.init(); AG.son.jouer('clic'); if (bulle && bulle._ancre === s) { fermerBulle(); return; } ouvrirBulle(s, k); if (bulle) bulle._ancre = s; }
    s.addEventListener('click', ouvrir);
    s.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') ouvrir(ev); });
    return s;
  };
  /** Texte avec mots touchables : AG.ui.texteT('Ton {mana} baisse.', ...) ; {mot} ou {mot|libellé}. Renvoie un tableau de nœuds. */
  ui.texteT = function (modele) {
    var out = [], re = /\{([^}|]+)(?:\|([^}]+))?\}/g, i = 0, m;
    while ((m = re.exec(modele))) { if (m.index > i) out.push(modele.slice(i, m.index)); out.push(ui.terme(m[1], m[2])); i = re.lastIndex; }
    if (i < modele.length) out.push(modele.slice(i));
    return out;
  };

  // ---------- écran Lexique
  AG.ecran('lexique', {
    nav: null,
    rendre: function (v, prm) {
      fermerBulle();
      v.appendChild(ui.entete('Lexique', { retour: true, sous: 'Les mots du jeu, en clair.' }));
      var cible = prm && prm.mot ? cle(prm.mot) : null, cibleNoeud = null;
      GROUPES.forEach(function (g) {
        var corps = el('div', { class: 'col', style: 'gap:0' }), nb = 0;
        g[1].forEach(function (k, i) {
          var d = AG.glossaire[k]; if (!d) return;
          var ligne = el('div', { class: 'col', id: 'lx-' + k.replace(/[^a-z]/gi, '_'), style: 'gap:2px;padding:10px 0;' + (nb ? 'border-top:1px solid rgba(90,54,6,.35)' : '') }, el('b', { class: 'gotique', style: 'font-size:21px', text: d.mot }), el('span', { text: d.def }));
          if (k === cible) { cibleNoeud = ligne; ligne.style.background = 'rgba(255,212,105,.35)'; ligne.style.margin = '0 -8px'; ligne.style.padding = '10px 8px'; ui._sections['lexique|g-' + g[0]] = true; }
          corps.appendChild(ligne); nb++;
        });
        var noms = g[1].filter(function (k) { return AG.glossaire[k]; }).map(function (k) { return AG.glossaire[k].mot; });
        v.appendChild(el('div', { style: 'margin:12px 16px 0' }, ui.section('g-' + g[0], g[0], corps, { resume: nb + ' mots : ' + noms.slice(0, 4).join(', ') + (noms.length > 4 ? '…' : '') })));
      });
      v.appendChild(el('div', { style: 'height:20px;flex-shrink:0' }));
      if (cibleNoeud) setTimeout(function () { if (cibleNoeud.scrollIntoView) cibleNoeud.scrollIntoView({ block: 'center' }); }, 30);
    },
    quitter: fermerBulle
  });
})();
