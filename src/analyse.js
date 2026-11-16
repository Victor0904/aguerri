/* Aguerri — analyse du journal de combat (AG.analyse). Se charge après ecrans_combat.js.
 *
 *   AG.analyse.combat(resultat, a, b)  -> statistiques des deux camps (fonction pure : lit le journal, ne rejoue rien)
 *   AG.analyse.conseils(stats, a, b)   -> 3 à 6 conseils chiffrés, triés par gain estimé (chacun avec `reglages` structurés)
 *   AG.analyse.ouvrir({resultat, a, b, titre})  -> ouvre l'écran `analyse` ; AG.analyse.dernier garde le dernier combat analysé
 *
 * Le moteur ne journalise pas tout : ce qui manque est déduit des définitions (recharge, durées, coûts) et des échantillons
 * de mana/vie/bouclier portés par chaque événement. Classes CSS : .an-. N'écrit rien dans la sauvegarde.
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;
  var A = AG.analyse = { dernier: null };

  var STATS6 = ['force', 'precision', 'intelligence', 'reflexes', 'endurance', 'memoire'];
  var ETATS_ID = ['marque', 'gele', 'brise', 'enflamme'];

  // ---------- petits utilitaires
  function autre(c) { return c === 'a' ? 'b' : 'a'; }
  function num(x) { x = Number(x); return isFinite(x) ? x : 0; }
  function fmt(n) { return U.fmt(num(n)); }
  function s1(x) { return U.dec(num(x), 1).replace(/,0$/, '') + ' s'; }
  function pc(x) { return Math.round(num(x) * 100) + ' %'; }
  function mmss(t) { t = Math.max(0, Math.floor(num(t))); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60); }
  function pl(n, un, plu) { return fmt(n) + ' ' + (Math.round(n) >= 2 ? plu : un); }
  function ceil5(x) { return Math.ceil(x * 2 - 1e-9) / 2; }
  function ceilN(x, n) { return Math.ceil(x * n - 1e-9) / n; }
  function liste() { return (AG.competences && AG.competences.liste) || {}; }
  function def(id) { return liste()[id] || null; }
  function nomComp(id) { var d = def(id); return d ? d.nom : String(id); }
  function nomEtat(id) { var e = AG.combat && AG.combat.ETATS && AG.combat.ETATS[id]; return e ? e.nom : String(id); }
  function coulEtat(id) { var e = AG.combat && AG.combat.ETATS && AG.combat.ETATS[id]; return e ? e.couleur : '#B8ADA0'; }
  function maj1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function minuscule1(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  /** Longueur de l'union d'intervalles [{d,f}] bornée à [0, fin]. */
  function union(iv, fin) {
    var l = [], i, tot = 0, cur = null, x;
    for (i = 0; i < iv.length; i++) { x = { d: Math.max(0, iv[i].d), f: Math.min(fin, iv[i].f) }; if (x.f > x.d) l.push(x); }
    l.sort(function (p, q) { return p.d - q.d; });
    for (i = 0; i < l.length; i++) {
      if (!cur) cur = { d: l[i].d, f: l[i].f };
      else if (l[i].d <= cur.f) { if (l[i].f > cur.f) cur.f = l[i].f; }
      else { tot += cur.f - cur.d; cur = { d: l[i].d, f: l[i].f }; }
    }
    if (cur) tot += cur.f - cur.d;
    return tot;
  }
  function recouvre(iv, d, f) {
    var l = [], i;
    for (i = 0; i < iv.length; i++) l.push({ d: Math.max(iv[i].d, d), f: Math.min(iv[i].f, f) });
    return union(l, Infinity);
  }
  function dans(iv, t) { for (var i = 0; i < iv.length; i++) if (t >= iv[i].d - 1e-9 && t < iv[i].f - 1e-9) return true; return false; }
  function mediane(l) { if (!l.length) return 0; var s = l.slice().sort(function (p, q) { return p - q; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  // ---------- reconstitution des valeurs du moteur
  function estMannequin(c) { return !!(c && c.mecanique && c.mecanique.type === 'mannequin'); }
  function niveauMoyen(c) {
    var s = (c && c.stats) || {}, t = 0, i, v;
    for (i = 0; i < 6; i++) { v = Number(s[STATS6[i]]); if (!isFinite(v)) v = 5; if (v < 1) v = 1; t += v; }
    return t / 6;
  }
  function calquer(c, adv) {
    var n = niveauMoyen(adv), o = {}, k;
    for (k in c) o[k] = c[k];
    o.stats = { force: n, precision: n, intelligence: n, reflexes: n, endurance: n, memoire: n };
    return o;
  }
  function fiches(a, b) {
    var ca = estMannequin(a) ? calquer(a, b) : a, cb = estMannequin(b) ? calquer(b, a) : b;
    return { a: AG.combat.derive(ca, cb), b: AG.combat.derive(cb, ca) };
  }
  function effetsDe(c) {
    var o = {}, l = (c && c.effets) || [], i, v;
    for (i = 0; i < l.length; i++) { if (!l[i] || !l[i].id) continue; v = Number(l[i].val); if (!isFinite(v)) v = 0; o[l[i].id] = (o[l[i].id] || 0) + v; }
    return o;
  }
  /** Compétences réellement équipées, comme le moteur les retient (5 au plus, doublons écartés). */
  function lireComps(c) {
    var src = (c && c.competences) || [], out = [], vus = {}, i, x, d, niv;
    for (i = 0; i < src.length && out.length < 5; i++) {
      x = src[i]; d = x && def(x.id); if (!d || vus[d.id]) continue; vus[d.id] = 1;
      niv = U.borner(Math.round(Number(x.niv) || 1), 1, d.nivMax || 10);
      out.push({ id: d.id, def: d, niv: niv, timer: x.mode === 'timer', prio: Number(x.prio) > 0 ? Number(x.prio) : 99, ordre: i,
        debut: Math.max(0, Number(x.debut) || 0), intervalle: Math.max(0, Number(x.intervalle) || 0) });
    }
    return out;
  }
  function facteurNiv(niv) { var R = AG.combat.R; return 1 + (R && R.NIV != null ? R.NIV : 0.05) * (niv - 1); }

  function nouvelleSource() { return { deg: 0, n: 0, crit: 0 }; }
  function ajouterSource(m, cle, deg, crit) { var o = m[cle] || (m[cle] = nouvelleSource()); o.deg += deg; o.n++; if (crit) o.crit++; }
  function sourceDe(e) {
    var t = e.txt || '';
    if (e.type === 'competence') return 'comp:' + e.comp;
    if (e.type === 'etat') return 'brulure';
    if (e.type === 'attaque') return t.indexOf('Épines') === 0 ? 'epines' : 'base';
    if (e.type === 'mecanique') return t.indexOf(' riposte : ') >= 0 ? 'riposte' : t.indexOf(' abat son coup') >= 0 ? 'coup_charge' : 'meca';
    return 'autre';
  }
  var NOMS_SOURCE = { base: 'Attaques de base', brulure: 'Brûlure', riposte: 'Riposte', epines: 'Épines', coup_charge: 'Coups chargés', meca: 'Mécanique', autre: 'Autre' };
  function nomSource(cle) { return cle.indexOf('comp:') === 0 ? nomComp(cle.slice(5)) : (NOMS_SOURCE[cle] || cle); }

  // =====================================================================
  //  A. Statistiques
  // =====================================================================
  var TITRES_MECA = {
    rage: 'Rage', bouclier_periodique: 'Bouclier périodique', faille: 'Garde ouverte', regeneration: 'Régénération', soin_canalise: 'Soin canalisé',
    coup_charge: 'Coup chargé', silence: 'Silence', riposte: 'Riposte', esquive: 'Insaisissable', peau_de_pierre: 'Peau de pierre',
    fureur: 'Fureur', purification: 'Purification', vol_mana: 'Vol de mana'
  };

  function combat(res, a, b) {
    res = res || {}; a = a || {}; b = b || {};
    var R = AG.combat.R, evts = res.evts || [], n = evts.length, i;
    var duree = num(res.duree) || (n ? num(evts[n - 1].t) : 0);
    if (duree <= 0) duree = 0.1;
    var comb = { a: a, b: b }, fi = fiches(a, b), eff = { a: effetsDe(a), b: effetsDe(b) };
    var NOMS = { a: a.nom || 'Toi', b: b.nom || 'L\'adversaire' };
    var X = {}, nbTr = Math.max(1, Math.ceil(duree / 10 - 1e-9));
    var flags = {}, prevBouclier = { a: 0, b: 0 }, prevPv = {};

    function nouvelleTentative() { return { avec: { n: 0, esq: 0 }, sans: { n: 0, esq: 0 } }; }
    function nouvelleFicheBouclier() { return { lances: 0, accorde: 0, absorbe: 0, perdu: 0, reste: 0, remplace: 0, relances: 0 }; }

    function creerCote(c) {
      var r = res[c] || {}, f = fi[c], comps = lireComps(comb[c]), sk = {}, j;
      var x = {
        cote: c, nom: NOMS[c], f: f, pvMax: num(r.pvMax) || f.pvMax, pvFin: num(r.pvFin), manaMax: num(r.manaMax) || f.manaMax,
        regen: f.regenMana, gratuit: eff[c].premiere_gratuite != null, premiereFaite: false,
        comps: comps, sk: sk, dealt: {}, totalDeg: 0, evtsDeg: [], tranches: [], esquivesBase: 0, nbAttBase: 0,
        etatInst: {}, etatIv: { marque: [], gele: [], brise: [], enflamme: [] }, etatBilan: {},
        mana: { depense: 0, regenere: 0, rendu: 0, pleinS: 0, gaspille: 0, t0: 0, m0: Math.round((num(r.manaMax) || f.manaMax) * (R.MANA_DEPART != null ? R.MANA_DEPART : 0.5)), echantillons: [], restant: 0 },
        boucliers: { initial: nouvelleFicheBouclier(), inconnu: nouvelleFicheBouclier() }, bouclierProprio: null, absorbe: 0, absorbeParSource: {},
        soins: { comp: 0, volVie: 0, souffle: 0, regen: 0, autres: 0 },
        esq: { attaques: 0, comps: 0, coups: 0 }, plusGrosInflige: null, stun: [], silence: [], etourdSubi: 0,
        mec: [], casts: [], vieSeuils: {}, tent: nouvelleTentative()
      };
      x.mana.echantillons.push({ t: 0, m: x.mana.m0 });
      for (j = 0; j < 4; j++) { x.etatInst[ETATS_ID[j]] = null; x.etatBilan[ETATS_ID[j]] = { poses: 0, consommes: 0, expires: 0, purges: 0, restes: 0, renouveles: 0 }; }
      comps.forEach(function (q) {
        sk[q.id] = {
          id: q.id, nom: q.def.nom, type: q.def.type, icone: q.def.icone, def: q.def, niv: q.niv,
          mode: q.timer ? 'timer' : 'auto', prio: q.timer ? null : q.prio, debut: q.debut, intervalle: q.intervalle, ordre: q.ordre,
          mana: q.def.mana, recharge: q.def.recharge, rechEff: Math.max(0.3, q.def.recharge * f.recharge), m: facteurNiv(q.niv),
          casts: [], lancers: 0, deg: 0, crits: 0, combos: 0, vides: 0, esquives: 0, esquivesEtat: 0, manaDep: 0, manaRendu: 0,
          bonusIv: [], malusIv: [], stunS: 0, stuns: 0,
          soinPot: 0, soinUtile: 0, soinTrop: 0, soinN: 0, soinNTrop: 0,
          bouclier: nouvelleFicheBouclier(), etat: { poses: 0, consommes: 0, expires: 0, purges: 0, restes: 0, renouveles: 0 }
        };
      });
      prevPv[c] = x.pvMax;
      return x;
    }
    X.a = creerCote('a'); X.b = creerCote('b');

    function etatQuelconque(x) { for (var q = 0; q < 4; q++) if (x.etatInst[ETATS_ID[q]]) return true; return false; }
    function avancerMana(x, t) {
      var dt = t - x.mana.t0, m0 = x.mana.m0, pot, utile, plein;
      if (dt <= 0) return;
      pot = x.regen * dt;
      if (m0 >= x.manaMax) { utile = 0; plein = dt; }
      else { utile = Math.min(pot, x.manaMax - m0); plein = pot > x.manaMax - m0 ? dt - (x.manaMax - m0) / x.regen : 0; }
      x.mana.regenere += utile; x.mana.gaspille += pot - utile; x.mana.pleinS += plein;
    }
    function manaA(x, t) {
      var ech = x.mana.echantillons, j = ech.length - 1, e;
      while (j > 0 && ech[j].t > t + 1e-9) j--;
      e = ech[j];
      return Math.min(x.manaMax, e.m + x.regen * Math.max(0, t - e.t));
    }
    function ficheBouclier(x, cle) {
      if (cle === 'initial' || cle === 'inconnu') return x.boucliers[cle];
      return x.sk[cle] ? x.sk[cle].bouclier : x.boucliers.inconnu;
    }
    function tenter(x, esq) { var q = x.tent[etatQuelconque(x) ? 'avec' : 'sans']; q.n++; if (esq) q.esq++; }
    function enregistrerLancer(x, sk, c) {
      var cout = sk.mana;
      sk.casts.push(c); sk.lancers++;
      if (c.esq) { sk.esquives++; if (c.genre === 'esquive' && sk.def.consomme) sk.esquivesEtat++; }
      else { sk.deg += c.deg; if (c.crit) sk.crits++; }
      if (c.genre === 'combo') sk.combos++;
      if (c.genre === 'vide') sk.vides++;
      if (x.gratuit && !x.premiereFaite) { c.gratuite = true; cout = 0; }
      x.premiereFaite = true;
      sk.manaDep += cout; x.mana.depense += cout;
      x.casts.push({ t: c.t, comp: sk.id, genre: c.genre, i: c.i });
    }
    function poserEtat(x, etat, comp, t) {
      var inst = x.etatInst[etat], sk = x.sk[comp];
      x.etatBilan[etat].poses++;
      if (sk) sk.etat.poses++;
      if (inst) {
        if (x.sk[inst.poseur]) x.sk[inst.poseur].etat.renouveles++;
        x.etatBilan[etat].renouveles++;
        inst.poseur = comp; inst.refresh++;
      } else x.etatInst[etat] = { etat: etat, poseur: comp, debut: t, refresh: 0 };
    }
    function fermerEtat(x, etat, t, issue) {
      var inst = x.etatInst[etat], sk, cle;
      if (!inst) return;
      x.etatIv[etat].push({ d: inst.debut, f: t, issue: issue, poseur: inst.poseur });
      cle = issue === 'consomme' ? 'consommes' : issue === 'expire' ? 'expires' : issue === 'purge' ? 'purges' : 'restes';
      sk = x.sk[inst.poseur];
      if (sk) sk.etat[cle]++;
      x.etatBilan[etat][cle]++;
      x.etatInst[etat] = null;
    }
    function classerMeca(xs, xo, e, t, idx, txt) {
      var k = null, v = null, mm, q;
      if (txt.indexOf(' riposte : ') >= 0) k = 'riposte';
      else if (txt.indexOf(' abat son coup') >= 0) k = 'coup_abat';
      else if (txt.indexOf(' arme un coup terrible') >= 0) k = 'coup_arme';
      else if (txt.indexOf('est brisé net') >= 0) k = 'coup_brise';
      else if (txt.indexOf(' lève son bouclier') >= 0) k = 'garde_haut';
      else if (txt.indexOf(' baisse son bouclier') >= 0) k = 'garde_bas';
      else if (txt.indexOf(' baisse sa garde') >= 0) k = 'faille_haut';
      else if (txt.indexOf(' se remet en garde') >= 0) k = 'faille_bas';
      else if (txt.indexOf(' entre en rage') >= 0) k = 'rage';
      else if (txt.indexOf(' prépare un soin') >= 0) k = 'soin_prep';
      else if (txt.indexOf('est interrompu') >= 0) k = 'soin_interrompu';
      else if (txt.indexOf(' impose le silence pendant ') >= 0) {
        k = 'silence'; mm = /pendant ([\d,.]+) s/.exec(txt); v = mm ? num(String(mm[1]).replace(',', '.')) : 3;
        xo.silence.push({ d: t, f: t + v });
      } else if (txt.indexOf(' se purifie de ses états') >= 0) {
        k = 'purge';
        for (q = 0; q < 4; q++) if (xo.etatInst[ETATS_ID[q]]) fermerEtat(xo, ETATS_ID[q], t, 'purge');
      } else if (txt.indexOf('grandit : dégâts') >= 0) k = 'fureur';
      else if (txt.indexOf('est en grande forme') >= 0) { k = 'forme'; mm = /\+(\d+) %/.exec(txt); v = mm ? num(mm[1]) : null; }
      if (k) xs.mec.push({ t: t, k: k, v: v, i: idx, deg: num(e.deg) });
    }

    // ---------- passe unique sur le journal
    evts.forEach(function (e, idx) {
      var t = num(e.t), src = e.src, opp = autre(src), xs = X[src], xo = X[opp], txt = e.txt || '', d, key, c, sk, inst, g, pot, ig;
      if (!xs) return;
      // mana : chaque camp avance jusqu'à l'instant de l'événement, puis se recale sur l'échantillon journalisé
      ['a', 'b'].forEach(function (z) {
        avancerMana(X[z], t);
        X[z].mana.t0 = t;
        if (e.mana && e.mana[z] != null) { X[z].mana.m0 = num(e.mana[z]); X[z].mana.echantillons.push({ t: t, m: X[z].mana.m0 }); }
        else X[z].mana.m0 = Math.min(X[z].manaMax, X[z].mana.m0);
      });
      // boucliers : accordé, absorbé, perdu à l'expiration
      ['a', 'b'].forEach(function (z) {
        var xz = X[z], pb = prevBouclier[z], nb = e.bouclier && e.bouclier[z] != null ? num(e.bouclier[z]) : pb, rec, k2;
        if (nb > pb) {
          if (e.type === 'competence' && src === z && xz.sk[e.comp]) {
            if (pb > 0 && xz.bouclierProprio) { rec = ficheBouclier(xz, xz.bouclierProprio); rec.perdu += pb; rec.remplace += pb; }
            rec = xz.sk[e.comp].bouclier; rec.accorde += nb; rec.lances++; xz.bouclierProprio = e.comp;
          } else if (e.type === 'bouclier' && src === z) { rec = xz.boucliers.initial; rec.accorde += nb - pb; rec.lances++; xz.bouclierProprio = 'initial'; }
          else { rec = xz.boucliers.inconnu; rec.accorde += nb - pb; xz.bouclierProprio = 'inconnu'; }
        } else if (nb < pb) {
          rec = ficheBouclier(xz, xz.bouclierProprio || 'inconnu');
          if (e.type === 'bouclier' && src === z) rec.perdu += pb - nb;
          else { rec.absorbe += pb - nb; xz.absorbe += pb - nb; k2 = e.deg > 0 ? sourceDe(e) : 'autre'; xz.absorbeParSource[k2] = (xz.absorbeParSource[k2] || 0) + pb - nb; }
        } else if (nb > 0 && e.type === 'competence' && src === z && xz.sk[e.comp] && xz.sk[e.comp].def.fx && xz.sk[e.comp].def.fx.bouclier) xz.sk[e.comp].bouclier.relances++;
        prevBouclier[z] = nb;
      });

      switch (e.type) {
        case 'attaque':
          d = num(e.deg); key = sourceDe(e);
          ajouterSource(xs.dealt, key, d, e.crit);
          xs.totalDeg += d; xs.evtsDeg.push({ t: t, deg: d, key: key, crit: !!e.crit, i: idx });
          if (key === 'base') { xs.nbAttBase++; tenter(xs, false); if (e.soin) xs.soins.volVie += num(e.soin); }
          break;
        case 'esquive':
          // src = celui qui esquive ; l'attaquant est l'autre camp
          if (e.comp) {
            xs.esq.comps++;
            sk = xo.sk[e.comp];
            if (sk) {
              g = sk.def.consomme ? (xo.etatInst[sk.def.consomme] ? 'esquive' : 'vide') : 'esquive';
              enregistrerLancer(xo, sk, { t: t, i: idx, genre: g, deg: 0, esq: true, crit: false });
              if (g === 'vide') flags[idx] = 'vide';
            }
            tenter(xo, true);
          } else if (txt.indexOf('le coup de') >= 0) xs.esq.coups++;
          else { xs.esq.attaques++; xo.esquivesBase++; xo.nbAttBase++; tenter(xo, true); }
          break;
        case 'competence':
          sk = xs.sk[e.comp]; d = num(e.deg);
          if (e.deg) {
            key = 'comp:' + e.comp; ajouterSource(xs.dealt, key, d, e.crit);
            xs.totalDeg += d; xs.evtsDeg.push({ t: t, deg: d, key: key, crit: !!e.crit, i: idx, comp: e.comp, conso: !!e.consomme });
            tenter(xs, false);
          }
          if (!sk) break;
          c = { t: t, i: idx, genre: sk.def.consomme ? (e.consomme ? 'combo' : 'vide') : 'normal', deg: d, crit: !!e.crit, esq: false, soin: num(e.soin) };
          if (e.consomme) {
            inst = xs.etatInst[e.consomme];
            if (inst) { c.poseur = inst.poseur; c.etatConsomme = e.consomme; c.poseT = inst.debut; fermerEtat(xs, e.consomme, t, 'consomme'); }
            else { c.etatConsomme = e.consomme; }
            flags[idx] = 'combo';
          } else if (sk.def.consomme) flags[idx] = 'vide';
          enregistrerLancer(xs, sk, c);
          if (e.soin) xs.soins.comp += num(e.soin);
          if (e.etat) { poserEtat(xs, e.etat, e.comp, t); c.pose = e.etat; }
          if (sk.def.fx && sk.def.fx.bonus && sk.def.fx.bonus.duree) sk.bonusIv.push({ d: t, f: t + sk.def.fx.bonus.duree });
          if (sk.def.fx && sk.def.fx.malus && sk.def.fx.malus.duree) sk.malusIv.push({ d: t, f: t + sk.def.fx.malus.duree });
          if (e.etourdit) { sk.stuns++; sk.stunS += num(e.etourdit); xo.stun.push({ d: t, f: t + num(e.etourdit), comp: e.comp }); xo.etourdSubi += num(e.etourdit); c.etourdit = num(e.etourdit); }
          if (sk.def.fx && (sk.def.fx.soin || sk.def.fx.soinPv || (sk.def.fx.conso && sk.def.fx.conso.soin && e.consomme))) {
            pot = 0;
            if (sk.def.fx.soin) pot += Math.round(xs.f.soin * sk.def.fx.soin * sk.m);
            if (sk.def.fx.soinPv) pot += Math.round(xs.pvMax * sk.def.fx.soinPv * sk.m);
            if (sk.def.fx.conso && sk.def.fx.conso.soin && e.consomme) pot += Math.round(d * sk.def.fx.conso.soin);
            sk.soinPot += pot; sk.soinUtile += num(e.soin); sk.soinN++;
            if (pot - num(e.soin) > 0.5) { sk.soinTrop += pot - num(e.soin); sk.soinNTrop++; }
            c.soinPot = pot;
          }
          if (sk.def.fx && sk.def.fx.conso && sk.def.fx.conso.mana && e.consomme) { sk.manaRendu += sk.def.fx.conso.mana; xs.mana.rendu += sk.def.fx.conso.mana; }
          if (sk.def.fx && sk.def.fx.mana) { sk.manaRendu += sk.def.fx.mana * sk.m; xs.mana.rendu += sk.def.fx.mana * sk.m; }
          break;
        case 'etat':
          d = num(e.deg); ajouterSource(xs.dealt, 'brulure', d, false);
          xs.totalDeg += d; xs.evtsDeg.push({ t: t, deg: d, key: 'brulure', crit: false, i: idx });
          break;
        case 'fin_etat':
          if (e.etat && xs.etatInst[e.etat]) fermerEtat(xs, e.etat, t, 'expire');
          break;
        case 'soin':
          d = num(e.soin);
          if (txt.indexOf('Second souffle') === 0) xs.soins.souffle += d;
          else if (txt.indexOf(' récupère ') >= 0 && txt.indexOf(' achève') < 0) xs.soins.regen += d;
          else xs.soins.autres += d;
          xs.mec.push({ t: t, k: txt.indexOf(' achève son soin') >= 0 ? 'soin_fin' : txt.indexOf(' se régénère') >= 0 ? 'regen' : txt.indexOf('Second souffle') === 0 ? 'souffle' : 'soin', soin: d, i: idx });
          break;
        case 'mecanique':
          if (e.deg) {
            d = num(e.deg); key = sourceDe(e);
            ajouterSource(xs.dealt, key, d, e.crit); xs.totalDeg += d; xs.evtsDeg.push({ t: t, deg: d, key: key, crit: !!e.crit, i: idx });
          }
          classerMeca(xs, xo, e, t, idx, txt);
          break;
        default: break;
      }
      if (e.deg > 0 && (e.type === 'attaque' || e.type === 'competence' || e.type === 'mecanique' || e.type === 'etat')) {
        d = num(e.deg);
        if (!xs.plusGrosInflige || d > xs.plusGrosInflige.deg) xs.plusGrosInflige = { t: t, deg: d, key: sourceDe(e), crit: !!e.crit, i: idx };
      }
      // seuils de vie franchis (une seule fois chacun)
      ['a', 'b'].forEach(function (z) {
        var pv = e.pv && e.pv[z] != null ? num(e.pv[z]) : prevPv[z], fr = pv / X[z].pvMax, fp = prevPv[z] / X[z].pvMax, th = [0.75, 0.5, 0.3, 0.1], q;
        for (q = 0; q < th.length; q++) if (fp >= th[q] && fr < th[q] && X[z].vieSeuils[th[q]] == null) X[z].vieSeuils[th[q]] = t;
        prevPv[z] = pv;
      });
    });

    // ---------- clôture
    ['a', 'b'].forEach(function (z) {
      var x = X[z], q, fb;
      avancerMana(x, duree);
      x.mana.restant = Math.min(x.manaMax, x.mana.m0 + x.regen * Math.max(0, duree - x.mana.t0));
      for (q = 0; q < 4; q++) fermerEtat(x, ETATS_ID[q], duree, 'reste');
      if (prevBouclier[z] > 0 && x.bouclierProprio) { fb = ficheBouclier(x, x.bouclierProprio); if (fb) fb.reste += prevBouclier[z]; }
      var tr = [], ix;
      for (q = 0; q < nbTr; q++) tr.push(0);
      x.evtsDeg.forEach(function (ev) { ix = Math.min(nbTr - 1, Math.max(0, Math.floor((ev.t - 1e-9) / 10))); tr[ix] += ev.deg; });
      x.tranches = tr;
    });

    // ---------- retards, cadence, bonus
    function causeRetard(x, sk, pret, tc, gratuite) {
      var long = tc - pret, st = recouvre(x.stun, pret, tc), si = recouvre(x.silence, pret, tc);
      if (st >= Math.max(0.5, long * 0.5) && st >= si) return 'etourdissement';
      if (si >= Math.max(0.5, long * 0.5)) return 'silence';
      if (!gratuite && manaA(x, pret) < sk.mana - 0.5) return 'mana';
      return 'ordre';
    }
    ['a', 'b'].forEach(function (z) {
      var x = X[z];
      x.comps.forEach(function (cq) {
        var sk = x.sk[cq.id], prev = null, prochain = sk.debut, plan, rr, pret, c, q;
        sk.retards = { n: 0, secondes: 0, mana: 0, etourdissement: 0, silence: 0, ordre: 0, recharge: 0, parCause: { mana: 0, etourdissement: 0, silence: 0, ordre: 0 } };
        sk.casts.sort(function (p, r) { return p.t - r.t || p.i - r.i; });
        for (q = 0; q < sk.casts.length; q++) {
          c = sk.casts[q]; rr = prev ? prev.t + sk.rechEff : 0;
          if (cq.timer) { plan = prochain; pret = Math.max(plan, rr); c.plan = plan; if (rr > plan + 0.05) c.decalRecharge = rr - plan; }
          else pret = rr;
          c.pret = pret; c.retard = Math.max(0, c.t - pret);
          if (c.retard >= 1.0) {
            c.cause = causeRetard(x, sk, pret, c.t, c.gratuite);
            sk.retards.n++; sk.retards.secondes += c.retard; sk.retards.parCause[c.cause] += c.retard; sk.retards[c.cause]++;
          } else c.cause = null;
          if (c.decalRecharge) sk.retards.recharge += c.decalRecharge;
          if (cq.timer) { if (cq.intervalle > 0) { do { prochain += cq.intervalle; } while (prochain <= c.t + 1e-9); } else prochain = c.t; }
          prev = c;
        }
        sk.possibles = Math.floor(duree / sk.rechEff + 1e-9) + 1;
        sk.manque = Math.max(0, sk.possibles - sk.lancers);
        if (cq.timer && cq.intervalle > 0) sk.prevusTimer = Math.floor(Math.max(0, duree - sk.debut) / cq.intervalle + 1e-9) + 1;
        sk.moyenDeg = sk.lancers - sk.esquives > 0 ? sk.deg / (sk.lancers - sk.esquives) : 0;
        sk.degParMana = sk.manaDep > 0 ? sk.deg / sk.manaDep : null;
        sk.bonusS = union(sk.bonusIv, duree); sk.malusS = union(sk.malusIv, duree);
      });
      // couverture des bonus d'attaque
      x.comps.forEach(function (cq) {
        var sk = x.sk[cq.id], fb = cq.def.fx && cq.def.fx.bonus, combos = [], utiles = [];
        if (!fb || !(fb.degats > 0 || fb.critique > 0 || fb.vitesse > 0)) return;
        sk.attaque = true;
        x.comps.forEach(function (c2) {
          x.sk[c2.id].casts.forEach(function (c) { if (c.genre === 'combo') combos.push(c); if (!c.esq && c.deg > 0) utiles.push(c); });
        });
        sk.totalCombos = combos.length;
        sk.couvertCombos = combos.filter(function (c) { return dans(sk.bonusIv, c.t); }).length;
        sk.couvertDeg = utiles.filter(function (c) { return dans(sk.bonusIv, c.t); }).reduce(function (s, c) { return s + c.deg; }, 0);
        sk.nonCouverts = combos.filter(function (c) { return !dans(sk.bonusIv, c.t); });
      });
    });

    // ---------- sortie
    var out = { duree: duree, vainqueur: res.vainqueur, fin: res.fin, noms: NOMS, flags: flags, evts: evts };
    out.a = sortieCote(X.a, X.b, res.a || {}, duree); out.b = sortieCote(X.b, X.a, res.b || {}, duree);
    out.a.recuEtats = out.b.etats; out.b.recuEtats = out.a.etats;
    out.mecaniques = [];
    if (b.mecanique && b.mecanique.type && b.mecanique.type !== 'mannequin') { var mq = analyserMeca(X, b.mecanique, duree, out); if (mq) out.mecaniques.push(mq); }
    out.mecanique = b.mecanique && b.mecanique.type !== 'mannequin' ? b.mecanique : null;
    out.courbe = { pas: 10, tranches: [] };
    for (i = 0; i < nbTr; i++) out.courbe.tranches.push({ t0: i * 10, t1: Math.min(duree, (i + 1) * 10), a: X.a.tranches[i], b: X.b.tranches[i] });
    out.moments = momentsCles(out, X, duree);
    out.controle = { sommeA: sommeSources(out.a), sommeB: sommeSources(out.b), totalA: num((res.a || {}).degats), totalB: num((res.b || {}).degats) };
    out._X = X;
    return out;
  }

  function sommeSources(c) { var s = 0; c.degats.sources.forEach(function (q) { s += q.deg; }); return s; }

  function listeSources(map, total) {
    var l = [], k;
    for (k in map) l.push({ id: k, nom: nomSource(k), deg: map[k].deg, n: map[k].n, crit: map[k].crit, part: total > 0 ? map[k].deg / total : 0 });
    l.sort(function (p, q) { return q.deg - p.deg; });
    return l;
  }
  function listeEtats(x, duree) {
    var l = [];
    ETATS_ID.forEach(function (id) {
      var bil = x.etatBilan[id], sec = union(x.etatIv[id], duree);
      if (!bil.poses && sec <= 0) return;
      l.push({ id: id, nom: nomEtat(id), couleur: coulEtat(id), secondes: sec, part: sec / duree, poses: bil.poses, consommes: bil.consommes, expires: bil.expires, purges: bil.purges, restes: bil.restes, renouveles: bil.renouveles });
    });
    return l;
  }

  function sortieCote(x, o, r, duree) {
    var total = x.totalDeg, base = x.dealt.base || nouvelleSource(), comps = [], sources = listeSources(x.dealt, total), recuSources = listeSources(o.dealt, o.totalDeg);
    var etatsAny = [], q, soinTotal = num(r.soins), sc;
    // compétences équipées sans dégât enregistré : on les garde à zéro pour qu'elles apparaissent dans les barres
    x.comps.forEach(function (cq) {
      var sk = x.sk[cq.id], d = cq.def;
      if (!sources.some(function (s2) { return s2.id === 'comp:' + cq.id; }) && (d.fx.deg)) sources.push({ id: 'comp:' + cq.id, nom: d.nom, deg: 0, n: 0, crit: 0, part: 0 });
      sk.bonusPart = sk.bonusS / duree; sk.malusPart = sk.malusS / duree;
      comps.push(sk);
    });
    var combos = 0, vides = 0, lancersConso = 0, esqEtat = 0;
    comps.forEach(function (sk) { if (sk.def.consomme) { combos += sk.combos; vides += sk.vides; lancersConso += sk.lancers; esqEtat += sk.esquivesEtat; } });
    var boucl = { accorde: 0, absorbe: 0, perdu: 0, reste: 0 };
    Object.keys(x.boucliers).forEach(function (k) { ['accorde', 'absorbe', 'perdu', 'reste'].forEach(function (f) { boucl[f] += x.boucliers[k][f]; }); });
    comps.forEach(function (sk) { ['accorde', 'absorbe', 'perdu', 'reste'].forEach(function (f) { boucl[f] += sk.bouclier[f]; }); });
    var enTrop = 0, souffleSoins = 0;
    comps.forEach(function (sk) { enTrop += sk.soinTrop; });
    var connu = x.soins.comp + x.soins.volVie + x.soins.souffle + x.soins.regen + x.soins.autres;
    sc = {
      cote: x.cote, nom: x.nom, pvMax: x.pvMax, pvFin: x.pvFin, manaMax: x.manaMax,
      degats: {
        total: total, dps: total / duree, tranches: x.tranches.slice(), sources: sources,
        base: { n: x.nbAttBase, touches: base.n, esquivees: x.esquivesBase, crits: base.crit, deg: base.deg, moyen: base.n ? base.deg / base.n : 0 },
        plusGros: x.plusGrosInflige
      },
      competences: comps, combos: combos, vides: vides, lancersConso: lancersConso, esquivesEtat: esqEtat,
      lancers: comps.reduce(function (s2, sk) { return s2 + sk.lancers; }, 0),
      mana: { depense: x.mana.depense, regenere: x.mana.regenere, rendu: x.mana.rendu, pleinS: x.mana.pleinS, pleinPart: x.mana.pleinS / duree, gaspille: x.mana.gaspille, restant: x.mana.restant, max: x.manaMax, depart: Math.round(x.manaMax * 0.5) },
      etats: listeEtats(x, duree),
      soins: { total: soinTotal, comp: x.soins.comp, volVie: x.soins.volVie, souffle: x.soins.souffle, regen: x.soins.regen, autres: x.soins.autres, nonDetaille: Math.max(0, soinTotal - connu), enTrop: enTrop },
      bouclier: boucl,
      defense: {
        recu: recuSources, total: o.totalDeg, plusGros: o.plusGrosInflige, absorbe: x.absorbe, absorbeParSource: x.absorbeParSource,
        pvPerdus: Math.max(0, x.pvMax - x.pvFin), esquives: { attaques: x.esq.attaques, comps: x.esq.comps, coups: x.esq.coups, total: x.esq.attaques + x.esq.comps + x.esq.coups },
        etourdi: x.etourdSubi, silence: union(x.silence, duree)
      },
      seuilsVie: x.vieSeuils, tentatives: x.tent, premiere: x.casts.length ? x.casts[0] : null
    };
    return sc;
  }

  // ---------- mécaniques de l'adversaire (côté b)
  function analyserMeca(X, m, duree, out) {
    var x = X.b, j = X.a, t = m.type, L = [], ev = x.mec, q, mq = { type: t, cote: 'b', titre: TITRES_MECA[t] || t, lignes: L, n: 0 };
    function evs(k) { return ev.filter(function (z) { return z.k === k; }); }
    function fenetres(ouv, fer) {
      var o = evs(ouv), c = evs(fer), W = [], i2, f;
      o.forEach(function (z) { f = duree; for (i2 = 0; i2 < c.length; i2++) if (c[i2].t > z.t) { f = c[i2].t; break; } W.push({ d: z.t, f: f }); });
      return W;
    }
    function degDans(W, estBase) {
      var tot = 0, base = 0, comp = 0, nComp = 0;
      j.evtsDeg.forEach(function (z) { if (!dans(W, z.t)) return; tot += z.deg; if (z.key === 'base') base += z.deg; else if (z.key.indexOf('comp:') === 0) { comp += z.deg; nComp++; } });
      return { total: tot, base: base, comp: comp, nComp: nComp };
    }
    function lancersDans(W) { var l = []; j.comps.forEach(function (cq) { j.sk[cq.id].casts.forEach(function (c) { if (dans(W, c.t)) l.push({ comp: cq.id, t: c.t, c: c }); }); }); return l; }
    var totW = function (W) { return union(W, duree); };
    var totalJ = j.totalDeg, W, dg, ls, perte, r, n2, av, ap;
    switch (t) {
      case 'rage': {
        var rg = evs('rage')[0], seuil = m.seuil > 0 ? m.seuil : 0.3;
        if (rg) {
          av = 0; ap = 0; x.evtsDeg.forEach(function (z) { if (z.t < rg.t) av += z.deg; else ap += z.deg; });
          mq.n = 1; mq.t = rg.t;
          L.push('Il est entré en rage à ' + mmss(rg.t) + ', sous ' + pc(seuil) + ' de vie.');
          if (rg.t > 0.5 && duree - rg.t > 0.5) L.push('Ses dégâts : ' + fmt(av / rg.t) + ' par seconde avant, ' + fmt(ap / (duree - rg.t)) + ' après. Tu l\'as affronté encore ' + s1(duree - rg.t) + ' en rage.');
          var dr = 0, nr = 0; j.evtsDeg.forEach(function (z) { if (z.t >= rg.t) { dr += z.deg; nr++; } });
          L.push('Pendant la rage, tu as infligé ' + fmt(dr) + ' dégâts (' + fmt(dr / Math.max(0.1, duree - rg.t)) + ' par seconde).');
        } else L.push('Il n\'est jamais entré en rage : il fallait le faire passer sous ' + pc(seuil) + ' de vie, il est resté au-dessus ou est tombé d\'un coup.');
        break;
      }
      case 'bouclier_periodique': {
        W = fenetres('garde_haut', 'garde_bas'); r = m.reduction > 0 ? m.reduction : 0.7; mq.n = W.length;
        if (!W.length) { L.push('Son bouclier ne s\'est jamais levé pendant ce combat.'); break; }
        dg = degDans(W); ls = lancersDans(W).filter(function (z) { return z.c.deg > 0; });
        perte = dg.total * r / (1 - r);
        mq.degPendant = dg.total; mq.perte = perte; mq.lancersPendant = ls.length; mq.fenetres = W;
        L.push('Son bouclier s\'est levé ' + pl(W.length, 'fois', 'fois') + ', ' + s1(totW(W)) + ' au total (' + pc(totW(W) / duree) + ' du combat), en réduisant tes dégâts de ' + pc(r) + '.');
        L.push('Pendant ces gardes, tu as infligé ' + fmt(dg.total) + ' dégâts (' + pc(totalJ > 0 ? dg.total / totalJ : 0) + ' de ton total) : ' + fmt(dg.base) + ' en attaques de base, ' + fmt(dg.comp) + ' en compétences.');
        L.push(ls.length ? pl(ls.length, 'compétence offensive est partie', 'compétences offensives sont parties') + ' pendant la garde, pour environ ' + fmt(perte) + ' dégâts perdus.' : 'Aucune de tes compétences offensives n\'est partie pendant la garde : bien joué.');
        break;
      }
      case 'faille': {
        W = fenetres('faille_haut', 'faille_bas'); mq.n = W.length;
        if (!W.length) { L.push('Sa garde ne s\'est jamais ouverte pendant ce combat.'); break; }
        dg = degDans(W); var totComp = 0; j.evtsDeg.forEach(function (z) { if (z.key.indexOf('comp:') === 0) totComp += z.deg; });
        var cb = 0; j.comps.forEach(function (cq) { j.sk[cq.id].casts.forEach(function (c) { if (c.genre === 'combo' && dans(W, c.t)) cb++; }); });
        mq.degPendant = dg.total; mq.combosPendant = cb; mq.fenetres = W;
        L.push('Sa garde s\'est ouverte ' + pl(W.length, 'fois', 'fois') + ', ' + s1(totW(W)) + ' au total (' + pc(totW(W) / duree) + ' du combat), avec +' + pc(m.bonus > 0 ? m.bonus : 0.5) + ' de dégâts subis.');
        L.push(pc(totComp > 0 ? dg.comp / totComp : 0) + ' de tes dégâts de compétence sont tombés dans ces ouvertures (' + fmt(dg.comp) + ' sur ' + fmt(totComp) + '), pour ' + pc(totW(W) / duree) + ' du temps.');
        var combosTot = 0; j.comps.forEach(function (cq) { combosTot += j.sk[cq.id].combos; });
        if (combosTot > 0) L.push(pl(cb, 'combo est tombé', 'combos sont tombés') + ' dans une ouverture sur ' + pl(combosTot, 'combo', 'combos') + '.');
        break;
      }
      case 'regeneration': {
        var rgn = evs('regen'), tot = 0, seul = 0; rgn.forEach(function (z) { tot += z.soin; });
        var iv = []; ETATS_ID.forEach(function (id) { j.etatIv[id].forEach(function (z) { iv.push({ d: z.d, f: z.f }); }); });
        seul = 1 - union(iv, duree) / duree; mq.n = rgn.length; mq.soin = tot; mq.sansEtat = seul;
        L.push('Il s\'est régénéré de ' + fmt(tot) + ' points de vie (journalisés par paquets de 3 s). Il n\'a subi aucun état pendant ' + pc(seul) + ' du combat : c\'est là qu\'il se soigne.');
        if (seul > 0.4) L.push('Il te manque ' + pc(seul) + ' de couverture : garde toujours un état posé sur lui.');
        break;
      }
      case 'soin_canalise': {
        var pr = evs('soin_prep'), fi2 = evs('soin_fin'), it = evs('soin_interrompu'), pv = 0; fi2.forEach(function (z) { pv += z.soin; });
        mq.n = pr.length; mq.interrompus = it.length; mq.acheves = fi2.length; mq.soin = pv;
        if (!pr.length) { L.push('Il n\'a jamais préparé de soin.'); break; }
        L.push('Il a préparé ' + pl(pr.length, 'soin', 'soins') + ' : ' + it.length + ' interrompu' + (it.length > 1 ? 's' : '') + ', ' + fi2.length + ' mené' + (fi2.length > 1 ? 's' : '') + ' à terme (' + fmt(pv) + ' points de vie rendus).');
        it.forEach(function (z) {
          var cause = null;
          j.comps.forEach(function (cq) { j.sk[cq.id].casts.forEach(function (c) { if (c.t <= z.t + 0.05 && c.t >= z.t - (m.incantation > 0 ? m.incantation : 2.5) && (c.pose || c.etourdit) && !c.esq) cause = cq.id; }); });
          if (cause) L.push('À ' + mmss(z.t) + ', ' + nomComp(cause) + ' a interrompu son soin.');
        });
        if (fi2.length) L.push('Pour interrompre le prochain : pose un état ou étourdis-le dans les ' + s1(m.incantation > 0 ? m.incantation : 2.5) + ' qui suivent la préparation.');
        break;
      }
      case 'coup_charge': {
        var ar = evs('coup_arme'), ab = evs('coup_abat'), br = evs('coup_brise'), degC = 0, gros = 0;
        ab.forEach(function (z) { degC += z.deg; if (z.deg > gros) gros = z.deg; });
        mq.n = ar.length; mq.encaisses = ab.length; mq.brises = br.length; mq.evites = j.esq.coups; mq.deg = degC; mq.plusGros = gros;
        if (!ar.length) { L.push('Il n\'a jamais armé de coup chargé.'); break; }
        L.push('Il a armé ' + pl(ar.length, 'coup chargé', 'coups chargés') + ' : ' + br.length + ' brisé' + (br.length > 1 ? 's' : '') + ' par ton étourdissement, ' + j.esq.coups + ' esquivé' + (j.esq.coups > 1 ? 's' : '') + ', ' + (ab.length - j.esq.coups < 0 ? 0 : ab.length) + ' encaissé' + (ab.length > 1 ? 's' : '') + '.');
        if (ab.length) L.push('Encaissés : ' + fmt(degC) + ' dégâts au total, le plus fort ' + fmt(gros) + '.');
        break;
      }
      case 'silence': {
        var si = evs('silence'), tt = 0; si.forEach(function (z) { tt += z.v; });
        var perdus = 0, nPerdus = 0; j.comps.forEach(function (cq) { var rt = j.sk[cq.id].retards; perdus += rt.parCause.silence; nPerdus += rt.silence; });
        mq.n = si.length; mq.secondes = tt;
        L.push('Il t\'a réduit au silence ' + pl(si.length, 'fois', 'fois') + ', ' + s1(tt) + ' au total (' + pc(tt / duree) + ' du combat).');
        L.push(nPerdus ? pl(nPerdus, 'lancer a attendu', 'lancers ont attendu') + ' la fin du silence, ' + s1(perdus) + ' de retard cumulé.' : 'Aucun de tes lancers n\'a attendu la fin d\'un silence : tes timers y échappent.');
        L.push('Mana à plein pendant le silence : ' + s1(Math.min(j.mana.pleinS, tt)) + ' au plus.');
        break;
      }
      case 'riposte': {
        var rip = evs('riposte'), dr2 = 0; rip.forEach(function (z) { dr2 += z.deg; });
        var touches = 0, degSk = 0; j.evtsDeg.forEach(function (z) { if (z.key.indexOf('comp:') === 0) { touches++; degSk += z.deg; } });
        mq.n = rip.length; mq.deg = dr2;
        L.push('Il a riposté ' + pl(rip.length, 'fois', 'fois') + ' : ' + fmt(dr2) + ' dégâts reçus, soit ' + fmt(touches ? dr2 / touches : 0) + ' par compétence qui l\'a touché.');
        if (degSk > 0) L.push('Chaque compétence qui touche te coûte donc ' + pc(dr2 / degSk) + ' de ses dégâts en riposte.');
        break;
      }
      case 'esquive': {
        var tv = j.tent.avec, ts = j.tent.sans;
        mq.avec = tv; mq.sans = ts;
        L.push('Sans aucun état sur lui, il a esquivé ' + ts.esq + ' de tes ' + ts.n + ' coups (' + pc(ts.n ? ts.esq / ts.n : 0) + ').');
        L.push('Avec un état posé, il en a esquivé ' + tv.esq + ' sur ' + tv.n + ' (' + pc(tv.n ? tv.esq / tv.n : 0) + ').');
        break;
      }
      case 'peau_de_pierre': {
        var red = m.reduc > 0 ? m.reduc : 0.5, bd = j.dealt.base ? j.dealt.base.deg : 0;
        mq.base = bd;
        L.push('Ses attaques de base ne comptent que pour ' + pc(1 - red) + ' : tes ' + pl(j.dealt.base ? j.dealt.base.n : 0, 'attaque de base', 'attaques de base') + ' ont infligé ' + fmt(bd) + ' dégâts (' + pc(totalJ > 0 ? bd / totalJ : 0) + ' de ton total), environ ' + fmt(bd * red / (1 - red)) + ' de moins que sans carapace.');
        break;
      }
      case 'fureur': {
        var pt = m.par_seconde > 0 ? m.par_seconde : 0.01, a3 = 0, b3 = 0;
        x.evtsDeg.forEach(function (z) { if (z.t < duree / 3) a3 += z.deg; else if (z.t >= 2 * duree / 3) b3 += z.deg; });
        mq.final = pt * duree;
        L.push('Sa fureur a grandi de ' + U.dec(pt * 100, 1) + ' % par seconde : ses dégâts étaient augmentés de ' + pc(pt * duree) + ' à la fin du combat.');
        if (duree > 6) L.push('Dégâts qu\'il t\'a infligés : ' + fmt(a3) + ' dans le premier tiers, ' + fmt(b3) + ' dans le dernier.');
        break;
      }
      case 'purification': {
        var pu = evs('purge'), perdusE = {}, nE = 0;
        ETATS_ID.forEach(function (id) { j.etatIv[id].forEach(function (z) { if (z.issue === 'purge') { perdusE[id] = (perdusE[id] || 0) + 1; nE++; } }); });
        mq.n = pu.length; mq.effaces = nE;
        L.push('Il s\'est purifié ' + pl(pu.length, 'fois', 'fois') + ' et a effacé ' + pl(nE, 'état', 'états') + (nE ? ' (' + Object.keys(perdusE).map(function (id) { return perdusE[id] + ' ' + nomEtat(id); }).join(', ') + ')' : '') + ' avant que tu les consommes.');
        break;
      }
      case 'vol_mana': {
        var coups = x.dealt.base ? x.dealt.base.n : 0, v = m.val > 0 ? m.val : 5;
        mq.max = coups * v;
        L.push('Chacun de ses ' + coups + ' coups touchés t\'a volé jusqu\'à ' + fmt(v) + ' mana : ' + fmt(coups * v) + ' mana au plus.');
        break;
      }
      default: break;
    }
    return L.length ? mq : null;
  }

  // ---------- moments clés
  function momentsCles(out, X, duree) {
    var M = [], A2 = X.a, B2 = X.b, a = out.a;
    function ajouter(t, txt, ton, poids, cote) { M.push({ t: t, txt: txt, ton: ton || 'neutre', poids: poids || 1, cote: cote || null }); }
    // combos, lancers à vide, soins
    ['a', 'b'].forEach(function (z) {
      var x = X[z], moi = z === 'a', pre = moi ? '' : 'l\'adversaire : ';
      x.comps.forEach(function (cq) {
        x.sk[cq.id].casts.forEach(function (c) {
          if (c.genre === 'combo') {
            ajouter(c.t, pre + 'combo ' + (c.poseur ? nomComp(c.poseur) + ' → ' : '') + cq.def.nom + ' : ' + fmt(c.deg) + ' dégâts', 'bon', 2 + c.deg / Math.max(1, A2.totalDeg + B2.totalDeg) * 20, z);
          } else if (c.genre === 'vide') {
            ajouter(c.t, pre + cq.def.nom + ' lancée à vide' + (c.esq ? ' (et esquivée)' : ''), moi ? 'mauvais' : 'neutre', moi ? 3 : 1, z);
          }
        });
      });
    });
    // vie
    var noms = { 0.75: '75 %', 0.5: '50 %', 0.3: '30 %', 0.1: '10 %' };
    [0.5, 0.3, 0.1].forEach(function (th) {
      if (A2.vieSeuils[th] != null) ajouter(A2.vieSeuils[th], 'tu passes sous ' + noms[th] + ' de vie', th <= 0.3 ? 'mauvais' : 'neutre', th <= 0.3 ? 4 : 2, 'a');
      if (B2.vieSeuils[th] != null) ajouter(B2.vieSeuils[th], 'l\'adversaire passe sous ' + noms[th] + ' de vie', 'bon', th <= 0.3 ? 4 : 2, 'b');
    });
    // plus gros coups
    if (a.degats.plusGros) ajouter(a.degats.plusGros.t, 'ton plus gros coup : ' + fmt(a.degats.plusGros.deg) + ' dégâts (' + nomSource(a.degats.plusGros.key) + (a.degats.plusGros.crit ? ', critique' : '') + ')', 'bon', 3, 'a');
    var gros = out.b.degats.plusGros;
    if (gros) ajouter(gros.t, 'le plus gros coup reçu : ' + fmt(gros.deg) + ' dégâts (' + nomSource(gros.key) + (gros.crit ? ', critique' : '') + ')', 'mauvais', 3, 'b');
    // mécaniques, boucliers, états perdus
    B2.mec.forEach(function (z) {
      if (z.k === 'rage') ajouter(z.t, 'l\'adversaire entre en rage', 'mauvais', 4, 'b');
      else if (z.k === 'coup_abat') ajouter(z.t, 'coup chargé encaissé : ' + fmt(z.deg) + ' dégâts', 'mauvais', 3, 'b');
      else if (z.k === 'coup_brise') ajouter(z.t, 'ton étourdissement brise son coup chargé', 'bon', 3, 'a');
      else if (z.k === 'soin_interrompu') ajouter(z.t, 'tu interromps son soin', 'bon', 3, 'a');
      else if (z.k === 'soin_fin') ajouter(z.t, 'il mène son soin à terme : +' + fmt(z.soin) + ' points de vie', 'mauvais', 3, 'b');
      else if (z.k === 'purge') ajouter(z.t, 'l\'adversaire se purifie de tes états', 'mauvais', 2, 'b');
    });
    A2.mec.forEach(function (z) { if (z.k === 'souffle') ajouter(z.t, 'second souffle : +' + fmt(z.soin) + ' points de vie', 'bon', 3, 'a'); });
    B2.mec.forEach(function (z) { if (z.k === 'souffle') ajouter(z.t, 'l\'adversaire reprend son souffle : +' + fmt(z.soin) + ' points de vie', 'mauvais', 3, 'b'); });
    // panne de mana : première attente due au mana
    var premierMana = null;
    A2.comps.forEach(function (cq) { A2.sk[cq.id].casts.forEach(function (c) { if (c.cause === 'mana' && (!premierMana || c.pret < premierMana.t)) premierMana = { t: c.pret, comp: cq.id, retard: c.retard }; }); });
    if (premierMana) ajouter(premierMana.t, nomComp(premierMana.comp) + ' attend le mana pendant ' + s1(premierMana.retard), 'mauvais', 3, 'a');
    // fin
    if (out.fin === 'ko') ajouter(duree, out.vainqueur === 'a' ? 'l\'adversaire est hors de combat' : 'tu es hors de combat', out.vainqueur === 'a' ? 'bon' : 'mauvais', 5, null);
    else ajouter(duree, 'temps écoulé : ' + (out.vainqueur === 'a' ? 'l\'avantage est à toi' : 'l\'avantage est à l\'adversaire'), out.vainqueur === 'a' ? 'bon' : 'mauvais', 5, null);
    M.sort(function (p, q) { return p.t - q.t; });
    return M;
  }

  A.combat = combat;

  // =====================================================================
  //  B. Conseils
  // =====================================================================
  var FEM = { frappe_lourde: 1, garde_de_fer: 1, execution: 1, poudre_aveuglante: 1, danse_des_lames: 1, estocade: 1, rafale_de_lames: 1, volee: 1, fleche_enflammee: 1,
    marque_du_chasseur: 1, fausse_note: 1, complainte: 1, note_finale: 1, lance_de_glace: 1, boule_de_feu: 1, barriere_arcanique: 1, deflagration: 1, foudre: 1,
    imposition_des_mains: 1, aura_de_devotion: 1, oeil_de_faucon: 0 };
  function fem(id) { return !!FEM[id]; }
  function lancee(id) { return fem(id) ? 'lancée' : 'lancé'; }
  function partie(id) { return fem(id) ? 'partie' : 'parti'; }
  function faitUnique(sk) { return sk.nom; }

  /** Applique les réglages proposés par un conseil à une copie du combattant (pour comparer par simulation). */
  A.appliquer = function (c, conseil) {
    var o = U.copie(c), l = (o.competences || []).slice(), rg = (conseil && conseil.reglages) || [];
    rg.forEach(function (r) { if (r.retirer) l = l.filter(function (x) { return x.id !== r.comp; }); });
    rg.forEach(function (r) {
      var x, i;
      if (r.retirer) return;
      for (i = 0; i < l.length; i++) if (l[i].id === r.comp) x = l[i];
      if (!x) { if (!r.ajouter) return; x = { id: r.comp, niv: r.niv || 1 }; l.push(x); }
      x.mode = r.mode || x.mode || 'auto';
      if (x.mode === 'timer') { x.debut = r.debut != null ? r.debut : x.debut || 0.5; x.intervalle = r.intervalle != null ? r.intervalle : x.intervalle || 10; delete x.prio; }
      else { x.prio = r.prio != null ? r.prio : x.prio || 1; delete x.debut; delete x.intervalle; }
    });
    o.competences = l.slice(0, 5);
    return o;
  };

  /** Plan de timers en chaîne : [{sk, role:'pose'|'bonus'|'conso'}] aligné sur la mécanique de l'adversaire quand il y en a une. */
  function planTimers(xa, liste, ancre, decal) {
    var T0 = 0, cout = 0, T, base = 0.5 + (decal || 0), gap, note = null, ent = [];
    liste.forEach(function (r) { if (r.role !== 'bonus') T0 = Math.max(T0, r.sk.rechEff); cout += r.sk.mana; });
    T = ceil5(Math.max(T0 + 0.3, cout / Math.max(0.1, xa.regen) * 0.85));
    if (ancre && ancre.gap > 1.5) {
      gap = ancre.gap;
      T = Math.max(1, Math.ceil(T / gap - 1e-9)) * gap;
      if (ancre.type === 'bouclier_periodique' || ancre.type === 'silence') {
        var b2 = ceil5(ancre.d + 0.5) + (decal || 0);
        if (b2 + 1.0 + 0.5 < gap) { base = b2; note = 'après chaque ' + (ancre.type === 'silence' ? 'silence' : 'garde') + ' de ' + s1(ancre.d); }
      } else if (ancre.type === 'faille') {
        var b3 = ancre.t0 - 0.5 + (decal || 0);
        if (b3 >= 0.5) { base = b3; note = 'pour frapper dans l\'ouverture de sa garde'; }
      }
    }
    var off = { pose: 0, bonus: 0.5, conso: 1.0 };
    liste.forEach(function (r) {
      var interv = T;
      if (r.role === 'bonus') interv = Math.ceil(r.sk.rechEff / T - 1e-9) * T;
      ent.push({ sk: r.sk, role: r.role, debut: Math.round((base + off[r.role]) * 10) / 10, intervalle: Math.round(interv * 10) / 10 });
    });
    return { T: T, entrees: ent, note: note, cout: cout };
  }
  function phraseTimers(ent) {
    return ent.map(function (e) { return 'passe ' + e.sk.nom + ' en timer : premier lancer à ' + s1(e.debut) + ', intervalle ' + s1(e.intervalle); });
  }
  function reglagesTimers(ent) { return ent.map(function (e) { return { comp: e.sk.id, mode: 'timer', debut: e.debut, intervalle: e.intervalle }; }); }
  function memeTimer(sk, e) { return sk.mode === 'timer' && Math.abs(sk.debut - e.debut) < 0.26 && Math.abs(sk.intervalle - e.intervalle) < 0.26; }

  function ancreMeca(st, X) {
    var m = st.mecanique, x = X.b, ev, ouv, fer, gaps = [], longs = [], i, W;
    if (!m) return null;
    function lister(k) { return x.mec.filter(function (z) { return z.k === k; }); }
    var cle = { bouclier_periodique: ['garde_haut', 'garde_bas'], faille: ['faille_haut', 'faille_bas'], silence: ['silence', null], purification: ['purge', null], soin_canalise: ['soin_prep', null], coup_charge: ['coup_arme', null] }[m.type];
    if (!cle) return null;
    ouv = lister(cle[0]); fer = cle[1] ? lister(cle[1]) : [];
    if (!ouv.length) return null;
    for (i = 1; i < ouv.length; i++) gaps.push(ouv[i].t - ouv[i - 1].t);
    ouv.forEach(function (z) {
      if (cle[1]) { for (var q = 0; q < fer.length; q++) if (fer[q].t > z.t) { longs.push(fer[q].t - z.t); break; } }
      else if (z.v) longs.push(z.v);
    });
    var gap = gaps.length ? mediane(gaps) : (m.intervalle > 0 ? m.intervalle : 10);
    return { type: m.type, t0: ouv[0].t, gap: gap, d: longs.length ? mediane(longs) : (m.duree > 0 ? m.duree : 3), n: ouv.length };
  }

  function classeCompetences(a) { return AG.competences.deClasse(a && a.cls); }

  function conseils(st, a, b, opts) {
    a = a || {}; b = b || {};
    var C = [], X = st._X, xa = X.a, cote = st.a, duree = st.duree, total = cote.degats.total, sks = cote.competences, pvMax = cote.pvMax;
    var dpm = 0, depTot = 0, degTot = 0;
    sks.forEach(function (sk) { if (sk.deg > 0) { degTot += sk.deg; depTot += sk.manaDep; } });
    dpm = depTot > 0 ? degTot / depTot : 0;
    var ancre = ancreMeca(st, X), chaines = [], utilises = {};
    function moy(l) { return l.length ? l.reduce(function (s, v) { return s + v; }, 0) / l.length : 0; }
    function gainOff(g) { return '≈ +' + fmt(g) + ' dégâts (' + pc(g / Math.max(1, total)) + ' de ton total)'; }
    function gainDef(g) { return '≈ ' + fmt(g) + ' points de vie épargnés'; }
    function ajouterC(c) { if (c.gain > 0 || c.force) C.push(c); }
    function meilleurAjout(exclus, priorite) {
      var cands = classeCompetences(a).filter(function (d) { return !xa.sk[d.id] && exclus.indexOf(d.id) < 0; });
      cands.sort(function (p, q) {
        function v(d) { var fx = d.fx; return (fx.deg ? fx.deg * (fx.coups || 1) * (fx.conso ? 1.2 : 1) : 0.3) / d.recharge + (d.ordre <= 3 ? 0.02 : 0); }
        return v(q) - v(p);
      });
      return cands[0] || null;
    }
    /** Valeur estimée d'une compétence en dégâts équivalents : ses dégâts, les combos qu'elle permet, ce qu'elle protège ou renforce. */
    function degatsDans(xx, iv, filtre) { var t2 = 0; xx.evtsDeg.forEach(function (z) { if (dans(iv, z.t) && (!filtre || filtre(z))) t2 += z.deg; }); return t2; }
    function valeur(sk) {
      var fx = sk.def.fx, v = sk.deg, ex = 0, fac, val;
      if (sk.def.pose) sks.forEach(function (q) { if (q.def.consomme === sk.def.pose) ex += q.combos * (q.moyenDeg > 0 ? q.moyenDeg : 0) * (1 - 1 / q.def.fx.conso.mult); });
      v += ex;
      if (sk.attaque) { val = fx.bonus.degats > 0 ? fx.bonus.degats * sk.m : fx.bonus.critique * sk.m * (AG.combat.R.CRIT_MULT - 1); v += sk.couvertDeg * val / (1 + val); }
      if (fx.bonus && fx.bonus.vitesse > 0 && !sk.attaque) v += degatsDans(xa, sk.bonusIv, function (z) { return z.key === 'base'; }) * fx.bonus.vitesse * sk.m / (1 + fx.bonus.vitesse * sk.m);
      if (fx.bonus && fx.bonus.vitesse > 0 && sk.attaque) v += degatsDans(xa, sk.bonusIv, function (z) { return z.key === 'base'; }) * fx.bonus.vitesse * sk.m / (1 + fx.bonus.vitesse * sk.m);
      if (fx.bonus && fx.bonus.esquive) v += degatsDans(X.b, sk.bonusIv) * fx.bonus.esquive * sk.m * 0.6;
      if (fx.bonus && fx.bonus.subis) { val = Math.abs(fx.bonus.subis) * sk.m; v += degatsDans(X.b, sk.bonusIv) * val / (1 - Math.min(0.8, val)) * 0.6; }
      if (fx.malus && fx.malus.degats) { val = Math.abs(fx.malus.degats) * sk.m; v += degatsDans(X.b, sk.malusIv) * val / (1 - Math.min(0.8, val)) * 0.6; }
      if (fx.malus && fx.malus.aveugle) v += degatsDans(X.b, sk.malusIv) * fx.malus.aveugle * sk.m * 0.6;
      if (fx.bouclier) v += sk.bouclier.absorbe * 0.6;
      if (fx.soin || fx.soinPv) v += sk.soinUtile * 0.6;
      if (sk.stunS > 0) v += sk.stunS * (X.b.totalDeg / duree) * 0.6;
      return v;
    }
    sks.forEach(function (sk) { sk.valeur = valeur(sk); sk.valeurParMana = sk.manaDep > 0 ? sk.valeur / sk.manaDep : null; });
    function meilleurParMana(sauf) { var m2 = 0; sks.forEach(function (q) { if (q.id !== sauf && q.valeurParMana > m2) m2 = q.valeurParMana; }); return m2; }
    function plusFaible(exclus) {
      var l = sks.filter(function (sk) { return exclus.indexOf(sk.id) < 0; });
      if (!l.length) return null;
      l.sort(function (p, q) { return (p.valeurParMana == null ? 1e9 : p.valeurParMana) - (q.valeurParMana == null ? 1e9 : q.valeurParMana); });
      return l[0];
    }

    // ---- R1 : enchaînements poser -> consommer
    sks.forEach(function (c) {
      var d = c.def, etat = d.consomme, posers, P, manques, vidAvg, comboAvg, mult, gain, exp, pr, constat, reglage, plan, ent, pi, reglages, ajout, retrait, lancersC, nEt;
      if (!etat || c.lancers < 1 || duree < 6) return;
      posers = sks.filter(function (p) { return p.def.pose === etat; });
      exp = 0; posers.forEach(function (p) { exp += p.etat.expires + p.etat.purges; });
      manques = Math.max(c.vides, exp);
      var posesTot = posers.reduce(function (s, p) { return s + p.etat.poses; }, 0);
      if (!(c.vides >= 2 || (c.vides >= 1 && c.vides / c.lancers >= 0.34) || (exp >= 2 && posesTot > 0 && exp / posesTot >= 0.3 && c.lancers >= 2))) return;
      var combos = c.casts.filter(function (z) { return z.genre === 'combo'; }).map(function (z) { return z.deg; });
      var vides = c.casts.filter(function (z) { return z.genre === 'vide' && !z.esq; }).map(function (z) { return z.deg; });
      mult = d.fx.conso.mult;
      vidAvg = vides.length ? moy(vides) : (combos.length ? moy(combos) / mult : c.moyenDeg);
      comboAvg = vidAvg * mult;
      gain = manques * vidAvg * (mult - 1);
      nEt = nomEtat(etat);
      constat = nomComp(c.id) + ' : ' + pl(c.vides, 'lancer', 'lancers') + ' à vide sur ' + fmt(c.lancers) + ' (aucun ' + nEt + ' à consommer).';
      if (exp > 0) constat += ' ' + pl(exp, nEt + ' posé par ' + (posers[0] ? nomComp(posers[0].id) : 'toi') + ' a expiré', nEt + ' posés ont expiré') + ' sans être consommé' + (exp > 1 ? 's' : '') + '.';
      constat += ' Un combo frappe ×' + U.dec(mult, 1) + ' : ' + fmt(vidAvg) + ' dégâts à vide contre ≈ ' + fmt(comboAvg) + ' avec ' + nEt + '.';
      if (!posers.length) {
        ajout = classeCompetences(a).filter(function (q) { return q.pose === etat && !xa.sk[q.id]; })[0];
        if (!ajout) { ajouterC({ id: 'vide_' + c.id, titre: 'Retire ' + nomComp(c.id), constat: constat, reglage: 'Aucune de tes compétences ne pose ' + nEt + ' : retire ' + nomComp(c.id) + ' ou équipe un poseur.', gain: gain * 0.6, gainTxt: gainOff(gain * 0.6), genre: 'offense', reglages: [{ comp: c.id, retirer: true }], comps: [c.id] }); return; }
        retrait = plusFaible([c.id]);
        reglages = [{ comp: ajout.id, ajouter: true, mode: 'auto', prio: 1 }];
        if (sks.length >= 5 && retrait) reglages.push({ comp: retrait.id, retirer: true });
        reglage = 'Équipe ' + ajout.nom + ' (pose ' + nEt + ', ' + ajout.mana + ' mana)' + (sks.length >= 5 && retrait ? ' à la place de ' + retrait.nom : '') + ', en priorité 1 : sans lui, ' + nomComp(c.id) + ' ne trouve jamais ' + nEt + ' à consommer.';
        ajouterC({ id: 'chaine_' + c.id, titre: 'Donne un poseur à ' + nomComp(c.id), constat: constat, reglage: reglage, gain: gain * 0.8, gainTxt: gainOff(gain * 0.8), genre: 'offense', reglages: reglages, comps: [c.id, ajout.id] });
        return;
      }
      posers.sort(function (p, q) { return q.etat.poses - p.etat.poses; });
      P = posers[0];
      var liste = [{ sk: P, role: 'pose' }];
      // bonus d'attaque qui couvre mal les combos : inséré dans la même chaîne
      var B = sks.filter(function (z) { return z.attaque && z.def.fx.bonus.degats > 0 && (z.mode === 'timer' || (z.totalCombos >= 2 && z.couvertCombos / z.totalCombos <= 0.6)); })[0];
      if (B) liste.push({ sk: B, role: 'bonus' });
      liste.push({ sk: c, role: 'conso' });
      plan = planTimers(xa, liste, ancre, chaines.length * 1.5);
      ent = plan.entrees.filter(function (e) { return !memeTimer(e.sk, e); });
      if (!ent.length) return;
      chaines.push({ plan: plan, conso: c, pose: P, bonus: B });
      liste.forEach(function (r) { utilises[r.sk.id] = true; });
      // variantes testées par simulation : cycle serré, cycle détendu, ou seul le consommateur en timer pour suivre le poseur
      var variantes = [{ entrees: plan.entrees, T: plan.T, note: plan.note, cout: plan.cout }];
      var plan2 = planTimers(xa, liste, ancre, chaines.length * 1.5 - 1.5);
      if (!ancre) { // sans mécanique à suivre, on propose aussi un cycle plus lâche
        var l2 = plan2.entrees.map(function (e) { return { sk: e.sk, role: e.role, debut: e.debut, intervalle: Math.round((e.intervalle + 1.5) * 10) / 10 }; });
        variantes.push({ entrees: l2, T: plan2.T + 1.5, note: null, cout: plan2.cout });
      }
      var pc2 = P.casts.filter(function (z) { return !z.esq; }).map(function (z) { return z.t; });
      if (pc2.length) {
        var gp = []; for (var q2 = 1; q2 < pc2.length; q2++) gp.push(pc2[q2] - pc2[q2 - 1]);
        var iv4 = ceil5(Math.max(gp.length ? mediane(gp) : P.rechEff + 0.2, c.rechEff + 0.3)), db4 = ceil5(pc2[0] + 0.9);
        variantes.push({ entrees: [{ sk: c, role: 'conso', debut: db4, intervalle: iv4 }], T: iv4, note: null, cout: c.mana, suivre: P });
      }
      var fabriquer = function (v) {
        var sens = v.suivre ? ', pour suivre ' + nomComp(v.suivre.id) : '';
        var t1 = phraseTimers(v.entrees).join(' ; ');
        return maj1(t1) + sens + '.' + (v.note ? ' Les lancers tombent ' + v.note + '.' : '') + (v.entrees.length > 1 ? ' Le cycle de ' + s1(v.T) + ' coûte ' + fmt(v.cout) + ' mana pour ' + fmt(xa.regen * v.T) + ' régénérés.' : '');
      };
      ajouterC({ id: 'chaine_' + c.id, titre: 'Cale ' + nomComp(c.id) + ' sur ' + nomComp(P.id), constat: constat, reglage: fabriquer(variantes[0]), gain: gain, gainTxt: gainOff(gain), genre: 'offense',
        reglages: reglagesTimers(variantes[0].entrees), comps: [c.id, P.id], variantes: variantes.map(function (v) { return { reglages: reglagesTimers(v.entrees), reglage: fabriquer(v) }; }) });
    });

    // ---- R2 : poseur sans consommateur
    sks.forEach(function (p) {
      var etat = p.def.pose, consommateur, ajout, exp, gain, retrait, reglages;
      if (!etat || p.def.fx.deg === undefined && false) return;
      if (sks.some(function (z) { return z.def.consomme === etat; })) return;
      exp = p.etat.expires + p.etat.purges;
      if (p.etat.poses < 3 || exp < 3) return;
      ajout = classeCompetences(a).filter(function (q) { return q.consomme === etat && !xa.sk[q.id]; })[0];
      if (!ajout) return;
      var unit = xa.f.degatsAttaque * ajout.fx.deg * ajout.fx.conso.mult * facteurNiv(1);
      gain = Math.min(exp, Math.floor(duree / Math.max(ajout.recharge * xa.f.recharge, 1)) + 1) * unit * 0.8;
      retrait = sks.length >= 5 ? plusFaible([p.id]) : null;
      reglages = [{ comp: ajout.id, ajouter: true, mode: 'auto', prio: 2 }];
      if (retrait) reglages.push({ comp: retrait.id, retirer: true });
      ajouterC({ id: 'sansconso_' + p.id, titre: 'Consomme ce que ' + nomComp(p.id) + ' pose',
        constat: nomComp(p.id) + ' a posé ' + nomEtat(etat) + ' ' + pl(p.etat.poses, 'fois', 'fois') + ' et ' + exp + ' ont expiré sans être consommés : aucune de tes compétences ne le consomme.',
        reglage: 'Équipe ' + ajout.nom + ' (consomme ' + nomEtat(etat) + ', coup ×' + U.dec(ajout.fx.conso.mult, 1) + ')' + (retrait ? ' à la place de ' + retrait.nom : '') + ', en priorité 2, juste derrière ' + nomComp(p.id) + '.',
        gain: gain, gainTxt: gainOff(gain), genre: 'offense', reglages: reglages, comps: [p.id, ajout.id] });
    });

    // ---- R5 : bonus d'attaque mal placé
    sks.forEach(function (B) {
      var fb = B.attaque && B.def.fx.bonus, nonCov, cov, tot, gain, ch, debut, interv, combos, t1, gaps, k, val, fac, reglages, reglage;
      if (!fb) return;
      tot = B.totalCombos; cov = B.couvertCombos;
      if (tot < 2 || cov / tot > 0.6 || B.lancers < 1) return;
      fac = fb.degats > 0 ? fb.degats * B.m : fb.critique > 0 ? fb.critique * B.m * (AG.combat.R.CRIT_MULT - 1) : 0;
      var combosAll = []; sks.forEach(function (z) { z.casts.forEach(function (c) { if (c.genre === 'combo') combosAll.push(c); }); });
      combosAll.sort(function (p, q) { return p.t - q.t; });
      var moyCombo = moy(combosAll.map(function (c) { return c.deg; }));
      gain = (tot - cov) * moyCombo * fac / (1 + fac) * 0.9;
      ch = chaines.filter(function (q) { return q.bonus && q.bonus.id === B.id; })[0];
      if (ch) {
        var e = ch.plan.entrees.filter(function (z) { return z.sk.id === B.id; })[0];
        debut = e.debut; interv = e.intervalle;
        reglage = 'Passe ' + nomComp(B.id) + ' en timer : premier lancer à ' + s1(debut) + ', intervalle ' + s1(interv) + ' (calé sur la chaîne ci-dessus, 0,5 s avant ' + nomComp(ch.conso.id) + ').';
        if (utilises[B.id]) { // le conseil de chaîne contient déjà le bonus : on le précise seulement
          C.forEach(function (c) { if (c.id === 'chaine_' + ch.conso.id) { c.gain += gain; c.gainTxt = gainOff(c.gain); c.constat += ' Ton bonus ' + nomComp(B.id) + ' ne couvrait que ' + cov + ' de tes ' + tot + ' combos.'; } });
          return;
        }
      } else {
        t1 = combosAll[0].t; gaps = []; for (k = 1; k < combosAll.length; k++) gaps.push(combosAll[k].t - combosAll[k - 1].t);
        var g = gaps.length ? mediane(gaps) : B.rechEff;
        debut = Math.max(0.5, ceil5(t1 - 0.5 - 0.0)); if (debut > t1 - 0.4) debut = Math.max(0.5, debut - 0.5);
        interv = Math.max(ceil5(B.rechEff + 0.3), ceil5(g));
        var pas = Math.ceil(B.rechEff / g - 1e-9);
        if (pas > 1 && gaps.length) interv = ceil5(Math.max(B.rechEff + 0.3, g * pas));
        reglage = 'Passe ' + nomComp(B.id) + ' en timer : premier lancer à ' + s1(debut) + ' (0,5 s avant ton premier combo, à ' + mmss(t1) + '), intervalle ' + s1(interv) + '.';
        if (B.def.fx.bonus.duree && interv > g * 1.5) reglage += ' Il durera ' + s1(B.def.fx.bonus.duree) + ' : un combo sur ' + Math.max(1, Math.round(interv / g)) + ' sera couvert.';
      }
      ajouterC({ id: 'bonus_' + B.id, titre: 'Cale ' + nomComp(B.id) + ' sur tes combos',
        constat: 'Ton bonus ' + nomComp(B.id) + ' ne couvrait que ' + cov + ' de tes ' + tot + ' combos (actif ' + s1(B.bonusS) + ' sur ' + s1(duree) + ', ' + pc(B.bonusPart) + ' du combat).',
        reglage: reglage, gain: gain, gainTxt: gainOff(gain), genre: 'offense', reglages: [{ comp: B.id, mode: 'timer', debut: debut, intervalle: interv }], comps: [B.id] });
    });

    // ---- R3 : mana plein
    (function () {
      var plein = cote.mana.pleinS, gasp = cote.mana.gaspille, prop = [], extra = 0, gain = 0, reglages = [], reglage = '', ajout;
      if (plein < Math.max(6, 0.12 * duree)) return;
      sks.forEach(function (sk) {
        if (sk.mode !== 'timer' || sk.intervalle <= 0 || sk.intervalle < sk.rechEff + 1.5) return;
        var nv = ceil5(sk.rechEff + 0.3), n0 = Math.floor((duree - sk.debut) / sk.intervalle) + 1, n1 = Math.floor((duree - sk.debut) / nv) + 1;
        if (n1 <= n0) return;
        prop.push({ sk: sk, nv: nv, plus: n1 - n0 });
      });
      var constat = 'Tu as passé ' + s1(plein) + ' à mana plein (' + pc(cote.mana.pleinPart) + ' du combat) : environ ' + fmt(gasp) + ' mana de régénération perdus.';
      if (prop.length) {
        prop.forEach(function (q) { extra += q.plus; gain += Math.min(q.plus, gasp / Math.max(1, q.sk.mana)) * q.sk.moyenDeg; reglages.push({ comp: q.sk.id, mode: 'timer', debut: q.sk.debut, intervalle: q.nv }); });
        reglage = maj1(prop.map(function (q) { return 'raccourcis l\'intervalle de ' + nomComp(q.sk.id) + ' de ' + s1(q.sk.intervalle) + ' à ' + s1(q.nv) + ' (recharge effective ' + s1(q.sk.rechEff) + ')'; }).join(' ; ')) + '.';
      } else {
        ajout = meilleurAjout([]);
        if (sks.length < 5 && ajout) {
          reglage = 'Si un emplacement est libre, ajoute ' + ajout.nom + ' (' + ajout.mana + ' mana, recharge ' + s1(ajout.recharge * xa.f.recharge) + ') : tu n\'as équipé que ' + pl(sks.length, 'compétence', 'compétences') + ' et ton mana déborde.';
          reglages.push({ comp: ajout.id, ajouter: true, mode: 'auto', prio: sks.length + 1 });
          gain = Math.min(gasp / Math.max(1, ajout.mana), duree / Math.max(1, ajout.recharge * xa.f.recharge)) * (ajout.fx.deg ? xa.f.degatsAttaque * ajout.fx.deg * (ajout.fx.coups || 1) : 0) * 0.8;
        } else if (ajout) {
          var faible = plusFaible([]);
          reglage = 'Tes compétences sont déjà lancées dès que leur recharge le permet : remplace ' + (faible ? nomComp(faible.id) + ' (' + faible.mana + ' mana)' : 'la moins rentable') + ' par ' + ajout.nom + ' (' + ajout.mana + ' mana) pour dépenser ce mana.';
          if (faible) { reglages.push({ comp: faible.id, retirer: true }); reglages.push({ comp: ajout.id, ajouter: true, mode: 'auto', prio: faible.prio || 3 }); }
          gain = Math.min(gasp / Math.max(1, ajout.mana), duree / Math.max(1, ajout.recharge * xa.f.recharge)) * (ajout.fx.deg ? xa.f.degatsAttaque * ajout.fx.deg * (ajout.fx.coups || 1) : 0) * 0.5;
        } else return;
      }
      ajouterC({ id: 'mana_plein', titre: 'Dépense ton mana', constat: constat, reglage: reglage, gain: gain, gainTxt: gain > 0 ? gainOff(gain) : null, genre: 'mana', reglages: reglages, comps: reglages.map(function (r) { return r.comp; }) });
    })();

    // ---- R4 : lancers retardés par le manque de mana
    (function () {
      var n = 0, sec = 0, pire = null, gain = 0, protege = {};
      sks.forEach(function (sk) {
        n += sk.retards.mana; sec += sk.retards.parCause.mana;
        gain += Math.min(sk.retards.parCause.mana / sk.rechEff, sk.retards.mana) * sk.moyenDeg;
        if (!pire || sk.retards.parCause.mana > pire.retards.parCause.mana) pire = sk;
        if (sk.def.consomme && sk.combos > 0) { protege[sk.id] = 1; sks.forEach(function (p) { if (p.def.pose === sk.def.consomme) protege[p.id] = 1; }); }
      });
      if (n < 2 || sec < 4) return;
      var retrait = plusFaible(Object.keys(protege)), best = meilleurParMana(retrait ? retrait.id : null);
      if (!retrait || retrait.valeurParMana == null || retrait.valeurParMana > 0.45 * best) return;
      ajouterC({ id: 'mana_manque', titre: 'Ton mana te limite',
        constat: pl(n, 'lancer a attendu', 'lancers ont attendu') + ' du mana, ' + s1(sec) + ' d\'attente cumulée (surtout ' + nomComp(pire.id) + ') ; tu as dépensé ' + fmt(cote.mana.depense) + ' mana pour ' + fmt(cote.mana.regenere + cote.mana.depart) + ' disponibles.',
        reglage: 'Retire ' + nomComp(retrait.id) + ' (' + retrait.mana + ' mana pour un effet estimé à ' + U.dec(retrait.valeurParMana || 0, 1) + ' dégâts équivalents par point de mana, contre ' + U.dec(best, 1) + ' pour ta meilleure) : ton mana ira aux compétences qui rapportent le plus.',
        gain: gain, gainTxt: gainOff(gain), genre: 'mana', reglages: [{ comp: retrait.id, retirer: true }], comps: [pire.id] });
    })();

    // ---- R6 : soins en trop
    sks.forEach(function (sk) {
      if (sk.soinN < 2 || sk.soinPot <= 0 || sk.soinTrop / sk.soinPot < 0.3) return;
      var ajout = meilleurAjout([sk.id]), gain = sk.soinTrop / sk.soinPot * sk.manaDep * dpm, reglages = [{ comp: sk.id, retirer: true }], reglage;
      if (sk.mode === 'timer') {
        reglage = 'Remets ' + nomComp(sk.id) + ' en auto : elle ne part alors que sous ' + pc(sk.def.fx.auto ? sk.def.fx.auto.pvSous : 0.7) + ' de vie.';
        reglages = [{ comp: sk.id, mode: 'auto', prio: 1 }];
      } else if (ajout) {
        reglage = 'Un soin te rend jusqu\'à ' + pc(sk.soinPot / sk.soinN / pvMax) + ' de ta vie maximale, trop pour les coups que tu reçois : remplace ' + nomComp(sk.id) + ' par ' + ajout.nom + ' (' + ajout.mana + ' mana).';
        reglages.push({ comp: ajout.id, ajouter: true, mode: 'auto', prio: sk.prio || 3 });
      } else reglage = 'Retire ' + nomComp(sk.id) + ' si tu peux te passer de soin.';
      ajouterC({ id: 'soin_' + sk.id, titre: nomComp(sk.id) + ' soigne dans le vide',
        constat: nomComp(sk.id) + ' : ' + sk.soinNTrop + ' soin' + (sk.soinNTrop > 1 ? 's' : '') + ' sur ' + sk.soinN + ' dépassai' + (sk.soinNTrop > 1 ? 'ent' : 't') + ' ta vie maximale : ' + fmt(sk.soinTrop) + ' points de vie perdus sur ' + fmt(sk.soinPot) + ' possibles.',
        reglage: reglage, gain: gain, gainTxt: gain > 0 ? gainOff(gain) : null, genre: 'defense', reglages: reglages, comps: [sk.id] });
    });

    // ---- R7 : boucliers perdus
    sks.forEach(function (sk) {
      var bo = sk.bouclier, perdu, gain, ancrage, debut, interv, reglage, reglages;
      if (!sk.def.fx.bouclier || bo.lances < 2 || bo.accorde <= 0) return;
      perdu = bo.perdu + bo.reste;
      if (perdu / bo.accorde < 0.5) return;
      gain = perdu / bo.accorde * sk.manaDep * dpm;
      // meilleur moment : la fenêtre de la durée du bouclier où l'adversaire frappe le plus fort
      var dureeB = sk.def.fx.bouclier.duree, deg = X.b.evtsDeg, best = 0, t0 = 0.5, q, z, s2;
      for (q = 0; q < deg.length; q++) { s2 = 0; for (z = q; z < deg.length && deg[z].t < deg[q].t + dureeB; z++) s2 += deg[z].deg; if (s2 > best) { best = s2; t0 = deg[q].t; } }
      debut = Math.max(0.5, ceil5(t0 - 0.5)); interv = ceil5(sk.rechEff + 0.3);
      var coup = st.mecanique && st.mecanique.type === 'coup_charge' && ancre ? ancre : null;
      if (coup) { debut = Math.round((coup.t0 + 0.5) * 10) / 10; interv = coup.gap * Math.max(1, Math.ceil((sk.rechEff + 0.1) / coup.gap)); }
      reglage = 'Passe ' + nomComp(sk.id) + ' en timer : premier lancer à ' + s1(debut) + ', intervalle ' + s1(interv) + (coup ? ' pour qu\'il couvre chaque coup chargé.' : ' (la fenêtre de ' + s1(dureeB) + ' où l\'adversaire t\'a le plus frappé commence vers ' + mmss(t0) + ').');
      ajouterC({ id: 'bouclier_' + sk.id, titre: nomComp(sk.id) + ' protège trop peu',
        constat: nomComp(sk.id) + ' : ' + pl(bo.lances, 'bouclier', 'boucliers') + ' pour ' + fmt(bo.accorde) + ' de protection, ' + fmt(bo.absorbe) + ' absorbés (' + pc(bo.absorbe / bo.accorde) + ') et ' + fmt(perdu) + ' perdus à l\'expiration.',
        reglage: reglage, gain: Math.max(gain, bo.absorbe * 0.3), gainTxt: gainOff(Math.max(gain, bo.absorbe * 0.3)), genre: 'defense', reglages: [{ comp: sk.id, mode: 'timer', debut: debut, intervalle: interv }], comps: [sk.id] });
    });

    // ---- R8 : mécaniques de l'adversaire
    (function () {
      var m = st.mecanique, mq = st.mecaniques[0], x = X.b, stun = sks.filter(function (z) { return z.def.fx.etourdit; })[0], poseur, gain, reglage, reglages, ajout, t0, gap, plan;
      if (!m || !mq || !ancre) return;
      if (m.type === 'coup_charge' && mq.encaisses >= 2) {
        t0 = ancre.t0; gap = ancre.gap;
        gain = mq.deg;
        if (stun) {
          var k = Math.max(1, Math.ceil((stun.rechEff + 0.1) / gap)), interv = Math.round(gap * k * 10) / 10;
          reglage = 'Passe ' + nomComp(stun.id) + ' en timer : premier lancer à ' + s1(t0 + 0.5) + ', intervalle ' + s1(interv) + ' : il tombe 0,5 s après l\'armement et brise le coup' + (k > 1 ? ' (un sur ' + k + ' : la recharge effective est de ' + s1(stun.rechEff) + ')' : '') + '.';
          reglages = [{ comp: stun.id, mode: 'timer', debut: Math.round((t0 + 0.5) * 10) / 10, intervalle: interv }];
          gain = mq.deg / k;
        } else {
          ajout = classeCompetences(a).filter(function (q) { return q.fx.etourdit && !xa.sk[q.id]; })[0];
          if (!ajout) return;
          var faible = sks.length >= 5 ? plusFaible([]) : null;
          var iv2 = Math.round(gap * Math.max(1, Math.ceil((ajout.recharge * xa.f.recharge + 0.1) / gap)) * 10) / 10;
          reglage = 'Équipe ' + ajout.nom + (faible ? ' à la place de ' + faible.nom : '') + ' en timer : premier lancer à ' + s1(t0 + 0.5) + ', intervalle ' + s1(iv2) + ' (étourdissement de ' + s1(ajout.fx.etourdit) + ' pendant qu\'il arme son coup).';
          reglages = []; if (faible) reglages.push({ comp: faible.id, retirer: true });
          reglages.push({ comp: ajout.id, ajouter: true, mode: 'timer', debut: Math.round((t0 + 0.5) * 10) / 10, intervalle: iv2 });
        }
        ajouterC({ id: 'meca_coup', titre: 'Brise ses coups chargés',
          constat: 'Tu as encaissé ' + pl(mq.encaisses, 'coup chargé', 'coups chargés') + ' sur ' + mq.n + ' armés (' + fmt(mq.deg) + ' dégâts, le plus fort ' + fmt(mq.plusGros) + '), ' + mq.brises + ' brisé' + (mq.brises > 1 ? 's' : '') + '.',
          reglage: reglage, gain: gain, gainTxt: gainDef(gain), genre: 'defense', reglages: reglages, comps: stun ? [stun.id] : [] });
      }
      if (m.type === 'soin_canalise' && mq.acheves >= 1) {
        poseur = sks.filter(function (z) { return z.def.pose; }).sort(function (p, q) { return p.rechEff - q.rechEff; })[0] || stun;
        if (!poseur) return;
        var iv3 = ceil5(Math.max(ancre.gap, poseur.rechEff + 0.3)), debut3 = Math.round((ancre.t0 + 0.5) * 10) / 10;
        if (iv3 > ancre.gap + 0.01) iv3 = Math.round(ancre.gap * Math.ceil((poseur.rechEff + 0.1) / ancre.gap) * 10) / 10;
        ajouterC({ id: 'meca_soin', titre: 'Interromps ses soins',
          constat: 'Il a préparé ' + pl(mq.n, 'soin', 'soins') + ' : ' + mq.acheves + ' mené' + (mq.acheves > 1 ? 's' : '') + ' à terme, ' + fmt(mq.soin) + ' points de vie rendus, ' + mq.interrompus + ' interrompu' + (mq.interrompus > 1 ? 's' : '') + '.',
          reglage: 'Passe ' + nomComp(poseur.id) + ' en timer : premier lancer à ' + s1(debut3) + ', intervalle ' + s1(iv3) + ' : ' + (poseur.def.pose ? 'l\'état posé' : 'l\'étourdissement') + ' tombe 0,5 s après la préparation et coupe le soin.',
          reglages: [{ comp: poseur.id, mode: 'timer', debut: debut3, intervalle: iv3 }], gain: mq.soin * 0.7, gainTxt: gainDef(mq.soin * 0.7).replace('épargnés', 'à ne pas lui laisser'), genre: 'defense', comps: [poseur.id] });
      }
      if ((m.type === 'bouclier_periodique') && mq.lancersPendant >= 2 && !chaines.length) {
        var top = sks.filter(function (z) { return z.deg > 0; }).sort(function (p, q) { return q.deg - p.deg; }).slice(0, 2);
        if (top.length) {
          plan = planTimers(xa, top.map(function (z, i) { return { sk: z, role: i === 0 ? 'pose' : 'conso' }; }), ancre, 0);
          ajouterC({ id: 'meca_garde', titre: 'Frappe entre ses gardes',
            constat: pl(mq.lancersPendant, 'compétence offensive est partie', 'compétences offensives sont parties') + ' pendant son bouclier : environ ' + fmt(mq.perte) + ' dégâts perdus (' + fmt(mq.degPendant) + ' infligés au lieu de ' + fmt(mq.degPendant + mq.perte) + ').',
            reglage: maj1(phraseTimers(plan.entrees).join(' ; ')) + '.' + (plan.note ? ' Les lancers tombent ' + plan.note + '.' : ''),
            reglages: reglagesTimers(plan.entrees), gain: mq.perte * 0.7, gainTxt: gainOff(mq.perte * 0.7), genre: 'offense', comps: top.map(function (z) { return z.id; }) });
        }
      }
      if (m.type === 'faille' && mq.n >= 2) {
        var cz = sks.filter(function (z) { return z.deg > 0; }).sort(function (p, q) { return q.deg - p.deg; })[0];
        var totComp = 0, dedans = mq.degPendant; X.a.evtsDeg.forEach(function (z) { if (z.key.indexOf('comp:') === 0) totComp += z.deg; });
        var dansComp = 0; X.a.evtsDeg.forEach(function (z) { if (z.key.indexOf('comp:') === 0 && mq.fenetres.some(function (w) { return z.t >= w.d && z.t < w.f; })) dansComp += z.deg; });
        var part = totComp > 0 ? dansComp / totComp : 0, tempsPart = union(mq.fenetres, duree) / duree;
        if (cz && part < tempsPart * 1.6 && totComp > 0) {
          plan = planTimers(xa, [{ sk: cz, role: 'conso' }], ancre, -1.0);
          var gF = (totComp - dansComp) * (m.bonus > 0 ? m.bonus : 0.5) * 0.35;
          ajouterC({ id: 'meca_faille', titre: 'Frappe dans l\'ouverture de sa garde',
            constat: 'Sa garde s\'ouvre ' + pl(mq.n, 'fois', 'fois') + ' (+' + pc(m.bonus > 0 ? m.bonus : 0.5) + ' de dégâts subis) mais seuls ' + pc(part) + ' de tes dégâts de compétence y sont tombés, pour ' + pc(tempsPart) + ' du temps.',
            reglage: maj1(phraseTimers(plan.entrees).join(' ; ')) + '.' + (plan.note ? ' Les lancers tombent ' + plan.note + '.' : ''),
            reglages: reglagesTimers(plan.entrees), gain: gF, gainTxt: gainOff(gF), genre: 'offense', comps: [cz.id] });
        }
      }
      if ((m.type === 'esquive' || m.type === 'regeneration') && ((m.type === 'esquive' && cote.tentatives.sans.n >= 6 && cote.tentatives.sans.esq / cote.tentatives.sans.n > 0.35) || (m.type === 'regeneration' && mq.sansEtat > 0.4))) {
        var posers = sks.filter(function (z) { return z.def.pose; }), couv = 1 - (m.type === 'regeneration' ? mq.sansEtat : 0);
        var tentSans = cote.tentatives.sans, tentAvec = cote.tentatives.avec, gE, reglE, reglagesE = [];
        var autreP = classeCompetences(a).filter(function (q) { return q.pose && !xa.sk[q.id] && !posers.some(function (z) { return z.def.pose === q.pose; }); })[0] || classeCompetences(a).filter(function (q) { return q.pose && !xa.sk[q.id]; })[0];
        if (m.type === 'esquive') {
          gE = tentSans.esq * (cote.degats.base.moyen || 0) * 0.6 + tentSans.esq * 0.5 * (total / Math.max(1, cote.lancers + cote.degats.base.n));
          if (autreP) { reglE = 'Équipe ' + autreP.nom + ' (pose ' + nomEtat(autreP.pose) + ', ' + autreP.mana + ' mana) en plus de ton poseur et mets les deux en priorité 1 et 2 : un état doit toujours peser sur lui.'; reglagesE = [{ comp: autreP.id, ajouter: true, mode: 'auto', prio: 1 }]; }
          else reglE = 'Mets ton poseur d\'état en priorité 1 et ne consomme qu\'à la dernière seconde, pour qu\'un état pèse toujours sur lui.';
          ajouterC({ id: 'meca_esquive', titre: 'Pose un état avant de frapper',
            constat: 'Sans état sur lui, il a esquivé ' + tentSans.esq + ' de tes ' + tentSans.n + ' coups (' + pc(tentSans.esq / tentSans.n) + ') ; avec un état, ' + tentAvec.esq + ' sur ' + tentAvec.n + ' (' + pc(tentAvec.n ? tentAvec.esq / tentAvec.n : 0) + ').',
            reglage: reglE, reglages: reglagesE, gain: gE, gainTxt: gainOff(gE), genre: 'offense', comps: [] });
        } else {
          if (autreP) { reglE = 'Équipe ' + autreP.nom + ' (pose ' + nomEtat(autreP.pose) + ', ' + autreP.mana + ' mana) pour qu\'un état pèse en permanence sur lui.'; reglagesE = [{ comp: autreP.id, ajouter: true, mode: 'auto', prio: 1 }]; }
          else reglE = 'Pose ton état en priorité 1 et retarde la compétence qui le consomme.';
          ajouterC({ id: 'meca_regen', titre: 'Garde un état en permanence sur lui',
            constat: 'Il s\'est régénéré de ' + fmt(mq.soin) + ' points de vie ; aucun état ne pesait sur lui pendant ' + pc(mq.sansEtat) + ' du combat.',
            reglage: reglE, reglages: reglagesE, gain: mq.soin * 0.6, gainTxt: gainDef(mq.soin * 0.6).replace('épargnés', 'à ne pas lui laisser'), genre: 'offense', comps: [] });
        }
      }
      if (m.type === 'riposte' && mq.n >= 3) {
        var rpHit = mq.deg / Math.max(1, mq.n), faible2 = sks.filter(function (z) { return z.deg > 0 && z.moyenDeg < rpHit * 1.2 && z.lancers >= 2; }).sort(function (p, q) { return p.moyenDeg - q.moyenDeg; })[0];
        if (faible2) {
          var gR = faible2.lancers * (rpHit - faible2.moyenDeg * 0.3);
          ajouterC({ id: 'meca_riposte', titre: 'Cette compétence te coûte plus qu\'elle ne rapporte',
            constat: 'Chaque compétence qui le touche déclenche une riposte de ' + fmt(rpHit) + ' dégâts en moyenne ; ' + nomComp(faible2.id) + ' n\'en inflige que ' + fmt(faible2.moyenDeg) + ' (' + pl(faible2.lancers, 'lancer', 'lancers') + ').',
            reglage: 'Retire ' + nomComp(faible2.id) + ' : garde les compétences qui frappent bien plus fort que sa riposte, de préférence en combo.', reglages: [{ comp: faible2.id, retirer: true }],
            gain: Math.max(0, gR), gainTxt: gainDef(Math.max(0, gR)), genre: 'defense', comps: [faible2.id] });
        }
      }
    })();

    // ---- R9 : compétence presque jamais lancée
    sks.forEach(function (sk) {
      if (sk.def.fx.auto || sk.def.consomme || sk.possibles < 3 || sk.lancers > 0 || utilises[sk.id]) return;
      if (sk.mode === 'timer' && sk.lancers >= sk.prevusTimer) return;
      var causes = sk.retards.parCause, cause = Object.keys(causes).sort(function (p, q) { return causes[q] - causes[p]; })[0];
      var degEst = sk.def.fx.deg ? xa.f.degatsAttaque * sk.def.fx.deg * (sk.def.fx.coups || 1) * sk.m : 0, gain = sk.possibles * 0.5 * degEst, interv = ceil5(sk.rechEff + 0.3);
      if (cause === 'mana') return; // déjà traité
      var reglage = sk.mode === 'timer' ? 'Raccourcis son intervalle à ' + s1(interv) + ' (recharge effective ' + s1(sk.rechEff) + ').' : 'Passe-la en timer : premier lancer à 1 s, intervalle ' + s1(interv) + ' : un timer passe avant les compétences en auto.';
      ajouterC({ id: 'rare_' + sk.id, titre: fem(sk.id) ? nomComp(sk.id) + ' reste inutilisée' : nomComp(sk.id) + ' reste inutilisé',
        constat: nomComp(sk.id) + ' n\'a jamais été ' + lancee(sk.id) + ' alors que ' + sk.possibles + ' lancers étaient possibles en ' + s1(duree) + (cause && causes[cause] > 0 ? ' (retards dus à : ' + ({ etourdissement: 'l\'étourdissement', silence: 'le silence', ordre: 'une compétence prioritaire' }[cause] || cause) + ')' : '') + '.',
        reglage: reglage, reglages: [{ comp: sk.id, mode: 'timer', debut: sk.mode === 'timer' ? sk.debut : 1, intervalle: interv }], gain: gain, gainTxt: gain > 0 ? gainOff(gain) : null, genre: 'offense', comps: [sk.id] });
    });

    // ---- R10 : intervalle plus court que la recharge
    sks.forEach(function (sk) {
      var nb = sk.casts.filter(function (c) { return c.decalRecharge > 0.5; }).length;
      if (sk.mode !== 'timer' || sk.retards.recharge < 3 || nb < 2 || utilises[sk.id]) return;
      var interv = ceil5(sk.rechEff + 0.3), gain = nb * 0.3 * sk.moyenDeg;
      ajouterC({ id: 'serre_' + sk.id, titre: 'L\'intervalle de ' + nomComp(sk.id) + ' est trop court',
        constat: nomComp(sk.id) + ' : intervalle ' + s1(sk.intervalle) + ' pour une recharge effective de ' + s1(sk.rechEff) + ' : ' + nb + ' lancers ont attendu la recharge, ' + s1(sk.retards.recharge) + ' de décalage cumulé.',
        reglage: 'Passe l\'intervalle à ' + s1(interv) + ' : le lancer part pile à l\'heure prévue et ne bloque plus les autres timers.',
        reglages: [{ comp: sk.id, mode: 'timer', debut: sk.debut, intervalle: interv }], gain: gain, gainTxt: gainOff(gain), genre: 'offense', comps: [sk.id], force: gain <= 0 });
    });

    // ---- tri, sélection
    C = C.filter(function (c) { return c.force || (c.genre === 'defense' ? c.gain / Math.max(1, pvMax) >= 0.03 : c.gain / Math.max(1, total) >= 0.02); });
    C.sort(function (p, q) { return q.gain - p.gain; });
    var vus = {}, final = [], touches = {};
    C.forEach(function (c) {
      var ids = (c.reglages || []).map(function (r) { return r.comp; });
      if (final.length >= 8 || vus[c.id]) return;
      if (ids.some(function (id) { return touches[id]; })) return;   // deux conseils ne règlent pas la même compétence
      vus[c.id] = 1; ids.forEach(function (id) { touches[id] = 1; }); final.push(c);
    });
    var candidats = final.length;
    // ---- vérification par simulation : un réglage qui n'améliore pas le combat n'est pas proposé
    if (!(opts && opts.verifier === false) && final.length && AG.combat && AG.combat.simuler) final = A.verifier(st, a, b, final, opts);
    final = final.slice(0, 6);
    return conclure(st, final, candidats, opts && opts.verifier === false);
  }

  function conclure(st, final, candidats, sansVerif) {
    var cote = st.a, total = cote.degats.total, duree = st.duree;
    var conso = cote.lancersConso, bits = [];
    if (conso > 0) bits.push(cote.combos + ' ' + (cote.combos > 1 ? 'combos' : 'combo') + ' sur ' + conso);
    bits.push(cote.vides ? pl(cote.vides, 'lancer à vide', 'lancers à vide') : 'aucun lancer à vide');
    if (cote.esquivesEtat > 0) bits.push(pl(cote.esquivesEtat, 'combo esquivé', 'combos esquivés'));
    bits.push(cote.mana.pleinS >= 1 ? s1(cote.mana.pleinS) + ' seulement à mana plein' : 'jamais à mana plein');
    // Sans conseil précis, on ne dit jamais « réglage propre » : seule la comparaison avec d'autres réglages (AG.analyse.chercher) peut le dire.
    if (!final.length) {
      final.push({ id: 'a_comparer', titre: 'Ton réglage n\'est pas encore comparé', constat: maj1(bits.join(', ')) + '. Un seul combat ne dit pas si ton réglage est bon : seule la recherche d\'un meilleur réglage, testée sur d\'autres combats, le dira.',
        reglage: null, gain: 0, gainTxt: null, genre: 'bilan', aComparer: true, action: 'chercher', reglages: [], comps: [] });
    }
    return final;
  }
  A.conseils = conseils;

  /** Rejoue chaque réglage proposé (et ses variantes) sur N combats simulés contre le même adversaire (graines fixes : résultat reproductible)
   *  et ne garde que ceux qui font mieux. Renvoie la liste filtrée, triée par amélioration mesurée, chaque conseil portant `verif`. */
  A.verifier = function (st, a, b, liste, opts) {
    var N = (opts && opts.graines) || 24, SIM = AG.combat.simuler;
    function mesurer(c) {
      var d = 0, e = 0, v = 0, i, r;
      for (i = 0; i < N; i++) {
        r = SIM(c, b, 7001 + i * 131, { sansJournal: true });
        d += r.a.degats / Math.max(1, r.duree); e += r.a.pvFin / Math.max(1, r.a.pvMax) - r.b.pvFin / Math.max(1, r.b.pvMax); v += r.vainqueur === 'a' ? 1 : 0;
      }
      return { dps: d / N, ecart: e / N, vic: v };
    }
    var ref = mesurer(a), res = [];
    liste.forEach(function (c) {
      if (!c.reglages || !c.reglages.length || c.genre === 'bilan') { res.push(c); return; }
      var vars = c.variantes && c.variantes.length ? c.variantes : [{ reglages: c.reglages, reglage: c.reglage }], meilleur = null;
      vars.forEach(function (v) {
        var m = mesurer(A.appliquer(a, { reglages: v.reglages })), g = m.dps / Math.max(1, ref.dps) - 1, de = m.ecart - ref.ecart, score = 0.5 * g + 0.5 * de;
        if (!meilleur || score > meilleur.score) meilleur = { v: v, m: m, g: g, de: de, score: score };
      });
      // Un conseil n'est montré que s'il fait gagner plus de combats sur des graines neuves (jamais celles du combat affiché) : sinon on le retire.
      var seuil = Math.max(2, Math.ceil(N * 0.1));
      if (meilleur.m.vic - ref.vic < seuil) return;
      c.reglages = meilleur.v.reglages; c.reglage = meilleur.v.reglage;
      c.verif = { n: N, gainDps: meilleur.g, dEcart: meilleur.de, dps0: ref.dps, dps1: meilleur.m.dps, vic0: ref.vic, vic1: meilleur.m.vic, score: meilleur.m.vic - ref.vic + 0.1 * meilleur.score };
      c.gainTxt = 'Vérifié sur ' + N + ' combats neufs contre le même adversaire : ' + ref.vic + ' victoires avec ton réglage, ' + meilleur.m.vic + ' avec celui-ci.';
      res.push(c);
    });
    res.sort(function (p, q) { return (q.verif ? q.verif.score : -1) - (p.verif ? p.verif.score : -1); });
    return res;
  };

  // =====================================================================
  //  B2. Recherche d'un meilleur réglage (AG.analyse.chercher)
  // =====================================================================
  /** Intervalle de confiance à 95 % (Wilson) d'une proportion : demi-largeur. */
  A.marge = function (p, n) {
    if (!(n > 0)) return 1;
    var z = 1.96, z2 = z * z;
    return z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / (1 + z2 / n);
  };
  function rngLocal(graine) { var s2 = (graine >>> 0) || 1; return function () { s2 ^= s2 << 13; s2 >>>= 0; s2 ^= s2 >>> 17; s2 ^= s2 << 5; s2 >>>= 0; return s2 / 4294967296; }; }
  /** Réglage interne [{id, mode, debut, intervalle, cond}] (ordre = priorité des compétences en auto) → compétences du moteur. */
  A.versMoteur = function (cfg, niveaux) {
    var p = 0;
    return cfg.map(function (x) {
      var o = { id: x.id, niv: (niveaux && niveaux[x.id]) || x.niv || 1 };
      if (x.mode === 'timer') { o.mode = 'timer'; o.debut = x.debut; o.intervalle = x.intervalle; }
      else { o.mode = 'auto'; o.prio = ++p; if (x.cond) o.cond = x.cond; }
      return o;
    });
  };
  /** Compétences du moteur (ou équipées du joueur) → réglage interne ordonné : timers d'abord, puis autos par priorité. */
  A.depuisMoteur = function (comps) {
    return (comps || []).slice().map(function (c, i) { return { c: c, i: i }; })
      .sort(function (p, q) { return (p.c.mode === 'timer' ? 0 : 1) - (q.c.mode === 'timer' ? 0 : 1) || ((p.c.prio > 0 ? p.c.prio : 99) - (q.c.prio > 0 ? q.c.prio : 99)) || p.i - q.i; })
      .map(function (z) {
        var c = z.c;
        return c.mode === 'timer' ? { id: c.id, mode: 'timer', debut: Number(c.debut) || 0, intervalle: Number(c.intervalle) || 0 } : { id: c.id, mode: 'auto', cond: c.cond || null };
      });
  };
  function timerDefaut(id, rang) { var d = def(id); return { debut: Math.round(rang * 0.5 * 2) / 2, intervalle: Math.max(3, Math.ceil(d.recharge * 0.7 * 2) / 2) }; }
  function copieCfg(c) { return c.map(function (x) { return { id: x.id, mode: x.mode, debut: x.debut, intervalle: x.intervalle, cond: x.cond || null }; }); }
  function cleCfg(c) { return c.map(function (x) { return x.id + (x.mode === 'timer' ? 't' + x.debut + '/' + x.intervalle : 'a' + (x.cond ? x.cond.t + x.cond.v : '')); }).join('|'); }
  var CONDS_TIR = [null, { t: 'pv', v: 0.5 }, { t: 'pv', v: 0.3 }, { t: 'advpv', v: 0.35 }, { t: 'incante', v: null }, { t: 'etourdi', v: null }, { t: 'etat', v: 'marque' }, { t: 'etat', v: 'gele' }, { t: 'etat', v: 'brise' }, { t: 'etat', v: 'enflamme' }];
  /** Condition « évidente » d'une compétence (fenêtre d'étourdissement, exécution) proposée quand on l'équipe. */
  function condNaturelle(id) {
    var d = def(id), fx = d && d.fx;
    if (!fx) return null;
    if (fx.si && fx.si.etourdi) return { t: 'etourdi', v: null };
    if (fx.exec) return { t: 'advpv', v: fx.exec.seuil };
    return null;
  }
  function voisin(cfg, pool, R) {
    var c = copieCfg(cfg), n = c.length, i, j, t, x, m = R(), u, tm, pas;
    if (m < 0.2) {
      u = pool.filter(function (id) { return !c.some(function (y) { return y.id === id; }); });
      if (u.length) {
        i = Math.floor(R() * n); x = u[Math.floor(R() * u.length)];
        c[i] = { id: x, mode: c[i].mode, debut: c[i].debut, intervalle: c[i].intervalle, cond: R() < 0.7 ? condNaturelle(x) : null };
        if (c[i].mode === 'timer') { t = timerDefaut(x, i); c[i].debut = t.debut; c[i].intervalle = t.intervalle; }
      }
    } else if (m < 0.38) {
      if (n > 1) { i = Math.floor(R() * n); do { j = Math.floor(R() * n); } while (j === i); t = c[i]; c[i] = c[j]; c[j] = t; }
    } else if (m < 0.47) {
      i = Math.floor(R() * n); x = c.splice(i, 1)[0]; c.unshift(x);
    } else if (m < 0.57) {
      i = Math.floor(R() * n); x = c[i];
      if (x.mode === 'timer') { x.mode = 'auto'; x.debut = 0; x.intervalle = 0; } else { t = timerDefaut(x.id, i); x.mode = 'timer'; x.debut = t.debut; x.intervalle = t.intervalle; x.cond = null; }
    } else if (m < 0.62) {
      i = Math.floor(R() * n); x = c[i];
      if (x.mode !== 'timer') x.cond = CONDS_TIR[Math.floor(R() * CONDS_TIR.length)];
    } else {
      tm = c.filter(function (y) { return y.mode === 'timer'; });
      if (!tm.length) return c;
      x = tm[Math.floor(R() * tm.length)]; pas = [0.5, 1, 2, 4][Math.floor(R() * 4)] * (R() < 0.5 ? -1 : 1);
      if (R() < 0.4) x.debut = Math.min(30, Math.max(0, Math.round((x.debut + pas) * 2) / 2));
      else x.intervalle = Math.min(60, Math.max(2, Math.round((x.intervalle + pas * 1.5) * 2) / 2));
    }
    return c;
  }
  function tirage(nb, pool, R, pTimer) {
    var p = pool.slice(), c = [], i, x, t;
    for (i = 0; i < nb && p.length; i++) { x = p.splice(Math.floor(R() * p.length), 1)[0]; c.push({ id: x, mode: 'auto', debut: 0, intervalle: 0, cond: null }); }
    c.forEach(function (y, i2) { if (R() < pTimer) { t = timerDefaut(y.id, i2); y.mode = 'timer'; y.debut = t.debut + Math.floor(R() * 3) * 0.5; y.intervalle = t.intervalle + Math.floor(R() * 4) * 0.5; } });
    return c;
  }

  /**
   * Cherche un meilleur réglage pour `a` contre `b` (ou une liste `options.advs`).
   * Recherche par recuit sur `evals` évaluations de `graines` combats (graines de recherche), puis choix entre les meilleurs candidats sur d'autres graines,
   * puis mesure finale (réglage actuel et réglage proposé, mêmes graines, jamais celles de la recherche). Déterministe pour des entrées données.
   * Renvoie un objet de contrôle : { progres (0..1), fini, arrete, resultat, pas(ms), finir(), arreter() }.
   * options : emplacements, connues (ids utilisables), niveaux {id: niveau}, evals (300), graines (12), selection (30), validation (80), tranche (ms par tranche, 20),
   *           manuel (true : pas de planification, à piloter avec pas()/finir()), surProgres(h), surFin(resultat), graine.
   * resultat : { comps (compétences du moteur), cfg (réglage interne), avant:{taux,marge,n}, apres:{taux,marge,n}, gain, meilleur (bool : amélioration sûre), evals, ms }
   */
  A.chercher = function (a, b, options) {
    var o = options || {}, advs = o.advs && o.advs.length ? o.advs : [b], SIM = AG.combat.simuler;
    var cls = a.cls, niv = o.niveaux || {}, depart0 = A.depuisMoteur((a.competences || []).slice(0, 5));
    (a.competences || []).forEach(function (c) { if (c && c.id && niv[c.id] == null) niv[c.id] = Number(c.niv) || 1; });
    var pool = (o.connues && o.connues.length ? o.connues : AG.competences.deClasse(cls).map(function (d) { return d.id; })).filter(function (id) { return !!def(id); });
    depart0.forEach(function (x) { if (pool.indexOf(x.id) < 0) pool.push(x.id); });
    var nb = Math.min(pool.length, Math.max(1, Math.round(o.emplacements || depart0.length || 3)), 5);
    var EV = o.evals || 300, NG = o.graines || 12, NS = o.selection || 30, NV = o.validation || 80, tranche = o.tranche || 20;
    var R = rngLocal(o.graine || (U.hash ? U.hash(cls + '|' + cleCfg(depart0) + '|' + (b && b.nom)) : 4242)), t0 = Date.now(), cache = {};
    var H = { progres: 0, fini: false, arrete: false, resultat: null }, phase = 0, i, cur = null, scCur = 0, best = null, restes = 0, cands = [], dep, selection = [], fait = 0;
    var CIBLE = EV + 12 + 8;
    function cand(cfg) { return Object.assign({}, a, { competences: A.versMoteur(cfg, niv) }); }
    function eval1(cfg, base, n) {
      var w = 0, hp = 0, N = 0, g, k, r, aa = cand(cfg);
      for (k = 0; k < advs.length; k++) for (g = 0; g < n; g++) {
        r = SIM(aa, advs[k], base + 131 * k + g * 7, { sansJournal: true }); if (r.vainqueur === 'a') w++;
        hp += r.a.pvFin / Math.max(1, r.a.pvMax) - r.b.pvFin / Math.max(1, r.b.pvMax); N++;
      }
      return { win: w / N, score: 0.85 * (w / N) + 0.15 * (0.5 + 0.5 * hp / N), n: N };
    }
    function score(cfg) { var k = cleCfg(cfg); if (cache[k] == null) { cache[k] = eval1(cfg, 1000, NG).score; fait++; } return cache[k]; }
    // points de départ : le réglage actuel, le réglage par défaut, quelques tirages
    var departs = [];
    if (depart0.length) departs.push(copieCfg(depart0).slice(0, nb));
    dep = AG.competences.configParDefaut(cls, nb).filter(function (x) { return pool.indexOf(x.id) >= 0; });
    if (dep.length) departs.push(A.depuisMoteur(dep).slice(0, nb));
    for (i = 0; i < 4; i++) departs.push(tirage(nb, pool, R, 0.3));
    var iDep = 0, iter = 0, total = EV - departs.length, T0 = 0.02;
    function majBest(cfg, s) { if (!best || s > best.s) best = { cfg: copieCfg(cfg), s: s }; cands.push({ cfg: copieCfg(cfg), s: s }); if (cands.length > 40) { cands.sort(function (p, q) { return q.s - p.s; }); cands.length = 12; } }
    function unPas() {
      var c2, s2, T;
      if (phase === 0) {
        if (iDep < departs.length) { c2 = departs[iDep++]; s2 = score(c2); majBest(c2, s2); if (!cur || s2 > scCur) { cur = copieCfg(c2); scCur = s2; } return; }
        phase = 1;
      }
      if (phase === 1) {
        if (iter >= total) { phase = 2; return; }
        c2 = voisin(cur, pool, R); iter++;
        if (c2.length !== cur.length) return;
        s2 = score(c2); majBest(c2, s2); T = T0 * (1 - iter / total);
        if (s2 >= scCur - T * R()) { cur = c2; scCur = s2; }
        if (iter % 90 === 0 && best && R() < 0.5) { cur = copieCfg(best.cfg); scCur = best.s; }   // retour au meilleur
        return;
      }
      if (phase === 2) {   // choix parmi les meilleurs sur d'autres graines
        var vus = {}, l = [];
        cands.sort(function (p, q) { return q.s - p.s; });
        cands.forEach(function (z) { var k = cleCfg(z.cfg); if (!vus[k] && l.length < 6) { vus[k] = 1; l.push(z); } });
        if (depart0.length) { var k0 = cleCfg(depart0.slice(0, nb)); if (!vus[k0]) l.push({ cfg: copieCfg(depart0).slice(0, nb), s: 0 }); }
        selection = l.map(function (z) { return { cfg: z.cfg, ev: eval1(z.cfg, 500000, NS) }; });
        selection.sort(function (p, q) { return q.ev.score - p.ev.score; });
        phase = 3; return;
      }
      if (phase === 3) {   // mesure finale, mêmes graines pour l'ancien et le nouveau réglage
        var actuel = depart0.length ? copieCfg(depart0).slice(0, nb) : [], choisi = selection[0].cfg, ea = eval1(actuel, 900000, NV), eb = eval1(choisi, 900000, NV);
        var ga = ea.win, gb = eb.win, meilleur = gb > ga && cleCfg(choisi) !== cleCfg(actuel) && (gb - ga) > 0.5 * (A.marge(ga, ea.n) + A.marge(gb, eb.n)) * 0.5;
        if (!meilleur) { choisi = actuel; gb = ga; eb = ea; }
        H.resultat = { cfg: choisi, comps: A.versMoteur(choisi, niv), avant: { taux: ga, marge: A.marge(ga, ea.n), n: ea.n }, apres: { taux: gb, marge: A.marge(gb, eb.n), n: eb.n },
          gain: gb - ga, meilleur: meilleur, evals: fait, ms: Date.now() - t0, adversaires: advs.length };
        phase = 4; H.fini = true; H.progres = 1; return;
      }
    }
    function progresser() { H.progres = H.fini ? 1 : Math.min(0.99, (phase === 0 ? iDep : phase === 1 ? departs.length + iter : EV + (phase - 1)) / CIBLE); }
    /** Avance pendant `ms` millisecondes au plus (au moins un pas). */
    H.pas = function (ms) {
      var d = Date.now();
      if (H.fini || H.arrete) return H.fini;
      do { unPas(); } while (!H.fini && Date.now() - d < ms);
      progresser();
      if (o.surProgres) o.surProgres(H);
      if (H.fini && o.surFin) o.surFin(H.resultat);
      return H.fini;
    };
    H.finir = function () { while (!H.fini && !H.arrete) unPas(); progresser(); if (o.surProgres) o.surProgres(H); if (H.fini && o.surFin) o.surFin(H.resultat); return H.resultat; };
    H.arreter = function () { H.arrete = true; if (H._t) clearTimeout(H._t); H._t = 0; if (o.surArret) o.surArret(H); };
    H.meilleurProvisoire = function () { return best ? { cfg: best.cfg, comps: A.versMoteur(best.cfg, niv) } : null; };
    if (!o.manuel && typeof setTimeout === 'function') {
      (function boucle() { H._t = 0; if (H.fini || H.arrete) return; H.pas(tranche); if (!H.fini && !H.arrete) H._t = setTimeout(boucle, 0); })();
    }
    return H;
  };

  // =====================================================================
  //  B3. Conditions, chance du combat, estimation d'un duel, lecture d'un réglage
  // =====================================================================
  /** Phrase d'une condition de compétence en automatique (null : aucune). */
  A.texteCond = function (c) {
    if (!c || !c.t) return null;
    switch (c.t) {
      case 'etat': return 'seulement si l\'adversaire est ' + nomEtat(c.v);
      case 'pv': return 'seulement si ta vie est sous ' + pc(c.v);
      case 'advpv': return 'seulement si sa vie est sous ' + pc(c.v);
      case 'incante': return 'seulement s\'il incante ou prépare un coup';
      case 'etourdi': return 'seulement s\'il est étourdi';
      case 'apres': return 'à garder pour après ' + nomComp(c.v);
      case 'vide': return 'même sans l\'état à consommer';
      default: return null;
    }
  };
  /** Une ligne lisible par compétence d'un réglage interne ou d'une liste du moteur. */
  A.lignesReglage = function (comps) {
    var cfg = (comps && comps.length && comps[0].niv != null) || (comps && comps.length && comps[0].prio != null) ? A.depuisMoteur(comps) : (comps || []);
    var rang = 0;
    return cfg.map(function (x) {
      if (x.mode === 'timer') return nomComp(x.id) + ' : timer, premier lancer à ' + s1(x.debut) + ', toutes les ' + s1(x.intervalle);
      rang++;
      var c = A.texteCond(x.cond);
      return nomComp(x.id) + ' : automatique, priorité ' + rang + (c ? ', ' + c : '');
    });
  };
  /** Différences entre le réglage actuel et un réglage proposé, en phrases courtes. */
  A.differences = function (actuel, propose) {
    var a0 = A.depuisMoteur(actuel || []), b0 = A.depuisMoteur(propose || []), L = [], ia = {}, ib = {};
    a0.forEach(function (x) { ia[x.id] = x; }); b0.forEach(function (x) { ib[x.id] = x; });
    a0.forEach(function (x) { if (!ib[x.id]) L.push('Retire ' + nomComp(x.id) + '.'); });
    b0.forEach(function (x) {
      var y = ia[x.id];
      if (!y) { L.push('Équipe ' + nomComp(x.id) + ' ' + (x.mode === 'timer' ? 'en timer (premier lancer à ' + s1(x.debut) + ', toutes les ' + s1(x.intervalle) + ')' : 'en automatique') + (A.texteCond(x.cond) ? ', ' + A.texteCond(x.cond) : '') + '.'); return; }
      if (x.mode === 'timer' && (y.mode !== 'timer' || Math.abs(y.debut - x.debut) > 0.01 || Math.abs(y.intervalle - x.intervalle) > 0.01)) L.push(nomComp(x.id) + ' : timer, premier lancer à ' + s1(x.debut) + ', toutes les ' + s1(x.intervalle) + '.');
      else if (x.mode !== 'timer' && y.mode === 'timer') L.push(nomComp(x.id) + ' : repasse en automatique.');
      else if (x.mode !== 'timer' && A.texteCond(x.cond) !== A.texteCond(y.cond)) L.push(nomComp(x.id) + ' : ' + (A.texteCond(x.cond) || 'sans condition') + '.');
    });
    var oa = a0.filter(function (x) { return x.mode !== 'timer' && ib[x.id] && ib[x.id].mode !== 'timer'; }).map(function (x) { return x.id; });
    var ob = b0.filter(function (x) { return x.mode !== 'timer' && ia[x.id] && ia[x.id].mode !== 'timer'; }).map(function (x) { return x.id; });
    if (oa.join() !== ob.join() && ob.length > 1) L.push('Ordre de priorité : ' + ob.map(nomComp).join(', puis ') + '.');
    return L;
  };
  /** Indicateur de chance d'un combat à partir de res.chance (critiques et esquives par rapport à l'attendu). Renvoie null sans données. */
  A.chance = function (res) {
    var c = res && res.chance; if (!c || !c.a || !c.b) return null;
    var m = AG.combat.R.CRIT_MULT - 1, a = c.a, b = c.b;
    function cote(x) { return { coups: x.coups, crits: x.crits, att: x.critAtt, tent: x.tent, esq: x.esq, esqAtt: x.esqAtt }; }
    var ca = cote(a), cb = cote(b);
    // écart en « coups équivalents » : critiques en plus pour toi, esquives en moins subies par toi, et l'inverse pour lui
    var fav = (ca.crits - ca.att) * m + (ca.esqAtt - ca.esq) - ((cb.crits - cb.att) * m + (cb.esqAtt - cb.esq));
    var vr = m * m * (ca.att * (1 - ca.att / Math.max(1, ca.coups)) + cb.att * (1 - cb.att / Math.max(1, cb.coups))) + ca.esqAtt * (1 - ca.esqAtt / Math.max(1, ca.tent)) + cb.esqAtt * (1 - cb.esqAtt / Math.max(1, cb.tent));
    var z = vr > 0.01 ? fav / Math.sqrt(vr) : 0, verdict = z >= 1 ? 'favorable' : z <= -1 ? 'defavorable' : 'moyen';
    var txt = 'Chance : tes critiques ' + ca.crits + ' sur ' + ca.coups + ' coups (attendus : ' + U.dec(ca.att, 0) + '), les siens ' + cb.crits + ' sur ' + cb.coups + ' (attendus : ' + U.dec(cb.att, 0) + ')';
    if (Math.abs(ca.esq - ca.esqAtt) >= 2 || Math.abs(cb.esq - cb.esqAtt) >= 2) txt += ' ; coups esquivés : ' + ca.esq + ' des tiens (' + U.dec(ca.esqAtt, 0) + ' attendus), ' + cb.esq + ' des siens (' + U.dec(cb.esqAtt, 0) + ' attendus)';
    txt += ' : ' + (verdict === 'favorable' ? 'ce combat t\'a été favorable.' : verdict === 'defavorable' ? 'ce combat t\'a été défavorable.' : 'ce combat est resté dans la moyenne.');
    return { verdict: verdict, z: z, texte: txt, toi: ca, lui: cb };
  };
  /** Ce que donnerait ce duel sur `n` combats (graines distinctes) : { p (part de victoires), sur (n), gagnes, marge }. */
  A.estimer = function (a, b, n) {
    var N = Math.max(20, n || 100), w = 0, i, base = 31337;
    for (i = 0; i < N; i++) if (AG.combat.simuler(a, b, base + i * 977, { sansJournal: true }).vainqueur === 'a') w++;
    return { p: w / N, n: N, gagnes: w, marge: A.marge(w / N, N), sur10: Math.round(w / N * 10) };
  };
  A.phraseEstimation = function (e) {
    var s10 = e.sur10;
    return 'Sur 20 combats, tu gagnerais ce duel environ ' + Math.round(e.p * 20) + ' fois (' + (s10 === 10 ? 'presque toujours' : s10 === 0 ? 'presque jamais' : s10 + ' fois sur 10') + '). Estimé sur ' + e.n + ' combats simulés : ' + pc(e.p) + ' de victoires, marge d\'erreur ± ' + Math.round(e.marge * 100) + ' points.';
  };

  // =====================================================================
  //  C. Écran « analyse »
  // =====================================================================
  var CSS = [
    '.an{display:flex;flex-direction:column;flex-shrink:0;padding-bottom:28px}',
    '.an-tabs{position:sticky;top:0;z-index:4;padding:10px 16px 0;background:linear-gradient(180deg,rgba(23,18,28,.97) 75%,rgba(23,18,28,0))}',
    '.an-tabs .onglets{display:flex;overflow-x:auto;gap:3px}',
    '.an-tabs .onglets button{flex:1 0 auto;min-height:44px;padding:0 10px;font-size:14.5px;white-space:nowrap}',
    '.an-tabs .onglets{scroll-snap-type:x proximity;scrollbar-width:none}.an-tabs .onglets::-webkit-scrollbar{display:none}',
    '.an-tabs .onglets button{scroll-snap-align:start}',
    '.an-fl{position:absolute;top:10px;width:44px;height:48px;padding:0;border:0;border-radius:8px;display:none;align-items:center;justify-content:center;font-size:26px;font-weight:800;line-height:1;color:var(--or);background:rgba(23,18,28,.9);box-shadow:0 0 8px rgba(0,0,0,.6)}',
    '.an-fl.g{left:16px}.an-fl.d{right:16px}.an-fl.on{display:flex}',
    '.an-contenu{display:flex;flex-direction:column;flex-shrink:0}',
    '.an-sec{margin:12px 16px 0;padding:0;flex-shrink:0}',
    '.an-sum{display:flex;align-items:center;gap:8px;min-height:46px;padding:6px 12px;cursor:pointer;list-style:none}',
    '.an-sum::-webkit-details-marker{display:none}',
    '.an-sum h2{margin:0;font-size:23px;flex:1 1 auto;min-width:0}',
    '.an-sum small{font-size:14px;color:var(--encre2);font-weight:700;white-space:nowrap}',
    '.an-chev{transition:transform .15s;color:var(--encre2)}',
    'details[open]>.an-sum .an-chev{transform:rotate(90deg)}',
    '.an-corps{padding:0 12px 12px;display:flex;flex-direction:column;gap:9px;font-size:15.5px}',
    '.an-corps p{margin:0;line-height:1.3}',
    '.an-nb{white-space:nowrap}',
    '.an-ban{margin:14px 16px 0;padding:10px 14px;display:flex;flex-direction:column;gap:2px;flex-shrink:0}',
    '.an-ban h2{margin:0;font-size:34px;color:var(--vert)}',
    '.an-ban h2.def{color:var(--rouge2)}',
    '.an-ban span{font-size:15px;color:var(--encre2)}',
    '.an-cs{display:flex;flex-direction:column;gap:5px;padding:10px 11px;border-radius:8px;background:rgba(255,246,214,.45);box-shadow:inset 0 0 0 1px rgba(90,58,22,.35)}',
    '.an-cs-t{display:flex;align-items:center;gap:9px}',
    '.an-cs-t i{flex-shrink:0;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:15px;color:#3A2108;background:linear-gradient(180deg,#FFF0B8,#F6C650 40%,#C98A1A);border:1px solid #5A3606}',
    '.an-cs-t b{font-size:17px;line-height:1.15;flex:1 1 auto;min-width:0}',
    '.an-cs p.cst{font-size:15px;color:var(--encre)}',
    '.an-cs p.reg{font-size:15px;padding:6px 9px;border-radius:6px;background:rgba(43,29,20,.1);border-left:4px solid var(--or3)}',
    '.an-cs p.reg b{color:var(--rouge2)}',
    '.an-cs small{font-size:14px;color:var(--encre2);font-weight:700}',
    '.an-cs p.cst,.an-cs p.reg,.an-cs small{line-height:1.55}',
    '.an-cs .terme::after{top:-2px;bottom:-2px;left:-2px;right:-2px}',   /* mots denses : zones de toucher sans chevauchement d'une ligne à l'autre */
    '.an-cs.ok{box-shadow:inset 0 0 0 1px rgba(28,106,62,.55)}',
    '.an-cs.ok .an-cs-t i{background:linear-gradient(180deg,#A8F7C8,#34A866 55%,#1C6A3E);color:#0f2a1a;border-color:#0f2a1a}',
    '.an-att{font-size:14px;color:var(--encre2)}',
    '.an-big{font-size:16.5px}',
    '.an-liste{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px;font-size:15px;line-height:1.28}',
    '.an-tab{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:0;font-size:15.5px}',
    '.an-tab>div{padding:7px 6px;border-bottom:1px solid rgba(90,58,22,.25);min-width:0;overflow-wrap:anywhere}',
    '.an-tab>div.h{font-weight:800;color:var(--rouge2);font-size:16px;border-bottom:2px solid rgba(90,58,22,.45)}',
    '.an-tab>div.v{text-align:right;font-weight:700}',
    '.an-tab>div.v.m{color:var(--vert);filter:brightness(.7)}',
    '.an-tab>div.l{color:var(--encre2)}',
    '.an-tab small{display:block;font-size:12.5px;font-weight:500;color:var(--encre2)}',
    '.an-barres{display:flex;flex-direction:column;gap:7px}',
    '.an-b{display:flex;flex-direction:column;gap:2px}',
    '.an-b-t{display:flex;justify-content:space-between;gap:8px;font-size:14.5px;line-height:1.2}',
    '.an-b-t span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.an-b-t span:last-child{white-space:nowrap;font-weight:700}',
    '.an-b-p{height:12px;border-radius:6px;background:rgba(43,29,20,.16);box-shadow:inset 0 1px 2px rgba(43,29,20,.35);overflow:hidden}',
    '.an-b-p i{display:block;height:100%;border-radius:6px;background:var(--c,#D9A236);border:1px solid rgba(43,29,20,.55);box-sizing:border-box;min-width:3px}',
    '.an-gd{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px;font-size:14.5px}',
    '.an-gd div{display:flex;flex-direction:column;min-width:0}',
    '.an-gd span{color:var(--encre2);font-size:14px;line-height:1.15}',
    '.an-gd b{font-size:16.5px;line-height:1.2;overflow-wrap:anywhere}',
    '.an-graphe{width:100%;height:auto;display:block}',
    '.an-graphe text{font-family:var(--f-texte);fill:#2B1D14}',
    '.an-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--encre2);line-height:1.2}',
    '.an-leg span{display:inline-flex;align-items:center;gap:5px}',
    '.an-leg i{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid rgba(43,29,20,.6)}',
    '.an-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:12px 16px 0;padding:4px;border-radius:12px;background:rgba(0,0,0,.35);flex-shrink:0}',
    '.an-seg button{min-height:44px;border-radius:8px;background:none;border:none;color:var(--ivoire);font-weight:700;font-size:16px}',
    '.an-seg button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);border:1px solid #5A3606;color:#3A2108;font-weight:800}',
    '.an-ct{display:flex;align-items:center;gap:10px}',
    '.an-ico{width:44px;height:44px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:10px;color:#1b1209;border:1px solid rgba(0,0,0,.6)}',
    '.an-t-attaque{background:#E0765F}.an-t-defense{background:#7FA8E8}.an-t-soin{background:#7FD0A0}.an-t-bonus{background:#F0C45A}.an-t-malus{background:#B79AE0}',
    '.an-nom{font-size:21px;color:var(--rouge2);line-height:1.1;min-width:0;overflow-wrap:anywhere}',
    '.an-pill{display:inline-flex;align-items:center;min-height:22px;padding:1px 8px;border-radius:6px;font-size:14px;font-weight:800;background:rgba(43,29,20,.14);border:1px solid rgba(43,29,20,.45);color:var(--encre)}',
    '.an-lanc{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.an-lanc b{font-size:19px}',
    '.an-lanc span{font-size:14px;color:var(--encre2)}',
    '.an-frise{position:relative;height:30px;margin:0 5px;border-radius:4px;border-right:1px solid rgba(90,58,22,.3);background:rgba(90,58,22,.1) repeating-linear-gradient(90deg,rgba(90,58,22,.3) 0,rgba(90,58,22,.3) 1px,transparent 1px,transparent var(--pas,11%))}',
    '.an-att-b{position:absolute;top:3px;bottom:10px;border-radius:4px;background:rgba(31,63,143,.22);border:1px solid rgba(31,63,143,.55)}',
    '.an-win{position:absolute;bottom:2px;height:5px;border-radius:2px;border:1px solid rgba(43,29,20,.55);background:var(--c,#D9A236)}',
    '.an-m{position:absolute;top:3px;bottom:10px;width:7px;margin-left:-3px;border-radius:3px;background:#B5301F;border:1px solid #5E130C;box-sizing:border-box}',
    '.an-m.combo{background:#D9A236;border-color:#3D2404;outline:2px dashed var(--encre);outline-offset:2px}',
    '.an-m.vide{background:transparent;border:2px dashed #8E2418}',
    '.an-m.esquive{background:#8E879A;border-color:#2E2733;height:50%;top:auto;bottom:10px}',
    '.an-axe{position:relative;height:15px;margin:0 5px;font-size:12.5px;color:var(--encre2);line-height:15px}',
    '.an-axe span{position:absolute;top:0}',
    '.an-leg .m1{width:8px;height:14px;background:#B5301F;border-color:#5E130C}',
    '.an-leg .m2{width:8px;height:14px;background:#D9A236;border-color:#3D2404;outline:2px dashed var(--encre);outline-offset:1px;margin:0 2px}',
    '.an-leg .m3{width:8px;height:14px;background:transparent;border:2px dashed #8E2418}',
    '.an-leg .m4{width:8px;height:8px;background:#8E879A;border-color:#2E2733}',
    '.an-leg .m5{width:18px;height:10px;background:rgba(31,63,143,.22);border-color:rgba(31,63,143,.55)}',
    '.an-leg .m6{width:18px;height:5px;background:#D9A236;border-radius:2px}',
    '.an-alerte{margin:0;padding:0 0 0 18px;display:flex;flex-direction:column;gap:3px;font-size:14.5px;line-height:1.25;color:var(--rouge2);font-weight:700}',
    '.an-alerte.ok{color:#1C6A3E}',
    '.an-meca{display:flex;flex-direction:column;gap:6px;padding:9px 11px;border-radius:8px;background:rgba(255,246,214,.45);box-shadow:inset 0 0 0 1px rgba(90,58,22,.35)}',
    '.an-meca h3{margin:0;font-family:var(--f-titre);font-size:20px;color:var(--rouge2)}',
    '.an-meca ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:15px;line-height:1.28}',
    '.an-chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 16px 0;flex-shrink:0}',
    '.an-chips button{min-height:44px;padding:0 13px;border-radius:22px;font-size:15px;font-weight:700;color:var(--ivoire);background:rgba(0,0,0,.4);border:1px solid var(--or2)}',
    '.an-chips button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);color:#3A2108;border-color:#5A3606;font-weight:800}',
    '.an-mom,.an-jr{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;font-size:15px}',
    '.an-mom li,.an-jr li{display:flex;gap:9px;padding:6px 0 6px 9px;border-bottom:1px solid rgba(90,58,22,.22);border-left:5px solid var(--b,#8E879A);line-height:1.25}',
    '.an-mom li b,.an-jr li b{width:38px;flex-shrink:0;color:var(--rouge2);font-weight:800}',
    '.an-mom li.bon{--b:#34A866}.an-mom li.mauvais{--b:#B5301F}.an-mom li.neutre{--b:#8E879A}',
    '.an-jr li.a{--b:#D9A236}.an-jr li.b{--b:#F08A3C}',
    '.an-jr li span{min-width:0;overflow-wrap:anywhere}',
    '.an-jr li.crit span{font-weight:800}',
    '.an-tag{display:inline-block;margin-left:6px;padding:0 6px;border-radius:5px;font-size:12.5px;font-weight:800;background:rgba(43,29,20,.16);border:1px solid rgba(43,29,20,.45);vertical-align:1px}',
    '.an-tag.combo{background:#F6C650;border-color:#5A3606}.an-tag.vide{border-style:dashed;border-color:#8E2418;color:#8E2418}',
    '.an-vide{padding:14px 16px;font-size:15px;color:var(--ivoire2)}'
  ].join('\n');
  (function () {
    if (typeof document === 'undefined' || !AG.el) return;
    var s = document.getElementById('css-analyse');
    if (!s) { s = AG.el('style', { id: 'css-analyse' }); document.head.appendChild(s); }
    s.textContent = CSS;
  })();
  if (typeof document === 'undefined' || !AG.el || !AG.ui || !AG.ecran) return;
  var el = AG.el, ui = AG.ui;

  var COUL = ['#D9A236', '#4F86F0', '#34A866', '#B06CF0', '#F08A3C', '#E8533F', '#7FC4E8', '#B8ADA0'];
  var COUL_SRC = { base: '#8E879A', brulure: '#F08A3C', riposte: '#B5301F', epines: '#8E2418', coup_charge: '#7A1E14', meca: '#B8ADA0', autre: '#B8ADA0' };
  var TYPES = { attaque: 'Attaque', defense: 'Défense', soin: 'Soin', bonus: 'Bonus', malus: 'Malus' };
  function dec1(x) { return U.dec(num(x), 1); }
  function sec(x) { return s1(x); }
  function nb(txt) { return el('span', { class: 'an-nb', text: txt }); }
  function section(titre, petit, corps, ouverte) {
    var d = el('details', { class: 'parch an-sec', open: ouverte === false ? null : true },
      el('summary', { class: 'an-sum' }, el('h2', { class: 'gotique', text: titre }), petit ? el('small', { text: petit }) : null, el('span', { class: 'an-chev' }, ui.icone('fleche', 20))),
      el('div', { class: 'an-corps' }, corps));
    return d;
  }
  function barres(liste, couleurDe, total) {
    var max = 0;
    liste.forEach(function (q) { if (q.deg > max) max = q.deg; });
    return el('div', { class: 'an-barres' }, liste.map(function (q, i) {
      return el('div', { class: 'an-b' },
        el('div', { class: 'an-b-t' }, el('span', { text: q.nom }), el('span', { text: fmt(q.deg) + ' · ' + pc(q.part) })),
        el('div', { class: 'an-b-p', role: 'img', 'aria-label': q.nom + ' : ' + pc(q.part) }, el('i', { style: 'width:' + (max > 0 ? Math.max(q.deg > 0 ? 2 : 0, q.deg / max * 100) : 0).toFixed(1) + '%;--c:' + couleurDe(q, i) })));
    }));
  }
  function couleurSource(liste) {
    var idx = {}, n = 0;
    liste.forEach(function (q) { if (q.id.indexOf('comp:') === 0) idx[q.id] = n++; });
    return function (q) { return q.id.indexOf('comp:') === 0 ? COUL[idx[q.id] % COUL.length] : (COUL_SRC[q.id] || '#B8ADA0'); };
  }
  function gd(paires) {
    return el('div', { class: 'an-gd' }, paires.filter(Boolean).map(function (p) { return el('div', null, el('span', { text: p[0] }), el('b', { text: p[1] })); }));
  }
  function compact(n) { return n >= 10000 ? dec1(n / 1000) + ' k' : n >= 1000 ? U.dec(n / 1000, 1) + ' k' : fmt(n); }

  // ---------- Mots du jeu touchables dans les textes de conseils (définitions : AG.glossaire, via ui.terme)
  var RE_MOTS = /(?<![\p{L}\-])(combos?|(?:brisé|marqué|gelé|enflammé|sonné)(?:e|s|es)?|à vide|mana)(?![\p{L}\-])/giu;
  function motsT(texte) {
    if (texte == null || typeof texte !== 'string') return texte;
    var out = [], i = 0, m, base;
    RE_MOTS.lastIndex = 0;
    while ((m = RE_MOTS.exec(texte))) {
      if (m.index > i) out.push(texte.slice(i, m.index));
      base = m[1].toLowerCase().replace(/^(brisé|marqué|gelé|enflammé|sonné)(es|e|s)$/, '$1').replace(/^combos$/, 'combo');
      out.push(ui.terme(base === 'à vide' ? 'lancer à vide' : base, m[1]));
      i = RE_MOTS.lastIndex;
    }
    if (i < texte.length) out.push(texte.slice(i));
    return out;
  }

  A.motsT = motsT;   // utilisé par les tests (tests/passe3/g10_termes.py)

  // ---------- Résumé
  function carteConseil(c, i, D) {
    var ok = c.propre || c.genre === 'bilan';
    return el('div', { class: 'an-cs' + (c.propre ? ' ok' : '') },
      el('div', { class: 'an-cs-t' }, el('i', { text: c.propre ? '✓'.replace('✓', '') || '' : String(i + 1) }), el('b', { text: c.titre })),
      c.constat ? el('p', { class: 'cst' }, motsT(c.constat)) : null,
      c.reglage ? el('p', { class: 'reg' }, el('b', { text: 'Réglage : ' }), motsT(c.reglage)) : null,
      c.gainTxt ? el('small', null, motsT(c.gainTxt)) : null,
      c.action === 'chercher' && D ? ui.bouton((D.rech && D.rech.etat === 'cours') ? 'Recherche en cours…' : 'Chercher un meilleur réglage', { large: true, desactive: !!(D.rech && D.rech.etat === 'cours'), surClic: function () { if (D.rech && D.rech.etat === 'cours') return; lancerRecherche(D); if (D.rafraichirRecherche) D.rafraichirRecherche(); if (D.rafraichirConseils) D.rafraichirConseils(); } }) : null);
  }
  function blocConseils(D) {
    var corps = el('div', { class: 'an-corps' });
    function remplir() {
      AG.vider(corps);
      if (!D.conseils) { corps.appendChild(el('p', { class: 'an-att', text: 'Je teste les réglages proposés sur des combats simulés contre le même adversaire…' })); return; }
      D.conseils.forEach(function (c, i) {
        var carte = carteConseil(c, i, D);
        if (c.propre) { var b0 = carte.querySelector('.an-cs-t i'); if (b0) b0.appendChild(ui.icone('coche', 16)); }
        corps.appendChild(carte);
      });
    }
    remplir();
    var d = el('details', { class: 'parch an-sec', open: true },
      el('summary', { class: 'an-sum' }, el('h2', { class: 'gotique', text: 'Conseils' }), el('small', { text: D.conseils ? (D.conseils.length > 1 || !D.conseils[0].propre ? D.conseils.length : '') + '' : '' }), el('span', { class: 'an-chev' }, ui.icone('fleche', 20))), corps);
    D.rafraichirConseils = function () {
      remplir();
      var pet = d.querySelector('.an-sum small');
      if (pet) pet.textContent = D.conseils && D.conseils.length && !D.conseils[0].propre ? String(D.conseils.length) : '';
    };
    return d;
  }
  // ---------- Recherche d'un meilleur réglage et chance (résumé)
  function tt(modele) { return ui.texteT ? ui.texteT(modele) : [modele.replace(/\{([^}|]+)(?:\|([^}]+))?\}/g, function (m, a, b) { return b || a; })]; }
  function lancerRecherche(D) {
    var p = D.joueur, R = AG.regles, nbEmpl = Math.max(1, Math.min(5, (D.a.competences || []).length || (p ? R.emplacements(p) : 3))), niv = {};
    if (D.rech && D.rech.H && !D.rech.H.fini) D.rech.H.arreter();
    if (p) AG.competences.deClasse(p.cls).forEach(function (d) { niv[d.id] = R.nivComp(p, d.id); });
    var rech = D.rech = { etat: 'cours', H: null, res: null };
    rech.H = A.chercher(D.a, D.b, {
      emplacements: nbEmpl, niveaux: niv, connues: p ? R.connues(p).map(function (d) { return d.id; }) : null,
      surProgres: function (h) { if (D.majProgres) D.majProgres(h.progres); },
      surFin: function (res) {
        rech.etat = 'fini'; rech.res = res; ajouterConseilRecherche(D, res);
        if (D.rafraichirRecherche && AG.ecranCourant() === 'analyse') D.rafraichirRecherche();
        if (D.rafraichirConseils && AG.ecranCourant() === 'analyse') D.rafraichirConseils();
      }
    });
    return rech;
  }
  /** Le conseil issu de la recherche passe en premier ; le constat « pas comparé » disparaît dès qu'on a comparé. */
  function ajouterConseilRecherche(D, res) {
    var L = (D.conseils || []).filter(function (c) { return c.id !== 'cherche' && !c.aComparer; }), c;
    if (res.meilleur) {
      var dif = A.differences(D.a.competences, res.comps);
      c = { id: 'cherche', titre: 'Un meilleur réglage existe', genre: 'recherche', gain: res.gain, comps: [], reglages: [],
        constat: 'J\'ai testé ' + fmt(res.evals) + ' réglages contre cet adversaire. Le meilleur gagne ' + pc(res.apres.taux) + ' des combats (± ' + Math.round(res.apres.marge * 100) + ' points) contre ' + pc(res.avant.taux) + ' (± ' + Math.round(res.avant.marge * 100) + ') pour le tien, mesuré sur ' + res.apres.n + ' combats que la recherche n\'a pas vus.',
        reglage: dif.join(' '), gainTxt: 'Estimé : ' + pc(res.avant.taux) + ' → ' + pc(res.apres.taux) + ' de victoires.' };
      L.unshift(c);
    } else {
      c = { id: 'cherche', titre: 'Pas de meilleur réglage trouvé', genre: 'bilan', gain: 0, comps: [], reglages: [],
        constat: 'Ton réglage gagne ' + pc(res.avant.taux) + ' des combats contre cet adversaire (± ' + Math.round(res.avant.marge * 100) + ' points, ' + res.avant.n + ' combats). Parmi ' + fmt(res.evals) + ' réglages testés, aucun n\'a fait mieux de façon sûre. Cela ne prouve pas qu\'il n\'en existe pas : ma recherche est courte.',
        reglage: null, gainTxt: null };
      L.push(c);
    }
    D.conseils = L;
  }
  function blocRecherche(D) {
    var corps = el('div', { class: 'an-corps' }), barre = null, d;
    function essayer(res) {
      var o = Object.assign({}, D.vue || {}, { a: Object.assign({}, D.a, { competences: res.comps }), b: D.b, titre: 'Essai du réglage proposé' });
      delete o.resultat; delete o.graine;
      o.surFin = function () { return { lignes: [el('span', { class: 'doux', text: 'Essai : rien n\'est gagné ni perdu.' })] }; };
      AG.combatUI.jouer(o);
    }
    function adopter(res) {
      var p = D.joueur;
      if (!p) return;
      ui.confirmer('Remplacer ton réglage par celui-ci ?\n' + A.differences(D.a.competences, res.comps).join(' '), function () {
        if (AG.regles.adopterReglage(p, res.comps, D.usage)) { D.a = Object.assign({}, D.a, { competences: res.comps }); ui.toast('Réglage adopté.'); D.rafraichirRecherche(); }
      }, { titre: 'Adopter ce réglage', oui: 'Adopter' });
    }
    function comparer(res) {
      if (!AG.comparer) return;
      var p = D.joueur, advs = [{ nom: 'Cet adversaire', court: 'Cet adversaire', b: D.b }];
      if (p) advs = advs.concat(AG.comparer.adversaires(p));
      AG.comparer.ouvrir({ base: Object.assign({}, D.a, { competences: [] }), reglages: [{ nom: 'Ton réglage', comps: D.a.competences }, { nom: 'Réglage proposé', comps: res.comps, adopter: p ? function () { AG.regles.adopterReglage(p, res.comps, D.usage); } : null }], adv: advs, i1: 0, i2: 1, ia: 0 });
    }
    function remplir() {
      AG.vider(corps); barre = null;
      var r = D.rech;
      if (!r) { corps.appendChild(el('p', { class: 'an-att', text: 'La recherche démarre après les conseils.' })); return; }
      if (r.etat === 'cours') {
        barre = el('i', { style: 'width:' + Math.round((r.H.progres || 0) * 100) + '%' });
        corps.appendChild(el('p', null, tt('Je cherche un meilleur réglage contre cet adversaire : {priorité}, {timer|timers} (premiers lancers et intervalles), conditions et choix des compétences que tu connais. Rien ne change sans ton accord.')));
        corps.appendChild(el('div', { class: 'jauge doree', role: 'progressbar', 'aria-label': 'Recherche en cours' }, barre));
        corps.appendChild(ui.bouton('Arrêter la recherche', { style: 'fer', large: true, surClic: function () { r.H.arreter(); r.etat = 'arrete'; remplir(); } }));
      } else if (r.etat === 'arrete') {
        corps.appendChild(el('p', { text: 'Recherche arrêtée. Rien n\'a été changé.' }));
        corps.appendChild(ui.bouton('Relancer la recherche', { style: 'fer', large: true, surClic: function () { lancerRecherche(D); remplir(); } }));
      } else if (r.res) {
        var res = r.res;
        if (res.meilleur) {
          corps.appendChild(el('p', { class: 'an-big' }, el('b', { text: pc(res.avant.taux) + ' → ' + pc(res.apres.taux) }), ' de victoires contre cet adversaire (± ' + Math.round(Math.max(res.avant.marge, res.apres.marge) * 100) + ' points).'));
          corps.appendChild(el('ul', { class: 'an-liste' }, A.differences(D.a.competences, res.comps).map(function (t) { return el('li', { text: t }); })));
          corps.appendChild(el('small', { class: 'an-att', text: 'Mesuré sur ' + res.apres.n + ' combats différents de ceux de la recherche, les mêmes pour les deux réglages.' }));
          corps.appendChild(ui.bouton('Essayer ce réglage', { large: true, surClic: function () { essayer(res); } }));
          corps.appendChild(el('div', { class: 'grille2' },
            D.joueur ? ui.bouton('L\'adopter', { style: 'fer', surClic: function () { adopter(res); } }) : null,
            ui.bouton('Comparer', { style: 'fer', surClic: function () { comparer(res); } })));
        } else {
          corps.appendChild(el('p', { text: 'Je n\'ai rien trouvé de mieux de façon sûre. Ton réglage gagne ' + pc(res.avant.taux) + ' des combats contre cet adversaire (± ' + Math.round(res.avant.marge * 100) + ' points).' }));
          corps.appendChild(el('small', { class: 'an-att', text: fmt(res.evals) + ' réglages essayés. Une recherche courte ne prouve pas qu\'il n\'existe rien de mieux.' }));
          corps.appendChild(ui.bouton('Chercher encore', { style: 'fer', large: true, surClic: function () { lancerRecherche(D); remplir(); } }));
        }
      }
    }
    D.majProgres = function (x) { if (barre) barre.style.width = Math.round(x * 100) + '%'; };
    D.rafraichirRecherche = remplir;
    remplir();
    d = el('details', { class: 'parch an-sec', open: true }, el('summary', { class: 'an-sum' }, el('h2', { class: 'gotique', text: 'Meilleur réglage' }), el('span', { class: 'an-chev' }, ui.icone('fleche', 20))), corps);
    return d;
  }
  function blocChance(D) {
    var ch = A.chance(D.resultat), corps = el('div', { class: 'an-corps' }), zone = el('p', { class: 'an-att' });
    if (!ch) return null;
    corps.appendChild(el('p', { text: ch.texte }));
    corps.appendChild(el('small', { class: 'an-att', text: 'Les critiques et les esquives se jouent au hasard : ce chiffre compare ce qui est arrivé à ce qui était attendu.' }));
    corps.appendChild(zone);
    corps.appendChild(ui.bouton('Estimer ce duel sur 20 combats', { style: 'fer', large: true, surClic: function (ev) {
      zone.textContent = 'Calcul en cours…';
      setTimeout(function () { zone.textContent = A.phraseEstimation(A.estimer(D.a, D.b, 100)); }, 30);
    } }));
    return el('details', { class: 'parch an-sec', open: true }, el('summary', { class: 'an-sum' }, el('h2', { class: 'gotique', text: 'Chance' }), el('small', { text: ch.verdict === 'favorable' ? 'favorable' : ch.verdict === 'defavorable' ? 'défavorable' : 'moyenne' }), el('span', { class: 'an-chev' }, ui.icone('fleche', 20))), corps);
  }
  function vueResume(D) {
    var st = D.stats, a = st.a, b = st.b, gagne = st.vainqueur === 'a', fin = st.fin === 'ko' ? 'hors de combat' : 'au temps limite (' + sec(st.duree) + ')';
    var racine = el('div', { class: 'an-contenu' });
    racine.appendChild(el('div', { class: 'parch an-ban' },
      el('h2', { class: 'gotique' + (gagne ? '' : ' def'), text: gagne ? 'Victoire' : 'Défaite' }),
      el('span', { text: 'Combat de ' + sec(st.duree) + (st.fin === 'ko' ? ', ' + (gagne ? 'l\'adversaire est' : 'tu es') + ' ' + fin + '.' : ' : ' + fin + '.') }),
      D.titre ? el('span', { text: D.titre }) : null));
    racine.appendChild(blocConseils(D));
    racine.appendChild(blocRecherche(D));
    var bc = blocChance(D); if (bc) racine.appendChild(bc);
    function ligne(lib, va, vb, meilleur, petitA, petitB) {
      var ma = meilleur === 'a' ? ' m' : '', mb = meilleur === 'b' ? ' m' : '';
      return [el('div', { class: 'l', text: lib }), el('div', { class: 'v' + ma }, va, petitA ? el('small', { text: petitA }) : null), el('div', { class: 'v' + mb }, vb, petitB ? el('small', { text: petitB }) : null)];
    }
    function comparer(x, y, plusGrandMeilleur) { if (Math.abs(x - y) < 1e-9) return null; return (x > y) === plusGrandMeilleur ? 'a' : 'b'; }
    var cellules = [el('div', { class: 'h', text: '' }), el('div', { class: 'h v', text: 'Toi' }), el('div', { class: 'h v', text: 'Adversaire' })];
    var lignes = [
      ligne('Dégâts', fmt(a.degats.total), fmt(b.degats.total), comparer(a.degats.total, b.degats.total, true)),
      ligne('Dégâts par seconde', dec1(a.degats.dps), dec1(b.degats.dps), comparer(a.degats.dps, b.degats.dps, true)),
      ligne('Soins', fmt(a.soins.total), fmt(b.soins.total), null, a.soins.enTrop > 0.5 ? fmt(a.soins.enTrop) + ' en trop' : null, b.soins.enTrop > 0.5 ? fmt(b.soins.enTrop) + ' en trop' : null),
      ligne('Combos', a.lancersConso ? fmt(a.combos) + ' sur ' + fmt(a.lancersConso) : '—', b.lancersConso ? fmt(b.combos) + ' sur ' + fmt(b.lancersConso) : '—', null),
      ligne('Lancers à vide', a.lancersConso ? fmt(a.vides) : '—', b.lancersConso ? fmt(b.vides) : '—', null),
      ligne('Mana gaspillé', fmt(a.mana.gaspille), fmt(b.mana.gaspille), comparer(a.mana.gaspille, b.mana.gaspille, false), a.mana.pleinS >= 1 ? sec(a.mana.pleinS) + ' à plein' : null, b.mana.pleinS >= 1 ? sec(b.mana.pleinS) + ' à plein' : null),
      ligne('Vie à la fin', pc(a.pvFin / a.pvMax), pc(b.pvFin / b.pvMax), comparer(a.pvFin / a.pvMax, b.pvFin / b.pvMax, true))
    ];
    var grille = el('div', { class: 'an-tab', role: 'table' }, cellules, lignes);
    racine.appendChild(section('Toi contre lui', null, [grille, el('p', { class: 'an-att', text: 'Le mana gaspillé est la régénération perdue pendant que ta réserve était pleine.' })]));
    return racine;
  }

  // ---------- Dégâts
  function grapheTranches(st) {
    var tr = st.courbe.tranches, n = tr.length, W = 340, H = 206, gx = 42, gy = 12, bas = 36, pw = W - gx - 6, ph = H - gy - bas, max = 0, svg = '', i, slot = pw / n, bw = Math.min(26, slot * 0.4);
    tr.forEach(function (q) { max = Math.max(max, q.a, q.b); });
    if (max <= 0) max = 1;
    var pas = max > 4000 ? 2000 : max > 1500 ? 1000 : max > 600 ? 500 : max > 200 ? 100 : 50;
    for (i = 0; i * pas <= max * 1.001; i++) {
      var y = gy + ph - (i * pas / max) * ph;
      svg += '<line x1="' + gx + '" x2="' + (W - 6) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="rgba(90,58,22,.35)" stroke-width="1"/>';
      svg += '<text x="' + (gx - 4) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="15">' + compact(i * pas) + '</text>';
    }
    tr.forEach(function (q, k) {
      var cx = gx + slot * (k + 0.5), ha = q.a / max * ph, hb = q.b / max * ph;
      svg += '<rect x="' + (cx - bw - 1).toFixed(1) + '" y="' + (gy + ph - ha).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(ha, q.a > 0 ? 1.5 : 0).toFixed(1) + '" rx="2" fill="#D9A236" stroke="#3D2404" stroke-width="1"/>';
      svg += '<rect x="' + (cx + 1).toFixed(1) + '" y="' + (gy + ph - hb).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(hb, q.b > 0 ? 1.5 : 0).toFixed(1) + '" rx="2" fill="#B5301F" stroke="#5E130C" stroke-width="1"/>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 19) + '" text-anchor="middle" font-size="17">' + Math.round(q.t1) + '</text>';
    });
    svg += '<text x="' + (gx + pw / 2) + '" y="' + (H - 1) + '" text-anchor="middle" font-size="17" fill="#5A4028">fin de la tranche, en secondes</text>';
    var desc = 'Dégâts par tranche de 10 secondes : ' + tr.map(function (q, k) { return (k * 10) + ' à ' + Math.round(q.t1) + ' s, toi ' + fmt(q.a) + ', adversaire ' + fmt(q.b); }).join(' ; ');
    return '<svg class="an-graphe" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + desc.replace(/"/g, '') + '">' + svg + '</svg>';
  }
  function carteDegats(c, titre) {
    var sources = c.degats.sources, coul = couleurSource(sources);
    var corps = [el('p', null, el('b', { text: fmt(c.degats.total) + ' dégâts' }), ' en tout, ' + dec1(c.degats.dps) + ' par seconde.')];
    if (!sources.length || c.degats.total <= 0) corps.push(el('p', { class: 'an-att', text: 'Aucun dégât infligé.' }));
    else corps.push(barres(sources, coul));
    var ba = c.degats.base;
    if (ba.n > 0) corps.push(gd([['Attaques de base', fmt(ba.n)], ['Touchées', fmt(ba.touches)], ['Esquivées', fmt(ba.esquivees) + (ba.n ? ' (' + pc(ba.esquivees / ba.n) + ')' : '')], ['Critiques', fmt(ba.crits) + (ba.touches ? ' (' + pc(ba.crits / ba.touches) + ')' : '')], ['Dégât moyen', fmt(ba.moyen)], c.degats.plusGros ? ['Plus gros coup', fmt(c.degats.plusGros.deg) + ' à ' + mmss(c.degats.plusGros.t)] : null]));
    return section(titre, fmt(c.degats.total), corps);
  }
  function carteEtats(c, titre, bas) {
    if (!c.etats.length) return null;
    return section(titre, null, [el('div', { class: 'an-barres' }, c.etats.map(function (e) {
      return el('div', { class: 'an-b' },
        el('div', { class: 'an-b-t' }, el('span', { text: e.nom }), el('span', { text: sec(e.secondes) + ' · ' + pc(e.part) })),
        el('div', { class: 'an-b-p' }, el('i', { style: 'width:' + Math.max(e.secondes > 0 ? 2 : 0, e.part * 100).toFixed(1) + '%;--c:' + e.couleur })),
        el('span', { class: 'an-att', text: pl(e.poses, 'pose', 'poses') + ' · ' + e.consommes + ' consommé' + (e.consommes > 1 ? 's' : '') + ' · ' + e.expires + ' expiré' + (e.expires > 1 ? 's' : '') + (e.purges ? ' · ' + e.purges + ' effacé' + (e.purges > 1 ? 's' : '') : '') + (e.renouveles ? ' · ' + e.renouveles + ' prolongé' + (e.renouveles > 1 ? 's' : '') : '') }));
    }))]);
  }
  function vueDegats(D) {
    var st = D.stats, racine = el('div', { class: 'an-contenu' });
    racine.appendChild(carteDegats(st.a, 'Tes dégâts'));
    racine.appendChild(carteEtats(st.a, 'États sur l\'adversaire'));
    racine.appendChild(section('Dégâts par tranche de 10 s', null, [el('div', { html: grapheTranches(st) }), el('div', { class: 'an-leg' }, el('span', null, el('i', { style: 'background:#D9A236' }), 'Toi'), el('span', null, el('i', { style: 'background:#B5301F' }), 'Adversaire'))]));
    racine.appendChild(carteDegats(st.b, 'Ses dégâts'));
    return racine;
  }

  // ---------- Compétences
  function modeTexte(sk) { return sk.mode === 'timer' ? 'Timer ' + sec(sk.debut) + ', tous les ' + sec(sk.intervalle) : 'Auto, priorité ' + sk.prio; }
  function frise(st, sk, c) {
    var D = st.duree, axe = el('div', { class: 'an-axe' }), pas = D > 60 ? 20 : 10, piste = el('div', { class: 'an-frise', style: '--pas:' + (pas / D * 100).toFixed(3) + '%' }), s;
    for (s = 0; s <= D + 0.01; s += pas) axe.appendChild(el('span', { text: String(s), style: s === 0 ? 'left:0' : 'left:' + (s / D * 100).toFixed(2) + '%;transform:translateX(-50%)' }));
    function px(t) { return (U.borner(t / D, 0, 1) * 100).toFixed(2) + '%'; }
    sk.casts.forEach(function (z) {
      if (z.retard >= 1) piste.appendChild(el('span', { class: 'an-att-b', style: 'left:' + px(z.pret) + ';width:' + Math.max(0.6, (z.t - z.pret) / D * 100).toFixed(2) + '%', title: 'Attente de ' + sec(z.retard) }));
    });
    sk.bonusIv.forEach(function (w) { piste.appendChild(el('span', { class: 'an-win', style: 'left:' + px(w.d) + ';width:' + Math.max(0.5, (Math.min(D, w.f) - w.d) / D * 100).toFixed(2) + '%;--c:#F0C45A' })); });
    sk.malusIv.forEach(function (w) { piste.appendChild(el('span', { class: 'an-win', style: 'left:' + px(w.d) + ';width:' + Math.max(0.5, (Math.min(D, w.f) - w.d) / D * 100).toFixed(2) + '%;--c:#B79AE0' })); });
    if (sk.def.pose) sk.casts.forEach(function (z) { if (z.pose) piste.appendChild(el('span', { class: 'an-win', style: 'left:' + px(z.t) + ';width:' + Math.max(0.5, Math.min(sk.def.fx.pose.duree, D - z.t) / D * 100).toFixed(2) + '%;--c:' + coulEtat(z.pose) })); });
    sk.casts.forEach(function (z) {
      var cl = z.esq && z.genre !== 'vide' ? 'esquive' : z.genre === 'combo' ? 'combo' : z.genre === 'vide' ? 'vide' : '';
      piste.appendChild(el('span', { class: 'an-m ' + cl, style: 'left:' + px(z.t), title: mmss(z.t) + (cl === 'combo' ? ' combo' : cl === 'vide' ? ' à vide' : cl === 'esquive' ? ' esquivé' : '') }));
    });
    return [axe, piste];
  }
  function alertesComp(st, c, sk) {
    var l = [], r = sk.retards, causes = { mana: 'le manque de mana', etourdissement: 'l\'étourdissement', silence: 'le silence', ordre: 'une compétence prioritaire ou le temps de reprise' }, cause;
    if (!sk.lancers) l.push('Jamais lancée pendant ce combat.');
    if (sk.def.consomme && sk.vides) l.push(pl(sk.vides, 'lancer part', 'lancers partent') + ' à vide : ' + nomEtat(sk.def.consomme) + ' absent de l\'adversaire.');
    if (sk.def.consomme && sk.combos && !sk.vides) l.push('Tous les lancers étaient des combos.');
    if (sk.def.pose && (sk.etat.expires + sk.etat.purges) > 0) l.push(pl(sk.etat.expires + sk.etat.purges, nomEtat(sk.def.pose) + ' posé a', nomEtat(sk.def.pose) + ' posés ont') + ' disparu sans être consommé' + (sk.etat.expires + sk.etat.purges > 1 ? 's' : '') + '.');
    if (sk.attaque && sk.totalCombos > 0) l.push('Actif pendant ' + sk.couvertCombos + ' de tes ' + sk.totalCombos + ' combos' + (sk.couvertCombos / sk.totalCombos <= 0.6 ? ' : mal placé.' : '.'));
    if (r.n > 0) { cause = Object.keys(r.parCause).sort(function (p, q) { return r.parCause[q] - r.parCause[p]; })[0]; l.push(pl(r.n, 'lancer retardé', 'lancers retardés') + ' (' + sec(r.secondes) + ' au total), surtout par ' + causes[cause] + '.'); }
    if (sk.mode === 'timer' && r.recharge >= 2) l.push('Intervalle plus court que la recharge effective (' + sec(sk.rechEff) + ').');
    if (sk.soinNTrop > 0) l.push(pl(sk.soinNTrop, 'soin dépasse', 'soins dépassent') + ' ta vie maximale : ' + fmt(sk.soinTrop) + ' points perdus.');
    var bo = sk.bouclier; if (bo.lances > 0 && bo.accorde > 0 && (bo.perdu + bo.reste) / bo.accorde > 0.5) l.push(pc((bo.perdu + bo.reste) / bo.accorde) + ' de la protection s\'est perdue à l\'expiration.');
    if (sk.esquives > 0) l.push(pl(sk.esquives, 'lancer esquivé', 'lancers esquivés') + ' par l\'adversaire.');
    return l;
  }
  function carteComp(st, c, sk, i) {
    var f = sk.def.fx, paires = [], bo = sk.bouclier, al;
    paires.push(['Lancers', fmt(sk.lancers) + ' sur ' + fmt(sk.possibles) + ' possibles']);
    if (sk.deg > 0 || f.deg) { paires.push(['Dégâts', fmt(sk.deg)]); paires.push(['Par point de mana', sk.degParMana != null ? dec1(sk.degParMana) : '—']); paires.push(['Dégât moyen', fmt(sk.moyenDeg)]); paires.push(['Critiques', fmt(sk.crits)]); }
    if (sk.def.consomme) { paires.push(['Combos', fmt(sk.combos)]); paires.push(['À vide', fmt(sk.vides)]); }
    if (sk.def.pose) paires.push(['États posés', sk.etat.poses + ' → ' + sk.etat.consommes + ' consommé' + (sk.etat.consommes > 1 ? 's' : '') + ', ' + (sk.etat.expires + sk.etat.purges) + ' perdu' + (sk.etat.expires + sk.etat.purges > 1 ? 's' : '')]);
    if (f.bonus) { paires.push(['Bonus actif', sec(sk.bonusS) + ' (' + pc(sk.bonusS / st.duree) + ')']); if (sk.attaque && sk.totalCombos > 0) paires.push(['Combos couverts', sk.couvertCombos + ' sur ' + sk.totalCombos]); }
    if (f.malus) paires.push(['Malus actif', sec(sk.malusS) + ' (' + pc(sk.malusS / st.duree) + ')']);
    if (f.soin || f.soinPv || (f.conso && f.conso.soin)) { paires.push(['Soins utiles', fmt(sk.soinUtile)]); paires.push(['Soins en trop', fmt(sk.soinTrop)]); }
    if (f.bouclier) { paires.push(['Bouclier accordé', fmt(bo.accorde)]); paires.push(['Absorbé', fmt(bo.absorbe)]); paires.push(['Perdu à l\'expiration', fmt(bo.perdu + bo.reste)]); }
    if (f.etourdit) paires.push(['Étourdissement', sec(sk.stunS) + ' en ' + pl(sk.stuns, 'fois', 'fois')]);
    paires.push(['Mana dépensé', fmt(sk.manaDep)]);
    if (sk.manaRendu > 0) paires.push(['Mana rendu', fmt(sk.manaRendu)]);
    paires.push(['Lancers retardés', sk.retards.n ? sk.retards.n + ' (' + sec(sk.retards.secondes) + ')' : 'aucun']);
    al = alertesComp(st, c, sk);
    var legende = [el('span', null, el('i', { class: 'm1' }), 'Lancer')];
    if (sk.def.consomme) { legende.push(el('span', null, el('i', { class: 'm2' }), 'Combo')); legende.push(el('span', null, el('i', { class: 'm3' }), 'À vide')); }
    if (sk.esquives) legende.push(el('span', null, el('i', { class: 'm4' }), 'Esquivé'));
    if (sk.retards.n) legende.push(el('span', null, el('i', { class: 'm5' }), 'Attente'));
    if (sk.bonusIv.length || sk.malusIv.length || sk.def.pose) legende.push(el('span', null, el('i', { class: 'm6' }), 'Durée de l\'effet'));
    return el('section', { class: 'parch an-sec', style: 'padding:10px 12px;gap:9px;display:flex;flex-direction:column', 'aria-label': sk.nom },
      el('div', { class: 'an-ct' }, el('div', { class: 'an-ico an-t-' + sk.type }, ui.icone(sk.icone, 26)),
        el('div', { class: 'grandir col', style: 'gap:3px' }, el('span', { class: 'an-nom gotique', text: sk.nom }),
          el('div', { class: 'ligne', style: 'flex-wrap:wrap;gap:4px 6px' }, el('span', { class: 'an-pill', text: TYPES[sk.type] || sk.type }), el('span', { class: 'an-pill', text: modeTexte(sk) }), el('span', { class: 'an-pill', text: 'Niveau ' + sk.niv })))),
      el('div', { class: 'an-lanc' }, el('b', { text: pl(sk.lancers, 'lancer', 'lancers') + ' sur ' + sk.possibles }), el('span', { text: sk.mana + ' mana · recharge ' + sec(sk.rechEff) })),
      ui.jauge(Math.min(sk.lancers, sk.possibles), sk.possibles, sk.lancers >= sk.possibles * 0.8 ? 'verte' : sk.lancers >= sk.possibles * 0.5 ? 'doree' : 'rouge'),
      frise(st, sk, c), el('div', { class: 'an-leg' }, legende),
      gd(paires),
      al.length ? el('ul', { class: 'an-alerte' }, al.map(function (t) { return el('li', { text: t }); })) : el('ul', { class: 'an-alerte ok' }, el('li', { text: 'Rien à signaler sur cette compétence.' })));
  }
  function carteMana(c, titre) {
    var m = c.mana;
    return section(titre, null, [
      el('p', null, el('b', { text: sec(m.pleinS) }), ' à mana plein sur ' + sec(c._duree) + ' (' + pc(m.pleinPart) + ').'),
      ui.jauge(m.pleinS, c._duree, m.pleinPart > 0.25 ? 'rouge' : m.pleinPart > 0.1 ? 'doree' : 'verte'),
      gd([['Départ', fmt(m.depart) + ' sur ' + fmt(m.max)], ['Dépensé', fmt(m.depense)], ['Régénéré', fmt(m.regenere)], ['Régénération perdue', fmt(m.gaspille)], m.rendu > 0 ? ['Rendu par les compétences', fmt(m.rendu)] : null, ['Restant à la fin', fmt(m.restant)]])]);
  }
  function vueCompetences(D, params) {
    var st = D.stats, cote = params.cote || 'a', c = st[cote], racine = el('div', { class: 'an-contenu' });
    c._duree = st.duree;
    racine.appendChild(el('div', { class: 'an-seg' }, [['a', 'Toi'], ['b', 'Adversaire']].map(function (q) {
      return el('button', { type: 'button', 'aria-pressed': cote === q[0] ? 'true' : 'false', text: q[1], on: { click: function () { params.cote = q[0]; if (params.remontrer) params.remontrer(); } } });
    })));
    racine.appendChild(carteMana(c, cote === 'a' ? 'Ton mana' : 'Son mana'));
    if (!c.competences.length) racine.appendChild(section('Compétences', null, el('p', { text: cote === 'a' ? 'Aucune compétence équipée : seules tes attaques de base ont frappé.' : 'L\'adversaire n\'a aucune compétence.' })));
    c.competences.forEach(function (sk, i) { racine.appendChild(carteComp(st, c, sk, i)); });
    return racine;
  }

  // ---------- Défense
  function vueDefense(D) {
    var st = D.stats, c = st.a, d = c.defense, racine = el('div', { class: 'an-contenu' }), recu = d.recu, coul = couleurSource(recu), e = d.esquives;
    var corps = [el('p', null, el('b', { text: fmt(d.total) + ' dégâts reçus' }), ' ; il te restait ' + pc(c.pvFin / c.pvMax) + ' de vie (' + fmt(c.pvFin) + ' sur ' + fmt(c.pvMax) + ').')];
    if (recu.length && d.total > 0) corps.push(barres(recu, coul));
    corps.push(gd([
      d.plusGros ? ['Plus gros coup reçu', fmt(d.plusGros.deg) + ' à ' + mmss(d.plusGros.t) + ' (' + nomSource(d.plusGros.key) + ')'] : ['Plus gros coup reçu', '—'],
      ['Absorbé par bouclier', fmt(d.absorbe)], ['Esquives', fmt(e.total) + (e.total ? ' (' + e.attaques + ' attaques, ' + e.comps + ' compétences' + (e.coups ? ', ' + e.coups + ' coups chargés' : '') + ')' : '')],
      ['Soins reçus', fmt(c.soins.total)], c.soins.volVie > 0 ? ['Vol de vie', fmt(c.soins.volVie)] : null, c.soins.souffle > 0 ? ['Second souffle', fmt(c.soins.souffle)] : null,
      d.etourdi > 0 ? ['Étourdi', sec(d.etourdi)] : null, d.silence > 0 ? ['Réduit au silence', sec(d.silence)] : null,
      c.bouclier.accorde > 0 ? ['Boucliers', fmt(c.bouclier.accorde) + ' accordés, ' + fmt(c.bouclier.perdu + c.bouclier.reste) + ' perdus'] : null,
      c.soins.enTrop > 0.5 ? ['Soins en trop', fmt(c.soins.enTrop)] : null]));
    racine.appendChild(section('Dégâts reçus', fmt(d.total), corps));
    var et = carteEtats(st.b, 'États que tu subis', true);
    if (et) racine.appendChild(et);
    if (st.mecaniques.length) {
      racine.appendChild(section('Mécanique de l\'adversaire', null, st.mecaniques.map(function (m) {
        return el('div', { class: 'an-meca' }, el('h3', { text: m.titre }), el('ul', null, m.lignes.map(function (t) { return el('li', { text: t }); })));
      })));
    } else racine.appendChild(section('Mécanique de l\'adversaire', null, el('p', { text: 'Cet adversaire n\'a pas de mécanique spéciale : il se bat comme un combattant ordinaire.' })));
    return racine;
  }

  // ---------- Chronologie
  var FILTRES = [['tout', 'Tout'], ['mes', 'Mes actions'], ['adv', 'Adversaire'], ['comp', 'Compétences'], ['crit', 'Critiques']];
  function acteur(e) { return e.type === 'esquive' ? autre(e.src) : e.src; }
  function filtrer(D, f) {
    var l = [];
    D.stats.evts.forEach(function (e, i) {
      if (!e.txt) return;
      if (f === 'mes' && acteur(e) !== 'a') return;
      if (f === 'adv' && acteur(e) !== 'b') return;
      if (f === 'comp' && !(e.type === 'competence' || (e.type === 'esquive' && e.comp))) return;
      if (f === 'crit' && !e.crit) return;
      l.push({ e: e, i: i });
    });
    return l;
  }
  function vueChrono(D, params) {
    var st = D.stats, racine = el('div', { class: 'an-contenu' }), f = params.filtre || 'tout', pas = 80;
    var mom = st.moments.slice();
    if (mom.length > 18) { mom.sort(function (p, q) { return q.poids - p.poids; }); mom = mom.slice(0, 18); mom.sort(function (p, q) { return p.t - q.t; }); }
    racine.appendChild(section('Moments clés', mom.length + '', [el('ul', { class: 'an-mom' }, mom.map(function (m) { return el('li', { class: m.ton }, el('b', { text: mmss(m.t) }), el('span', { text: maj1(m.txt) + '.' })); }))]));
    racine.appendChild(el('div', { class: 'an-chips', role: 'group', 'aria-label': 'Filtrer le journal' }, FILTRES.map(function (q) {
      return el('button', { type: 'button', 'aria-pressed': f === q[0] ? 'true' : 'false', text: q[1], on: { click: function () { params.filtre = q[0]; params.page = 1; if (params.remontrer) params.remontrer(true); } } });
    })));
    var liste = filtrer(D, f), page = params.page || 1, ul = el('ul', { class: 'an-jr' }), corps = [ul];
    function remplir() {
      AG.vider(ul);
      liste.slice(0, page * pas).forEach(function (q) {
        var e = q.e, fl = st.flags[q.i], li = el('li', { class: acteur(e) + (e.crit ? ' crit' : '') }, el('b', { text: mmss(e.t) }), el('span', { text: e.txt }));
        if (e.crit) li.lastChild.appendChild(el('span', { class: 'an-tag', text: 'critique' }));
        if (fl && acteur(e) === 'a') li.lastChild.appendChild(el('span', { class: 'an-tag ' + fl, text: fl === 'combo' ? 'combo' : 'à vide' }));
        ul.appendChild(li);
      });
      if (suite.parentNode) suite.parentNode.removeChild(suite);
      if (liste.length > page * pas) { suite.querySelector('span').textContent = 'Voir la suite (' + fmt(liste.length - page * pas) + ' lignes de plus)'; corps.push(suite); ul.parentNode && ul.parentNode.appendChild(suite); }
    }
    var suite = el('button', { type: 'button', class: 'fer btn', style: 'min-height:46px', on: { click: function () { page++; params.page = page; remplir(); } } }, el('span', { text: '' }));
    var sec2 = section('Journal complet', fmt(liste.length) + ' lignes', corps);
    racine.appendChild(sec2);
    if (!liste.length) ul.appendChild(el('li', { class: 'neutre' }, el('span', { text: 'Rien à afficher avec ce filtre.' })));
    remplir();
    return racine;
  }

  var VUES = { resume: vueResume, degats: vueDegats, comp: vueCompetences, defense: vueDefense, chrono: vueChrono };
  var ONGLETS = [{ id: 'resume', texte: 'Résumé' }, { id: 'degats', texte: 'Dégâts' }, { id: 'comp', texte: 'Compétences' }, { id: 'defense', texte: 'Défense' }, { id: 'chrono', texte: 'Chronologie' }];

  AG.ecran('analyse', {
    nav: null,
    rendre: function (racine, params) {
      var D = (params && params.d) || A.dernier;
      racine.appendChild(ui.entete('Analyse du combat', { retour: true, sous: D && D.titre ? D.titre : null }));
      if (!D || !D.stats) { racine.appendChild(el('p', { class: 'an-vide', text: 'Aucun combat à analyser pour le moment.' })); return; }
      params.d = D;
      params.onglet = params.onglet || 'resume';
      var corps = el('div', { class: 'an' }), barre = el('div', { class: 'an-tabs' }), zone = el('div', { class: 'an-contenu' });
      corps.appendChild(barre); corps.appendChild(zone); racine.appendChild(corps);
      function montrer(id, garder) {
        var y = racine.scrollTop;
        params.onglet = id;
        AG.vider(barre); var gOng = ui.onglets(ONGLETS, id, function (nid) { if (nid !== params.onglet) { params.page = 1; montrer(nid); racine.scrollTop = 0; } }, { defile: true });
        barre.appendChild(gOng);
        // flèches de défilement : on voit tout de suite qu'il y a d'autres onglets de chaque côté
        var fg = el('button', { type: 'button', class: 'an-fl g', 'aria-label': 'Onglets précédents', text: '\u2039' }), fd = el('button', { type: 'button', class: 'an-fl d', 'aria-label': 'Onglets suivants', text: '\u203A' });
        function majFl() { fg.classList.toggle('on', gOng.scrollLeft > 4); fd.classList.toggle('on', gOng.scrollLeft + gOng.clientWidth < gOng.scrollWidth - 4); }
        fg.addEventListener('click', function () { gOng.scrollBy({ left: -gOng.clientWidth * 0.6, behavior: 'smooth' }); });
        fd.addEventListener('click', function () { gOng.scrollBy({ left: gOng.clientWidth * 0.6, behavior: 'smooth' }); });
        gOng.addEventListener('scroll', majFl, { passive: true });
        barre.appendChild(fg); barre.appendChild(fd); requestAnimationFrame(function () { requestAnimationFrame(majFl); });
        AG.vider(zone);
        params.remontrer = function (garderY) { montrer(params.onglet, garderY); };
        zone.appendChild(VUES[id](D, params));
        if (garder) racine.scrollTop = y;
        var actif = barre.querySelector('button[aria-pressed=true]'); if (actif && actif.scrollIntoView) { try { actif.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
      }
      montrer(params.onglet);
    },
    quitter: function () { }
  });

  /** Ouvre l'écran d'analyse. o = {resultat, a, b, titre} ; sans argument : rouvre le dernier combat analysé. */
  A.ouvrir = function (o) {
    var D;
    if (o && o.resultat) {
      var pj = AG.perso && AG.perso(), ec = AG.ecranCourant && AG.ecranCourant();
      D = { resultat: o.resultat, a: o.a, b: o.b, titre: o.titre || '', stats: null, conseils: null, vue: o.vue || null, rech: null,
        joueur: pj && o.a && pj.nom === o.a.nom && pj.cls === o.a.cls ? pj : null, usage: o.usage || (ec === 'tour' || (o.vue && o.vue.decor === 'tour') ? 'tour' : (o.vue && o.vue.decor === 'arene') ? 'attaque' : null) };
      try { D.stats = A.combat(o.resultat, o.a, o.b); }
      catch (e) { console.error(e); ui.toast('L\'analyse de ce combat n\'a pas pu être faite.'); return; }
      A.dernier = D;
      try { D.conseils = null; } catch (e2) { }
    } else D = A.dernier;
    if (!D) { ui.toast('Aucun combat à analyser.'); return; }
    AG.aller('analyse', { onglet: 'resume', d: D }, { remplacer: AG.ecranCourant && AG.ecranCourant() === 'analyse' });
    if (!D.conseils) {
      setTimeout(function () {
        if (A.dernier !== D || D.conseils) return;
        try { D.conseils = A.conseils(D.stats, D.a, D.b); }
        catch (e) { console.error(e); D.conseils = []; }
        if (D.rafraichirConseils && AG.ecranCourant() === 'analyse') D.rafraichirConseils();
        if (!D.rech) { try { lancerRecherche(D); if (D.rafraichirRecherche && AG.ecranCourant() === 'analyse') D.rafraichirRecherche(); } catch (e3) { console.error(e3); } }
      }, 40);
    }
  };
})();
