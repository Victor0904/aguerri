/* Aguerri — outils d'administration, à lancer sur la machine du serveur : node outils/admin.js <commande>
     comptes                    liste des comptes
     suspects                   comptes marqués par l'anti-triche
     controles [pseudo]         journal de l'anti-triche (tout, ou un seul compte)
     blanchir <pseudo>          retire la marque « suspect » et efface son journal
     mot-de-passe <pseudo>      remplace le mot de passe par un mot de passe provisoire (affiché une fois) et ferme ses sessions
     exporter <pseudo>          écrit la sauvegarde du compte sur la sortie (JSON)
     supprimer <pseudo>         efface le compte et toutes ses données
   La base est celle de AG_BASE (par défaut donnees/aguerri.sqlite). */
'use strict';
var path = require('path'), crypto = require('crypto');
var chemin = process.env.AG_BASE || path.join(__dirname, '..', 'donnees', 'aguerri.sqlite');
var base = require('../serveur/base.js').ouvrir(chemin), comptes = require('../serveur/comptes.js')(base), q = base.q;
var cmd = process.argv[2], arg = process.argv[3];
function date(t) { return t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '-'; }
function compte(pseudo) { var c = pseudo && q.compteParCle.get(comptes.cleDe(pseudo)); if (!c) { console.error('Compte introuvable : ' + pseudo); process.exit(1); } return c; }
function resume(id) {
  var s = q.sauvegarde.get(id); if (!s) return 'aucune partie';
  try { var e = JSON.parse(s.etat), AGr = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSSS', 'SSSS+']; return e.persos.map(function (p) { return p.nom + ' (rang ' + AGr[p.rang] + ', étage ' + (p.tour && p.tour.max || 0) + ')'; }).join(', ') + ' ; ' + Math.round(e.or) + ' or'; } catch (x) { return 'partie illisible'; }
}
if (cmd === 'comptes') {
  var l = base.db.prepare('SELECT * FROM comptes ORDER BY cree').all();
  l.forEach(function (c) { console.log([c.pseudo.padEnd(20), 'créé ' + date(c.cree), 'vu ' + date(c.vu), c.suspect ? 'SUSPECT' : '       ', resume(c.id)].join('  ')); });
  console.log(l.length + ' compte(s)');
} else if (cmd === 'suspects') {
  q.suspects.all().forEach(function (c) { console.log(c.pseudo.padEnd(20) + '  ' + (c.motif || '') + '  ' + resume(c.id)); });
} else if (cmd === 'controles') {
  var id = arg ? compte(arg).id : null;
  q.controles.all(500).filter(function (k) { return !id || k.compte === id; }).reverse().forEach(function (k) { console.log(date(k.quand) + '  ' + String(k.pseudo || k.compte).padEnd(20) + '  gravité ' + k.gravite + '  ' + k.motif + (k.detail ? ' — ' + k.detail : '')); });
} else if (cmd === 'blanchir') {
  var c1 = compte(arg); q.marquer.run(0, null, c1.id); q.supprimerControles.run(c1.id); console.log(c1.pseudo + ' : marque retirée.');
} else if (cmd === 'mot-de-passe') {
  var c2 = compte(arg), provisoire = crypto.randomBytes(9).toString('base64url'), sel = crypto.randomBytes(16).toString('hex');
  q.majSecret.run(sel, crypto.scryptSync(provisoire, sel, 64, { N: 16384, r: 8, p: 1 }).toString('hex'), c2.id); q.fermerSessions.run(c2.id);
  console.log(c2.pseudo + ' : mot de passe provisoire = ' + provisoire + '\nTransmets-le au joueur ; il le change ensuite dans Réglages > Compte.');
} else if (cmd === 'exporter') {
  var s = q.sauvegarde.get(compte(arg).id); process.stdout.write(s ? s.etat + '\n' : 'null\n');
} else if (cmd === 'supprimer') {
  var c3 = compte(arg); base.effacerCompte(c3.id); console.log(c3.pseudo + ' : compte et données effacés.');
} else {
  console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0].replace('/* ', ''));
}
base.fermer();
