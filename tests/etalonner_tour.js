/* Aguerri — étalonnage de la tour : cherche pour chaque étage les mods [vie, dégâts] qui donnent le taux de victoire visé
 * à des joueurs de référence (6 classes × répartition équilibrée ou spécialisée, réglage automatique).
 *   node tests/etalonner_tour.js [graines] [ecrire]
 */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js');
var CLASSES = ['guerrier', 'assassin', 'archer', 'barde', 'mage', 'paladin'], STATS = AG.combat.STATS, SANS = { sansJournal: true };
if (AG.tour._accueil) AG.tour._accueil(false);   // l'adoucissement des premiers étages (ACCUEIL) ne doit pas être compensé par l'étalonnage
var graines = Number(process.argv[2]) || 40, ecrire = process.argv[3] === 'ecrire';

function joueurs(n, ech) {
  /* Joueur de référence de l'étage (AG.tour.reference : 30 % / 10 % selon la classe, réglage par défaut des emplacements du rang, total de référence + 10 % d'équipement).
     Les premiers étages partent du total d'un personnage neuf. */
  var debut = [30, 33, 36, 39, 42, 50, 60, 70, 80, 90], out = [];
  CLASSES.forEach(function (cls) {
    var ref = AG.tour.reference(cls, n), s = {};
    STATS.forEach(function (k) { s[k] = ref.stats[k] * (ech || 1) * (n <= 10 ? debut[n - 1] * 1.1 / (AG.tour.totalReference(n) * 1.1) : 1); });
    out.push({ nom: 'Référence', cls: cls, stats: s, competences: ref.competences, effets: [] });
  });
  return out;
}
/* Cibles pour le joueur de référence (réglage par défaut) : étages ordinaires autour de 85 % (88 % en début de section, 82 % en fin), boss autour de 67 %
   (un bon réglage doit faire passer un boss au-dessus de 90 % : voir tests/conseils_tour.js). */
var CIBLE_ORD = 0.88, PENTE_ORD = 0.0067, CIBLE_BOSS = 0.67;
function cible(n) {
  if (n === 1) return 0.96; if (n === 2) return 0.92; if (n === 3) return 0.9;
  if (n % 10 === 0) return CIBLE_BOSS;
  return CIBLE_ORD - PENTE_ORD * ((n - 1) % 10) * (n <= 10 ? 0.5 : 1);
}
function mods(n, k) { var boss = n % 10 === 0; return [Math.round((boss ? 1.25 : 1) * k * 1000) / 1000, Math.round(Math.pow(k, 0.6) * 1000) / 1000]; }
function taux(n, k) {
  AG.tour._etalonner(n, mods(n, k));
  var e = AG.tour.etage(n).combattant, js = joueurs(n), v = 0, t = 0, d = 0, parType = [];
  js.forEach(function (j, i) {
    var w = 0, g, r;
    for (g = 0; g < graines; g++) { r = AG.combat.simuler(j, e, 1000 * n + 17 * i + g, SANS); if (r.vainqueur === 'a') w++; d += r.duree; t++; }
    v += w; parType.push(w / graines);
  });
  var m1 = 1, jb = joueurs(n, 1 / 1.05);   // marge : pire classe à caractéristiques de référence exactes (×1)
  jb.forEach(function (j, i) { var w = 0, g; for (g = 0; g < graines / 2; g++) if (AG.combat.simuler(j, e, 777 * n + 13 * i + g, SANS).vainqueur === 'a') w++; m1 = Math.min(m1, w / (graines / 2)); });
  return { taux: v / t, duree: d / t, min: m1, max: Math.max.apply(null, parType) };
}
var res = [], n, lo, hi, k, i, r, c;
for (n = 1; n <= 100; n++) {
  c = cible(n); lo = 0.15; hi = 5;
  var PLANCHER = 0.25, PLAFOND = 0.05;   // la pire classe garde au moins 25 % ; le taux moyen reste proche de la cible (écart max +5 pts)
  for (i = 0; i < 13; i++) { k = Math.sqrt(lo * hi); r = taux(n, k); if (r.taux > c + PLAFOND ? true : (r.taux > c && r.min >= PLANCHER)) lo = k; else hi = k; }
  k = Math.sqrt(lo * hi); r = taux(n, k);
  res.push(mods(n, k));
  if (n <= 12 || n % 5 === 0 || n % 10 === 9) console.log('étage ' + String(n).padStart(3) + '  cible ' + c.toFixed(2) + '  obtenu ' + r.taux.toFixed(2) + '  (types ' + r.min.toFixed(2) + '–' + r.max.toFixed(2) + ')  mods ' + JSON.stringify(mods(n, k)) + '  durée ' + r.duree.toFixed(0) + ' s');
}
if (ecrire) {
  var f = path.join(__dirname, '..', 'src', 'tour.js'), txt = fs.readFileSync(f, 'utf8');
  var neuf = txt.replace(/\/\*ETALON\*\/[\s\S]*?\/\*FIN\*\//, '/*ETALON*/' + JSON.stringify(res) + '/*FIN*/');
  if (neuf === txt && !/ETALON\*\/\[\[/.test(txt)) throw new Error('repère ETALON introuvable');
  fs.writeFileSync(f, neuf); console.log('tour.js mis à jour (' + res.length + ' étages)');
}
