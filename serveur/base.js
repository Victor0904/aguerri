/* Aguerri — base de données du serveur (SQLite intégré à Node, un seul fichier).
   Tables : comptes, sessions, sauvegardes (une par compte), reperes (état de référence du contrôle, un par compte), partages (documents publics : arène, journal, enchères), controles (journal de l'anti-triche). */
'use strict';
var fs = require('fs'), path = require('path');
var DatabaseSync;
try { DatabaseSync = require('node:sqlite').DatabaseSync; }
catch (e) { throw new Error('Ce serveur demande Node 22.13 ou plus récent (module node:sqlite). Version actuelle : ' + process.version); }

var SCHEMA = [
  'CREATE TABLE IF NOT EXISTS comptes (id TEXT PRIMARY KEY, pseudo TEXT NOT NULL, cle TEXT NOT NULL UNIQUE, email TEXT, sel TEXT NOT NULL, hache TEXT NOT NULL, cree INTEGER NOT NULL, vu INTEGER, suspect INTEGER NOT NULL DEFAULT 0, motif TEXT)',
  'CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL, cree INTEGER NOT NULL, expire INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessions_compte ON sessions (compte)',
  'CREATE TABLE IF NOT EXISTS sauvegardes (compte TEXT PRIMARY KEY, etat TEXT NOT NULL, maj INTEGER NOT NULL, recu INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS reperes (compte TEXT PRIMARY KEY, etat TEXT NOT NULL, quand INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS partages (collection TEXT NOT NULL, compte TEXT NOT NULL, donnees TEXT NOT NULL, maj INTEGER NOT NULL, PRIMARY KEY (collection, compte))',
  'CREATE TABLE IF NOT EXISTS controles (id INTEGER PRIMARY KEY AUTOINCREMENT, compte TEXT NOT NULL, quand INTEGER NOT NULL, gravite INTEGER NOT NULL, motif TEXT NOT NULL, detail TEXT)',
  'CREATE INDEX IF NOT EXISTS controles_compte ON controles (compte, quand)'
];

/** ouvrir(chemin) -> objet d'accès. `:memory:` pour les essais. */
exports.ouvrir = function (chemin) {
  if (chemin !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(chemin)), { recursive: true });
  var db = new DatabaseSync(chemin);
  db.exec('PRAGMA journal_mode = WAL'); db.exec('PRAGMA foreign_keys = ON'); db.exec('PRAGMA busy_timeout = 4000');
  SCHEMA.forEach(function (s) { db.exec(s); });
  var q = {}, P = function (nom, sql) { q[nom] = db.prepare(sql); };
  P('compteParCle', 'SELECT * FROM comptes WHERE cle = ?');
  P('compteParId', 'SELECT * FROM comptes WHERE id = ?');
  P('creerCompte', 'INSERT INTO comptes (id, pseudo, cle, email, sel, hache, cree, vu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  P('majSecret', 'UPDATE comptes SET sel = ?, hache = ? WHERE id = ?');
  P('majVu', 'UPDATE comptes SET vu = ? WHERE id = ?');
  P('marquer', 'UPDATE comptes SET suspect = ?, motif = ? WHERE id = ?');
  P('supprimerCompte', 'DELETE FROM comptes WHERE id = ?');
  P('creerSession', 'INSERT INTO sessions (jeton, compte, cree, expire) VALUES (?, ?, ?, ?)');
  P('session', 'SELECT * FROM sessions WHERE jeton = ?');
  P('prolonger', 'UPDATE sessions SET expire = ? WHERE jeton = ?');
  P('fermerSession', 'DELETE FROM sessions WHERE jeton = ?');
  P('fermerSessions', 'DELETE FROM sessions WHERE compte = ?');
  P('purgerSessions', 'DELETE FROM sessions WHERE expire < ?');
  P('sauvegarde', 'SELECT etat, maj, recu FROM sauvegardes WHERE compte = ?');
  P('ecrireSauvegarde', 'INSERT INTO sauvegardes (compte, etat, maj, recu) VALUES (?, ?, ?, ?) ON CONFLICT (compte) DO UPDATE SET etat = excluded.etat, maj = excluded.maj, recu = excluded.recu');
  P('supprimerSauvegarde', 'DELETE FROM sauvegardes WHERE compte = ?');
  P('repere', 'SELECT etat, quand FROM reperes WHERE compte = ?');
  P('ecrireRepere', 'INSERT INTO reperes (compte, etat, quand) VALUES (?, ?, ?) ON CONFLICT (compte) DO UPDATE SET etat = excluded.etat, quand = excluded.quand');
  P('supprimerRepere', 'DELETE FROM reperes WHERE compte = ?');
  P('ecrirePartage', 'INSERT INTO partages (collection, compte, donnees, maj) VALUES (?, ?, ?, ?) ON CONFLICT (collection, compte) DO UPDATE SET donnees = excluded.donnees, maj = excluded.maj');
  P('partages', 'SELECT p.compte, p.donnees, p.maj FROM partages p JOIN comptes c ON c.id = p.compte WHERE p.collection = ? AND (c.suspect = 0 OR p.compte = ?) ORDER BY p.maj DESC LIMIT ?');
  P('supprimerPartages', 'DELETE FROM partages WHERE compte = ?');
  P('noter', 'INSERT INTO controles (compte, quand, gravite, motif, detail) VALUES (?, ?, ?, ?, ?)');
  P('recents', 'SELECT COUNT(*) AS n FROM controles WHERE compte = ? AND quand > ? AND gravite >= ?');
  P('controles', 'SELECT k.id, k.compte, c.pseudo, c.suspect, k.quand, k.gravite, k.motif, k.detail FROM controles k LEFT JOIN comptes c ON c.id = k.compte ORDER BY k.id DESC LIMIT ?');
  P('suspects', 'SELECT id, pseudo, motif, cree, vu FROM comptes WHERE suspect = 1 ORDER BY vu DESC LIMIT 200');
  P('supprimerControles', 'DELETE FROM controles WHERE compte = ?');
  P('nbComptes', 'SELECT COUNT(*) AS n FROM comptes');
  return {
    db: db, q: q,
    fermer: function () { try { db.close(); } catch (e) {} },
    /** Efface un compte et tout ce qui lui appartient. */
    effacerCompte: function (id) {
      db.exec('BEGIN');
      try { q.fermerSessions.run(id); q.supprimerSauvegarde.run(id); q.supprimerRepere.run(id); q.supprimerPartages.run(id); q.supprimerControles.run(id); q.supprimerCompte.run(id); db.exec('COMMIT'); }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    }
  };
};
