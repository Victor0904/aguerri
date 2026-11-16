/* Simulation en masse du mini-jeu « rythme » (orgue d'ébène) sous Node : node tests/simu_rythme.js [séances] [profil]
   Charge le vrai moteur de src/jeux/rythme.js (via AG._essai) et le fait jouer par des joueurs modèles.
   Modèle de joueur : une tuile est vue quand elle entre dans la zone ; elle est touchée au plus tôt R après (R = réaction ± bruit)
   et au plus tôt g = 0,55·R après la tuile précédente (cadence). Erreur de colonne : un doigt sur une mauvaise colonne
   (case vide ou mauvaise tuile), puis le joueur reprend après la pause. Les tuiles longues sont maintenues, sauf lâcher
   prématuré avec la probabilité « tot ». Les doubles : deuxième doigt 40 ms après le premier. */
'use strict';
const path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'src', 'base.js'));
AG._essai = {};
require(path.join(__dirname, '..', 'src', 'jeux', 'rythme.js'));
const E = AG._essai.rythme, U = AG.util;

// R : réaction (s), bruit : ± (s, uniforme), k : cadence minimale = k·R, err : erreurs de colonne, tot : lâchers prématurés
const JOUEURS = {
  parfait: { R: 0.06, bruit: 0, k: 1.6, err: 0, tot: 0 },     // 0,1 s entre deux tuiles
  tresbon: { R: 0.33, bruit: 0.06, k: 0.55, err: 0.015, tot: 0.05 },
  applique: { R: 0.39, bruit: 0.08, k: 0.55, err: 0.02, tot: 0.08 },
  moyen: { R: 0.45, bruit: 0.10, k: 0.55, err: 0.03, tot: 0.10 },
  debutant: { R: 0.70, bruit: 0.14, k: 0.55, err: 0.03, tot: 0.20 }
};

function seance(graine, p, rnd) {
  const m = E.creerMoteur(graine, () => {});
  const vu = new Map(), plan = new Map();
  let T = 0, dernierTap = -9, retard = 0;
  const bruit = () => (rnd() * 2 - 1) * p.bruit;
  const pas = 0.004;
  while (!m.fini && T < 80) {
    T += pas; m.avancer(T);
    if (m.fini) break;
    m.tuiles.forEach(t => { if (t.etat === 0 && !vu.has(t.id) && m.D >= t.r + 1) vu.set(t.id, m.T); });
    // relâchements prévus
    m.tenues.forEach(h => {
      if (h.relachee || !h.sim) return;
      if (m.T >= h.sim) m.relacher(h.id, m.T);
    });
    const bas = m.rangeeBasse();
    if (!bas.length || m.T < m.pauseJusqua) continue;
    const cle = bas.map(t => t.id).join(',');
    let pl = plan.get(cle);
    if (!pl) {
      const Ri = Math.max(0.05, p.R + bruit());
      const premiere = Math.max(...bas.map(t => vu.has(t.id) ? vu.get(t.id) : m.T));
      pl = { t: Math.max(premiere + Ri, dernierTap + p.k * Ri), faits: 0, erreur: rnd() < p.err, Ri: Ri };
      plan.set(cle, pl);
    }
    if (m.T < pl.t) continue;
    if (pl.faits < bas.length) {
      const t = bas[pl.faits];
      if (pl.erreur) {
        pl.erreur = false;
        const autres = [0, 1, 2, 3].filter(c => !bas.some(b => b.c === c));
        const c = U.choisir(autres, rnd);
        m.toucher(c, m.D - t.r - 0.5, 'm', m.T);
        pl.t = m.T + E.PAUSE + p.k * pl.Ri; dernierTap = m.T;
        continue;
      }
      const r = m.toucher(t.c, m.D - t.r - t.len / 2, 'p' + t.id, m.T);
      if (r === 'ok') {
        dernierTap = m.T; pl.faits++; pl.t = m.T + 0.04;
        if (t.type === 'longue' && t.tenue) {
          const duree = E.TENUE * t.len / E.reglage(m.niveau).vitesse;
          t.tenue.sim = m.T + (rnd() < p.tot ? duree * 0.4 : duree * 1.05);
        }
      }
    }
  }
  return { niveau: m.resultat ? m.resultat.niveau : m.reussis, prog: m.resultat ? m.resultat.progression : 0, fin: m.T, raison: m.raison, fautes: m.fautes, jouees: m.jouees, longues: m.longues, tenues: m.longuesTenues };
}

function bilan(nom, n) {
  const rnd = U.rng(U.hash('joueur/' + nom));
  const rs = [];
  for (let i = 0; i < n; i++) rs.push(seance(1000 + i * 7919, JOUEURS[nom], rnd));
  const niv = rs.map(r => r.niveau).sort((a, b) => a - b);
  const q = x => niv[Math.min(n - 1, Math.floor(x * n))];
  const moy = f => (rs.reduce((a, r) => a + f(r), 0) / n);
  const raisons = {}; rs.forEach(r => raisons[r.raison] = (raisons[r.raison] || 0) + 1);
  console.log((nom + '          ').slice(0, 10), 'min', q(0), ' p10', q(0.1), ' médiane', q(0.5), ' p90', q(0.9), ' max', niv[n - 1],
    ' moyenne', moy(r => r.niveau).toFixed(1), ' durée', moy(r => r.fin).toFixed(0) + ' s', ' fautes', moy(r => r.fautes).toFixed(1), ' fins', JSON.stringify(raisons),
    ' longues tenues', (100 * moy(r => r.tenues) / Math.max(0.01, moy(r => r.longues))).toFixed(0) + ' %');
}

if (require.main === module) {
  const n = parseInt(process.argv[2] || '200', 10), qui = process.argv[3];
  console.log('Niveau : tuiles, vitesse (hauteurs/s), longues, doubles, durée sans faute (cumul)');
  let cum = 0; const g = E.creerMoteur(12345, () => {});
  for (let k = 1; k <= E.NIVEAUX; k++) {
    const r = E.reglage(k);
    // hauteurs réelles du niveau : somme des longueurs réelles dans le flux simulé
    cum += 0; console.log(String(k).padStart(2), String(r.tuiles).padStart(3), 'tuiles', r.vitesse.toFixed(1).padStart(4), '/s', ' longues', Math.round(100 * r.pLongue) + ' %', ' doubles', Math.round(100 * r.pDouble) + ' %');
  }
  console.log('\nNiveau atteint sur ' + n + ' séances (durée de jeu ' + E.DUREE + ' s)');
  Object.keys(JOUEURS).forEach(nom => { if (!qui || qui === nom) bilan(nom, n); });
}
module.exports = { seance: seance, JOUEURS: JOUEURS, E: E };
