/* Faux environnement d'artefact pour les essais : window.claude.use('db'|'user'), base gardée dans localStorage['__fauxdb']. */
(function () {
  var CLE = '__fauxdb', uid = window.__fauxUid || 'u_essai';
  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { return {}; } }
  function ecrire(s) { localStorage.setItem(CLE, JSON.stringify(s)); }
  function copie(o) { return JSON.parse(JSON.stringify(o)); }
  function snap(chemin, s) { var d = s[chemin]; return { id: chemin.split('/').pop(), exists: d !== undefined, data: function () { return d === undefined ? undefined : Object.freeze(copie(d)); }, metadata: { fromCache: false, hasPendingWrites: false } }; }
  function verif(chemin, pair) { var n = chemin.split('/').length; if ((n % 2 === 0) !== pair) throw new TypeError('parité du chemin : ' + chemin); }
  function doc(chemin) {
    verif(chemin, true);
    return {
      id: chemin.split('/').pop(), path: chemin,
      get: function () { return Promise.resolve(snap(chemin, lire())); },
      set: function (d) { if (!d || typeof d !== 'object' || Array.isArray(d)) return Promise.reject({ code: 'invalid_argument' }); var p = chemin.split('/'); if (p[0] === 'data' && p[1] === 'users' && p[2] !== uid) return Promise.reject({ code: 'invalid_argument' }); var s = lire(); s[chemin] = copie(d); ecrire(s); window.__fauxEcritures = (window.__fauxEcritures || 0) + 1; return Promise.resolve(); },
      update: function (d) { var s = lire(); if (s[chemin] === undefined) return Promise.reject({ code: 'invalid_argument' }); Object.assign(s[chemin], copie(d)); ecrire(s); return Promise.resolve(); },
      delete: function () { var s = lire(); delete s[chemin]; ecrire(s); return Promise.resolve(); },
      collection: function (p) { return col(chemin + '/' + p); }
    };
  }
  function col(chemin) {
    verif(chemin, false);
    var q = {
      path: chemin, doc: function (id) { return doc(chemin + '/' + (id || Math.random().toString(36).slice(2))); },
      where: function () { return q; }, orderBy: function () { return q; }, limit: function () { return q; },
      get: function () { var s = lire(), n = chemin.split('/').length + 1, docs = Object.keys(s).filter(function (k) { return k.indexOf(chemin + '/') === 0 && k.split('/').length === n; }).sort().map(function (k) { return snap(k, s); }); return Promise.resolve({ docs: docs, size: docs.length, empty: !docs.length }); }
    };
    return q;
  }
  var db = Object.freeze({ doc: doc, collection: col }), user = Object.freeze({ id: function () { return Promise.resolve(uid); }, isOwner: function () { return true; } });
  window.claude = Object.freeze({ use: function (n) { return new Promise(function (ok) { setTimeout(function () { ok(n === 'db' ? db : n === 'user' ? user : null); }, 60); }); } });
})();
