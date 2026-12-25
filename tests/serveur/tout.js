/* Tous les essais du serveur : node tests/serveur/tout.js   (ou : npm test)
   Le parcours dans un vrai navigateur (tests/serveur/navigateur.py) demande Python et Playwright ; il est lancé s'ils sont là, sinon signalé. */
'use strict';
var cp = require('child_process'), path = require('path'), ok = true;
function lancer(nom, cmd, args) {
  var r = cp.spawnSync(cmd, args, { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8', timeout: 600000 });
  var sortie = (r.stdout || '') + (r.stderr || ''), derniere = sortie.trim().split('\n').filter(function (l) { return !/Warning|trace-warnings/.test(l); }).pop() || '';
  var bon = r.status === 0; if (!bon) { ok = false; console.log(sortie.split('\n').filter(function (l) { return /ÉCHEC|ALERTE|Error/.test(l); }).slice(0, 12).join('\n')); }
  console.log((bon ? 'OK     ' : 'ÉCHEC  ') + nom.padEnd(34) + derniere.slice(0, 150));
  return r;
}
var N = ['--disable-warning=ExperimentalWarning'];
lancer('construction', 'node', ['outils/construire.js']);
lancer('serveur : comptes, API, protections', 'node', N.concat(['tests/serveur/api.js']));
lancer('anti-triche : joueurs honnêtes', 'node', N.concat(['tests/serveur/honnetes.js', '40']));
lancer('anti-triche : tricheurs', 'node', N.concat(['tests/serveur/tricheurs.js']));
var py = cp.spawnSync('python3', ['-c', 'import playwright'], { encoding: 'utf8' });
if (py.status === 0) { lancer('navigateur : parcours complet', 'python3', ['tests/serveur/navigateur.py']); lancer('navigateur : jeu hors ligne', 'python3', ['tests/serveur/hors_ligne.py']); }
else console.log('SAUTÉ  navigateur : parcours complet      (Python et Playwright absents de cette machine)');
process.exit(ok ? 0 : 1);
