/* Absence et horloge : node absence.js [graines=6]
   1. Une absence de N jours (à partir du jour 20) : total de caractéristiques au jour 30, avant/après rattrapage. Le rattrapage ne doit jamais faire mieux qu'un joueur présent.
   2. Un joueur qui ne vient qu'un jour sur trois, ou un jour sur deux, face au joueur quotidien (non exploitable : le rattrapage ne vaut pas la présence).
   3. Garde d'horloge : une date en arrière ne rejoue ni quêtes, ni parts du jour, ni énergie. */
'use strict';
var Sim = require('./sim.js'), L = require('./charge.js'), AG = L.AG, R = AG.regles, ns = Number(process.argv[2] || 6);
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function essai(nom, prof, cfg) {
  var t = [], s = [];
  for (var i = 1; i <= ns; i++) { var r = Sim.run(Object.assign({ profil: prof, mu: 7, sd: 2, jours: 30, seed: 900 + i }, cfg)); t.push(r.final.total); s.push(r.cumul.seances); }
  console.log(nom.padEnd(46) + ' total j30 ' + med(t).toFixed(0).padStart(5) + ' | séances ' + String(med(s)).padStart(4));
  return med(t);
}
console.log('--- absence à partir du jour 20');
var base = essai('régulier présent', 'regulier', {});
[2, 4, 7, 10].forEach(function (n) { essai('régulier, absent ' + n + ' jours', 'regulier', { absence: { debut: 20, jours: n } }); });
console.log('--- fréquence de présence');
essai('régulier tous les jours', 'regulier', {});
essai('régulier un jour sur deux', 'regulier', { absence: { debut: 3, jours: 1 } });
console.log('--- garde d\'horloge');
var p = (AG.etat = AG.nouvelEtat(), R.creerPerso({ nom: 'Test', race: 'humain', sexe: 'f', cls: 'guerrier' }), AG.perso());
var h = L.horloge; h.t = L.T0 + 3 * 86400000;
var j1 = AG.jour(), s1 = AG.semaine(); R.partDuJour(p, 'force'); R.depenser(p, 10);
var e1 = p.energie, q1 = JSON.stringify(AG.quetes.duJour(p).map(function (q) { return q.texte; }));
h.t = L.T0;   // l'horloge recule de 3 jours
var q2 = JSON.stringify(AG.quetes.duJour(p).map(function (q) { return q.texte; }));
console.log('jour inchangé après recul de l\'horloge :', AG.jour() === j1, '| semaine inchangée :', AG.semaine() === s1, '| quêtes identiques :', q1 === q2, '| énergie non regagnée :', p.energie <= e1 + 0.5);
h.t = L.T0 + 3 * 86400000 + 1000;
console.log('après retour à la date vue : jour', AG.jour() === j1 ? 'même' : AG.jour());
