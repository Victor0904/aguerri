/* Aguerri — comptes et sessions.
   Mot de passe : scrypt avec un sel par compte ; jamais stocké ni journalisé en clair.
   Session : jeton aléatoire remis dans un cookie HttpOnly ; la base ne garde que son empreinte SHA-256. */
'use strict';
var crypto = require('crypto');

var DUREE_SESSION = 60 * 86400000;   // 60 jours, prolongés à chaque visite
var PSEUDO_MIN = 3, PSEUDO_MAX = 20, MDP_MIN = 8, MDP_MAX = 200;

function cleDe(pseudo) { return String(pseudo).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim(); }
function empreinte(jeton) { return crypto.createHash('sha256').update(jeton).digest('hex'); }
function hacher(motDePasse, sel) { return crypto.scryptSync(String(motDePasse).normalize('NFKC'), sel, 64, { N: 16384, r: 8, p: 1 }).toString('hex'); }
function egal(a, b) { var x = Buffer.from(a, 'hex'), y = Buffer.from(b, 'hex'); return x.length === y.length && crypto.timingSafeEqual(x, y); }

/** Renvoie le pseudo nettoyé, ou lève une erreur lisible. */
function validerPseudo(p) {
  if (typeof p !== 'string') throw erreur('pseudo', 'Choisis un pseudo.');
  p = p.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (p.length < PSEUDO_MIN || p.length > PSEUDO_MAX) throw erreur('pseudo', 'Le pseudo fait entre ' + PSEUDO_MIN + ' et ' + PSEUDO_MAX + ' caractères.');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u.test(p)) throw erreur('pseudo', 'Le pseudo ne contient que des lettres, des chiffres, des espaces et . _ - \'');
  return p;
}
function validerMdp(m) {
  if (typeof m !== 'string' || m.length < MDP_MIN) throw erreur('mot_de_passe', 'Le mot de passe fait au moins ' + MDP_MIN + ' caractères.');
  if (m.length > MDP_MAX) throw erreur('mot_de_passe', 'Mot de passe trop long.');
  return m;
}
function validerEmail(e) {
  if (e == null || e === '') return null;
  if (typeof e !== 'string' || e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw erreur('email', 'Cette adresse e-mail n\'a pas l\'air valide.');
  return e.trim().toLowerCase();
}
function erreur(code, message, statut) { var e = new Error(message); e.code = code; e.statut = statut || 400; return e; }

module.exports = function (base) {
  var q = base.q;
  function public_(c) { return { id: c.id, pseudo: c.pseudo, email: c.email || null, cree: c.cree, suspect: !!c.suspect }; }
  function ouvrirSession(id) {
    var jeton = crypto.randomBytes(32).toString('base64url'), t = Date.now();
    q.creerSession.run(empreinte(jeton), id, t, t + DUREE_SESSION);
    return jeton;
  }
  return {
    DUREE_SESSION: DUREE_SESSION, erreur: erreur, cleDe: cleDe,
    /** inscrire({ pseudo, motDePasse, email }) -> { compte, jeton } */
    inscrire: function (o) {
      var pseudo = validerPseudo(o && o.pseudo), mdp = validerMdp(o && o.motDePasse), email = validerEmail(o && o.email), cle = cleDe(pseudo);
      if (q.compteParCle.get(cle)) throw erreur('pseudo_pris', 'Ce pseudo est déjà pris.', 409);
      var id = 'u' + crypto.randomBytes(9).toString('hex'), sel = crypto.randomBytes(16).toString('hex'), t = Date.now();
      q.creerCompte.run(id, pseudo, cle, email, sel, hacher(mdp, sel), t, t);
      return { compte: public_(q.compteParId.get(id)), jeton: ouvrirSession(id) };
    },
    /** connecter({ pseudo, motDePasse }) -> { compte, jeton } ; même message que le pseudo existe ou non. */
    connecter: function (o) {
      var refus = erreur('identifiants', 'Pseudo ou mot de passe incorrect.', 401);
      if (!o || typeof o.pseudo !== 'string' || typeof o.motDePasse !== 'string' || o.motDePasse.length > MDP_MAX) throw refus;
      var c = q.compteParCle.get(cleDe(o.pseudo));
      // on calcule toujours une empreinte, pour que le temps de réponse ne dise pas si le pseudo existe
      var h = hacher(o.motDePasse, c ? c.sel : '00000000000000000000000000000000');
      if (!c || !egal(h, c.hache)) throw refus;
      q.majVu.run(Date.now(), c.id);
      return { compte: public_(c), jeton: ouvrirSession(c.id) };
    },
    /** Compte de la session, ou null ; prolonge la session au passage. */
    parJeton: function (jeton) {
      if (!jeton || typeof jeton !== 'string' || jeton.length > 100) return null;
      var e = empreinte(jeton), s = q.session.get(e), t = Date.now();
      if (!s) return null;
      if (s.expire < t) { q.fermerSession.run(e); return null; }
      if (s.expire - t < DUREE_SESSION - 86400000) q.prolonger.run(t + DUREE_SESSION, e);
      var c = q.compteParId.get(s.compte);
      return c ? public_(c) : null;
    },
    deconnecter: function (jeton) { if (jeton) q.fermerSession.run(empreinte(jeton)); },
    /** Change le mot de passe et ferme les autres sessions ; renvoie un nouveau jeton. */
    changerMotDePasse: function (id, ancien, nouveau) {
      var c = q.compteParId.get(id);
      if (!c || typeof ancien !== 'string' || !egal(hacher(ancien, c.sel), c.hache)) throw erreur('identifiants', 'Mot de passe actuel incorrect.', 401);
      var mdp = validerMdp(nouveau), sel = crypto.randomBytes(16).toString('hex');
      q.majSecret.run(sel, hacher(mdp, sel), id); q.fermerSessions.run(id);
      return ouvrirSession(id);
    },
    /** Efface le compte et toutes ses données, après vérification du mot de passe. */
    effacer: function (id, motDePasse) {
      var c = q.compteParId.get(id);
      if (!c || typeof motDePasse !== 'string' || !egal(hacher(motDePasse, c.sel), c.hache)) throw erreur('identifiants', 'Mot de passe incorrect.', 401);
      base.effacerCompte(id);
    },
    purger: function () { q.purgerSessions.run(Date.now()); }
  };
};
