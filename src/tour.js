/* Aguerri — la tour (AG.tour) : 100 étages, un boss tous les 10, puis des étages générés à l'infini. Se charge après competences.js.
 *
 * Chaque étage oppose un ennemi à configuration fixe. Son total de caractéristiques est celui du joueur de référence
 * (bas de la fourchette du rang au début de la section, haut à la fin, + 10 % d'équipement) ; la difficulté se règle
 * par `mods` (vie, dégâts), étalonnés par simulation (tests/etalonner_tour.js) et rangés dans ETALON.
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;

  var MAX = 100;
  /** Totaux de caractéristiques attendus par rang (D … SSSS), puis deux paliers de SSSS+ pour les étages 81–90 et 91–100. */
  var FOURCHETTES = [[30, 90], [90, 180], [180, 330], [330, 530], [530, 780], [780, 1080], [1080, 1430], [1430, 1830], [1830, 2030], [2030, 2280]];
  var SECTIONS = ['Les caves', 'Les remparts', 'Les forges', 'Les archives', 'Les jardins suspendus', 'Les geôles', 'La salle d\'armes', 'Le sanctuaire', 'Le beffroi', 'La salle du trône'];
  var AU_DELA = 'Au-delà du trône';
  var PRINCIPALES = { guerrier: ['force', 'endurance'], assassin: ['force', 'reflexes'], archer: ['precision', 'reflexes'], barde: ['precision', 'memoire'], mage: ['intelligence', 'memoire'], paladin: ['intelligence', 'endurance'] };
  var STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];

  // teintes (filtres CSS) pour varier les ennemis
  var T = {
    cave: 'brightness(0.9) saturate(0.8)', mousse: 'hue-rotate(45deg) saturate(0.9)', vin: 'hue-rotate(-25deg) saturate(1.2)',
    acier: 'saturate(0.55) brightness(1.05)', azur: 'hue-rotate(170deg) saturate(0.9)', braise: 'sepia(0.45) saturate(1.7) hue-rotate(-12deg)',
    cendre: 'grayscale(0.6) brightness(0.9)', suie: 'brightness(0.75) contrast(1.15)', encre: 'hue-rotate(205deg) saturate(0.8) brightness(0.9)',
    parchemin: 'sepia(0.55) brightness(1.05)', feuille: 'hue-rotate(70deg) saturate(1.15)', ronce: 'hue-rotate(95deg) saturate(0.8) brightness(0.9)',
    rouille: 'sepia(0.6) saturate(1.3) brightness(0.85)', spectre: 'hue-rotate(150deg) saturate(0.6) brightness(1.1)', sang: 'hue-rotate(-40deg) saturate(1.4) brightness(0.9)',
    or: 'sepia(0.35) saturate(1.5) brightness(1.1)', nuit: 'hue-rotate(220deg) saturate(0.9) brightness(0.8)', ivoire: 'saturate(0.7) brightness(1.15)',
    pourpre: 'hue-rotate(280deg) saturate(1.1)', givre: 'hue-rotate(185deg) saturate(0.7) brightness(1.1)'
  };

  // m(type, paramètres) : mécanique d'ennemi
  function m(type, o) { o = o || {}; o.type = type; return o; }

  /* Les 100 étages : [nom, sprite, teinte, classe, mécanique, options]
     options : g ('f' pour accorder le conseil au féminin), effets (boss), conseil (phrase écrite à la main) */
  var ETAGES = [
    // ---------- Les caves (rang D)
    ['Rôdeur des caves', 'humain-h', T.cave, 'guerrier', null],
    ['Chapardeuse', 'humain-f', null, 'assassin', null],
    ['Braconnier', 'elfe-h', T.mousse, 'archer', null],
    ['Tonnelier furieux', 'nain-h', T.vin, 'guerrier', m('rage', { seuil: 0.3, degats: 0.4, vitesse: 0.3 })],
    ['Ménestrel égaré', 'humain-h', T.vin, 'barde', m('faille', { intervalle: 8, duree: 3, bonus: 0.5 })],
    ['Apprentie pyromane', 'elfe-f', T.braise, 'mage', m('fureur', { par_seconde: 0.012 })],
    ['Garde-chiourme', 'orc-h', T.cave, 'guerrier', m('bouclier_periodique', { intervalle: 8, duree: 2.5, reduction: 0.7 })],
    ['Guérisseuse des bas-fonds', 'humain-f', T.mousse, 'paladin', m('soin_canalise', { intervalle: 12, incantation: 3, val: 0.2 })],
    ['Coupe-jarret', 'orc-f', T.suie, 'assassin', m('esquive', { val: 0.3 })],
    ['Maître des caves', 'minotaure-h', T.vin, 'guerrier', m('rage', { seuil: 0.35, degats: 0.5, vitesse: 0.35 }),
      { conseil: 'Sous 35 % de vie, il entre en rage : garde un enchaînement complet (poser, puis consommer) pour le finir d\'un trait.' }],

    // ---------- Les remparts (rang C)
    ['Sentinelle', 'humain-h', T.acier, 'guerrier', m('bouclier_periodique', { intervalle: 9, duree: 3, reduction: 0.7 })],
    ['Arbalétrière', 'humain-f', T.azur, 'archer', m('coup_charge', { intervalle: 9, preparation: 1.5, mult: 2.8 })],
    ['Sergent d\'armes', 'nain-h', T.acier, 'guerrier', m('riposte', { coef: 0.6 })],
    ['Guetteuse elfe', 'elfe-f', T.azur, 'archer', m('esquive', { val: 0.3 })],
    ['Tambour de guerre', 'orc-h', T.sang, 'barde', m('fureur', { par_seconde: 0.012 })],
    ['Aumônier des remparts', 'humain-h', T.ivoire, 'paladin', m('soin_canalise', { intervalle: 13, incantation: 2.5, val: 0.22 })],
    ['Sapeuse', 'nain-f', T.suie, 'assassin', m('vol_mana', { val: 5 })],
    ['Mage de siège', 'elfe-h', T.encre, 'mage', m('silence', { intervalle: 12, duree: 3 })],
    ['Capitaine déchu', 'revenant-h', T.spectre, 'guerrier', m('regeneration', { val: 0.012 })],
    ['Commandante des remparts', 'orc-f', T.acier, 'guerrier', m('bouclier_periodique', { intervalle: 10, duree: 3.5, reduction: 0.75 }),
      { effets: [{ id: 'bouclier_initial', val: 0.12 }], conseil: 'Elle commence protégée, puis lève son bouclier 3,5 s toutes les 10 s : use sa protection aux attaques de base et garde tes gros coups pour 14 s, 24 s, 34 s.' }],

    // ---------- Les forges (rang B)
    ['Souffleur de forge', 'nain-h', T.braise, 'guerrier', m('fureur', { par_seconde: 0.013 })],
    ['Archer des remparts', 'elfe-h', T.acier, 'archer', m('esquive', { val: 0.32 })],
    ['Garde de braise', 'garde', T.braise, 'guerrier', m('bouclier_periodique', { intervalle: 10, duree: 3, reduction: 0.75 })],
    ['Forgeronne', 'nain-f', T.suie, 'guerrier', m('peau_de_pierre', { reduc: 0.45 })],
    ['Trempeur', 'orc-h', T.givre, 'mage', m('purification', { intervalle: 8 })],
    ['Fondeuse', 'minotaure-f', T.braise, 'paladin', m('regeneration', { val: 0.012 })],
    ['Chanteur de l\'enclume', 'nain-h', T.rouille, 'barde', m('riposte', { coef: 0.6 })],
    ['Cendreuse', 'revenant-f', T.cendre, 'mage', m('vol_mana', { val: 6 })],
    ['Maître-armurier', 'minotaure-h', T.rouille, 'guerrier', m('coup_charge', { intervalle: 9, preparation: 1.5, mult: 3 })],
    ['Gardienne des cendres', 'garde', T.cendre, 'paladin', m('bouclier_periodique', { intervalle: 10, duree: 4, reduction: 0.8 }),
      { g: 'f', effets: [{ id: 'second_souffle', val: 0.25 }], conseil: 'Son bouclier se lève 4 s toutes les 10 s et elle renaît une fois de ses cendres sous 30 % de vie : frappe entre 14 s et 20 s, et garde du mana pour la seconde manche.' }],

    // ---------- Les archives (rang A)
    ['Copiste fanatique', 'humain-h', T.parchemin, 'mage', m('silence', { intervalle: 12, duree: 3 })],
    ['Archiviste', 'elfe-f', T.encre, 'mage', m('purification', { intervalle: 7 })],
    ['Relieur d\'ombres', 'revenant-h', T.nuit, 'assassin', m('esquive', { val: 0.33 })],
    ['Gardien des sceaux', 'garde', T.encre, 'paladin', m('bouclier_periodique', { intervalle: 9, duree: 3, reduction: 0.75 })],
    ['Conteuse', 'humain-f', T.parchemin, 'barde', m('soin_canalise', { intervalle: 13, incantation: 2.5, val: 0.22 })],
    ['Chasseur de grimoires', 'elfe-h', T.mousse, 'archer', m('vol_mana', { val: 6 })],
    ['Bibliothécaire muet', 'nain-h', T.cendre, 'guerrier', m('peau_de_pierre', { reduc: 0.5 })],
    ['Érudite de givre', 'elfe-f', T.givre, 'mage', m('faille', { intervalle: 10, duree: 3, bonus: 0.5 })],
    ['Inquisiteur', 'humain-h', T.sang, 'paladin', m('riposte', { coef: 0.65 })],
    ['L\'Archiviste aveugle', 'revenant-f', T.encre, 'mage', m('silence', { intervalle: 11, duree: 3.5 }),
      { effets: [{ id: 'mana_plus', val: 40 }, { id: 'degats_gele', val: 0.2 }], conseil: 'Elle impose 3,5 s de silence toutes les 11 s et frappe plus fort quand tu es Gelé : vide ton mana avant 11 s, puis reprends à 15 s.' }],

    // ---------- Les jardins suspendus (rang S)
    ['Jardinier taciturne', 'orc-h', T.feuille, 'guerrier', m('regeneration', { val: 0.013 })],
    ['Chasseresse des serres', 'elfe-f', T.feuille, 'archer', m('esquive', { val: 0.33 })],
    ['Herboriste', 'nain-f', T.mousse, 'paladin', m('soin_canalise', { intervalle: 12, incantation: 2.5, val: 0.22 })],
    ['Faucheur', 'minotaure-h', T.ronce, 'guerrier', m('coup_charge', { intervalle: 8, preparation: 1.5, mult: 3 })],
    ['Danseuse des lianes', 'elfe-f', T.ronce, 'assassin', m('riposte', { coef: 0.6 })],
    ['Chantre des floraisons', 'humain-h', T.or, 'barde', m('fureur', { par_seconde: 0.013 })],
    ['Empoisonneuse', 'orc-f', T.pourpre, 'assassin', m('vol_mana', { val: 6 })],
    ['Druide gris', 'nain-h', T.cendre, 'mage', m('purification', { intervalle: 7 })],
    ['Sentinelle des fontaines', 'garde', T.azur, 'paladin', m('bouclier_periodique', { intervalle: 9, duree: 3, reduction: 0.75 })],
    ['Reine des ronces', 'elfe-f', T.ronce, 'archer', m('regeneration', { val: 0.014 }),
      { effets: [{ id: 'epines', val: 0.12 }], conseil: 'Ses ronces renvoient une part de chaque coup et elle se régénère tant qu\'aucun état ne pèse sur elle : alterne tes états pour qu\'il y en ait toujours un, et frappe peu mais fort.' }],

    // ---------- Les geôles (rang SS)
    ['Geôlier', 'orc-h', T.rouille, 'guerrier', m('peau_de_pierre', { reduc: 0.5 })],
    ['Évadée', 'humain-f', T.cave, 'assassin', m('esquive', { val: 0.34 })],
    ['Tourmenteur', 'minotaure-h', T.sang, 'guerrier', m('rage', { seuil: 0.35, degats: 0.5, vitesse: 0.35 })],
    ['Prisonnier fou', 'revenant-h', T.spectre, 'mage', m('fureur', { par_seconde: 0.014 })],
    ['Confesseur', 'humain-h', T.ivoire, 'paladin', m('silence', { intervalle: 11, duree: 3 })],
    ['Lanceuse de couteaux', 'elfe-f', T.suie, 'archer', m('riposte', { coef: 0.65 })],
    ['Porte-clefs', 'nain-h', T.rouille, 'barde', m('faille', { intervalle: 9, duree: 2.5, bonus: 0.6 })],
    ['Bourreau', 'orc-h', T.nuit, 'guerrier', m('coup_charge', { intervalle: 8, preparation: 1.5, mult: 3.2 })],
    ['Pénitente', 'revenant-f', T.cendre, 'paladin', m('soin_canalise', { intervalle: 11, incantation: 2.5, val: 0.24 })],
    ['Le Geôlier sans visage', 'garde', T.nuit, 'guerrier', m('coup_charge', { intervalle: 9, preparation: 1.5, mult: 3.2 }),
      { effets: [{ id: 'epines', val: 0.1 }, { id: 'bouclier_initial', val: 0.1 }], conseil: 'Il arme un coup terrible toutes les 9 s et renvoie une part des coups reçus : règle un étourdissement ou une défense à 9,5 s, 18,5 s, 27,5 s.' }],

    // ---------- La salle d'armes (rang SSS)
    ['Maître d\'escrime', 'humain-h', T.acier, 'assassin', m('riposte', { coef: 0.65 })],
    ['Lancière', 'orc-f', T.acier, 'guerrier', m('faille', { intervalle: 10, duree: 2.5, bonus: 0.6 })],
    ['Arbalétrier d\'élite', 'nain-h', T.azur, 'archer', m('coup_charge', { intervalle: 8, preparation: 1.5, mult: 3 })],
    ['Duelliste', 'elfe-f', T.pourpre, 'assassin', m('esquive', { val: 0.35 })],
    ['Héraut', 'humain-h', T.or, 'barde', m('purification', { intervalle: 7 })],
    ['Championne', 'minotaure-f', T.sang, 'guerrier', m('rage', { seuil: 0.35, degats: 0.5, vitesse: 0.4 })],
    ['Armurier maudit', 'revenant-h', T.rouille, 'guerrier', m('peau_de_pierre', { reduc: 0.5 })],
    ['Écuyère prodige', 'humain-f', T.ivoire, 'paladin', m('bouclier_periodique', { intervalle: 8, duree: 3, reduction: 0.75 })],
    ['Vétéran', 'orc-h', T.cendre, 'guerrier', m('regeneration', { val: 0.014 })],
    ['Maréchale de fer', 'minotaure-f', T.acier, 'guerrier', m('riposte', { coef: 0.7 }),
      { effets: [{ id: 'bouclier_initial', val: 0.15 }, { id: 'hate', val: 0.1 }], conseil: 'Elle riposte à chaque compétence qui la touche : n\'équipe que tes coups les plus lourds, et consomme toujours un état pour que chaque riposte soit payée.' }],

    // ---------- Le sanctuaire (rang SSSS)
    ['Novice', 'humain-f', T.ivoire, 'paladin', m('soin_canalise', { intervalle: 11, incantation: 2.5, val: 0.24 })],
    ['Chantre', 'elfe-h', T.or, 'barde', m('silence', { intervalle: 11, duree: 3 })],
    ['Exorciste', 'nain-h', T.ivoire, 'paladin', m('purification', { intervalle: 6 })],
    ['Gardien du reliquaire', 'garde', T.or, 'guerrier', m('bouclier_periodique', { intervalle: 9, duree: 3.5, reduction: 0.8 })],
    ['Oracle', 'elfe-f', T.pourpre, 'mage', m('vol_mana', { val: 7 })],
    ['Flagellant', 'revenant-h', T.sang, 'guerrier', m('fureur', { par_seconde: 0.014 })],
    ['Sœur des lames', 'orc-f', T.nuit, 'assassin', m('esquive', { val: 0.35 })],
    ['Pèlerin d\'acier', 'minotaure-h', T.acier, 'guerrier', m('peau_de_pierre', { reduc: 0.55 })],
    ['Prophétesse', 'revenant-f', T.spectre, 'mage', m('faille', { intervalle: 10, duree: 2.5, bonus: 0.6 })],
    ['Grand Prieur', 'nain-h', T.or, 'paladin', m('soin_canalise', { intervalle: 12, incantation: 2.5, val: 0.25 }),
      { effets: [{ id: 'second_souffle', val: 0.2 }], conseil: 'Il prépare un grand soin à 12 s, 24 s, 36 s : pose un état ou étourdis-le à 12,5 s puis toutes les 12 s, et garde de quoi le finir après son second souffle.' }],

    // ---------- Le beffroi (rang SSSS+)
    ['Sonneur', 'orc-h', T.rouille, 'guerrier', m('coup_charge', { intervalle: 8, preparation: 1.5, mult: 3.2 })],
    ['Veilleuse', 'elfe-f', T.nuit, 'archer', m('esquive', { val: 0.35 })],
    ['Horloger', 'nain-h', T.or, 'mage', m('silence', { intervalle: 10, duree: 3 })],
    ['Carillonneuse', 'humain-f', T.azur, 'barde', m('fureur', { par_seconde: 0.015 })],
    ['Guetteur de minuit', 'revenant-h', T.nuit, 'assassin', m('riposte', { coef: 0.65 })],
    ['Fauconnière', 'elfe-f', T.mousse, 'archer', m('vol_mana', { val: 7 })],
    ['Maître des rouages', 'nain-h', T.acier, 'guerrier', m('bouclier_periodique', { intervalle: 8, duree: 3, reduction: 0.8 })],
    ['Messager noir', 'revenant-h', T.suie, 'assassin', m('regeneration', { val: 0.014 })],
    ['Astronome', 'elfe-h', T.encre, 'mage', m('purification', { intervalle: 6 })],
    ['La Dame du beffroi', 'revenant-f', T.spectre, 'mage', m('fureur', { par_seconde: 0.015 }),
      { effets: [{ id: 'vol_vie', val: 0.12 }, { id: 'degats_enflamme', val: 0.2 }], conseil: 'Chaque seconde la rend plus dangereuse et ses coups lui rendent de la vie : mets tout en auto, bonus de dégâts en priorité 1, et ne laisse aucun mana dormir.' }],

    // ---------- La salle du trône (rang SSSS+)
    ['Garde royal', 'garde', T.pourpre, 'guerrier', m('bouclier_periodique', { intervalle: 8, duree: 3.5, reduction: 0.8 })],
    ['Courtisane masquée', 'humain-f', T.pourpre, 'assassin', m('esquive', { val: 0.36 })],
    ['Chambellan', 'humain-h', T.or, 'barde', m('silence', { intervalle: 10, duree: 3.5 })],
    ['Champion du roi', 'minotaure-h', T.or, 'guerrier', m('rage', { seuil: 0.4, degats: 0.5, vitesse: 0.4 })],
    ['Archimage de cour', 'elfe-h', T.givre, 'mage', m('faille', { intervalle: 9, duree: 2.5, bonus: 0.6 })],
    ['Chevalière blanche', 'humain-f', T.ivoire, 'paladin', m('soin_canalise', { intervalle: 10, incantation: 2.5, val: 0.25 })],
    ['Bouffon', 'nain-h', T.vin, 'barde', m('riposte', { coef: 0.7 })],
    ['Connétable', 'orc-h', T.acier, 'guerrier', m('coup_charge', { intervalle: 7, preparation: 1.5, mult: 3.2 })],
    ['Régente', 'elfe-f', T.pourpre, 'mage', m('purification', { intervalle: 6 })],
    ['Le Roi sans couronne', 'revenant-h', T.or, 'guerrier', m('rage', { seuil: 0.4, degats: 0.6, vitesse: 0.4 }),
      { effets: [{ id: 'second_souffle', val: 0.2 }, { id: 'epines', val: 0.08 }, { id: 'bouclier_initial', val: 0.1 }], conseil: 'Sous 40 % de vie, il entre en rage puis reprend son souffle : économise ton mana au milieu du combat et déclenche tout, étourdissement compris, quand la rage éclate.' }]
  ];

  /** Mods étalonnés par étage : [vie, dégâts]. Rempli par tests/etalonner_tour.js. */
  var ETALON = /*ETALON*/[[2.029,1.529],[1.148,1.087],[0.685,0.797],[0.506,0.664],[0.55,0.698],[0.474,0.639],[0.597,0.734],[0.276,0.462],[0.762,0.849],[0.927,0.836],[0.677,0.791],[0.765,0.852],[0.838,0.899],[0.824,0.891],[0.826,0.891],[0.593,0.731],[0.654,0.775],[0.871,0.921],[0.754,0.844],[0.711,0.713],[0.803,0.876],[0.774,0.857],[0.612,0.745],[0.802,0.876],[0.84,0.9],[0.628,0.756],[0.777,0.859],[0.649,0.771],[0.81,0.881],[0.724,0.721],[0.879,0.925],[0.824,0.89],[0.862,0.915],[0.602,0.737],[0.788,0.867],[0.625,0.755],[0.769,0.854],[0.919,0.951],[0.768,0.854],[0.9,0.821],[0.805,0.878],[0.877,0.925],[0.797,0.872],[0.774,0.858],[0.814,0.884],[0.853,0.909],[0.577,0.719],[0.932,0.958],[0.697,0.805],[0.838,0.786],[0.682,0.795],[0.805,0.878],[0.73,0.828],[0.782,0.863],[0.868,0.919],[0.814,0.884],[0.896,0.936],[0.698,0.806],[0.663,0.781],[0.732,0.725],[0.731,0.829],[0.927,0.955],[0.735,0.831],[0.815,0.885],[0.817,0.885],[0.756,0.845],[0.702,0.809],[0.682,0.795],[0.727,0.826],[0.824,0.779],[0.621,0.751],[0.8,0.874],[0.692,0.802],[0.669,0.786],[0.667,0.785],[0.723,0.823],[0.794,0.871],[0.669,0.786],[0.91,0.945],[0.732,0.725],[0.662,0.781],[0.773,0.857],[0.812,0.883],[0.737,0.833],[0.736,0.832],[0.582,0.723],[0.73,0.828],[0.726,0.826],[0.797,0.872],[0.834,0.785],[0.66,0.78],[0.791,0.869],[0.818,0.886],[0.701,0.808],[0.891,0.933],[0.677,0.791],[0.769,0.854],[0.642,0.767],[0.79,0.868],[0.68,0.694]]/*FIN*/;

  // ---------- conseils
  /* Chaque conseil prescrit est écrit avec ses « gestes » (ops) : la même table sert au texte et à la vérification par simulation
     (node tests/conseils_tour.js : appliquer le conseil ne doit jamais faire baisser le taux de victoire de la classe qui le reçoit).
     Un conseil qui échoue pour une classe n'est pas montré à cette classe : elle lit à la place un constat neutre (« info »).
     La liste des conseils vérifiés est entre les marqueurs /*CONSEILS_OK*​/ ... /*FIN*​/ (réécrite par `node tests/conseils_tour.js ecrire`). */
  function d1(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  function pc(x) { return Math.round(x * 100); }
  function dm(x) { return Math.round(x * 2) / 2; }
  var CONSEILS_OK = /*CONSEILS_OK*/{"boss:10":[],"boss:100":["assassin","archer","paladin"],"boss:20":["assassin","archer","paladin"],"boss:30":["archer","paladin"],"boss:40":[],"boss:50":["archer"],"boss:60":["guerrier","assassin","mage","paladin"],"boss:70":["assassin","barde"],"boss:80":["guerrier","mage"],"boss:90":[],"bouclier_periodique:0":["archer","paladin"],"bouclier_periodique:1":[],"bouclier_periodique:2":["assassin"],"bouclier_periodique:3":["guerrier","archer"],"bouclier_periodique:4":["guerrier"],"bouclier_periodique:5":[],"cl:archer:0":[],"cl:archer:1":[],"cl:archer:2":[],"cl:archer:3":[],"cl:archer:4":[],"cl:archer:5":[],"cl:assassin:0":["mage"],"cl:assassin:1":[],"cl:assassin:2":[],"cl:assassin:3":[],"cl:assassin:4":[],"cl:assassin:5":[],"coup_charge:0":[],"coup_charge:1":["assassin"],"coup_charge:2":["assassin"],"coup_charge:3":[],"coup_charge:4":["assassin","barde","paladin"],"esquive:0":["assassin","barde"],"esquive:1":["guerrier","mage"],"esquive:2":["guerrier","archer"],"esquive:3":[],"faille:0":[],"faille:1":[],"faille:2":["archer","mage"],"faille:3":["guerrier","archer","mage"],"faille:4":["guerrier","mage"],"fureur:0":[],"fureur:1":["guerrier","archer","mage"],"fureur:2":["assassin","archer","barde","mage"],"fureur:3":[],"fureur:4":["guerrier","mage"],"peau_de_pierre:0":["guerrier","archer"],"peau_de_pierre:1":[],"peau_de_pierre:2":["assassin","barde","mage"],"peau_de_pierre:3":["guerrier","mage"],"purification:0":[],"purification:1":["archer"],"purification:2":["guerrier","archer","mage"],"purification:3":["guerrier","assassin","barde","mage"],"rage:0":["archer"],"rage:1":["assassin","archer"],"rage:2":["archer"],"rage:3":["assassin"],"rage:4":["archer"],"rage:5":[],"regeneration:0":[],"regeneration:1":["guerrier"],"regeneration:2":["guerrier","archer"],"regeneration:3":[],"riposte:0":[],"riposte:1":["guerrier","mage"],"riposte:2":[],"riposte:3":["guerrier"],"riposte:4":[],"silence:0":[],"silence:1":[],"silence:2":["guerrier","archer"],"silence:3":["assassin","archer","barde"],"silence:4":["guerrier","mage"],"soin_canalise:0":[],"soin_canalise:1":["archer"],"soin_canalise:2":[],"soin_canalise:3":["barde"],"soin_canalise:4":["guerrier","mage"],"vol_mana:0":[],"vol_mana:1":[],"vol_mana:2":["assassin","barde"],"vol_mana:3":[],"vol_mana:4":[]}/*FIN*/;

  /* Conseils précis de boss : pour chaque boss et chaque classe, le réglage trouvé par recherche contre ce boss (compétences connues à ce stade, emplacements du rang) réduit à ses
     gestes les plus utiles ; n'y figure que ce qui gagne plus de 8 points de victoires sur graines neuves (tests/equilibre3/conseils3.js, vérifié par verif_conseils3.js).
     { boss: { classe: { t: texte, g: gain en points, d: taux de victoire du réglage par défaut, c: taux avec le conseil, r: réglage conseillé } } } */
  var CONSEILS_PRECIS = /*PRECIS*/{"10":{"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : règle Pas de l'ombre en timer : premier lancer à 1 s, puis toutes les 17 s.","r":[{"id":"point_faible","mode":"auto"},{"id":"pas_de_l_ombre","mode":"timer","debut":1,"intervalle":17},{"id":"estocade","mode":"auto"}]},"barde":{"t":"Un réglage qui marche vraiment contre ce boss : règle Fausse note en timer : premier lancer à 4,5 s, puis toutes les 8 s ; mets Crescendo en priorité 1.","r":[{"id":"crescendo","mode":"auto"},{"id":"hymne_de_vaillance","mode":"auto"},{"id":"fausse_note","mode":"timer","debut":4.5,"intervalle":8}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : règle Jugement en timer : premier lancer à 2,5 s, puis toutes les 9,5 s.","r":[{"id":"imposition_des_mains","mode":"auto"},{"id":"jugement","mode":"timer","debut":2.5,"intervalle":9.5},{"id":"chatiment","mode":"auto"}]}},"20":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Garde de fer à la place de Cri de guerre, en timer : premier lancer à 0,5 s, puis toutes les 13 s.","r":[{"id":"garde_de_fer","mode":"timer","debut":0.5,"intervalle":13},{"id":"brise_garde","mode":"auto"},{"id":"frappe_lourde","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Rafale de lames à la place de Pas de l'ombre, en timer : premier lancer à 3,5 s, puis toutes les 3,5 s.","r":[{"id":"point_faible","mode":"auto"},{"id":"rafale_de_lames","mode":"timer","debut":3.5,"intervalle":3.5},{"id":"estocade","mode":"auto"}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : règle Jugement en timer : premier lancer à 3,5 s, puis toutes les 3 s.","r":[{"id":"imposition_des_mains","mode":"auto"},{"id":"jugement","mode":"timer","debut":3.5,"intervalle":3},{"id":"chatiment","mode":"auto"}]}},"30":{"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : règle Point faible en timer : premier lancer à 4,5 s, puis toutes les 8,5 s ; règle Rafale de lames en automatique, seulement quand il est Marqué ; règle Pas de l'ombre en automatique, seulement quand il est Enflammé.","r":[{"id":"pas_de_l_ombre","mode":"auto","cond":{"t":"etat","v":"enflamme"}},{"id":"rafale_de_lames","mode":"auto","cond":{"t":"etat","v":"marque"}},{"id":"point_faible","mode":"timer","debut":4.5,"intervalle":8.5},{"id":"estocade","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Tir chargé à la place de Œil de faucon, en automatique, seulement quand il est Enflammé.","r":[{"id":"tir_charge","mode":"auto","cond":{"t":"etat","v":"enflamme"}},{"id":"fleche_enflammee","mode":"auto"},{"id":"volee","mode":"auto"},{"id":"marque_du_chasseur","mode":"auto"}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : règle Jugement en timer : premier lancer à 5,5 s, puis toutes les 9 s ; règle Châtiment en automatique, seulement quand il est Marqué ; règle Bouclier sacré en timer : premier lancer à 5 s, puis toutes les 8,5 s.","r":[{"id":"jugement","mode":"timer","debut":5.5,"intervalle":9},{"id":"bouclier_sacre","mode":"timer","debut":5,"intervalle":8.5},{"id":"chatiment","mode":"auto","cond":{"t":"etat","v":"marque"}},{"id":"imposition_des_mains","mode":"auto"}]}},"40":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Coup de bouclier à la place de Cri de guerre, en automatique.","r":[{"id":"brise_garde","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"frappe_lourde","mode":"auto"},{"id":"garde_de_fer","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Danse des lames à la place de Pas de l'ombre, en automatique.","r":[{"id":"danse_des_lames","mode":"auto"},{"id":"rafale_de_lames","mode":"auto"},{"id":"point_faible","mode":"auto"},{"id":"estocade","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Tir chargé à la place de Volée, en automatique.","r":[{"id":"oeil_de_faucon","mode":"auto"},{"id":"fleche_enflammee","mode":"auto"},{"id":"tir_charge","mode":"auto"},{"id":"marque_du_chasseur","mode":"auto"}]},"barde":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Note finale à la place de Hymne de vaillance, en timer : premier lancer à 1 s, puis toutes les 8 s.","r":[{"id":"refrain_moqueur","mode":"auto"},{"id":"note_finale","mode":"timer","debut":1,"intervalle":8},{"id":"fausse_note","mode":"auto"},{"id":"crescendo","mode":"auto"}]},"mage":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Foudre à la place de Barrière arcanique, en automatique.","r":[{"id":"trait_de_givre","mode":"auto"},{"id":"foudre","mode":"auto"},{"id":"boule_de_feu","mode":"auto"},{"id":"lance_de_glace","mode":"auto"}]}},"50":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Brise-garde à la place de Exécution, en timer : premier lancer à 1 s, puis toutes les 4 s.","r":[{"id":"frappe_lourde","mode":"auto"},{"id":"garde_de_fer","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"brise_garde","mode":"timer","debut":1,"intervalle":4},{"id":"cri_de_guerre","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Rafale de lames à la place de Poudre aveuglante, en automatique.","r":[{"id":"point_faible","mode":"auto"},{"id":"pas_de_l_ombre","mode":"auto"},{"id":"rafale_de_lames","mode":"auto"},{"id":"estocade","mode":"auto"},{"id":"danse_des_lames","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Marque du chasseur à la place de Œil de faucon, en timer : premier lancer à 0 s, puis toutes les 6,5 s.","r":[{"id":"tir_charge","mode":"auto"},{"id":"fleche_enflammee","mode":"auto"},{"id":"volee","mode":"auto"},{"id":"trait_explosif","mode":"auto"},{"id":"marque_du_chasseur","mode":"timer","debut":0,"intervalle":6.5}]}},"60":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Entaille ardente à la place de Exécution, en automatique.","r":[{"id":"frappe_lourde","mode":"auto"},{"id":"garde_de_fer","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"entaille_ardente","mode":"auto"},{"id":"cri_de_guerre","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Lame aiguisée à la place de Pas de l'ombre, en timer : premier lancer à 0,5 s, puis toutes les 15,5 s.","r":[{"id":"point_faible","mode":"auto"},{"id":"lame_aiguisee","mode":"timer","debut":0.5,"intervalle":15.5},{"id":"poudre_aveuglante","mode":"auto"},{"id":"estocade","mode":"auto"},{"id":"danse_des_lames","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Flèche glacée à la place de Tir chargé, en automatique.","r":[{"id":"fleche_glacee","mode":"auto"},{"id":"fleche_enflammee","mode":"auto"},{"id":"volee","mode":"auto"},{"id":"trait_explosif","mode":"auto"},{"id":"oeil_de_faucon","mode":"auto"}]},"mage":{"t":"Un réglage qui marche vraiment contre ce boss : règle Foudre en timer : premier lancer à 9 s, puis toutes les 16,5 s ; règle Trait de givre en timer : premier lancer à 1 s, puis toutes les 3,5 s.","r":[{"id":"trait_de_givre","mode":"timer","debut":1,"intervalle":3.5},{"id":"lance_de_glace","mode":"auto"},{"id":"boule_de_feu","mode":"auto"},{"id":"foudre","mode":"timer","debut":9,"intervalle":16.5},{"id":"deflagration","mode":"auto"}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Châtiment à la place de Imposition des mains, en automatique.","r":[{"id":"jugement","mode":"auto"},{"id":"chatiment","mode":"auto"},{"id":"aura_de_devotion","mode":"auto"},{"id":"bouclier_sacre","mode":"auto"},{"id":"marteau_de_justice","mode":"auto"}]}},"70":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Entaille ardente à la place de Frappe lourde, en timer : premier lancer à 3 s, puis toutes les 11,5 s.","r":[{"id":"entaille_ardente","mode":"timer","debut":3,"intervalle":11.5},{"id":"garde_de_fer","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"execution","mode":"auto"},{"id":"cri_de_guerre","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Lame aiguisée à la place de Pas de l'ombre, en automatique.","r":[{"id":"point_faible","mode":"auto"},{"id":"lame_aiguisee","mode":"auto"},{"id":"poudre_aveuglante","mode":"auto"},{"id":"estocade","mode":"auto"},{"id":"danse_des_lames","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Flèche glacée à la place de Tir chargé, en automatique.","r":[{"id":"fleche_glacee","mode":"auto"},{"id":"fleche_enflammee","mode":"auto"},{"id":"volee","mode":"auto"},{"id":"trait_explosif","mode":"auto"},{"id":"oeil_de_faucon","mode":"auto"}]},"mage":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Barrière arcanique à la place de Déflagration, en timer : premier lancer à 0 s, puis toutes les 10 s.","r":[{"id":"trait_de_givre","mode":"auto"},{"id":"lance_de_glace","mode":"auto"},{"id":"boule_de_feu","mode":"auto"},{"id":"foudre","mode":"auto"},{"id":"barriere_arcanique","mode":"timer","debut":0,"intervalle":10}]}},"80":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Entaille ardente à la place de Coup de bouclier, en timer : premier lancer à 10 s, puis toutes les 14 s.","r":[{"id":"frappe_lourde","mode":"auto"},{"id":"garde_de_fer","mode":"auto"},{"id":"entaille_ardente","mode":"timer","debut":10,"intervalle":14},{"id":"execution","mode":"auto"},{"id":"cri_de_guerre","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Jarret tranché à la place de Poudre aveuglante, en timer : premier lancer à 2 s, puis toutes les 11,5 s.","r":[{"id":"point_faible","mode":"auto"},{"id":"pas_de_l_ombre","mode":"auto"},{"id":"jarret_tranche","mode":"timer","debut":2,"intervalle":11.5},{"id":"estocade","mode":"auto"},{"id":"danse_des_lames","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Coup de maître à la place de Tir chargé, en automatique, seulement même sans état à consommer.","r":[{"id":"coup_de_maitre","mode":"auto","cond":{"t":"vide","v":null}},{"id":"fleche_enflammee","mode":"auto"},{"id":"volee","mode":"auto"},{"id":"trait_explosif","mode":"auto"},{"id":"oeil_de_faucon","mode":"auto"}]}},"90":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Riposte de fer à la place de Frappe lourde, en timer : premier lancer à 0,5 s, puis toutes les 16 s.","r":[{"id":"riposte_de_fer","mode":"timer","debut":0.5,"intervalle":16},{"id":"garde_de_fer","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"execution","mode":"auto"},{"id":"cri_de_guerre","mode":"auto"}]},"archer":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Braise attisée à la place de Volée, en automatique.","r":[{"id":"tir_charge","mode":"auto"},{"id":"fleche_enflammee","mode":"auto"},{"id":"braise_attisee","mode":"auto"},{"id":"trait_explosif","mode":"auto"},{"id":"oeil_de_faucon","mode":"auto"}]},"mage":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Météore à la place de Déflagration, en automatique.","r":[{"id":"trait_de_givre","mode":"auto"},{"id":"lance_de_glace","mode":"auto"},{"id":"boule_de_feu","mode":"auto"},{"id":"foudre","mode":"auto"},{"id":"meteore","mode":"auto"}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Châtiment à la place de Marteau de justice, en automatique.","r":[{"id":"jugement","mode":"auto"},{"id":"imposition_des_mains","mode":"auto"},{"id":"aura_de_devotion","mode":"auto"},{"id":"bouclier_sacre","mode":"auto"},{"id":"chatiment","mode":"auto"}]}},"100":{"guerrier":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Entaille ardente à la place de Frappe lourde, en timer : premier lancer à 1,5 s, puis toutes les 8,5 s.","r":[{"id":"entaille_ardente","mode":"timer","debut":1.5,"intervalle":8.5},{"id":"garde_de_fer","mode":"auto"},{"id":"coup_de_bouclier","mode":"auto"},{"id":"execution","mode":"auto"},{"id":"cri_de_guerre","mode":"auto"}]},"assassin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Rafale de lames à la place de Estocade, en automatique ; équipe Vol d'énergie à la place de Point faible, en timer : premier lancer à 0 s, puis toutes les 13,5 s ; équipe Jarret tranché à la place de Pas de l'ombre, en timer : premier lancer à 3,5 s, puis toutes les 2 s.","r":[{"id":"vol_d_energie","mode":"timer","debut":0,"intervalle":13.5},{"id":"jarret_tranche","mode":"timer","debut":3.5,"intervalle":2},{"id":"poudre_aveuglante","mode":"auto"},{"id":"rafale_de_lames","mode":"auto"},{"id":"danse_des_lames","mode":"auto"}]},"barde":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Hymne de vaillance à la place de Complainte, en timer : premier lancer à 0 s, puis toutes les 14 s ; règle Fausse note en timer : premier lancer à 0,5 s, puis toutes les 5 s.","r":[{"id":"refrain_moqueur","mode":"auto"},{"id":"hymne_de_vaillance","mode":"timer","debut":0,"intervalle":14},{"id":"fausse_note","mode":"timer","debut":0.5,"intervalle":5},{"id":"crescendo","mode":"auto"},{"id":"note_finale","mode":"auto"}]},"mage":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Siphon arcanique à la place de Foudre, en timer : premier lancer à 0 s, puis toutes les 3,5 s.","r":[{"id":"trait_de_givre","mode":"auto"},{"id":"lance_de_glace","mode":"auto"},{"id":"boule_de_feu","mode":"auto"},{"id":"siphon_arcanique","mode":"timer","debut":0,"intervalle":3.5},{"id":"deflagration","mode":"auto"}]},"paladin":{"t":"Un réglage qui marche vraiment contre ce boss : équipe Verdict à la place de Marteau de justice, en automatique, seulement quand il est Brisé ; équipe Sceau du croisé à la place de Jugement, en automatique.","r":[{"id":"sceau_du_croise","mode":"auto"},{"id":"imposition_des_mains","mode":"auto"},{"id":"aura_de_devotion","mode":"auto"},{"id":"bouclier_sacre","mode":"auto"},{"id":"verdict","mode":"auto","cond":{"t":"etat","v":"brise"}}]}}}/*FIN*/;
  function memeReglage(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var i, x, y;
    for (i = 0; i < a.length; i++) { x = a[i]; y = b[i]; if (!x || !y || x.id !== y.id || (x.mode === 'timer') !== (y.mode === 'timer')) return false; }
    return JSON.stringify(a.map(function (z) { return [z.id, z.mode === 'timer' ? [z.debut, z.intervalle] : (z.cond || null)]; })) === JSON.stringify(b.map(function (z) { return [z.id, z.mode === 'timer' ? [z.debut, z.intervalle] : (z.cond || null)]; }));
  }

  // rôles : quelle compétence équipée est visée par un geste
  function rolesDe(cfg) {
    var X = AG.competences.liste, L = cfg.filter(function (x) { return X[x.id]; }).map(function (x) { return { x: x, d: X[x.id] }; });
    function force(z) { var f = z.d.fx || {}; return (f.deg || 0) * (f.conso ? f.conso.mult : f.si ? f.si.mult : 1); }
    function meilleur(f, cmp) { var b = null; L.forEach(function (z) { if (f(z) && (!b || cmp(z, b) > 0)) b = z; }); return b ? b.x.id : null; }
    return {
      fort: meilleur(function (z) { return force(z) > 0; }, function (a, b) { return force(a) - force(b); }),
      poseur: meilleur(function (z) { return !!z.d.pose; }, function (a, b) { return force(a) - force(b); }),
      conso: meilleur(function (z) { return !!z.d.consomme; }, function (a, b) { return force(a) - force(b); }),
      defense: meilleur(function (z) { var f = z.d.fx || {}; return z.d.type === 'defense' || !!f.bouclier || !!f.riposte; }, function (a, b) { return 0; }),
      etourd: meilleur(function (z) { var f = z.d.fx || {}; return !!(f.etourdit || (f.selon && f.selon.etourdit)); }, function (a, b) { return 0; }),
      bonus: meilleur(function (z) { return z.d.type === 'bonus'; }, function (a, b) { return 0; }),
      cher: meilleur(function () { return true; }, function (a, b) { return a.d.mana - b.d.mana; }),
      _force: force, _liste: L
    };
  }
  /** Applique les gestes d'un conseil à un réglage (liste de {id, mode, prio, debut, intervalle, cond}) ; renvoie { cfg, applique } (nombre de gestes possibles). */
  function appliquerGestes(cfg0, ops) {
    var cfg = cfg0.map(function (x) { return U.copie(x); }), n = 0, X = AG.competences.liste;
    function trouver(id) { for (var i = 0; i < cfg.length; i++) if (cfg[i].id === id) return cfg[i]; return null; }
    (ops || []).forEach(function (op) {
      var R = rolesDe(cfg), c, id = op.q ? R[op.q] : null, i;
      if (op.o === 'timer') { c = id && trouver(id); if (c) { c.mode = 'timer'; c.debut = op.debut; c.intervalle = op.inter; delete c.cond; n++; } }
      else if (op.o === 'prio1') { c = id && trouver(id); if (c) { c.mode = 'auto'; c.prio = 0; n++; } }
      else if (op.o === 'cond') { c = id && trouver(id); if (c) { c.mode = c.mode === 'timer' ? 'auto' : c.mode; c.cond = U.copie(op.c); n++; } }
      else if (op.o === 'condConso') { cfg.forEach(function (x) { if (X[x.id] && X[x.id].consomme) { x.cond = { t: 'etat', v: X[x.id].consomme }; n++; } }); }
      else if (op.o === 'tousAuto') { cfg.forEach(function (x) { x.mode = 'auto'; delete x.debut; delete x.intervalle; }); n++; }
      else if (op.o === 'retirer') { i = cfg.length > 1 && id ? cfg.map(function (x) { return x.id; }).indexOf(id) : -1; if (i >= 0) { cfg.splice(i, 1); n++; } }
      else if (op.o === 'garder') {
        if (cfg.length > op.n) {
          var F = R._force; cfg.sort(function (a, b) { return F({ d: X[b.id] }) - F({ d: X[a.id] }); }); cfg.length = op.n; n++;
        }
      }
    });
    var k = 0; cfg.filter(function (x) { return x.mode !== 'timer'; }).sort(function (a, b) { return (a.prio || 99) - (b.prio || 99); }).forEach(function (x) { x.prio = ++k; });
    return { cfg: cfg, applique: n };
  }
  var T1 = function (q, debut, inter) { return { o: 'timer', q: q, debut: debut, inter: inter }; };
  var P1 = function (q) { return { o: 'prio1', q: q }; };
  var CD = function (q, v) { return { o: 'cond', q: q, c: { t: 'advpv', v: dm10(v) } }; };
  var COND_CONSO = { o: 'condConso' }, RETIRER = { o: 'retirer', q: 'cher' }, GARDER = function (k) { return { o: 'garder', n: k }; };
  function dm10(x) { return Math.round(x * 100) / 100; }
  var ROLE = { fort: 'ta compétence la plus forte', poseur: 'ta compétence qui pose un état', conso: 'ta compétence qui consomme un état', defense: 'ta compétence de défense', etourd: 'ta compétence qui étourdit', bonus: 'ta compétence de bonus' };
  /** Phrase d'un geste (le même geste sert à la vérification : AG.tour.appliquerGestes). */
  function phrase(op) {
    switch (op.o) {
      case 'timer': return 'règle ' + ROLE[op.q] + ' en timer : premier lancer à ' + d1(op.debut) + ' s, puis toutes les ' + d1(op.inter) + ' s';
      case 'prio1': return 'mets ' + ROLE[op.q] + ' en priorité 1';
      case 'cond': return 'ne lance ' + ROLE[op.q] + ' que lorsque sa vie est sous ' + pc(op.c.v) + ' %';
      case 'condConso': return 'ne lance ta compétence qui consomme un état que lorsqu\'un état pèse sur {lui}';
      case 'garder': return 'n\'équipe que tes ' + op.n + ' compétences les plus fortes';
      case 'retirer': return 'retire ta compétence la plus coûteuse en mana';
      default: return 'laisse tout en automatique';
    }
  }
  /** Un conseil = un constat (info) + un ou deux gestes. */
  function cs(info, ops) { return { t: info + (info.indexOf(':') >= 0 ? ' ; ' : ' : ') + ops.map(phrase).join(' et ') + '.', ops: ops }; }

  /* Conseils par mécanique : plusieurs variantes (texte, gestes) ; la tour montre à chaque classe la première variante vérifiée pour elle (CONSEILS_OK), sinon le constat neutre (info). */
  var CONSEILS = {
    rage: function (o) { var i = 'Sous ' + pc(o.seuil) + ' % de vie, {il} entre en rage'; return { info: i + ' : ses coups deviennent bien plus dangereux.', v: [cs(i, [CD('fort', o.seuil + 0.1)]), cs(i, [P1('fort')]), cs(i, [CD('conso', o.seuil + 0.1)]), cs(i, [P1('poseur')]), cs(i, [COND_CONSO]), cs(i, [GARDER(4)])] }; },
    faille: function (o) { var i = '{Il} baisse sa garde ' + d1(o.duree) + ' s toutes les ' + d1(o.intervalle) + ' s'; return { info: i + ' : tes coups font alors plus de dégâts.', v: [cs(i, [T1('fort', o.intervalle + 0.5, o.intervalle)]), cs(i, [T1('poseur', o.intervalle - 1.5, o.intervalle), T1('conso', o.intervalle + 0.5, o.intervalle)]), cs(i, [P1('poseur')]), cs(i, [P1('fort')]), cs(i, [COND_CONSO])] }; },
    fureur: function (o) { var i = 'Ses dégâts montent de ' + d1(o.par_seconde * 100) + ' % par seconde'; return { info: i + ' : plus le combat dure, plus c\'est dangereux.', v: [cs(i, [P1('bonus')]), cs(i, [P1('fort')]), cs(i, [P1('poseur')]), cs(i, [{ o: 'tousAuto' }]), cs(i, [COND_CONSO])] }; },
    bouclier_periodique: function (o) { var i = 'Son bouclier se lève ' + d1(o.duree) + ' s toutes les ' + d1(o.intervalle) + ' s, tes coups sont alors presque annulés', t = o.intervalle + o.duree + 0.5; return { info: i + '.', v: [cs(i, [T1('fort', t, o.intervalle)]), cs(i, [T1('conso', t, o.intervalle)]), cs(i, [P1('poseur')]), cs(i, [P1('fort')]), cs(i, [COND_CONSO]), cs(i, [GARDER(3)])] }; },
    soin_canalise: function (o) { var i = '{Il} prépare un soin toutes les ' + d1(o.intervalle) + ' s, pendant ' + d1(o.incantation) + ' s : un étourdissement l\'interrompt'; return { info: i + '.', v: [cs(i, [T1('etourd', o.intervalle + 0.5, o.intervalle)]), cs(i, [T1('fort', o.intervalle + 0.5, o.intervalle)]), cs(i, [P1('etourd')]), cs(i, [P1('poseur')]), cs(i, [COND_CONSO])] }; },
    esquive: function () { var i = '{Il} esquive presque tout tant qu\'aucun état ne pèse sur {lui}'; return { info: i + '.', v: [cs(i, [P1('poseur')]), cs(i, [COND_CONSO]), cs(i, [P1('fort')]), cs(i, [GARDER(4)])] }; },
    regeneration: function () { var i = 'Sa vie remonte dès qu\'aucun état ne pèse sur {lui}'; return { info: i + '.', v: [cs(i, [P1('poseur')]), cs(i, [COND_CONSO]), cs(i, [P1('fort')]), cs(i, [GARDER(4)])] }; },
    riposte: function () { var i = '{Il} riposte à chaque compétence qui {le} touche'; return { info: i + '.', v: [cs(i, [GARDER(3)]), cs(i, [COND_CONSO]), cs(i, [GARDER(4)]), cs(i, [P1('conso')]), cs(i, [RETIRER])] }; },
    coup_charge: function (o) { var i = '{Il} arme un coup terrible toutes les ' + d1(o.intervalle) + ' s (il part ' + d1(o.preparation) + ' s après l\'annonce)'; return { info: i + '.', v: [cs(i, [T1('etourd', o.intervalle + 0.5, o.intervalle)]), cs(i, [T1('defense', o.intervalle + 0.5, o.intervalle)]), cs(i, [P1('defense')]), cs(i, [P1('etourd')]), cs(i, [P1('poseur')])] }; },
    peau_de_pierre: function (o) { var i = 'Sa carapace retire ' + pc(o.reduc) + ' % à tes attaques de base : tout repose sur tes compétences'; return { info: i + '.', v: [cs(i, [P1('fort')]), cs(i, [RETIRER]), cs(i, [P1('poseur')]), cs(i, [COND_CONSO])] }; },
    silence: function (o) { var i = '{Il} te réduit au silence ' + d1(o.duree) + ' s toutes les ' + d1(o.intervalle) + ' s'; return { info: i + ' : aucune compétence pendant ce temps.', v: [cs(i, [T1('fort', o.intervalle - 2, o.intervalle)]), cs(i, [T1('fort', o.intervalle + o.duree + 0.5, o.intervalle)]), cs(i, [P1('fort')]), cs(i, [P1('poseur')]), cs(i, [COND_CONSO])] }; },
    purification: function (o) { var i = '{Il} se purifie de ses états toutes les ' + d1(o.intervalle) + ' s'; return { info: i + '.', v: [cs(i, [T1('poseur', o.intervalle + 0.5, o.intervalle), T1('conso', o.intervalle + 1, o.intervalle)]), cs(i, [P1('poseur')]), cs(i, [P1('fort')]), cs(i, [COND_CONSO])] }; },
    vol_mana: function (o) { var i = 'Chacun de ses coups te vole ' + o.val + ' mana'; return { info: i + '.', v: [cs(i, [RETIRER]), cs(i, [P1('fort')]), cs(i, [P1('poseur')]), cs(i, [GARDER(3)]), cs(i, [GARDER(4)])] }; }
  };
  /* Étages sans mécanique : conseil selon la classe de l'ennemi. */
  function parClasse(info, extra) { return function () { return { info: info, v: [cs(info.slice(0, -1), [P1('poseur')]), cs(info.slice(0, -1), [COND_CONSO]), cs(info.slice(0, -1), [P1('fort')]), cs(info.slice(0, -1), [{ o: 'tousAuto' }]), cs(info.slice(0, -1), [CD('fort', 0.6)]), cs(info.slice(0, -1), [GARDER(4)])].concat(extra || []) }; }; }
  var CONSEILS_CLASSE = {
    guerrier: parClasse('{Il} encaisse beaucoup et frappe lentement.'), assassin: parClasse('{Il} frappe vite mais tient peu.'), archer: parClasse('{Il} tire vite et fort, ses critiques s\'accumulent.'),
    barde: parClasse('{Il} prépare ses coups avant de frapper.'), mage: parClasse('{Il} lance de gros sorts espacés.'), paladin: parClasse('{Il} se soigne et dure : le combat sera long.')
  };
  /* Boss : texte écrit à la main (option `conseil` de l'étage, premier choix) puis variantes générales ; info = constat neutre. */
  var CONSEILS_BOSS = {
    10: { ops: [CD('conso', 0.4)], info: 'Sous 35 % de vie, il entre en rage : ses coups deviennent bien plus dangereux.' },
    20: { ops: [T1('fort', 14, 10)], info: 'Elle commence protégée, puis lève son bouclier 3,5 s toutes les 10 s : pendant ce temps, tes coups sont presque annulés.' },
    30: { ops: [T1('fort', 14, 10)], info: 'Son bouclier se lève 4 s toutes les 10 s et elle renaît une fois de ses cendres sous 30 % de vie.' },
    40: { ops: [T1('fort', 9, 11)], info: 'Elle impose 3,5 s de silence toutes les 11 s et frappe plus fort quand tu es Gelé.' },
    50: { ops: [P1('poseur')], info: 'Ses ronces renvoient une part de chaque coup et elle se régénère tant qu\'aucun état ne pèse sur elle.' },
    60: { ops: [T1('etourd', 9.5, 9), T1('defense', 9.5, 9)], info: 'Il arme un coup terrible toutes les 9 s et renvoie une part des coups reçus.' },
    70: { ops: [GARDER(3), COND_CONSO], info: 'Elle riposte à chaque compétence qui la touche.' },
    80: { ops: [T1('etourd', 12.5, 12)], info: 'Il prépare un grand soin à 12 s, 24 s, 36 s et renaît une fois sous 20 % de vie.' },
    90: { ops: [{ o: 'tousAuto' }, P1('bonus')], info: 'Chaque seconde la rend plus dangereuse et ses coups lui rendent de la vie.' },
    100: { ops: [CD('fort', 0.45)], info: 'Sous 40 % de vie, il entre en rage puis reprend son souffle.' }
  };
  function accorder(txt, fem) {
    return txt.replace(/\{Il\}/g, fem ? 'Elle' : 'Il').replace(/\{il\}/g, fem ? 'elle' : 'il').replace(/\{le\}/g, fem ? 'la' : 'le').replace(/\{lui\}/g, fem ? 'elle' : 'lui');
  }
  /** Les conseils possibles d'un étage, dans l'ordre de préférence : [{ cle, texte, ops }] + info (constat neutre). */
  function conseilsDe(n, d) {
    var o = d[5] || {}, fem = o.g ? o.g === 'f' : /-f$/.test(d[1]), meca = d[4], r, liste = [], info, B = n % 10 === 0 && CONSEILS_BOSS[n], base, k0, ty;
    if (meca && CONSEILS[meca.type]) { r = CONSEILS[meca.type](meca); ty = meca.type; }
    else { ty = CONSEILS_CLASSE[d[3]] ? d[3] : 'guerrier'; r = CONSEILS_CLASSE[ty](); ty = 'cl:' + ty; }
    info = r.info; k0 = Math.floor((n - 1) / 10) % r.v.length;
    if (B && o.conseil) { info = B.info; liste.push({ cle: 'boss:' + n, texte: o.conseil, ops: B.ops }); }
    r.v.forEach(function (v, j) { var i = (j + k0) % r.v.length; liste.push({ cle: ty + ':' + i, texte: r.v[i].t, ops: r.v[i].ops }); });
    liste.forEach(function (x) { x.texte = accorder(x.texte, fem); });
    return { liste: liste, info: accorder(info, fem) };
  }
  /** Conseil montré à une classe : le premier conseil vérifié pour elle (et applicable à son réglage `cfg` s'il est connu, et qui le change), sinon le constat neutre.
      Sans classe : le premier conseil vérifié pour au moins quatre classes. */
  function conseil(n, d, cls, cfg) {
    var c = conseilsDe(n, d), i, ok, g, pr = cls && n % 10 === 0 && CONSEILS_PRECIS[n] && CONSEILS_PRECIS[n][cls];
    if (pr && !(cfg && cfg.length && memeReglage(cfg, pr.r))) { var o = d[5] || {}; return accorder(pr.t, o.g ? o.g === 'f' : /-f$/.test(d[1])); }
    if (cls && n % 10 === 0) return c.info;   // boss : seul un réglage vérifié contre lui est proposé (pas de conseil général qui pourrait faire reculer)
    for (i = 0; i < c.liste.length; i++) {
      ok = CONSEILS_OK[c.liste[i].cle] || [];
      if (!(cls ? ok.indexOf(cls) >= 0 : ok.length >= 4)) continue;
      if (cfg && cfg.length) { g = appliquerGestes(cfg, c.liste[i].ops); if (!g.applique || JSON.stringify(g.cfg) === JSON.stringify(appliquerGestes(cfg, []).cfg)) continue; }
      return c.liste[i].texte;
    }
    return c.info;
  }

  // ---------- référence et ennemis
  var DECAL_RANG = 8;   // le rang est exigé DECAL_RANG étages après le début de la section : le joueur monte à la force des caractéristiques pendant que l'épreuve se prépare
  function rangRequis(n) { n = Math.max(1, Math.round(n)); return n > 80 ? 8 : Math.max(0, Math.floor((n - 1 - DECAL_RANG) / 10)); }
  /** Total de caractéristiques du joueur de référence à l'étage n, équipement non compris. */
  function totalReference(n) {
    n = Math.max(1, Math.round(n));
    if (n > MAX) return FOURCHETTES[9][1] * Math.pow(1.02, n - MAX);
    var s = Math.floor((n - 1) / 10), f = FOURCHETTES[s];
    return f[0] + (f[1] - f[0]) * ((n - 1) % 10) / 9;
  }
  /** Emplacements de compétences du joueur de référence : 3 aux rangs D et C, 4 aux rangs B et A, 5 ensuite. */
  function emplacements(n) { var r = rangRequis(n); return r >= 4 ? 5 : r >= 2 ? 4 : 3; }
  function repartir(cls, total) {
    var p = PRINCIPALES[cls] || PRINCIPALES.guerrier, s = {}, i;
    for (i = 0; i < 6; i++) s[STATS[i]] = Math.round(total * (p.indexOf(STATS[i]) >= 0 ? 0.3 : 0.1) * 10) / 10;
    return s;
  }
  /** Joueur de référence d'une classe à l'étage n (essais d'équilibrage). */
  function reference(cls, n) {
    return { nom: 'Référence', cls: cls, stats: repartir(cls, totalReference(n) * 1.1), competences: AG.competences ? AG.competences.configParDefaut(cls, emplacements(n)) : [], effets: [] };
  }
  function romain(k) { var r = '', v = [10, 9, 5, 4, 1], c = ['X', 'IX', 'V', 'IV', 'I'], i; for (i = 0; i < 5; i++) while (k >= v[i]) { r += c[i]; k -= v[i]; } return r; }
  function nbCompetences(n) { return n <= 1 ? 0 : n === 2 ? 1 : n === 3 ? 2 : n <= 20 ? 3 : n <= 40 ? 4 : 5; }

  /** Image propre à l'ennemi (img/c_<id>.webp et img/t_<id>.jpg). Sans entrée ici, l'ennemi garde un personnage teinté. */
  var IMAGES = {
    'Maître des caves': 'e_boss10', 'Commandante des remparts': 'e_boss20', 'Gardienne des cendres': 'e_boss30', 'L\'Archiviste aveugle': 'e_boss40', 'Reine des ronces': 'e_boss50',
    'Le Geôlier sans visage': 'e_boss60', 'Maréchale de fer': 'e_boss70', 'Grand Prieur': 'e_boss80', 'La Dame du beffroi': 'e_boss90', 'Le Roi sans couronne': 'e_boss100',
    'Rôdeur des caves': 'e_rodeur', 'Chapardeuse': 'e_chapardeuse', 'Garde-chiourme': 'e_gardechiourme', 'Coupe-jarret': 'e_coupejarret',
    'Sentinelle': 'e_sentinelle', 'Arbalétrière': 'e_arbaletriere', 'Aumônier des remparts': 'e_aumonier', 'Sapeuse': 'e_sapeuse',
    'Souffleur de forge': 'e_souffleur', 'Forgeronne': 'e_forgeronne', 'Trempeur': 'e_trempeur',
    'Copiste fanatique': 'e_copiste', 'Archiviste': 'e_archiviste', 'Relieur d\'ombres': 'e_relieur', 'Érudite de givre': 'e_erudite', 'Inquisiteur': 'e_inquisiteur',
    'Empoisonneuse': 'e_empoisonneuse', 'Druide gris': 'e_druide',
    'Geôlier': 'e_geolier', 'Évadée': 'e_evadee', 'Prisonnier fou': 'e_prisonnier', 'Confesseur': 'e_confesseur', 'Bourreau': 'e_bourreau',
    'Maître d\'escrime': 'e_escrimeur', 'Lancière': 'e_lanciere', 'Vétéran': 'e_veteran',
    'Exorciste': 'e_exorciste', 'Oracle': 'e_oracle', 'Flagellant': 'e_flagellant', 'Pèlerin d\'acier': 'e_taureaufer',
    'Horloger': 'e_horloger', 'Guetteur de minuit': 'e_guetteurminuit', 'Maître des rouages': 'e_maitrerouages', 'Messager noir': 'e_messager', 'Astronome': 'e_astronome',
    'Garde royal': 'e_garderoyal', 'Chambellan': 'e_chambellan', 'Archimage de cour': 'e_archimage', 'Connétable': 'e_connetable',
    'Braconnier': 'e_braconnier', 'Tonnelier furieux': 'e_tonnelier', 'Ménestrel égaré': 'e_menestrel', 'Apprentie pyromane': 'e_pyromane', 'Guérisseuse des bas-fonds': 'e_guerisseuse',
    'Sergent d\'armes': 'e_sergent', 'Guetteuse elfe': 'e_guetteuse', 'Tambour de guerre': 'e_tambour', 'Mage de siège': 'e_magesiege', 'Capitaine déchu': 'e_capitaine',
    'Archer des remparts': 'e_archerremparts', 'Garde de braise': 'e_gardebraise', 'Fondeuse': 'e_fondeuse', 'Chanteur de l\'enclume': 'e_chanteurenclume', 'Cendreuse': 'e_cendreuse',
    'Maître-armurier': 'e_maitrearmurier', 'Gardien des sceaux': 'e_gardiensceaux', 'Conteuse': 'e_conteuse', 'Chasseur de grimoires': 'e_chasseurgrimoires', 'Bibliothécaire muet': 'e_bibliothecaire',
    'Jardinier taciturne': 'e_jardinier', 'Chasseresse des serres': 'e_chasseresse', 'Herboriste': 'e_herboriste', 'Faucheur': 'e_faucheur', 'Danseuse des lianes': 'e_danseuse',
    'Chantre des floraisons': 'e_chantrefloraisons', 'Sentinelle des fontaines': 'e_sentinellefontaines', 'Tourmenteur': 'e_tourmenteur', 'Lanceuse de couteaux': 'e_lanceusecouteaux', 'Porte-clefs': 'e_porteclefs',
    'Pénitente': 'e_penitente', 'Arbalétrier d\'élite': 'e_arbaletrierelite', 'Duelliste': 'e_duelliste', 'Héraut': 'e_heraut', 'Championne': 'e_championne',
    'Armurier maudit': 'e_armuriermaudit', 'Écuyère prodige': 'e_ecuyere', 'Novice': 'e_novice', 'Chantre': 'e_chantre', 'Gardien du reliquaire': 'e_gardienreliquaire',
    'Sœur des lames': 'e_soeurlames', 'Prophétesse': 'e_prophetesse', 'Sonneur': 'e_sonneur', 'Veilleuse': 'e_veilleuse', 'Carillonneuse': 'e_carillonneuse',
    'Fauconnière': 'e_fauconniere', 'Courtisane masquée': 'e_courtisane', 'Champion du roi': 'e_championroi', 'Chevalière blanche': 'e_chevaliereblanche', 'Bouffon': 'e_bouffon',
    'Régente': 'e_regente'
  };
  /* Accueil : les quatre premiers étages sont adoucis ([vie, dégâts] multipliés) pour qu'un personnage tout neuf (5 partout, sans équipement,
   * réglage par défaut) gagne son premier combat à coup sûr et en 25 s environ (étage 1 : 100 % pour les six classes), puis l'étage 2 après
   * quelques séances (total 33 : 100 %, 24 s), l'étage 3 à 37 (89 % au pire) et l'étage 4 à 44 (87 % au pire). Mesure : tests/accueil.js.
   * L'étalonnage (tests/etalonner_tour.js) se fait accueil coupé (AG.tour._accueil(false)). */
  var ACCUEIL = [[0.3, 1.2], [0.55, 0.95], [0.8, 0.8], [0.95, 0.95]], ACCUEIL_ON = true;
  var cache = {};
  function etage(n) {
    n = Math.max(1, Math.round(Number(n) || 1));
    if (cache[n]) return avecConseil(U.copie(cache[n]), cache[n]._gabarit, ETAGES[cache[n]._gabarit - 1]);
    var gabarit = n <= MAX ? n : 41 + ((n - MAX - 1) % 60), cycle = n <= MAX ? 0 : 2 + Math.floor((n - MAX - 1) / 60);
    var d = ETAGES[gabarit - 1], o = d[5] || {}, boss = n % 10 === 0, cls = d[3], rang = rangRequis(n);
    var et = ETALON[gabarit - 1] || (boss ? [1.3, 1.1] : [1, 1]), sur = n > MAX ? 1 + 0.01 * (n - MAX) : 1;
    if (ACCUEIL_ON && n <= ACCUEIL.length) et = [et[0] * ACCUEIL[n - 1][0], et[1] * ACCUEIL[n - 1][1]];
    var niv = Math.min(10, 1 + Math.floor(n / 34));
    var comps = AG.competences ? AG.competences.configParDefaut(cls, nbCompetences(n)).map(function (c) { c.niv = niv; return c; }) : [];
    var combattant = {
      nom: d[0] + (cycle ? ' ' + romain(cycle) : ''), cls: cls, stats: repartir(cls, totalReference(n) * 1.1), competences: comps,
      effets: (o.effets || []).map(function (e) { return { id: e.id, val: e.val }; }),
      mods: { pv: Math.round(et[0] * sur * 1000) / 1000, degats: Math.round(et[1] * sur * 1000) / 1000 }
    };
    if (d[4]) combattant.mecanique = U.copie(d[4]);
    var qMin = n <= 50 ? 0 : n <= 90 ? 1 : 2, qMax = n <= 20 ? 1 : n <= 40 ? 2 : n <= 70 ? 3 : 4;
    var r = {
      n: n, nom: combattant.nom, boss: boss, section: n <= MAX ? SECTIONS[Math.floor((n - 1) / 10)] : AU_DELA,
      sprite: IMAGES[d[0]] || d[1], teinte: IMAGES[d[0]] ? null : (d[2] || null), conseil: conseil(gabarit, d), combattant: combattant,
      recompense: {
        or: (20 + 6 * n) * (boss ? 4 : 1),
        butin: boss ? { chance: 1, qualiteMin: Math.max(1, qMin), qualiteMax: Math.min(4, qMax + 1) } : { chance: 0.3, qualiteMin: qMin, qualiteMax: qMax },
        debloque: boss && n <= 90
      },
      rangRequis: rang, _gabarit: gabarit
    };
    cache[n] = r;
    return avecConseil(U.copie(r), gabarit, d);
  }
  /** Le conseil dépend de la classe du personnage actif (lu au moment de l'affichage). */
  function avecConseil(et, gabarit, d) {
    Object.defineProperty(et, 'conseil', { enumerable: true, configurable: true, get: function () { var p = AG.perso ? AG.perso() : null; return conseil(gabarit, d, p ? p.cls : null, p && p.comps ? AG.regles.validerComps(p, p.comps.equipees) : null); } });
    return et;
  }

  /** Combattant d'essai : énormément de points de vie, n'attaque pas ; son niveau se cale sur celui de l'adversaire. */
  function mannequin() {
    return { nom: 'Mannequin d\'entraînement', cls: 'guerrier', stats: { force: 10, precision: 10, intelligence: 10, reflexes: 10, endurance: 10, memoire: 10 },
      competences: [], effets: [], mods: { pv: 25, degats: 1 }, mecanique: { type: 'mannequin' } };
  }

  AG.tour = {
    MAX: MAX, SECTIONS: SECTIONS, FOURCHETTES: FOURCHETTES,
    etage: etage, rangRequis: rangRequis, mannequin: mannequin,
    totalReference: totalReference, emplacements: emplacements, reference: reference,
    /** Conseils d'un étage (vérification : tests/conseils_tour.js) : { liste: [{cle, texte, ops}], info } ; appliquerGestes(réglage, ops) -> { cfg, applique }. */
    conseilsDe: function (n) { var g = n <= MAX ? n : 41 + ((n - MAX - 1) % 60); return conseilsDe(g, ETAGES[g - 1]); },
    conseilPour: function (n, cls) { var g = n <= MAX ? n : 41 + ((n - MAX - 1) % 60); return conseil(g, ETAGES[g - 1], cls); },
    appliquerGestes: appliquerGestes, conseilsOk: function () { return CONSEILS_OK; }, conseilsPrecis: function () { return CONSEILS_PRECIS; },
    /** Essais : remplace les mods d'un étage (étalonnage) et vide le cache. */
    _etalonner: function (n, mods) { ETALON[n - 1] = mods; cache = {}; },
    _accueil: function (actif) { ACCUEIL_ON = !!actif; cache = {}; }
  };
})();
