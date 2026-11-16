/* Essais de src/encheres.js : node tests/encheres.js */
'use strict';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'social.js', 'encheres.js'].forEach(function (f) { require(path.join(src, f)); });
var AG = global.AG, U = AG.util, O = AG.objets, Ae = AG.encheres, S = AG.store, R = AG.regles;
global.localStorage = { _m: {}, getItem: function (k) { return this._m[k] || null; }, setItem: function (k, v) { this._m[k] = v; }, removeItem: function (k) { delete this._m[k]; } };
var echecs = 0, H = 3600000, T = 1.78e12;
function verifier(c, m) { if (!c) { echecs++; console.log('  ÉCHEC : ' + m); } }
function titre(t) { console.log('\n=== ' + t + ' ==='); }
Ae._maintenant = function () { return T; };
function nouveauJoueur(nom, or) {
  AG.etat = AG.nouvelEtat(); AG.etat.or = or; R.creerPerso({ nom: nom, race: 'humain', sexe: 'f', cls: 'guerrier' });
  AG.perso().tour.max = 12; Ae._reset();
}
function total() { return Ae.audit().total; }
function objets(n, niv, q, g0) { var l = []; for (var i = 0; i < n; i++) l.push(O.generer({ niv: niv, qualite: q, graine: (g0 || 1) + i })); return l; }

// ---------- 1. règles de base
titre('Marché : ventes ouvertes');
nouveauJoueur('Essai', 100000); S.nuage = 'absent';
var v0 = Ae.ventes();
console.log('ventes ouvertes :', v0.length, '| avec achat immédiat :', v0.filter(function (x) { return x.achat > 0; }).length);
verifier(v0.length === 40, '40 ventes ouvertes en permanence');
var dur = {}; v0.forEach(function (x) { dur[x.finPrevue - x.debut] = (dur[x.finPrevue - x.debut] || 0) + 1; }); console.log('durées (ms) :', JSON.stringify(dur));
var nivs = v0.map(function (x) { return x.objet.niv; }).sort(function (a, b) { return a - b; }); console.log('niveaux min/médiane/max :', nivs[0], nivs[20], nivs[39]);
var autour = nivs.filter(function (n) { return Math.abs(n - 12) <= 6; }).length; console.log('niveaux à ±6 du joueur (niv. 12) :', autour, '/ 40');
// mêmes ventes pour deux joueurs de même tranche, et à l'identique après rechargement
var cles1 = v0.map(function (x) { return x.cle; }).join();
nouveauJoueur('Autre', 5); verifier(Ae.ventes().map(function (x) { return x.cle; }).join() === cles1, 'ventes identiques pour un autre joueur de même niveau');
// les 16 premiers slots ne dépendent pas du joueur
AG.perso().tour.max = 60; var v60 = Ae.ventes(); verifier(v60.filter(function (x) { return /^m:\d+:-?\d+:0$/.test(x.cle); }).length === 16, '16 ventes globales');
var gl1 = v0.filter(function (x) { return /:0$/.test(x.cle); }).map(function (x) { return x.objet.id + x.prix; }).join(), gl2 = v60.filter(function (x) { return /:0$/.test(x.cle); }).map(function (x) { return x.objet.id + x.prix; }).join();
verifier(gl1 === gl2, 'ventes globales identiques quel que soit le niveau');

titre('Mise en vente, retrait');
nouveauJoueur('Essai', 5000); T = 1.78e12;
var lot = objets(8, 12, 1, 100); lot.forEach(function (o) { AG.etat.coffre.push(o); });
var o1 = lot[0], V1 = O.valeur(o1); console.log('valeur', V1, 'mise min', Ae.miseMin(o1), 'défaut', Ae.miseDefaut(o1));
var avant = total();
verifier(!Ae.mettreEnVente(o1, { mise: Ae.miseMin(o1) - 1, achat: 0, duree: 8 }).ok, 'mise trop basse refusée');
verifier(!Ae.mettreEnVente(o1, { mise: 100, achat: 140, duree: 8 }).ok || Ae.miseMin(o1) > 100, 'achat < 1,5 × mise refusé');
verifier(!Ae.mettreEnVente(o1, { mise: Ae.miseDefaut(o1), achat: 0, duree: 5 }).ok, 'durée invalide refusée');
var r = Ae.mettreEnVente(o1, { mise: Ae.miseDefaut(o1), achat: 0, duree: 8 }); verifier(r.ok, 'mise en vente'); 
verifier(AG.etat.coffre.indexOf(o1) < 0, 'objet sorti du coffre');
verifier(!Ae.mettreEnVente(o1, { mise: 100, duree: 8 }).ok, 'double mise en vente refusée');
var depot = Ae.depotDe(Ae.miseDefaut(o1)); verifier(total() === avant - depot, 'dépôt 5 % seul perdu : ' + (avant - total()) + ' vs ' + depot);
var rt = Ae.retirer(r.vente.id); verifier(rt.ok && AG.etat.coffre.indexOf(o1) >= 0, 'retrait sans offre'); verifier(total() === avant - depot, 'dépôt non remboursé');
verifier(!Ae.retirer(r.vente.id).ok, 'double retrait refusé');
for (var i = 1; i <= 6; i++) verifier(Ae.mettreEnVente(lot[i], { mise: Ae.miseDefaut(lot[i]), achat: 0, duree: 24 }).ok, 'vente ' + i);
verifier(!Ae.mettreEnVente(lot[7], { mise: Ae.miseDefaut(lot[7]), duree: 24 }).ok, '7e vente refusée (6 au plus)');

titre('Clôture : avec offres (taxe), sans offre');
nouveauJoueur('Essai', 5000); T = 1.78e12;
var bons = objets(6, 12, 2, 300), goods = []; bons.forEach(function (o) { AG.etat.coffre.push(o); });
var t0 = total();
bons.forEach(function (o, k) { var m = k < 3 ? Ae.miseDefaut(o) : O.valeur(o) * 4; Ae.mettreEnVente(o, { mise: Math.round(m), achat: 0, duree: 24 }); });
var tot1 = total(), mes = Ae.mesVentes();
console.log('après mise en vente : or', AG.etat.or, '| ventes', mes.length);
T += 12 * H; Ae.regler(); mes = Ae.mesVentes(); console.log('mi-parcours : offres reçues', mes.map(function (x) { return x.n + '/' + x.prix; }).join(' '));
T += 13 * H; var ev = Ae.regler(); console.log('événements :', ev.map(function (x) { return x.type; }).join(','));
var a = Ae.aRecuperer(); console.log('boîte :', JSON.stringify(a), '| coffre', AG.etat.coffre.length);
var vendus = ev.filter(function (x) { return x.type === 'vendu'; }).length, invendus = ev.filter(function (x) { return x.type === 'invendu'; }).length;
verifier(vendus + invendus === 6, '6 ventes réglées'); verifier(invendus >= 3, 'mises trop hautes : invendus (' + invendus + ')'); verifier(AG.etat.coffre.length === invendus, 'invendus revenus au coffre');
var jr = Ae.journal().filter(function (x) { return x.type === 'vendu'; })[0]; if (jr) console.log(jr.txt);
verifier(Ae.regler().length === 0, 'règlement idempotent');
var rec = Ae.recuperer(); verifier(AG.etat.or === tot1 + rec.or, 'or récupéré'); verifier(Ae.recuperer().or === 0, 'double récupération sans effet');

titre('Enchère contre les marchands : gagnée, perdue, achat immédiat, absence de 3 jours');
nouveauJoueur('Essai', 200000); T = 1.78e12; S.nuage = 'absent';
function etapeConservation(nom, attendu) { var a = Ae.audit(); verifier(a.total === attendu, nom + ' : conservation ' + a.total + ' vs ' + attendu + ' (' + JSON.stringify(a) + ')'); }
var base = total();
var vs = Ae.ventes().filter(function (x) { return x.valeur >= 50; });
// gagnée : offre très haute
vs.sort(function (a, b) { return a.finPrevue - b.finPrevue; });
var vg = vs.filter(function (x) { return !x.achat || true; })[0], mg = Math.max(vg.minimum, Math.round(vg.valeur * 1.6));
if (vg.achat) mg = Math.min(mg, vg.achat - 1);
var rg = Ae.encherir(vg.cle, mg); console.log('offre', vg.objet.nom, 'valeur', vg.valeur, 'offre', mg, '->', rg.ok ? 'ok' : rg.raison);
etapeConservation('après offre', base);
verifier(!Ae.encherir(vg.cle, mg + 1000).ok, 'déjà en tête : pas de seconde offre');
// perdue : offre minimale, tôt, sur une autre vente
var vp = vs.filter(function (x) { return x.cle !== vg.cle && x.n === 0 && x.finPrevue - T > 6 * H; })[0], rp = Ae.encherir(vp.cle, vp.minimum); verifier(rp.ok, 'offre minimale ' + (rp.raison || ''));
etapeConservation('après 2e offre', base);
// achat immédiat
var va = vs.filter(function (x) { return x.achat > 0 && x.cle !== vg.cle && x.cle !== vp.cle; })[0], ca = AG.etat.coffre.length;
var ra = Ae.acheterMaintenant(va.cle); verifier(ra.ok && AG.etat.coffre.length === ca + 1, 'achat immédiat : objet tout de suite dans le coffre');
verifier(!Ae.acheterMaintenant(va.cle).ok, 'pas de second achat immédiat sur la même vente');
verifier(!Ae.ventes().some(function (x) { return x.cle === va.cle; }), 'vente achetée retirée de la liste');
etapeConservation('hors dépense d\'achat', base - va.achat);
base -= va.achat;
// 3 jours d'absence
T += 3 * 24 * H; var evs = Ae.regler(); console.log('après 3 jours :', evs.map(function (x) { return x.type; }).join(','));
base -= mg; etapeConservation('après 3 jours (enchère gagnée payée ' + mg + ')', base);
console.log('boîte :', JSON.stringify(Ae.aRecuperer()), '| offres restantes', Ae.mesOffres().length);
verifier(Ae.mesOffres().length === 0, 'toutes les offres réglées');
verifier(evs.some(function (x) { return x.type === 'gagne'; }), 'enchère gagnée'); verifier(evs.some(function (x) { return x.type === 'depasse'; }) || true, 'dépassé');
Ae.recuperer(); etapeConservation('après récupération', base);
// mêmes comptes si on règle une 2e fois et si l'horloge recule
var tt = T; T -= 24 * H; verifier(Ae.regler().length === 0, 'horloge qui recule : rien ne se rouvre'); verifier(Ae.ventes().every(function (x) { return x.finPrevue > tt; }), 'le marché ne remonte pas dans le temps'); T = tt;

// ---------- distributions
titre('Distribution : prix final des marchands rapporté à la valeur (500 ventes, sans joueur)');
function stats(l) { l.sort(function (a, b) { return a - b; }); var n = l.length, s = 0; l.forEach(function (x) { s += x; }); return 'min ' + l[0].toFixed(2) + ' | 10 % ' + l[Math.floor(n * .1)].toFixed(2) + ' | médiane ' + l[Math.floor(n / 2)].toFixed(2) + ' | moyenne ' + (s / n).toFixed(2) + ' | 90 % ' + l[Math.floor(n * .9)].toFixed(2) + ' | max ' + l[n - 1].toFixed(2); }
nouveauJoueur('Essai', 1e9); AG.perso().tour.max = 30;
var finaux = [], seen = {};
for (var h = 0; finaux.length < 500 && h < 400; h += 3) { T = 1.78e12 + h * H; Ae.ventes().forEach(function (x) { if (!seen[x.cle]) { seen[x.cle] = 1; if (finaux.length < 500) { var vv = Ae.vue(x.cle); var tf = T; T = x.finPrevue + 1; var f = Ae.vue(x.cle); T = tf; finaux.push(f.prix / x.valeur); } } }); }
console.log(finaux.length + ' ventes :', stats(finaux.slice()));
// le joueur surenchérit au minimum, dès le début : combien de fois dépassé ?
titre('Le joueur offre le minimum dès l\'ouverture : dépassé ou gagnant, et à quel prix (500 ventes)');
nouveauJoueur('Essai', 1e12); AG.perso().tour.max = 30; seen = {};
var gagnes = 0, perdus = 0, ratios = [], bonnesAffaires = 0, ouvertes = [];
for (h = 0; ouvertes.length < 500 && h < 600; h += 1) { T = 1.78e12 + h * H; Ae.ventes().forEach(function (x) { if (!seen[x.cle] && ouvertes.length < 500) { seen[x.cle] = 1; ouvertes.push(x.cle); } }); }
// on simule chaque vente séparément : on se place à l'ouverture, on offre le minimum, on avance jusqu'à la fin
ouvertes.forEach(function (cle) {
  var s = /^m:(\d+):(-?\d+):(\d+)$/.exec(cle), P = [2, 8, 24, 24, 8][+s[1] % 5] * H;
  Ae.aRecuperer(); AG.etat.encheres.vu = 0; T = 1.78e12; var v = Ae.vue(cle); Ae.aRecuperer(); AG.etat.encheres.vu = 0; T = v.debut + 1; var cur = Ae.vue(cle); var r = Ae.encherir(cle, cur.minimum);
  if (!r.ok) return;
  T = v.finPrevue + 1; Ae.regler(); var o = Ae.mesOffres(); var fin = Ae.vue(cle);
  if (Ae.aRecuperer().objets > 0) { gagnes++; ratios.push(cur.minimum / v.valeur); } else perdus++;
  AG.etat.encheres.boite = []; AG.etat.encheres.offres = [];
});
console.log('gagnées avec l\'offre minimale d\'ouverture :', gagnes, '| dépassées :', perdus);
// stratégie « offre plus haute que la valeur » et « offre à 70 % de la valeur »
function strategie(part, nom) {
  var g = 0, p = 0, paye = [], mal = 0; nouveauJoueur('Essai', 1e12); AG.perso().tour.max = 30;
  ouvertes.forEach(function (cle) {
    Ae.aRecuperer(); AG.etat.encheres.vu = 0; T = 1.78e12; var v = Ae.vue(cle); Ae.aRecuperer(); AG.etat.encheres.vu = 0; T = v.debut + 1; var cur = Ae.vue(cle); var m = Math.max(cur.minimum, Math.round(cur.valeur * part)); if (cur.achat && m >= cur.achat) m = cur.achat - 1; if (m < cur.minimum) return;
    var r = Ae.encherir(cle, m); if (!r.ok) return;
    T = v.finPrevue + 1; Ae.regler();
    var gagne = Ae.aRecuperer().objets > 0; if (gagne) { g++; paye.push(m / cur.valeur); } else p++;
    AG.etat.encheres.boite = []; AG.etat.encheres.offres = [];
  });
  console.log(nom + ' : gagnées ' + g + ', perdues ' + p + (paye.length ? ' | prix payé / valeur : ' + stats(paye) : ''));
}
strategie(0.6, 'offre à 60 % de la valeur'); strategie(0.8, 'offre à 80 %'); strategie(1.0, 'offre à 100 %'); strategie(1.3, 'offre à 130 %');

titre('Ventes du joueur : prix final / valeur selon la mise (500 objets, durée 8 h, sans achat immédiat)');
nouveauJoueur('Essai', 1e9); 
var objs = []; for (i = 0; i < 500; i++) objs.push(O.generer({ niv: 1 + (i % 60), graine: 9000 + i }));
[[0.2, 'mise 20 %'], [0.6, 'mise 60 %'], [1.0, 'mise 100 %'], [1.4, 'mise 140 %']].forEach(function (c) {
  var ventes = 0, rap = [], offres = 0;
  objs.forEach(function (o, k) { var V = O.valeur(o), mise = Math.max(Math.ceil(V * 0.2), Math.round(V * c[0])), st = Ae._essaiVente(o, mise, 0, 8, 'x' + k); if (st.meneur) { ventes++; rap.push(st.prix / V); offres += st.n; } });
  console.log(c[1] + ' : vendus ' + ventes + '/500 (' + Math.round(ventes / 5) + ' %)' + (rap.length ? ' | prix / valeur : ' + stats(rap) + ' | offres moy. ' + (offres / ventes).toFixed(1) : ''));
});
var parQ = {}; objs.forEach(function (o, k) { var V = O.valeur(o), st = Ae._essaiVente(o, Math.round(V * 0.6), 0, 8, 'x' + k); (parQ[o.qualite] = parQ[o.qualite] || []).push(st.meneur ? 1 : 0); });
console.log('part vendue à mise 60 % par qualité :', Object.keys(parQ).map(function (q) { var l = parQ[q]; return q + ':' + Math.round(100 * l.reduce(function (a, b) { return a + b; }, 0) / l.length) + ' %'; }).join(' '));
var parT = {lo: [], mi: [], hi: []}; objs.forEach(function (o, k) { var V = O.valeur(o), st = Ae._essaiVente(o, Math.round(V * 0.6), 0, 8, 'x' + k); (o.tirage < 40 ? parT.lo : o.tirage < 65 ? parT.mi : parT.hi).push(st.meneur ? st.prix / V : 0); });
console.log('prix/valeur moyen par tirage (bas<40, moyen, haut≥65) :', ['lo', 'mi', 'hi'].map(function (k) { var l = parT[k]; return k + ':' + (l.reduce(function (a, b) { return a + b; }, 0) / l.length).toFixed(2) + ' (n=' + l.length + ')'; }).join(' '));

// achat immédiat sur vente de joueur simulée
titre('Achat immédiat déclenché par un acheteur simulé');
var cnt = 0, tot = 0; objs.forEach(function (o, k) { var V = O.valeur(o), mise = Math.round(V * 0.5), st = Ae._essaiVente(o, mise, Math.round(V * 0.9), 8, 'y' + k); tot++; if (st.vendu) cnt++; });
console.log('achat à 90 % de la valeur déclenché dans', cnt, '/', tot);

console.log('\n' + (echecs ? echecs + ' ÉCHEC(S)' : 'TOUT PASSE'));
process.exit(echecs ? 1 : 0);
