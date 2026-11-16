/* Aguerri — constructions alternatives : pour chaque classe à 5 emplacements, le réglage par défaut contre 3 ou 4 constructions tirées des 12 compétences.
 *   node tests/constructions.js [graines] [totaux] [classe]
 * Chaque construction affronte les six réglages par défaut (dans les deux sens) ; on donne son taux de victoire global.
 * Cible : moins de 15 points entre la meilleure et la moins bonne construction raisonnable de chaque classe. */
'use strict';
var E = require('./equilibre.js'), AG = E.AG;
var B = {
  guerrier: {
    'Brise et feu': ['cri_de_guerre', 'brise_garde', 'frappe_lourde', 'entaille_ardente', 'ecrasement'],
    'Rempart': ['cri_de_guerre', 'riposte_de_fer', 'garde_de_fer', 'charge_brutale', 'coup_de_bouclier'],
    'Sang et rage': ['cri_de_guerre', 'brise_garde', 'frappe_lourde', 'rage_croissante', 'sacrifice_de_sang'],
    'Exécuteur': ['brise_garde', 'charge_brutale', 'frappe_lourde', 'cri_de_guerre', 'execution']
  },
  assassin: {
    'Marque et brise': ['point_faible', 'estocade', 'jarret_tranche', 'coupe_gorge', 'rafale_de_lames'],
    'Critiques': ['lame_aiguisee', 'frenesie', 'point_faible', 'estocade', 'pas_de_l_ombre'],
    'Esquive': ['pas_de_l_ombre', 'voile_de_fumee', 'vol_d_energie', 'point_faible', 'estocade'],
    'Rafales': ['danse_des_lames', 'rafale_de_lames', 'frenesie', 'vol_d_energie', 'point_faible']
  },
  archer: {
    'Glace': ['oeil_de_faucon', 'fleche_glacee', 'tir_brise_glace', 'marque_du_chasseur', 'tir_charge'],
    'Critiques': ['oeil_de_faucon', 'coup_de_maitre', 'tir_de_precision', 'marque_du_chasseur', 'tir_charge'],
    'Braise': ['fleche_enflammee', 'braise_attisee', 'trait_explosif', 'marque_du_chasseur', 'tir_charge'],
    'Silence': ['marque_du_chasseur', 'tir_charge', 'fleche_de_silence', 'oeil_de_faucon', 'fleche_enflammee']
  },
  barde: {
    'Feu': ['hymne_de_vaillance', 'chant_ardent', 'finale_flamboyante', 'fausse_note', 'crescendo'],
    'Long': ['hymne_de_vaillance', 'fausse_note', 'ballade_prolongee', 'crescendo', 'fugue'],
    'Siphon': ['hymne_de_vaillance', 'refrain_moqueur', 'harmonie_volee', 'dissonance', 'fausse_note'],
    'Fugue': ['hymne_de_vaillance', 'refrain_moqueur', 'fugue', 'complainte', 'crescendo']
  },
  mage: {
    'Tempête': ['trait_de_givre', 'lance_de_glace', 'choc_thermique', 'surcharge', 'foudre'],
    'Météore': ['boule_de_feu', 'deflagration', 'meteore', 'barriere_arcanique', 'blizzard'],
    'Siphon': ['siphon_arcanique', 'mot_de_silence', 'trait_de_givre', 'lance_de_glace', 'foudre'],
    'Blizzard': ['trait_de_givre', 'lance_de_glace', 'blizzard', 'boule_de_feu', 'deflagration']
  },
  paladin: {
    'Verdict': ['imposition_des_mains', 'jugement', 'chatiment', 'sceau_du_croise', 'verdict'],
    'Réflexion': ['imposition_des_mains', 'egide_reflechissante', 'lumiere_purificatrice', 'aura_de_devotion', 'jugement'],
    'Prière': ['imposition_des_mains', 'priere_incantee', 'aura_de_devotion', 'jugement', 'chatiment'],
    'Colère': ['aura_de_devotion', 'imposition_des_mains', 'marteau_de_justice', 'colere_divine', 'jugement']
  }
};
function cfg(ids) { return ids.map(function (id, i) { return { id: id, niv: 1, mode: 'auto', prio: i + 1 }; }); }
function contreTous(cls, comps, total, n, base) {
  var v = 0, g, j, r, adv, a;
  E.CLASSES.forEach(function (c2, k) {
    adv = E.perso(c2, total, 5);
    a = E.perso(cls, total, 5, comps);
    for (g = 0; g < n; g++) {
      r = AG.combat.simuler(a, adv, base + 31 * k + g, { sansJournal: true }); if (r.vainqueur === 'a') v++;
      r = AG.combat.simuler(adv, a, base + 7919 + 31 * k + g, { sansJournal: true }); if (r.vainqueur === 'b') v++;
    }
  });
  return v / (12 * n);
}
function essai(n, totaux, seul, muet) {
  var pire = 0, tout = [];
  totaux.forEach(function (total) {
    if (!muet) console.log('\n== total ' + total + ', 5 emplacements');
    E.CLASSES.forEach(function (cls) {
      if (seul && seul !== cls) return;
      var res = [{ nom: 'Défaut', w: contreTous(cls, AG.competences.configParDefaut(cls, 5), total, n, 500) }], k;
      for (k in B[cls]) res.push({ nom: k, w: contreTous(cls, cfg(B[cls][k]), total, n, 500) });
      var hi = Math.max.apply(null, res.map(function (x) { return x.w; })), lo = Math.min.apply(null, res.map(function (x) { return x.w; }));
      if (hi - lo > pire) pire = hi - lo;
      tout.push({ total: total, cls: cls, res: res, ecart: hi - lo });
      if (!muet) console.log(cls.padEnd(9) + res.map(function (x) { return x.nom + ' ' + E.pc(x.w); }).join(' | ') + '   écart ' + E.pc(hi - lo) + (hi - lo > 0.15 ? ' <<<' : ''));
    });
  });
  if (!muet) console.log('\nBILAN constructions : écart maximal ' + E.pc(pire) + ' points (cible < 15)');
  return { pire: pire, tout: tout };
}
module.exports = { essai: essai, B: B, cfg: cfg, contreTous: contreTous };
if (require.main === module) essai(Number(process.argv[2]) || 40, (process.argv[3] || '300,1000').split(',').map(Number), process.argv[4]);
