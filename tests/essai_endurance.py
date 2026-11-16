"""Essais du mini-jeu d'endurance (copie étendue de tests/essai.py).

  python3 tests/essai_endurance.py serie [n]         joueurs automatiques sur n graines, horloge accélérée (vrai code du jeu, vraies entrées pointeur)
  python3 tests/essai_endurance.py images [graine]   même régulateur parfait à 30, 60, 120 images/s et à cadence irrégulière
  python3 tests/essai_endurance.py reel [graine]     les deux régulateurs en temps réel (requestAnimationFrame du navigateur), en parallèle
  python3 tests/essai_endurance.py captures [graine] partie en temps réel avec captures aux moments clés (tests/captures/endurance_*.png)
  python3 tests/essai_endurance.py entrees           doigt (événements tactiles réels), souris et flèches du clavier
  python3 tests/essai_endurance.py arret             arreter() pendant le décompte, en jeu et après la fin ; surFin appelé une seule fois
  python3 tests/essai_endurance.py tailles           captures à 320 x 568, 430 x 932 et 390 x 706

Le joueur automatique lit l'état de l'aiguille par window.__ctrl.etat() et pousse la poignée avec des PointerEvent sur la zone.
"""
import sys, os, json, time
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')
JEU = 'endurance'

# Horloge virtuelle : performance.now et requestAnimationFrame avancent d'un pas fixe (ou irrégulier) par image, aussi vite que possible.
HORLOGE = """
(() => {
  const ips = %s, alea = %s;
  let t = 1000, id = 0, graine = 12345;
  const file = [];
  const hasard = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  performance.now = () => t;
  window.requestAnimationFrame = cb => { file.push({ id: ++id, cb }); return id; };
  window.cancelAnimationFrame = i => { const k = file.findIndex(f => f.id === i); if (k >= 0) file.splice(k, 1); };
  const canal = new MessageChannel();
  let tours = 0;
  canal.port1.onmessage = () => {
    t += alea ? 6 + 44 * hasard() : 1000 / ips;
    for (const f of file.splice(0)) f.cb(t);
    if (++tours %% 40 === 0) setTimeout(() => canal.port2.postMessage(0), 0); else canal.port2.postMessage(0);
  };
  canal.port2.postMessage(0);
})();
"""

# Cadence réelle imposée (30 ou 120 images/s) : minuterie à la place de requestAnimationFrame, horloge réelle.
CADENCE = """
(() => {
  const pas = 1000 / %s; let id = 0; const file = [];
  window.requestAnimationFrame = cb => { file.push({ id: ++id, cb }); return id; };
  window.cancelAnimationFrame = i => { const k = file.findIndex(f => f.id === i); if (k >= 0) file.splice(k, 1); };
  let prochain = performance.now() + pas;
  (function tour() {
    const n = performance.now();
    if (n >= prochain) { prochain = Math.max(prochain + pas, n); for (const f of file.splice(0)) f.cb(n); }
    setTimeout(tour, 1);
  })();
})();
"""

# Sonde : compte les demandes d'image, les écouteurs posés/retirés et les appels de surFin.
SONDE = """
(() => {
  const s = window.__sonde = { raf: 0, ecoutes: 0, fins: 0, intervalles: 0 };
  const r = window.requestAnimationFrame;
  window.requestAnimationFrame = cb => { s.raf++; return r.call(window, cb); };
  const pose = EventTarget.prototype.addEventListener, retire = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) { s.ecoutes++; return pose.call(this, t, f, o); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { s.ecoutes--; return retire.call(this, t, f, o); };
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (f, d) { s.intervalles++; return si.call(window, f, d); };
  window.clearInterval = function (i) { if (i != null) s.intervalles--; return ci.call(window, i); };
})();
"""

# Compte les appels de surFin et installe le joueur automatique (window.__auto).
PREPARER = """
() => {
  const def = AG.jeux.liste.endurance, lancer = def.lancer;
  window.__fins = 0;
  def.lancer = function (zone, opts) {
    const f = opts.surFin;
    opts.surFin = function (r) { window.__fins++; if (window.__sonde) window.__sonde.fins++; f(r); };
    return lancer.call(def, zone, opts);
  };
  /* Régulateur : o = { retard (s), sx (bruit de perception), su (bruit moteur), w (pulsation), z (amortissement), graine } */
  window.__auto = function (o) {
    const M = def.modele, rnd = AG.util.rng((o.graine ^ 0x5bd1e995) >>> 0), hist = [];
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    let zone = null, bruit = 0, appuye = false, dernier = performance.now();
    window.__journal = [];
    function evt(type, x, y) {
      zone.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y,
        bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
    }
    function tic() {
      const c = window.__ctrl;
      if (window.__resultat || window.__autoArret) { if (appuye) evt('pointerup', 0, 0); return; }
      requestAnimationFrame(tic);
      if (!c) return;
      const e = c.etat(), n = performance.now(), dt = (n - dernier) / 1000;
      dernier = n;
      if (e.phase !== 'jeu') return;
      zone = zone || document.querySelector('.jeu-zone');
      hist.push({ t: e.t, x: e.x, v: e.v });
      while (hist.length > 2 && hist[1].t <= e.t - o.retard) hist.shift();
      const obs = o.retard > 0 ? hist[0] : hist[hist.length - 1];
      let u = 0;
      if (!(o.retard > 0 && e.t < o.retard)) {
        const reg = M.reglages[e.niveau];
        const xo = obs.x + (o.sx ? o.sx * gauss() : 0), vo = obs.v + (o.sx ? 3 * o.sx * gauss() : 0);
        const a = -(o.w * o.w * xo + 2 * o.z * o.w * vo) - reg.inst * xo;
        if (o.su) { const k = Math.exp(-dt / 0.15); bruit = bruit * k + o.su * Math.sqrt(1 - k * k) * gauss(); }
        u = Math.max(-1, Math.min(1, a / reg.pouvoir + bruit));
      }
      const m = Math.abs(u), brut = m < 1e-4 ? 0 : Math.sign(u) * (e.mort + m * (1 - e.mort));
      const b = zone.getBoundingClientRect();
      evt(appuye ? 'pointermove' : 'pointerdown', e.centreX + brut * e.rayon, b.bottom - 70);
      appuye = true;
      if (window.__journal.length < 20000) window.__journal.push([e.t, e.x, e.effort, e.niveau]);
    }
    requestAnimationFrame(tic);
  };
}
"""

PARFAIT = {'retard': 0, 'sx': 0, 'su': 0, 'w': 14, 'z': 1}
RETARD = {'retard': 0.3, 'sx': 0.02, 'su': 0.1, 'w': 2.5, 'z': 1.2}
MOYEN = {'retard': 0.15, 'sx': 0.015, 'su': 0.07, 'w': 5, 'z': 0.9}


def lancer_nav(pw):
    return pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])


def ouvrir(nav, graine=12345, scripts=(), taille=(390, 844), seuil=None):
    ctx = nav.new_context(viewport={'width': taille[0], 'height': taille[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    erreurs = []
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' and 'favicon' not in m.text and 'ERR_' not in m.text else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    for s in scripts:
        page.add_init_script(s)
    url = 'file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=%s&graine=%d' % (JEU, graine) + ('&seuil=%d' % seuil if seuil else '')
    page.goto(url)
    page.wait_for_selector('#commencer', timeout=8000)
    page.evaluate(PREPARER)
    return page, erreurs


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    return chemin


def demarrer(page, regulateur=None, graine=12345, muet=False):
    if muet:
        page.evaluate('AG.son.actif = false')
    page.tap('#commencer')
    if regulateur:
        page.evaluate('o => window.__auto(o)', dict(regulateur, graine=graine))


def attendre_fin(page, limite=120):
    page.wait_for_function('window.__resultat !== null && window.__resultat !== undefined', timeout=limite * 1000)
    return page.evaluate('window.__resultat')


def partie(nav, graine, regulateur, scripts=(), limite=120, muet=True):
    page, erreurs = ouvrir(nav, graine, scripts)
    demarrer(page, regulateur, graine, muet)
    r = attendre_fin(page, limite)
    page.wait_for_timeout(300)
    fins = page.evaluate('window.__fins')
    page.context.close()
    return r, erreurs, fins


def resume(nom, niveaux):
    t = sorted(niveaux)
    print('%-34s min %d  méd %d  max %d  moy %.1f   %s' % (nom, t[0], t[len(t) // 2], t[-1], sum(t) / len(t), niveaux))


def essai_serie(n):
    acc = HORLOGE % (60, 'false')
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        tout = []
        for nom, reg in (('parfait (sans retard)', PARFAIT), ('retard 300 ms + bruit', RETARD), ('retard 150 ms + bruit', MOYEN), ('sans joueur', None)):
            niveaux = []
            for i in range(1, n + 1):
                g = i * 7919 + 13
                r, erreurs, fins = partie(nav, g, reg, [acc])
                niveaux.append(r['niveau']); tout += erreurs
                if fins != 1: tout.append('surFin appelé %d fois (graine %d)' % (fins, g))
            resume(nom, niveaux)
        print('erreurs', tout)
        nav.close()


def essai_images(graine):
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        for nom, script in (('30 images/s', HORLOGE % (30, 'false')), ('60 images/s', HORLOGE % (60, 'false')), ('120 images/s', HORLOGE % (120, 'false')),
                            ('irrégulier 6-50 ms', HORLOGE % (60, 'true'))):
            for nomr, reg in (('parfait', PARFAIT), ('retard 300 ms', RETARD)):
                niveaux = []
                for g in (graine, graine + 1, graine + 2, graine + 3, graine + 4, graine + 5):
                    r, erreurs, fins = partie(nav, g, reg, [script])
                    niveaux.append(r['niveau'])
                    if erreurs: print('erreurs', erreurs)
                resume(nom + ' / ' + nomr, niveaux)
        nav.close()


def essai_reel(graine):
    """Temps réel, plusieurs pages en parallèle : parfait à 60 (natif), 30 et 120 images/s ; retard 300 ms sur trois graines."""
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        plan = [('parfait, images natives', PARFAIT, graine, []), ('parfait, 30 images/s', PARFAIT, graine, [CADENCE % 30]), ('parfait, 120 images/s', PARFAIT, graine, [CADENCE % 120]),
                ('retard 300 ms', RETARD, graine, []), ('retard 300 ms', RETARD, graine + 1, []), ('retard 300 ms', RETARD, graine + 2, [])]
        pages = []
        for nom, reg, g, scripts in plan:
            page, erreurs = ouvrir(nav, g, scripts)
            demarrer(page, reg, g, muet=True)
            pages.append((nom, g, page, erreurs))
        for nom, g, page, erreurs in pages:
            r = attendre_fin(page, 130)
            page.wait_for_timeout(500)
            j = page.evaluate('window.__journal.length')
            print('%-26s graine %d  niveau %d  progression %.2f  %s  images du régulateur %d  surFin×%d  erreurs %s' % (
                nom, g, r['niveau'], r['progression'], json.dumps(r['details'], ensure_ascii=False), j, page.evaluate('window.__fins'), erreurs))
        nav.close()


def essai_captures(graine):
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        page, erreurs = ouvrir(nav, graine)
        capture(page, 'endurance_0_intro')
        page.tap('#commencer')
        page.wait_for_timeout(700)
        print(capture(page, 'endurance_1_decompte'))
        page.evaluate('o => window.__auto(o)', dict(MOYEN, graine=graine))
        vus = set()
        sondes = {
            'annonce': "!!document.querySelector('.je-alerte.je-vu')",
            'rafale': "[...document.querySelectorAll('.je-souffle')].some(e => +e.getAttribute('opacity') > 0.5)",
            'sac': "document.querySelector('.je-sac-vol').getAttribute('display') !== 'none' && window.__ctrl.etat().t % 3.6 > 0.55",
            'palier': "document.querySelector('.jeu-msg.vu') && window.__ctrl.etat().t % 3.6 < 0.4 && window.__ctrl.etat().niveau > 3",
            'hors': "!!document.querySelector('.je-cadran.je-hors') && window.__ctrl.etat().niveau > 5",
            'niveau8': "window.__ctrl.etat().niveau >= 8 && window.__ctrl.etat().t % 3.6 > 2",
            'effort_bas': "window.__ctrl.etat().effort < 0.22",
            'chute': "window.__ctrl.etat().phase === 'fin' && window.__ctrl.etat().effort === 0",
        }
        debut = time.time()
        while time.time() - debut < 100:
            if page.evaluate('!!window.__resultat'):
                break
            for nom, js in sondes.items():
                if nom not in vus and page.evaluate(js):
                    vus.add(nom)
                    print(capture(page, 'endurance_2_' + nom), page.evaluate('JSON.stringify(window.__ctrl.etat())'))
                    break
            page.wait_for_timeout(25)
        r = attendre_fin(page, 30)
        page.wait_for_timeout(400)
        print(capture(page, 'endurance_4_resultat'))
        print('resultat', json.dumps(r, ensure_ascii=False))
        print('erreurs', erreurs, 'surFin×', page.evaluate('window.__fins'))
        nav.close()


def essai_entrees():
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        ok = True
        # doigt : vrais événements tactiles (protocole du navigateur)
        page, erreurs = ouvrir(nav, 4242)
        cdp = page.context.new_cdp_session(page)
        page.tap('#commencer')
        page.wait_for_function("window.__ctrl && window.__ctrl.etat().phase === 'jeu'", timeout=8000)
        def toucher(type_, x=None, y=None):
            pts = [] if x is None else [{'x': x, 'y': y, 'id': 1}]
            cdp.send('Input.dispatchTouchEvent', {'type': type_, 'touchPoints': pts})
        toucher('touchStart', 300, 760); page.wait_for_timeout(350)
        e1 = page.evaluate('window.__ctrl.etat()')
        indice = page.evaluate("!!document.querySelector('.je-indice')")
        toucher('touchMove', 60, 700); page.wait_for_timeout(450)
        e2 = page.evaluate('window.__ctrl.etat()')
        capture(page, 'endurance_5_doigt')
        toucher('touchEnd'); page.wait_for_timeout(120)
        e3 = page.evaluate('window.__ctrl.etat()')
        print('doigt à droite : u=%.2f v=%.2f | glissé à gauche : u=%.2f v=%.2f | lâché : u=%.2f | indice retiré : %s' % (e1['u'], e1['v'], e2['u'], e2['v'], e3['u'], not indice))
        ok &= e1['u'] > 0.7 and e1['v'] > 0 and e2['u'] < -0.9 and e2['v'] < e1['v'] and e3['u'] == 0 and not indice
        # doigt posé en dehors de la zone de jeu (bandeau) : aucun effet
        toucher('touchStart', 300, 40); page.wait_for_timeout(120)
        e4 = page.evaluate('window.__ctrl.etat()'); toucher('touchEnd')
        print('doigt sur le bandeau : u=%.2f' % e4['u']); ok &= e4['u'] == 0
        print('erreurs', erreurs); ok &= not erreurs
        page.context.close()
        # souris et clavier (ordinateur)
        ctx = nav.new_context(viewport={'width': 1200, 'height': 800})
        page = ctx.new_page(); erreurs = []
        page.on('pageerror', lambda e: erreurs.append(str(e)))
        page.goto('file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=endurance&graine=4242')
        page.wait_for_selector('#commencer'); page.click('#commencer')
        page.wait_for_function("window.__ctrl && window.__ctrl.etat().phase === 'jeu'", timeout=8000)
        b = page.evaluate("(() => { const r = document.querySelector('.jeu-zone').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
        cx, cy = b[0] + b[2] / 2, b[1] + b[3] - 80
        page.mouse.move(cx + 100, cy); page.wait_for_timeout(150)
        survol = page.evaluate('window.__ctrl.etat().u')
        page.mouse.down(); page.wait_for_timeout(200); s1 = page.evaluate('window.__ctrl.etat().u')
        page.mouse.move(cx - 60, cy); page.wait_for_timeout(200); s2 = page.evaluate('window.__ctrl.etat().u')
        page.mouse.move(cx - 600, cy); page.wait_for_timeout(200); s2b = page.evaluate('window.__ctrl.etat().u')
        page.mouse.up(); page.wait_for_timeout(100); s3 = page.evaluate('window.__ctrl.etat().u')
        print('souris : survol u=%.2f | appui à droite u=%.2f | glissé à gauche u=%.2f | hors de la zone u=%.2f | relâché u=%.2f' % (survol, s1, s2, s2b, s3))
        ok &= survol == 0 and s1 > 0.5 and s2 < -0.3 and s2b == -1 and s3 == 0
        page.keyboard.down('ArrowLeft'); page.wait_for_timeout(300); k1 = page.evaluate('window.__ctrl.etat().u')
        page.keyboard.up('ArrowLeft'); page.wait_for_timeout(300); k2 = page.evaluate('window.__ctrl.etat().u')
        page.keyboard.down('ArrowRight'); page.wait_for_timeout(300); k3 = page.evaluate('window.__ctrl.etat().u')
        capture(page, 'endurance_6_ordinateur')
        page.keyboard.up('ArrowRight'); page.wait_for_timeout(300); k4 = page.evaluate('window.__ctrl.etat().u')
        print('clavier : flèche gauche u=%.2f | relâchée u=%.2f | flèche droite u=%.2f | relâchée u=%.2f' % (k1, k2, k3, k4))
        ok &= k1 == -1 and k2 == 0 and k3 == 1 and k4 == 0
        print('erreurs', erreurs); ok &= not erreurs
        print('ENTRÉES', 'OK' if ok else 'ÉCHEC')
        nav.close()


def essai_arret():
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        ok = True

        def etat_page(page):
            return page.evaluate("""() => ({ sonde: Object.assign({}, window.__sonde), enfants: document.querySelector('.jeu-zone').children.length,
              t: window.__ctrl && window.__ctrl.etat().t, phase: window.__ctrl && window.__ctrl.etat().phase, resultat: window.__resultat, fins: window.__fins })""")

        # 1. pendant le décompte
        page, erreurs = ouvrir(nav, 777, [SONDE])
        avant = page.evaluate('window.__sonde.ecoutes')
        page.tap('#commencer'); page.wait_for_timeout(500)
        pendant = etat_page(page)
        page.evaluate('window.__ctrl.arreter()')
        a = etat_page(page); page.wait_for_timeout(2500); b = etat_page(page)
        print('décompte : écouteurs %d → %d → %d | images demandées après arrêt %d | intervalles en cours %d | enfants de la zone %d | phase %s | surFin×%d | erreurs %s' % (
            avant, pendant['sonde']['ecoutes'], b['sonde']['ecoutes'], b['sonde']['raf'] - a['sonde']['raf'], b['sonde']['intervalles'], b['enfants'], b['phase'], b['fins'], erreurs))
        ok &= b['sonde']['ecoutes'] == avant and b['sonde']['raf'] == a['sonde']['raf'] and b['sonde']['intervalles'] == 0 and b['enfants'] == 0 and b['phase'] == 'attente' and b['fins'] == 0 and not erreurs
        page.context.close()

        # 2. en pleine partie (doigt posé, flèche tenue), puis second appel
        page, erreurs = ouvrir(nav, 777, [SONDE])
        avant = page.evaluate('window.__sonde.ecoutes')
        demarrer(page, PARFAIT, 777); page.wait_for_timeout(6000)
        page.keyboard.down('ArrowLeft')
        pendant = etat_page(page)
        page.evaluate('window.__autoArret = true; window.__ctrl.arreter()')
        page.wait_for_timeout(100)
        a = etat_page(page); page.wait_for_timeout(3000); b = etat_page(page)
        page.evaluate('window.__ctrl.arreter()')
        page.evaluate("document.querySelector('.jeu-zone').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 5, clientX: 300, clientY: 700, bubbles: true }))")
        page.keyboard.up('ArrowLeft')
        c = etat_page(page)
        print('en jeu : t=%.2f s niveau en cours | écouteurs %d → %d → %d | images demandées après arrêt %d | t figé %s (%.3f → %.3f) | enfants %d | surFin×%d | erreurs %s' % (
            pendant['t'], avant, pendant['sonde']['ecoutes'], b['sonde']['ecoutes'], b['sonde']['raf'] - a['sonde']['raf'], a['t'] == c['t'], a['t'], c['t'], b['enfants'], c['fins'], erreurs))
        ok &= pendant['t'] > 3 and b['sonde']['ecoutes'] == avant and b['sonde']['raf'] == a['sonde']['raf'] and a['t'] == c['t'] and b['enfants'] == 0 and c['fins'] == 0 and c['resultat'] is None and not erreurs
        page.context.close()

        # 3. fin normale (sans joueur) : surFin une seule fois, plus rien ne tourne, puis arreter() nettoie
        page, erreurs = ouvrir(nav, 777, [SONDE])
        avant = page.evaluate('window.__sonde.ecoutes')
        page.tap('#commencer')
        r = attendre_fin(page, 60)
        a = etat_page(page); page.wait_for_timeout(3000); b = etat_page(page)
        page.evaluate('window.__ctrl.arreter(); window.__ctrl.arreter()')
        c = etat_page(page)
        print('fin : niveau %d progression %.2f | surFin×%d (3 s plus tard ×%d, après arreter ×%d) | écouteurs %d → %d | images demandées après la fin %d | enfants %d → %d | erreurs %s' % (
            r['niveau'], r['progression'], a['fins'], b['fins'], c['fins'], avant, b['sonde']['ecoutes'], b['sonde']['raf'] - a['sonde']['raf'], b['enfants'], c['enfants'], erreurs))
        # les écouteurs du jeu sont retirés ; la page d'essai garde ceux de son panneau de résultat
        ok &= a['fins'] == 1 and b['fins'] == 1 and c['fins'] == 1 and b['sonde']['raf'] == a['sonde']['raf'] and b['sonde']['ecoutes'] == avant and c['enfants'] == 0 and not erreurs
        page.context.close()
        print('ARRÊT', 'OK' if ok else 'ÉCHEC')
        nav.close()


def essai_tailles():
    with sync_playwright() as pw:
        nav = lancer_nav(pw)
        for l, h in ((320, 568), (430, 932), (390, 706), (360, 560)):
            page, erreurs = ouvrir(nav, 99, taille=(l, h))
            demarrer(page, MOYEN, 99, muet=True)
            page.wait_for_function("window.__ctrl && window.__ctrl.etat().t > 9.2", timeout=30000)
            print(capture(page, 'endurance_7_%dx%d' % (l, h)), page.evaluate("(() => { const z = document.querySelector('.jeu-zone'); return [z.clientWidth, z.clientHeight]; })()"), erreurs)
            page.context.close()
        nav.close()


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'serie'
    arg = int(sys.argv[2]) if len(sys.argv) > 2 else None
    if mode == 'serie': essai_serie(arg or 8)
    elif mode == 'images': essai_images(arg or 12345)
    elif mode == 'reel': essai_reel(arg or 12345)
    elif mode == 'captures': essai_captures(arg or 12345)
    elif mode == 'entrees': essai_entrees()
    elif mode == 'arret': essai_arret()
    elif mode == 'tailles': essai_tailles()
    else: print(__doc__)
