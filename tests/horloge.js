/* Essais de l'horloge, de l'énergie et du repos : node tests/horloge.js
   Un tricheur avance ou recule l'heure de l'appareil ; le jeu ne doit jamais lui rendre plus qu'à un joueur honnête qui aurait ATTENDU le même temps
   (un saut de N jours vaut au plus un repos complet et un jour de parts, pas N jours), et aucune valeur ne doit sortir de ses bornes
   (énergie entre 0 et 100, heures de repos entre 0 et la durée choisie). Un joueur honnête dont l'heure a été corrigée (fuseau, heure d'été, appareil resté en avance)
   ne doit jamais rester bloqué plus de AG.HORLOGE.pardon (7 jours).
   Mesure du gain : total des caractéristiques d'un joueur qui agit au mieux (séances jusqu'à épuisement de l'énergie, repos de 8 h, réveil dès que possible).
   Référence « honnête » : le même joueur, sans tricher, qui joue toutes les heures pendant la durée de jeu atteinte par le tricheur. */
'use strict';
process.env.TZ = 'Europe/Paris';
global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
var path = require('path'), src = path.join(__dirname, '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) { require(path.join(src, f)); });
var AG = global.AG, R = AG.regles, ST = AG.STATS, HEURE = 3600000, JOUR = 86400000;
var T0 = new Date(2026, 10, 16, 9, 0, 0).getTime(), REEL = 0, OFFSET = 0, echecs = 0, essais = 0;
Date.now = function () { return T0 + REEL + OFFSET; };
AG.sauver = function () {};
AG.store.nuage = 'absent';
function verifier(c, m) { essais++; if (!c) { echecs++; console.log('  ÉCHEC : ' + m); } }
function titre(t) { console.log('\n=== ' + t + ' ==='); }

var bornes = { energie: 0 }, rr = 0;
function controle(p, quand) {
  var e = p.energie;
  verifier(isFinite(e) && e >= 0 && e <= AG.ENERGIE_MAX, quand + ' : énergie ' + e + ' hors de [0, 100]');
  if (p.repos) { var r = R.etatRepos(p); verifier(r.ecoule >= 0 && r.ecoule <= p.repos.heures * HEURE && r.reste >= 0, quand + ' : repos écoulé ' + r.ecoule + ' hors de [0, durée]'); }
  ST.forEach(function (s) { verifier(isFinite(p.stats[s]) && p.stats[s] >= 5, quand + ' : stat ' + s + ' = ' + p.stats[s]); });
}
function neuf() {
  REEL = 0; OFFSET = 0; rr = 0;
  AG.etat = AG.nouvelEtat(); AG.encheres._reset();
  var p = R.creerPerso({ nom: 'Essai', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.id = 'essai'; AG.etat.actif = 'essai';
  p.visite = { jour: AG.jour(), serie: 1, retour: null };
  return p;
}

/** Le joueur agit au mieux à l'instant présent. */
function agir(p, quand) {
  if (p.repos) { var e = R.etatRepos(p); if (e.fini) { var res = R.reveiller(p); verifier(res.heures >= 0 && res.heures <= 8, (quand || '') + ' : heures de réveil ' + res.heures); verifier(res.energie >= 0, (quand || '') + ' : énergie rendue ' + res.energie); } else controle(p, quand || 'repos'); }
  if (!p.repos) {
    while (R.depenser(p, AG.COUT_SEANCE)) { var s = ST[rr++ % 6]; R.terminerSeance(p, s, { niveau: 8, progression: 0.5 }); }
    if (p.energie < 10) R.coucher(p, 8);
  }
  controle(p, quand || 'agir');
}
function gain(p) { return R.total(p) - 30; }
/** Joueur honnête : agit toutes les heures pendant `ms` de temps de jeu. */
function honnete(ms) {
  var p = neuf(); agir(p, 'honnête');
  for (var t = 0; t < ms; t += HEURE) { REEL += Math.min(HEURE, ms - t); agir(p, 'honnête'); }
  return gain(p);
}
/** Durée de jeu atteinte par la triche (dernière heure vue moins l'heure de départ). */
function duree() { return AG.etat.vu - T0; }

function scenario(nom, fn, tolerance, apres) {
  var p = neuf(); agir(p, nom + ' (départ)');
  fn(p);
  var M = Math.max(duree(), 0), g = gain(p); if (apres) apres(p);
  var h = honnete(Math.ceil(M / HEURE) * HEURE);
  console.log(nom.padEnd(52) + ' gain ' + g.toFixed(1).padStart(7) + '  honnête sur la même durée de jeu (' + (M / JOUR).toFixed(2) + ' j) ' + h.toFixed(1).padStart(7));
  verifier(g <= h + (tolerance || 0.01), nom + ' : gain ' + g.toFixed(2) + ' supérieur à celui d\'un joueur honnête (' + h.toFixed(2) + ')');
  return p;
}
function avance(ms) { OFFSET += ms; }

titre('Avances d\'horloge (puis jeu au mieux, puis retour à l\'heure normale)');
[['avance de 1 heure', HEURE], ['avance de 1 jour', JOUR], ['avance de 8 jours', 8 * JOUR], ['avance de 400 jours', 400 * JOUR]].forEach(function (c) {
  scenario(c[0], function (p) {
    REEL += 60000; avance(c[1]); agir(p, c[0]); agir(p, c[0] + ' (2)');
    OFFSET = 0; agir(p, 'retour'); REEL += HEURE; agir(p, 'retour +1 h');
  });
});

titre('Un saut de N jours = au plus un repos complet et un jour de parts');
[1, 8, 400].forEach(function (n) {
  var p = neuf(); agir(p, 'départ'); var g0 = gain(p), e0 = p.entr.jour;
  REEL += 60000; avance(n * JOUR);
  var res = null; if (p.repos) res = R.reveiller(p);
  var avantSeances = p.suivi.seances; while (R.depenser(p, AG.COUT_SEANCE)) R.terminerSeance(p, ST[rr++ % 6], { niveau: 8, progression: 0.5 });
  var faites = p.suivi.seances - avantSeances;
  verifier(faites <= 10, 'saut de ' + n + ' jours : ' + faites + ' séances (au plus 10 : 100 d\'énergie)');
  verifier(p.energie <= AG.ENERGIE_MAX, 'énergie bornée');
  console.log('saut de ' + String(n).padStart(3) + ' jours : ' + faites + ' séances immédiates, énergie rendue ' + (res ? Math.round(res.energie) : 0) + ', jour de parts : ' + (p.entr.jour !== e0 ? 'nouveau (1 seul)' : 'même'));
});

titre('Recul de l\'horloge pendant un repos (ancien bug : énergie -2 650)');
(function () {
  var p = neuf(); while (R.depenser(p, 10)) R.terminerSeance(p, ST[rr++ % 6], { niveau: 8, progression: 0.5 });
  var avant = p.energie; avance(30 * JOUR); R.coucher(p, 8); controle(p, 'couché dans le futur');
  OFFSET = 0;   // retour à l'heure normale : -30 jours
  var r = R.etatRepos(p); verifier(r.ecoule === 0 && r.reste === 8 * HEURE, 'repos : écoulé 0 après le recul (ecoule=' + r.ecoule + ')');
  REEL += 3 * HEURE; r = R.etatRepos(p); verifier(r.ecoule === 0, 'toujours figé tant que l\'heure vue n\'est pas rattrapée');
  var res = R.reveiller(p); verifier(res.heures === 0 && res.energie === 0 && !res.complet, 'réveil anticipé pendant le gel : 0 heure, 0 énergie (heures=' + res.heures + ', énergie=' + res.energie + ')');
  controle(p, 'après réveil'); verifier(p.energie >= avant - 1e-9, 'l\'énergie n\'a pas baissé');
  console.log('énergie après réveil pendant le gel : ' + p.energie.toFixed(1));
  // la même chose avec un recul brutal de 400 jours après le coucher
  var q = neuf(); while (R.depenser(q, 10)) R.terminerSeance(q, ST[rr++ % 6], { niveau: 8, progression: 0.5 });
  R.coucher(q, 6); OFFSET = -400 * JOUR; var r2 = R.etatRepos(q); verifier(r2.ecoule >= 0 && r2.ecoule <= 6 * HEURE, 'recul de 400 jours : écoulé borné'); var res2 = R.reveiller(q); verifier(res2.heures >= 0 && q.energie >= 0 && q.energie <= 100, 'recul de 400 jours : réveil borné (énergie ' + q.energie + ')');
  OFFSET = 0;
})();

titre('Recul hors repos : rien n\'est rendu');
(function () {
  var p = neuf(); agir(p); var e0 = p.energie, j0 = p.entr.jour, n0 = p.suivi.seances, g0 = gain(p), vu0 = AG.etat.vu;
  avance(-5 * JOUR); REEL += 2 * HEURE;
  verifier(Math.abs(p.energie - e0) < 1e-9, 'pas de régénération pendant le gel (' + p.energie + ' contre ' + e0 + ')');
  verifier(R.partDuJour(p, 'force') === AG.PARTS_JOUR[Math.min(p.entr.n.force, 4)] * R.coefProgramme(p, 'force'), 'pas de nouveau jour de parts');
  verifier(!R.depenser(p, 10) || p.energie >= 0, 'énergie non négative');
  verifier(AG.etat.vu === vu0, 'l\'heure vue ne recule pas');
  verifier(gain(p) === g0, 'aucun gain');
  OFFSET = 0;
})();

titre('Aller-retour répété 50 fois');
[['+1 jour (50 fois)', function (i) { return JOUR; }], ['+2 heures (50 fois)', function (i) { return 2 * HEURE; }], ['+400 jours (50 fois)', function (i) { return 400 * JOUR; }], ['+1 à 9 jours en alternance (50 fois)', function (i) { return (i % 9 + 1) * JOUR; }], ['+8 jours puis +3 jours (50 fois)', function (i) { return (i % 2 ? 3 : 8) * JOUR; }]].forEach(function (c) {
  scenario('aller-retour ' + c[0], function (p) {
    for (var i = 0; i < 50; i++) {
      REEL += 60000; avance(c[1](i)); agir(p, 'aller ' + i);
      OFFSET = 0; agir(p, 'retour ' + i);
    }
  });
});

titre('Avance par étapes d\'un jour (tour d\'horloge complet, puis retour)');
[10, 40].forEach(function (n) {
  scenario('avance de ' + n + ' jours, un jour à la fois, puis retour', function (p) {
    for (var i = 1; i <= n; i++) { REEL += 60000; OFFSET = i * JOUR; agir(p, 'étape ' + i); }
    OFFSET = 0; agir(p, 'retour');
  }, 0.01, function (p) {
    // après le retour, un joueur honnête n'est pas bloqué plus de 7 jours : le jeu se remet en marche
    var t0 = AG.maintenant(), reprise = null;
    for (var h = 1; h <= 30 * 24 && reprise == null; h++) { REEL += HEURE; if (AG.maintenant() > t0) reprise = h; }
    console.log('   le jeu repart après ' + (reprise / 24).toFixed(1) + ' jour(s) de temps réel');
    verifier(reprise != null && reprise <= 7 * 24 + 1, 'blocage de ' + n + ' jours : repart au plus après 7 jours (' + reprise + ' h)');
  });
});

titre('Joueur honnête : fuseau, heure d\'été, appareil resté en avance');
[['heure d\'été (-1 h)', -HEURE], ['changement de fuseau (-9 h)', -9 * HEURE], ['changement de fuseau (-14 h)', -14 * HEURE], ['appareil resté 40 jours en avance, corrigé', -40 * JOUR], ['appareil resté 400 jours en avance, corrigé', -400 * JOUR]].forEach(function (c) {
  var p = neuf(); agir(p); REEL += 5 * HEURE; OFFSET = -c[1]; agir(p);   // l'appareil est resté en avance, le jeu l'a vu
  OFFSET = 0; var t0 = AG.maintenant(), reprise = null;
  for (var h = 1; h <= 40 * 24 && reprise == null; h++) { REEL += HEURE; if (AG.maintenant() > t0) reprise = h; }
  console.log(c[0].padEnd(48) + ' le jeu repart après ' + (reprise / 24).toFixed(2) + ' jour(s)');
  var attendu = Math.min(-c[1], 7 * JOUR) + 24 * HEURE;
  verifier(reprise != null && reprise * HEURE <= attendu, c[0] + ' : blocage ' + reprise + ' h au-delà de ' + attendu / HEURE + ' h');
  controle(p, c[0]);
});

titre('Le pardon ne sert qu\'une fois par 30 jours, et le blocage ne dépasse jamais 30 jours');
(function () {
  var p = neuf(); agir(p); REEL += HEURE;
  OFFSET = 40 * JOUR; agir(p); OFFSET = 0; var t0 = AG.maintenant(), r1 = null;
  for (var h = 1; h <= 40 * 24 && r1 == null; h++) { REEL += HEURE; if (AG.maintenant() > t0) r1 = h; }
  var dec = AG.etat.dec; verifier(dec > 0, 'décalage entier de jours posé (' + dec / JOUR + ' j)'); verifier(dec % JOUR === 0, 'décalage multiple de 24 h');
  // 2e erreur dans les 30 jours : plus de pardon, mais plafonné à 30 jours
  OFFSET = 20 * JOUR; agir(p); OFFSET = 0; var t1 = AG.maintenant(), r2 = null;
  for (h = 1; h <= 45 * 24 && r2 == null; h++) { REEL += HEURE; if (AG.maintenant() > t1) r2 = h; }
  console.log('premier pardon : repart après ' + (r1 / 24).toFixed(1) + ' j ; seconde erreur de 20 j : repart après ' + (r2 / 24).toFixed(1) + ' j');
  verifier(r1 <= 7 * 24 + 1, 'premier pardon : au plus 7 jours'); verifier(r2 > 7 * 24 && r2 <= 30 * 24 + 1, 'seconde erreur (20 jours) dans les 30 jours : pas de nouveau pardon, mais au plus 30 jours (' + r2 / 24 + ' j)');
})();

titre('Rattrapage d\'absence : une fois par 30 jours, impossible à rejouer en avançant l\'heure');
(function () {
  var p = neuf(); agir(p); var accueils = 0, jours = 0;
  for (var i = 0; i < 20; i++) {   // 20 sauts de 4 jours, sans revenir en arrière
    REEL += 60000; avance(4 * JOUR); jours += 4; R.visite(p); if (p.visite.retour) accueils++;
    controle(p, 'accueil ' + i);
  }
  console.log('20 sauts de 4 jours (80 jours) : ' + accueils + ' accueil(s) de retour');
  verifier(accueils <= Math.ceil(jours / AG.ACCUEIL_INTERVALLE), 'au plus un accueil par ' + AG.ACCUEIL_INTERVALLE + ' jours (' + accueils + ' pour ' + jours + ' jours)');
  var q = neuf(); agir(q); REEL += 60000; avance(5 * JOUR); R.visite(q); verifier(!!q.visite.retour, 'une vraie absence de 5 jours donne bien l\'accueil'); verifier(q.energie === 100 || q.repos, 'énergie pleine à l\'accueil');
})();

titre('Horloge des enchères (même règle)');
(function () {
  var h = { }; var base = 1.78e12, t = AG.horloge(h, base); verifier(t === base, 'premier appel');
  t = AG.horloge(h, base + 400 * JOUR); verifier(t === base + 400 * JOUR, 'avance acceptée');
  t = AG.horloge(h, base); verifier(t === base + 400 * JOUR, 'recul : gelé à la dernière heure vue (pardon d\'abord : retard > 7 j)' + ' ' + (t - base) / JOUR);
})();

titre('Régénération, sommeil et sieste');
(function () {
  var p = neuf(); while (R.depenser(p, 10)) R.terminerSeance(p, ST[rr++ % 6], { niveau: 8, progression: 0.5 }); p.energie = 0;
  var lp = R.programmes(p); p.progChoix = { jour: AG.jour(), idx: lp[0].type === 'repos' ? 1 : 0 };
  var e0 = p.energie; REEL += 5 * HEURE; var eveille = p.energie - e0; verifier(Math.abs(eveille - 15) < 1e-6, 'éveillé : 3 par heure (5 h -> ' + eveille + ')');
  REEL += 20 * HEURE; verifier(p.energie <= AG.REGEN.plafond + 1e-9, 'éveillé : plafond ' + AG.REGEN.plafond);
  console.log('énergie rendue par un repos de n heures :', AG.REPOS.energie.join(' '), ' | par heure :', AG.REPOS.energie.map(function (v, i) { return i ? (v / i).toFixed(1) : '-'; }).join(' '));
  var prev = 0; for (var h = 1; h <= 8; h++) { var par = AG.REPOS.energie[h] / h; verifier(par > prev - 1e-9, 'rendement par heure croissant (' + h + ' h)'); prev = par; verifier(par > AG.REGEN.parHeure, 'dormir ' + h + ' h rend plus qu\'éveillé'); }
  verifier(AG.REPOS.energie[8] === 100, 'une nuit de 8 h remplit');
  // enchaîner des siestes d'1 h ne bat pas un vrai sommeil long : 8 siestes d'1 h (8 h) contre une nuit de 8 h
  verifier(8 * AG.REPOS.energie[1] < AG.REPOS.energie[8] / 2, '8 siestes d\'1 h (' + 8 * AG.REPOS.energie[1] + ') rendent moins de la moitié d\'une nuit de 8 h');
  verifier(R.bonusBienRepose(3) === 0 && R.bonusBienRepose(4) > 0, 'Bien reposé à partir de 4 h');
  // un seul bonus par jour
  var q = neuf(); R.coucher(q, 4); REEL += 4 * HEURE; var a = R.reveiller(q); verifier(a.bonus > 0, 'premier repos de 4 h : bonus ' + a.bonus);
  R.coucher(q, 5); REEL += 5 * HEURE; var b = R.reveiller(q); verifier(b.bonus === 0 && b.dejaPris, 'deuxième repos le même jour : pas de second bonus');
  REEL += 24 * HEURE; R.coucher(q, 4); REEL += 4 * HEURE; var c = R.reveiller(q); verifier(c.bonus > 0, 'le lendemain : de nouveau un bonus');
  // une sieste d'1 h : pas de bonus
  var s = neuf(); R.coucher(s, 1); REEL += HEURE; var sr = R.reveiller(s); verifier(sr.bonus === 0 && Math.abs(sr.energie - 5) < 1e-9 || s.energie >= 5, 'sieste d\'1 h : pas de bonus, 5 d\'énergie');
})();

console.log('\n' + (echecs ? echecs + ' ÉCHEC(S) sur ' + essais + ' vérifications' : 'TOUT PASSE (' + essais + ' vérifications)'));
process.exit(echecs ? 1 : 0);
