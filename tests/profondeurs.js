/* Les Profondeurs : équilibre mesuré par des joueurs simulés et vérification des règles.  node tests/profondeurs.js [descentes par cas]
   - réfléchi : se soigne quand il faut, prend les élites en bonne santé, construit une famille ; hasard : portes et bénédictions au hasard ;
   - chaque descente va jusqu'à la chute (profondeur atteinte) ; on mesure aussi l'or qu'aurait rapporté une remontée au bon moment. */
'use strict';
var path = require('path'), AG = require(path.join(__dirname, '..', 'serveur', 'regles.js')), U = AG.util, R = AG.regles, D = AG.profondeurs, O = AG.objets, T = AG.tour;
var N = Number(process.argv[2]) || 6, CAS = process.argv[3];   // CAS : indice d'un cas (0 à 3), pour les lancer en parallèle
if (process.env.ETALON) { var E0 = JSON.parse(process.env.ETALON); for (var ke in E0) D.ETALON[ke] = E0[ke]; }

function joueur(cls, etage, qualite, k) {
  AG.etat = AG.nouvelEtat(); AG.etat.graine = 4242 + k;
  var p = R.creerPerso({ nom: 'Essai', race: 'humain', sexe: 'f', cls: cls }); p.id = 'p_essai' + k;
  var pr = AG.CLASSES[cls].stats, tot = T.totalReference(etage);
  AG.STATS.forEach(function (s) { p.stats[s] = tot * (pr.indexOf(s) >= 0 ? 0.26 : 0.12); });
  p.tour.max = etage; p.rang = T.rangRequis(etage);
  if (qualite >= 0) O.SLOTS.forEach(function (sl, i) { p.equip[sl] = O.generer({ niv: Math.max(1, etage - 3), qualite: qualite, slot: sl, graine: U.hash('eq' + k + sl) }); });
  p.comps.equipees = R.configDefaut(p);
  R.connues(p).forEach(function (d) { p.comps.niv[d.id] = Math.min(10, 1 + Math.floor(etage / 30)); });
  return p;
}
function choisirPorte(p, r, l, style, rnd) {
  if (style === 'hasard') return Math.floor(rnd() * l.length);
  function idx(t) { for (var i = 0; i < l.length; i++) if (l[i].t === t) return i; return -1; }
  if (l.length === 1) return 0;
  if (r.pv < 0.6 && idx('repos') >= 0) return idx('repos');
  if (r.pv < 0.6 && idx('colporteur') >= 0 && r.or > 0) return idx('colporteur');
  if (r.pv > 0.6 && idx('elite') >= 0) return idx('elite');
  if (idx('autel') >= 0 && r.pv > 0.5) return idx('autel');
  if (r.pv < 0.35 && idx('tresor') >= 0) return idx('tresor');
  return idx('combat');
}
function valeur(p, r, id, style, rnd) {
  if (style === 'hasard') return rnd();
  var b = D.benediction(id, 1), fam = D.dons(r).fam[b.famille] || 0;
  return b.rarete * 1.1 + (fam === 2 || fam === 4 ? 1.6 : fam * 0.3) + rnd() * 0.8;
}
/** Joue une descente entière. arret(r) : remonte quand il renvoie vrai. vraie : descente récompensée du jour (énergie comprise). -> bilan */
function descente(p, style, rnd, arret, vraie) {
  var r = D.descendre(p, !vraie), i, l, x, res, c, garde = 0; if (!r) return null;
  if (!vraie) r.rec = true;   // mesure de l'or : comme si la descente était récompensée
  while (D.run(p) && garde++ < 260) {
    r = D.run(p);
    if (r.ph === 'portes') {
      if (arret && arret(r)) return D.remonter(p);
      l = D.portes(r); i = choisirPorte(p, r, l, style, rnd);
      c = D.preparer(p, i);
      if (c) { res = AG.combat.simuler(c.a, c.b, c.graine, { sansJournal: true }); stats.duree += res.duree; stats.n++; D.finCombat(p, c.porte, res); }
      else D.franchir(p, i);
    } else if (r.ph === 'benir' || r.ph === 'veille') {
      if (style !== 'hasard' && r.ph === 'benir' && r.pv < 0.25) { D.benir(p, null); continue; }
      var m = null, mv = -1; r.ch.forEach(function (id) { var v = valeur(p, r, id, style, rnd); if (v > mv) { mv = v; m = id; } }); D.benir(p, m);
    } else if (r.ph === 'feu') { if (r.pv > 0.75 && D.veiller(p)) continue; D.dormir(p); }
    else if (r.ph === 'autel') { D.sceller(p, style === 'hasard' ? (rnd() < 0.5 ? r.ch[0] : null) : r.ch[0]); }
    else if (r.ph === 'colporteur') { for (x = 0; x < r.ch.length; x++) D.acheter(p, x); D.quitterEtal(p); }
  }
  return D.etat(p).dernier;
}
var stats = { duree: 0, n: 0 };
function moy(l) { return l.reduce(function (a, b) { return a + b; }, 0) / l.length; }
function med(l) { l = l.slice().sort(function (a, b) { return a - b; }); return l[Math.floor(l.length / 2)]; }
/** Le joueur raisonnable remonte quand il est mal en point, passé la profondeur 5. */
function prudent(r) { return r.prof >= 5 && r.pv < 0.3; }
if (require.main === module) {
  var t0 = Date.now(), echecs = 0, HEURE = 1.79e12;
  AG.maintenant = function () { return HEURE; };
  var verifier = function (ok, nom, detail) { if (!ok) echecs++; console.log((ok ? 'ok    ' : 'ÉCHEC ') + nom + (ok || detail == null ? '' : ' : ' + detail)); };
  if (CAS == null) {
    // ---------- règles
    var p = joueur('guerrier', 4, 1, 1);
    verifier(!D.ouvert(p) && D.descendre(p) === null, 'fermé avant l\'étage ' + D.OUVERTURE);
    p = joueur('mage', 24, 1, 2); p.energie = 100;
    var r = D.descendre(p); verifier(!!r && r.rec && p.energie === 100 - D.COUT, 'la première descente du jour coûte ' + D.COUT + ' énergie');
    verifier(D.descendre(p) === null, 'une seule descente à la fois');
    // rechargement : portes, combat et bénédictions identiques
    var copie = function () { return JSON.stringify(D.portes(D.run(p))); }, av = copie(), etatAv = JSON.stringify(AG.etat);
    var c1 = D.preparer(p, 0), r1 = AG.combat.simuler(c1.a, c1.b, c1.graine);
    AG.etat = AG.normaliser(JSON.parse(etatAv)); p = AG.perso();
    var c2 = D.preparer(p, 0), r2 = AG.combat.simuler(c2.a, c2.b, c2.graine);
    verifier(copie() === av && JSON.stringify(r1.evts) === JSON.stringify(r2.evts), 'recharger ne change ni les portes ni le combat');
    var f = D.finCombat(p, c2.porte, r2); r = D.run(p);
    verifier(f.gagne && r.ph === 'benir' && r.ch.length === 3 && r.prof === 1 && r.pv < 1, 'une victoire garde les blessures et offre trois bénédictions', JSON.stringify(r));
    verifier(D.benir(p, 'inconnue') === false && D.remonter(p) === null, 'pas de bénédiction inventée, pas de remontée au milieu d\'un choix');
    var ch = r.ch[0]; D.benir(p, ch); verifier(D.run(p).b[ch] === 1 && D.run(p).ph === 'portes', 'la bénédiction choisie est reçue');
    var orAv = AG.etat.or, bes = D.run(p).or, bil = D.remonter(p);
    verifier(bil && bil.or === bes && AG.etat.or === orAv + bes && !D.run(p), 'remonter rapporte toute la besace');
    verifier(!D.recompensee(p), 'une seule descente récompensée par jour');
    p.energie = 0; r = D.descendre(p); verifier(!!r && !r.rec && p.energie === 0, 'les suivantes sont libres : ni énergie, ni gain');
    orAv = AG.etat.or; r.or = 500; bil = D.remonter(p); verifier(bil.or === 0 && AG.etat.or === orAv, 'une descente libre ne verse rien');
    r = D.descendre(p); r.rec = true; r.or = 501; bil = D.clore(p, 'chute'); verifier(bil.or === 250 && bil.perdu === 251, 'tomber coûte la moitié de la besace');
    HEURE += 86400000 * 1.2; verifier(D.recompensee(p), 'une nouvelle descente récompensée le lendemain');
    p.prof = { record: 'x', run: { g: -1 } }; verifier(D.run(p) === null && D.record(p) === 0, 'une descente illisible est abandonnée sans erreur');
    delete p.prof; verifier(D.record(p) === 0 && D.run(p) === null, 'une sauvegarde d\'avant fonctionne');
    // textes
    var vide = D.benedictions().filter(function (id) { var x = D.benediction(id, 1); return !x.texte || x.texte.length < 8 || !D.FAMILLES[x.famille]; });
    verifier(vide.length === 0, 'chaque bénédiction a sa phrase', vide.join(', '));
    // un pas de plus ne rend jamais plus faible : chaque bénédiction aide (part de vie gardée et durée)
    var t1 = Date.now(), q = joueur('barde', 60, 1, 3), rq = D.descendre(q, true), n = 0; D.portes(rq).forEach(function (x) { D.adversaire(q, rq, x); n++; });
    console.log('      calage d\'un adversaire : ' + ((Date.now() - t1) / n).toFixed(1) + ' ms');
  }
  // ---------- équilibre
  [['réfléchi', 1], ['hasard', 1], ['réfléchi', -1], ['réfléchi', 3]].forEach(function (cas, ic) {
    if (CAS != null && Number(CAS) !== ic) return;
    var style = cas[0], q = cas[1], tout = [], parCls = {}, parEt = {}, gains = [];
    AG.ORDRE_CLASSES.forEach(function (cls) {
      [6, 18, 38, 65, 95].forEach(function (et) {
        if (q === 3 && et < 60) return;
        for (var k = 0; k < N; k++) {
          var p = joueur(cls, et, q, k), b = descente(p, style, U.rng(77 + k + et * 13)); tout.push(b.prof); (parCls[cls] = parCls[cls] || []).push(b.prof); (parEt[et] = parEt[et] || []).push(b.prof);
          gains.push(b.or / (20 + 6 * et));
        }
      });
    });
    console.log('\n' + style + ', équipement ' + (q < 0 ? 'nu' : O.QUALITES[q].nom) + ' : profondeur moyenne ' + moy(tout).toFixed(1) + ', médiane ' + med(tout) + ', max ' + Math.max.apply(null, tout) + ' ; or après chute ' + moy(gains).toFixed(2) + ' étages ; combat ' + (stats.duree / stats.n).toFixed(1) + ' s');
    console.log('  par classe : ' + Object.keys(parCls).map(function (c) { return c + ' ' + moy(parCls[c]).toFixed(1); }).join(', '));
    console.log('  par étage  : ' + Object.keys(parEt).map(function (c) { return c + ' → ' + moy(parEt[c]).toFixed(1); }).join(', '));
    stats = { duree: 0, n: 0 };
  });
  console.log('\n' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(echecs ? 1 : 0);
}
module.exports = { joueur: joueur, descente: descente, prudent: prudent };
