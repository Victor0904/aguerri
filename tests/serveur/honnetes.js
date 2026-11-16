/* Le contrôle des sauvegardes ne doit JAMAIS inquiéter un joueur honnête : node tests/serveur/honnetes.js [jours]
   Des joueurs simulés (tests/contre_gestion/sim.js : vraies règles, de l'occasionnel à l'acharné, du débutant au très bon aux mini-jeux) jouent jour après jour ;
   chaque fin de journée est contrôlée comme le ferait le serveur (repère fixé une fois par jour). Aucune alerte n'est tolérée.
   Affiche aussi la marge : le plus grand rapport gain / borne observé (1 = à la limite). */
'use strict';
var path = require('path'), ctl = require(path.join(__dirname, '..', '..', 'serveur', 'controle.js'));
var Sim = require(path.join(__dirname, '..', 'contre_gestion', 'sim.js'));
var jours = Number(process.argv[2]) || 40, echecs = 0, lignes = [], pire = { stats: 0, etages: 0, or: 0, reste: 0 };
[['occasionnel', 5], ['occasionnel', 11], ['regulier', 7], ['regulier', 11], ['regulier', 16], ['acharne', 7], ['acharne', 11], ['acharne', 18]].forEach(function (c, i) {
  ['guerrier', 'mage'].forEach(function (cls, k) {
    if (k && i % 3) return;
    var repere = null, quand = 0, alertes = 0, m = {};
    var S = Sim.run({ profil: c[0], mu: c[1], sd: 2, seed: 900 + 17 * i + k, jours: jours, cls: cls, surJour: function (d, etat, t) {
      var al = ctl.controler(repere, etat, repere ? t - quand : Infinity, m);
      if (al.length) { alertes += al.length; echecs += al.length; console.log('  ALERTE ' + c[0] + ' ' + c[1] + ' ' + cls + ' jour ' + d + ' : ' + JSON.stringify(al)); }
      repere = etat; quand = t;
    } });
    ['stats', 'etages', 'or', 'reste'].forEach(function (x) { if (m[x] > pire[x]) pire[x] = m[x]; });
    lignes.push((c[0] + ' niveau ' + c[1] + ' ' + cls).padEnd(34) + ' rang ' + AG.RANGS[S.final.rang].padEnd(5) + ' étage ' + String(S.final.etage).padStart(3) + '  alertes ' + alertes + '  gain/borne : caractéristiques ' + (m.stats || 0).toFixed(2) + ', étages ' + (m.etages || 0).toFixed(2) + ', or ' + (m.or || 0).toFixed(2) + ' ; vie laissée à l\'ennemi au rejeu ' + Math.round((m.reste || 0) * 100) + ' %');
  });
});
console.log(lignes.join('\n'));
console.log('\nPlus grand rapport gain / borne : caractéristiques ' + pire.stats.toFixed(2) + ', étages ' + pire.etages.toFixed(2) + ', or ' + pire.or.toFixed(2) + ' (1 = à la limite) ; vie laissée à l\'ennemi au rejeu : ' + Math.round(pire.reste * 100) + ' % au pire (alerte au-delà de ' + Math.round(ctl.BORNES.resteMax * 100) + ' %)');
console.log(echecs ? echecs + ' ALERTE(S) sur des joueurs honnêtes : ÉCHEC' : 'Aucune alerte sur ' + lignes.length + ' joueurs honnêtes pendant ' + jours + ' jours : OK');
process.exit(echecs ? 1 : 0);
