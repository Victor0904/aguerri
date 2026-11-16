/* Aguerri — les 72 compétences (AG.competences), 12 par classe. Se charge après combat.js.
 *
 * Chaque définition porte les champs du contrat (id, nom, cls, ordre, type, icone, mana, recharge, pose, consomme, nivMax)
 * et un champ `fx` lu par le moteur :
 *   deg : dégâts en multiple de l'attaque de base ; coups : nombre de coups ; sur : inesquivable
 *   pose : { etat, duree, brulure } ; conso : { etat, mult, soin (part des dégâts rendue en vie), mana }
 *   exec : { seuil, mult } ; etourdit : secondes
 *   soin : multiple de la puissance de soin ; bouclier : { pv (part de la vie max) | soin, duree }
 *   bonus (sur soi) / malus (sur l'adversaire) : { degats, vitesse, esquive, critique, subis, aveugle, duree }
 *   auto : { pvSous } condition du mode auto (un soin n'est pas gaspillé à pleine vie)
 *   incant : secondes d'incantation (l'effet part à la fin ; un étourdissement subi l'interrompt)
 *   sacrifice : part de la vie max perdue au lancer (jamais létal) ; volMana : mana volé à l'adversaire ; silence : secondes
 *   purge : retire les états et malus subis ; riposte : { duree, coef, rembourse } renvoie la prochaine attaque reçue
 *   critPret : { duree, mult, mana } le prochain coup critique est amplifié ; accumule : { par, max } bonus par lancer d'une autre compétence
 *   selon : { etat, mult, etourdit, soin, sinon: { pose } } change de nature si l'état est présent (sans le consommer)
 *   si : { crit | etourdi, mult } fenêtre de bonus ; prolonge : { etats, plus, mult } allonge un état au lieu de le consommer
 * Chaque niveau au-delà du premier ajoute 5 % aux valeurs (pas aux durées).
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;
  var NIV_MAX = 20, NIV_BASE = 10;   // niveaux 11 à 20 : maîtrise, achetée à prix croissant (puits d'or de haut rang)

  var MAGIQUES = { barde: 1, mage: 1, paladin: 1 };
  function def(cls, ordre, id, nom, type, icone, mana, recharge, fx) {
    var pose = fx.pose ? fx.pose.etat : (fx.selon && fx.selon.sinon && fx.selon.sinon.pose ? fx.selon.sinon.pose.etat : null);
    var fam = (fx.soin || fx.soinPv) && !fx.deg ? 'soin' : type === 'soin' ? 'soin' : type === 'bonus' ? 'bonus' : type === 'malus' ? 'malus' : type === 'defense' ? 'defense' : MAGIQUES[cls] ? 'magie' : 'attaque';
    return { id: id, nom: nom, cls: cls, ordre: ordre, type: type, icone: icone, mana: mana, recharge: recharge, famille: fam, pict: PICT[id] || icone,
      pose: pose, consomme: fx.conso ? fx.conso.etat : null, selon: fx.selon ? fx.selon.etat : null, prolonge: fx.prolonge ? fx.prolonge.etats.slice() : null, nivMax: NIV_MAX, fx: fx };
  }
  var PICT = {
    brise_garde: 'fissure', frappe_lourde: 'hache', cri_de_guerre: 'cor', garde_de_fer: 'bouclier', coup_de_bouclier: 'eclat', execution: 'crane',
    point_faible: 'cible', estocade: 'epee', pas_de_l_ombre: 'masque', rafale_de_lames: 'double_lame', poudre_aveuglante: 'oeil', danse_des_lames: 'spirale',
    marque_du_chasseur: 'cible', tir_charge: 'fleche', volee: 'fleche', fleche_enflammee: 'flamme', oeil_de_faucon: 'oeil', trait_explosif: 'eclat',
    fausse_note: 'note', crescendo: 'cor', hymne_de_vaillance: 'etoile', complainte: 'sablier', refrain_moqueur: 'masque', note_finale: 'couronne',
    trait_de_givre: 'flocon', lance_de_glace: 'fleche', boule_de_feu: 'flamme', barriere_arcanique: 'bouclier', deflagration: 'eclat', foudre: 'eclair',
    jugement: 'oeil', chatiment: 'eclat', imposition_des_mains: 'main', bouclier_sacre: 'croix', aura_de_devotion: 'soleil', marteau_de_justice: 'marteau',
    riposte_de_fer: 'chaine', entaille_ardente: 'flamme', ecrasement: 'marteau', charge_brutale: 'epee', sacrifice_de_sang: 'goutte', rage_croissante: 'poing',
    lame_aiguisee: 'etoile', jarret_tranche: 'fissure', coupe_gorge: 'dague', voile_de_fumee: 'lune', vol_d_energie: 'spirale', frenesie: 'eclair',
    fleche_glacee: 'flocon', tir_brise_glace: 'fissure', coup_de_maitre: 'couronne', tir_de_precision: 'cible', braise_attisee: 'flamme', fleche_de_silence: 'interdit',
    chant_ardent: 'flamme', finale_flamboyante: 'eclat', ballade_prolongee: 'chaine', fugue: 'spirale', dissonance: 'interdit', harmonie_volee: 'main',
    choc_thermique: 'eclair', blizzard: 'flocon', meteore: 'eclat', siphon_arcanique: 'spirale', mot_de_silence: 'interdit', surcharge: 'etoile',
    sceau_du_croise: 'croix', verdict: 'marteau', lumiere_purificatrice: 'goutte', egide_reflechissante: 'tour', priere_incantee: 'coeur', colere_divine: 'couronne'
  };

  var DEFS = [
    // ---------- Guerrier
    def('guerrier', 1, 'brise_garde', 'Brise-garde', 'attaque', 'fissure', 14, 12, { deg: 1.6, pose: { etat: 'brise', duree: 6 } }),
    def('guerrier', 2, 'frappe_lourde', 'Frappe lourde', 'attaque', 'epee', 16, 10, { deg: 1.28, conso: { etat: 'brise', mult: 4.2 } }),
    def('guerrier', 3, 'cri_de_guerre', 'Cri de guerre', 'bonus', 'cri', 14, 18, { bonus: { degats: 0.4, duree: 8 } }),
    def('guerrier', 4, 'garde_de_fer', 'Garde de fer', 'defense', 'bouclier', 16, 18, { bouclier: { pv: 0.15, duree: 6 } }),
    def('guerrier', 5, 'coup_de_bouclier', 'Coup de bouclier', 'attaque', 'eclair', 12, 13, { deg: 1.44, etourdit: 1.8 }),
    def('guerrier', 6, 'execution', 'Exécution', 'attaque', 'epee', 16, 12, { deg: 1.55, exec: { seuil: 0.35, mult: 3.2 } }),
    def('guerrier', 7, 'riposte_de_fer', 'Riposte de fer', 'defense', 'bouclier', 14, 16, { riposte: { duree: 3, coef: 1.4, rembourse: 0.3 } }),
    def('guerrier', 8, 'entaille_ardente', 'Entaille ardente', 'attaque', 'flamme', 14, 12, { deg: 0.9, pose: { etat: 'enflamme', duree: 7, brulure: 0.55 } }),
    def('guerrier', 9, 'ecrasement', 'Écrasement', 'attaque', 'marteau', 18, 11, { deg: 1.0, conso: { etat: 'enflamme', mult: 4.6 } }),
    def('guerrier', 10, 'charge_brutale', 'Charge brutale', 'attaque', 'eclair', 16, 14, { deg: 1.7, selon: { etat: 'brise', mult: 3.2, etourdit: 1.2, sinon: { pose: { etat: 'brise', duree: 4 } } } }),
    def('guerrier', 11, 'sacrifice_de_sang', 'Sacrifice de sang', 'attaque', 'epee', 12, 14, { deg: 5.2, sacrifice: 0.08 }),
    def('guerrier', 12, 'rage_croissante', 'Rage croissante', 'attaque', 'cri', 16, 13, { deg: 1.3, accumule: { par: 0.45, max: 6 } }),
    // ---------- Assassin
    def('assassin', 1, 'point_faible', 'Point faible', 'attaque', 'cible', 12, 11, { deg: 0.9, pose: { etat: 'marque', duree: 6 } }),
    def('assassin', 2, 'estocade', 'Estocade', 'attaque', 'dague', 16, 9, { deg: 0.8, conso: { etat: 'marque', mult: 4.8 } }),
    def('assassin', 3, 'pas_de_l_ombre', 'Pas de l\'ombre', 'defense', 'ombre', 14, 18, { bonus: { esquive: 0.35, duree: 5 } }),
    def('assassin', 4, 'rafale_de_lames', 'Rafale de lames', 'attaque', 'dague', 18, 12, { deg: 1.3, coups: 3 }),
    def('assassin', 5, 'poudre_aveuglante', 'Poudre aveuglante', 'malus', 'poison', 12, 18, { malus: { aveugle: 0.3, duree: 6 } }),
    def('assassin', 6, 'danse_des_lames', 'Danse des lames', 'bonus', 'eclair', 16, 20, { bonus: { vitesse: 1, critique: 0.15, duree: 8 } }),
    def('assassin', 7, 'lame_aiguisee', 'Lame aiguisée', 'bonus', 'etoile', 10, 20, { bonus: { critique: 0.1, duree: 8 }, critPret: { duree: 8, mult: 2.4, mana: 10 } }),
    def('assassin', 8, 'jarret_tranche', 'Jarret tranché', 'attaque', 'dague', 12, 10, { deg: 1.7, pose: { etat: 'brise', duree: 5 } }),
    def('assassin', 9, 'coupe_gorge', 'Coupe-gorge', 'attaque', 'dague', 16, 9, { deg: 0.9, conso: { etat: 'brise', mult: 5.2 } }),
    def('assassin', 10, 'voile_de_fumee', 'Voile de fumée', 'defense', 'ombre', 14, 18, { purge: true, bonus: { esquive: 0.11, duree: 4 }, auto: { sousEtat: true } }),
    def('assassin', 11, 'vol_d_energie', 'Vol d\'énergie', 'attaque', 'dague', 10, 12, { deg: 0.9, volMana: 7 }),
    def('assassin', 12, 'frenesie', 'Frénésie', 'attaque', 'dague', 16, 12, { deg: 0.7, coups: 2, accumule: { par: 0.35, max: 6 } }),
    // ---------- Archer
    def('archer', 1, 'marque_du_chasseur', 'Marque du chasseur', 'malus', 'cible', 8, 11, { deg: 0.5, sur: true, pose: { etat: 'marque', duree: 8 } }),
    def('archer', 2, 'tir_charge', 'Tir chargé', 'attaque', 'arc', 18, 9, { deg: 1.01, conso: { etat: 'marque', mult: 4.4 } }),
    def('archer', 3, 'volee', 'Volée', 'attaque', 'arc', 16, 10, { deg: 0.8, coups: 3 }),
    def('archer', 4, 'fleche_enflammee', 'Flèche enflammée', 'attaque', 'flamme', 16, 14, { deg: 2.1, pose: { etat: 'enflamme', duree: 6, brulure: 0.65 } }),
    def('archer', 5, 'oeil_de_faucon', 'Œil de faucon', 'bonus', 'etoile', 14, 18, { bonus: { critique: 0.32, duree: 8 } }),
    def('archer', 6, 'trait_explosif', 'Trait explosif', 'attaque', 'eclair', 18, 12, { deg: 0.8, conso: { etat: 'enflamme', mult: 5 } }),
    def('archer', 7, 'fleche_glacee', 'Flèche glacée', 'attaque', 'givre', 14, 11, { deg: 1.74, pose: { etat: 'gele', duree: 5 } }),
    def('archer', 8, 'tir_brise_glace', 'Tir brise-glace', 'attaque', 'givre', 18, 10, { deg: 1.26, conso: { etat: 'gele', mult: 3.8 } }),
    def('archer', 9, 'coup_de_maitre', 'Coup de maître', 'bonus', 'etoile', 12, 20, { bonus: { critique: 0.08, duree: 8 }, critPret: { duree: 8, mult: 2.4, mana: 10 } }),
    def('archer', 10, 'tir_de_precision', 'Tir de précision', 'attaque', 'cible', 14, 12, { deg: 1.3, si: { crit: 3, mult: 3.4 } }),
    def('archer', 11, 'braise_attisee', 'Braise attisée', 'attaque', 'flamme', 16, 12, { deg: 1.2, prolonge: { etats: ['enflamme'], plus: 4, mult: 1.6 } }),
    def('archer', 12, 'fleche_de_silence', 'Flèche de silence', 'attaque', 'cible', 12, 16, { deg: 1.6, silence: 2.5 }),
    // ---------- Barde
    def('barde', 1, 'fausse_note', 'Fausse note', 'attaque', 'luth', 16, 12, { deg: 1.42, pose: { etat: 'brise', duree: 5 } }),
    def('barde', 2, 'crescendo', 'Crescendo', 'attaque', 'cri', 22, 10, { deg: 1.41, conso: { etat: 'brise', mult: 3.4 } }),
    def('barde', 3, 'hymne_de_vaillance', 'Hymne de vaillance', 'bonus', 'etoile', 16, 20, { bonus: { degats: 0.25, vitesse: 0.25, duree: 8 } }),
    def('barde', 4, 'complainte', 'Complainte', 'malus', 'sablier', 16, 20, { malus: { degats: -0.25, duree: 6 } }),
    def('barde', 5, 'refrain_moqueur', 'Refrain moqueur', 'attaque', 'cible', 12, 10.5, { deg: 1.36, pose: { etat: 'marque', duree: 7 } }),
    def('barde', 6, 'note_finale', 'Note finale', 'attaque', 'eclair', 26, 11, { deg: 1.5, conso: { etat: 'marque', mult: 3.2, mana: 12 } }),
    def('barde', 7, 'chant_ardent', 'Chant ardent', 'attaque', 'flamme', 18, 12, { deg: 1.0, pose: { etat: 'enflamme', duree: 7, brulure: 0.6 } }),
    def('barde', 8, 'finale_flamboyante', 'Finale flamboyante', 'attaque', 'flamme', 22, 11, { deg: 1.06, conso: { etat: 'enflamme', mult: 4.2, mana: 10 } }),
    def('barde', 9, 'ballade_prolongee', 'Ballade prolongée', 'attaque', 'luth', 16, 12, { deg: 1.0, prolonge: { etats: ['marque', 'brise'], plus: 6, mult: 2.6 } }),
    def('barde', 10, 'fugue', 'Fugue', 'attaque', 'luth', 20, 12, { deg: 1.61, accumule: { par: 0.32, max: 6 } }),
    def('barde', 11, 'dissonance', 'Dissonance', 'malus', 'sablier', 14, 18, { silence: 2.5, malus: { degats: -0.15, duree: 6 } }),
    def('barde', 12, 'harmonie_volee', 'Harmonie volée', 'attaque', 'cri', 8, 14, { deg: 0.8, volMana: 7 }),
    // ---------- Mage
    def('mage', 1, 'trait_de_givre', 'Trait de givre', 'attaque', 'givre', 14, 12, { deg: 1.6, pose: { etat: 'gele', duree: 6 } }),
    def('mage', 2, 'lance_de_glace', 'Lance de glace', 'attaque', 'givre', 22, 10, { deg: 1.22, conso: { etat: 'gele', mult: 4.8 } }),
    def('mage', 3, 'boule_de_feu', 'Boule de feu', 'attaque', 'flamme', 22, 14, { deg: 1.54, pose: { etat: 'enflamme', duree: 6, brulure: 0.45 } }),
    def('mage', 4, 'barriere_arcanique', 'Barrière arcanique', 'defense', 'bouclier', 16, 18, { bouclier: { soin: 1.0, duree: 8 } }),
    def('mage', 5, 'deflagration', 'Déflagration', 'attaque', 'flamme', 24, 12, { deg: 0.99, conso: { etat: 'enflamme', mult: 4.2 } }),
    def('mage', 6, 'foudre', 'Foudre', 'attaque', 'eclair', 24, 20, { deg: 3.8, etourdit: 1.2 }),
    def('mage', 7, 'choc_thermique', 'Choc thermique', 'attaque', 'eclair', 20, 13, { deg: 1.68, selon: { etat: 'gele', mult: 2.9, etourdit: 0.6, sinon: { pose: { etat: 'gele', duree: 4 } } } }),
    def('mage', 8, 'blizzard', 'Blizzard', 'attaque', 'givre', 28, 16, { deg: 3.2, incant: 1.5, pose: { etat: 'gele', duree: 6 } }),
    def('mage', 9, 'meteore', 'Météore', 'attaque', 'flamme', 42, 28, { deg: 7, incant: 2.5, pose: { etat: 'enflamme', duree: 6, brulure: 0.3 } }),
    def('mage', 10, 'siphon_arcanique', 'Siphon arcanique', 'attaque', 'ombre', 10, 14, { deg: 1.1, volMana: 8 }),
    def('mage', 11, 'mot_de_silence', 'Mot de silence', 'attaque', 'ombre', 10, 12, { deg: 1.0, silence: 2.5 }),
    def('mage', 12, 'surcharge', 'Surcharge', 'attaque', 'eclair', 22, 15, { deg: 1.73, accumule: { par: 0.29, max: 5 } }),
    // ---------- Paladin
    def('paladin', 1, 'jugement', 'Jugement', 'attaque', 'marteau', 12, 11, { deg: 1.5, pose: { etat: 'marque', duree: 7 } }),
    def('paladin', 2, 'chatiment', 'Châtiment', 'attaque', 'marteau', 16, 9, { deg: 0.9, conso: { etat: 'marque', mult: 5.6, soin: 0.3 } }),
    def('paladin', 3, 'imposition_des_mains', 'Imposition des mains', 'soin', 'coeur', 20, 14, { soin: 1.45, auto: { pvSous: 0.7 } }),
    def('paladin', 4, 'bouclier_sacre', 'Bouclier sacré', 'defense', 'bouclier', 16, 18, { bouclier: { pv: 0.13, duree: 6 } }),
    def('paladin', 5, 'aura_de_devotion', 'Aura de dévotion', 'defense', 'etoile', 14, 22, { bonus: { subis: -0.16, degats: 0.1, duree: 7 } }),
    def('paladin', 6, 'marteau_de_justice', 'Marteau de justice', 'attaque', 'eclair', 18, 16, { deg: 1.9, etourdit: 1.6 }),
    def('paladin', 7, 'sceau_du_croise', 'Sceau du croisé', 'attaque', 'marteau', 12, 11, { deg: 1.7, pose: { etat: 'brise', duree: 6 } }),
    def('paladin', 8, 'verdict', 'Verdict', 'attaque', 'marteau', 16, 9, { deg: 1.8, conso: { etat: 'brise', mult: 3.4, soin: 0.2 } }),
    def('paladin', 9, 'lumiere_purificatrice', 'Lumière purificatrice', 'soin', 'coeur', 18, 18, { purge: true, soin: 0.8, auto: { sousEtat: true } }),
    def('paladin', 10, 'egide_reflechissante', 'Égide réfléchissante', 'defense', 'bouclier', 16, 18, { riposte: { duree: 3, coef: 1.0, rembourse: 0.3 }, bouclier: { pv: 0.03, duree: 3 } }),
    def('paladin', 11, 'priere_incantee', 'Prière incantée', 'soin', 'coeur', 22, 20, { soin: 1.8, incant: 2.5, auto: { pvSous: 0.6 } }),
    def('paladin', 12, 'colere_divine', 'Colère divine', 'attaque', 'marteau', 20, 15, { deg: 2.4, si: { etourdi: true, mult: 3.2 } })
  ];

  /* Ordre de priorité du réglage auto par défaut (ce que ferait un joueur qui ne règle rien : le bonus, puis l'état, puis le coup qui le consomme). */
  var PRIO_AUTO = {
    guerrier: ['cri_de_guerre', 'brise_garde', 'frappe_lourde', 'coup_de_bouclier', 'garde_de_fer', 'execution', 'entaille_ardente', 'ecrasement', 'charge_brutale', 'rage_croissante', 'riposte_de_fer', 'sacrifice_de_sang'],
    assassin: ['point_faible', 'pas_de_l_ombre', 'estocade', 'rafale_de_lames', 'poudre_aveuglante', 'danse_des_lames', 'lame_aiguisee', 'jarret_tranche', 'coupe_gorge', 'frenesie', 'vol_d_energie', 'voile_de_fumee'],
    archer: ['marque_du_chasseur', 'tir_charge', 'volee', 'fleche_enflammee', 'oeil_de_faucon', 'trait_explosif', 'fleche_glacee', 'tir_brise_glace', 'coup_de_maitre', 'tir_de_precision', 'braise_attisee', 'fleche_de_silence'],
    barde: ['refrain_moqueur', 'fausse_note', 'hymne_de_vaillance', 'complainte', 'crescendo', 'note_finale', 'chant_ardent', 'finale_flamboyante', 'ballade_prolongee', 'fugue', 'harmonie_volee', 'dissonance'],
    mage: ['trait_de_givre', 'lance_de_glace', 'boule_de_feu', 'barriere_arcanique', 'deflagration', 'foudre', 'choc_thermique', 'blizzard', 'meteore', 'surcharge', 'siphon_arcanique', 'mot_de_silence'],
    paladin: ['jugement', 'chatiment', 'imposition_des_mains', 'bouclier_sacre', 'aura_de_devotion', 'marteau_de_justice', 'sceau_du_croise', 'verdict', 'lumiere_purificatrice', 'egide_reflechissante', 'priere_incantee', 'colere_divine']
  };

  /* Réglages par défaut par classe et nombre d'emplacements (identifiants dans l'ordre de priorité), ajustés par simulation (tests/equilibre2/fit_ordre_defauts.js).
     Règle : à 3 emplacements, les trois premières compétences ; à 4, quatre des cinq premières ; à 5, cinq des six premières (ce que le joueur connaît à ce rang).
     Une classe ou un nombre absent suit la règle simple (les premières compétences, dans l'ordre PRIO_AUTO). */
  var DEFAUTS = /*DEFAUTS*/{"guerrier":{"3":["cri_de_guerre","brise_garde","frappe_lourde"],"4":["brise_garde","cri_de_guerre","frappe_lourde","garde_de_fer"],"5":["frappe_lourde","garde_de_fer","coup_de_bouclier","execution","cri_de_guerre"]},"assassin":{"3":["point_faible","pas_de_l_ombre","estocade"],"4":["pas_de_l_ombre","rafale_de_lames","point_faible","estocade"],"5":["point_faible","pas_de_l_ombre","poudre_aveuglante","estocade","danse_des_lames"]},"archer":{"3":["volee","marque_du_chasseur","tir_charge"],"4":["oeil_de_faucon","fleche_enflammee","volee","marque_du_chasseur"],"5":["tir_charge","fleche_enflammee","volee","trait_explosif","oeil_de_faucon"]},"barde":{"3":["hymne_de_vaillance","fausse_note","crescendo"],"4":["refrain_moqueur","hymne_de_vaillance","fausse_note","crescendo"],"5":["refrain_moqueur","complainte","fausse_note","crescendo","note_finale"]},"mage":{"3":["trait_de_givre","lance_de_glace","boule_de_feu"],"4":["trait_de_givre","barriere_arcanique","boule_de_feu","lance_de_glace"],"5":["trait_de_givre","lance_de_glace","boule_de_feu","foudre","deflagration"]},"paladin":{"3":["imposition_des_mains","jugement","chatiment"],"4":["jugement","bouclier_sacre","chatiment","imposition_des_mains"],"5":["jugement","imposition_des_mains","aura_de_devotion","bouclier_sacre","marteau_de_justice"]}}/*FIN*/;

  var liste = {}, parClasse = {};
  DEFS.forEach(function (d) { liste[d.id] = d; (parClasse[d.cls] = parClasse[d.cls] || []).push(d); });
  Object.keys(parClasse).forEach(function (c) { parClasse[c].sort(function (a, b) { return a.ordre - b.ordre; }); });

  function borneNiv(n) { n = Math.round(Number(n) || 1); return n < 1 ? 1 : n > NIV_MAX ? NIV_MAX : n; }
  /** Multiplicateur des valeurs d'une compétence à un niveau donné. */
  function facteur(niv) { return AG.combat.facteurNiv(borneNiv(niv)); }
  var NOMS_ETAT = { marque: 'Marqué', gele: 'Gelé', brise: 'Brisé', enflamme: 'Enflammé' };
  function sec(x) { return String(Math.round(x * 10) / 10).replace('.', ',') + ' s'; }
  /** Compose la description d'une compétence à partir de ses effets. */
  function decrire(d, niv) {
    var R = AG.combat.R, brise = R.BRISE_SUBIS, fx = d.fx, m = facteur(niv), mt = AG.combat.facteurTaux(borneNiv(niv)), mp = AG.combat.facteurPoints(borneNiv(niv)), p = [], s, l;
    function pc(x) { return Math.round(Math.abs(x) * m * 100) + ' %'; }
    function pct2(x) { return Math.round(Math.abs(x) * mt * 100) + ' %'; }   // bonus et malus en % (dégâts, vitesse, dégâts subis)
    function pts(x) { return Math.round(Math.abs(x) * mp * 100) + ' points'; }   // points de chance (critique, esquive, précision)
    if (fx.deg) {
      s = fx.coups ? 'Porte ' + fx.coups + ' coups à ' + pc(fx.deg) + ' des dégâts d\'attaque chacun' : 'Inflige ' + pc(fx.deg) + ' des dégâts d\'attaque';
      if (fx.pose) s += ' et pose ' + NOMS_ETAT[fx.pose.etat] + ' pendant ' + sec(fx.pose.duree) + (fx.pose.brulure ? ' (brûlure : ' + pc(fx.pose.brulure) + ' par seconde ; la cible reçoit ' + Math.round(R.ANTISOIN * 100) + ' % de soins en moins)' : '');
      if (fx.etourdit) s += ' et étourdit l\'adversaire ' + sec(fx.etourdit) + ' (il subit alors ' + Math.round(((AG.combat && AG.combat.R && AG.combat.R.SONNE) || 0.3) * 100) + ' % de dégâts en plus)';
      p.push(s + '.');
      if (fx.conso) {
        s = 'Consomme ' + NOMS_ETAT[fx.conso.etat] + ' pour frapper à ' + pc(fx.deg * fx.conso.mult);
        if (fx.conso.etat === 'brise') s += ' (' + Math.round(fx.deg * fx.conso.mult * m * (1 + brise) * 100) + ' % en comptant les ' + Math.round(brise * 100) + ' % de dégâts en plus que subit une cible Brisée)';
        if (fx.conso.soin) s += ' et te rendre ' + Math.round(fx.conso.soin * 100) + ' % des dégâts en vie';
        if (fx.conso.mana) s += ' et récupérer ' + fx.conso.mana + ' mana';
        p.push(s + '.');
      }
      if (fx.exec) p.push('Frappe à ' + pc(fx.deg * fx.exec.mult) + ' si l\'adversaire a moins de ' + Math.round(fx.exec.seuil * 100) + ' % de sa vie.');
    } else if (fx.pose) p.push('Pose ' + NOMS_ETAT[fx.pose.etat] + ' sur l\'adversaire pendant ' + sec(fx.pose.duree) + ', sans esquive possible.' + (fx.pose.etat === 'enflamme' ? ' La cible reçoit ' + Math.round(R.ANTISOIN * 100) + ' % de soins en moins.' : ''));
    if (fx.bonus) {
      l = [];
      if (fx.bonus.degats) l.push('tes dégâts de ' + pct2(fx.bonus.degats));
      if (fx.bonus.vitesse) l.push('ta vitesse d\'attaque de ' + pct2(fx.bonus.vitesse));
      if (fx.bonus.esquive) l.push('ton esquive de ' + pts(fx.bonus.esquive));
      if (fx.bonus.critique) l.push('tes chances de coup critique de ' + pts(fx.bonus.critique));
      if (l.length) p.push('Augmente ' + l.join(' et ') + ' pendant ' + sec(fx.bonus.duree) + '.');
      if (fx.bonus.subis) p.push('Réduit les dégâts que tu subis de ' + pct2(fx.bonus.subis) + ' pendant ' + sec(fx.bonus.duree) + '.');
    }
    if (fx.malus) {
      if (fx.malus.degats) p.push('Réduit les dégâts de l\'adversaire de ' + pct2(fx.malus.degats) + ' pendant ' + sec(fx.malus.duree) + '.');
      if (fx.malus.vitesse) p.push('Ralentit les attaques de l\'adversaire de ' + pct2(fx.malus.vitesse) + ' pendant ' + sec(fx.malus.duree) + '.');
      if (fx.malus.aveugle) p.push('Aveugle l\'adversaire : ses coups ont ' + pts(fx.malus.aveugle) + ' de chances en plus de manquer pendant ' + sec(fx.malus.duree) + '.');
    }
    if (fx.soin) p.push('Te rend ' + pc(fx.soin) + ' de ta puissance de soin en vie.' + (fx.auto && fx.auto.pvSous ? ' En auto, attend que ta vie passe sous ' + Math.round(fx.auto.pvSous * 100) + ' %.' : ''));
    if (fx.bouclier) p.push('Lève un bouclier qui absorbe ' + (fx.bouclier.pv ? pc(fx.bouclier.pv) + ' de ta vie maximale' : pc(fx.bouclier.soin) + ' de ta puissance de soin') + ' pendant ' + sec(fx.bouclier.duree) + '.');
    if (fx.mana) p.push('Te rend ' + Math.round(fx.mana * m) + ' mana.');
    if (fx.incant) p.unshift('Incantation de ' + sec(fx.incant) + ' : l\'effet part à la fin, et un étourdissement subi l\'interrompt.');
    if (fx.sacrifice) p.push('Te coûte ' + Math.round(fx.sacrifice * 100) + ' % de ta vie maximale (jamais mortel).');
    if (fx.accumule) p.push('Gagne ' + pct2(fx.accumule.par) + ' de dégâts à chaque autre compétence lancée depuis son dernier lancer (jusqu\'à ' + fx.accumule.max + ' fois).');
    if (fx.selon) {
      s = 'Si l\'adversaire est ' + NOMS_ETAT[fx.selon.etat] + ' (sans le consommer) : dégâts × ' + String(Math.round(fx.selon.mult * 10) / 10).replace('.', ',');
      if (fx.selon.etourdit) s += ' et étourdissement ' + sec(fx.selon.etourdit);
      if (fx.selon.soin) s += ' et ' + Math.round(fx.selon.soin * 100) + ' % des dégâts en vie';
      s += '.';
      if (fx.selon.sinon && fx.selon.sinon.pose) s += ' Sinon, pose ' + NOMS_ETAT[fx.selon.sinon.pose.etat] + ' pendant ' + sec(fx.selon.sinon.pose.duree) + '.';
      p.push(s);
    }
    if (fx.si) p.push(fx.si.etourdi ? 'Dégâts × ' + String(fx.si.mult).replace('.', ',') + ' si l\'adversaire est étourdi (en plus des ' + Math.round(R.SONNE * 100) + ' % de dégâts que subit déjà un adversaire étourdi : les deux se cumulent).' : 'Dégâts × ' + String(fx.si.mult).replace('.', ',') + ' si tu as réussi un coup critique dans les ' + sec(fx.si.crit) + ' qui précèdent.');
    if (fx.prolonge) p.push('Ne consomme rien : prolonge ' + fx.prolonge.etats.map(function (e) { return NOMS_ETAT[e]; }).join(' et ') + ' de ' + sec(fx.prolonge.plus) + ' et frappe × ' + String(fx.prolonge.mult).replace('.', ',') + ' s\'il y en a un.');
    if (fx.volMana) p.push('Vole ' + Math.round(fx.volMana * m) + ' mana à l\'adversaire.');
    if (fx.silence) p.push('Réduit l\'adversaire au silence ' + sec(fx.silence) + ' : plus de compétence pendant ce temps.');
    if (fx.purge) p.push('Retire les états et les malus que tu subis.');
    if (fx.riposte) p.push('Pendant ' + sec(fx.riposte.duree) + ', la prochaine attaque reçue est renvoyée à ' + pc(fx.riposte.coef) + (fx.riposte.rembourse ? ' et te rend ' + pc(fx.riposte.rembourse) + ' de ses dégâts en vie' : '') + '.');
    if (fx.critPret) p.push('Ton prochain coup critique dans les ' + sec(fx.critPret.duree) + ' inflige × ' + String(Math.round((1 + (fx.critPret.mult - 1) * mt) * 10) / 10).replace('.', ',') + (fx.critPret.mana ? ' et te rend ' + fx.critPret.mana + ' mana' : '') + '.');
    return p.join(' ');
  }


  // ---------- emblèmes : médaillon rond (fond selon la famille), bordure dorée, pictogramme, point d'état
  var FAMILLES = {
    attaque: { nom: 'Attaque', fond: '#7A1F1A', clair: '#A8342B' },
    magie: { nom: 'Magie', fond: '#1F4E8C', clair: '#3A78C4' },
    bonus: { nom: 'Bonus', fond: '#A87A12', clair: '#D9A236' },
    malus: { nom: 'Malus', fond: '#5B2E86', clair: '#8250B4' },
    defense: { nom: 'Défense', fond: '#56636F', clair: '#8696A4' },
    soin: { nom: 'Soin', fond: '#1F7A44', clair: '#38A866' }
  };
  var COUL_ETAT = { marque: '#E8B33A', gele: '#7FC4E8', brise: '#B8ADA0', enflamme: '#F0703C' };
  var IV = '#FFF3D0', EN = '#2B1D14';
  /* pictogrammes dessinés sur 24 × 24, en ivoire (détails en encre) */
  var PICTOS = {
    epee: '<path d="M12 2l2.2 2.4V15h-4.4V4.4z"/><rect x="6.5" y="15" width="11" height="2.2" rx="1"/><rect x="10.8" y="17.2" width="2.4" height="3.4"/><circle cx="12" cy="21.4" r="1.2"/>',
    hache: '<rect x="10.8" y="3" width="2.4" height="18.5" rx="1"/><path d="M13 4c5 0 8 3 7.4 8.6C17.5 11 15 10.4 13 10.2z"/><path d="M11 6.5c-2 0-3.5 1-4 2.5 1.2 0 2.7.2 4 .8z"/>',
    bouclier: '<path d="M12 2.5l8 3v6.2c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V5.5z"/><path d="M12 6v12M7.5 10.5h9" stroke="' + EN + '" stroke-width="1.6" fill="none"/>',
    fleche: '<path d="M4 20L17.5 6.5" stroke="' + IV + '" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M21.5 2.5l-1.9 6.1-4.2-4.2z"/><path d="M3 21l.6-4.6 2.2 2.2zM3 21l4.6-.6-2.2-2.2z"/>',
    flamme: '<path d="M12 2.5c.8 3.4 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2-4.6.2 1.6.9 2.4 1.6 2.8C9.5 8.2 10.6 5 12 2.5z"/><path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-1.8 1.6-2.6 2.8-4.2 1.2 1.6 2.8 2.4 2.8 4.2A2.8 2.8 0 0 1 12 21z" fill="' + EN + '" opacity=".35"/>',
    flocon: '<g stroke="' + IV + '" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4.2L12 6.5l2.5-2.3M9.5 19.8L12 17.5l2.5 2.3"/></g>',
    eclair: '<path d="M13.5 2L5.5 13.2h5.2L9.5 22l9-12.2H13z"/>',
    crane: '<path d="M12 2.5c-4.7 0-7.5 3-7.5 7 0 2.6 1.2 4.2 2.8 5.2V18h2v-1.6h1.4V18h2.6v-1.6H15V18h1.7v-3.3c1.6-1 2.8-2.6 2.8-5.2 0-4-2.8-7-7.5-7z"/><circle cx="8.8" cy="10.2" r="2" fill="' + EN + '"/><circle cx="15.2" cy="10.2" r="2" fill="' + EN + '"/><path d="M12 12.5l-1 2h2z" fill="' + EN + '"/>',
    note: '<path d="M9.5 4.5l9-2v11.8h-2.2V6.8l-4.6 1v9.5H9.5z"/><ellipse cx="7.5" cy="18" rx="3.2" ry="2.5"/><ellipse cx="16.5" cy="15.8" rx="3.2" ry="2.5"/>',
    cor: '<path d="M2.5 9.5h4l8-4.5v14l-8-4.5h-4z"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12" stroke="' + IV + '" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    croix: '<path d="M9.5 2.5h5v7h7v5h-7v7h-5v-7h-7v-5h7z"/>',
    main: '<path d="M8 21.5c-2-2-3.5-5-3.5-8V8.5a1.3 1.3 0 0 1 2.6 0V12h.4V5a1.3 1.3 0 0 1 2.6 0v6h.4V4a1.3 1.3 0 0 1 2.6 0v7h.4V6a1.3 1.3 0 0 1 2.6 0v8.5c0 3-1.2 5.3-3 6.5z"/>',
    oeil: '<path d="M1.8 12C4.5 7.2 8 5 12 5s7.5 2.2 10.2 7C19.5 16.8 16 19 12 19s-7.5-2.2-10.2-7z"/><circle cx="12" cy="12" r="4" fill="' + EN + '"/><circle cx="13.3" cy="10.8" r="1.3"/>',
    sablier: '<path d="M6 2.5h12v2.2c0 3-3 4.6-4.6 7.3 1.6 2.7 4.6 4.3 4.6 7.3v2.2H6v-2.2c0-3 3-4.6 4.6-7.3C9 9.3 6 7.7 6 4.7z"/><path d="M9 19.5h6c-.5-1.8-2-3-3-3.5-1 .5-2.5 1.7-3 3.5z" fill="' + EN + '" opacity=".4"/>',
    chaine: '<g fill="none" stroke="' + IV + '" stroke-width="2.6"><rect x="2.5" y="8" width="10" height="8" rx="4"/><rect x="11.5" y="8" width="10" height="8" rx="4"/></g>',
    goutte: '<path d="M12 2.5c3.4 4.6 6 7.8 6 11.2a6 6 0 0 1-12 0c0-3.4 2.6-6.6 6-11.2z"/><path d="M9 14a3 3 0 0 0 2.5 3" stroke="' + EN + '" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".5"/>',
    etoile: '<path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.7L12 17.5l-5.9 3.3 1.3-6.7L2.5 9.5l6.6-.8z"/>',
    double_lame: '<g stroke="' + IV + '" stroke-width="2.4" stroke-linecap="round"><path d="M5.5 18.5L17.5 3.5M18.5 18.5L6.5 3.5"/></g><path d="M3 16.5l4.5 4.5M21 16.5L16.5 21" stroke="' + IV + '" stroke-width="2" stroke-linecap="round"/>',
    poing: '<path d="M5 9a2 2 0 0 1 2-2h10a2.5 2.5 0 0 1 2.5 2.5V15a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z"/><path d="M9.5 7v5M13 7v5M16.5 7.5V12" stroke="' + EN + '" stroke-width="1.4" fill="none"/>',
    tour: '<path d="M5 21.5V10h2V6.5h2.5V9H11V6.5h2V9h1.5V6.5H17V10h2v11.5z"/><path d="M10 21.5v-4a2 2 0 0 1 4 0v4z" fill="' + EN + '"/>',
    lune: '<path d="M16.5 3.5A9 9 0 1 0 20.5 15 7.2 7.2 0 0 1 16.5 3.5z"/>',
    soleil: '<circle cx="12" cy="12" r="4.6"/><g stroke="' + IV + '" stroke-width="2.2" stroke-linecap="round"><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></g>',
    plume: '<path d="M20 3C10 3 5 8 5 15l-2.5 6 1.5.5L7 17c7 0 13-4 13-14z"/><path d="M5 20L14 9" stroke="' + EN + '" stroke-width="1.2" fill="none" opacity=".5"/>',
    masque: '<path d="M3.5 7.5c3 1.5 6 2 8.5 2s5.5-.5 8.5-2c.5 5-.5 9-3 11-2 1.5-3.5.7-5.5-1.5-2 2.2-3.5 3-5.5 1.5-2.5-2-3.5-6-3-11z"/><ellipse cx="8.2" cy="12" rx="2" ry="1.2" fill="' + EN + '"/><ellipse cx="15.8" cy="12" rx="2" ry="1.2" fill="' + EN + '"/>',
    dague: '<g transform="rotate(35 12 12)"><path d="M12 1.5l2.4 11H9.6z"/><rect x="7" y="12.5" width="10" height="2" rx="1"/><rect x="10.8" y="14.5" width="2.4" height="5.5" rx="1"/></g>',
    marteau: '<rect x="3.5" y="3.5" width="14" height="7.5" rx="1.5"/><rect x="9.8" y="10.5" width="3.4" height="11" rx="1"/><rect x="17.5" y="5" width="3" height="4.5" rx="1"/>',
    cible: '<g fill="none" stroke="' + IV + '" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/></g><circle cx="12" cy="12" r="1.8"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" stroke="' + IV + '" stroke-width="1.6"/>',
    fissure: '<path d="M13.5 2L9.5 9.5l4.5 2.2-4.5 5 3 1.8-2.5 4.5" stroke="' + IV + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M5 6.5l3 2M19 8l-3.5 1.5M17 17.5l-3-1" stroke="' + IV + '" stroke-width="1.6" stroke-linecap="round"/>',
    coeur: '<path d="M12 21C5 16 2.5 12.5 2.5 9a4.8 4.8 0 0 1 9.5-1.5A4.8 4.8 0 0 1 21.5 9c0 3.5-2.5 7-9.5 12z"/>',
    spirale: '<path d="M12 12.5a1.6 1.6 0 0 1 3 0 4 4 0 0 1-7.5 0 6.5 6.5 0 0 1 13 0 9 9 0 0 1-9 9" stroke="' + IV + '" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    eclat: '<path d="M12 1.5l2 7 7-2-5 5.5 5 5.5-7-2-2 7-2-7-7 2 5-5.5-5-5.5 7 2z"/>',
    interdit: '<g fill="none" stroke="' + IV + '" stroke-width="2.6"><circle cx="12" cy="12" r="8.5"/><path d="M6 18L18 6"/></g>',
    couronne: '<path d="M3 18.5L2.5 7l5 4.5L12 4l4.5 7.5 5-4.5L21 18.5z"/><rect x="3.5" y="19.5" width="17" height="2" rx="1"/>'
  };
  var SVGNS = 'http://www.w3.org/2000/svg', gid = 0;
  /** Éléments SVG à partir d'un fragment de balises (source interne, jamais du texte saisi). */
  function fragment(svg, html) { var t = document.createElementNS(SVGNS, 'svg'); t.innerHTML = html; while (t.firstChild) svg.appendChild(t.firstChild); }
  /** Emblème d'une compétence : SVG en ligne de côté `taille` px. */
  function embleme(id, taille) {
    var d = liste[id], f = FAMILLES[d ? d.famille : 'attaque'] || FAMILLES.attaque, t = Math.round(Number(taille) || 28), u = 'emb' + (++gid);
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('width', t); svg.setAttribute('height', t);
    svg.setAttribute('class', 'emb emb-' + (d ? d.famille : 'attaque')); svg.setAttribute('focusable', 'false');
    if (d) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', d.nom); } else svg.setAttribute('aria-hidden', 'true');
    svg.style.flexShrink = '0'; svg.style.display = 'block';
    var h = '<defs><radialGradient id="' + u + '" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="' + f.clair + '"/><stop offset="1" stop-color="' + f.fond + '"/></radialGradient></defs>' +
      '<circle cx="16" cy="16" r="15" fill="url(#' + u + ')" stroke="#D9A236" stroke-width="2"/><circle cx="16" cy="16" r="12.6" fill="none" stroke="#FFD469" stroke-opacity=".35" stroke-width=".8"/>' +
      '<g transform="translate(5.2 5.2) scale(.9)" fill="' + IV + '">' + (PICTOS[d && d.pict] || PICTOS.etoile) + '</g>';
    var pose = d && d.pose, cons = d && (d.consomme || d.selon || (d.prolonge && d.prolonge[0]));
    if (pose) h += '<circle cx="25.6" cy="25.6" r="5" fill="' + COUL_ETAT[pose] + '" stroke="#17121C" stroke-width="1.6"/>';
    else if (cons) h += '<circle cx="25.6" cy="25.6" r="4.6" fill="#17121C" fill-opacity=".55" stroke="' + COUL_ETAT[cons] + '" stroke-width="2.6"/>';
    fragment(svg, h);
    return svg;
  }
  /** Liens d'une compétence avec les autres de sa classe : ce qu'elle pose, ce qui le lit, ce qu'elle lit et qui le pose. */
  function liens(id) {
    var d = liste[id]; if (!d) return null;
    var cl = parClasse[d.cls] || [], o = { pose: d.pose, duree: d.fx.pose ? d.fx.pose.duree : (d.fx.selon && d.fx.selon.sinon ? d.fx.selon.sinon.pose.duree : null), consomme: d.consomme, selon: d.selon, prolonge: d.prolonge, lecteurs: [], poseurs: [] };
    function lit(x, e) { return x.consomme === e || x.selon === e || (x.prolonge && x.prolonge.indexOf(e) >= 0); }
    cl.forEach(function (x) {
      if (x === d) return;
      if (d.pose && lit(x, d.pose)) o.lecteurs.push(x.id);
      var lu = d.consomme || d.selon || (d.prolonge && d.prolonge[0]);
      if (d.consomme && x.pose === d.consomme) o.poseurs.push(x.id);
      else if (d.selon && x.pose === d.selon) o.poseurs.push(x.id);
      else if (d.prolonge && d.prolonge.indexOf(x.pose) >= 0) o.poseurs.push(x.id);
    });
    return o;
  }

  AG.competences = {
    liste: liste,
    FAMILLES: FAMILLES, PICTOS: PICTOS, COUL_ETAT: COUL_ETAT,
    embleme: embleme, liens: liens,
    famille: function (id) { return liste[id] ? liste[id].famille : null; },
    /** Essais : table des réglages par défaut (modifiable par les outils d'équilibrage). */
    _defauts: DEFAUTS,
    NIV_MAX: NIV_MAX,
    facteur: facteur,
    /** Les 12 compétences d'une classe dans l'ordre de déblocage (les 3 premières sont connues au départ, puis une par boss des étages 10 à 90). */
    deClasse: function (cls) { return (parClasse[cls] || []).slice(); },
    /** Phrase décrivant la compétence avec les valeurs du niveau (coût et recharge sont dans la définition). */
    description: function (id, niv) {
      var d = liste[id]; if (!d) return '';
      return decrire(d, niv);
    },
    /** Prix en pièces d'or pour passer de nivActuel à nivActuel + 1 (null au niveau maximum). */
    coutAmelioration: function (id, nivActuel) {
      var d = liste[id], n = Math.round(Number(nivActuel) || 1);
      if (!d || n >= NIV_MAX) return null;
      if (n < 1) n = 1;
      // jusqu'au niveau 10 : 80 × 1,6^(n-1) ; au-delà, +30 % par niveau à partir du prix du passage 10 -> 11 (5 500 or avant le facteur d'ordre)
      var brut = n <= NIV_BASE ? 80 * Math.pow(1.6, n - 1) : 80 * Math.pow(1.6, NIV_BASE - 1) * Math.pow(1.3, n - NIV_BASE);
      return Math.round(brut * (1 + 0.1 * (d.ordre - 1)) / 5) * 5;
    },
    /** Réglage auto raisonnable : les nb premières compétences de la classe (ordre de déblocage), priorités dans l'ordre de l'enchaînement. */
    configParDefaut: function (cls, nbEmplacements) {
      var l = (parClasse[cls] || []).filter(function (d) { return d.ordre <= 6; }), nb = U.borner(Math.round(Number(nbEmplacements) || 0), 0, 5), pr = PRIO_AUTO[cls] || [];
      var ov = DEFAUTS[cls] && DEFAUTS[cls][nb];
      var choix = ov && ov.every(function (id) { return liste[id]; }) ? ov.map(function (id) { return liste[id]; }) : l.slice(0, nb).sort(function (a, b) { return pr.indexOf(a.id) - pr.indexOf(b.id); });
      return choix.map(function (d, i) { return { id: d.id, niv: 1, mode: 'auto', prio: i + 1 }; });
    }
  };
})();
