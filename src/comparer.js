/* Aguerri — comparaison de deux réglages (AG.comparer). Se charge après analyse.js.
 *
 *   AG.comparer.mesurer(a1, a2, b, n, options)  -> contrôle { progres, fini, arreter(), pas(ms), finir(), resultat }
 *        compare deux combattants (mêmes caractéristiques, réglages différents) contre `b` sur n combats aux MÊMES graines.
 *        resultat : { n, p1, p2, m1, m2, ecart (p2 - p1), marge (intervalle à 95 % de l'écart, appariée), significatif, meilleur ('1' | '2' | null) }
 *   AG.comparer.adversaires(p)  -> [{ id, nom, b }] : mannequin, étage suivant de la tour, boss déjà rencontrés, adversaire d'arène, classes à caractéristiques égales
 *   AG.comparer.ouvrir(params)  -> écran « comparer ». params : { base (combattant sans compétences), reglages [{ nom, comps, adopter }], adv [{ nom, b }], i1, i2, ia, n }
 *                                  sans argument : réglages et adversaires du personnage actif.
 * Ne touche jamais à la sauvegarde (sauf « Adopter », demandé par le joueur).
 */
(function () {
  'use strict';
  var AG = window.AG, U = AG.util;
  var C = AG.comparer = {};
  function marge(p, n) { return AG.analyse && AG.analyse.marge ? AG.analyse.marge(p, n) : 1.96 * Math.sqrt(p * (1 - p) / Math.max(1, n)); }

  // =====================================================================
  //  Mesure
  // =====================================================================
  C.mesurer = function (a1, a2, b, n, o) {
    o = o || {};
    var N = Math.max(10, n || 100), base = o.graine != null ? o.graine : 271828, SIM = AG.combat.simuler;
    var H = { progres: 0, fini: false, arrete: false, resultat: null, fait: 0 }, w1 = 0, w2 = 0, s = 0, s2 = 0;
    function un() {
      var g = base + H.fait * 1013, d1 = SIM(a1, b, g, { sansJournal: true }).vainqueur === 'a' ? 1 : 0, d2 = SIM(a2, b, g, { sansJournal: true }).vainqueur === 'a' ? 1 : 0, d = d2 - d1;
      w1 += d1; w2 += d2; s += d; s2 += d * d; H.fait++;
    }
    function conclure() {
      var m = s / N, v = Math.max(0, (s2 / N - m * m) * N / Math.max(1, N - 1)), mg = 1.96 * Math.sqrt(v / N), p1 = w1 / N, p2 = w2 / N;
      var sig = Math.abs(m) > mg && s2 > 0;
      H.resultat = { n: N, p1: p1, p2: p2, m1: marge(p1, N), m2: marge(p2, N), ecart: m, marge: mg, significatif: sig, meilleur: sig ? (m > 0 ? '2' : '1') : null };
      H.fini = true; H.progres = 1;
    }
    H.pas = function (ms) {
      var d = Date.now();
      if (H.fini || H.arrete) return H.fini;
      do { un(); } while (H.fait < N && Date.now() - d < ms);
      if (H.fait >= N) conclure(); else H.progres = H.fait / N;
      if (o.surProgres) o.surProgres(H);
      if (H.fini && o.surFin) o.surFin(H.resultat);
      return H.fini;
    };
    H.finir = function () { while (H.fait < N) un(); conclure(); if (o.surFin) o.surFin(H.resultat); return H.resultat; };
    H.arreter = function () { H.arrete = true; if (H._t) clearTimeout(H._t); H._t = 0; };
    if (!o.manuel && typeof setTimeout === 'function') (function boucle() { H._t = 0; if (H.fini || H.arrete) return; H.pas(o.tranche || 20); if (!H.fini && !H.arrete) H._t = setTimeout(boucle, 0); })();
    return H;
  };
  /** Phrase de conclusion, sans jargon. */
  C.verdict = function (r, nom1, nom2) {
    var pts = function (x) { return Math.round(Math.abs(x) * 100); };
    if (!r.significatif) return 'Écart non significatif : ' + (r.ecart === 0 ? 'les deux réglages donnent le même résultat' : nom2 + ' fait ' + (r.ecart > 0 ? '+' : '−') + pts(r.ecart) + ' points, mais la marge d\'erreur est de ± ' + pts(r.marge) + ' points') + '. Avec ' + r.n + ' combats, on ne peut pas dire lequel est meilleur ; essaie davantage de combats.';
    return (r.meilleur === '2' ? nom2 : nom1) + ' est meilleur : ' + pts(r.ecart) + ' points de victoires en plus (± ' + pts(r.marge) + '), sur ' + r.n + ' combats aux mêmes graines.';
  };

  // =====================================================================
  //  Adversaires de référence
  // =====================================================================
  var NOM_CLASSE = { guerrier: 'Guerrier', assassin: 'Assassin', archer: 'Archer', barde: 'Barde', mage: 'Mage', paladin: 'Paladin' };
  C.adversaires = function (p) {
    var L = [], R = AG.regles, mx = (p && p.tour && p.tour.max) || 0, i, e, ls;
    try { L.push({ id: 'mannequin', nom: 'Mannequin', b: AG.tour.mannequin() }); } catch (e1) { }
    try { e = AG.tour.etage(Math.min(AG.tour.MAX, mx + 1)); L.push({ id: 'etage', nom: 'Étage ' + e.n + (e.boss ? ' (boss)' : ''), b: e.combattant }); } catch (e2) { }
    try {
      for (i = Math.floor(mx / 10) * 10; i >= 10 && L.length < 6; i -= 10) { e = AG.tour.etage(i); if (e.boss || i % 10 === 0) L.push({ id: 'boss' + i, nom: 'Boss de l\'étage ' + i, b: e.combattant }); }
    } catch (e3) { }
    try {
      if (p && AG.social && AG.social.adversaires) { ls = AG.social.adversaires(p, 0); if (ls && ls[0]) L.push({ id: 'arene', nom: 'Arène : ' + ls[0].nom, b: ls[0].combattant }); }
    } catch (e4) { }
    if (p && R) {
      var mine = R.combattant(p), nb = Math.max(1, mine.competences.length || R.emplacements(p)), nv = 1 + Math.round((mine.competences.reduce(function (s, c) { return s + (c.niv || 1); }, 0) || nb) / nb - 1);
      Object.keys(NOM_CLASSE).forEach(function (cl) {
        if (cl === p.cls) return;
        var cfg = AG.competences.configParDefaut(cl, nb);
        L.push({ id: 'cl_' + cl, nom: NOM_CLASSE[cl] + ' à caractéristiques égales', court: NOM_CLASSE[cl], b: { nom: NOM_CLASSE[cl], cls: cl, stats: U.copie(mine.stats), effets: [], competences: cfg.map(function (x) { return { id: x.id, niv: nv, mode: x.mode, prio: x.prio, debut: x.debut, intervalle: x.intervalle }; }) } });
      });
    }
    return L;
  };
  /** Réglages comparables du personnage : actuel, réglages nommés remplis, réglage par défaut de la classe. */
  C.reglagesDe = function (p) {
    var R = AG.regles, L = [], base = R.combattant(p, { usage: 'aucun' });
    function ajout(nom, liste, cle) {
      var cb = R.validerComps(p, liste); if (!cb.length) return;
      L.push({ nom: nom, cle: cle, comps: cb.map(function (x) { var o = { id: x.id, niv: R.nivComp(p, x.id), mode: x.mode, prio: x.prio, debut: x.debut, intervalle: x.intervalle }; if (x.cond) o.cond = x.cond; return o; }) });
    }
    ajout('Réglage en cours', p.comps.equipees, 'cours');
    R.presets(p).forEach(function (s, i) { if (s.liste) ajout(s.nom, s.liste, 'p' + i); });
    var d = AG.competences.configParDefaut(p.cls, R.emplacements(p)).filter(function (x) { return R.connues(p).some(function (k) { return k.id === x.id; }); });
    ajout('Réglage de départ de la classe', d, 'defaut');
    return { base: base, reglages: L };
  };

  // =====================================================================
  //  Écran
  // =====================================================================
  if (typeof document === 'undefined' || !AG.el || !AG.ui || !AG.ecran) return;
  var el = AG.el, ui = AG.ui, enCours = null;
  var CSS = [
    '.cp{display:flex;flex-direction:column;flex-shrink:0;padding-bottom:28px}',
    '.cp-sec{margin:12px 16px 0;padding:10px 12px 12px;display:flex;flex-direction:column;gap:8px;flex-shrink:0}',
    '.cp-sec h2{margin:0;font-size:21px}',
    '.cp-sec p{margin:0;font-size:15px;line-height:1.3}',
    '.cp-chips{display:flex;flex-wrap:wrap;gap:6px}',
    '.cp-chips button{min-height:44px;padding:0 12px;border-radius:22px;font-size:15px;font-weight:700;color:var(--ivoire);background:#2A2130;border:1px solid var(--or2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.cp-chips button[aria-pressed=true]{background:linear-gradient(180deg,#FFF0B8 0%,#F6C650 34%,#DE9C2C 62%,#A9700F 100%);color:#3A2108;border-color:#5A3606;font-weight:800}',
    '.cp-chips button:disabled{opacity:.45}',
    '.cp-res{display:flex;flex-direction:column;gap:6px;padding:9px 11px;border-radius:8px;background:rgba(255,246,214,.45);box-shadow:inset 0 0 0 1px rgba(90,58,22,.35)}',
    '.cp-bar{display:flex;flex-direction:column;gap:2px;font-size:15px}',
    '.cp-bar .t{display:flex;justify-content:space-between;gap:8px}',
    '.cp-bar .p{position:relative;height:16px;border-radius:5px;background:rgba(43,29,20,.18);overflow:hidden}',
    '.cp-bar .p i{position:absolute;left:0;top:0;bottom:0;background:#34A866}',
    '.cp-bar.b .p i{background:#4F86F0}',
    '.cp-bar .p u{position:absolute;top:0;bottom:0;background:rgba(0,0,0,.35);text-decoration:none}',
    '.cp-verdict{font-weight:800;font-size:16px}',
    '.cp-verdict.non{color:var(--encre2)}',
    '.cp-act{display:flex;flex-wrap:wrap;gap:8px}',
    '.cp small{font-size:14px;color:var(--encre2)}'
  ].join('\n');
  (function () {
    var s = document.getElementById('css-comparer');
    if (!s) { s = el('style', { id: 'css-comparer' }); document.head.appendChild(s); }
    s.textContent = CSS;
  })();

  function pcs(x) { return Math.round(x * 100) + ' %'; }
  function barre(cls, nom, p, m) {
    var lo = Math.max(0, p - m), hi = Math.min(1, p + m);
    return el('div', { class: 'cp-bar ' + cls }, el('div', { class: 't' }, el('span', { text: nom }), el('b', { text: pcs(p) + ' (± ' + Math.round(m * 100) + ')' })),
      el('div', { class: 'p', role: 'img', 'aria-label': nom + ' : ' + pcs(p) + ', marge ± ' + Math.round(m * 100) + ' points' }, el('i', { style: 'width:' + (p * 100).toFixed(1) + '%' }), el('u', { style: 'left:' + (lo * 100).toFixed(1) + '%;width:' + Math.max(0.8, (hi - lo) * 100).toFixed(1) + '%;opacity:.35' })));
  }
  function rangee(items, actif, surChoix, off) {
    return el('div', { class: 'cp-chips' }, items.map(function (x, i) {
      return el('button', { type: 'button', 'aria-pressed': i === actif ? 'true' : 'false', disabled: off === i ? true : null, text: x, on: { click: function () { surChoix(i); } } });
    }));
  }

  /** Ouvre l'écran. params : voir l'en-tête. */
  C.ouvrir = function (params) {
    var P = params || {}, R = AG.regles, p = AG.perso && AG.perso();
    if (!P.base || !P.reglages) {
      if (!p) { ui.toast('Aucun personnage.'); return; }
      var rg = C.reglagesDe(p); P.base = rg.base; P.reglages = rg.reglages;
    }
    if (!P.adv) P.adv = C.adversaires(p);
    if (P.reglages.length < 2) { ui.toast('Il faut deux réglages à comparer : range-en un dans un emplacement.'); }
    AG.aller('comparer', { P: P }, { remplacer: AG.ecranCourant && AG.ecranCourant() === 'comparer' });
  };

  AG.ecran('comparer', {
    nav: null,
    rendre: function (racine, prm) {
      var P = prm.P;
      racine.appendChild(ui.entete('Comparer deux réglages', { retour: true }));
      if (!P) { racine.appendChild(el('p', { style: 'padding:14px 16px', text: 'Rien à comparer pour le moment.' })); return; }
      P.i1 = P.i1 != null ? Math.min(P.i1, P.reglages.length - 1) : 0;
      P.i2 = P.i2 != null ? Math.min(P.i2, P.reglages.length - 1) : Math.min(1, P.reglages.length - 1);
      P.ia = P.ia != null ? Math.min(P.ia, P.adv.length - 1) : 0;
      P.n = P.n || 100;
      var corps = el('div', { class: 'cp' }), zoneRes = el('div', { class: 'cp-sec parch' }), H = null;
      racine.appendChild(corps);
      function dessiner() {
        AG.vider(corps);
        var noms = P.reglages.map(function (r) { return r.nom; }), advs = P.adv.map(function (x) { return x.court || x.nom; });
        corps.appendChild(el('div', { class: 'cp-sec parch' }, el('h2', { class: 'gotique', text: 'Réglage A' }), rangee(noms, P.i1, function (i) { P.i1 = i; resultatPerime(); dessiner(); }), el('h2', { class: 'gotique', text: 'Réglage B' }), rangee(noms, P.i2, function (i) { P.i2 = i; resultatPerime(); dessiner(); })));
        corps.appendChild(el('div', { class: 'cp-sec parch' }, el('h2', { class: 'gotique', text: 'Adversaire' }), rangee(advs, P.ia, function (i) { P.ia = i; resultatPerime(); dessiner(); }),
          el('h2', { class: 'gotique', text: 'Nombre de combats' }), rangee(['30', '100', '300'], [30, 100, 300].indexOf(P.n), function (i) { P.n = [30, 100, 300][i]; resultatPerime(); dessiner(); }),
          el('small', { text: 'Les deux réglages jouent les mêmes combats (mêmes graines) : seule la différence de réglage compte. Plus il y a de combats, plus la marge d\'erreur est petite.' })));
        zoneRes = el('div', { class: 'cp-sec parch' });
        corps.appendChild(zoneRes);
        montrerRes();
      }
      function resultatPerime() { if (H) H.arreter(); H = null; P.res = null; }
      function lancer() {
        if (H) H.arreter();
        var r1 = P.reglages[P.i1], r2 = P.reglages[P.i2], adv = P.adv[P.ia];
        function mk(r) { return Object.assign({}, P.base, { competences: r.comps }); }
        P.res = null; P.enCours = true;
        H = enCours = C.mesurer(mk(r1), mk(r2), adv.b, P.n, { surProgres: function (h) { majProg(h); }, surFin: function (r) { P.res = r; P.enCours = false; montrerRes(); } });
        montrerRes();
      }
      var prog = null;
      function majProg(h) { if (prog) prog.style.width = (h.progres * 100).toFixed(0) + '%'; }
      function montrerRes() {
        AG.vider(zoneRes);
        var r1 = P.reglages[P.i1], r2 = P.reglages[P.i2];
        zoneRes.appendChild(el('h2', { class: 'gotique', text: 'Résultat' }));
        if (P.i1 === P.i2) { zoneRes.appendChild(el('p', { text: 'Choisis deux réglages différents.' })); return; }
        if (P.enCours && H && !H.fini) {
          prog = el('i', { style: 'width:' + (H.progres * 100).toFixed(0) + '%' });
          zoneRes.appendChild(el('div', { class: 'jauge doree', role: 'progressbar', 'aria-label': 'Comparaison en cours' }, prog));
          zoneRes.appendChild(ui.bouton('Arrêter', { style: 'fer', large: true, surClic: function () { H.arreter(); P.enCours = false; montrerRes(); } }));
          return;
        }
        if (P.res) {
          var r = P.res, ok = r.significatif;
          zoneRes.appendChild(el('div', { class: 'cp-res' },
            barre('a', 'A : ' + r1.nom, r.p1, r.m1), barre('b', 'B : ' + r2.nom, r.p2, r.m2),
            el('p', { class: 'cp-verdict' + (ok ? '' : ' non'), text: C.verdict(r, 'A (' + r1.nom + ')', 'B (' + r2.nom + ')') }),
            el('small', { text: 'Écart B moins A : ' + (r.ecart >= 0 ? '+' : '−') + Math.round(Math.abs(r.ecart) * 100) + ' points, intervalle de confiance à 95 % : ± ' + Math.round(r.marge * 100) + ' points.' })));
          var act = el('div', { class: 'cp-act' });
          if (ok && r2.adopter && r.meilleur === '2') act.appendChild(ui.bouton('Adopter B', { surClic: function () { r2.adopter(); ui.toast('Réglage adopté.'); } }));
          act.appendChild(ui.bouton('Refaire', { style: 'fer', surClic: lancer }));
          zoneRes.appendChild(act);
        } else {
          zoneRes.appendChild(el('p', { text: 'Compare ' + r1.nom + ' et ' + r2.nom + ' contre ' + P.adv[P.ia].nom + ', sur ' + P.n + ' combats.' }));
          zoneRes.appendChild(ui.bouton('Lancer la comparaison', { large: true, surClic: lancer }));
        }
      }
      dessiner();
    },
    quitter: function () { if (enCours) enCours.arreter(); enCours = null; }
  });
})();
