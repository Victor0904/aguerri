/* Q8 : descriptions de compétences contre effets réels + cas dégénérés. node q8.js [desc|degeneres] */
'use strict';
var K = require('./lib.js'), AG = K.AG, R = AG.combat.R, L = K.L, CL = K.CLASSES, fs = require('fs');
var mode = process.argv[2] || 'tout', out = {};
function W(txt) { console.log(txt); }
if (mode === 'desc' || mode === 'tout') {
  var SV = { VAR: R.VAR, FORME: R.FORME, CRIT_MAX: R.CRIT_MAX, ESQ_MAX: R.ESQ_MAX };
  R.VAR = 0; R.FORME = 0; R.CRIT_MAX = 0; R.ESQ_MAX = 0;
  var man = AG.tour.mannequin();
  function cast(cls, ids, niv, extra) {
    var comps = ids.map(function (id, i) { return { id: id, niv: niv, mode: 'auto', prio: i + 1 }; });
    var a = K.perso(cls, 300, comps), res = AG.combat.simuler(a, extra || man, 123, {});
    return { a: a, res: res, evts: res.evts.filter(function (e) { return e.src === 'a' && e.type === 'competence'; }) };
  }
  var fa = function (cls, niv) { return AG.combat.derive(K.perso(cls, 300, []), K.perso('guerrier', 300, [])); };
  var rows = [];
  function ligne(id, niv, claim, mesure, note) { rows.push({ id: id, niv: niv, claim: claim, mesure: mesure, ratio: claim ? mesure / claim : null, note: note || '' }); }
  [1, 10].forEach(function (niv) {
    var m = AG.competences.facteur(niv);
    // 1 dégâts directs : brise-garde (160 %), sacrifice (520 %), rafale (3 x 130 %), blizzard incantation, météore
    // le mannequin calque le niveau de l'adversaire : on mesure donc sa résistance réelle avec les dégâts d'une attaque connue
    ['brise_garde', 'sacrifice_de_sang', 'rafale_de_lames', 'blizzard', 'meteore', 'foudre', 'frappe_lourde'].forEach(function (id) {
      var d = L[id], cls = d.cls, ids = [id], pre = null;
      if (d.consomme) { var pz = AG.competences.deClasse(cls).filter(function (q) { return q.pose === d.consomme; })[0]; ids = [pz.id, id]; }
      var c = cast(cls, ids, niv), f = AG.combat.derive(c.a, man);
      var e = c.evts.filter(function (x) { return x.comp === id && x.deg; })[0]; if (!e) { ligne(id, niv, 0, 0, 'jamais lancé'); return; }
      var nbc = d.fx.coups || 1, claim = d.fx.deg * m * (d.consomme ? d.fx.conso.mult : 1) * nbc;
      // résistance du mannequin calqué : on la déduit d'une attaque de base du journal
      var att = c.res.evts.filter(function (x) { return x.src === 'a' && x.type === 'attaque' && x.deg; })[0];
      var resist = att ? 1 - att.deg / f.degatsAttaque : 0;
      var brise = d.consomme === 'brise' ? 1.12 : 1;
      var txt = AG.competences.description(id, niv), mt = txt.match(/(\d+) %/g);
      ligne(id, niv, claim * f.degatsAttaque * (1 - resist), e.deg, 'texte: ' + txt.slice(0, 120) + ' | rapport à (1-résistance)=' + (1 - resist).toFixed(3) + (brise > 1 ? ' | consomme Brisé: +12 % non annoncé ? ratio/1.12=' + (e.deg / (claim * f.degatsAttaque * (1 - resist) * brise)).toFixed(3) : ''));
    });
    // 2 durées d'état et d'étourdissement, silence, bouclier, vol de mana, sacrifice
    [['brise_garde', 'duree', 6], ['jarret_tranche', 'duree', 5], ['coup_de_bouclier', 'etourdit', 1.8], ['fleche_de_silence', 'silence', 2.5], ['mot_de_silence', 'silence', 2.5], ['marteau_de_justice', 'etourdit', 1.6]].forEach(function (z) {
      var id = z[0], c = cast(L[id].cls, [id], niv), e = c.evts.filter(function (x) { return x.comp === id; })[0];
      ligne(id + '.' + z[1], niv, z[2], e ? e[z[1]] : 0, e && e[z[1]] ? '' : 'champ absent');
    });
    ['siphon_arcanique', 'vol_d_energie', 'harmonie_volee'].forEach(function (id) {
      var d = L[id], c = cast(d.cls, [id], niv), e = c.evts.filter(function (x) { return x.comp === id; })[0], claim = Math.round(d.fx.volMana * m);
      ligne(id + '.volMana', niv, claim, e ? e.vole : 0, 'description: ' + AG.competences.description(id, niv).match(/Vole [^.]*\./)[0] + ' | R.VOL_MANA=' + R.VOL_MANA + ' ; borné par le mana restant de la cible (mannequin)');
    });
    // 3 bouclier : garde de fer 15 % PV, bouclier sacré 13 %, barrière arcanique 100 % soin
    ['garde_de_fer', 'bouclier_sacre', 'barriere_arcanique'].forEach(function (id) {
      var d = L[id], c = cast(d.cls, [id], niv), f = AG.combat.derive(c.a, man), e = c.res.evts.filter(function (x) { return x.src === 'a' && x.type === 'bouclier' || (x.src === 'a' && x.comp === id); })[0];
      var m2 = e && e.txt.match(/bouclier de ([\d\s ]+)/), val = m2 ? Number(m2[1].replace(/[\s ]/g, '')) : 0;
      var claim = Math.round((d.fx.bouclier.pv ? f.pvMax * d.fx.bouclier.pv : f.soin * d.fx.bouclier.soin) * m);
      ligne(id + '.bouclier', niv, claim, val, e ? '' : 'pas d\'événement');
    });
    // 4 soin : imposition des mains (145 % puissance de soin) contre un adversaire qui frappe
    ['imposition_des_mains'].forEach(function (id) {
      var d = L[id], b = K.perso('guerrier', 300, K.defMoteur('guerrier', 3, 1)), c = cast(d.cls, [id], niv, b), f = AG.combat.derive(c.a, b);
      var e = c.evts.filter(function (x) { return x.comp === id && x.soin; })[0], claim = Math.min(f.soin * d.fx.soin * m, f.pvMax);
      ligne(id + '.soin', niv, Math.round(f.soin * d.fx.soin * m), e ? e.soin : 0, 'borné par la vie manquante (' + (e ? 'soin réel' : 'aucun') + ')');
    });
  });
  // 5 cumul (rage croissante), selon (choc thermique), fenêtre critique, étourdi (colère divine), exécution
  (function () {
    var m = 1;
    // Sonné : +30 % sur le coup suivant un étourdissement
    var c = cast('paladin', ['marteau_de_justice', 'colere_divine'], 1), e = c.evts.filter(function (x) { return x.comp === 'colere_divine' && x.deg; })[0], f = AG.combat.derive(c.a, man);
    var att = c.res.evts.filter(function (x) { return x.src === 'a' && x.type === 'attaque' && x.deg; })[0], resist = 1 - att.deg / f.degatsAttaque;
    var claim = L.colere_divine.fx.deg * L.colere_divine.fx.si.mult * f.degatsAttaque * (1 - resist);
    ligne('colere_divine (mannequin étourdi)', 1, claim, e ? e.deg : 0, 'mannequin étourdi : texte annonce ×' + L.colere_divine.fx.si.mult + ' ; Sonné +30 % s\'ajoute : ratio ' + (e ? (e.deg / claim).toFixed(3) : '') + (e && e.fenetre ? ' (fenêtre ok)' : ' (pas de fenêtre : lancé sans étourdissement)'));
  })();
  Object.keys(SV).forEach(function (k) { R[k] = SV[k]; });
  out.desc = rows;
  rows.forEach(function (r) { W((r.id + ' niv' + r.niv).padEnd(40) + ' annoncé ' + (+r.claim).toFixed(1).padStart(9) + '  mesuré ' + (+r.mesure).toFixed(1).padStart(9) + '  ratio ' + (r.ratio != null ? r.ratio.toFixed(3) : '-') + '  ' + r.note.slice(0, 200)); });
}
/* 2e série : états et bonus (taux d'attaque, Sonné, anti-soin, riposte) */
if (mode === 'etats' || mode === 'tout') {
  var SV2 = { VAR: R.VAR, FORME: R.FORME, CRIT_MAX: R.CRIT_MAX, ESQ_MAX: R.ESQ_MAX }, man2 = AG.tour.mannequin(), res2 = [];
  R.VAR = 0; R.FORME = 0; R.CRIT_MAX = 0; R.ESQ_MAX = 0;
  function rate(evts, a, b) { var n = evts.filter(function (e) { return e.src === 'a' && e.type === 'attaque' && e.t >= a && e.t < b; }).length; return n / (b - a); }
  function run(cls, ids, niv, adv, seed) { var a = K.perso(cls, 300, ids.map(function (id, i) { return { id: id, niv: niv, mode: 'auto', prio: i + 1 }; })); return AG.combat.simuler(a, adv || man2, seed || 5, {}); }
  // vitesse d'attaque : danse des lames (+100 %), hymne (+25 %), Gelé (-25 %), moyennes sur 80 graines
  [['danse_des_lames', 'assassin', 1.0, 'vitesse d\'attaque +100 %'], ['hymne_de_vaillance', 'barde', 0.25, 'vitesse d\'attaque +25 %']].forEach(function (z) {
    var inW = 0, outW = 0, i, r, cast;
    for (i = 0; i < 80; i++) { r = run(z[1], [z[0]], 1, null, 500 + i); cast = r.evts.filter(function (e) { return e.comp === z[0] && e.src === 'a'; })[0].t; inW += rate(r.evts, cast + 0.2, cast + 7.8); outW += rate(r.evts, cast + 8.6, cast + 15.2); }
    res2.push({ test: z[0] + ' (' + z[3] + ')', annonce: 1 + z[2], mesure: inW / outW, note: 'cadence pendant / hors effet, 80 graines' });
  });
  (function () {
    var a = K.perso('mage', 300, [{ id: 'trait_de_givre', niv: 1, mode: 'auto', prio: 1 }]), b = K.perso('guerrier', 300, []), gel = 0, libre = 0, i, r, t0;
    for (i = 0; i < 80; i++) {
      r = AG.combat.simuler(a, b, 700 + i, {}); t0 = r.evts.filter(function (e) { return e.type === 'competence' && e.src === 'a' && e.etat === 'gele'; })[0];
      var ev = r.evts.filter(function (e) { return e.src === 'b' && e.type === 'attaque'; });
      gel += ev.filter(function (e) { return e.t > t0.t + 0.2 && e.t < t0.t + 5.9; }).length / 5.7; libre += ev.filter(function (e) { return e.t > t0.t + 6.4 && e.t < t0.t + 10.1; }).length / 3.7;
    }
    res2.push({ test: 'Gelé : attaque 25 % moins vite', annonce: 0.75, mesure: gel / libre, note: 'cadence gelé / libre, 80 graines' });
  })();
  // Sonné : un même coup de base sur cible étourdie / non étourdie (moyenne sur 200 coups de base)
  (function () {
    var a = K.perso('paladin', 300, [{ id: 'marteau_de_justice', niv: 1, mode: 'auto', prio: 1 }]), b = K.perso('guerrier', 300, []), sInn = [], sSt = [], i, r, cast, stunEnd;
    for (i = 0; i < 60; i++) {
      r = AG.combat.simuler(a, b, 100 + i, {}); cast = r.evts.filter(function (e) { return e.comp === 'marteau_de_justice' && e.src === 'a'; })[0]; if (!cast) continue; stunEnd = cast.t + 1.6;
      r.evts.forEach(function (e) { if (e.src === 'a' && e.type === 'attaque' && e.deg) { if (e.t > cast.t && e.t < stunEnd) sSt.push(e.deg); else if (e.t > stunEnd + 0.5 && e.t < 14) sInn.push(e.deg); } });
    }
    var mo = function (l) { return l.reduce(function (x, y) { return x + y; }, 0) / (l.length || 1); };
    res2.push({ test: 'Sonné : +30 % de dégâts sur étourdi (attaques de base)', annonce: 1.3, mesure: mo(sSt) / mo(sInn), note: 'n étourdi=' + sSt.length + ' normal=' + sInn.length });
  })();
  // Enflammé : -60 % de soins reçus (heals non bornés par la vie manquante, avec / sans état)
  (function () {
    var a = K.perso('paladin', 300, [{ id: 'imposition_des_mains', niv: 1, mode: 'auto', prio: 1 }]), b = K.perso('archer', 300, [{ id: 'fleche_enflammee', niv: 1, mode: 'auto', prio: 1 }]);
    var f = AG.combat.derive(a, b), nominal = Math.round(f.soin * 1.45), avec = [], sans = [], i, r;
    for (i = 0; i < 80; i++) {
      r = AG.combat.simuler(a, b, 300 + i, {});
      var poses = r.evts.filter(function (e) { return e.src === 'b' && e.comp === 'fleche_enflammee' && e.etat === 'enflamme'; }).map(function (e) { return e.t; });
      r.evts.forEach(function (e) {
        if (e.src === 'a' && e.comp === 'imposition_des_mains' && e.soin) {
          var avant = e.pv.a - e.soin, manque = r.a.pvMax - avant, enfl = poses.some(function (t) { return e.t > t && e.t < t + 6; });
          if (manque > nominal + 1) (enfl ? avec : sans).push(e.soin / nominal);
        }
      });
    }
    var mo = function (l) { return l.length ? l.reduce(function (x, y) { return x + y; }, 0) / l.length : NaN; };
    res2.push({ test: 'Enflammé : soins reçus -60 % (soin / valeur nominale)', annonce: 0.4, mesure: mo(avec), note: 'enflammé n=' + avec.length + ' ; sans état: ' + mo(sans).toFixed(3) + ' n=' + sans.length });
  })();
  Object.keys(SV2).forEach(function (k) { R[k] = SV2[k]; });
  out.etats = res2;
  res2.forEach(function (r) { W(r.test.padEnd(60) + ' annoncé ' + r.annonce + ' mesuré ' + (r.mesure != null ? r.mesure.toFixed(3) : '-') + ' ' + r.note); });
}
fs.writeFileSync(__dirname + '/data/Q8_' + mode + '.json', JSON.stringify(out));
