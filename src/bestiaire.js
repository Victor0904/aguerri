/* Aguerri — bestiaire, étoiles d'étage et récit de la tour (AG.bestiaire). Règles et textes ; l'écran est dans ecrans_bestiaire.js.
 *
 * Étoiles : chaque étage en a trois. Vaincre (1), finir avec au moins la moitié de sa vie (2), finir vite (3) ; elles peuvent venir de combats différents.
 * Une section réunit donc trente étoiles ; à quinze et à trente, elle offre une récompense, une seule fois.
 * État facultatif du personnage : p.tour.et = une chaîne d'un chiffre par étage (masque 1 + 2 + 4), p.tour.rs = { "section.palier": 1 } (récompenses reçues),
 * p.best = { étage: victoires } (tour et échos des Profondeurs). Une sauvegarde d'avant n'a rien de tout cela : ses étages vaincus valent une étoile et une victoire. */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util, T = AG.tour;

  // =====================================================================
  //  Textes
  // =====================================================================
  /* Dix sections : le récit à l'arrivée, la réplique du maître des lieux avant le combat, ce qu'il laisse après. */
  var SECTIONS = [
    { recit: 'On raconte qu\'un roi a jeté sa couronne du haut de sa tour, un soir de colère. Depuis, la tour monte toute seule, et tous ceux qui cherchent la couronne finissent ici, dans les caves, à vivre de ce qui tombe.',
      avant: 'Tu cherches la couronne ? Tout le monde la cherche. Moi, je garde les tonneaux.', apres: 'Le maître des caves te montre l\'escalier. « Elle n\'est pas tombée chez nous. Demande plus haut. »' },
    { recit: 'L\'air libre, enfin. La garnison des remparts attend un siège depuis si longtemps que plus personne ne sait qui doit attaquer. Tu feras l\'affaire.',
      avant: 'Halte. Voilà trente ans que je défends ce mur. Tu ne seras pas la première personne à le franchir.', apres: 'La commandante baisse son bouclier. « De nos murs, on a vu quelque chose briller en tombant. Puis on n\'a rien entendu toucher le sol. »' },
    { recit: 'Dans les forges, on refait la couronne. On la refait chaque nuit, et chaque matin elle a fondu. Personne n\'ose l\'écrire au roi.',
      avant: 'J\'ai gardé ce feu quand tous les autres dormaient. Je le garderai encore quand tu seras cendre.', apres: 'Elle souffle sur les braises. « L\'or se souvient de la forme qu\'on lui a donnée. Celui du roi ne veut plus être une couronne. »' },
    { recit: 'Les archives gardent la trace de tout : chaque marche, chaque pas, chaque nom. La page du jour où la couronne est tombée a été arrachée.',
      avant: 'Je ne te vois pas, mais je t\'ai lu. Ton nom finit à l\'étage quarante.', apres: 'L\'Archiviste referme son livre. « J\'ai arraché la page. Il l\'avait demandé en pleurant. »' },
    { recit: 'Quelqu\'un a semé des jardins à une hauteur où rien ne pousse. Les racines passent entre les pierres et descendent, toujours, comme si elles suivaient quelque chose.',
      avant: 'Mes ronces ont faim, et tu sens la poussière d\'en bas.', apres: 'La reine coupe une ronce et te la tend. « Mes racines l\'ont touchée, une fois. Elle était encore chaude. »' },
    { recit: 'Le roi a fait enfermer tous ceux qui l\'avaient vu sans couronne. Les geôles se sont remplies, puis les geôliers y sont restés aussi.',
      avant: '…', apres: 'Sous le masque, il n\'y a pas de visage. Une voix dit : « J\'ai oublié pourquoi je les gardais. Prends les clefs. »' },
    { recit: 'Ici s\'entraînaient les meilleures lames du royaume, pour le jour où le roi redescendrait. Elles s\'entraînent encore. Le roi n\'est jamais redescendu.',
      avant: 'Un coup reçu, un coup rendu. C\'est toute la politesse que je connais.', apres: 'La maréchale salue de l\'épée. « Si tu montes jusqu\'à lui, dis-lui que l\'armée est prête. Elle l\'a toujours été. »' },
    { recit: 'Au sanctuaire, on prie pour que la couronne revienne. Dans la salle d\'à côté, on prie pour qu\'elle ne revienne jamais.',
      avant: 'Agenouille-toi. Non ? Alors je prierai pour toi pendant que tu tombes.', apres: 'Le Grand Prieur éteint un cierge. « Les deux prières ont été entendues. C\'est bien notre malheur. »' },
    { recit: 'Le beffroi ne sonne plus que pour prévenir le roi que quelqu\'un approche. Ce soir, la cloche n\'arrête pas.',
      avant: 'Écoute la cloche. Chaque coup me rend plus forte, et c\'est pour toi qu\'elle sonne.', apres: 'La Dame retient le battant de la main. « Il t\'attend. Il attend tout le monde, au fond. »' },
    { recit: 'La salle du trône est pleine, mais on n\'y parle pas. Le roi est assis de travers, comme un homme à qui il manque quelque chose sur la tête.',
      avant: 'Je l\'ai jetée pour qu\'on me laisse seul. Et vous montez. Vous montez tous.', apres: 'Le roi se lève et regarde ses mains. « Elle est tombée si bas qu\'elle a traversé le sol. C\'est elle que la tour cherche, avec ses racines. »' }
  ];
  /* Cent portraits, dans l'ordre des étages. */
  var LORE = (
    'Il connaît chaque recoin des caves, sauf la sortie. Il ne l\'avouera jamais.|Elle t\'a déjà volé deux fois depuis que tu lis cette ligne.|Il chasse des rats qu\'il vend pour du lièvre. Personne n\'a jamais posé de question.|On lui a cassé un tonneau il y a dix ans. Il n\'a pas encore fini de se fâcher.|Il cherchait la salle des fêtes. Ses chansons ont tourné à l\'aigre en même temps que le vin.|Son maître lui avait dit de ne toucher à rien. Il manque un mur à l\'atelier.|Il lève son bouclier par habitude, même pour dire bonjour.|Elle soigne tout le monde, y compris elle-même, et très souvent.|Il vise les chevilles : d\'après lui, le reste suit.|Il a goûté tous les tonneaux pour s\'assurer qu\'aucun n\'était empoisonné. Plusieurs fois.|' +
    'Elle monte la garde depuis si longtemps que les pigeons la saluent.|Un seul carreau à la fois, mais elle prend tout son temps pour le choisir.|Il rend les coups comme il rend les saluts : tout de suite, et plus fort.|Ses yeux portent à trois lieues. Tes intentions, elle les voit d\'encore plus loin.|Tant qu\'il frappe, personne n\'a le droit d\'être fatigué. Lui non plus.|Il bénit la muraille, les soldats et la soupe. Surtout la soupe.|Elle creuse sous les murs des autres. Ici, elle creuse par nostalgie.|Il exige le silence pour travailler, et il sait l\'obtenir.|On lui a retiré son grade, pas son entêtement. Ses blessures non plus ne tiennent pas longtemps.|Trente ans de siège, aucun assaillant. Elle commençait à prendre le vide pour une ruse.|' +
    'Il souffle sur le feu, sur la soupe et sur les nerfs de tout le monde.|Muté aux forges pour avoir trop bien esquivé les corvées.|La chaleur a soudé son armure. Il dit que c\'est plus pratique.|Elle a forgé sa propre peau, ou peu s\'en faut. Les coups légers la font sourire.|Il plonge tout dans l\'eau froide : les lames, les mains, les mauvaises idées.|Son métal se referme tout seul. Elle prétend que c\'est une question de patience.|Il chante en rythme avec le marteau. Quand on le frappe, il garde la mesure.|Elle vit de ce que les autres laissent s\'éteindre, ton mana compris.|Son chef-d\'œuvre est une épée si lourde qu\'il faut neuf secondes pour la lever.|Le feu s\'est éteint une fois pendant sa garde. Elle l\'a rallumé avec elle-même.|' +
    'Il recopie le même livre depuis l\'enfance, et chuchote quand on tourne une page trop fort.|Elle classe les sorts par ordre alphabétique et efface les tiens au passage.|Il relie les livres avec du fil d\'ombre. Les coutures tiennent, lui, on ne l\'attrape jamais.|Il ferme tout ce qui s\'ouvre. Son bouclier est couvert de cire.|Ses histoires finissent toujours bien, surtout pour elle.|Il traque les livres échappés. Ils mordent, paraît-il, et ils boivent le mana.|Il n\'a pas dit un mot depuis vingt ans. Les étagères tombées sur lui n\'y ont rien changé.|Elle lit si froidement que l\'encre gèle et que les armures se fendent.|Il pose une question par coup reçu. Les réponses ne l\'intéressent pas.|Elle a lu tous les livres de la tour, puis elle a fermé les yeux pour ne pas en voir la fin.|' +
    'Il parle aux plantes, qui lui répondent en le recousant.|Elle a grandi entre les feuilles. Tu ne verras d\'elle que la flèche.|Ses tisanes remettent d\'aplomb n\'importe qui. Ne la laisse pas en boire une.|Il ne coupe qu\'une fois, mais il a appris à compter jusqu\'au bon moment.|Elle suit tes gestes comme une danse et te rend chaque pas.|Il chante une note de plus à chaque floraison. L\'air devient vite irrespirable.|Un peu dans ton verre, un peu dans ton mana. Elle appelle cela assaisonner.|Aucun mauvais sort ne prend racine sur lui. Il désherbe.|Elle garde une fontaine où personne n\'ose boire. L\'eau est excellente.|Elle a planté une rose pour le roi. Il n\'est pas venu, et la rose a pris tout l\'étage.|' +
    'Il a les clefs de toutes les cellules, sauf de la sienne.|Elle s\'évade chaque matin et revient chaque soir, faute de mieux.|Les cris l\'ennuient. C\'est quand il est blessé qu\'il devient consciencieux.|Il compte les pierres du mur. À chaque erreur, il recommence, un peu plus fort.|Il écoute tout et ne laisse parler personne.|Elle rate rarement. Quand on la rate, elle ne rate jamais.|Son trousseau pèse le poids d\'un homme. Il sait quelle clef ouvre ton armure.|Il est très ponctuel. On peut régler sa montre sur sa hache.|Elle demande pardon pour chaque coup, puis se soigne, puis recommence.|Il a rendu son visage le jour où on lui a demandé de garder un innocent.|' +
    'Sa leçon tient en un mot : riposte. Il la donne à chaque coup reçu.|Sa pointe trouve toujours la fente de l\'armure. S\'il n\'y en a pas, elle en fait une.|On ne l\'entend pas viser. On entend seulement le silence juste avant.|Il a gagné cent duels sans être touché une seule fois. Il en parle beaucoup.|Il annonce les combattants, et refuse qu\'on les diminue en sa présence.|Elle ne perd qu\'à la fin, et la fin la met très en colère.|Il répare des armures hantées. L\'une d\'elles a fini par le porter, lui.|Quinze ans, un bouclier deux fois trop grand, et pas la moindre peur.|Il a survécu à tout. C\'est devenu une mauvaise habitude.|Elle a formé tous les autres. Chaque coup qu\'elle rend est une correction.|' +
    'Il récite ses prières en se battant, avec des fautes, mais elles sont exaucées.|Quand elle tient la note, plus personne ne peut dire un mot.|Il chasse les démons, les états et les courants d\'air.|Il garde une boîte que nul n\'a jamais vue ouverte. Elle est vide, il le sait.|Elle a vu ta défaite. Elle n\'a pas précisé laquelle.|Chaque blessure le rapproche du ciel, dit-il. Il est déjà très haut.|Elle prie entre deux passes d\'armes. On la touche rarement au bon moment.|Il a fait le tour du monde à pied, en armure. Tes coups, il les prend pour de la pluie.|Elle annonce une faille dans ton destin, puis elle vise.|Il a un cierge pour chaque âme de la tour. Le tien est déjà allumé.|' +
    'Il tire la corde pendant neuf secondes. Quand la cloche tombe, tout tombe.|Elle n\'a pas dormi depuis la chute de la couronne. Elle voit venir jusqu\'aux rêves.|Il arrête le temps des autres pour que le sien tombe juste.|Une cloche, puis deux, puis dix. Au bout du compte, c\'est elle qui résonne.|À minuit, il rend au centuple ce qu\'on lui a fait dans la journée.|Son faucon rapporte des lettres, des anneaux, et parfois le mana des passants.|Il a remplacé tout ce qui grinçait en lui. Son bouclier se lève à l\'heure pile.|Il porte des nouvelles que personne ne veut lire. On l\'a tué trois fois ; il est toujours arrivé.|Elle connaît la place de chaque étoile et y remet tout ce qui dépasse.|Elle a promis au roi de sonner quand la couronne reviendrait. La corde lui brûle encore les mains.|' +
    'Il garde une porte ouverte. Il n\'a jamais demandé pourquoi.|Sous le premier masque, un second. Sous le second, un poignard.|Il décide qui parle devant le roi. Cela fait longtemps que plus personne ne parle.|Il a juré de mourir pour son roi. Il s\'y prépare avec beaucoup d\'énergie.|Il a cherché la couronne dans douze miroirs. Il a trouvé douze failles.|Elle a prêté serment à la reine. Il n\'y a pas de reine. Elle attend.|Il est le seul à avoir ri quand la couronne est tombée. Il rend chaque coup avec une révérence.|Il commande une armée de tapisseries. Son bras, lui, est bien réel.|Elle signe à la place du roi depuis si longtemps qu\'elle a oublié sa propre écriture.|Il a tout gardé, sauf la seule chose qu\'on lui demandait.'
  ).split('|');
  var EPILOGUE = 'La couronne n\'est pas en haut. Elle ne l\'a jamais été. Sous les caves, là où la tour prend racine, quelque chose brille encore.';

  /** Espaces insécables de la ponctuation française : un guillemet ne reste jamais seul en bout de ligne. */
  function fine(t) { return t.replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1'); }
  LORE = LORE.map(fine); SECTIONS.forEach(function (x) { for (var k in x) x[k] = fine(x[k]); });

  /** Étage de référence (1 à 100) : au-delà du centième, les adversaires sont ceux des étages 41 à 100. */
  function gabarit(n) { return n <= T.MAX ? n : 41 + ((n - T.MAX - 1) % 60); }

  // =====================================================================
  //  Étoiles
  // =====================================================================
  var B = AG.bestiaire = {
    VIE: 0.5,                      // seconde étoile : part de vie gardée
    VITE: 15, VITE_BOSS: 24,       // troisième étoile : durée du combat, en secondes (tests/etoiles.js mesure ce qu'elles demandent)
    RYTHME: { guerrier: 1.25, assassin: 1.3, archer: 0.93, barde: 1.05, mage: 0.85, paladin: 1.55 },   // les classes lentes ont plus de temps
    PALIERS: [15, 30],
    SECTIONS: SECTIONS, EPILOGUE: EPILOGUE,
    lore: function (n) { return LORE[gabarit(n) - 1] || ''; },
    gabarit: gabarit,
    /** Durée à ne pas dépasser pour la troisième étoile, en secondes entières. */
    duree: function (n, cls) { return Math.round((n % 10 === 0 ? B.VITE_BOSS : B.VITE) * (B.RYTHME[cls] || 1)); },
    /** Étoiles d'un combat gagné : masque 1 + 2 + 4. */
    masque: function (n, res, cls) { return res.vainqueur !== 'a' ? 0 : 1 + (res.a.pvFin / res.a.pvMax >= B.VIE ? 2 : 0) + (res.duree <= B.duree(n, cls) ? 4 : 0); },
    /** Étoiles obtenues à l'étage n : masque (0 à 7). */
    etoiles: function (p, n) { if (n > T.MAX || n > (p.tour.max || 0)) return 0; var s = p.tour.et; return (typeof s === 'string' ? Number(s.charAt(n - 1)) || 0 : 0) | 1; },
    nombre: function (m) { return (m & 1) + (m >> 1 & 1) + (m >> 2 & 1); },
    /** Étoiles d'une section (0 à 9). */
    section: function (p, s) { var t = 0, n; for (n = s * 10 + 1; n <= s * 10 + 10; n++) t += B.nombre(B.etoiles(p, n)); return t; },
    total: function (p) { var t = 0, s; for (s = 0; s < 10; s++) t += B.section(p, s); return t; },
    /** Note un combat de tour gagné. -> { masque (de l'étage), nouvelles (masque des étoiles gagnées à l'instant) } */
    noter: function (p, n, res) {
      if (n > T.MAX || res.vainqueur !== 'a') return null;
      var s = typeof p.tour.et === 'string' ? p.tour.et : '', avant = n <= (p.tour.max || 0) ? B.etoiles(p, n) : 0, m = avant | B.masque(n, res, p.cls);
      while (s.length < n) s += '0';
      p.tour.et = s.slice(0, n - 1) + m + s.slice(n); return { masque: m, nouvelles: m & ~avant };
    },
    /** Récompense d'un palier d'étoiles d'une section : { or, fragments, objet }. */
    recompense: function (s, i) {
      var or = 20 + 6 * (s * 10 + 10); return i === 0 ? { or: Math.round(or * 2.5), fragments: 20 + 12 * s, objet: false } : { or: Math.round(or * 4), fragments: 0, objet: true };
    },
    /** État d'un palier : 'recu', 'pret' ou 'attente'. */
    palier: function (p, s, i) { var r = p.tour.rs; return r && r[s + '.' + i] ? 'recu' : B.section(p, s) >= B.PALIERS[i] ? 'pret' : 'attente'; },
    aRecevoir: function (p) { var n = 0, s, i; for (s = 0; s < 10; s++) for (i = 0; i < 2; i++) if (B.palier(p, s, i) === 'pret') n++; return n; },
    /** Reçoit la récompense d'un palier. -> { or, fragments, objet } ou null */
    recevoir: function (p, s, i) {
      if (B.palier(p, s, i) !== 'pret') return null;
      if (!p.tour.rs || typeof p.tour.rs !== 'object') p.tour.rs = {};
      p.tour.rs[s + '.' + i] = 1; var x = B.recompense(s, i), n = s * 10 + 9, o = null, R = AG.regles;
      AG.etat.or += x.or; if (x.fragments) AG.etat.fragments = R.fragments() + x.fragments;
      if (x.objet) { o = AG.objets.butin({ etage: n, chance: 1, qualiteMin: 2, rang: T.rangRequis(n), graine: U.hash('etoiles|' + AG.etat.graine + '|' + p.id + '|' + s), adapte: R.profilButin(p, n) }); if (o) AG.etat.coffre.push(o); }
      AG.sauver(); return { or: x.or, fragments: x.fragments, objet: o };
    },

    // =====================================================================
    //  Bestiaire
    // =====================================================================
    /** Note une victoire contre l'adversaire de l'étage n (tour, ou écho des Profondeurs). */
    vaincu: function (p, n) { if (!p.best || typeof p.best !== 'object') p.best = {}; var g = gabarit(n); p.best[g] = (p.best[g] || 0) + 1; },
    victoires: function (p, n) { var v = p.best && p.best[n] > 0 ? Math.floor(p.best[n]) : 0; return Math.max(v, n <= (p.tour.max || 0) ? 1 : 0); },
    connu: function (p, n) { return B.victoires(p, n) > 0; },
    connus: function (p) { var t = 0, n; for (n = 1; n <= T.MAX; n++) if (B.connu(p, n)) t++; return t; }
  };
})();
