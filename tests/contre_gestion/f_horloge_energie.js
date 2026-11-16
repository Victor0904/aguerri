/* Failles : régénération d'énergie, visites très fréquentes, horloge avancée puis reculée. */
'use strict'; var L = require('./charge.js'), AG = L.AG, R = AG.regles, H = L.H, T0 = L.T0, HR = 3600000;
function neuf() { var g = L.nouvellePartie({ seed: 9 }); return g.p; }
console.log('--- A. Régénération hors sommeil (AG.REGEN =', JSON.stringify(AG.REGEN), ')');
var p = neuf(); p.energie = 0;
[1, 5, 10, 13, 14, 24, 48].forEach(function (h) { H.t = T0 + h * HR; console.log('énergie 0 puis ' + h + ' h d\'attente éveillé : ' + p.energie.toFixed(1)); });
console.log('--- B. Visites très fréquentes : 0 → on dépense 3 dès que possible, toutes les 10 minutes pendant 16 h');
p = neuf(); H.t = T0; p.energie = 0; var dep = 0;
for (var m = 10; m <= 16 * 60; m += 10) { H.t = T0 + m * 60000; while (p.energie >= 1) { var x = Math.min(1, p.energie); p.energie = Math.round((p.energie - x) * 100) / 100; dep += x; } }
console.log('énergie dépensée en 16 h de grappillage : ' + dep.toFixed(1) + ' (théorique 3/h × 16 = 48 ; plafond 40 inutile si on dépense) ; reste ' + p.energie.toFixed(2));
console.log('--- C. Jeu laissé ouvert 8 h sans rien faire, énergie à 100 : ');
p = neuf(); H.t = T0; p.energie = 100; H.t = T0 + 8 * HR; console.log('énergie ' + p.energie + ' (aucun gain au-dessus de 40, rien à tick)');
p.energie = 35; H.t = T0 + 8 * HR + 10 * HR; console.log('énergie 35 puis 10 h : ' + p.energie + ' (plafond 40)');
console.log('--- D. Rendement horaire : sommeil vs éveil');
p = neuf(); H.t = T0; p.energie = 0; R.coucher(p, 1); H.t = T0 + HR + 1000; var r = R.reveiller(p); console.log('1 h de sieste : +' + r.energie.toFixed(1) + ' énergie, bonus ' + r.bonus + ' ; éveillé 1 h : +3');
p = neuf(); H.t = T0; p.energie = 0; R.coucher(p, 8); H.t = T0 + 8 * HR + 1000; r = R.reveiller(p); console.log('8 h de nuit : +' + r.energie.toFixed(1) + ', bonus ' + r.bonus);
console.log('Énergie par jour : nuit seule = 100 ; nuit + 16 h éveillé en 3 visites = 100 + 40 (plafond, 3 visites suffisent à vider) ; nuit + 16 h de siestes d\'1 h enchaînées = 100 + 16 × 12,5 = 300 (minimum 16 réveils)');
console.log('--- E. Horloge avancée puis reculée');
p = neuf(); H.t = T0; p.energie = 0; R.coucher(p, 8);
H.t = T0 + 9 * HR; var e = R.etatRepos(p); console.log('Nuit commencée à T0, horloge avancée de 9 h : fini=' + e.fini + ' ; réveil → ' + JSON.stringify(R.reveiller(p)) + ' énergie ' + p.energie);
H.t = T0 + 1000; console.log('Horloge reculée à T0+1 s : AG.maintenant() - T0 = ' + ((AG.maintenant() - T0) / HR).toFixed(2) + ' h (reste figée à l\'heure max vue) ; énergie ' + p.energie + ' ; AG.jour ' + AG.jour());
p.energie = 0; H.t = T0 + 5 * HR; console.log('Après 5 h réelles (avance de 9 h) : énergie ' + p.energie + ' (le temps est gelé tant que l\'horloge réelle n\'a pas rattrapé : coût de la triche modérée)');
console.log('--- F. Avance > 7 jours « pardonnée » : on joue 10 jours d\'un coup puis on remet l\'heure');
var g = L.nouvellePartie({ seed: 9 }); p = g.p; H.t = T0; var gain0 = R.total(p), or0 = AG.etat.or;
for (var d = 1; d <= 10; d++) {   // chaque "jour" : réveil, 100 énergie, 10 séances de niveau 8 réparties
  H.t = T0 + d * 24 * HR; if (p.repos) R.reveiller(p); p.energie = 100;
  for (var s = 0; s < 10; s++) { var st = AG.STATS[s % 6]; if (R.depenser(p, 10)) R.terminerSeance(p, st, { niveau: 8, progression: 0.5 }); }
  R.coucher(p, 8);
}
H.t = T0 + 11 * 24 * HR; R.reveiller(p);
var apres = R.total(p); console.log('Après 10 jours avancés : total ' + gain0 + ' → ' + apres.toFixed(1) + ' ; horloge du jeu = T0 + ' + ((AG.maintenant() - T0) / 24 / HR).toFixed(1) + ' j');
H.t = T0 + 3600000;   // l'utilisateur remet l'heure réelle (T0 + 1 h)
var m2 = AG.maintenant(); console.log('Heure réelle remise à T0+1 h : AG.maintenant() = T0 + ' + ((m2 - T0) / HR).toFixed(1) + ' h ; AG.etat.vu = T0 + ' + ((AG.etat.vu - T0) / HR).toFixed(1) + ' h (avance de 10 j > 7 j → pardonnée)');
console.log('Énergie ' + p.energie.toFixed(1) + ', repos ' + JSON.stringify(p.repos) + ', total gardé ' + R.total(p).toFixed(1) + ' (rien n\'est repris)');
// une 2e série immédiatement après
var t1 = R.total(p);
for (d = 1; d <= 10; d++) {
  H.t = T0 + HR + d * 24 * HR; if (p.repos) R.reveiller(p); p.energie = 100;
  for (s = 0; s < 10; s++) { st = AG.STATS[s % 6]; if (R.depenser(p, 10)) R.terminerSeance(p, st, { niveau: 8, progression: 0.5 }); }
  R.coucher(p, 8);
}
H.t = T0 + HR + 11 * 24 * HR; R.reveiller(p); H.t = T0 + 2 * HR; console.log('2e série de 10 jours : total ' + t1.toFixed(1) + ' → ' + R.total(p).toFixed(1) + ' ; heure remise à T0+2 h : maintenant = T0 + ' + ((AG.maintenant() - T0) / HR).toFixed(1) + ' h. Conclusion : 10 jours de progression par "tour d\'horloge", sans coût en temps réel.');
console.log('--- G. Reculer l\'horloge pendant un repos commencé dans le futur (bug éventuel)');
g = L.nouvellePartie({ seed: 9 }); p = g.p; H.t = T0 + 9 * 24 * HR; AG.maintenant(); p.energie = 50; R.coucher(p, 8);
H.t = T0; var mm = AG.maintenant(); var rr = R.etatRepos(p); console.log('repos débuté à T0+9 j, heure remise à T0 : maintenant = T0 + ' + ((mm - T0) / 24 / HR).toFixed(1) + ' j (vu remis à l\'heure réelle, avance > 7 j) ; repos : ecoule ' + (rr.ecoule / HR).toFixed(1) + ' h, fini ' + rr.fini);
var rv = R.reveiller(p); console.log('réveil anticipé → ' + JSON.stringify(rv) + ' ; énergie ' + p.energie);
