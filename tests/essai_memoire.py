"""Essais du mini-jeu « memoire » (pierres runiques) avec des joueurs automatiques.

  python3 tests/essai_memoire.py parfait   [graine] [intervalle_ms]   joueur parfait, une pierre toutes les 350 ms : niveau atteint, durée totale
  python3 tests/essai_memoire.py faillible [graine_jeu] [graine_joueur]  joueur qui se trompe (15 % par pierre dès 6 symboles, aucune erreur jusqu'à 5)
  python3 tests/essai_memoire.py captures  [graine]                   joueur parfait rapide qui s'arrête pour photographier chaque état (tests/captures/)
  python3 tests/essai_memoire.py controles                            touches ignorées en démonstration, clavier, souris, graine, arreter(), surFin unique
  python3 tests/essai_memoire.py temps                                ne touche à rien : fin par le sablier (60 s de réponse)
  python3 tests/essai_memoire.py modele                               simulation hors navigateur du joueur faillible (répartition des niveaux)
  python3 tests/essai_memoire.py tailles                              autres écrans (320 × 568, 360 × 640, 390 × 712, ordinateur) : taille des pierres, captures

Le contrôleur renvoyé par lancer() expose essai() -> {phase, niveau, vies, pierres, envers, sequence, attendu, position, restant}.
"""
import sys, os, json, time, random
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from essai import ouvrir, capture  # noqa: E402

ETAT = 'window.__ctrl && window.__ctrl.essai ? window.__ctrl.essai() : null'
CENTRES = """() => Array.from(document.querySelectorAll('.jm-pierre')).map(e => { const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.width, h: r.height, touche: (e.querySelector('.jm-touche') || {}).textContent }; })"""


def etat(page):
    return page.evaluate(ETAT)


def attendre_phase(page, phase, delai=20000):
    page.wait_for_function("window.__ctrl && window.__ctrl.essai && window.__ctrl.essai().phase === '%s'" % phase, timeout=delai, polling=10)


def longueur(n):
    return 3 + (n - 1) // 2


def jouer(page, intervalle=0.35, erreur=None, hasard=None, sur_etat=None, journal=None):
    """Joue jusqu'à la fin de la séance. erreur(longueur) -> probabilité de se tromper à chaque pierre.
    sur_etat(evenement, etat) est appelé à des moments choisis (pour les captures). Renvoie le résultat du jeu."""
    dernier_niveau = 0
    while True:
        res = page.evaluate('window.__resultat')
        if res:
            return res
        e = etat(page)
        if not e:
            time.sleep(0.01); continue
        if e['phase'] == 'demo' and sur_etat and e['niveau'] != dernier_niveau:
            dernier_niveau = e['niveau']
            sur_etat('demo', e)
        if e['phase'] != 'reponse':
            time.sleep(0.008); continue
        debut = time.monotonic()
        centres = page.evaluate(CENTRES)
        attendu, pos = e['attendu'], e['position']
        if journal is not None:
            journal.append({'niveau': e['niveau'], 'longueur': len(attendu), 'pierres': e['pierres'], 'envers': e['envers'], 'pas': e['pas'], 't': debut})
        if sur_etat:
            sur_etat('reponse', e)
        for k in range(pos, len(attendu)):
            cible = debut + intervalle * (k - pos + 1)
            reste = cible - time.monotonic()
            if reste > 0:
                time.sleep(reste)
            i = attendu[k]
            faute = erreur is not None and hasard.random() < erreur(len(attendu))
            if faute:
                i = hasard.choice([j for j in range(len(centres)) if j != i])
            page.touchscreen.tap(centres[i]['x'], centres[i]['y'])
            if sur_etat:
                sur_etat('faute' if faute else ('fin' if k == len(attendu) - 1 else 'touche'), dict(e, position=k + 1))
            if faute:
                break
        time.sleep(0.005)


def p_erreur(n):
    """Joueur faillible : aucune erreur jusqu'à 5 symboles, puis 15 % de risque à chaque pierre dès 6 symboles."""
    return 0.0 if n <= 5 else 0.15


def mode_parfait(graine=12345, intervalle=0.35):
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 'memoire', graine)
        journal = []
        page.tap('#commencer')
        t0 = time.monotonic()
        res = jouer(page, intervalle=intervalle, journal=journal)
        duree = time.monotonic() - t0
        restant = page.evaluate('window.__ctrl.essai().restant')
        print('joueur parfait, une pierre toutes les %d ms, graine %d' % (round(intervalle * 1000), graine))
        print('  niveaux joués :', ' '.join('%d:%d%s' % (j['niveau'], j['longueur'], 'e' if j['envers'] else '') for j in journal))
        print('  résultat', json.dumps(res, ensure_ascii=False))
        print('  durée totale (du toucher sur Commencer au résultat) : %.1f s ; temps de réponse consommé : %.1f s sur 60' % (duree, 60 - restant / 1000))
        capture(page, 'memoire_parfait_fin')
        print('  erreurs', [e for e in erreurs if 'favicon' not in e])
        nav.close()
        return res, duree


def mode_faillible(graine=12345, graine_joueur=1):
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 'memoire', graine)
        journal = []
        page.tap('#commencer')
        t0 = time.monotonic()
        res = jouer(page, intervalle=0.35, erreur=p_erreur, hasard=random.Random(graine_joueur), journal=journal)
        duree = time.monotonic() - t0
        print('faillible graine_jeu=%d graine_joueur=%d -> niveau %d (progression %.2f), %d manches, %.1f s, erreurs console %s' % (
            graine, graine_joueur, res['niveau'], res['progression'], len(journal), duree, [e for e in erreurs if 'favicon' not in e]))
        nav.close()
        return res


def mode_captures(graine=12345):
    """Joueur parfait rapide (une pierre toutes les 180 ms) qui photographie les états intéressants ; perd une vie exprès au niveau 2."""
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 'memoire', graine)
        faits = set()

        def photo(nom, attente=0):
            if nom in faits:
                return
            faits.add(nom)
            if attente:
                page.wait_for_timeout(attente)
            print('capture', capture(page, 'memoire_' + nom))

        def sur_etat(evt, e):
            n = e['niveau']
            if evt == 'demo':
                if n in (1, 3, 6, 9, 12, 14, 17, 20):
                    photo('n%02d_demo' % n, int(e['pas'] * 1.15))
            elif evt == 'reponse':
                if n in (1, 6, 12, 14, 17):
                    photo('n%02d_reponse_debut' % n, 60)
            elif evt == 'touche':
                if n in (3, 9, 12, 16, 18) and e['position'] == len(e['attendu']) - 2:
                    photo('n%02d_saisie' % n, 70)
            elif evt == 'fin':
                if n in (1, 5, 11, 13, 16):
                    photo('n%02d_reussi_message' % n, 260)

        page.tap('#commencer')
        page.wait_for_timeout(900)
        photo('decompte')
        # niveau 1 joué normalement, puis une erreur volontaire au niveau 2
        attendre_phase(page, 'reponse')
        e = etat(page); c = page.evaluate(CENTRES)
        photo('n01_reponse_debut', 80)
        for k, i in enumerate(e['attendu']):
            page.wait_for_timeout(200)
            page.touchscreen.tap(c[i]['x'], c[i]['y'])
            if k == 1:
                photo('n01_saisie', 70)
        photo('n01_reussi_message', 260)
        attendre_phase(page, 'demo'); photo('n02_demo', 500)
        attendre_phase(page, 'reponse')
        e = etat(page); c = page.evaluate(CENTRES)
        page.wait_for_timeout(200)
        page.touchscreen.tap(c[e['attendu'][0]]['x'], c[e['attendu'][0]]['y'])
        page.wait_for_timeout(200)
        faux = [j for j in range(len(c)) if j != e['attendu'][1]][0]
        page.touchscreen.tap(c[faux]['x'], c[faux]['y'])
        photo('n02_erreur', 130)
        res = jouer(page, intervalle=0.18, sur_etat=sur_etat)
        page.wait_for_timeout(300)
        photo('fin')
        print('resultat', json.dumps(res, ensure_ascii=False))
        print('pierres (dernier agencement) :', json.dumps(page.evaluate(CENTRES)))
        print('erreurs', [e for e in erreurs if 'favicon' not in e])
        nav.close()


ESPIONS = """() => {
  const E = window.__espions = { raf: 0, rafActifs: new Set(), minuteries: new Set(), ecoutes: 0, surFin: 0 };
  const raf0 = window.requestAnimationFrame.bind(window), caf0 = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = fn => { const id = raf0(t => { E.rafActifs.delete(id); E.raf++; fn(t); }); E.rafActifs.add(id); return id; };
  window.cancelAnimationFrame = id => { E.rafActifs.delete(id); caf0(id); };
  const st0 = window.setTimeout.bind(window), si0 = window.setInterval.bind(window), ct0 = window.clearTimeout.bind(window), ci0 = window.clearInterval.bind(window);
  window.setTimeout = (fn, d, ...a) => { const id = st0((...b) => { E.minuteries.delete('t' + id); fn(...b); }, d, ...a); E.minuteries.add('t' + id); return id; };
  window.setInterval = (fn, d, ...a) => { const id = si0(fn, d, ...a); E.minuteries.add('i' + id); return id; };
  window.clearTimeout = id => { E.minuteries.delete('t' + id); ct0(id); };
  window.clearInterval = id => { E.minuteries.delete('i' + id); ci0(id); };
  const ae = window.addEventListener.bind(window), re = window.removeEventListener.bind(window);
  window.addEventListener = (t, f, o) => { if (t === 'keydown' || t === 'resize') E.ecoutes++; ae(t, f, o); };
  window.removeEventListener = (t, f, o) => { if (t === 'keydown' || t === 'resize') E.ecoutes--; re(t, f, o); };
}"""
BILAN = """() => { const E = window.__espions; return { raf: E.raf, rafActifs: E.rafActifs.size, minuteries: E.minuteries.size, ecoutes: E.ecoutes,
  restes: document.querySelectorAll('.jeu-zone .jm, .jeu-zone .jeu-decompte').length, voiles: document.querySelectorAll('.voile').length, resultat: window.__resultat }; }"""


def verifier(nom, condition, detail=''):
    print('  %s %s %s' % ('OK  ' if condition else 'ÉCHEC', nom, detail))
    return bool(condition)


def mode_controles():
    ok = True
    with sync_playwright() as pw:
        # --- 1. touches ignorées pendant la démonstration, clavier, souris, même graine = mêmes séquences
        print('entrées et graine')
        suites = []
        for essai_no in range(2):
            nav, page, erreurs = ouvrir(pw, 'memoire', 777)
            page.tap('#commencer')
            attendre_phase(page, 'demo')
            c = page.evaluate(CENTRES)
            for p in c:
                page.touchscreen.tap(p['x'], p['y'])
            page.keyboard.press('Digit1'); page.keyboard.press('Numpad5')
            e = etat(page)
            if essai_no == 0:
                ok &= verifier('touches et clavier ignorés pendant la démonstration', e['phase'] in ('demo', 'reponse') and e['position'] == 0 and e['vies'] == 3, str(e['phase']))
            suite = [e['sequence']]
            # niveau 1 au clavier (rangée de chiffres), niveau 2 au pavé numérique, niveau 3 à la souris
            for n, moyen in ((1, 'Digit'), (2, 'Numpad'), (3, 'souris')):
                attendre_phase(page, 'reponse')
                e = etat(page); c = page.evaluate(CENTRES)
                if n > 1:
                    suite.append(e['sequence'])
                for i in e['attendu']:
                    page.wait_for_timeout(120)
                    if moyen == 'souris':
                        page.mouse.click(c[i]['x'], c[i]['y'])
                    else:
                        page.keyboard.press(moyen + c[i]['touche'])
                page.wait_for_timeout(150)
                e2 = etat(page)
                if essai_no == 0:
                    ok &= verifier('niveau %d réussi avec : %s' % (n, moyen), e2['niveau'] == n + 1 and e2['vies'] == 3, 'niveau %d' % e2['niveau'])
            suites.append(suite)
            if essai_no == 0:
                ok &= verifier('pierres d\'au moins 72 px', all(p['l'] >= 72 and p['h'] >= 72 for p in c), '%d px' % c[0]['l'])
                ok &= verifier('aucune erreur de console', not [x for x in erreurs if 'favicon' not in x], str(erreurs))
            nav.close()
        ok &= verifier('même graine, mêmes séquences', suites[0] == suites[1], json.dumps(suites[0]))

        # --- 2. arreter() pendant le décompte, la démonstration, la réponse, la pause après erreur
        print('arreter()')
        for moment in ('decompte', 'demo', 'reponse', 'bilan'):
            nav, page, erreurs = ouvrir(pw, 'memoire', 4242)
            page.evaluate(ESPIONS)
            page.tap('#commencer')
            if moment == 'decompte':
                page.wait_for_timeout(700)
            else:
                attendre_phase(page, 'demo' if moment == 'demo' else 'reponse')
                if moment == 'demo':
                    page.wait_for_timeout(250)
            c = page.evaluate(CENTRES)
            if moment == 'bilan':
                e = etat(page)
                faux = [j for j in range(len(c)) if j != e['attendu'][0]][0]
                page.touchscreen.tap(c[faux]['x'], c[faux]['y'])
                page.wait_for_timeout(120)
            page.evaluate('window.__ctrl.arreter()')
            avant = page.evaluate(BILAN)
            for p in c:
                page.touchscreen.tap(p['x'], p['y'])
            for k in '1245':
                page.keyboard.press('Digit' + k)
            page.wait_for_timeout(2500)
            page.evaluate('window.__ctrl.arreter()')   # un second appel ne doit rien casser
            apres = page.evaluate(BILAN)
            ok &= verifier('arrêt pendant « %s »' % moment,
                           apres['raf'] == avant['raf'] and apres['rafActifs'] == 0 and apres['minuteries'] == 0 and apres['ecoutes'] == 0
                           and apres['restes'] == 0 and apres['resultat'] is None and apres['voiles'] == 0 and not [x for x in erreurs if 'favicon' not in x],
                           json.dumps(apres, ensure_ascii=False))
            nav.close()

        # --- 3. surFin appelé une seule fois (fin par les vies), puis plus rien ne réagit
        print('surFin')
        nav, page, erreurs = ouvrir(pw, 'memoire', 99)
        page.evaluate(ESPIONS)
        page.tap('#commencer')
        t0 = time.monotonic()
        res = jouer(page, intervalle=0.12, erreur=lambda n: 1.0, hasard=random.Random(3))
        for _ in range(3):
            for p in page.evaluate(CENTRES):
                page.touchscreen.tap(p['x'], p['y'])
            page.keyboard.press('Digit1'); page.keyboard.press('Numpad4')
            page.wait_for_timeout(700)
        b = page.evaluate(BILAN)
        ok &= verifier('fin par les vies : surFin une seule fois, tout est arrêté',
                       b['voiles'] == 1 and b['rafActifs'] == 0 and b['minuteries'] == 0 and b['ecoutes'] == 0 and res['niveau'] == 0,
                       json.dumps(b, ensure_ascii=False))
        raf1 = b['raf']
        page.evaluate('window.__ctrl.arreter()')
        page.wait_for_timeout(600)
        b = page.evaluate(BILAN)
        ok &= verifier('arreter() après la fin : rien de plus', b['voiles'] == 1 and b['raf'] == raf1, '')
        ok &= verifier('aucune erreur de console', not [x for x in erreurs if 'favicon' not in x], str(erreurs))
        nav.close()
    print('CONTRÔLES', 'RÉUSSIS' if ok else 'EN ÉCHEC')
    return ok


def mode_temps():
    """Personne ne touche : la séance doit finir par le sablier après 60 s de réponse, surFin une fois, niveau 0."""
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, 'memoire', 5)
        page.evaluate(ESPIONS)
        page.tap('#commencer')
        t0 = time.monotonic()
        page.wait_for_timeout(30000)
        print('capture', capture(page, 'memoire_temps_mi'))
        page.wait_for_function('!!window.__resultat', timeout=60000, polling=50)
        duree = time.monotonic() - t0
        page.wait_for_timeout(1500)
        b = page.evaluate(BILAN)
        print('fin par le sablier après %.1f s : %s' % (duree, json.dumps(b, ensure_ascii=False)))
        print('capture', capture(page, 'memoire_temps_fin'))
        print('erreurs', [e for e in erreurs if 'favicon' not in e])
        nav.close()


def mode_tailles():
    """Autres tailles d'écran : pierres d'au moins 72 px, rien ne déborde ; captures à 4, 6 et 9 pierres."""
    url = 'file://' + os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'essai_jeu.html') + '?jeu=memoire&graine=31'
    with sync_playwright() as pw:
        for nom, l, h, tactile in (('320x568', 320, 568, True), ('360x640', 360, 640, True), ('390x712', 390, 712, True), ('ordi', 1280, 800, False)):
            nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
            ctx = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=tactile, is_mobile=tactile)
            page = ctx.new_page()
            erreurs = []
            page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
            page.goto(url); page.wait_for_selector('#commencer', timeout=8000)
            page.click('#commencer')
            vus = set()
            while not page.evaluate('window.__resultat'):
                e = etat(page)
                if not e or e['phase'] != 'reponse':
                    time.sleep(0.01); continue
                c = page.evaluate(CENTRES)
                if e['pierres'] not in vus:
                    vus.add(e['pierres'])
                    page.wait_for_timeout(60)
                    geo = page.evaluate("""() => { const z = document.querySelector('.jeu-zone').getBoundingClientRect(), g = document.querySelector('.jm-grille').getBoundingClientRect(),
                      f = document.querySelector('.jm-frise').getBoundingClientRect(), b = document.querySelector('.jm-phase').getBoundingClientRect();
                      return { zone: [Math.round(z.width), Math.round(z.height)], bandeauBas: Math.round(b.bottom - z.top), friseHaut: Math.round(f.top - z.top), grilleHaut: Math.round(g.top - z.top), grilleBas: Math.round(g.bottom - z.top), grilleGauche: Math.round(g.left - z.left), grilleDroite: Math.round(g.right - z.left) }; }""")
                    print('%-8s %d pierres de %d px  %s' % (nom, e['pierres'], c[0]['l'], json.dumps(geo)))
                    capture(page, 'memoire_taille_%s_%d' % (nom, e['pierres']))
                    if len(vus) == 3:
                        break
                for i in e['attendu'][e['position']:]:
                    page.wait_for_timeout(110)
                    page.mouse.click(c[i]['x'], c[i]['y'])
                page.wait_for_timeout(30)
                if e['niveau'] in (5, 11):          # flash « Niveau n » au moment où la grille change
                    page.wait_for_timeout(330)
                    capture(page, 'memoire_taille_%s_message%d' % (nom, e['niveau'] + 1))
            print('   erreurs', [x for x in erreurs if 'favicon' not in x])
            nav.close()


def mode_modele(essais=20000):
    """Simulation du joueur faillible sur la table des niveaux (sans navigateur)."""
    h = random.Random(1)
    compte = {}
    for _ in range(essais):
        vies, n = 3, 1
        while n <= 20 and vies > 0:
            L = longueur(n)
            if any(h.random() < p_erreur(L) for _ in range(L)):
                vies -= 1
            else:
                n += 1
        compte[n - 1] = compte.get(n - 1, 0) + 1
    moyenne = sum(k * v for k, v in compte.items()) / essais
    print('joueur faillible (modèle, %d séances) : niveau moyen %.1f' % (essais, moyenne))
    for k in sorted(compte):
        print('  niveau %2d : %5.1f %%' % (k, 100.0 * compte[k] / essais))


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'parfait'
    a = sys.argv[2:]
    if mode == 'parfait':
        mode_parfait(int(a[0]) if a else 12345, (int(a[1]) if len(a) > 1 else 350) / 1000.0)
    elif mode == 'faillible':
        mode_faillible(int(a[0]) if a else 12345, int(a[1]) if len(a) > 1 else 1)
    elif mode == 'captures':
        mode_captures(int(a[0]) if a else 12345)
    elif mode == 'controles':
        sys.exit(0 if mode_controles() else 1)
    elif mode == 'temps':
        mode_temps()
    elif mode == 'modele':
        mode_modele()
    elif mode == 'tailles':
        mode_tailles()
    else:
        print(__doc__)
