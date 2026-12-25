/* Tricheurs : node tests/serveur/tricheurs.js
   Chaque scénario part d'une partie honnête et modifie la sauvegarde comme le ferait un joueur depuis la console du navigateur,
   puis l'envoie au vrai serveur (horloge du serveur simulée). Attendu : le compte finit « suspect » et disparaît de ce que voient les autres joueurs.
   Le dernier scénario mesure ce qu'un tricheur PRUDENT (qui reste sous toutes les bornes) peut gagner sans être vu. */
'use strict';
var path = require('path'), creer = require(path.join(__dirname, '..', '..', 'serveur', 'index.js')).creer, AG = require(path.join(__dirname, '..', '..', 'serveur', 'regles.js'));
var echecs = 0, essais = 0, URLB, horloge = { t: Date.now() }, MIN = 60000, H = 3600000;
function ok(c, m) { essais++; console.log((c ? 'OK    ' : 'ÉCHEC ') + m); if (!c) echecs++; }
async function appel(cookie, methode, chemin, corps) {
  var h = { 'X-Aguerri': '1' }; if (cookie.v) h.Cookie = cookie.v; if (corps !== undefined) h['Content-Type'] = 'application/json';
  var r = await fetch(URLB + chemin, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
  var sc = r.headers.get('set-cookie'); if (sc) { var m = /ag_session=([^;]*)/.exec(sc); if (m && m[1]) cookie.v = 'ag_session=' + m[1]; }
  var t = await r.text(); try { return { statut: r.status, corps: JSON.parse(t) }; } catch (e) { return { statut: r.status, corps: null }; }
}
function partie(nom, total, etage, rang) {
  AG.etat = AG.nouvelEtat(); var p = AG.regles.creerPerso({ nom: nom, race: 'humain', sexe: 'f', cls: 'guerrier' });
  AG.STATS.forEach(function (s, i) { p.stats[s] = total / 6 * (i === 0 || i === 4 ? 1.6 : 0.7); });
  p.tour.max = etage; p.rang = rang; AG.etat.or = 500;
  return JSON.parse(JSON.stringify(AG.etat));
}
var n = 0;
async function joueur(etat) {
  var c = { v: '' }, pseudo = 'Joueur' + (++n);
  await appel(c, 'POST', '/api/inscription', { pseudo: pseudo, motDePasse: 'motdepasse-' + n });
  etat.maj = horloge.t; await appel(c, 'PUT', '/api/sauvegarde', { etat: etat });
  return { c: c, etat: etat, pseudo: pseudo };
}
async function envoyer(j, avance) { horloge.t += avance; j.etat.maj = horloge.t; return (await appel(j.c, 'PUT', '/api/sauvegarde', { etat: j.etat })).corps || {}; }

(async function () {
  var app = creer({ base: ':memory:', sansDebit: true, maintenant: function () { return horloge.t; } });
  await new Promise(function (r) { app.serveur.listen(0, '127.0.0.1', r); });
  URLB = 'http://127.0.0.1:' + app.serveur.address().port;
  var j, r, i, vu;

  // 1. triche découpée en petites sauvegardes : +1,5 de force toutes les 20 secondes
  j = await joueur(partie('Ysolde', 200, 20, 2)); vu = null;
  for (i = 1; i <= 120 && !vu; i++) { j.etat.persos[0].stats.force += 1.5; r = await envoyer(j, 20000); if (r.suspect) vu = i; }
  ok(vu && vu <= 80, 'caractéristiques gonflées par petites touches : compte suspect à la sauvegarde ' + vu + ' (trois anomalies notées, +' + (vu * 1.5) + ' de force en ' + Math.round(vu * 20 / 60) + ' min)');

  // 2. or au compte-gouttes : +400 pièces toutes les minutes
  j = await joueur(partie('Garin', 200, 20, 2)); vu = null;
  for (i = 1; i <= 600 && !vu; i++) { j.etat.or += 400; r = await envoyer(j, MIN); if (r.suspect) vu = i; }
  ok(vu && vu <= 400, 'or au compte-gouttes : repéré après ' + vu + ' minutes (+' + (vu * 400) + ' pièces)');

  // 3. étages offerts sans la force qui va avec
  j = await joueur(partie('Maëlle', 200, 20, 2)); j.etat.persos[0].tour.max = 27; r = await envoyer(j, 10 * MIN);
  var k1 = app.base.db.prepare('SELECT motif FROM controles WHERE compte = (SELECT id FROM comptes WHERE pseudo = ?)').all(j.pseudo).map(function (x) { return x.motif; });
  ok(k1.indexOf('étage hors de portée du personnage') >= 0, 'étage offert : le serveur rejoue le combat et note l\'anomalie (' + k1.join(', ') + ')');

  // 4. rang offert
  j = await joueur(partie('Aldric', 200, 20, 2)); j.etat.persos[0].rang = 6; r = await envoyer(j, MIN);
  ok(r.suspect === true, 'rang SSS avec 200 de total : suspect aussitôt');

  // 5. objet porté modifié
  j = await joueur(partie('Sibylle', 200, 20, 2)); var o = AG.objets.generer({ niv: 20, qualite: 2, slot: 'arme', graine: 9 }); j.etat.persos[0].equip.arme = o; await envoyer(j, MIN);
  ok(app.base.q.compteParCle.get(j.pseudo.toLowerCase()).suspect === 0, 'un objet normal ne déclenche rien');
  o.bonus[Object.keys(o.bonus)[0]] *= 6; r = await envoyer(j, MIN); ok(r.suspect === true, 'bonus d\'un objet multiplié par 6 : suspect aussitôt');

  // 6. objet inventé d'un niveau très supérieur au rang
  j = await joueur(partie('Odon', 200, 20, 2)); j.etat.coffre.push(AG.objets.generer({ niv: 95, qualite: 4, slot: 'armure', graine: 3 })); r = await envoyer(j, MIN);
  var k2 = app.base.db.prepare('SELECT motif FROM controles WHERE compte = (SELECT id FROM comptes WHERE pseudo = ?)').all(j.pseudo).map(function (x) { return x.motif; });
  ok(k2.indexOf('objet très au-dessus du rang') >= 0, 'objet de niveau 95 au rang B : anomalie notée');

  // 7. énergie, compétences, reliques impossibles
  j = await joueur(partie('Berthe', 200, 20, 2)); j.etat.persos[0].energie = 5000; r = await envoyer(j, MIN); ok(r.suspect === true, 'énergie à 5 000 : suspect aussitôt');
  j = await joueur(partie('Hugues', 200, 20, 2)); j.etat.persos[0].comps.niv[Object.keys(AG.competences.LISTE || { frappe: 1 })[0] || 'frappe'] = 99; r = await envoyer(j, MIN); ok(r.suspect === true, 'compétence au niveau 99 : suspect aussitôt');
  j = await joueur(partie('Isaure', 200, 20, 2)); j.etat.persos[0].reliques = 5; r = await envoyer(j, MIN); ok(r.suspect === true, 'cinq reliques au rang B : suspect aussitôt');

  // 7 bis. étoiles de la tour : récompense sans les étoiles, puis toutes les étoiles d'un coup
  j = await joueur(partie('Lancelin', 200, 20, 2)); j.etat.persos[0].tour.rs = { '1.1': 1 }; j.etat.or += 500; r = await envoyer(j, MIN); ok(r.suspect === true, 'récompense d\'étoiles prise sans les étoiles : suspect aussitôt');
  j = await joueur(partie('Oriane', 200, 20, 2)); j.etat.persos[0].tour.et = new Array(61).join('7'); r = await envoyer(j, MIN); ok(r.suspect === true, 'étoiles au-dessus de l\'étage atteint : suspect aussitôt');

  // 8. le tricheur prudent : il reste juste sous chaque borne, tous les jours pendant 30 jours
  var ctl = require(path.join(__dirname, '..', '..', 'serveur', 'controle.js')), B = ctl.BORNES;
  j = await joueur(partie('Renard', 200, 20, 2)); vu = null; var t0 = 200, or0 = j.etat.or;
  for (i = 1; i <= 30 && !vu; i++) {
    var gain = (B.gainJourMax * 1.5 + 10) * 0.9;   // 90 % de la borne d'une journée
    AG.STATS.forEach(function (s, k) { j.etat.persos[0].stats[s] += gain / 6; });
    r = await envoyer(j, 24 * H); if (r.suspect) vu = i;
  }
  var tot = 0; AG.STATS.forEach(function (s) { tot += j.etat.persos[0].stats[s]; });
  console.log('      tricheur prudent : ' + (vu ? 'repéré au jour ' + vu : 'jamais repéré en 30 jours') + ' ; total passé de ' + t0 + ' à ' + Math.round(tot) + ' (+' + Math.round((tot - t0) / 30) + ' par jour ; le joueur honnête le plus fort des essais gagne environ 45 par jour)');
  ok(!vu, 'limite connue : rester sous les bornes n\'est pas détectable, mais le gain est plafonné (+' + Math.round((tot - t0) / 30) + ' par jour au plus)');

  await app.fermer();
  console.log('\n' + (essais - echecs) + ' / ' + essais + ' scénarios conformes' + (echecs ? ' — ' + echecs + ' ÉCHEC(S)' : ''));
  process.exit(echecs ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
