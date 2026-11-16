/* Exploration des réglages du mini-jeu d'endurance : node tests/regl_endurance.js
   Remplace en place la table M.reglages par des variantes et compare les régulateurs. */
const { M, regulateur, jouer } = require('./sim_endurance.js');
const NB = M.NB;

function base(o) {
  o = Object.assign({ a0: 5.2, a1: 1.15, b0: 0.3, b1: 3.6, be: 1.1, z0: 0.36, z1: 0.14, ze: 0.85, p0: 9, p1: 13, marge: 0.7,
    d0: 0.07, d1: 0.23, r0: 0.4, r1: 0.85, s0: 0.45, s1: 1.6, v0: 5.5, v1: 2.8, pr0: 3.3, pr1: 1.0, ps0: 5, ps1: 2.4 }, o);
  return function (n) {
    const k = (n - 1) / (NB - 1), L = (a, b) => a + (b - a) * k;
    const amort = o.a0 * Math.pow(o.a1 / o.a0, k), bascule = o.b0 + (o.b1) * Math.pow(k, o.be), inst = bascule * bascule + amort * bascule;
    const pouvoir = Math.max(L(o.p0, o.p1), inst / o.marge);
    return { zone: o.z0 - (o.z0 - o.z1) * Math.pow(k, o.ze), amort, inst, pouvoir, derive: L(o.d0, o.d1) * pouvoir, rafale: L(o.r0, o.r1) * pouvoir,
      annonce: L(0.65, 0.35), pauseRafale: L(o.pr0, o.pr1), secousse: L(o.s0, o.s1), pauseSecousse: L(o.ps0, o.ps1), sac: L(0.5, 1.2), vidage: L(o.v0, o.v1), bascule };
  };
}
function poser(f) { for (let i = 1; i <= NB; i++) M.reglages[i] = f(i); }

const N = parseInt(process.argv[2] || '30', 10);
function stat(reg) {
  const niv = [];
  for (let g = 1; g <= N; g++) niv.push(jouer(g * 7919 + 13, reg).niveau);
  niv.sort((a, b) => a - b);
  return { min: niv[0], med: niv[Math.floor(N / 2)], max: niv[N - 1], moy: niv.reduce((a, b) => a + b, 0) / N };
}
/** Meilleur réglage de gains pour un retard donné (un joueur s'adapte). */
function meilleur(retard, sx, su) {
  let best = null;
  for (const w of [1.5, 2, 2.5, 3, 4, 5, 7]) for (const z of [0.6, 0.9, 1.2]) {
    const s = stat(regulateur({ retard, sx, su, w, z }));
    if (!best || s.moy > best.moy) best = Object.assign(s, { w, z });
  }
  return best;
}
const f = s => s.min + '/' + s.med + '/' + s.max + (s.w ? ' (w' + s.w + ' z' + s.z + ')' : '');
function bilan(nom, o) {
  poser(base(o));
  const lignes = [nom.padEnd(26),
    'rien ' + f(stat(() => () => 0)),
    '0ms ' + f(stat(regulateur({ retard: 0, w: 14, z: 1 }))),
    '100 ' + f(meilleur(0.1, 0.012, 0.06)),
    '150 ' + f(meilleur(0.15, 0.015, 0.07)),
    '200 ' + f(meilleur(0.2, 0.015, 0.08)),
    '250 ' + f(meilleur(0.25, 0.02, 0.09)),
    '300 ' + f(meilleur(0.3, 0.02, 0.1)),
    '400 ' + f(meilleur(0.4, 0.03, 0.14))];
  console.log(lignes.join(' | '));
}
module.exports = { base, poser, stat, meilleur, bilan };
if (require.main === module) {
  bilan('départ', {});
  bilan('be 0.8', { be: 0.8 });
  bilan('be 0.7', { be: 0.7 });
  bilan('be 0.8 b1 3.2', { be: 0.8, b1: 3.2 });
  bilan('be 0.7 secousse+', { be: 0.7, s0: 0.6, s1: 1.8 });
  bilan('be 0.7 zone-', { be: 0.7, z0: 0.34, z1: 0.13, ze: 0.7 });
}
