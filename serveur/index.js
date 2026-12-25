/* Aguerri — serveur du jeu. Aucune dépendance : Node 22.13 ou plus récent suffit.
     node serveur/index.js            (après « node outils/construire.js »)
   Il sert le jeu (dist/), tient les comptes, garde la sauvegarde de chaque joueur et les documents partagés (arène, journal, enchères),
   et contrôle chaque sauvegarde reçue (serveur/controle.js).

   Réglages (variables d'environnement) :
     PORT=8080                 port d'écoute
     AG_HOTE=127.0.0.1         adresse d'écoute (0.0.0.0 pour l'ouvrir au réseau)
     AG_BASE=donnees/aguerri.sqlite   fichier de la base
     AG_INSCRIPTIONS=1         0 pour fermer les inscriptions
     AG_COOKIE_SUR=0           1 derrière HTTPS (cookie « Secure »)
     AG_PROXY=0                1 derrière un proxy de confiance (lit l'adresse du visiteur dans X-Forwarded-For)
     AG_ADMIN_CLE=             clé qui ouvre /api/admin/* (vide : fermé) */
'use strict';
var http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');

var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
var COLLECTIONS = { arene: 1, journal: 1, encheres: 1 };
var MAX_SAUVEGARDE = 1500000, MAX_PARTAGE = 120000, MAX_CORPS_COMPTE = 4000, COOKIE = 'ag_session';

/** creer(options) -> { serveur, base, fermer } ; options : { base, dist, inscriptions, cookieSur, proxy, adminCle, maintenant, sansDebit } */
function creer(opt) {
  opt = opt || {};
  var base = require('./base.js').ouvrir(opt.base || ':memory:'), comptes = require('./comptes.js')(base), ctl = require('./controle.js'), AG = require('./regles.js');
  var q = base.q, DIST = opt.dist || path.join(__dirname, '..', 'dist'), maintenant = opt.maintenant || Date.now;
  var inscriptions = opt.inscriptions !== false, cache = {};

  // ---------- limites de débit, en mémoire (par adresse et par action)
  var debit = {};
  function limite(cle, max, fenetreMs) {
    if (opt.sansDebit) return true;   // essais automatiques seulement
    var t = Date.now(), l = (debit[cle] || []).filter(function (x) { return t - x < fenetreMs; });
    if (l.length >= max) { debit[cle] = l; return false; }
    l.push(t); debit[cle] = l; return true;
  }
  /** Même compteur, sans consommer : vrai s'il reste de la place. */
  function libre(cle, max, fenetreMs) { if (opt.sansDebit) return true; var t = Date.now(); return (debit[cle] || []).filter(function (x) { return t - x < fenetreMs; }).length < max; }
  function compter(cle) { (debit[cle] = debit[cle] || []).push(Date.now()); }
  var menage = setInterval(function () {
    var t = Date.now(); Object.keys(debit).forEach(function (k) { if (!debit[k].length || t - debit[k][debit[k].length - 1] > 3600000) delete debit[k]; });
    try { comptes.purger(); } catch (e) {}
  }, 600000);
  if (menage.unref) menage.unref();

  // ---------- outils HTTP
  function adresse(req) {
    if (opt.proxy) { var x = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim(); if (x) return x; }
    return req.socket.remoteAddress || '?';
  }
  function cookies(req) {
    var o = {}; String(req.headers.cookie || '').split(';').forEach(function (c) { var i = c.indexOf('='); if (i > 0) o[c.slice(0, i).trim()] = c.slice(i + 1).trim(); });
    return o;
  }
  function poserCookie(res, jeton) {
    var c = COOKIE + '=' + (jeton || '') + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + (jeton ? Math.floor(comptes.DUREE_SESSION / 1000) : 0);
    if (opt.cookieSur) c += '; Secure';
    res.setHeader('Set-Cookie', c);
  }
  function json(res, statut, corps) {
    var s = JSON.stringify(corps);
    res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(s) });
    res.end(s);
  }
  function refus(res, statut, code, message) { json(res, statut, { erreur: code, message: message }); }
  function lireCorps(req, max) {
    return new Promise(function (ok, ko) {
      var n = 0, morceaux = [];
      req.on('data', function (d) { n += d.length; if (n > max) { ko(comptes.erreur('trop_gros', 'Envoi trop volumineux.', 413)); req.destroy(); } else morceaux.push(d); });
      req.on('end', function () {
        if (!morceaux.length) return ok({});
        try { var v = JSON.parse(Buffer.concat(morceaux).toString('utf8')); ok(v && typeof v === 'object' ? v : {}); }
        catch (e) { ko(comptes.erreur('json', 'Envoi illisible.', 400)); }
      });
      req.on('error', ko);
    });
  }
  /** Une écriture doit venir du jeu lui-même : même origine et en-tête que seul un script de la page peut poser (protection contre les requêtes forgées). */
  function ecritureLegitime(req) {
    if (req.headers['x-aguerri'] !== '1') return false;
    var o = req.headers.origin; if (!o) return true;
    try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
  }

  // ---------- fichiers du jeu
  function servir(req, res, chemin) {
    if (chemin === '/' || chemin === '') chemin = '/index.html';
    var rel; try { rel = decodeURIComponent(chemin); } catch (e) { return refus(res, 400, 'chemin', 'Adresse illisible.'); }
    var fichier = path.join(DIST, rel);
    if (fichier !== DIST && fichier.indexOf(DIST + path.sep) !== 0) return refus(res, 403, 'chemin', 'Accès refusé.');
    fs.stat(fichier, function (err, st) {
      if (err || !st.isFile()) return refus(res, 404, 'introuvable', 'Page introuvable.');
      var ext = path.extname(fichier).toLowerCase(), type = MIME[ext] || 'application/octet-stream', etiquette = '"' + st.size + '-' + Math.floor(st.mtimeMs) + '"';
      var entetes = { 'Content-Type': type, 'ETag': etiquette, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800' };
      if (ext === '.html') entetes['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
      if (req.headers['if-none-match'] === etiquette) { res.writeHead(304, entetes); return res.end(); }
      var compresser = (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' || ext === '.svg') && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
      if (!compresser) { entetes['Content-Length'] = st.size; res.writeHead(200, entetes); if (req.method === 'HEAD') return res.end(); return fs.createReadStream(fichier).pipe(res); }
      var c = cache[fichier];
      if (c && c.etiquette === etiquette) return envoyer(c.corps);
      fs.readFile(fichier, function (e2, brut) {
        if (e2) return refus(res, 500, 'lecture', 'Lecture impossible.');
        zlib.gzip(brut, function (e3, corps) { if (e3) return refus(res, 500, 'lecture', 'Lecture impossible.'); cache[fichier] = { etiquette: etiquette, corps: corps }; envoyer(corps); });
      });
      function envoyer(corps) { entetes['Content-Encoding'] = 'gzip'; entetes['Vary'] = 'Accept-Encoding'; entetes['Content-Length'] = corps.length; res.writeHead(200, entetes); res.end(req.method === 'HEAD' ? undefined : corps); }
    });
  }

  /** Nettoie tout document publié aux autres joueurs : chaque chaîne perd ses chevrons et ses caractères de contrôle et est raccourcie ;
      profondeur et taille des listes bornées. Les écrans écrivent déjà ces textes sans les interpréter : c'est une seconde barrière. */
  function nettoyer(v, prof) {
    prof = prof || 0;
    if (typeof v === 'string') return v.replace(/[<>\u0000-\u001f\u007f\u2028\u2029]/g, '').slice(0, 200);
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (prof > 8 || typeof v !== 'object') return null;
    if (Array.isArray(v)) return v.slice(0, 200).map(function (x) { return nettoyer(x, prof + 1); });
    var o = {}, n = 0;
    for (var k in v) { if (!Object.prototype.hasOwnProperty.call(v, k) || k === '__proto__' || k === 'constructor' || k === 'prototype' || ++n > 80) continue; o[nettoyer(String(k)).slice(0, 40)] = nettoyer(v[k], prof + 1); }
    return o;
  }
  function memeCle(a, b) {
    var x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
    return x.length === y.length && x.length > 0 && require('crypto').timingSafeEqual(x, y);
  }

  // ---------- sauvegarde et contrôle
  function noterAlertes(compte, alertes) {
    if (!alertes.length) return false;
    var t = maintenant(), grave = false;
    alertes.slice(0, 12).forEach(function (a) { q.noter.run(compte.id, t, a.gravite, a.motif, a.detail || ''); if (a.gravite >= 2) grave = true; });
    if (compte.suspect) return true;
    var recents = q.recents.get(compte.id, t - 7 * 86400000, 1).n;
    if (grave || recents >= 3) { q.marquer.run(1, alertes[0].motif, compte.id); return true; }
    return false;
  }
  function recevoirSauvegarde(compte, corps) {
    var etat = corps && corps.etat;
    if (!etat || typeof etat !== 'object' || !Array.isArray(etat.persos)) throw comptes.erreur('sauvegarde', 'Sauvegarde illisible.', 422);
    var texte = JSON.stringify(etat);
    if (texte.length > MAX_SAUVEGARDE) throw comptes.erreur('trop_gros', 'Sauvegarde trop volumineuse.', 413);
    var avant = q.sauvegarde.get(compte.id), rep = q.repere.get(compte.id), ancien = null, t = maintenant();
    if (rep) { try { ancien = JSON.parse(rep.etat); } catch (e) { rep = null; } }
    // une sauvegarde plus ancienne que celle du serveur n'écrase rien (deux appareils ouverts en même temps)
    var maj = Math.floor(Number(etat.maj) || 0);
    if (avant && maj < avant.maj) return { ok: true, garde: true, maj: avant.maj };
    var alertes = ctl.controler(ancien, JSON.parse(texte), rep ? t - rep.quand : Infinity);
    q.ecrireSauvegarde.run(compte.id, texte, maj, t);
    // le repère avance une fois par jour, ou dès qu'une anomalie est notée (elle n'est ainsi comptée qu'une fois)
    if (!rep || alertes.length || t - rep.quand >= 86400000) q.ecrireRepere.run(compte.id, texte, t);
    var suspect = noterAlertes(compte, alertes);
    return { ok: true, maj: maj, suspect: suspect || undefined };
  }
  function recevoirPartage(compte, collection, donnees) {
    var s = q.sauvegarde.get(compte.id), etat = null;
    if (s) { try { etat = JSON.parse(s.etat); } catch (e) {} }
    if (!etat) throw comptes.erreur('sans_sauvegarde', 'Aucune partie enregistrée pour ce compte.', 409);
    var doc;
    if (collection === 'arene') doc = ctl.ficheArene(etat, donnees);
    else if (collection === 'encheres') doc = ctl.docEncheres(etat, donnees);
    else {   // journal : liste d'événements publics, nettoyée
      var l = Array.isArray(donnees && donnees.liste) ? donnees.liste.slice(-30) : [];
      doc = { liste: l.filter(function (e) { return e && typeof e === 'object'; }).map(function (e) {
        return { cible: String(e.cible || '').slice(0, 40), nom: String(e.nom || '').replace(/[<>\u0000-\u001f]/g, '').slice(0, 20), gagne: !!e.gagne, graine: Math.floor(Number(e.graine) || 0), t: Math.min(maintenant(), Math.floor(Number(e.t) || 0)), points: Math.max(0, Math.min(1e6, Math.floor(Number(e.points) || 0))) };
      }) };
    }
    if (!doc) throw comptes.erreur('partage', 'Document refusé.', 422);
    doc = nettoyer(doc); doc.maj = maintenant();
    var texte = JSON.stringify(doc);
    if (texte.length > MAX_PARTAGE) throw comptes.erreur('trop_gros', 'Document trop volumineux.', 413);
    q.ecrirePartage.run(collection, compte.id, texte, doc.maj);
    return { ok: true };
  }

  // ---------- routes
  async function api(req, res, chemin, url) {
    var ip = adresse(req), jeton = cookies(req)[COOKIE], compte = comptes.parJeton(jeton), m = req.method;
    if (!limite('api|' + ip, 600, 60000)) return refus(res, 429, 'debit', 'Trop de requêtes : réessaie dans une minute.');
    if (m !== 'GET' && m !== 'HEAD' && !ecritureLegitime(req)) return refus(res, 403, 'origine', 'Requête refusée.');

    if (chemin === '/api/sante') return json(res, 200, { ok: true });
    if (chemin === '/api/moi' && m === 'GET') return json(res, 200, { compte: compte ? { id: compte.id, pseudo: compte.pseudo, email: compte.email, suspect: compte.suspect || undefined } : null, inscriptions: inscriptions, version: AG.version });

    if (chemin === '/api/inscription' && m === 'POST') {
      if (!inscriptions) return refus(res, 403, 'inscriptions_fermees', 'Les inscriptions sont fermées pour l\'instant.');
      // au plus 5 comptes créés par heure et par connexion, et 40 essais (un essai raté ne coûte pas un compte)
      if (!libre('insc|' + ip, 5, 3600000) || !limite('insc_essai|' + ip, 40, 3600000)) return refus(res, 429, 'debit', 'Trop de comptes créés depuis cette connexion : réessaie plus tard.');
      var r1 = comptes.inscrire(await lireCorps(req, MAX_CORPS_COMPTE)); compter('insc|' + ip); poserCookie(res, r1.jeton);
      return json(res, 201, { compte: { id: r1.compte.id, pseudo: r1.compte.pseudo, email: r1.compte.email } });
    }
    if (chemin === '/api/connexion' && m === 'POST') {
      var c2 = await lireCorps(req, MAX_CORPS_COMPTE);
      if (!limite('conn|' + ip, 12, 600000) || !limite('conn|' + comptes.cleDe(c2.pseudo || ''), 8, 600000)) return refus(res, 429, 'debit', 'Trop d\'essais : réessaie dans dix minutes.');
      var r2 = comptes.connecter(c2); poserCookie(res, r2.jeton);
      return json(res, 200, { compte: { id: r2.compte.id, pseudo: r2.compte.pseudo, email: r2.compte.email } });
    }
    if (chemin === '/api/deconnexion' && m === 'POST') { comptes.deconnecter(jeton); poserCookie(res, null); return json(res, 200, { ok: true }); }

    // administration : journal de l'anti-triche
    if (chemin.indexOf('/api/admin/') === 0) {
      if (!opt.adminCle || !memeCle(req.headers['x-admin-cle'], opt.adminCle)) return refus(res, 404, 'introuvable', 'Page introuvable.');
      if (chemin === '/api/admin/controles' && m === 'GET') return json(res, 200, { suspects: q.suspects.all(), controles: q.controles.all(200), comptes: q.nbComptes.get().n });
      if (chemin === '/api/admin/blanchir' && m === 'POST') { var cb = await lireCorps(req, 2000); q.marquer.run(0, null, String(cb.compte || '')); q.supprimerControles.run(String(cb.compte || '')); return json(res, 200, { ok: true }); }
      return refus(res, 404, 'introuvable', 'Page introuvable.');
    }

    if (!compte) return refus(res, 401, 'non_connecte', 'Connecte-toi pour continuer.');

    if (chemin === '/api/mot-de-passe' && m === 'POST') {
      if (!limite('mdp|' + compte.id, 6, 600000)) return refus(res, 429, 'debit', 'Trop d\'essais : réessaie dans dix minutes.');
      var c3 = await lireCorps(req, MAX_CORPS_COMPTE); poserCookie(res, comptes.changerMotDePasse(compte.id, c3.ancien, c3.nouveau)); return json(res, 200, { ok: true });
    }
    if (chemin === '/api/compte' && m === 'DELETE') {
      if (!limite('mdp|' + compte.id, 6, 600000)) return refus(res, 429, 'debit', 'Trop d\'essais : réessaie dans dix minutes.');
      var c4 = await lireCorps(req, MAX_CORPS_COMPTE); comptes.effacer(compte.id, c4.motDePasse); poserCookie(res, null); return json(res, 200, { ok: true });
    }
    if (chemin === '/api/sauvegarde' && m === 'GET') {
      var s = q.sauvegarde.get(compte.id), e = null; if (s) { try { e = JSON.parse(s.etat); } catch (x) {} }
      return json(res, 200, { etat: e, maj: s ? s.maj : 0 });
    }
    if (chemin === '/api/sauvegarde' && m === 'PUT') {
      if (!limite('sauv|' + compte.id, 90, 60000)) return refus(res, 429, 'debit', 'Trop de sauvegardes : réessaie dans une minute.');
      return json(res, 200, recevoirSauvegarde(compte, await lireCorps(req, MAX_SAUVEGARDE + 4000)));
    }
    var mp = /^\/api\/partage\/([a-z]+)$/.exec(chemin);
    if (mp) {
      if (!COLLECTIONS[mp[1]]) return refus(res, 404, 'introuvable', 'Collection inconnue.');
      if (m === 'GET') {
        var max = Math.max(1, Math.min(300, Math.floor(Number(url.searchParams.get('max')) || 300)));
        var liste = q.partages.all(mp[1], compte.id, max).map(function (l) { var o; try { o = JSON.parse(l.donnees); } catch (x) { o = {}; } o.id = l.compte; return o; });
        return json(res, 200, { docs: liste });
      }
      if (m === 'PUT') {
        if (!limite('part|' + compte.id, 60, 60000)) return refus(res, 429, 'debit', 'Trop d\'envois : réessaie dans une minute.');
        var cp = await lireCorps(req, MAX_PARTAGE + 4000);
        return json(res, 200, recevoirPartage(compte, mp[1], cp.donnees));
      }
    }
    return refus(res, 404, 'introuvable', 'Page introuvable.');
  }

  var serveur = http.createServer(function (req, res) {
    var url; try { url = new URL(req.url, 'http://x'); } catch (e) { return refus(res, 400, 'chemin', 'Adresse illisible.'); }
    var chemin = url.pathname;
    if (chemin.indexOf('/api/') === 0) {
      api(req, res, chemin, url).catch(function (e) {
        if (res.headersSent) { try { res.end(); } catch (x) {} return; }
        if (e && e.statut) return refus(res, e.statut, e.code || 'erreur', e.message);
        console.error('[aguerri] erreur', chemin, e && e.stack || e); refus(res, 500, 'erreur', 'Erreur du serveur.');
      });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return refus(res, 405, 'methode', 'Méthode refusée.');
    if (chemin === '/sw.js') {   // service worker : jeu hors ligne
      var sw = Buffer.from(require('./hors_ligne.js').source(DIST), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Length': sw.length });
      return res.end(req.method === 'HEAD' ? undefined : sw);
    }
    servir(req, res, chemin);
  });
  serveur.requestTimeout = 30000; serveur.headersTimeout = 15000;
  return { serveur: serveur, base: base, comptes: comptes, fermer: function () { clearInterval(menage); return new Promise(function (ok) { serveur.close(function () { base.fermer(); ok(); }); if (serveur.closeAllConnections) serveur.closeAllConnections(); }); } };
}
exports.creer = creer;

if (require.main === module) {
  var e = process.env, port = Number(e.PORT) || 8080, hote = e.AG_HOTE || '127.0.0.1', dist = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('dist/index.html est absent : lance d\'abord « node outils/construire.js ».'); process.exit(1); }
  var app = creer({ base: e.AG_BASE || path.join(__dirname, '..', 'donnees', 'aguerri.sqlite'), dist: dist, inscriptions: e.AG_INSCRIPTIONS !== '0', cookieSur: e.AG_COOKIE_SUR === '1', proxy: e.AG_PROXY === '1', adminCle: e.AG_ADMIN_CLE || '' });
  app.serveur.listen(port, hote, function () { console.log('Aguerri est ouvert : http://' + (hote === '0.0.0.0' ? 'localhost' : hote) + ':' + port); });
  var arret = function () { app.fermer().then(function () { process.exit(0); }); setTimeout(function () { process.exit(0); }, 3000).unref(); };
  process.on('SIGINT', arret); process.on('SIGTERM', arret);
}
