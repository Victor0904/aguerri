/* Essais du serveur : node tests/serveur/api.js
   Lance un vrai serveur sur un port libre avec une base en mémoire, puis parcourt comptes, sessions, sauvegarde, documents partagés,
   protections (origine, débit, chemins) et anti-triche. */
'use strict';
var path = require('path'), creer = require(path.join(__dirname, '..', '..', 'serveur', 'index.js')).creer, AG = require(path.join(__dirname, '..', '..', 'serveur', 'regles.js'));
var echecs = 0, essais = 0, URLB;
function ok(c, m) { essais++; if (!c) { echecs++; console.log('  ÉCHEC : ' + m); } }
function Client() { this.cookie = ''; }
Client.prototype.appel = async function (methode, chemin, corps, entetes) {
  var h = Object.assign({ 'X-Aguerri': '1' }, entetes || {}); if (this.cookie) h.Cookie = this.cookie;
  if (corps !== undefined) h['Content-Type'] = 'application/json';
  var r = await fetch(URLB + chemin, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
  var sc = r.headers.get('set-cookie'); if (sc) { var m = /ag_session=([^;]*)/.exec(sc); this.cookie = m && m[1] ? 'ag_session=' + m[1] : ''; this.brut = sc; }
  var t = await r.text(), c = null; try { c = JSON.parse(t); } catch (e) {}
  return { statut: r.status, corps: c, texte: t, entetes: r.headers };
};
function partieNeuve(nom, cls) {
  AG.etat = AG.nouvelEtat(); AG.regles.creerPerso({ nom: nom, race: 'humain', sexe: 'f', cls: cls || 'guerrier' });
  var e = JSON.parse(JSON.stringify(AG.etat)); e.maj = Date.now(); return e;
}

(async function () {
  var horloge = { t: Date.now() };
  var app = creer({ base: ':memory:', adminCle: 'cle-essai', maintenant: function () { return horloge.t; } });
  await new Promise(function (r) { app.serveur.listen(0, '127.0.0.1', r); });
  URLB = 'http://127.0.0.1:' + app.serveur.address().port;
  var a = new Client(), b = new Client(), anonyme = new Client(), r;

  console.log('=== fichiers du jeu ===');
  r = await anonyme.appel('GET', '/'); ok(r.statut === 200 && /Aguerri/.test(r.texte) && /text\/html/.test(r.entetes.get('content-type')), 'page d\'accueil servie');
  ok(/frame-ancestors 'none'/.test(r.entetes.get('content-security-policy') || ''), 'politique de sécurité du contenu posée');
  r = await anonyme.appel('GET', '/img/o_epee.webp'); ok(r.statut === 200 && r.entetes.get('content-type') === 'image/webp', 'image servie');
  r = await anonyme.appel('GET', '/..%2f..%2fserveur%2findex.js'); ok(r.statut === 403 || r.statut === 404, 'sortie du dossier refusée (' + r.statut + ')');
  r = await anonyme.appel('GET', '/%2e%2e/%2e%2e/package.json'); ok(r.statut === 403 || r.statut === 404, 'sortie du dossier refusée, variante (' + r.statut + ')');
  r = await anonyme.appel('GET', '/inconnu.html'); ok(r.statut === 404, 'fichier absent : 404');

  console.log('=== comptes ===');
  r = await anonyme.appel('GET', '/api/moi'); ok(r.statut === 200 && r.corps.compte === null && r.corps.inscriptions === true, 'visiteur sans session');
  r = await anonyme.appel('GET', '/api/sauvegarde'); ok(r.statut === 401, 'sauvegarde refusée sans session');
  r = await a.appel('POST', '/api/inscription', { pseudo: 'Ys', motDePasse: 'motdepasse1' }); ok(r.statut === 400 && r.corps.erreur === 'pseudo', 'pseudo trop court refusé');
  r = await a.appel('POST', '/api/inscription', { pseudo: 'Ysolde<script>', motDePasse: 'motdepasse1' }); ok(r.statut === 400, 'pseudo avec balise refusé');
  r = await a.appel('POST', '/api/inscription', { pseudo: 'Ysolde', motDePasse: 'court' }); ok(r.statut === 400 && r.corps.erreur === 'mot_de_passe', 'mot de passe trop court refusé');
  r = await a.appel('POST', '/api/inscription', { pseudo: 'Ysolde', motDePasse: 'motdepasse1', email: 'pasunmail' }); ok(r.statut === 400 && r.corps.erreur === 'email', 'e-mail invalide refusé');
  r = await a.appel('POST', '/api/inscription', { pseudo: 'Ysolde', motDePasse: 'motdepasse1' }); ok(r.statut === 201 && r.corps.compte.pseudo === 'Ysolde' && a.cookie, 'inscription');
  ok(/HttpOnly/.test(a.brut) && /SameSite=Lax/.test(a.brut), 'cookie de session protégé (HttpOnly, SameSite)');
  var idA = r.corps.compte.id;
  r = await b.appel('POST', '/api/inscription', { pseudo: 'ysolde', motDePasse: 'autremotdepasse' }); ok(r.statut === 409, 'pseudo déjà pris, sans tenir compte de la casse');
  r = await b.appel('POST', '/api/inscription', { pseudo: 'Garin', motDePasse: 'autremotdepasse', email: 'garin@exemple.fr' }); ok(r.statut === 201, 'second compte');
  var idB = r.corps.compte.id;
  r = await a.appel('GET', '/api/moi'); ok(r.corps.compte && r.corps.compte.id === idA, 'session reconnue');
  var ligne = app.base.q.compteParId.get(idA); ok(ligne.hache.length === 128 && ligne.hache.indexOf('motdepasse1') < 0 && ligne.sel.length === 32, 'mot de passe stocké haché et salé');
  var sess = app.base.db.prepare('SELECT jeton FROM sessions').all(); ok(sess.every(function (s) { return a.cookie.indexOf(s.jeton) < 0 && b.cookie.indexOf(s.jeton) < 0; }), 'jeton de session stocké sous forme d\'empreinte');
  var c2 = new Client();
  r = await c2.appel('POST', '/api/connexion', { pseudo: 'Ysolde', motDePasse: 'mauvais-mot' }); ok(r.statut === 401 && !c2.cookie, 'mauvais mot de passe refusé');
  var m1 = r.corps.message; r = await c2.appel('POST', '/api/connexion', { pseudo: 'Inconnue', motDePasse: 'mauvais-mot' }); ok(r.statut === 401 && r.corps.message === m1, 'même message pour un pseudo inconnu');
  r = await c2.appel('POST', '/api/connexion', { pseudo: '  YSOLDE ', motDePasse: 'motdepasse1' }); ok(r.statut === 200 && c2.cookie, 'connexion (casse et espaces tolérés)');

  console.log('=== protections ===');
  r = await a.appel('PUT', '/api/sauvegarde', { etat: partieNeuve('Ysolde') }, { 'X-Aguerri': '' }); ok(r.statut === 403, 'écriture sans l\'en-tête du jeu refusée');
  r = await a.appel('PUT', '/api/sauvegarde', { etat: partieNeuve('Ysolde') }, { Origin: 'https://site-pirate.example' }); ok(r.statut === 403, 'écriture venue d\'un autre site refusée');
  r = await a.appel('POST', '/api/deconnexion', {}, { Origin: URLB }); ok(r.statut === 200, 'même origine acceptée'); 
  r = await a.appel('POST', '/api/connexion', { pseudo: 'Ysolde', motDePasse: 'motdepasse1' }); ok(r.statut === 200, 'reconnexion');
  r = await fetch(URLB + '/api/sauvegarde', { method: 'PUT', headers: { 'X-Aguerri': '1', 'Content-Type': 'application/json', Cookie: a.cookie }, body: '{pas du json' }); ok(r.status === 400, 'envoi illisible refusé');
  r = await a.appel('PUT', '/api/sauvegarde', { etat: { persos: 'non' } }); ok(r.statut === 422, 'sauvegarde illisible refusée');

  console.log('=== sauvegarde ===');
  var eA = partieNeuve('Ysolde'); r = await a.appel('PUT', '/api/sauvegarde', { v: 1, maj: eA.maj, etat: eA }); ok(r.statut === 200 && r.corps.ok && !r.corps.suspect, 'sauvegarde acceptée');
  r = await a.appel('GET', '/api/sauvegarde'); ok(r.statut === 200 && r.corps.etat.persos[0].nom === 'Ysolde' && r.corps.maj === eA.maj, 'sauvegarde relue');
  r = await b.appel('GET', '/api/sauvegarde'); ok(r.statut === 200 && r.corps.etat === null, 'un autre compte ne voit pas cette sauvegarde');
  var vieux = JSON.parse(JSON.stringify(eA)); vieux.maj = eA.maj - 60000; vieux.or = 7;
  r = await a.appel('PUT', '/api/sauvegarde', { etat: vieux }); ok(r.statut === 200 && r.corps.garde === true, 'une sauvegarde plus ancienne n\'écrase pas la plus récente');
  r = await a.appel('GET', '/api/sauvegarde'); ok(r.corps.etat.or === eA.or, 'la plus récente est restée');

  console.log('=== documents partagés ===');
  r = await b.appel('PUT', '/api/partage/arene', { donnees: { nom: 'Garin' } }); ok(r.statut === 409, 'pas de fiche d\'arène sans partie enregistrée');
  var eB = partieNeuve('Garin', 'mage'); await b.appel('PUT', '/api/sauvegarde', { etat: eB });
  r = await a.appel('PUT', '/api/partage/arene', { donnees: { nom: 'Ysolde la Triche', total: 99999, rang: 8, etage: 100, points: 999999, combattant: { nom: 'x', cls: 'guerrier', stats: { force: 99999, precision: 99999, intelligence: 99999, reflexes: 99999, endurance: 99999, memoire: 99999 }, competences: [], effets: [] } } });
  ok(r.statut === 200, 'fiche d\'arène reçue');
  r = await b.appel('PUT', '/api/partage/arene', { donnees: { points: 1010 } }); ok(r.statut === 200, 'fiche d\'arène du second compte');
  r = await b.appel('GET', '/api/partage/arene'); var fa = (r.corps.docs || []).filter(function (d) { return d.id === idA; })[0];
  ok(r.statut === 200 && r.corps.docs.length === 2 && fa, 'les deux fiches sont lisibles par les joueurs connectés');
  ok(fa && fa.total === 30 && fa.rang === 0 && fa.etage === 0 && fa.nom === 'Ysolde' && fa.combattant.stats.force < 20, 'la fiche publiée est recalculée par le serveur (total ' + (fa && fa.total) + ', force ' + (fa && fa.combattant.stats.force) + ')');
  ok(fa && fa.points <= 1000 + 60 * 20, 'points d\'arène bornés (' + (fa && fa.points) + ')');
  r = await anonyme.appel('GET', '/api/partage/arene'); ok(r.statut === 401, 'documents partagés fermés aux visiteurs');
  r = await a.appel('GET', '/api/partage/secrets'); ok(r.statut === 404, 'collection inconnue refusée');
  r = await a.appel('PUT', '/api/partage/journal', { donnees: { liste: [{ cible: idB, nom: 'Ysolde<b>', gagne: true, graine: 12, t: Date.now() + 9e9, points: 1020 }] } }); ok(r.statut === 200, 'journal reçu');
  r = await b.appel('GET', '/api/partage/journal'); var j = r.corps.docs[0].liste[0]; ok(j.nom === 'Ysoldeb' && j.t <= horloge.t, 'journal nettoyé (balises retirées, date bornée à l\'heure du serveur)');
  // enchères : seule une vente dont l'objet est dans la sauvegarde du vendeur est publiée
  var objet = AG.objets.generer({ niv: 3, qualite: 1, slot: 'arme', graine: 77 }), faux = AG.objets.generer({ niv: 90, qualite: 4, slot: 'arme', graine: 78 });
  eA.encheres = { ventes: [{ id: 'v1', objet: objet, mise: 50, achat: 120, debut: Date.now(), fin: Date.now() + 7200000 }], offres: [], boite: [], journal: [], closes: [], achetes: {}, seq: 1 }; eA.maj = Date.now() + 5;
  await a.appel('PUT', '/api/sauvegarde', { etat: eA });
  r = await a.appel('PUT', '/api/partage/encheres', { donnees: { v: 1, nom: 'Ysolde', ventes: [{ id: 'v1', objet: faux, mise: 1, achat: 2, debut: 0, fin: 9e15 }, { id: 'inventee', objet: faux, mise: 1, achat: 2 }], closes: [], offres: [{ vendeur: idB, vente: 'x', montant: 5000000 }] } });
  ok(r.statut === 200, 'document d\'enchères reçu');
  r = await b.appel('GET', '/api/partage/encheres'); var de = r.corps.docs.filter(function (d) { return d.id === idA; })[0];
  ok(de && de.ventes.length === 1 && de.ventes[0].objet.niv === 3 && de.ventes[0].mise === 50, 'vente publiée telle qu\'elle est dans la sauvegarde ; la vente inventée est écartée');
  ok(de && de.offres.length === 0, 'offre sans or engagé écartée');

  // un nom de personnage piégé ne sort pas tel quel vers les autres joueurs
  var cx = new Client(); await cx.appel('POST', '/api/inscription', { pseudo: 'Maelle', motDePasse: 'motdepasse3' });
  var eX = partieNeuve('<img src=x onerror=alert(1)>'); await cx.appel('PUT', '/api/sauvegarde', { etat: eX }); await cx.appel('PUT', '/api/partage/arene', { donnees: {} });
  r = await b.appel('GET', '/api/partage/arene'); var fx = r.corps.docs.filter(function (d) { return /onerror/.test(d.nom); })[0];
  ok(fx && fx.nom.indexOf('<') < 0 && fx.nom.indexOf('>') < 0 && JSON.stringify(fx).indexOf('<img') < 0, 'un nom de personnage piégé est nettoyé avant publication (' + (fx && fx.nom) + ')');

  console.log('=== anti-triche ===');
  horloge.t += 3600000;   // une heure plus tard
  var legit = JSON.parse(JSON.stringify(eA)); legit.maj = horloge.t; legit.persos[0].stats.force += 0.6; legit.persos[0].tour.max = 1; legit.or += 26;
  r = await a.appel('PUT', '/api/sauvegarde', { etat: legit }); ok(r.statut === 200 && !r.corps.suspect, 'une heure de jeu normal : aucune alerte');
  ok(app.base.q.compteParId.get(idA).suspect === 0, 'compte honnête non marqué');
  horloge.t += 3600000;
  var triche = JSON.parse(JSON.stringify(legit)); triche.maj = horloge.t; triche.or = 9000000; triche.persos[0].stats.force = 800;
  r = await a.appel('PUT', '/api/sauvegarde', { etat: triche }); ok(r.statut === 200 && r.corps.suspect === true, 'or et force modifiés : compte marqué suspect');
  r = await a.appel('GET', '/api/sauvegarde'); ok(r.corps.etat.or === 9000000, 'la sauvegarde n\'est pas refusée (aucune perte en cas de faux positif)');
  r = await b.appel('GET', '/api/partage/arene'); ok(r.corps.docs.every(function (d) { return d.id !== idA; }), 'le tricheur disparaît de l\'arène des autres joueurs');
  r = await a.appel('GET', '/api/partage/arene'); ok(r.corps.docs.some(function (d) { return d.id === idA; }), '… mais se voit toujours lui-même');
  r = await b.appel('GET', '/api/partage/encheres'); ok(r.corps.docs.every(function (d) { return d.id !== idA; }), 'ses ventes ne sont plus proposées aux autres');
  var eB2 = JSON.parse(JSON.stringify(eB)); eB2.maj = horloge.t; var gonfle = AG.objets.generer({ niv: 5, qualite: 1, slot: 'casque', graine: 5 }); gonfle.bonus[Object.keys(gonfle.bonus)[0]] = 900; eB2.coffre.push(gonfle);
  r = await b.appel('PUT', '/api/sauvegarde', { etat: eB2 }); ok(r.corps.suspect === true, 'objet aux bonus impossibles : compte marqué suspect');
  r = await anonyme.appel('GET', '/api/admin/controles'); ok(r.statut === 404, 'journal de l\'anti-triche fermé sans la clé');
  r = await anonyme.appel('GET', '/api/admin/controles', undefined, { 'X-Admin-Cle': 'cle-essai' }); ok(r.statut === 200 && r.corps.suspects.length === 2 && r.corps.controles.length >= 3, 'journal de l\'anti-triche lisible avec la clé (' + (r.corps.controles || []).length + ' lignes)');
  r = await anonyme.appel('POST', '/api/admin/blanchir', { compte: idB }, { 'X-Admin-Cle': 'cle-essai' }); ok(r.statut === 200 && app.base.q.compteParId.get(idB).suspect === 0, 'un compte peut être blanchi à la main');

  console.log('=== mot de passe, suppression, débit ===');
  r = await c2.appel('GET', '/api/moi'); ok(r.corps.compte && r.corps.compte.id === idA, 'seconde session du même compte active');
  r = await a.appel('POST', '/api/mot-de-passe', { ancien: 'faux', nouveau: 'nouveaumotdepasse' }); ok(r.statut === 401, 'changement refusé sans l\'ancien mot de passe');
  r = await a.appel('POST', '/api/mot-de-passe', { ancien: 'motdepasse1', nouveau: 'nouveaumotdepasse' }); ok(r.statut === 200 && a.cookie, 'mot de passe changé');
  r = await c2.appel('GET', '/api/moi'); ok(r.corps.compte === null, 'les autres sessions sont fermées par le changement');
  r = await c2.appel('POST', '/api/connexion', { pseudo: 'Ysolde', motDePasse: 'motdepasse1' }); ok(r.statut === 401, 'l\'ancien mot de passe ne marche plus');
  r = await b.appel('DELETE', '/api/compte', { motDePasse: 'faux' }); ok(r.statut === 401, 'suppression refusée sans le mot de passe');
  r = await b.appel('DELETE', '/api/compte', { motDePasse: 'autremotdepasse' }); ok(r.statut === 200, 'compte supprimé');
  ok(!app.base.q.compteParId.get(idB) && !app.base.q.sauvegarde.get(idB) && app.base.db.prepare('SELECT COUNT(*) AS n FROM partages WHERE compte = ?').get(idB).n === 0 && app.base.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE compte = ?').get(idB).n === 0, 'toutes ses données sont effacées');
  r = await b.appel('GET', '/api/moi'); ok(r.corps.compte === null, 'sa session ne vaut plus rien');
  var bloque = false, d = new Client();
  for (var i = 0; i < 14; i++) { r = await d.appel('POST', '/api/connexion', { pseudo: 'Ysolde', motDePasse: 'essai-numero-' + i }); if (r.statut === 429) { bloque = true; break; } }
  ok(bloque, 'les essais de mot de passe en série sont freinés');

  await app.fermer();
  console.log('\n' + (essais - echecs) + ' / ' + essais + ' vérifications réussies' + (echecs ? ' — ' + echecs + ' ÉCHEC(S)' : ''));
  process.exit(echecs ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
