/* Jeu hors ligne : fabrique le service worker servi à l'adresse /sw.js (rien de tout cela dans l'artefact Claude, qui n'a pas de serveur).
   - la page : le réseau d'abord, la dernière copie si le serveur ne répond pas en quatre secondes ;
   - les images : la copie d'abord, avec l'empreinte de chaque fichier ; une image changée est reprise, les autres ne se téléchargent plus ;
   - les polices : la copie d'abord ;
   - /api : jamais touché. Hors ligne, le jeu garde la partie sur l'appareil et l'envoie au retour du réseau (AG.store, src/etat.js). */
'use strict';
var fs = require('fs'), path = require('path'), crypto = require('crypto');

function travailleur() {   // le corps de cette fonction devient /sw.js ; IMAGES = { 'img/x.webp': empreinte }
  var PAGE = 'aguerri-page', IMG = 'aguerri-images', POLICES = 'aguerri-polices', BASE = new URL('./', self.location.href).href;
  function cle(nom) { return BASE + nom + '?e=' + IMAGES[nom]; }
  function garder(cache, k, r) { if (r && r.ok) return caches.open(cache).then(function (c) { return c.put(k, r.clone()); }).then(function () { return r; }, function () { return r; }); return r; }
  self.addEventListener('install', function (ev) {
    ev.waitUntil(fetch(BASE, { cache: 'no-cache' }).then(function (r) { return garder(PAGE, BASE, r); }).catch(function () {}).then(function () { return self.skipWaiting(); }));
  });
  self.addEventListener('activate', function (ev) {
    ev.waitUntil(caches.open(IMG).then(function (c) {
      var bonnes = {}; Object.keys(IMAGES).forEach(function (n) { bonnes[cle(n)] = 1; });
      return c.keys().then(function (l) { return Promise.all(l.map(function (q) { return bonnes[q.url] ? null : c.delete(q); })); });
    }).then(function () { return self.clients.claim(); }));
  });
  function image(nom) {
    var k = cle(nom);
    return caches.open(IMG).then(function (c) { return c.match(k); }).then(function (r) { return r || fetch(k).then(function (n) { return garder(IMG, k, n); }); });
  }
  function page(req) {
    return new Promise(function (ok, ko) {
      var fini = false; function copie() { return caches.open(PAGE).then(function (c) { return c.match(BASE); }); }
      var t = setTimeout(function () { copie().then(function (r) { if (r && !fini) { fini = true; ok(r); } }); }, 4000);
      fetch(req).then(function (r) { clearTimeout(t); return garder(PAGE, BASE, r); }).then(function (r) { if (!fini) { fini = true; ok(r); } },
        function (e) { clearTimeout(t); copie().then(function (r) { if (fini) return; fini = true; if (r) ok(r); else ko(e); }); });
    });
  }
  self.addEventListener('fetch', function (ev) {
    var q = ev.request, u; if (q.method !== 'GET') return;
    u = new URL(q.url);
    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
      ev.respondWith(caches.open(POLICES).then(function (c) { return c.match(q.url); }).then(function (r) { return r || fetch(q).then(function (n) { if (n.type === 'opaque') return caches.open(POLICES).then(function (c) { return c.put(q.url, n.clone()); }).then(function () { return n; }); return garder(POLICES, q.url, n); }); }));
      return;
    }
    if (u.href.indexOf(BASE) !== 0) return;
    var nom = decodeURIComponent(u.href.slice(BASE.length).split(/[?#]/)[0]);
    if (nom === '' || nom === 'index.html') { ev.respondWith(page(q)); return; }
    if (Object.prototype.hasOwnProperty.call(IMAGES, nom)) ev.respondWith(image(nom));
  });
  // « complet » : la page demande de finir la copie, quatre images à la fois, pour pouvoir jouer partout sans réseau
  self.addEventListener('message', function (ev) {
    if (ev.data !== 'complet') return;
    ev.waitUntil(caches.open(IMG).then(function (c) { return c.keys(); }).then(function (l) {
      var la = {}; l.forEach(function (q) { la[q.url] = 1; });
      var reste = Object.keys(IMAGES).filter(function (n) { return !la[cle(n)]; });
      function suite() { var n = reste.shift(); return n ? image(n).then(suite) : null; }
      return Promise.all([suite(), suite(), suite(), suite()]);
    }).catch(function () {}));   // réseau perdu en route : la prochaine visite reprendra où l'on s'est arrêté
  });
}

var memo = {};
/** Texte de /sw.js pour ce dossier. Change dès qu'une image change : le navigateur installe alors la nouvelle version. */
exports.source = function (dist) {
  var dossier = path.join(dist, 'img'), noms, marque;
  try { noms = fs.readdirSync(dossier).sort(); marque = noms.length + '|' + fs.statSync(path.join(dist, 'index.html')).mtimeMs; } catch (e) { noms = []; marque = 'vide'; }
  if (memo[dist] && memo[dist].marque === marque) return memo[dist].texte;
  var images = {};
  noms.forEach(function (n) { images['img/' + n] = crypto.createHash('sha1').update(fs.readFileSync(path.join(dossier, n))).digest('hex').slice(0, 8); });
  var corps = travailleur.toString(); corps = corps.slice(corps.indexOf('{') + 1, corps.lastIndexOf('}'));
  memo[dist] = { marque: marque, texte: '/* Aguerri, jeu hors ligne : voir serveur/hors_ligne.js */\n\'use strict\';\nvar IMAGES = ' + JSON.stringify(images) + ';\n' + corps };
  return memo[dist].texte;
};
