/* Essai à plusieurs joueurs de src/encheres.js avec une fausse base partagée : node tests/encheres_2j.js */
'use strict';
global.window = global;
var path = require('path'), src = path.join(__dirname, '..', 'src');
['base.js', 'combat.js', 'competences.js', 'tour.js', 'objets.js', 'etat.js', 'social.js', 'encheres.js'].forEach(function (f) { require(path.join(src, f)); });
global.localStorage = { _m: {}, getItem: function (k) { return this._m[k] || null; }, setItem: function (k, v) { this._m[k] = v; }, removeItem: function (k) { delete this._m[k]; } };
var AG = global.AG, O = AG.objets, Ae = AG.encheres, S = AG.store, R = AG.regles, H = 3600000;
var base = {}, T = 1.78e12, echecs = 0, etats = {};
Ae._maintenant = function () { return T; };
function copie(o) { return JSON.parse(JSON.stringify(o)); }
S.db = {
  doc: function (p) { return { set: function (d) { base[p] = copie(d); return Promise.resolve(); } }; },
  collection: function (c) { return { limit: function () { return this; }, get: function () {
    var docs = Object.keys(base).filter(function (k) { return k.indexOf(c + '/') === 0; }).map(function (k) { return { id: k.slice(c.length + 1), data: function () { return copie(base[k]); } }; });
    return Promise.resolve({ docs: docs }); } }; }
};
function verifier(c, m) { if (!c) { echecs++; console.log('  ÉCHEC : ' + m); } else console.log('  ok : ' + m); }
function joueur(x) { AG.etat = etats[x]; S.uid = x; S.nuage = 'actif'; Ae._reset(); }
function creer(x, or) { AG.etat = AG.nouvelEtat(); AG.etat.or = or; R.creerPerso({ nom: 'Joueur ' + x, race: 'humain', sexe: 'f', cls: 'guerrier' }); AG.perso().tour.max = 12; etats[x] = AG.etat; }
function sync() { return Ae.charger(true).then(function () { Ae.regler(); return Ae.publier(); }); }
function orTotal() { var s = 0; Object.keys(etats).forEach(function (x) { AG.etat = etats[x]; s += Ae.audit().total; }); return s; }
function nbObjet(id) { var n = 0; Object.keys(etats).forEach(function (x) { var e = etats[x]; e.coffre.forEach(function (o) { if (o.id === id) n++; }); (e.encheres ? e.encheres.boite : []).forEach(function (b) { if (b.k === 'objet' && b.objet.id === id) n++; }); (e.encheres ? e.encheres.ventes : []).forEach(function (v) { if (v.objet.id === id) n++; }); }); return n; }

(async function () {
  ['A', 'B', 'C'].forEach(function (x) { creer(x, 100000); });
  var obj = O.generer({ niv: 12, qualite: 2, graine: 777 }); etats.A.coffre.push(obj); var V = O.valeur(obj);
  var or0 = orTotal();

  console.log('\n=== Vente de A, offre de B, clôture ===');
  joueur('A'); var mise = Math.round(V * 1.3), r = Ae.mettreEnVente(obj, { mise: mise, achat: 0, duree: 8 }); console.log('A met en vente', obj.nom, 'valeur', V, 'mise', mise, r.ok);
  await sync(); verifier(!!base['encheres/A'] && base['encheres/A'].ventes.length === 1, 'document encheres/A publié avec la vente');
  joueur('B'); await sync();
  var vs = Ae.ventes().filter(function (x) { return x.src === 'joueur'; }); verifier(vs.length === 1 && vs[0].objet.nom === obj.nom, 'B voit la vente de A, marquée joueur');
  verifier(vs[0].objet.bonus && JSON.stringify(vs[0].objet.bonus) === JSON.stringify(obj.bonus), 'objet lu identique');
  var cle = vs[0].cle, m = vs[0].minimum + 10; var rb = Ae.encherir(cle, m); verifier(rb.ok, 'B enchérit ' + m + ' (' + (rb.raison || '') + ')');
  await Ae.publier(); verifier(base['encheres/B'].offres.length === 1 && base['encheres/B'].offres[0].montant === m, 'offre de B publiée');
  verifier(orTotal() === or0 - Ae.depotDe(mise), 'or conservé (hors dépôt)');
  joueur('A'); await sync(); var mv = Ae.mesVentes()[0]; verifier(mv.n === 1 && mv.prix === m && mv.meneur === 'B' && !mv.retirable, 'A voit l\'offre de B, retrait impossible');
  verifier(!Ae.retirer(mv.vente.id).ok, 'retrait refusé avec offre');
  T += 8 * H + 10000; joueur('A'); await sync(); verifier(Ae.mesVentes().length === 1, 'A attend la fin du délai de grâce (docs lus avant fin + 2 min)');
  T += 3 * 60000; await sync(); verifier(Ae.mesVentes().length === 0, 'vente réglée chez A'); var net = Ae.netVendeur(m);
  verifier(Ae.aRecuperer().or === net, 'A a ' + net + ' à récupérer (taxe 8 %)'); verifier(base['encheres/A'].closes[0].gagnant === 'B', 'résultat publié : gagnant B');
  Ae.recuperer();
  joueur('B'); await sync(); verifier(Ae.aRecuperer().objets === 1 && Ae.mesOffres().length === 0, 'B reçoit l\'objet dans « À récupérer »'); Ae.recuperer();
  verifier(nbObjet(obj.id) === 1, 'un seul exemplaire de l\'objet dans le monde');
  verifier(orTotal() === or0 - Ae.depotDe(mise) - (m - net), 'or : perdu seulement le dépôt et la taxe');

  console.log('\n=== Surenchère de C : B est remboursé ===');
  var o2 = O.generer({ niv: 12, qualite: 1, graine: 888 }); etats.A.coffre.push(o2); var V2 = O.valeur(o2), or1 = orTotal();
  joueur('A'); Ae.mettreEnVente(o2, { mise: Math.round(V2 * 1.2), achat: 0, duree: 24 }); await sync();
  joueur('B'); await sync(); var c2 = Ae.ventes().filter(function (x) { return x.src === 'joueur'; })[0]; T += 1000; var m2 = c2.minimum; Ae.encherir(c2.cle, m2); await Ae.publier();
  joueur('C'); await sync(); T += 1000; var c2c = Ae.vue(c2.cle); verifier(c2c.prix === m2 && c2c.meneur === 'B', 'C voit l\'offre de B'); var m3 = c2c.minimum; verifier(Ae.encherir(c2.cle, m3).ok, 'C surenchérit ' + m3); await Ae.publier();
  joueur('B'); T += 1000; await sync(); verifier(Ae.mesOffres()[0].etat === 'depasse' && Ae.aRecuperer().or === m2, 'B dépassé : ' + m2 + ' rendu dans la boîte'); Ae.recuperer();
  T += 24 * H + 3 * 60000; joueur('A'); await sync(); verifier(Ae.aRecuperer().or === Ae.netVendeur(m3), 'A reçoit ' + Ae.netVendeur(m3)); Ae.recuperer();
  joueur('C'); await sync(); verifier(Ae.aRecuperer().objets === 1, 'C reçoit l\'objet'); Ae.recuperer(); joueur('B'); await sync(); verifier(Ae.mesOffres().length === 0 && nbObjet(o2.id) === 1, 'B n\'a rien, un seul exemplaire');
  verifier(orTotal() === or1 - Ae.depotDe(Math.round(V2 * 1.2)) - (m3 - Ae.netVendeur(m3)), 'or conservé');

  console.log('\n=== Achat immédiat disputé par B et C ===');
  var o3 = O.generer({ niv: 12, qualite: 2, graine: 999 }); etats.A.coffre.push(o3); var V3 = O.valeur(o3), or2 = orTotal(), mise3 = Math.round(V3 * 1.2), achat3 = Math.round(mise3 * 1.6);
  joueur('A'); Ae.mettreEnVente(o3, { mise: mise3, achat: achat3, duree: 8 }); await sync();
  joueur('B'); await sync(); var c3 = Ae.ventes().filter(function (x) { return x.src === 'joueur' && x.objet.id === o3.id; })[0]; T += 1000; verifier(Ae.acheterMaintenant(c3.cle).ok, 'B achète tout de suite'); await Ae.publier();
  joueur('C'); T += 500; Ae.charger(true); // C n'a pas encore vu l'offre de B (lecture ancienne)
  await Ae.charger(true); T += 2000; var rc = Ae.acheterMaintenant(c3.cle); console.log('C après avoir lu B :', rc.ok ? 'achat accepté' : rc.raison);
  verifier(!rc.ok, 'C ne peut pas acheter une vente déjà achetée (offre de B lue)');
  T += 3 * 60000; joueur('A'); await sync(); verifier(Ae.aRecuperer().or === Ae.netVendeur(achat3), 'A touche le prix d\'achat moins la taxe'); Ae.recuperer();
  joueur('B'); await sync(); verifier(Ae.aRecuperer().objets === 1, 'B reçoit l\'objet peu après la fin (vente close à l\'achat)'); Ae.recuperer();
  verifier(nbObjet(o3.id) === 1 && orTotal() === or2 - Ae.depotDe(mise3) - (achat3 - Ae.netVendeur(achat3)), 'un exemplaire, or conservé');

  console.log('\n=== Retrait par A pendant qu\'une offre de B part : B est remboursé, rien de dupliqué ===');
  var o4 = O.generer({ niv: 12, qualite: 2, graine: 1001 }); etats.A.coffre.push(o4); var V4 = O.valeur(o4), or3 = orTotal();
  joueur('A'); var mise4 = Math.round(V4 * 1.2); Ae.mettreEnVente(o4, { mise: mise4, duree: 8 }); await sync();
  joueur('B'); await sync(); var c4 = Ae.ventes().filter(function (x) { return x.src === 'joueur' && x.objet.id === o4.id; })[0]; Ae.encherir(c4.cle, c4.minimum); await Ae.publier();
  joueur('A'); verifier(Ae.retirer(Ae.mesVentes()[0].vente.id).ok, 'A retire (il n\'a pas encore lu l\'offre)'); await Ae.publier();
  joueur('B'); T += 5 * 60000; await sync(); verifier(Ae.mesOffres().length === 0 && Ae.aRecuperer().or === c4.minimum, 'B remboursé de ' + c4.minimum); Ae.recuperer();
  verifier(nbObjet(o4.id) === 1 && orTotal() === or3 - Ae.depotDe(mise4), 'un exemplaire, or conservé (dépôt perdu)');

  console.log('\n=== Données hostiles ===');
  base['encheres/X'] = { nom: '<b>x</b>', ventes: [{ id: 'z1', objet: { slot: 'arme', qualite: 4, niv: 5, bonus: { force: 9999999 } }, mise: 5, achat: 0, debut: T, fin: T + 8 * H }, { id: '../../etc', objet: obj, mise: 5, debut: T, fin: T + 8 * H }, { id: 'ok1', objet: obj, mise: 'abc', debut: T, fin: T + 8 * H }, 12, null], offres: [{ vendeur: 'A', vente: 'x', montant: 1e30, date: 'hier' }, 'zz'], closes: 'oups' };
  joueur('B'); await sync(); verifier(Ae.ventes().filter(function (x) { return x.src === 'joueur'; }).length === 0, 'ventes hostiles ignorées'); 
  joueur('A'); AG.etat.encheres = 'cassé'; verifier(Ae.regler().length === 0 && Array.isArray(AG.etat.encheres.ventes), 'état abîmé réparé à la volée'); delete AG.etat.encheres; verifier(Ae.ventes().length === 40, 'ancienne sauvegarde sans état : tolérée');
  console.log('\n' + (echecs ? echecs + ' ÉCHEC(S)' : 'TOUT PASSE')); process.exit(echecs ? 1 : 0);
})();
