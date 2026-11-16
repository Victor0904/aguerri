/* Essais des objets mystère : node tests/mystere.js
   Prix (niveau, qualité), débit exact, un objet par achat, refus propres, déterminisme, anciennes sauvegardes, statistiques de rendement. */
'use strict';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', 'src');
global.localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js'].forEach(function (f) { require(path.join(src, f)); });
var AG = global.AG, U = AG.util, O = AG.objets, R = AG.regles, echecs = 0, hasard = 0, vraiHasard = Math.random;
Math.random = function () { hasard++; return vraiHasard(); };   // compte les appels : l'achat n'en fait aucun
var achatOrigine = R.acheterMystere, appelsHasardAchat = 0;
R.acheterMystere = function () { var avant = hasard, r = achatOrigine.apply(R, arguments); appelsHasardAchat += hasard - avant; return r; };
function verifier(c, m) { if (!c) { echecs++; console.log('  ECHEC : ' + m); } }
function titre(t) { console.log('\n=== ' + t + ' ==='); }
function joueur(rang, max, or, graine) {
  AG.etat = AG.nouvelEtat(); AG.etat.or = or; if (graine != null) AG.etat.graine = graine;
  var p = R.creerPerso({ nom: 'Essai', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.rang = rang; p.tour.max = max; return p;
}
function pad(s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; }

titre('Limites');
var p = joueur(0, 0, 0);
verifier(R.limitesMystere(p).nivMax === 5 && R.limitesMystere(p).qualiteMax === 2, 'perso neuf : niveau 5, Epique');
p = joueur(1, 13, 0); verifier(R.limitesMystere(p).nivMax === 18, 'rang C, étage 13 : niveau 18');
p = joueur(1, 40, 0); verifier(R.limitesMystere(p).nivMax === 20, 'borné par le rang C : 20');
p = joueur(2, 25, 0); verifier(R.limitesMystere(p).qualiteMax === 3, 'rang B : Légendaire');
p = joueur(3, 25, 0); verifier(R.limitesMystere(p).qualiteMax === 3, 'rang A : pas Mythique');
p = joueur(4, 45, 0); verifier(R.limitesMystere(p).qualiteMax === 4 && R.limitesMystere(p).nivMax === 50, 'rang S : Mythique, niveau 50');
p = joueur(8, 120, 0); verifier(R.limitesMystere(p).nivMax === 125, 'rang SSSS+ : sans borne de rang');

titre('Prix : croissants en niveau et en qualité');
p = joueur(8, 200, 1e9);
for (var q = 0; q < 5; q++) { var prec = 0; for (var n = 1; n <= 120; n++) { var pr = R.prixMystere(p, n, q); verifier(pr >= prec, 'prix non décroissant q' + q + ' niv ' + n); prec = pr; } }
[1, 5, 12, 30, 60, 100].forEach(function (n) { var l = []; for (var q = 0; q < 5; q++) l.push(R.prixMystere(p, n, q)); for (q = 1; q < 5; q++) verifier(l[q] > l[q - 1] * 2, 'qualité : prix plus que doublé niv ' + n + ' q' + q); console.log('niv ' + pad(n, 3) + ' : ' + l.map(function (x) { return pad(U.fmt(x), 8); }).join('')); });
verifier(R.prixMystere(p, 30, 1) === O.prixMystere(30, 1, 0.12), 'prix = formule');
verifier(R.prixMystere(joueur(0, 0, 0), 3, 2) === O.prixMystere(3, 2, 0), 'prix sans montée possible quand la qualité du dessus est fermée');

titre('Achat : débit, un objet, compteur, historique');
p = joueur(4, 40, 100000, 777);
var or0 = AG.etat.or, prix = R.prixMystere(p, 30, 2), c0 = AG.etat.coffre.length, r = R.acheterMystere(p, 30, 2);
verifier(r.ok && r.objet && r.prix === prix, 'achat ok');
verifier(AG.etat.or === or0 - prix, 'or débité exactement');
verifier(AG.etat.coffre.length === c0 + 1 && AG.etat.coffre[c0] === r.objet, 'un seul objet, dans le coffre');
verifier(AG.etat.mystere.n === 1 && AG.etat.mystere.hist.length === 1, 'compteur et historique');
verifier(r.objet.qualite >= 2 && r.objet.qualite <= 3 && r.monte === (r.objet.qualite === 3), 'qualité garantie');
verifier(r.objet.niv >= 28 && r.objet.niv <= 32, 'niveau à ±2');
for (var i = 0; i < 8; i++) R.acheterMystere(p, 10, 0);
verifier(AG.etat.mystere.hist.length === 5, 'historique limité à 5');

titre('Refus propres (état inchangé)');
function refus(nom, p, niv, q, attendu) {
  // l'horloge du jeu (etat.vu) et la régénération d'énergie avancent toutes seules : on les met de côté pour comparer
  var photo = function () { return JSON.stringify(AG.etat, function (k, v) { return (k === 'vu' || k === 'energieT' || k === 'energie' || k === 'visite') ? undefined : v; }); };
  var e = photo(), r = R.acheterMystere(p, niv, q);
  verifier(!r.ok && r.objet === null && typeof r.raison === 'string' && r.raison.length > 0, nom + ' refusé');
  verifier(photo() === e, nom + ' : état inchangé');
  if (attendu) verifier(r.raison.indexOf(attendu) >= 0, nom + ' : raison « ' + r.raison + ' »');
  console.log('  ' + nom + ' -> ' + r.raison);
}
p = joueur(0, 0, 100000); refus('niveau trop haut', p, 6, 0, 'maximum');
refus('niveau 0', p, 0, 0); refus('niveau décimal', p, 2.5, 0); refus('niveau texte', p, '3', 0); refus('qualité Légendaire interdite', p, 3, 3, 'Rang B'); refus('qualité Mythique interdite', p, 3, 4, 'Rang S'); refus('qualité 9', p, 3, 9); refus('qualité -1', p, 3, -1);
p = joueur(0, 0, 5); refus('or insuffisant', p, 5, 2, 'pièces d\'or');
verifier(AG.etat.or === 5 && AG.etat.coffre.length === 0, 'rien débité');
verifier(!R.acheterMystere(null, 3, 0).ok, 'sans personnage');
p = joueur(0, 0, R.prixMystere(joueur(0, 0, 0), 3, 0)); var exact = AG.etat.or; verifier(R.acheterMystere(p, 3, 0).ok && AG.etat.or === 0, 'or exactement égal au prix : accepté, bourse à 0 (' + exact + ')');

titre('Déterminisme');
function suite(graine) { var p = joueur(4, 40, 1e7, graine), l = []; for (var i = 0; i < 6; i++) l.push(R.acheterMystere(p, 30 + i, i % 4).objet); return l; }
var a = suite(42), b = suite(42), c = suite(43);
verifier(JSON.stringify(a) === JSON.stringify(b), 'même graine, mêmes objets');
verifier(JSON.stringify(a) !== JSON.stringify(c), 'autre graine, autres objets');
verifier(a[0].id !== a[1].id, 'deux achats, deux objets distincts');
// non rejouable : recharger la sauvegarde d'avant ne rejoue pas un tirage déjà fait ; le compteur est sauvegardé avec l'or
p = joueur(4, 40, 1e6, 5); var j1 = JSON.stringify(R.acheterMystere(p, 20, 1).objet), apres = JSON.parse(JSON.stringify(AG.etat)); var j2 = JSON.stringify(R.acheterMystere(p, 20, 1).objet);
verifier(j1 !== j2, 'même choix deux fois : objets différents'); verifier(apres.mystere.n === 1, 'compteur sauvegardé');
var e2 = AG.normaliser(JSON.parse(JSON.stringify(AG.etat))); AG.etat = e2; var p2 = AG.perso(); var j3 = JSON.stringify(R.acheterMystere(p2, 20, 1).objet); verifier(j3 !== j1 && j3 !== j2, 'après rechargement, le tirage suit');
verifier(appelsHasardAchat === 0, 'achat sans Math.random'); console.log('  Math.random appelé ' + appelsHasardAchat + ' fois pendant les achats');

titre('Anciennes sauvegardes');
var vieux = AG.nouvelEtat(); delete vieux.mystere; vieux.persos = [{ id: 'p_x', nom: 'V', race: 'humain', sexe: 'f', cls: 'guerrier', rang: 1, stats: { force: 9, precision: 9, intelligence: 9, reflexes: 9, endurance: 9, memoire: 9 }, equip: {}, tour: { max: 4 } }]; vieux.actif = 'p_x'; vieux.or = 50000;
var n = AG.normaliser(vieux); verifier(n.mystere && n.mystere.n === 0 && Array.isArray(n.mystere.hist), 'mystere ajouté'); AG.etat = n; verifier(R.acheterMystere(AG.perso(), 5, 1).ok, 'achat possible sur ancienne sauvegarde');
var sans = AG.nouvelEtat(); delete sans.mystere; AG.etat = sans; var ps = R.creerPerso({ nom: 'N', race: 'humain', sexe: 'f', cls: 'guerrier' }); sans.or = 1000; verifier(R.acheterMystere(ps, 3, 0).ok && sans.mystere.n === 1, 'achat sans champ mystere (toléré absent)');

titre('Bornes de qualité et de niveau sur 3000 achats par cas');
[[0, 0, 2], [2, 25, 3], [4, 45, 4]].forEach(function (cfg) {
  var p = joueur(cfg[0], cfg[1], 1e12), lim = R.limitesMystere(p), mal = 0;
  for (var q = 0; q <= cfg[2]; q++) for (var niv of [1, 3, lim.nivMax, Math.max(1, lim.nivMax - 1), Math.ceil(lim.nivMax / 2)]) for (var i = 0; i < 300; i++) {
    AG.etat.coffre.length = 0; var r = R.acheterMystere(p, niv, q), o = r.objet; if (!r.ok) { mal++; continue; }
    var e = O.ecartMystere(niv, lim.nivMax), okq = o.qualite === q || (o.qualite === q + 1 && q < lim.qualiteMax), okn = o.niv >= niv - e && o.niv <= niv + e && o.niv >= 1 && o.niv <= lim.nivMax;
    if (!okq || !okn || o.rang > p.rang || (o.qualite > lim.qualiteMax)) mal++;
  }
  verifier(mal === 0, 'rang ' + cfg[0] + ' : ' + mal + ' hors bornes');
});

titre('Rendement : prix payé, valeur estimée obtenue (rang SSSS+, 4000 achats par case)');
var NIVS = [5, 25, 60], N = 4000, QN = ['Commun', 'Rare', 'Epique', 'Légendaire', 'Mythique'];
console.log('niv  qualité     prix   valeur moy  rendement  gagnants  montée   pire   meilleur   (meilleur / prix)');
p = joueur(8, 200, 1e15, 2026);
NIVS.forEach(function (niv) {
  for (var q = 0; q < 5; q++) {
    var s = 0, g = 0, mo = 0, mn = 1e18, mx = 0, prix = R.prixMystere(p, niv, q);
    for (var i = 0; i < N; i++) {
      AG.etat.coffre.length = 0; var r = R.acheterMystere(p, niv, q); s += r.valeur; if (r.valeur > prix) g++; if (r.monte) mo++; mn = Math.min(mn, r.valeur); mx = Math.max(mx, r.valeur);
    }
    var rend = s / N / prix; if (niv >= 25) verifier(rend > 0.74 && rend < 0.86, 'rendement 74-86 % niv ' + niv + ' q' + q + ' : ' + Math.round(rend * 100));
    verifier(rend > 0.66 && rend < 0.9, 'rendement large niv ' + niv + ' q' + q);
    console.log(pad(niv, 3) + '  ' + (QN[q] + '          ').slice(0, 11) + pad(U.fmt(prix), 8) + pad(U.fmt(Math.round(s / N)), 12) + pad(Math.round(rend * 100) + ' %', 10) + pad(Math.round(100 * g / N) + ' %', 10) + pad(Math.round(100 * mo / N) + ' %', 8) + pad(U.fmt(mn), 8) + pad(U.fmt(mx), 10) + pad((mx / prix).toFixed(1) + ' x', 10));
  }
});
console.log(echecs ? '\n' + echecs + ' échec(s)' : '\nTout est bon.');
process.exit(echecs ? 1 : 0);
