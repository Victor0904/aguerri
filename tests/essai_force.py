"""Essais du mini-jeu « force » : python3 tests/essai_force.py <mode> [options]

  simu [n]      joueurs automatiques sur horloge virtuelle (n séances par joueur, 60 par défaut) :
                joueur exact (relâche au centre) et joueurs avec une erreur de timing gaussienne
  reel          deux séances en temps réel dans Chrome (joueur exact, puis écart-type 70 ms)
  captures      captures d'écran d'instants choisis (charge, impact, raté, niveaux élevés, fin, petits écrans)
  arret         vérifie arreter() (plus rien ne tourne) et que surFin n'est appelé qu'une fois
  entrees       vraies entrées : doigt (CDP), souris, barre d'espace
  tout          tout ce qui précède

L'horloge virtuelle remplace performance.now, requestAnimationFrame et les minuteries de la page :
une séance de 70 s se joue en une fraction de seconde, à 60 images par seconde simulées, et le relâchement
tombe à la fraction de milliseconde près. Le joueur lit ctrl.essai() (photographie de la partie)."""
import sys, os, json, statistics
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')

HORLOGE = r"""
(() => {
  let t = performance.now() + 1e7, seq = 1, image = t + 1000 / 60;
  const minuteries = new Map(); let rafs = [];
  performance.now = () => t;
  window.requestAnimationFrame = cb => { const id = seq++; rafs.push({ id, cb }); return id; };
  window.cancelAnimationFrame = id => { rafs = rafs.filter(r => r.id !== id); };
  window.setTimeout = (cb, d, ...a) => { const id = seq++; minuteries.set(id, { t: t + (+d || 0), cb, a }); return id; };
  window.setInterval = (cb, d, ...a) => { const id = seq++; minuteries.set(id, { t: t + (+d || 0), cb, a, tous: Math.max(1, +d || 0) }); return id; };
  window.clearTimeout = window.clearInterval = id => { minuteries.delete(id); };
  window.__vc = {
    images: 0,
    now: () => t,
    attente: () => ({ rafs: rafs.length, minuteries: minuteries.size }),
    jusqua(cible) {
      for (;;) {
        let idM = null, tM = Infinity;
        for (const [id, m] of minuteries) if (m.t < tM) { tM = m.t; idM = id; }
        const tN = Math.min(tM, image);
        if (tN > cible) break;
        t = Math.max(t, tN);
        if (tM <= image) { const m = minuteries.get(idM); if (m.tous) m.t += m.tous; else minuteries.delete(idM); m.cb.apply(null, m.a); }
        else { image += 1000 / 60; const f = rafs; rafs = []; this.images++; for (const r of f) r.cb(t); }
      }
      t = cible;
    },
    avancer(ms) { this.jusqua(t + ms); }
  };
})();
"""

OUTILS = r"""
(() => {
  const hasard = g => { let a = g >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
  const gauss = rnd => { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  const geste = (zone, type) => zone.dispatchEvent(new PointerEvent(type, { pointerId: 7, isPrimary: true, button: 0, buttons: type === 'pointerdown' ? 1 : 0, bubbles: true, cancelable: true, pointerType: 'touch', clientX: 195, clientY: 700 }));
  const T = window.__outils = { hasard, gauss, geste };

  /** Monte une séance neuve dans #app, comme le fait le banc d'essai. */
  T.monter = (graine) => {
    const AG = window.AG, app = document.getElementById('app'); AG.vider(app);
    const def = AG.jeux.liste.force, hud = AG.jeux.hud(app, { titre: def.nom });
    const s = { fins: [], hud, zone: hud.zone };
    s.ctrl = def.lancer(hud.zone, { graine, hud, surFin: r => s.fins.push(r) });
    return s;
  };

  /** Passe le décompte. Asynchrone : la promesse du décompte ne se résout qu'entre deux tâches. */
  T.depart = async (s) => { let garde = 0; while (s.ctrl.essai().etat === 'attente' && garde++ < 2000) { window.__vc.avancer(10); await null; } };

  /** Séance complète sur horloge virtuelle. sigma : écart-type de l'erreur de relâchement (ms) ; delai : temps de reprise entre deux coups (ms).
      jusquAuNiveau : s'arrête dès que ce niveau est en cours (pour les captures). */
  T.seance = async (o) => {
    const vc = window.__vc, s = o.seance || T.monter(o.graine), ctrl = s.ctrl, rnd = hasard(o.graineBot || 1);
    await T.depart(s);
    const t0 = vc.now(), journal = [], passages = {};
    while (!s.fins.length && vc.now() - t0 < 120000) {
      const e = ctrl.essai();
      if (o.jusquAuNiveau && e.niveau >= o.jusquAuNiveau && e.etat === 'pret') break;
      if (e.etat !== 'pret') { vc.avancer(4); continue; }
      if (o.delai) { vc.avancer(o.delai * (0.7 + 0.6 * rnd())); if (ctrl.essai().etat !== 'pret') continue; }
      geste(s.zone, 'pointerdown');
      const c = ctrl.essai();
      if (c.etat !== 'charge') { geste(s.zone, 'pointerup'); vc.avancer(4); continue; }
      const cible = Math.max(0, c.ideal + (o.sigma ? o.sigma * gauss(rnd) : 0) + (o.biais || 0));
      vc.avancer(cible);
      geste(s.zone, 'pointerup');
      vc.avancer(90);                       // l'impact tombe à la première image après 70 ms
      const a = ctrl.essai();
      journal.push({ n: c.niveau, profil: c.profil, verdict: a.vies < c.vies ? 'rate' : (a.reussi > c.reussi ? 'monte' : a.points > c.points ? 'bien' : 'annule') });
      if (a.reussi > c.reussi) passages[a.reussi] = Math.round(vc.now() - t0);
    }
    const e = ctrl.essai();
    return { resultat: s.fins[0] || null, nbFins: s.fins.length, duree: Math.round(vc.now() - t0), temps: Math.round(e.temps), vies: e.vies, journal, passages, seance: o.garder ? s : null };
  };
})();
"""

BOT_REEL = r"""
async (o) => {
  const T = window.__outils, ctrl = window.__ctrl, zone = document.querySelector('.jeu-zone'), rnd = T.hasard(o.graineBot || 1);
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  const jusqua = async t => { const r = t - performance.now(); if (r > 8) await dormir(r - 7); while (performance.now() < t) {} };
  const t0 = performance.now(); let coups = 0;
  while (!window.__resultat && performance.now() - t0 < 100000) {
    const e = ctrl.essai();
    if (e.etat !== 'pret') { await dormir(4); continue; }
    if (o.delai) { await dormir(o.delai * (0.7 + 0.6 * rnd())); if (ctrl.essai().etat !== 'pret') continue; }
    const bas = performance.now(); T.geste(zone, 'pointerdown');
    const c = ctrl.essai();
    if (c.etat !== 'charge') { T.geste(zone, 'pointerup'); await dormir(4); continue; }
    await jusqua(bas + Math.max(0, c.ideal + (o.sigma ? o.sigma * T.gauss(rnd) : 0)));
    T.geste(zone, 'pointerup'); coups++;
    await dormir(20);
  }
  return { resultat: window.__resultat, duree: Math.round(performance.now() - t0), coups, voiles: document.querySelectorAll('.voile').length };
}
"""


def ouvrir(pw, graine=12345, virtuel=False, largeur=390, hauteur=844, tactile=True, seuil=None):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': largeur, 'height': hauteur}, device_scale_factor=2, has_touch=tactile, is_mobile=tactile)
    page = ctx.new_page()
    erreurs = []
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    if virtuel:
        page.add_init_script(HORLOGE)
    page.goto('file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=force&graine=%d' % graine + ('&seuil=%d' % seuil if seuil else ''))
    page.wait_for_selector('#commencer', timeout=8000)
    page.evaluate(OUTILS)
    return nav, page, erreurs


def propres(erreurs):
    return [e for e in erreurs if 'favicon' not in e and 'ERR_' not in e]


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    # relâche les animations figées par figer(), sinon elles resteraient affichées sur les captures suivantes
    page.evaluate('() => document.getAnimations().forEach(a => { try { if (a.playState === "paused") a.finish(); } catch (e) {} })')
    return chemin


def resume(niveaux):
    n = sorted(niveaux)
    return 'moyenne %.1f | min %d | 10 %% %d | médiane %d | 90 %% %d | max %d' % (statistics.mean(n), n[0], n[len(n) // 10], n[len(n) // 2], n[(9 * len(n)) // 10], n[-1])


def simu(pw, n=60):
    nav, page, erreurs = ouvrir(pw, virtuel=True)
    print('--- joueurs automatiques, horloge virtuelle, %d séances chacun' % n)
    bilan = {}
    for nom, sigma, delai in [('exact', 0, 0), ('exact, reprise 250 ms', 0, 250), ('σ 20 ms', 20, 250), ('σ 35 ms', 35, 250), ('σ 50 ms', 50, 250), ('σ 70 ms', 70, 250), ('σ 100 ms', 100, 300)]:
        niveaux, durees, fins, vingt, hist = [], [], set(), [], {}
        for i in range(n):
            r = page.evaluate('o => window.__outils.seance(o)', {'graine': 1000 + i * 7919, 'graineBot': 77 + i, 'sigma': sigma, 'delai': delai})
            assert r['resultat'] is not None, 'séance sans résultat : %r' % r
            niveaux.append(r['resultat']['niveau']); durees.append(r['duree']); fins.add(r['nbFins'])
            if '20' in r['passages']: vingt.append(r['passages']['20'])
            if '16' in r['passages']: hist.setdefault(16, []).append(r['passages']['16'])
        bilan[nom] = niveaux
        ligne = '%-22s niveau : %s | durée moy. %.1f s (max %.1f)' % (nom, resume(niveaux), statistics.mean(durees) / 1000, max(durees) / 1000)
        if hist.get(16): ligne += ' | niveau 16 en %.1f s' % (statistics.mean(hist[16]) / 1000)
        if vingt: ligne += ' | niveau 20 en %.1f s' % (statistics.mean(vingt) / 1000)
        print(ligne, '| appels surFin', sorted(fins))
    print('erreurs', propres(erreurs))
    nav.close()
    return bilan


def reel(pw):
    print('--- temps réel')
    for nom, sigma, delai in [('exact', 0, 0), ('σ 70 ms', 70, 250)]:
        nav, page, erreurs = ouvrir(pw)
        page.tap('#commencer')
        r = page.evaluate(BOT_REEL, {'sigma': sigma, 'delai': delai, 'graineBot': 5})
        page.wait_for_timeout(400)
        print('%-10s' % nom, json.dumps(r, ensure_ascii=False), 'erreurs', propres(erreurs))
        capture(page, 'force_reel_%s' % ('exact' if not sigma else 'sigma70'))
        nav.close()


def figer(page, ms):
    """Fige toutes les animations CSS à `ms` de leur début : la capture ne dépend plus du temps réel."""
    page.evaluate('ms => document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ms; } catch (e) {} })', ms)


def captures(pw):
    print('--- captures')
    nav, page, erreurs = ouvrir(pw, virtuel=True)
    page.evaluate("""async () => { const T = window.__outils, vc = window.__vc; const s = window.__s = T.monter(12345);
      await T.depart(s);
      T.geste(s.zone, 'pointerdown'); vc.avancer(s.ctrl.essai().ideal + 100); }""")   # dans la zone, hors du centre : « Bien »
    print(capture(page, 'force_a_charge'))
    page.evaluate("() => { const T = window.__outils, vc = window.__vc, s = window.__s; T.geste(s.zone, 'pointerup'); vc.avancer(125); }")
    figer(page, 90)
    print(capture(page, 'force_b_bien'), page.evaluate('window.__s.ctrl.essai()'))
    page.evaluate("""() => { const T = window.__outils, vc = window.__vc, s = window.__s; vc.avancer(500);
      T.geste(s.zone, 'pointerdown'); vc.avancer(s.ctrl.essai().ideal); T.geste(s.zone, 'pointerup'); vc.avancer(112); }""")
    figer(page, 45)
    print(capture(page, 'force_c_parfait'))
    page.evaluate("""() => { const T = window.__outils, vc = window.__vc, s = window.__s; vc.avancer(600);
      T.geste(s.zone, 'pointerdown'); vc.avancer(s.ctrl.essai().ideal + 420); T.geste(s.zone, 'pointerup'); vc.avancer(125); }""")
    figer(page, 110)
    print(capture(page, 'force_d_rate'))
    for niv, nom in [(9, 'e_niveau9'), (14, 'f_niveau14'), (19, 'g_niveau19')]:
        page.evaluate("""async n => { const T = window.__outils, vc = window.__vc; const s = window.__s = T.monter(4242 + n);
          await T.seance({ seance: s, jusquAuNiveau: n }); vc.avancer(30);
          T.geste(s.zone, 'pointerdown'); vc.avancer(s.ctrl.essai().ideal * 0.8); }""", niv)
        print(capture(page, 'force_' + nom), page.evaluate('(() => { const e = window.__s.ctrl.essai(); return [e.niveau, e.profil, e.demi.toFixed(4), Math.round(e.course)]; })()'))
    page.evaluate("""() => { const T = window.__outils, vc = window.__vc, s = window.__s; T.geste(s.zone, 'pointerup'); vc.avancer(125); }""")
    figer(page, 200)
    print(capture(page, 'force_h_trop_faible'))
    nav.close()
    # fin de séance dans le banc d'essai, puis petits et grands écrans
    for nom, l, h, tactile, seuil in [('i_fin', 390, 844, True, None), ('j_320x560', 320, 560, True, None), ('k_430x932', 430, 932, True, None), ('l_bureau', 1100, 700, False, None), ('m_390x700', 390, 700, True, 8), ('n_320_seuil', 320, 640, True, 12), ('o_paysage', 760, 420, True, None)]:
        nav, page, erreurs = ouvrir(pw, virtuel=True, largeur=l, hauteur=h, tactile=tactile, seuil=seuil)
        page.click('#commencer')
        page.evaluate("""async fin => { const T = window.__outils, vc = window.__vc; const s = { ctrl: window.__ctrl, zone: document.querySelector('.jeu-zone'), fins: [] };
          if (fin) { T.seance({ seance: s, sigma: 70, delai: 250, graineBot: 3 }).catch(() => 0); for (let i = 0; i < 400 && !window.__resultat; i++) await null; return; }
          await T.seance({ seance: s, jusquAuNiveau: 3 }); vc.avancer(30); T.geste(s.zone, 'pointerdown'); vc.avancer(window.__ctrl.essai().ideal); }""", nom == 'i_fin')
        page.wait_for_timeout(900)   # laisse finir les animations CSS (temps réel) du dernier coup
        print(capture(page, 'force_' + nom), 'zone', page.evaluate("(() => { const z = document.querySelector('.jeu-zone'); return [z.clientWidth, z.clientHeight]; })()"), 'erreurs', propres(erreurs))
        nav.close()


def arret(pw):
    print('--- arreter() et surFin')
    nav, page, erreurs = ouvrir(pw, virtuel=True)
    r = page.evaluate("""async () => {
      const T = window.__outils, vc = window.__vc, bilan = {};
      const compte = () => { const a = vc.attente(); return a.rafs + a.minuteries; };
      const ecoutes = { n: 0 }, aj = EventTarget.prototype.addEventListener, re = EventTarget.prototype.removeEventListener;
      EventTarget.prototype.addEventListener = function (...a) { if (this === window || this === document || (this.classList && this.classList.contains('jeu-zone'))) ecoutes.n++; return aj.apply(this, a); };
      EventTarget.prototype.removeEventListener = function (...a) { if (this === window || this === document || (this.classList && this.classList.contains('jeu-zone'))) ecoutes.n--; return re.apply(this, a); };
      // 1. arrêt pendant le décompte
      let s = T.monter(1); vc.avancer(700); s.ctrl.arreter(); vc.avancer(5000);
      bilan.decompte = { enAttente: compte(), ecouteurs: ecoutes.n, fins: s.fins.length, zoneVide: s.zone.children.length === 0, etat: s.ctrl.essai().etat };
      // 2. arrêt en pleine charge
      s = T.monter(2); await T.depart(s);
      T.geste(s.zone, 'pointerdown'); vc.avancer(300); const avant = vc.images; s.ctrl.arreter();
      T.geste(s.zone, 'pointerup'); T.geste(s.zone, 'pointerdown'); vc.avancer(4000); T.geste(s.zone, 'pointerup');
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' })); vc.avancer(900); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
      vc.avancer(80000);
      bilan.charge = { enAttente: compte(), ecouteurs: ecoutes.n, fins: s.fins.length, zoneVide: s.zone.children.length === 0, etat: s.ctrl.essai().etat };
      s.ctrl.arreter();   // second appel sans effet
      // 3. arrêt entre la fin de séance et surFin (minuterie finale en cours)
      s = T.monter(3); await T.depart(s);
      for (let i = 0; i < 3; i++) { while (s.ctrl.essai().etat !== 'pret') vc.avancer(4); T.geste(s.zone, 'pointerdown'); vc.avancer(200); T.geste(s.zone, 'pointerup'); vc.avancer(90); }
      bilan.finEnCours = { etat: s.ctrl.essai().etat, vies: s.ctrl.essai().vies, enAttenteAvant: compte() };
      s.ctrl.arreter(); vc.avancer(5000);
      bilan.finEnCours.enAttente = compte(); bilan.finEnCours.fins = s.fins.length; bilan.finEnCours.ecouteurs = ecoutes.n;
      // 4. séance menée au bout : surFin une seule fois, puis plus rien ne tourne, même si l'on insiste
      s = T.monter(4); const r = await T.seance({ seance: s, sigma: 70, delai: 250, graineBot: 9 });
      for (let i = 0; i < 20; i++) { T.geste(s.zone, 'pointerdown'); vc.avancer(700); T.geste(s.zone, 'pointerup'); vc.avancer(700); }
      vc.avancer(90000);
      bilan.auBout = { resultat: r.resultat, fins: s.fins.length, enAttente: compte(), ecouteurs: ecoutes.n };
      s.ctrl.arreter(); vc.avancer(1000);
      bilan.auBout.apresArret = { fins: s.fins.length, zoneVide: s.zone.children.length === 0, enAttente: compte() };
      // 5. temps écoulé sans jouer : niveau 0, surFin une fois, 70 s
      s = T.monter(5); await T.depart(s);
      const t0 = vc.now(); while (!s.fins.length && vc.now() - t0 < 100000) vc.avancer(50);
      vc.avancer(20000);
      bilan.sansJouer = { resultat: s.fins[0], fins: s.fins.length, duree: Math.round(vc.now() - t0 - 20000), enAttente: compte(), ecouteurs: ecoutes.n };
      // 6. jauge pleine sans relâcher : le coup part seul, trois fois, puis fin
      s = T.monter(6); await T.depart(s);
      T.geste(s.zone, 'pointerdown'); const t1 = vc.now(); while (!s.fins.length && vc.now() - t1 < 100000) vc.avancer(50);
      bilan.sansRelacher = { resultat: s.fins[0], fins: s.fins.length, duree: Math.round(vc.now() - t1) };
      // 7. appuis trop brefs : ni coup ni pénalité
      s = T.monter(7); await T.depart(s);
      for (let i = 0; i < 10; i++) { T.geste(s.zone, 'pointerdown'); vc.avancer(40); T.geste(s.zone, 'pointerup'); vc.avancer(60); }
      bilan.tapes = { vies: s.ctrl.essai().vies, etat: s.ctrl.essai().etat }; s.ctrl.arreter();
      return bilan;
    }""")
    for k, v in r.items():
        print(' ', k, json.dumps(v, ensure_ascii=False))
    print('erreurs', propres(erreurs))
    nav.close()
    return r


def entrees(pw):
    print('--- vraies entrées')
    # doigt : événements tactiles de confiance envoyés par CDP
    nav, page, erreurs = ouvrir(pw)
    page.tap('#commencer'); page.wait_for_timeout(2100)
    cdp = page.context.new_cdp_session(page)
    for i in range(3):
        while page.evaluate('window.__ctrl.essai().etat') != 'pret': page.wait_for_timeout(20)
        ideal = page.evaluate('window.__ctrl.essai().ideal')
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 200, 'y': 720}]})
        page.wait_for_timeout(int(ideal) - 15)
        if i == 0: capture(page, 'force_reel_doigt')
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        page.wait_for_timeout(150)
    print('  doigt  ', json.dumps(page.evaluate('(() => { const e = window.__ctrl.essai(); return { niveau: e.niveau, reussi: e.reussi, vies: e.vies, points: e.points }; })()')), propres(erreurs))
    nav.close()
    # souris et barre d'espace
    nav, page, erreurs = ouvrir(pw, largeur=1100, hauteur=760, tactile=False)
    page.click('#commencer'); page.wait_for_timeout(2100)
    for i in range(2):
        while page.evaluate('window.__ctrl.essai().etat') != 'pret': page.wait_for_timeout(20)
        ideal = page.evaluate('window.__ctrl.essai().ideal')
        page.mouse.move(560, 600); page.mouse.down(); page.wait_for_timeout(int(ideal) - 15); page.mouse.up(); page.wait_for_timeout(150)
    print('  souris ', json.dumps(page.evaluate('(() => { const e = window.__ctrl.essai(); return { niveau: e.niveau, reussi: e.reussi, vies: e.vies, points: e.points }; })()')), propres(erreurs))
    for i in range(2):
        while page.evaluate('window.__ctrl.essai().etat') != 'pret': page.wait_for_timeout(20)
        ideal = page.evaluate('window.__ctrl.essai().ideal')
        page.keyboard.down('Space'); page.wait_for_timeout(int(ideal) - 15)
        if i == 0: capture(page, 'force_reel_clavier')
        page.keyboard.up('Space'); page.wait_for_timeout(150)
    print('  clavier', json.dumps(page.evaluate('(() => { const e = window.__ctrl.essai(); return { niveau: e.niveau, reussi: e.reussi, vies: e.vies, points: e.points }; })()')), propres(erreurs))
    # relâchement hors de la zone (souris sortie de l'application) : le coup part quand même
    while page.evaluate('window.__ctrl.essai().etat') != 'pret': page.wait_for_timeout(20)
    avant = page.evaluate('window.__ctrl.essai().vies')
    page.mouse.move(560, 600); page.mouse.down(); page.mouse.move(40, 40); page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(150)
    print('  relâché hors zone : vies %d -> %d (un coup trop faible attendu)' % (avant, page.evaluate('window.__ctrl.essai().vies')), propres(erreurs))
    nav.close()


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'tout'
    with sync_playwright() as pw:
        if mode in ('simu', 'tout'): simu(pw, int(sys.argv[2]) if len(sys.argv) > 2 else 60)
        if mode in ('arret', 'tout'): arret(pw)
        if mode in ('entrees', 'tout'): entrees(pw)
        if mode in ('reel', 'tout'): reel(pw)
        if mode in ('captures', 'tout'): captures(pw)
