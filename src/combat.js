/* Aguerri — moteur de combat (AG.combat). Fonction pure : ni DOM, ni horloge, ni Math.random.
 *
 * Principe des formules : tout ce qui est « quantité » (vie, dégâts, soins) est linéaire en caractéristiques ;
 * tout ce qui est « taux » (critique, esquive, cadence, résistance, mana, recharge) compare une caractéristique
 * au NIVEAU de l'adversaire (moyenne de ses six caractéristiques) par une courbe saturante q²/(q²+k).
 * Conséquence : les combats se ressemblent de 5 à 600 par caractéristique, sans plafond dur ni valeur négative.
 *
 * Événements (evts) — sens de `src` :
 *   attaque / competence : celui qui agit (deg = dégâts infligés à son adversaire) ;
 *   esquive : celui qui esquive (comp = compétence esquivée, s'il y en a une) ;
 *   etat : celui qui a posé l'état (l'état est sur son adversaire ; deg = brûlure d'Enflammé) ;
 *   fin_etat : celui qui avait posé l'état ; soin / bouclier / mecanique : le combattant concerné ;
 *   ko : celui qui tombe ; temps : le vainqueur au temps limite.
 * Champs facultatifs ajoutés au contrat : `duree` (secondes d'un état posé), `etourdit` (secondes).
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;

  var STATS = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];

  var CLASSES = {
    guerrier: { nom: 'Guerrier', stats: ['force', 'endurance'], style: 'Mêlée robuste : encaisse et use l\'adversaire.', degats: 'physique', verbe: 'frappe', coefDeg: 0.881, coefPv: 1.079, coefs: {3: [0.777, 1.142], 4: [0.844, 0.965], 5: [0.946, 1.063]} },
    assassin: { nom: 'Assassin', stats: ['force', 'reflexes'], style: 'Dégâts en rafale et esquive, mais fragile.', degats: 'physique', verbe: 'taillade', coefDeg: 1.094, coefPv: 0.946, coefs: {3: [1.122, 1.138], 4: [1.092, 1.009], 5: [1.058, 1.013]} },
    archer: { nom: 'Archer', stats: ['precision', 'reflexes'], style: 'Distance, coups critiques et attaques rapides.', degats: 'physique', verbe: 'tire', coefDeg: 1.102, coefPv: 0.913, coefs: {3: [1.281, 0.935], 4: [1.217, 1.045], 5: [1.496, 0.929]} },
    barde: { nom: 'Barde', stats: ['precision', 'memoire'], style: 'Bonus et malus : prépare les combos.', degats: 'magique', verbe: 'fait sonner une note', coefDeg: 1.101, coefPv: 1.077, coefs: {3: [0.978, 1.286], 4: [1.052, 1.071], 5: [0.897, 0.914]} },
    mage: { nom: 'Mage', stats: ['intelligence', 'memoire'], style: 'Gros sorts à long temps de recharge.', degats: 'magique', verbe: 'lance un trait', coefDeg: 1.012, coefPv: 1.012, coefs: {3: [0.988, 0.999], 4: [0.958, 0.876], 5: [0.888, 0.839]} },
    paladin: { nom: 'Paladin', stats: ['intelligence', 'endurance'], style: 'Soins et boucliers : combats longs.', degats: 'magique', verbe: 'abat son marteau', coefDeg: 0.924, coefPv: 0.921, coefs: {3: [0.840, 0.853], 4: [0.920, 0.893], 5: [0.980, 1.044]} }
  };

  /** Réglages du moteur (exposés pour les essais d'équilibrage). */
  var R = {
    TICK: 0.1, DUREE: 90, GCD: 0.5,
    PV_S: 26, PV_END: 30,                 // vie = 26 × total + 30 × endurance
    DEG_S: 1.6, DEG_STAT: 4, ATT: 0.4,    // puissance = 1,6 × total + 4 × force (ou intelligence) ; attaque de base = 40 % de la puissance
    SOIN: 1,                              // puissance des soins = puissance magique
    INTERVALLE: 2.7, VIT0: 0.8, VIT1: 0.6,
    CRIT_MAX: 0.65, CRIT_K: 1.6, CRIT_MULT: 2.0, LISSAGE: 1,         // LISSAGE : part du tirage lissé (0 à 1) pour critiques et esquives
    
    ESQ_MAX: 0.45, ESQ_K: 3.5, TOUCHER_W: 0.45,
    EFFLEURE: 0.5,                        // esquive partielle : part des dégâts qui passe malgré une esquive réussie (0 = esquive totale)
    RES_MAX: 0.32, RES_K: 1.5,
    MANA0: 60, MANA1: 80, MANA_DEPART: 0.5, REGEN0: 2.6, REGEN1: 5.4, CDR: 0.35,
    VAR: 0.18,
    NIV: 0.017,                           // niveau de compétence : toutes les valeurs de la compétence (dégâts, soins, boucliers, bonus, malus, taux) gagnent NIV par niveau ; les durées ne changent pas
    NIV_TAUX: 0.017,                      // idem pour les bonus et malus en % de dégâts, de vitesse ou de dégâts subis
    NIV_POINTS: 0.006,                    // critique, esquive et précision (points de chance) : progression plus lente, car leur effet est plus que proportionnel
    NIV_MAITRISE: 1,                      // maîtrise : la progression moyenne des compétences équipées est reportée sur la vie et les coups de base, pour que la montée de niveau ne déforme pas l'équilibre entre classes
    VOL_MANA: 1, SILENCE: 1,              // échelles du vol de mana et de la durée des silences (réglage fin)
    FORME: 0.06,                          // forme du jour : chaque combattant frappe de −6 % à +6 % plus fort, tiré au début du combat
    MARQUE_CRIT: 0.10, GELE_VIT: 0.25, BRISE_SUBIS: 0.12,
    SOUFFLE_SEUIL: 0.3,
    ANTISOIN: 0.6,                        // un combattant Enflammé reçoit 60 % de soins en moins
    SONNE: 0.3,                           // un adversaire étourdi subit 30 % de dégâts en plus
    ATTENTE_POSEUR: 4,                    // un consommateur en auto attend un poseur équipé qui sera prêt dans ce délai (s)
    AMORT_PART: 0.45, AMORT_FENETRE: 3,   // amortisseur : nul ne perd plus de 45 % de sa vie maximale en 3 s (le surplus est absorbé) ; garantit qu'aucun duel ne finit avant 6 s
    USURE_DEBUT: 40, USURE_DEGATS: 0.06, USURE_SOINS: 0.04   // épuisement : après 40 s, dégâts +6 % et soins −4 % par seconde, des deux côtés
  };

  var ETATS = {
    marque: { nom: 'Marqué', couleur: '#E8B33A', effet: 'Subit 10 points de coup critique en plus.' },
    gele: { nom: 'Gelé', couleur: '#7FC4E8', effet: 'Attaque 25 % moins vite.' },
    brise: { nom: 'Brisé', couleur: '#B8ADA0', effet: 'Subit 12 % de dégâts en plus.' },
    enflamme: { nom: 'Enflammé', couleur: '#F0703C', effet: 'Brûle chaque seconde et reçoit 60 % de soins en moins.' }
  };
  var NOMS_ETAT = ['marque', 'gele', 'brise', 'enflamme'];
  var IDX = { marque: 0, gele: 1, brise: 2, enflamme: 3 };

  // clés de modificateurs temporaires
  var K_DEG = 1, K_SUBIS = 2, K_VIT = 3, K_ESQ = 4, K_CRIT = 5, K_AVEUGLE = 6;
  var CLES = { degats: K_DEG, subis: K_SUBIS, vitesse: K_VIT, esquive: K_ESQ, critique: K_CRIT, aveugle: K_AVEUGLE };

  // ---------- lecture des entrées
  function lireStats(c) {
    var s = (c && c.stats) || {}, o = {}, i, v;
    for (i = 0; i < 6; i++) { v = Number(s[STATS[i]]); if (!isFinite(v)) v = 5; o[STATS[i]] = v < 1 ? 1 : v; }
    return o;
  }
  function somme(s) { return s.force + s.precision + s.intelligence + s.reflexes + s.endurance + s.memoire; }
  function lireEffets(c) {
    var o = {}, l = (c && c.effets) || [], i, v;
    for (i = 0; i < l.length; i++) { if (!l[i] || !l[i].id) continue; v = Number(l[i].val); if (!isFinite(v)) v = 0; o[l[i].id] = (o[l[i].id] || 0) + v; }
    return o;
  }
  function g2(q) { var x = q * q; return x / (x + 1); }
  /** Tirage « lissé » (critiques et esquives) : la chance monte à chaque échec depuis le dernier succès (P(n) = C × n), C étant choisi pour que la fréquence moyenne reste p.
   *  Même moyenne qu'un tirage indépendant, bien moins de séries extrêmes (R.LISSAGE = 0 : tirage indépendant). */
  var PRD = [];
  function prdC(p) {
    var k = Math.round(p * 200), pp = k / 200, lo = 0, hi = pp, c, e, pr, n, i;
    if (PRD[k] != null) return PRD[k];
    for (i = 0; i < 40; i++) {
      c = (lo + hi) / 2; pr = 1; e = 0;
      for (n = 1; n <= 400; n++) { e += pr; pr *= 1 - (c * n < 1 ? c * n : 1); if (pr <= 1e-12) break; }
      if (1 / e > pp) hi = c; else lo = c;
    }
    return (PRD[k] = (lo + hi) / 2);
  }
  /** Un tirage de probabilité p ; `pf` = { n } est le compteur d'échecs du flux (critiques d'un combattant, esquives d'un combattant). */
  function tirer(rnd, p, pf) {
    var x = rnd(), q;
    if (!(R.LISSAGE > 0)) return x < p;
    if (p <= 0) return false;
    if (p >= 0.995) { pf.n = 0; return true; }
    q = prdC(p) * (pf.n + 1); if (q > 1) q = 1;
    q = (1 - R.LISSAGE) * p + R.LISSAGE * q;
    if (x < q) { pf.n = 0; return true; }
    pf.n++; return false;
  }
  /** Facteur de niveau d'une compétence : quantités (dégâts, soins, boucliers) et taux (pourcentages de bonus, critique, esquive…). */
  function facteurNiv(niv) { niv = niv < 1 ? 1 : niv; return 1 + R.NIV * (niv - 1); }
  function facteurTaux(niv) { niv = niv < 1 ? 1 : niv; return 1 + R.NIV_TAUX * (niv - 1); }
  function facteurPoints(niv) { niv = niv < 1 ? 1 : niv; return 1 + R.NIV_POINTS * (niv - 1); }
  var POINTS = { esquive: 1, critique: 1, aveugle: 1 };
  /** Compétences équipées prises en compte (les cinq premières valides, sans doublon) : nombre et maîtrise = progression moyenne de leur niveau,
   *  reportée sur la vie et les coups de base pour que la montée de niveau ne déforme pas l'équilibre entre classes. */
  function equipement(c) {
    var liste = (AG.competences && AG.competences.liste) || {}, src = (c && c.competences) || [], vus = {}, n = 0, somme = 0, i, x, d;
    for (i = 0; i < src.length && n < 5; i++) {
      x = src[i]; d = x && liste[x.id]; if (!d || vus[d.id]) continue; vus[d.id] = 1; n++;
      somme += facteurNiv(Math.min(Math.max(Math.round(Number(x.niv) || 1), 1), d.nivMax || 20));
    }
    return { n: n, G: n ? 1 + (somme / n - 1) * R.NIV_MAITRISE : 1 };
  }
  function maitrise(c) { return equipement(c).G; }
  /** Coefficients de classe [dégâts, vie] selon le nombre de compétences équipées (réglage fin par simulation : tests/equilibre3). */
  function coefsClasse(cls, n) {
    var t = cls.coefs && cls.coefs[n < 3 ? 3 : n > 5 ? 5 : n];
    return t ? t : [cls.coefDeg || 1, cls.coefPv || 1];
  }
  function estMannequin(c) { return !!(c && c.mecanique && c.mecanique.type === 'mannequin'); }
  function fmt(n) { return U.fmt(n); }
  function sec(n) { return (Math.round(n * 10) % 10 === 0 ? String(Math.round(n)) : U.dec(n, 1)) + ' s'; }
  function pct(x) { return Math.round(Math.abs(x) * 100) + ' %'; }
  function degTxt(n) { return fmt(n) + (n > 1 ? ' dégâts' : ' dégât'); }

  /** Chance d'esquive d'un défenseur (réflexes) face à un attaquant (précision, niveau). */
  function chanceEsquive(reflexes, precisionAtt, niveauAtt) {
    var ref = R.TOUCHER_W * precisionAtt + (1 - R.TOUCHER_W) * niveauAtt, r = reflexes / ref, x = r * Math.sqrt(r);
    return R.ESQ_MAX * x / (x + R.ESQ_K);
  }

  /** Valeurs dérivées d'un combattant face à un adversaire (par défaut : un adversaire de même niveau, toutes caractéristiques égales). */
  function fiche(c, adv) {
    var eq = equipement(c), G = eq.G, s = lireStats(c), S = somme(s), N = S / 6, e = lireEffets(c), mods = (c && c.mods) || {};
    var sa = adv ? lireStats(adv) : null, Na = sa ? somme(sa) / 6 : N;
    var cls = CLASSES[c && c.cls] || CLASSES.guerrier, cf = coefsClasse(cls, eq.n);
    var qP = s.precision / Na, qE = s.endurance / Na, gM = g2(s.memoire / Na);
    var physique = R.DEG_S * S + R.DEG_STAT * s.force, magie = R.DEG_S * S + R.DEG_STAT * s.intelligence;
    var vit = (R.VIT0 + R.VIT1 * g2(s.reflexes / Na)) * (1 + Math.max(0, e.hate || 0));
    var esq = chanceEsquive(s.reflexes, sa ? sa.precision : Na, Na) + (e.esquive_plus || 0);
    var touche = 1 - chanceEsquive(sa ? sa.reflexes : Na, s.precision, N);
    var rech = (1 - R.CDR * gM) * (1 - U.borner(e.recharge_moins || 0, 0, 0.6));
    return {
      niveau: N, total: S, typeDegats: cls.degats,
      maitrise: G,
      pvMax: Math.max(1, Math.round((R.PV_S * S + R.PV_END * s.endurance) * cf[1] * (mods.pv > 0 ? mods.pv : 1) * G)),
      manaMax: Math.round(R.MANA0 + R.MANA1 * gM + Math.max(0, e.mana_plus || 0)),
      regenMana: R.REGEN0 + R.REGEN1 * gM,
      intervalleAttaque: R.INTERVALLE / vit,
      degatsBase: R.ATT * (cls.degats === 'magique' ? magie : physique) * cf[0] * (mods.degats > 0 ? mods.degats : 1),   // base des compétences (sans maîtrise : elles ont leur propre niveau)
      degatsAttaque: R.ATT * (cls.degats === 'magique' ? magie : physique) * cf[0] * (mods.degats > 0 ? mods.degats : 1) * G,
      physique: physique, magie: magie, soin: R.SOIN * magie,
      critique: U.borner(R.CRIT_MAX * qP * qP / (qP * qP + R.CRIT_K) + (e.critique_plus || 0), 0, 1),
      multCritique: R.CRIT_MULT,
      esquive: U.borner(esq, 0, 0.85),
      toucher: U.borner(touche, 0.15, 1),
      resistance: R.RES_MAX * qE / (qE + R.RES_K),
      recharge: Math.max(0.3, rech)
    };
  }

  // ---------- combattant en cours de combat
  function calquer(c, adv) {
    var n = somme(lireStats(adv)) / 6, o = {}, k;
    for (k in c) o[k] = c[k];
    o.stats = { force: n, precision: n, intelligence: n, reflexes: n, endurance: n, memoire: n };
    return o;
  }
  function creer(c, adv, cote) {
    var f = fiche(c, adv), e = lireEffets(c), liste = (AG.competences && AG.competences.liste) || {}, src = (c && c.competences) || [];
    var o = {
      cote: cote, nom: (c && c.nom) || (cote === 'a' ? 'Le premier combattant' : 'Le second combattant'), verbe: (CLASSES[c && c.cls] || CLASSES.guerrier).verbe,
      f: f, e: e, pvMax: f.pvMax, pv: f.pvMax, manaMax: f.manaMax, mana: Math.round(f.manaMax * R.MANA_DEPART), regen: f.regenMana * R.TICK, rech: f.recharge,
      esq: f.esquive, crit: f.critique, res: f.resistance,
      bouclier: 0, bouclierFin: 0, casse: false,
      et: [0, 0, 0, 0], brul: 0, brulT: 0, etatT: -1, etourdiT: -1,
      etourdi: 0, silence: 0, gcd: 0, proch: 0, attaque: true,
      buffs: [], timers: [], autos: [], incants: [], recus: [], amorti: false, noteAmorti: -99, critT: -99, pcrit: null, rip: null,
      eEtat: [e.degats_marque || 0, e.degats_gele || 0, e.degats_brise || 0, e.degats_enflamme || 0],
      aEtat: !!(e.degats_marque || e.degats_gele || e.degats_brise || e.degats_enflamme),
      gratuit: e.premiere_gratuite != null, souffle: e.second_souffle > 0 ? e.second_souffle : 0, ouverture: e.ouverture > 0 ? e.ouverture : 0,
      volVie: e.vol_vie > 0 ? e.vol_vie : 0, epines: e.epines > 0 ? e.epines : 0, regenPv: e.regen_pv > 0 ? e.regen_pv : 0, regenCumul: 0,
      degats: 0, soins: 0, fEsq: { n: 0 }, fCrit: { n: 0 },
      multDeg: 1, multVit: 1, garde: 1, peau: 1, esqMeca: 0, rage: 0, enrage: false,
      meca: (c && c.mecanique && c.mecanique.type) ? c.mecanique : null, ms: null
    };
    // vie de départ entamée (part de 0 à 1) : la descente dans les Profondeurs garde les blessures d'un combat à l'autre
    if (c && c.pvDebut > 0 && c.pvDebut < 1) o.pv = Math.max(1, Math.round(c.pvDebut * o.pvMax));
    o.pvDebut = o.pv;
    if (e.bouclier_initial > 0) o.bouclier = Math.round(e.bouclier_initial * o.pvMax);
    var i, x, d, k, vus = {};
    for (i = 0; i < src.length && (o.timers.length + o.autos.length) < 5; i++) {
      x = src[i]; d = x && liste[x.id]; if (!d || vus[d.id]) continue; vus[d.id] = 1;
      k = { def: d, niv: U.borner(Math.round(Number(x.niv) || 1), 1, d.nivMax || 10), timer: x.mode === 'timer', prio: Number(x.prio) > 0 ? Number(x.prio) : 99, rangOrdre: i,
        cond: k_cond(x.cond), dern: -99, prochain: Math.max(0, Number(x.debut) || 0), intervalle: Math.max(0, Number(x.intervalle) || 0), pret: 0, pile: 0 };
      (k.timer ? o.timers : o.autos).push(k);
    }
    o.autos.sort(function (p, q) { return p.prio - q.prio || p.rangOrdre - q.rangOrdre; });
    if (o.meca) initMeca(o, o.meca);
    return o;
  }
  /** Condition d'une compétence en mode automatique : { t, v }. t = 'etat' (adversaire dans l'état v), 'pv' (ma vie sous la part v), 'advpv' (sa vie sous la part v),
   *  'incante' (il incante ou prépare un coup ou un soin), 'etourdi' (il est étourdi), 'apres' (v = id d'une autre compétence équipée : ne part qu'après elle), 'vide' (autorise un consommateur à partir sans état). */
  var CONDITIONS = ['etat', 'pv', 'advpv', 'incante', 'etourdi', 'apres', 'vide'];
  function k_cond(c) {
    if (!c || CONDITIONS.indexOf(c.t) < 0) return null;
    if (c.t === 'etat') return IDX[c.v] != null ? { t: 'etat', v: c.v } : null;
    if (c.t === 'pv' || c.t === 'advpv') { var v = Number(c.v); return v > 0 && v <= 1 ? { t: c.t, v: v } : null; }
    if (c.t === 'apres') return c.v ? { t: 'apres', v: String(c.v) } : null;
    return { t: c.t, v: null };
  }
  /** Un poseur de l'état est-il équipé et disponible dans les R.ATTENTE_POSEUR secondes qui viennent ? */
  function poseurProche(f, etat, t, sauf) {
    var l = f.timers.concat(f.autos), i, p, pret;
    for (i = 0; i < l.length; i++) {
      p = l[i]; if (p === sauf || p.def.pose !== etat) continue;
      pret = p.timer ? Math.max(p.pret, p.prochain) : p.pret;
      if (pret - t > R.ATTENTE_POSEUR) continue;
      if (!p.timer && p.cond && !condOk(f, null, p, t, true)) continue;
      if (f.mana + f.regen * 10 * Math.max(0, pret - t) < p.def.mana && !f.gratuit) continue;
      return true;
    }
    return false;
  }
  /** Une compétence qui étourdit est-elle équipée et prête dans les R.ATTENTE_POSEUR secondes ? */
  function etourdisseurProche(f, t, sauf) {
    var l = f.timers.concat(f.autos), i, p, pret, fx;
    for (i = 0; i < l.length; i++) {
      p = l[i]; if (p === sauf) continue; fx = p.def.fx;
      if (!(fx.etourdit || (fx.selon && fx.selon.etourdit))) continue;
      pret = p.timer ? Math.max(p.pret, p.prochain) : p.pret;
      if (pret - t > R.ATTENTE_POSEUR) continue;
      if (f.mana + f.regen * 10 * Math.max(0, pret - t) < p.def.mana && !f.gratuit) continue;
      return true;
    }
    return false;
  }
  function incante(adv, t) {
    if (adv.incants.length) return true;
    return !!(adv.ms && adv.ms.actif && adv.meca && (adv.meca.type === 'soin_canalise' || adv.meca.type === 'coup_charge'));
  }
  /** Une compétence en mode automatique peut-elle partir ? (condition réglée par le joueur, puis règle « pas à vide »). */
  function condOk(f, adv, k, t, sansImplicite) {
    var c = k.cond, d = k.def, l, i, o;
    if (c) {
      switch (c.t) {
        case 'etat': if (adv && !(adv.et[IDX[c.v]] > t)) return false; break;
        case 'pv': if (!(f.pv < c.v * f.pvMax)) return false; break;
        case 'advpv': if (adv && !(adv.pv < c.v * adv.pvMax)) return false; break;
        case 'incante': if (adv && !incante(adv, t)) return false; break;
        case 'etourdi': if (adv && !(t < adv.etourdi)) return false; break;
        case 'apres':
          l = f.timers.concat(f.autos); o = null;
          for (i = 0; i < l.length; i++) if (l[i].def.id === c.v) o = l[i];
          if (o && !(o.dern > k.dern)) return false;
          break;
      }
    }
    if (!sansImplicite && adv && d.consomme && !(c && c.t === 'vide') && !(adv.et[IDX[d.consomme]] > t) && poseurProche(f, d.consomme, t, k)) return false;
    if (!sansImplicite && adv && d.fx && d.fx.si && d.fx.si.etourdi && !(c && (c.t === 'vide' || c.t === 'etourdi')) && !(t < adv.etourdi) && etourdisseurProche(f, t, k)) return false;
    return true;
  }
  function initMeca(f, m) {
    f.ms = { prochain: m.intervalle > 0 ? m.intervalle : 10, actif: false, fin: 0, debut: 0, cumul: 0, palier: 0 };
    switch (m.type) {
      case 'rage': f.rage = m.seuil > 0 ? m.seuil : 0.3; break;
      case 'esquive': f.esqMeca = m.val > 0 ? m.val : 0.3; break;
      case 'peau_de_pierre': f.peau = 1 - U.borner(m.reduc > 0 ? m.reduc : 0.5, 0, 0.9); break;
      case 'mannequin': f.attaque = false; break;
    }
  }

  // ---------- journal
  function noter(E, f, type, txt, o) {
    var A = E.A, B = E.B, e = { t: E.t, src: f.cote, type: type }, k;
    if (o) for (k in o) if (o[k] != null) e[k] = o[k];
    e.pv = { a: A.pv > 0 ? A.pv : 0, b: B.pv > 0 ? B.pv : 0 };
    e.bouclier = { a: A.bouclier, b: B.bouclier };
    e.mana = { a: Math.round(A.mana), b: Math.round(B.mana) };
    e.txt = txt;
    E.evts.push(e);
  }

  // ---------- briques
  function modif(f, cle, t) {
    var b = f.buffs, v = 0, i;
    for (i = 0; i < b.length; i++) if (b[i].c === cle && b[i].fin > t) v += b[i].v;
    return v;
  }
  function ajouterBuff(f, id, cle, v, fin) {
    var b = f.buffs, i;
    for (i = 0; i < b.length; i++) if (b[i].id === id && b[i].c === cle) { b[i].v = v; b[i].fin = fin; return; }
    b.push({ id: id, c: cle, v: v, fin: fin });
  }
  function sousEtat(f, t) { var e = f.et; return e[0] > t || e[1] > t || e[2] > t || e[3] > t; }
  var T_NOW = 0;   // instant du tick en cours (lu par soigner pour l'effet de l'état Enflammé et par blesser pour l'amortisseur)
  /** Facteurs d'épuisement à l'instant t : [dégâts, soins]. Identiques pour les deux combattants. */
  var USURE_ON = true;   // faux contre le mannequin (essais)
  function usureDeg(t) { return USURE_ON && t > R.USURE_DEBUT ? 1 + R.USURE_DEGATS * (t - R.USURE_DEBUT) : 1; }
  function usureSoin(t) { var x = USURE_ON && t > R.USURE_DEBUT ? 1 - R.USURE_SOINS * (t - R.USURE_DEBUT) : 1; return x < 0.05 ? 0.05 : x; }
  function soigner(f, v) {
    if (f.et[3] > T_NOW) v *= 1 - R.ANTISOIN;
    v *= usureSoin(T_NOW);
    var r = Math.round(v), m = f.pvMax - f.pv;
    if (r > m) r = m; if (r < 0) r = 0;
    f.pv += r; f.soins += r; return r;
  }
  /** Inflige d de dégâts à cib (le bouclier d'abord) ; renvoie les dégâts réellement encaissés. Amortisseur : sur R.AMORT_FENETRE secondes glissantes, la vie perdue ne dépasse pas R.AMORT_PART de la vie maximale. */
  function blesser(cib, d) {
    var abs = 0, i, tot, perm, l = cib.recus, t = T_NOW;
    if (cib.bouclier > 0) {
      abs = d < cib.bouclier ? d : cib.bouclier;
      cib.bouclier -= abs; d -= abs;
      if (cib.bouclier === 0) { cib.casse = true; cib.bouclierFin = 0; }
    }
    if (d > 0 && R.AMORT_PART > 0) {
      tot = 0;
      for (i = l.length - 2; i >= 0; i -= 2) { if (l[i] <= t - R.AMORT_FENETRE + 1e-9) { l.splice(0, i + 2); break; } }
      for (i = 1; i < l.length; i += 2) tot += l[i];
      perm = R.AMORT_PART * cib.pvMax - tot; if (perm < 0) perm = 0;
      if (d > perm) { d = Math.floor(perm); cib.amorti = true; }
      if (d > 0) l.push(t, d);
    }
    cib.pv -= d;
    return abs + d;
  }
  /** Multiplicateur de dégâts côté cible (résistance, garde, états, protections). */
  function encaisse(cib, t) {
    var m = (1 - cib.res) * cib.garde, s = 1 + modif(cib, K_SUBIS, t);
    if (s < 0.1) s = 0.1;
    m *= s;
    if (cib.et[2] > t) m *= 1 + R.BRISE_SUBIS;
    if (t < cib.etourdi) m *= 1 + R.SONNE;
    return m;
  }
  /** Un coup : renvoie les dégâts infligés (0 si esquivé) ; E.crit dit s'il est critique. */
  function frapper(E, src, cib, base, esquivable, deBase) {
    var rnd = E.rnd, t = E.t, pe, pc, m, d, i, cs, graze = false;
    E.crit = false; E.effleure = false;
    if (esquivable) {
      pe = 0;
      if (t >= cib.etourdi) {
        pe = cib.esq + modif(cib, K_ESQ, t) + modif(src, K_AVEUGLE, t);
        if (cib.esqMeca > 0 && !sousEtat(cib, t)) pe += cib.esqMeca;
        if (pe > 0.85) pe = 0.85;
      }
      cs = E.cs[src.cote]; cs.tent++; cs.esqAtt += pe;
      if (tirer(rnd, pe, cib.fEsq)) { cs.esq++; if (!(R.EFFLEURE > 0)) return 0; graze = true; E.effleure = true; }
    }
    pc = src.crit + modif(src, K_CRIT, t); if (cib.et[0] > t) pc += R.MARQUE_CRIT;
    if (pc > 1) pc = 1;
    cs = E.cs[src.cote]; cs.coups++; if (!graze) cs.critAtt += pc;
    m = base * (1 + R.VAR * (2 * rnd() - 1));
    if (graze) m *= R.EFFLEURE;
    else if (tirer(rnd, pc, src.fCrit)) {
      cs.crits++;
      m *= R.CRIT_MULT; E.crit = true; src.critT = t;
      if (src.pcrit) {
        if (src.pcrit.fin > t) {
          m *= src.pcrit.mult;
          if (src.pcrit.mana) { src.mana += src.pcrit.mana; if (src.mana > src.manaMax) src.mana = src.manaMax; }
          if (E.j) noter(E, src, 'mecanique', 'Le coup critique de ' + src.nom + ' est amplifié (×' + U.dec(src.pcrit.mult, 1).replace(/,0$/, '') + ').', { comp: src.pcrit.id, amplifie: src.pcrit.mult });
        }
        src.pcrit = null;
      }
    }
    m *= (1 + modif(src, K_DEG, t)) * src.multDeg * usureDeg(t);
    if (src.aEtat) for (i = 0; i < 4; i++) if (src.eEtat[i] && cib.et[i] > t) m *= 1 + src.eEtat[i];
    if (src.ouverture > 0) { m *= src.ouverture; src.ouverture = 0; }
    m *= encaisse(cib, t);
    if (deBase && cib.peau !== 1) m *= cib.peau;
    d = Math.round(m); if (d < 1) d = 1;
    d = blesser(cib, d); if (d < 1) d = 1;
    src.degats += d;
    return d;
  }
  function ko(E, f) {
    f.pv = 0; E.fin = 'ko'; E.perdant = f;
    if (E.j) noter(E, f, 'ko', f.nom + ' est hors de combat.');
  }
  /** Contrôles après une perte de vie : second souffle, rage. */
  function controles(E, f) {
    var r;
    if (f.souffle > 0 && f.pv < R.SOUFFLE_SEUIL * f.pvMax) {
      r = soigner(f, f.souffle * f.pvMax); f.souffle = 0;
      if (E.j) noter(E, f, 'soin', 'Second souffle : ' + f.nom + ' récupère ' + fmt(r) + ' points de vie.', { soin: r });
    }
    if (f.rage > 0 && !f.enrage && f.pv < f.rage * f.pvMax) {
      f.enrage = true; f.multDeg *= 1 + (f.meca.degats > 0 ? f.meca.degats : 0.4); f.multVit *= 1 + (f.meca.vitesse > 0 ? f.meca.vitesse : 0.3);
      if (E.j) noter(E, f, 'mecanique', f.nom + ' entre en rage.');
    }
  }
  /** Suites d'un coup direct : bouclier brisé, KO, épines, seuils. */
  function signalerAmorti(E, f) {
    if (!f.amorti) return;
    f.amorti = false;
    if (E.j && E.t - f.noteAmorti >= R.AMORT_FENETRE) {
      f.noteAmorti = E.t;
      noter(E, f, 'mecanique', 'Amortisseur : ' + f.nom + ' ne peut pas perdre plus de ' + pct(R.AMORT_PART) + ' de sa vie maximale en ' + sec(R.AMORT_FENETRE) + ', le surplus du coup est absorbé.', { amorti: true });
    }
  }
  function suites(E, src, cib, d, direct) {
    var r;
    signalerAmorti(E, cib); signalerAmorti(E, src);
    if (cib.casse) { cib.casse = false; if (E.j && cib.pv > 0) noter(E, cib, 'bouclier', 'Le bouclier de ' + cib.nom + ' se brise.'); }
    if (cib.pv <= 0) { ko(E, cib); return; }
    if (direct && d > 0 && cib.epines > 0) {
      r = Math.round(d * cib.epines); if (r < 1) r = 1;
      r = blesser(src, r); cib.degats += r;
      if (E.j) noter(E, cib, 'attaque', 'Épines de ' + cib.nom + ' : ' + degTxt(r) + ' renvoyés.', { deg: r });
      if (src.casse) { src.casse = false; if (E.j && src.pv > 0) noter(E, src, 'bouclier', 'Le bouclier de ' + src.nom + ' se brise.'); }
      if (src.pv <= 0) { ko(E, src); return; }
      controles(E, src);
    }
    if (direct && d > 0 && cib.rip && !E.fin) {
      if (cib.rip.fin > E.t) {
        r = Math.round(d * cib.rip.coef); if (r < 1) r = 1;
        var rb = cib.rip.rembourse > 0 ? soigner(cib, d * cib.rip.rembourse) : 0, ripId = cib.rip.id;
        cib.rip = null;
        r = blesser(src, r); cib.degats += r;
        if (E.j) noter(E, cib, 'mecanique', 'Riposte préparée : ' + cib.nom + ' renvoie l\'attaque, ' + degTxt(r) + (rb > 0 ? ', +' + fmt(rb) + ' points de vie' : '') + '.', { comp: ripId, deg: r, soin: rb || null, renvoi: true });
        if (src.casse) { src.casse = false; if (E.j && src.pv > 0) noter(E, src, 'bouclier', 'Le bouclier de ' + src.nom + ' se brise.'); }
        if (src.pv <= 0) { ko(E, src); return; }
        controles(E, src);
      } else cib.rip = null;
    }
    controles(E, cib);
  }
  function etourdir(cib, t, d) {
    var fin = t + d;
    if (fin > cib.etourdi) cib.etourdi = fin;
    if (cib.proch < fin) cib.proch = fin;
    cib.etourdiT = t;
  }
  function poserEtat(src, cib, p, m, t) {
    var i = IDX[p.etat], b;
    cib.et[i] = t + p.duree; cib.etatT = t;
    if (i === 3) {
      b = src.f.degatsBase * (p.brulure || 0.25) * m * (1 + modif(src, K_DEG, t)) * src.multDeg;
      if (!(cib.brulT > t) || b > cib.brul) cib.brul = b;
      if (!(cib.brulT > t)) cib.brulT = t + 1;
    }
  }
  function txtMods(o, m, mp) {
    var p = [];
    if (o.degats) p.push('dégâts ' + (o.degats > 0 ? '+' : '−') + pct(o.degats * m));
    if (o.vitesse) p.push('vitesse d\'attaque ' + (o.vitesse > 0 ? '+' : '−') + pct(o.vitesse * m));
    if (o.esquive) p.push('esquive +' + pct(o.esquive * mp));
    if (o.critique) p.push('critique +' + pct(o.critique * mp));
    if (o.subis) p.push('dégâts subis −' + pct(o.subis * m));
    if (o.aveugle) p.push('précision −' + pct(o.aveugle * mp));
    return p.join(', ') + ' pendant ' + sec(o.duree);
  }
  function appliquerMods(f, id, o, m, mp, t) {
    var k, v;
    for (k in o) { if (k === 'duree' || !CLES[k]) continue; v = o[k] * (POINTS[k] ? mp : m); if (k === 'subis' && v < -0.8) v = -0.8; ajouterBuff(f, id, CLES[k], v, t + o.duree); }
  }

  // ---------- compétences
  function purger(f, t) {
    var n = 0, i, b = f.buffs, x;
    for (i = 0; i < 4; i++) if (f.et[i] > t) { n++; f.et[i] = 0; }
    f.brul = 0; f.brulT = 0;
    for (i = b.length - 1; i >= 0; i--) { x = b[i]; if (b[i].fin > t && (((x.c === K_DEG || x.c === K_VIT || x.c === K_ESQ) && x.v < 0) || (x.c === K_AVEUGLE && x.v > 0))) { b.splice(i, 1); n++; } }
    if (f.silence > t) { f.silence = 0; n++; }
    return n;
  }
  /** Chaque lancer fait grandir les compétences « cumulatives » équipées (sauf celle qui part). */
  function empiler(src, k) {
    var l = src.timers.concat(src.autos), i, x;
    for (i = 0; i < l.length; i++) { x = l[i]; if (x !== k && x.def.fx && x.def.fx.accumule && x.pile < x.def.fx.accumule.max) x.pile++; }
  }
  function lancer(E, src, cib, k, suite) {
    var d = k.def, fx = d.fx || {}, t = E.t, m = facteurNiv(k.niv), mt = facteurTaux(k.niv), mp = facteurPoints(k.niv), j = E.j;
    var deg = 0, crit = false, conso = null, ie = -1, soin = 0, parts = j ? [] : null, i, n, r, base, mult, x, etatPose = null, duree = null, stun = null;
    var graz = 0, prolonge = null, vole = 0, sil = 0, purge = 0, sacrifice = 0, fenetre = false, pile = 0, selonOn = false;
    if (!suite) {
      if (src.gratuit) src.gratuit = false; else src.mana -= d.mana;
      k.pret = t + d.recharge * src.rech; src.gcd = t + R.GCD; k.dern = t;
      if (k.timer) { if (k.intervalle > 0) { do { k.prochain += k.intervalle; } while (k.prochain <= t + 1e-9); } else k.prochain = t; }
      empiler(src, k);
      if (fx.incant) {
        src.incants.push({ k: k, debut: t, fin: t + fx.incant });
        if (j) noter(E, src, 'mecanique', src.nom + ' incante ' + d.nom + ' (' + sec(fx.incant) + ').', { comp: d.id, incant: fx.incant });
        return;
      }
    }
    if (fx.sacrifice) {
      x = Math.round(src.pvMax * fx.sacrifice); if (x >= src.pv) x = src.pv - 1; if (x < 0) x = 0;
      src.pv -= x; sacrifice = x; if (j) parts.push('sacrifie ' + fmt(x) + ' points de vie');
    }
    if (fx.deg) {
      mult = fx.deg * m;
      if (fx.accumule) { pile = k.pile || 0; if (pile) mult *= 1 + fx.accumule.par * mt * pile; }
      if (fx.conso) { ie = IDX[fx.conso.etat]; if (cib.et[ie] > t) { conso = fx.conso; mult *= conso.mult; } }
      if (fx.selon && cib.et[IDX[fx.selon.etat]] > t) { selonOn = true; mult *= fx.selon.mult; }
      if (fx.si && ((fx.si.crit && t - src.critT <= fx.si.crit) || (fx.si.etourdi && t < cib.etourdi))) { fenetre = true; mult *= fx.si.mult; }
      if (fx.prolonge) {
        for (i = 0; i < fx.prolonge.etats.length; i++) { x = IDX[fx.prolonge.etats[i]]; if (cib.et[x] > t) { cib.et[x] += fx.prolonge.plus; prolonge = fx.prolonge.etats[i]; } }
        if (prolonge) mult *= fx.prolonge.mult || 1;
      }
      if (fx.exec && cib.pv < fx.exec.seuil * cib.pvMax) mult *= fx.exec.mult;
      base = src.f.degatsBase * mult; n = fx.coups || 1; x = 0;
      for (i = 0; i < n; i++) { r = frapper(E, src, cib, base, !fx.sur, false); if (r > 0) { deg += r; x++; if (E.crit) crit = true; if (E.effleure) graz++; } }
      if (!x) {
        if (j) noter(E, cib, 'esquive', cib.nom + ' esquive ' + d.nom + '.', { comp: d.id });
        if (fx.accumule) k.pile = 0;
        return;
      }
      if (conso) {
        cib.et[ie] = 0; if (ie === 3) { cib.brul = 0; cib.brulT = 0; }
        if (conso.soin) soin += soigner(src, deg * conso.soin);
        if (conso.mana) { src.mana += conso.mana; if (src.mana > src.manaMax) src.mana = src.manaMax; if (j) parts.push('+' + conso.mana + ' mana'); }
      }
      if (selonOn && fx.selon.soin) soin += soigner(src, deg * fx.selon.soin);
      if (j) {
        if (graz) parts.push(graz > 1 ? graz + ' coups effleurés (esquive partielle)' : 'coup effleuré (esquive partielle)');
        if (pile) parts.push('cumul ×' + U.dec(1 + fx.accumule.par * mt * pile, 2));
        if (fenetre) parts.push(fx.si.etourdi ? 'adversaire étourdi' : 'dans la fenêtre du critique');
        if (selonOn) parts.push(ETATS[fx.selon.etat].nom + ' présent');
        if (prolonge) parts.push('prolonge ' + fx.prolonge.etats.filter(function (e2) { return cib.et[IDX[e2]] > t; }).map(function (e2) { return ETATS[e2].nom; }).join(' et ') + ' de ' + sec(fx.prolonge.plus));
      }
    }
    if (fx.accumule) k.pile = 0;
    if (fx.pose) { poserEtat(src, cib, fx.pose, m, t); etatPose = fx.pose.etat; duree = fx.pose.duree; if (j) parts.push(ETATS[etatPose].nom + ' ' + sec(duree)); }
    if (fx.selon && fx.selon.sinon && !selonOn && fx.selon.sinon.pose) { poserEtat(src, cib, fx.selon.sinon.pose, m, t); etatPose = fx.selon.sinon.pose.etat; duree = fx.selon.sinon.pose.duree; if (j) parts.push(ETATS[etatPose].nom + ' ' + sec(duree)); }
    if (fx.etourdit) { etourdir(cib, t, fx.etourdit); stun = fx.etourdit; if (j) parts.push('étourdissement ' + sec(stun)); }
    if (selonOn && fx.selon.etourdit) { etourdir(cib, t, fx.selon.etourdit); stun = fx.selon.etourdit; if (j) parts.push('étourdissement ' + sec(stun)); }
    if (fx.malus) { appliquerMods(cib, d.id, fx.malus, mt, mp, t); if (j) parts.push('adversaire : ' + txtMods(fx.malus, mt, mp)); }
    if (fx.silence) { sil = fx.silence * R.SILENCE; if (cib.silence < t + sil) cib.silence = t + sil; if (j) parts.push('silence ' + sec(sil)); }
    if (fx.volMana) {
      vole = Math.min(cib.mana, fx.volMana * m * R.VOL_MANA); cib.mana -= vole; src.mana += vole; if (src.mana > src.manaMax) src.mana = src.manaMax;
      vole = Math.round(vole); if (j) parts.push('vole ' + vole + ' mana');
    }
    if (fx.purge) { purge = purger(src, t); if (j) parts.push(purge ? 'se purifie de ' + purge + (purge > 1 ? ' effets' : ' effet') : 'rien à purifier'); }
    if (fx.soin) soin += soigner(src, src.f.soin * fx.soin * m);
    if (fx.soinPv) soin += soigner(src, src.pvMax / src.f.maitrise * fx.soinPv * m);
    if (soin > 0 && j) parts.push('+' + fmt(soin) + ' points de vie');
    if (fx.bouclier) {
      x = Math.round((fx.bouclier.pv ? src.pvMax / src.f.maitrise * fx.bouclier.pv : src.f.soin * fx.bouclier.soin) * m * usureSoin(t));
      if (x > src.bouclier) src.bouclier = x;
      src.bouclierFin = t + fx.bouclier.duree; src.casse = false;
      if (j) parts.push('bouclier de ' + fmt(x) + ' pendant ' + sec(fx.bouclier.duree));
    }
    if (fx.bonus) { appliquerMods(src, d.id, fx.bonus, mt, mp, t); if (j) parts.push(txtMods(fx.bonus, mt, mp)); }
    if (fx.riposte) {
      src.rip = { id: d.id, fin: t + fx.riposte.duree, coef: fx.riposte.coef * m, rembourse: fx.riposte.rembourse || 0 };
      if (j) parts.push('renverra la prochaine attaque reçue (' + sec(fx.riposte.duree) + ')');
    }
    if (fx.critPret) {
      src.pcrit = { id: d.id, fin: t + fx.critPret.duree, mult: 1 + (fx.critPret.mult - 1) * mt, mana: fx.critPret.mana || 0 };
      if (j) parts.push('prochain coup critique ×' + U.dec(src.pcrit.mult, 1).replace(/,0$/, '') + ' pendant ' + sec(fx.critPret.duree));
    }
    if (fx.mana) { src.mana += fx.mana * m; if (src.mana > src.manaMax) src.mana = src.manaMax; if (j) parts.push('+' + Math.round(fx.mana * m) + ' mana'); }

    if (j) {
      x = conso ? d.nom + ' consomme ' + ETATS[conso.etat].nom : src.nom + ' lance ' + d.nom;
      if (deg) x += ' : ' + degTxt(deg) + (crit ? ' critiques' : '');
      if (parts.length) x += (deg ? ', ' : ' : ') + parts.join(', ');
      noter(E, src, 'competence', x + '.', { comp: d.id, deg: deg || null, crit: deg ? crit : null, soin: soin || null, etat: etatPose, consomme: conso ? conso.etat : null, duree: duree, etourdit: stun,
        prolonge: prolonge, vole: vole || null, silence: sil || null, purge: fx.purge ? purge : null, sacrifice: sacrifice || null, fenetre: fenetre || null, pile: pile || null, incantee: suite ? true : null });
    }
    if (sacrifice) controles(E, src);
    if (deg) {
      suites(E, src, cib, deg, true);
      if (!E.fin && cib.meca && cib.meca.type === 'riposte' && t >= cib.etourdi) {
        r = frapper(E, cib, src, cib.f.degatsAttaque * (cib.meca.coef > 0 ? cib.meca.coef : 0.6), false, false);
        if (j) noter(E, cib, 'mecanique', cib.nom + ' riposte : ' + degTxt(r) + (E.crit ? ' critiques' : '') + '.', { deg: r, crit: E.crit });
        suites(E, cib, src, r, true);
      }
    }
  }
  function resoudreIncants(E, f, adv) {
    var l = f.incants, i, c;
    for (i = 0; i < l.length; i++) {
      c = l[i]; if (E.t + 1e-9 < c.fin) continue;
      l.splice(i, 1); i--;
      if (f.etourdiT >= c.debut) { if (E.j) noter(E, f, 'mecanique', 'L\'incantation de ' + f.nom + ' est interrompue.', { comp: c.k.def.id }); }
      else { lancer(E, f, adv, c.k, true); if (E.fin) return; }
    }
  }
  function choisir(f, t, adv) {
    var cs = f.timers, i, k, meilleur = null, bloque = false, payable;
    for (i = 0; i < cs.length; i++) {
      k = cs[i]; payable = f.gratuit || f.mana >= k.def.mana;
      if (t + 1e-9 >= k.prochain) {
        if (t >= k.pret) { if (payable) { if (!meilleur || k.prochain < meilleur.prochain) meilleur = k; } else bloque = true; }
      } else if (k.prochain - t < R.GCD && k.pret <= k.prochain && payable) bloque = true;
    }
    if (meilleur) return meilleur;
    if (bloque) return null;
    // auto : priorité stricte — la première compétence rechargée (et utile) part si le mana suffit, sinon on attend le mana pour elle
    cs = f.autos;
    for (i = 0; i < cs.length; i++) {
      k = cs[i];
      if (t < k.pret) continue;
      if (!condOk(f, adv, k, t)) continue;
      var a = k.def.fx && k.def.fx.auto;
      if (a && a.pvSous && !(f.pv < a.pvSous * f.pvMax)) continue;
      if (a && a.manaSous && !(f.mana < a.manaSous * f.manaMax)) continue;
      if (a && a.sousEtat && !sousEtat(f, t)) continue;
      return (f.gratuit || f.mana >= k.def.mana) ? k : null;
    }
    return null;
  }

  // ---------- mécaniques d'ennemi
  function majMeca(E, f, adv) {
    var m = f.meca, s = f.ms, t = E.t, j = E.j, r;
    switch (m.type) {
      case 'bouclier_periodique':
        if (s.actif) { if (t >= s.fin) { s.actif = false; f.garde = 1; if (j) noter(E, f, 'mecanique', f.nom + ' baisse son bouclier.'); } }
        else if (t >= s.prochain) {
          s.actif = true; s.fin = t + (m.duree > 0 ? m.duree : 3); s.prochain += m.intervalle > 0 ? m.intervalle : 10;
          f.garde = 1 - U.borner(m.reduction > 0 ? m.reduction : 0.7, 0, 0.95);
          if (j) noter(E, f, 'mecanique', f.nom + ' lève son bouclier.');
        }
        break;
      case 'faille':
        if (s.actif) { if (t >= s.fin) { s.actif = false; f.garde = 1; if (j) noter(E, f, 'mecanique', f.nom + ' se remet en garde.'); } }
        else if (t >= s.prochain) {
          s.actif = true; s.fin = t + (m.duree > 0 ? m.duree : 3); s.prochain += m.intervalle > 0 ? m.intervalle : 10;
          f.garde = 1 + (m.bonus > 0 ? m.bonus : 0.5);
          if (j) noter(E, f, 'mecanique', f.nom + ' baisse sa garde.');
        }
        break;
      case 'regeneration':
        if (E.seconde) {
          if (!sousEtat(f, t)) s.cumul += soigner(f, (m.val > 0 ? m.val : 0.01) * f.pvMax);
          if (E.tick % 30 === 0 && s.cumul > 0) { if (j) noter(E, f, 'soin', f.nom + ' se régénère : +' + fmt(s.cumul) + ' points de vie.', { soin: s.cumul }); s.cumul = 0; }
        }
        break;
      case 'soin_canalise':
        if (s.actif) {
          if (f.etatT >= s.debut || f.etourdiT >= s.debut) { s.actif = false; if (j) noter(E, f, 'mecanique', 'Le soin de ' + f.nom + ' est interrompu.'); }
          else if (t >= s.fin) {
            s.actif = false; r = soigner(f, (m.val > 0 ? m.val : 0.2) * f.pvMax);
            if (j) noter(E, f, 'soin', f.nom + ' achève son soin : +' + fmt(r) + ' points de vie.', { soin: r });
          }
        } else if (t >= s.prochain) {
          s.actif = true; s.debut = t; s.fin = t + (m.incantation > 0 ? m.incantation : 2.5); s.prochain += m.intervalle > 0 ? m.intervalle : 14;
          if (j) noter(E, f, 'mecanique', f.nom + ' prépare un soin.');
        }
        break;
      case 'coup_charge':
        if (s.actif) {
          if (t >= s.fin) {
            s.actif = false;
            if (t < f.etourdi || f.etourdiT >= s.debut) { if (j) noter(E, f, 'mecanique', 'Le coup de ' + f.nom + ' est brisé net.'); }
            else {
              r = frapper(E, f, adv, f.f.degatsAttaque * (m.mult > 0 ? m.mult : 3), true, false);
              if (j) { if (r > 0) noter(E, f, 'mecanique', f.nom + ' abat son coup : ' + degTxt(r) + (E.crit ? ' critiques' : '') + '.', { deg: r, crit: E.crit }); else noter(E, adv, 'esquive', adv.nom + ' esquive le coup de ' + f.nom + '.'); }
              suites(E, f, adv, r, true);
            }
          }
        } else if (t >= s.prochain) {
          s.actif = true; s.debut = t; s.fin = t + (m.preparation > 0 ? m.preparation : 1.5); s.prochain += m.intervalle > 0 ? m.intervalle : 9;
          if (j) noter(E, f, 'mecanique', f.nom + ' arme un coup terrible.');
        }
        break;
      case 'silence':
        if (t >= s.prochain) {
          s.prochain += m.intervalle > 0 ? m.intervalle : 12; adv.silence = t + (m.duree > 0 ? m.duree : 3);
          if (j) noter(E, f, 'mecanique', f.nom + ' impose le silence pendant ' + sec(m.duree > 0 ? m.duree : 3) + '.');
        }
        break;
      case 'purification':
        if (t >= s.prochain) {
          s.prochain += m.intervalle > 0 ? m.intervalle : 8;
          if (sousEtat(f, t)) { f.et[0] = f.et[1] = f.et[2] = f.et[3] = 0; f.brul = 0; f.brulT = 0; if (j) noter(E, f, 'mecanique', f.nom + ' se purifie de ses états.'); }
        }
        break;
      case 'fureur':
        if (E.seconde) {
          f.multDeg = 1 + (m.par_seconde > 0 ? m.par_seconde : 0.01) * t;
          if (E.tick % 150 === 0 && j) noter(E, f, 'mecanique', 'La fureur de ' + f.nom + ' grandit : dégâts +' + pct(f.multDeg - 1) + '.');
        }
        break;
    }
  }
  var TXT_MECA = {
    regeneration: ' se régénère tant qu\'aucun état ne pèse sur lui.',
    riposte: ' riposte à chaque compétence subie.',
    esquive: ' est insaisissable tant qu\'aucun état ne pèse sur lui.',
    peau_de_pierre: ' émousse les attaques de base.',
    fureur: ' frappe de plus en plus fort.',
    vol_mana: ' vole du mana à chaque coup.'
  };

  // ---------- déroulement
  function maj(E, f, adv) {
    var t = E.t, i, d, e = f.et, b;
    if (f.mana < f.manaMax) { f.mana += f.regen; if (f.mana > f.manaMax) f.mana = f.manaMax; }
    for (i = 0; i < 4; i++) if (e[i] > 0 && t >= e[i]) {
      e[i] = 0; if (i === 3) { f.brul = 0; f.brulT = 0; }
      if (E.j) noter(E, adv, 'fin_etat', 'L\'effet ' + ETATS[NOMS_ETAT[i]].nom + ' quitte ' + f.nom + '.', { etat: NOMS_ETAT[i] });
    }
    if (f.brulT > 0 && t >= f.brulT && e[3] > 0) {
      f.brulT += 1;
      d = Math.round(f.brul * encaisse(f, t) * usureDeg(t)); if (d < 1) d = 1;
      d = blesser(f, d); if (d < 1) d = 1; adv.degats += d;
      if (E.j) noter(E, adv, 'etat', 'Enflammé : ' + f.nom + ' subit ' + degTxt(d) + '.', { deg: d, etat: 'enflamme' });
      suites(E, adv, f, d, false); if (E.fin) return;
    }
    if (f.bouclierFin > 0 && t >= f.bouclierFin) {
      f.bouclierFin = 0;
      if (f.bouclier > 0) { f.bouclier = 0; if (E.j) noter(E, f, 'bouclier', 'Le bouclier de ' + f.nom + ' se dissipe.'); }
    }
    b = f.buffs;
    if (b.length && E.seconde) for (i = b.length - 1; i >= 0; i--) if (b[i].fin <= t) b.splice(i, 1);
    if (f.regenPv > 0 && E.seconde) {
      f.regenCumul += soigner(f, f.regenPv);
      if (E.tick % 50 === 0 && f.regenCumul > 0) { if (E.j) noter(E, f, 'soin', f.nom + ' récupère ' + fmt(f.regenCumul) + ' points de vie.', { soin: f.regenCumul }); f.regenCumul = 0; }
    }
    if (f.incants.length) { resoudreIncants(E, f, adv); if (E.fin) return; }
    if (f.meca) majMeca(E, f, adv);
  }
  function agir(E, f, adv) {
    var t = E.t, k, r, v, s, x;
    if (t < f.etourdi) return;
    if (t >= f.gcd && t >= f.silence && (f.timers.length || f.autos.length)) {
      k = choisir(f, t, adv);
      if (k) { lancer(E, f, adv, k); if (E.fin) return; }
    }
    if (f.attaque && t + 1e-9 >= f.proch) {
      r = frapper(E, f, adv, f.f.degatsAttaque, true, true);
      v = (1 + modif(f, K_VIT, t)) * f.multVit; if (f.et[1] > t) v *= 1 - R.GELE_VIT; if (v < 0.2) v = 0.2;
      f.proch = (f.proch > t - R.TICK ? f.proch : t) + f.f.intervalleAttaque / v;
      if (r > 0) {
        s = 0; x = null;
        if (f.volVie > 0) s = soigner(f, r * f.volVie);
        if (f.meca && f.meca.type === 'vol_mana') { adv.mana -= (f.meca.val > 0 ? f.meca.val : 5); if (adv.mana < 0) adv.mana = 0; }
        if (E.j) noter(E, f, 'attaque', f.nom + ' ' + f.verbe + ' : ' + degTxt(r) + (E.crit ? ' critiques' : E.effleure ? ' (coup effleuré : esquive partielle de ' + adv.nom + ')' : '') + (s > 0 ? ', +' + fmt(s) + ' points de vie' : '') + '.', { deg: r, crit: E.crit, soin: s || null, effleure: E.effleure || null });
      } else if (E.j) noter(E, adv, 'esquive', adv.nom + ' esquive l\'attaque.');
      suites(E, f, adv, r, true);
    }
  }

  /** Simule un duel. Même (a, b, graine) → même résultat. options.sansJournal : n'enregistre pas les événements (simulations en masse). */
  function simuler(a, b, graine, options) {
    var ca = estMannequin(a) ? calquer(a, b) : a, cb = estMannequin(b) ? calquer(b, a) : b;
    var rnd = U.rng(graine), A = creer(ca, cb, 'a'), B = creer(cb, ca, 'b');
    var E = { t: 0, tick: 0, seconde: false, rnd: rnd, j: !(options && options.sansJournal), evts: [], A: A, B: B, fin: null, perdant: null, crit: false,
      cs: { a: { coups: 0, crits: 0, critAtt: 0, tent: 0, esq: 0, esqAtt: 0 }, b: { coups: 0, crits: 0, critAtt: 0, tent: 0, esq: 0, esqAtt: 0 } } };
    var decal = rnd() < 0.5 ? 0 : 1, fin = Math.round(R.DUREE / R.TICK), tick, premier, second, pa, pb, gagnant;
    A.proch = A.f.intervalleAttaque * (0.4 + 0.6 * rnd()); B.proch = B.f.intervalleAttaque * (0.4 + 0.6 * rnd());
    var fa = R.FORME * (2 * rnd() - 1), fb = R.FORME * (2 * rnd() - 1);
    if (!estMannequin(a) && !estMannequin(b)) { A.multDeg *= 1 + fa; B.multDeg *= 1 + fb; }
    if (E.j) {
      if (!estMannequin(a) && !estMannequin(b)) {
        if (fa > R.FORME * 0.5) noter(E, A, 'mecanique', A.nom + ' est en grande forme : dégâts +' + pct(fa) + '.');
        if (fb > R.FORME * 0.5) noter(E, B, 'mecanique', B.nom + ' est en grande forme : dégâts +' + pct(fb) + '.');
      }
      if (A.bouclier > 0) noter(E, A, 'bouclier', A.nom + ' commence avec un bouclier de ' + fmt(A.bouclier) + '.');
      if (B.bouclier > 0) noter(E, B, 'bouclier', B.nom + ' commence avec un bouclier de ' + fmt(B.bouclier) + '.');
      if (A.meca && TXT_MECA[A.meca.type]) noter(E, A, 'mecanique', A.nom + TXT_MECA[A.meca.type]);
      if (B.meca && TXT_MECA[B.meca.type]) noter(E, B, 'mecanique', B.nom + TXT_MECA[B.meca.type]);
    }
    USURE_ON = !estMannequin(a) && !estMannequin(b);
    for (tick = 1; tick <= fin; tick++) {
      E.tick = tick; E.t = tick / 10; T_NOW = E.t; E.seconde = tick % 10 === 0;
      if (E.j && USURE_ON && tick === Math.round(R.USURE_DEBUT / R.TICK) + 1) noter(E, A, 'mecanique', 'L\'épuisement gagne les deux combattants : à partir de maintenant, les dégâts montent de ' + pct(R.USURE_DEGATS) + ' et les soins baissent de ' + pct(R.USURE_SOINS) + ' chaque seconde.', { epuisement: true });
      maj(E, A, B); if (E.fin) break;
      maj(E, B, A); if (E.fin) break;
      if ((tick + decal) & 1) { premier = A; second = B; } else { premier = B; second = A; }
      agir(E, premier, second); if (E.fin) break;
      agir(E, second, premier); if (E.fin) break;
    }
    if (E.fin) gagnant = E.perdant === A ? B : A;
    else {
      E.fin = 'temps'; E.t = R.DUREE;
      pa = A.pv / A.pvMax; pb = B.pv / B.pvMax;
      gagnant = pa > pb ? A : pb > pa ? B : A.degats > B.degats ? A : B.degats > A.degats ? B : (rnd() < 0.5 ? A : B);
      if (E.j) noter(E, gagnant, 'temps', 'Temps écoulé : ' + gagnant.nom + ' l\'emporte.');
    }
    return {
      vainqueur: gagnant.cote, duree: E.t, fin: E.fin,
      a: { pvMax: A.pvMax, pvDebut: A.pvDebut, pvFin: A.pv > 0 ? A.pv : 0, manaMax: A.manaMax, degats: A.degats, soins: A.soins },
      b: { pvMax: B.pvMax, pvDebut: B.pvDebut, pvFin: B.pv > 0 ? B.pv : 0, manaMax: B.manaMax, degats: B.degats, soins: B.soins },
      chance: E.cs,
      evts: E.evts
    };
  }

  /** Valeurs affichables. Sans adversaire : face à un adversaire de même niveau aux caractéristiques égales. */
  function derive(c, adversaire) { return fiche(c || {}, adversaire || null); }

  /** Indicateur global : vaut à peu près le total des caractéristiques pour un personnage sans compétence ni équipement. */
  function puissance(c) {
    var f = fiche(c || {}, null), comps = (c && c.competences) || [], liste = (AG.competences && AG.competences.liste) || {}, e = (c && c.effets) || [], i, fac = 1, n = 0;
    var dps = f.degatsAttaque / f.intervalleAttaque * (1 + f.critique * (R.CRIT_MULT - 1)) * f.toucher;
    var pvEff = f.pvMax / (1 - f.resistance) / (1 - Math.min(0.6, f.esquive));
    for (i = 0; i < comps.length && n < 5; i++) if (comps[i] && liste[comps[i].id]) { n++; fac += 0.07; }
    fac *= 1 + 0.02 * Math.min(12, e.length) + 0.03 * (f.manaMax - 100) / 100;
    return Math.max(1, Math.round(PUISS_K * Math.sqrt(dps * pvEff) * fac));
  }
  // étalon : un personnage aux six caractéristiques égales (total 600) vaut 600
  var PUISS_K = 1;
  function etalonner() {
    var ref = { cls: 'guerrier', stats: { force: 100, precision: 100, intelligence: 100, reflexes: 100, endurance: 100, memoire: 100 } };
    PUISS_K = 1; PUISS_K = 600 / puissance(ref) ;
    // affinage (puissance arrondit) :
    var f = fiche(ref, null), dps = f.degatsAttaque / f.intervalleAttaque * (1 + f.critique * (R.CRIT_MULT - 1)) * f.toucher, pv = f.pvMax / (1 - f.resistance) / (1 - Math.min(0.6, f.esquive));
    PUISS_K = 600 / Math.sqrt(dps * pv);
  }
  etalonner();

  AG.combat = {
    facteurNiv: facteurNiv, facteurTaux: facteurTaux, facteurPoints: facteurPoints, maitrise: maitrise,
    STATS: STATS, CLASSES: CLASSES, ETATS: ETATS, R: R, DUREE_MAX: R.DUREE, CONDITIONS: CONDITIONS,
    simuler: simuler, derive: derive, puissance: puissance,
    /** À rappeler si l'on modifie AG.combat.R (essais). */
    etalonner: etalonner
  };
})();
