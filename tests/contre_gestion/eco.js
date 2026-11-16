/* Meilleur usage de 1 000 or : points équivalents de caractéristiques (taux de victoire apparié contre un étage de la tour) à des états de partie réels (régulier niveau 11).
   usage : node eco.js [profil] [niveau] [jours...] */
'use strict'; var Sim = require('./sim.js'), L = Sim.L, AG = L.AG, R = AG.regles, O = AG.objets, T = AG.tour, ST = AG.STATS;
var profil = process.argv[2] || 'regulier', mu = Number(process.argv[3] || 11), JOURS = (process.argv[4] || '12,25,40,55').split(',').map(Number);
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
function lite(p) { return { nom: 'x', cls: p.cls, rang: p.rang, stats: JSON.parse(JSON.stringify(p.stats)), equip: JSON.parse(JSON.stringify(p.equip)), comps: JSON.parse(JSON.stringify(p.comps)), tour: { max: p.tour.max } }; }
function wr(q, n, G, scale) {
  var qq = scale ? Object.assign({}, q, { stats: (function () { var s = {}; ST.forEach(function (k) { s[k] = q.stats[k] * scale; }); return s; })() }) : q;
  var a = R.combattant(qq), e = T.etage(n).combattant, w = 0; for (var i = 0; i < G; i++) if (AG.combat.simuler(a, e, 9000 + 17 * i, { sansJournal: true }).vainqueur === 'a') w++; return w / G;
}
function moy(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
JOURS.forEach(function (J) {
  var S = Sim.run({ profil: profil, mu: mu, seed: 4242, jours: J }), p = S.p; var q = lite(p);
  // étage de référence : premier étage à partir de max-3 dont le taux de victoire est <= 0,6
  var n0 = Math.max(1, p.tour.max - 4), G = 240, G2 = 800, base = null;
  for (var n = n0; n <= n0 + 25; n++) { var w = wr(q, n, 60); if (w <= 0.6) { base = n; break; } }
  if (!base) base = n0 + 25;
  var w0 = wr(q, base, G2), w1 = wr(q, base, G2, 1.03), pente = (w1 - w0) / 3;   // par % de caractéristiques
  var total = R.total(p), stats = ST.map(function (k) { return q.stats[k]; });
  console.log('\n=== ' + profil + ' niveau ' + mu + ', jour ' + J + ' : rang ' + AG.RANGS[p.rang] + ', total ' + Math.round(total) + ', étage ' + p.tour.max + ', or en stock ' + fmt(AG.etat.or) + ', niveaux des sorts ' + p.comps.equipees.map(function (c) { return R.nivComp(p, c.id); }).join('/') + ', forge ' + O.SLOTS.map(function (s) { return p.equip[s] ? O.niveauForge(p.equip[s]) : '-'; }).join('') + ' ; adversaire de référence : étage ' + base);
  console.log('taux de victoire de base ' + (100 * w0).toFixed(0) + ' %, +3 % de caractéristiques → ' + (100 * w1).toFixed(0) + ' % (pente ' + (100 * pente).toFixed(1) + ' points de victoire par % de caractéristiques)');
  function pct(wnew) { return (wnew - w0) / pente; }   // équivalent en % de caractéristiques
  var lignes = [];
  var KS = 3;   // paquets de 3 niveaux pour réduire le bruit
  // a) +3 niveaux sur chaque sort équipé
  (function () { var q2 = lite(p), cost = 0; p.comps.equipees.forEach(function (c) { var n1 = R.nivComp(p, c.id); for (var k = 0; k < KS; k++) { var cc = AG.competences.coutAmelioration(c.id, n1 + k); if (cc == null) return; cost += cc; q2.comps.niv[c.id] = n1 + k + 1; } }); if (cost) lignes.push(['+' + KS + ' niveaux sur chaque sort équipé (niv. actuels ' + p.comps.equipees.map(function (c) { return R.nivComp(p, c.id); }).join('/') + ')', cost, pct(wr(q2, base, G2))]); })();
  // b) +3 niveaux de forge sur chaque objet porté (or seul)
  (function () { var q2 = lite(p), cost = 0, fr = 0; O.SLOTS.forEach(function (sl) { var o = p.equip[sl]; if (!o) return; var c = JSON.parse(JSON.stringify(o)); for (var k = 0; k < KS; k++) { var cc = O.coutForge(c); if (cc == null) break; cost += cc; fr += O.fragmentsForge(c); O.forger(c); } q2.equip[sl] = c; }); if (cost) lignes.push(['+' + KS + ' niveaux de forge sur chaque objet porté (or ; + ' + fmt(fr) + ' fragments)', cost, pct(wr(q2, base, G2))]); })();
  // c) boutique : le meilleur objet du stock selon le score "bonus total", puis tous les meilleurs par emplacement
  (function () { AG.etat.boutique = null; var st = R.boutique(p), parSlot = {}; function sc(o) { var b = O.bonus(o), s = 0; ST.forEach(function (k) { s += b[k] || 0; }); return s; } st.forEach(function (o) { O.completer(o); if (!O.peutPorter(o, p).ok) return; var cur = p.equip[o.slot]; if (cur && sc(o) <= sc(cur) * 1.02) return; if (!parSlot[o.slot] || sc(o) > sc(parSlot[o.slot])) parSlot[o.slot] = o; });
    var q2 = lite(p), cost = 0, n = 0; Object.keys(parSlot).forEach(function (sl) { q2.equip[sl] = JSON.parse(JSON.stringify(parSlot[sl])); cost += parSlot[sl].prix; n++; });
    if (n) lignes.push(['achat boutique : tous les objets du stock qui améliorent leur emplacement (' + n + ' objets)', cost, pct(wr(q2, base, G2))]); else lignes.push(['achat boutique : aucun objet du stock n\'améliore ceux portés', 0, 0]); })();
  // d) mystère (espérance sur 40 tirages), niveau max, qualité Épique et Légendaire
  var lim = R.limitesMystere(p);
  [Math.min(lim.qualiteMax, 2), Math.min(lim.qualiteMax, 3)].filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (qq) {
    var prix = R.prixMystere(p, lim.nivMax, qq), gm = [];
    for (var i = 0; i < 40; i++) { var t = O.tirerMystere({ niv: lim.nivMax, qualite: qq, graine: 100 + i, max: lim.nivMax, qMax: lim.qualiteMax }).objet; O.completer(t); if (t.rang > p.rang) { gm.push(0); continue; } var q2 = lite(p); q2.equip[t.slot] = t; gm.push(Math.max(0, pct(wr(q2, base, 250)))); }
    lignes.push(['objet mystère niveau ' + lim.nivMax + ' ' + O.QUALITES[qq].nom + ' (espérance sur 40 tirages, gain jamais négatif car on ne porte que si meilleur)', prix, moy(gm)]);
  });
  // e) relance : 3 relances sur chaque objet porté
  (function () { var q2 = lite(p), cost = 0; O.SLOTS.forEach(function (sl) { var o = p.equip[sl]; if (!o) return; var c = JSON.parse(JSON.stringify(o)); for (var k = 0; k < KS; k++) { cost += O.coutRelance(c); O.relancer(c); } q2.equip[sl] = c; }); if (cost) lignes.push(['+' + KS + ' relances du tirage sur chaque objet porté', cost, pct(wr(q2, base, G2))]); })();
  console.log('usage | coût moyen (or) | gain = % de caractéristiques équivalent | gain par 1 000 or');
  lignes.forEach(function (l) { console.log(l[0] + ' | ' + fmt(l[1]) + ' | ' + l[2].toFixed(2) + ' % | ' + (1000 * l[2] / l[1]).toFixed(2) + ' % par 1 000 or (= ' + (1000 * l[2] / l[1] * total / 100).toFixed(1) + ' pts)'); });
});
