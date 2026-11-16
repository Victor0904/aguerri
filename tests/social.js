/* Essais du social (src/social.js), de la puissance affichée et du boss de guilde : node tests/social.js
   - les 48 personnages gérés par le jeu progressent tous (même les « stagnants »), sans plafond commun ;
   - un personnage neuf trouve au moins deux adversaires à sa portée parmi les trois proposés pendant ses dix premiers combats d'arène ;
   - la puissance affichée tient compte des niveaux de compétence 11 à 20 (personnage du joueur, personnages gérés par le jeu, boss) ;
   - les points de vie du boss de guilde ne dépendent plus de l'équipement, des sorts ni des caractéristiques du moment. */
'use strict';
process.env.TZ = 'Europe/Paris';
global.window = global;
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
var path = require('path'), src = path.join(__dirname, '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) { require(path.join(src, f)); });
var AG = global.AG, R = AG.regles, So = AG.social, U = AG.util, JOUR = 86400000, echecs = 0, essais = 0;
var T0 = new Date(2026, 10, 16, 9, 0, 0).getTime(), TEMPS = T0;
Date.now = function () { return TEMPS; };
AG.sauver = function () {}; AG.store.nuage = 'absent';
function verifier(c, m) { essais++; if (!c) { echecs++; console.log('  ÉCHEC : ' + m); } }
function titre(t) { console.log('\n=== ' + t + ' ==='); }
function neuf(graine, cls) {
  TEMPS = T0; AG.etat = AG.nouvelEtat(); AG.etat.graine = graine || 1;
  var p = R.creerPerso({ nom: 'Essai', race: 'humain', sexe: 'f', cls: cls || 'guerrier' }); p.id = 'essai' + (graine || 1); AG.etat.actif = p.id;
  return p;
}
function aJour(n) { TEMPS = T0 + n * JOUR; }

titre('Les 48 personnages gérés par le jeu progressent tous');
(function () {
  var p = neuf(1), snap = function (d) { aJour(d); return So.bots().map(function (b) { return { id: b.id, total: b.total, rythme: b.rythme }; }); };
  var s0 = snap(0), s60 = snap(60), s365 = snap(365);
  var immobiles = s0.filter(function (b, i) { return s365[i].total - b.total < 1; }).length;
  var stag = s0.filter(function (b) { return b.rythme === 'stagnant'; }), stagMobiles = stag.filter(function (b, i) { var k = s0.indexOf(b); return s365[k].total > b.total + 5; }).length;
  var tot365 = s365.map(function (b) { return b.total; }).sort(function (a, b) { return b - a; });
  var egaux = 0; for (var i = 1; i < tot365.length; i++) if (Math.abs(tot365[i] - tot365[i - 1]) < 0.5) egaux++;
  var enHaut = tot365.filter(function (t) { return t >= 2999 && t <= 3001; }).length;
  console.log('personnages : ' + s0.length + ' ; immobiles de J0 à J365 : ' + immobiles + ' ; « stagnants » : ' + stag.length + ' dont ' + stagMobiles + ' avancent de plus de 5 points en un an');
  console.log('J365 : minimum ' + Math.round(tot365[tot365.length - 1]) + ', médiane ' + Math.round(tot365[24]) + ', maximum ' + Math.round(tot365[0]) + ' ; totaux identiques à 0,5 près : ' + egaux + ' ; pile à 3 000 : ' + enHaut);
  verifier(s0.length === 48, '48 personnages');
  verifier(immobiles === 0, 'aucun personnage immobile sur un an (' + immobiles + ')');
  verifier(stagMobiles === stag.length, 'même les stagnants avancent');
  verifier(egaux === 0 && enHaut === 0, 'aucun plafond commun (' + egaux + ' égaux, ' + enHaut + ' à 3 000)');
  var progres = s60.filter(function (b, i) { return b.total > s0[i].total; }).length; verifier(progres === 48, 'tous progressent dès J60 (' + progres + ')');
})();

titre('Un personnage neuf : au moins deux adversaires à sa portée sur trois, pendant ses dix premiers combats d\'arène');
(function () {
  var pires = 9, somme = 0, n = 0, jouablesWin = [];
  ['guerrier', 'mage', 'archer', 'paladin', 'barde', 'assassin'].forEach(function (cls) {
    for (var g = 1; g <= 4; g++) {
      var p = neuf(g * 7 + cls.length, cls); aJour(0);
      for (var k = 0; k < 10; k++) {
        // une séance de niveau 6 à 8 entre deux combats, comme un débutant qui apprend
        R.terminerSeance(p, AG.STATS[k % 6], { niveau: 6 + (k % 3), progression: 0.5 });
        var l = So.adversaires(p, k), maP = R.puissance(p), a = l.filter(function (e) { return So.aPortee(p, e, maP); });
        pires = Math.min(pires, a.length); somme += a.length; n++;
        verifier(l.length === 3, 'trois adversaires proposés');
        verifier(a.length >= 2, cls + ' graine ' + g + ' combat ' + (k + 1) + ' : ' + a.length + ' adversaire(s) à portée sur 3');
        // taux de victoire du moins fort des adversaires à portée
        var meilleur = 0; a.forEach(function (e) { var w = 0; for (var i = 0; i < 20; i++) if (AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), e.combattant, 77 + i * 13 + k, { sansJournal: true }).vainqueur === 'a') w++; meilleur = Math.max(meilleur, w / 20); });
        jouablesWin.push(meilleur);
        // il attaque le premier adversaire à portée
        var adv = a[0] || l[0], res = AG.combat.simuler(R.combattant(p, { usage: 'attaque' }), adv.combattant, 500 + k, { sansJournal: true });
        So.finAttaque(p, adv, res, 500 + k, null);
      }
    }
  });
  jouablesWin.sort(function (a, b) { return a - b; });
  console.log('adversaires à portée par proposition : minimum ' + pires + ', moyenne ' + (somme / n).toFixed(2) + ' ; meilleur taux de victoire contre ces adversaires : médiane ' + Math.round(100 * jouablesWin[Math.floor(jouablesWin.length / 2)]) + ' %, 10e centile ' + Math.round(100 * jouablesWin[Math.floor(jouablesWin.length * 0.1)]) + ' %');
  verifier(pires >= 2, 'jamais moins de deux adversaires à portée');
  verifier(jouablesWin[Math.floor(jouablesWin.length * 0.1)] >= 0.4, 'au moins un adversaire à portée battu 40 % du temps ou plus, 9 fois sur 10');
})();

titre('Puissance affichée : niveaux de compétence 11 à 20');
(function () {
  var p = neuf(3); for (var i = 0; i < 400; i++) R.terminerSeance(p, AG.STATS[i % 6], { niveau: 12, progression: 0.5 });
  p.rang = 5; p.tour.max = 60; p.comps.equipees = R.configDefaut(p);
  var ids = p.comps.equipees.map(function (c) { return c.id; });
  var mesure = function (niv) { ids.forEach(function (id) { p.comps.niv[id] = niv; }); return R.puissance(p); };
  var p1 = mesure(1), p10 = mesure(10), p15 = mesure(15), p20 = mesure(20);
  console.log('puissance avec les sorts équipés au niveau 1 / 10 / 15 / 20 : ' + p1 + ' / ' + p10 + ' / ' + p15 + ' / ' + p20 + ' (+' + (100 * (p20 / p10 - 1)).toFixed(1) + ' % du niveau 10 au niveau 20)');
  verifier(p10 > p1 && p15 > p10 && p20 > p15, 'la puissance monte jusqu\'au niveau 20');
  verifier(p20 / p10 > 1.04 && p20 / p10 < 1.3, 'du niveau 10 au niveau 20 : de +4 à +30 % de puissance affichée');
  // personnages gérés par le jeu : les niveaux montent avec le total
  aJour(0); var niv = function (d) { aJour(d); var b = So.bots().slice().sort(function (a, b) { return b.total - a.total; })[0]; return b.combattant.competences.map(function (c) { return c.niv; }); };
  var n0 = niv(0), n365 = niv(365);
  console.log('niveau des sorts du meilleur personnage géré par le jeu : jour 0 -> ' + n0.join('/') + ' ; jour 365 -> ' + n365.join('/'));
  verifier(Math.min.apply(null, n365) > 10, 'le meilleur personnage géré dépasse le niveau 10 à terme');
  verifier(Math.max.apply(null, n365) <= 20, 'jamais au-dessus du niveau 20');
  aJour(0); var bas = So.bots().slice().sort(function (a, b) { return a.total - b.total; })[0]; verifier(bas.combattant.competences.every(function (c) { return c.niv <= 2; }), 'un débutant géré a des sorts de niveau 1 ou 2');
  // boss : compétences au-dessus du niveau 10 aux hauts rangs
  var bo = So._combattantBoss(5, 8).combattant; console.log('sorts du boss au rang SSSS+ : niveau ' + bo.competences[0].niv); verifier(bo.competences[0].niv > 10, 'le boss de rang SSSS+ a des sorts au-dessus du niveau 10');
  // un vrai joueur distant avec des sorts de niveau 15 n'est plus ramené à 10 : la borne du lecteur est 20
  verifier(/U\.borner\(x\.niv \| 0, 1, 20\)/.test(require('fs').readFileSync(path.join(src, 'social.js'), 'utf8')), 'les joueurs distants gardent leurs niveaux de sort jusqu\'à 20');
})();

titre('Boss de guilde : points de vie non manipulables');
(function () {
  var p = neuf(5); for (var i = 0; i < 300; i++) R.terminerSeance(p, AG.STATS[i % 6], { niveau: 10, progression: 0.5 });
  p.rang = 4; So.rejoindre(So.GUILDES[0].id); So.majSemaineGuilde();
  var g = AG.etat.guilde, sem = AG.semaine();
  // équipement complet puis rien : mêmes points de vie
  var gen = AG.objets.generer; AG.objets.SLOTS.forEach(function (sl) { p.equip[sl] = gen({ niv: 45, qualite: 3, slot: sl, graine: 9 + sl.length }); });
  g.bossPv = null; var pvPleine = So._pvBoss(p, g, sem);
  var sauve = {}; AG.objets.SLOTS.forEach(function (sl) { sauve[sl] = p.equip[sl]; p.equip[sl] = null; });
  p.comps.equipees = []; g.bossPv = null; var pvNue = So._pvBoss(p, g, sem);
  AG.objets.SLOTS.forEach(function (sl) { p.equip[sl] = sauve[sl]; }); p.comps.equipees = R.configDefaut(p);
  ST: { var q = p.stats; var sv = JSON.parse(JSON.stringify(q)); AG.STATS.forEach(function (s) { q[s] = 5; }); g.bossPv = null; var pvFaible = So._pvBoss(p, g, sem); AG.STATS.forEach(function (s) { q[s] = sv[s]; }); }
  console.log('PV du boss (rang S) : joueur équipé ' + U.fmt(pvPleine) + ' ; sans équipement ni sorts ' + U.fmt(pvNue) + ' ; caractéristiques à 5 : ' + U.fmt(pvFaible));
  verifier(pvPleine === pvNue && pvNue === pvFaible, 'les PV du boss ne dépendent ni de l\'équipement, ni des sorts, ni des caractéristiques');
  verifier(pvPleine > 100000, 'PV du boss raisonnables (' + pvPleine + ')');
  // figés pour la semaine
  g.bossPv = null; var a = So._pvBoss(p, g, sem); AG.objets.SLOTS.forEach(function (sl) { p.equip[sl] = null; }); var b = So._pvBoss(p, g, sem); verifier(a === b, 'figés pour la semaine');
})();

console.log('\n' + (echecs ? echecs + ' ÉCHEC(S) sur ' + essais + ' vérifications' : 'TOUT PASSE (' + essais + ' vérifications)'));
process.exit(echecs ? 1 : 0);
