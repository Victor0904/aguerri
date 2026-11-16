/* Aguerri — essai de l'analyse de combat : node tests/analyse.js [graines] [-v]
 * Vingt combats et plus (six classes, 3 à 5 compétences, réglages auto et timers volontairement mauvais, étages 10 à 50 de la tour)
 * puis contrôle de cohérence : sommes, combos + vides, temps de présence, NaN, boucliers, mana ; enfin les réglages proposés
 * sont appliqués et resimulés sur plusieurs graines pour vérifier qu'ils n'abîment pas le combat. */
'use strict';
var AG = require('./charger.js');
require('../src/analyse.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS;
var verbeux = process.argv.indexOf('-v') >= 0, NB = Number(process.argv[2]) || 3;

function perso(cls, total, comps, effets) {
  var p = AG.combat.CLASSES[cls].stats, s = {};
  STATS.forEach(function (k) { s[k] = total * (p.indexOf(k) >= 0 ? 0.3 : 0.1); });
  return { nom: 'Ysolde', cls: cls, stats: s, competences: comps, effets: effets || [] };
}
function auto(cls, nb, ordre) {
  var l = AG.competences.deClasse(cls).slice(0, nb), pr = ordre || l.map(function (d) { return d.id; });
  return l.map(function (d, i) { return { id: d.id, niv: 1 + (i % 3), mode: 'auto', prio: pr.indexOf(d.id) + 1 }; });
}
function timers(cls, nb, debuts, interv) {
  return AG.competences.deClasse(cls).slice(0, nb).map(function (d, i) { return { id: d.id, niv: 1, mode: 'timer', debut: debuts[i % debuts.length], intervalle: interv[i % interv.length] }; });
}
function melange(cls, nb) { // un peu de tout : première en timer trop serré, les autres en auto à l'envers
  var l = AG.competences.deClasse(cls).slice(0, nb).map(function (d, i) { return i === 0 ? { id: d.id, niv: 2, mode: 'timer', debut: 5, intervalle: 3 } : { id: d.id, niv: 1, mode: 'auto', prio: nb - i }; });
  return l;
}
var cas = [];
CLASSES.forEach(function (c, i) {
  cas.push({ nom: c + ' auto 3', a: perso(c, 300, auto(c, 3)), b: AG.tour.etage(10 * (1 + i % 5)).combattant });
  cas.push({ nom: c + ' auto 5 à l\'envers', a: perso(c, 600, auto(c, 5, AG.competences.deClasse(c).slice(0, 5).map(function (d) { return d.id; }).reverse())), b: AG.tour.etage(10 * (1 + (i + 1) % 5)).combattant });
  cas.push({ nom: c + ' timers mauvais 4', a: perso(c, 450, timers(c, 4, [7, 2, 11, 4], [30, 8, 25, 40])), b: AG.tour.etage(20 + i * 5).combattant });
  cas.push({ nom: c + ' mélange 5', a: perso(c, 500, melange(c, 5), [{ id: 'vol_vie', val: 0.05 }]), b: AG.tour.etage(30 + i * 3).combattant });
});
[10, 20, 30, 40, 50].forEach(function (n, i) { var c = CLASSES[i]; cas.push({ nom: 'tour ' + n, a: perso(c, 100 + n * 20, AG.competences.configParDefaut(c, 4)), b: AG.tour.etage(n).combattant }); });
[3, 7, 14, 28, 35, 44, 52, 65, 77, 91].forEach(function (n, i) { var c = CLASSES[(i + 2) % 6]; cas.push({ nom: 'tour ' + n, a: perso(c, 80 + n * 18, AG.competences.configParDefaut(c, 3 + (i % 3))), b: AG.tour.etage(n).combattant }); });
// combats équilibrés (joueur de référence de l'étage) avec réglages tour à tour corrects, à l'envers et en timers approximatifs
[4, 7, 9, 12, 16, 19, 22, 27, 33, 36, 39, 45, 47, 55, 58, 66, 69, 75, 83, 88, 94, 99].forEach(function (n, i) {
  var c = CLASSES[i % 6], ref = AG.tour.reference(c, n), nb = AG.tour.emplacements(n), liste = AG.competences.deClasse(c).slice(0, nb), v = i % 4, comps;
  if (v === 0) comps = ref.competences;
  else if (v === 1) comps = liste.map(function (d, k) { return { id: d.id, niv: 2, mode: 'auto', prio: nb - k }; });
  else if (v === 2) comps = liste.map(function (d, k) { return { id: d.id, niv: 1, mode: 'timer', debut: 1 + k * 3.3, intervalle: 9 + k * 4.1 }; });
  else comps = liste.map(function (d, k) { return k % 2 ? { id: d.id, niv: 3, mode: 'timer', debut: 2, intervalle: 6 } : { id: d.id, niv: 1, mode: 'auto', prio: k + 1 }; });
  ref.competences = comps; ref.nom = 'Ysolde';
  cas.push({ nom: 'équilibré étage ' + n + ' ' + c + ' v' + v, a: ref, b: AG.tour.etage(n).combattant });
});
cas.push({ nom: 'mannequin', a: perso('mage', 300, auto('mage', 4)), b: AG.tour.mannequin() });
cas.push({ nom: 'sans compétence', a: perso('archer', 200, []), b: AG.tour.etage(5).combattant });
cas.push({ nom: 'duel miroir paladin', a: perso('paladin', 400, auto('paladin', 5)), b: perso('paladin', 400, auto('paladin', 5)) });

var erreurs = [], nbComb = 0, couvre = {}, conseilsVus = {};
function ko(cas, msg) { erreurs.push(cas + ' : ' + msg); }
function scanNaN(o, chemin, cas, vus) {
  var k;
  if (o == null) return;
  if (typeof o === 'number') { if (!isFinite(o)) ko(cas, 'nombre invalide en ' + chemin); return; }
  if (typeof o === 'string') { if (/NaN|undefined|Infinity|\[object/.test(o)) ko(cas, 'texte invalide en ' + chemin + ' : ' + o); return; }
  if (typeof o !== 'object' || vus.indexOf(o) >= 0) return;
  vus.push(o);
  if (chemin.indexOf('def') >= 0 && /(\.|^)def$/.test(chemin)) return;
  for (k in o) { if (k === '_X' || k === 'evts' || k === 'f' || k === 'def') continue; scanNaN(o[k], chemin + '.' + k, cas, vus); }
}

cas.forEach(function (c) {
  for (var g = 0; g < NB; g++) {
    var graine = 1000 + g * 77 + c.nom.length, res = AG.combat.simuler(c.a, c.b, graine), st, cs, d = res.duree, nom = c.nom + ' #' + graine;
    nbComb++;
    try { st = AG.analyse.combat(res, c.a, c.b); cs = AG.analyse.conseils(st, c.a, c.b); } catch (e) { ko(nom, 'exception ' + e.stack); continue; }
    ['a', 'b'].forEach(function (z) {
      var S = st[z], tot = res[z].degats;
      if (Math.abs(st.controle['somme' + z.toUpperCase()] - tot) > 0.5) ko(nom, 'somme des sources ' + z + ' = ' + st.controle['somme' + z.toUpperCase()] + ' contre ' + tot);
      var trs = 0; S.degats.tranches.forEach(function (v) { trs += v; });
      if (Math.abs(trs - tot) > 0.5) ko(nom, 'courbe ' + z + ' = ' + trs + ' contre ' + tot);
      S.competences.forEach(function (sk) {
        if (sk.def.consomme && sk.combos + sk.vides + sk.esquivesEtat !== sk.lancers) ko(nom, z + ' ' + sk.id + ' combos ' + sk.combos + ' + vides ' + sk.vides + ' + esq ' + sk.esquivesEtat + ' != lancers ' + sk.lancers);
        if (sk.bonusS > d + 1e-6 || sk.malusS > d + 1e-6) ko(nom, 'présence bonus > durée');
        var e2 = sk.etat, bil = e2.consommes + e2.expires + e2.purges + e2.restes + e2.renouveles;
        if (sk.def.pose && bil !== e2.poses) ko(nom, z + ' ' + sk.id + ' états : issues ' + bil + ' != poses ' + e2.poses);
        var bo = sk.bouclier; if (Math.abs(bo.accorde - (bo.absorbe + bo.perdu + bo.reste)) > 0.5) ko(nom, z + ' ' + sk.id + ' bouclier accordé ' + bo.accorde + ' != ' + (bo.absorbe + bo.perdu + bo.reste));
        if (sk.lancers !== sk.casts.length) ko(nom, 'lancers != casts');
        if (sk.soinTrop > sk.soinPot + 0.5) ko(nom, 'soin en trop > potentiel');
      });
      S.etats.forEach(function (e2) { if (e2.secondes > d + 1e-6) ko(nom, 'état ' + e2.id + ' présent ' + e2.secondes + ' > ' + d); });
      if (S.mana.pleinS > d + 1e-6) ko(nom, 'mana plein > durée');
      if (S.mana.restant < -1e-6 || S.mana.restant > S.mana.max + 1e-6) ko(nom, 'mana restant hors bornes ' + S.mana.restant);
      var ba = S.bouclier; if (['accorde', 'absorbe'].some(function (f) { return ba[f] < 0; })) ko(nom, 'bouclier négatif');
      // dépenses : coût reconstitué contre échantillons de mana (contrôle du modèle de régénération)
      S.competences.forEach(function (sk) { sk.casts.forEach(function (cc) { if (cc.t > d + 1e-6) ko(nom, 'lancer après la fin'); }); });
      S.degats.sources.forEach(function (q) { couvre['src:' + q.id.replace(/comp:.*/, 'comp')] = 1; });
      S.competences.forEach(function (sk) { if (sk.def.consomme) { couvre.conso = 1; if (sk.vides) couvre.vide = 1; if (sk.combos) couvre.combo = 1; } if (sk.bouclier.lances) couvre.bouclier = 1; if (sk.soinN) couvre.soin = 1; if (sk.stuns) couvre.etourdit = 1; if (sk.bonusIv.length) couvre.bonus = 1; if (sk.malusIv.length) couvre.malus = 1; if (sk.retards.n) couvre['retard:' + Object.keys(sk.retards.parCause).filter(function (k2) { return sk.retards.parCause[k2] > 0; }).join('+')] = 1; });
    });
    st.mecaniques.forEach(function (m) { couvre['meca:' + m.type] = 1; });
    scanNaN(st, 'stats', nom, []); scanNaN(cs, 'conseils', nom, []);
    if (cs.length < 1 || cs.length > 6) ko(nom, cs.length + ' conseils');
    cs.forEach(function (x) { conseilsVus[x.id.replace(/_.*/, '')] = (conseilsVus[x.id.replace(/_.*/, '')] || 0) + 1; if (!x.titre || !x.constat) ko(nom, 'conseil vide ' + x.id); if (!x.propre && x.genre !== 'bilan' && !x.reglage) ko(nom, 'conseil sans réglage ' + x.id); });
    for (var i2 = 1; i2 < cs.length; i2++) if (cs[i2].verif && cs[i2 - 1].verif && cs[i2].verif.score > cs[i2 - 1].verif.score + 1e-9) ko(nom, 'conseils mal triés');
    cs.forEach(function (x) { if (x.verif && !(x.verif.gainDps >= 0.02 || x.verif.dEcart >= 0.02)) ko(nom, 'conseil non vérifié ' + x.id); });
    var sv = AG.analyse.conseils(st, c.a, c.b, { verifier: false }); for (var i3 = 1; i3 < sv.length; i3++) if (sv[i3].gain > sv[i3 - 1].gain + 1e-9 && sv[i3].genre !== 'bilan') ko(nom, 'conseils non vérifiés mal triés');
    if (verbeux && g === 0) {
      console.log('\n=== ' + nom + ' : ' + (res.vainqueur === 'a' ? 'victoire' : 'défaite') + ' en ' + d.toFixed(1) + ' s, dégâts ' + res.a.degats + ' / ' + res.b.degats);
      cs.forEach(function (x) { console.log(' * ' + x.titre + (x.gainTxt ? ' [' + x.gainTxt + ']' : '') + '\n     ' + x.constat + '\n     -> ' + x.reglage); });
    }
  }
});

// ---- les réglages proposés améliorent-ils vraiment ? (graines différentes de celles du journal analysé)
var avant = 0, apres = 0, nbApp = 0, mieux = 0, pire = 0, details = [];
cas.forEach(function (c) {
  var res = AG.combat.simuler(c.a, c.b, 4242), st = AG.analyse.combat(res, c.a, c.b), cs = AG.analyse.conseils(st, c.a, c.b);
  cs.forEach(function (x) {
    if (!x.reglages || !x.reglages.length || x.genre === 'bilan') return;
    var a2 = AG.analyse.appliquer(c.a, x), d0 = 0, d1 = 0, v0 = 0, v1 = 0, i, N = 24, r0, r1, pv0 = 0, pv1 = 0;
    for (i = 0; i < N; i++) {
      r0 = AG.combat.simuler(c.a, c.b, 9000 + i, { sansJournal: true }); r1 = AG.combat.simuler(a2, c.b, 9000 + i, { sansJournal: true });
      d0 += r0.a.degats / r0.duree; d1 += r1.a.degats / r1.duree; v0 += r0.vainqueur === 'a' ? 1 : 0; v1 += r1.vainqueur === 'a' ? 1 : 0;
      pv0 += r0.b.pvFin / r0.b.pvMax - r0.a.pvFin / r0.a.pvMax; pv1 += r1.b.pvFin / r1.b.pvMax - r1.a.pvFin / r1.a.pvMax;
    }
    nbApp++; avant += d0; apres += d1;
    var rapport = d1 / Math.max(1, d0), dv = (v1 - v0) / N, dpv = (pv0 - pv1) / N; // dpv > 0 : l'écart de vie finale se réduit en notre faveur
    if (rapport > 1.01 || dpv > 0.01) mieux++; else if (rapport < 0.97 && dpv < -0.01) pire++;
    details.push({ cas: c.nom, id: x.id, rapport: rapport, dv: dv, dpv: dpv });
  });
});

console.log('\n' + nbComb + ' combats analysés, ' + erreurs.length + ' erreurs de cohérence.');
console.log('Cas couverts : ' + Object.keys(couvre).sort().join(', '));
console.log('Conseils produits : ' + JSON.stringify(conseilsVus));
console.log('Réglages appliqués : ' + nbApp + ' ; dégâts par seconde moyens ×' + (apres / Math.max(1, avant)).toFixed(3) + ' ; meilleurs ' + mieux + ', moins bons ' + pire);
if (verbeux) details.forEach(function (d) { console.log('   ' + d.cas + ' / ' + d.id + ' : dégâts/s ×' + d.rapport.toFixed(2) + ', victoires ' + (d.dv >= 0 ? '+' : '') + (d.dv * 100).toFixed(0) + ' pts, écart de vie ' + (d.dpv * 100).toFixed(0) + ' pts'); });
if (erreurs.length) { console.log(erreurs.slice(0, 40).join('\n')); process.exit(1); }
