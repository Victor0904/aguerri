/* Réglage hors navigateur du mini-jeu d'endurance : node tests/sim_endurance.js [nbGraines]
   Charge le modèle pur (AG.jeux.liste.endurance.modele) et fait jouer des régulateurs à pas d'image fixe. */
global.window = global;
const path = require('path');
require(path.join(__dirname, '..', 'src', 'base.js'));
require(path.join(__dirname, '..', 'src', 'jeux', 'endurance.js'));
const M = AG.jeux.liste.endurance.modele, U = AG.util;
const borner = (v, a, b) => v < a ? a : v > b ? b : v;

/** Bruit gaussien reproductible. */
function gauss(rnd) { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); }

/** Régulateur : retard de réaction (s), bruit de perception sx, bruit moteur su, pulsation w, amortissement z. */
function regulateur(o) {
  return function (graine) {
    const rnd = U.rng(graine ^ 0x5bd1e995), hist = [];
    let bruit = 0;
    return function (m, dt) {
      hist.push({ t: m.t, x: m.x, v: m.v });
      while (hist.length > 2 && hist[1].t <= m.t - o.retard) hist.shift();
      const obs = o.retard > 0 ? hist[0] : hist[hist.length - 1];
      if (o.retard > 0 && obs.t > m.t - o.retard + 1e-9 && m.t < o.retard) return 0;   // rien vu encore
      const reg = M.reglages[m.niveau];
      const xo = obs.x + (o.sx ? o.sx * gauss(rnd) : 0), vo = obs.v + (o.sx ? 3 * o.sx * gauss(rnd) : 0);
      let a = -(o.w * o.w * xo + 2 * o.z * o.w * vo) - (o.compense === false ? 0 : reg.inst * xo);
      if (o.su) { const c = Math.exp(-dt / 0.15); bruit = bruit * c + o.su * Math.sqrt(1 - c * c) * gauss(rnd); }
      return borner(a / reg.pouvoir + bruit, -1, 1);
    };
  };
}

function jouer(graine, reg, ips) {
  const m = M.creer(graine), dt = 1 / (ips || 60), r = reg(graine);
  while (!m.fin) m.avancer(dt, r(m, dt));
  return m.resultat();
}

function serie(nom, reg, n, ips) {
  const niv = [];
  for (let g = 1; g <= n; g++) niv.push(jouer(g * 7919 + 13, reg, ips).niveau);
  const tri = niv.slice().sort((a, b) => a - b), moy = niv.reduce((a, b) => a + b, 0) / n;
  console.log(nom.padEnd(34), 'min', tri[0], 'q1', tri[Math.floor(n / 4)], 'méd', tri[Math.floor(n / 2)], 'q3', tri[Math.floor(3 * n / 4)], 'max', tri[n - 1], 'moy', moy.toFixed(1));
  return { niv, moy, med: tri[Math.floor(n / 2)] };
}

/** Même commande (constante par tranche de 1/30 s) jouée à 30, 60 et 120 images/s : la trajectoire doit être identique au bit près. */
function memePhysique(graine) {
  const commande = k => Math.sin(k * 0.37) * 0.8 + Math.sin(k * 0.071 + 1) * 0.4;
  const traces = [30, 60, 120].map(ips => {
    const m = M.creer(graine), parTranche = ips / 30, trace = [];
    for (let i = 0; !m.fin; i++) {
      m.avancer(M.PAS * 240 / ips, commande(Math.floor(i / parTranche)));
      if ((i + 1) % parTranche === 0) trace.push(m.x, m.v, m.effort);
    }
    return { ips, trace, r: m.resultat() };
  });
  let ecart = 0;
  for (const t of traces.slice(1)) {
    if (t.trace.length !== traces[0].trace.length) ecart = Infinity;
    for (let i = 0; i < t.trace.length; i++) ecart = Math.max(ecart, Math.abs(t.trace[i] - traces[0].trace[i]));
  }
  return { ecart, niveaux: traces.map(t => t.r.niveau + '+' + t.r.progression.toFixed(3)), points: traces[0].trace.length / 3 };
}

if (require.main === module && process.argv[2] === 'physique') {
  for (const g of [1, 12345, 987654321]) console.log('graine', g, JSON.stringify(memePhysique(g)));
} else if (require.main === module) {
  const n = parseInt(process.argv[2] || '40', 10);
  console.log('niv  zone  amort  inst  pouvoir  dérive  rafale  annonce  secousse  vidage');
  for (let i = 1; i <= M.NB; i++) { const r = M.reglages[i]; console.log(String(i).padStart(3), r.zone.toFixed(3), r.amort.toFixed(2).padStart(6), r.inst.toFixed(1).padStart(5), r.pouvoir.toFixed(1).padStart(7), r.derive.toFixed(2).padStart(7), r.rafale.toFixed(1).padStart(7), r.annonce.toFixed(2).padStart(7), r.secousse.toFixed(2).padStart(8), r.vidage.toFixed(1).padStart(7)); }
  serie('sans joueur', () => () => 0, n);
  serie('parfait (0 ms)', regulateur({ retard: 0, w: 14, z: 1 }), n);
  serie('parfait à 30 i/s', regulateur({ retard: 0, w: 14, z: 1 }), n, 30);
  serie('parfait à 120 i/s', regulateur({ retard: 0, w: 14, z: 1 }), n, 120);
  for (const w of [1.5, 2, 2.5, 3, 4]) for (const z of [0.5, 0.8, 1.1])
    serie('300 ms bruité w=' + w + ' z=' + z, regulateur({ retard: 0.3, sx: 0.02, su: 0.1, w, z }), n);
  for (const tau of [0.1, 0.15, 0.2, 0.25]) for (const w of [2.5, 4, 6])
    serie(tau * 1000 + ' ms bruité w=' + w, regulateur({ retard: tau, sx: 0.015, su: 0.07, w, z: 0.8 }), n);
}
module.exports = { M, regulateur, jouer, serie, memePhysique };
