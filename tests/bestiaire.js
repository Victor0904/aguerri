/* Règles du bestiaire et des étoiles : node tests/bestiaire.js */
'use strict';
var path = require('path'), AG = require('./charger.js');
['objets.js', 'etat.js', 'profondeurs.js', 'bestiaire.js', 'social.js', 'encheres.js', 'objectifs.js'].forEach(function (f) { require(path.join(__dirname, '..', 'src', f)); });
var B = AG.bestiaire, R = AG.regles, echecs = 0;
AG.sauver = function () {};
function ok(nom, cond, detail) { if (!cond) echecs++; console.log((cond ? 'ok     ' : 'ÉCHEC  ') + nom + (cond ? '' : '  ' + JSON.stringify(detail))); }
function neuf(max) { AG.etat = AG.nouvelEtat(); var p = R.creerPerso({ nom: 'Essai', race: 'humain', sexe: 'f', cls: 'guerrier' }); p.tour.max = max || 0; if (AG.etat.persos.indexOf(p) < 0) AG.etat.persos.push(p); AG.etat.actif = p.id; return p; }
function res(gagne, pv, duree) { return { vainqueur: gagne ? 'a' : 'b', duree: duree, evts: [], a: { pvMax: 100, pvFin: pv }, b: { pvMax: 100, pvFin: gagne ? 0 : 50 } }; }
var n, s, p, x;

for (n = 1, x = []; n <= 100; n++) if (!B.lore(n) || B.lore(n).length < 20) x.push(n); ok('cent portraits', !x.length, x);
var vus = {}; for (n = 1, x = []; n <= 100; n++) { if (vus[B.lore(n)]) x.push(n); vus[B.lore(n)] = 1; } ok('aucun portrait en double', !x.length, x);
ok('dix chapitres complets', B.SECTIONS.length === 10 && B.SECTIONS.every(function (c) { return c.recit && c.avant && c.apres; }));
ok('au-delà du centième étage, le portrait suit l\'adversaire', [101, 137, 160, 161, 240].every(function (n) { return AG.tour.etage(n).nom.indexOf(AG.tour.etage(B.gabarit(n)).nom) === 0 || AG.tour.etage(n).sprite === AG.tour.etage(B.gabarit(n)).sprite; }), [101, 160, 161].map(function (n) { return [AG.tour.etage(n).nom, AG.tour.etage(B.gabarit(n)).nom]; }));

p = neuf(0); ok('partie neuve : rien de connu, aucune étoile', B.connus(p) === 0 && B.total(p) === 0 && B.aRecevoir(p) === 0);
p = neuf(23); ok('ancienne sauvegarde : une étoile et une victoire par étage vaincu', B.total(p) === 23 && B.connus(p) === 23 && B.etoiles(p, 24) === 0, [B.total(p), B.connus(p)]);

p = neuf(4); var lim = B.duree(5, p.cls);
var f = R.finEtage(p, AG.tour.etage(5), res(true, 30, lim + 5), 1); ok('victoire lente et blessée : une étoile, neuve', f.etoiles.masque === 1 && f.etoiles.nouvelles === 1 && p.tour.max === 5, f.etoiles);
f = R.finEtage(p, AG.tour.etage(5), res(true, 80, lim + 5), 2); ok('vie gardée : la seconde s\'ajoute', f.etoiles.masque === 3 && f.etoiles.nouvelles === 2, f.etoiles);
f = R.finEtage(p, AG.tour.etage(5), res(true, 10, lim), 3); ok('vite : la troisième s\'ajoute, les autres restent', f.etoiles.masque === 7 && f.etoiles.nouvelles === 4, f.etoiles);
f = R.finEtage(p, AG.tour.etage(5), res(true, 10, 80), 4); ok('un combat moins bon n\'enlève rien', f.etoiles.masque === 7 && f.etoiles.nouvelles === 0, f.etoiles);
f = R.finEtage(p, AG.tour.etage(6), res(false, 0, 30), 5); ok('une défaite ne donne rien', !f.etoiles && B.etoiles(p, 6) === 0 && p.tour.et.length <= 5, p.tour.et);
ok('les victoires sont comptées', B.victoires(p, 5) === 4 && B.victoires(p, 3) === 1, [B.victoires(p, 5), B.victoires(p, 3)]);
B.vaincu(p, 60); ok('un écho des Profondeurs ouvre la page sans donner d\'étoile', B.connu(p, 60) && B.etoiles(p, 60) === 0 && B.connus(p) === 6, B.connus(p));

p = neuf(10); p.tour.et = '7777111111'; ok('dix-huit étoiles : premier palier prêt, pas le second', B.section(p, 0) === 18 && B.palier(p, 0, 0) === 'pret' && B.palier(p, 0, 1) === 'attente', B.section(p, 0));
var or = AG.etat.or, fr = R.fragments(); x = B.recevoir(p, 0, 0); ok('palier reçu : or et fragments', x && AG.etat.or === or + x.or && R.fragments() === fr + x.fragments, x);
ok('une seule fois', B.recevoir(p, 0, 0) === null && AG.etat.or === or + x.or); ok('pas de palier sans les étoiles', B.recevoir(p, 0, 1) === null);
var manque = []; for (s = 0; s < 10; s++) { p = neuf(100); p.tour.et = new Array(101).join('7'); x = B.recevoir(p, s, 1); if (!x || !x.objet || x.objet.qualite < 2 || AG.etat.coffre.indexOf(x.objet) < 0) manque.push([s, x && x.objet && x.objet.qualite]); } ok('trente étoiles : un objet épique ou mieux à chaque chapitre', !manque.length, manque);
p = neuf(100); p.tour.et = new Array(101).join('7'); ok('trois cents étoiles en tout', B.total(p) === 300 && B.aRecevoir(p) === 20, B.total(p));
ok('état abîmé : aucune erreur', [null, 5, {}, 'zz9'].every(function (v) { p.tour.et = v; p.tour.rs = v; p.best = v; try { B.total(p); B.connus(p); B.aRecevoir(p); B.noter(p, 100, res(true, 90, 5)); return /^[0-7z9]*$/.test(p.tour.et); } catch (e) { console.log(e); return false; } }));
console.log(echecs ? echecs + ' ÉCHEC(S)' : 'TOUT BON'); process.exit(echecs ? 1 : 0);
