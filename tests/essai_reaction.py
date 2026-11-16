"""Essais du mini-jeu « reaction » : python3 tests/essai_reaction.py <mode> [nombre de séances] [première graine]

modes :
  parfait   joueur automatique à 250 ms, sans erreur            -> doit atteindre au moins le niveau 16
  moyen     joueur à 550 ms ± 120 ms, 5 % d'écuyers touchés     -> doit s'arrêter vers 5–9
  profils   débutant, moyen (loi uniforme), appliqué, très bon, exceptionnel
  arret     arreter() stoppe tout ; surFin n'est appelé qu'une fois
  reel      entrées réelles de Playwright : doigt, puis souris
  captures  captures d'écran à des moments choisis (tests/captures/reaction_*.png)
  tailles   zones de 320 à 430 px de large : les cibles restent entièrement dans la cour
  tout      enchaîne tous les modes

Le joueur automatique tourne dans la page : il lit ctrl.cibles() à chaque image, puis touche chaque cible
`delai` ms après son apparition (loi normale d'écart type `ecart`), avec un seul pouce (au moins `moteur` ms
entre deux touchers). Il touche un écuyer avec la probabilité `pLeurre`."""
import sys, os, json, time
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')
ARGS = ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']

BOT = r"""
(cfg) => {
  var AG = window.AG, rnd = AG.util.rng(cfg.graine || 1), vus = {}, dernierPrevu = 0;
  var st = window.__botStats = { touchers: 0, tropTard: 0, leurres: 0, maxPresents: 0, mobiles: 0, hors: 0, niveauMax: 1, images: 0, t0: 0, t1: 0, ecartMax: 0 };
  function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function tic() {
    if (window.__resultat || window.__botArret) return;
    requestAnimationFrame(tic);
    var c = window.__ctrl; if (!c || !c.cibles) return;
    var m = performance.now();
    if (!st.t0) st.t0 = m; else if (m - st.t1 > st.ecartMax) st.ecartMax = m - st.t1;
    st.t1 = m; st.images++;
    var liste = c.cibles(), e = c.etat(), z = document.querySelector('.jeu-zone').getBoundingClientRect();
    if (liste.length > st.maxPresents) st.maxPresents = liste.length;
    if (e.niveau > st.niveauMax) st.niveauMax = e.niveau;
    liste.forEach(function (o) {
      // contrôle : chaque objet est entièrement dans la cour, donc dans la zone, sous le bandeau
      var x = o.x - z.left, y = o.y - z.top;
      if (x - o.rayon < e.cour.x || x + o.rayon > e.cour.x + e.cour.l || y - o.rayon < e.cour.y || y + o.rayon > e.cour.y + e.cour.h) st.hors++;
      if (vus[o.id]) return; vus[o.id] = 1;
      if (o.mobile) st.mobiles++;
      if (o.type === 'leurre') { if (rnd() >= cfg.pLeurre) return; st.leurres++; }
      var d = cfg.loi === 'uniforme' ? cfg.delai + cfg.ecart * (2 * rnd() - 1) : cfg.delai + (cfg.ecart ? cfg.ecart * gauss() : 0);
      d = Math.max(cfg.plancher || 150, d);
      if (o.type === 'leurre') d = Math.min(d, 0.85 * o.duree);      // un écuyer « touché » l'est vraiment, avant qu'il ne file
      var quand = performance.now() - o.depuis + d;
      if (quand < dernierPrevu + cfg.moteur) quand = dernierPrevu + cfg.moteur;     // un seul pouce
      dernierPrevu = quand;
      setTimeout(function () {
        if (window.__botArret) return;
        var l = window.__ctrl.cibles(), x = null;
        for (var i = 0; i < l.length; i++) if (l[i].id === o.id) x = l[i];
        if (!x) { st.tropTard++; return; }
        st.touchers++;
        var dx = cfg.visee ? cfg.visee * gauss() : 0, dy = cfg.visee ? cfg.visee * gauss() : 0;
        document.querySelector('.jeu-zone').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true,
          clientX: x.x + dx, clientY: x.y + dy, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 }));
      }, Math.max(0, quand - performance.now()));
    });
  }
  requestAnimationFrame(tic);
}
"""

# compte les appels de surFin sans toucher au banc d'essai : on enveloppe lancer() avant le départ
COMPTEUR = r"""
() => {
  var def = window.AG.jeux.liste.reaction, lancer = def.lancer;
  window.__nbFin = 0; window.__debut = null;
  def.lancer = function (zone, opts) {
    var surFin = opts.surFin;
    opts.surFin = function (r) { window.__nbFin++; window.__finA = performance.now(); surFin(r); };
    window.__debut = performance.now();
    return lancer.call(def, zone, opts);
  };
}
"""

PROFILS = {
    'parfait':      dict(delai=250, ecart=0,   pLeurre=0,    moteur=140, visee=0),
    'moyen':        dict(delai=550, ecart=120, pLeurre=0.05, moteur=300, visee=6),
    'moyen_unif':   dict(delai=550, ecart=120, pLeurre=0.05, moteur=300, visee=6, loi='uniforme'),
    'debutant':     dict(delai=650, ecart=150, pLeurre=0.10, moteur=350, visee=8),
    'applique':     dict(delai=470, ecart=90,  pLeurre=0.04, moteur=260, visee=6),
    'tres_bon':     dict(delai=340, ecart=50,  pLeurre=0.03, moteur=190, visee=5),
    'exceptionnel': dict(delai=300, ecart=35,  pLeurre=0.02, moteur=165, visee=4),
}


def page_jeu(ctx, graine, erreurs, seuil=None):
    page = ctx.new_page()
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    url = 'file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=reaction&graine=%d' % graine + ('&seuil=%d' % seuil if seuil else '')
    page.goto(url)
    page.wait_for_selector('#commencer', timeout=8000)
    page.evaluate(COMPTEUR)
    return page


def contexte(nav, largeur=390, hauteur=844):
    return nav.new_context(viewport={'width': largeur, 'height': hauteur}, device_scale_factor=2, has_touch=True, is_mobile=True)


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    return chemin


def propres(erreurs):
    return [e for e in erreurs if 'favicon' not in e and 'fonts.g' not in e and 'ERR_' not in e]


def seances(pw, profil, graines, lot=3, attente=95):
    """Joue une séance par graine avec le profil donné. Un navigateur par séance (les onglets d'arrière-plan
    d'un même navigateur sont ralentis), par lots de `lot` en parallèle. Renvoie la liste des bilans."""
    bilans, erreurs = [], []
    for i in range(0, len(graines), lot):
        ouverts = []
        for g in graines[i:i + lot]:
            nav = pw.chromium.launch(channel='chrome', args=ARGS)
            page = page_jeu(contexte(nav), g, erreurs)
            cfg = dict(PROFILS[profil]); cfg['graine'] = g * 7 + 3
            page.evaluate(BOT, cfg)
            ouverts.append((g, nav, page))
        for g, nav, page in ouverts:
            page.tap('#commencer')
        fin = time.time() + attente
        while time.time() < fin and not all(p.evaluate('!!window.__resultat') for _, _, p in ouverts):
            time.sleep(0.5)
        for g, nav, page in ouverts:
            r = page.evaluate('window.__resultat')
            st = page.evaluate('window.__botStats')
            duree = page.evaluate('window.__finA ? (window.__finA - window.__debut) / 1000 : null')
            page.wait_for_timeout(300)
            nb = page.evaluate('window.__nbFin')
            bilans.append(dict(graine=g, resultat=r, bot=st, duree=duree, nbFin=nb))
            nav.close()
    return bilans, propres(erreurs)


def afficher(profil, bilans, erreurs):
    print('--- profil %s : %s' % (profil, json.dumps(PROFILS[profil])))
    niveaux = []
    for b in bilans:
        r = b['resultat'] or {}
        d = r.get('details', {})
        niveaux.append(r.get('niveau', -1))
        st = b['bot']
        ips = st['images'] / max(0.001, (st['t1'] - st['t0']) / 1000)
        print('  graine %-6d niveau %2s  +%.2f  durée %5.1f s (décompte compris)  touchées %3s  manquées %s  écuyers touchés %s  réaction moy. %s  | max simultanés %d, mobiles %d, hors cour %d, surFin x%d, %.0f images/s (trou max %.0f ms)' % (
            b['graine'], r.get('niveau'), r.get('progression', 0), b['duree'] or -1, d.get('Cibles touchées'), d.get('Cibles manquées'),
            d.get('Écuyers touchés'), d.get('Réaction moyenne'), st['maxPresents'], st['mobiles'], st['hors'], b['nbFin'], ips, st['ecartMax']))
    if niveaux:
        tri = sorted(niveaux)
        print('  niveaux atteints : %s   min %d  médiane %d  max %d  moyenne %.1f' % (tri, tri[0], tri[len(tri) // 2], tri[-1], sum(tri) / len(tri)))
    print('  erreurs de console :', erreurs)
    return niveaux


def mode_profil(pw, profil, n, g0):
    bilans, erreurs = seances(pw, profil, [g0 + 101 * i for i in range(n)])
    return afficher(profil, bilans, erreurs)


def mode_arret(pw):
    erreurs = []
    nav = pw.chromium.launch(channel='chrome', args=ARGS)
    ctx = contexte(nav)
    ok = True

    def verifier(nom, cond):
        nonlocal ok
        print('  %-66s %s' % (nom, 'OK' if cond else 'ÉCHEC'))
        ok = ok and cond

    # espion : compte les requestAnimationFrame et minuteries encore actifs dans la page
    ESPION = r"""() => {
      var raf = window.requestAnimationFrame.bind(window), sto = window.setTimeout.bind(window);
      window.__images = 0; window.__minuteries = 0;
      window.requestAnimationFrame = function (f) { return raf(function (t) { window.__images++; f(t); }); };
      window.setTimeout = function (f, ms) { return sto(function () { window.__minuteries++; f(); }, ms); };
    }"""

    print('--- arrêt pendant le compte à rebours')
    page = page_jeu(ctx, 777, erreurs)
    page.evaluate(ESPION)
    page.tap('#commencer')
    page.wait_for_timeout(700)
    page.evaluate('window.__ctrl.arreter()')
    page.evaluate('window.__images = 0; window.__minuteries = 0')
    page.wait_for_timeout(3000)
    verifier('aucune image ni minuterie après arreter()', page.evaluate('window.__images + window.__minuteries') == 0)
    verifier('zone vidée', page.evaluate("document.querySelector('.jeu-zone').childElementCount") == 0)
    verifier('le jeu ne démarre pas', page.evaluate('window.__ctrl.etat().enJeu') is False and page.evaluate('window.__ctrl.cibles().length') == 0)
    verifier('surFin jamais appelé', page.evaluate('window.__nbFin') == 0)
    page.close()

    print('--- arrêt en pleine partie (cibles présentes, effets en cours)')
    page = page_jeu(ctx, 778, erreurs)
    page.evaluate(ESPION)
    page.evaluate(BOT, dict(PROFILS['parfait'], graine=5))
    page.tap('#commencer')
    page.wait_for_function('window.__ctrl && window.__ctrl.etat().niveau >= 3 && window.__ctrl.cibles().length > 0', timeout=30000)
    page.evaluate('window.__botArret = true; window.__ctrl.arreter()')
    etat = page.evaluate('window.__ctrl.etat()')
    page.wait_for_timeout(1200)
    page.evaluate('window.__images = 0; window.__minuteries = 0')
    for (x, y) in [(100, 500), (200, 600), (300, 700)]:
        page.touchscreen.tap(x, y)
    page.wait_for_timeout(3000)
    verifier('aucune image ni minuterie après arreter()', page.evaluate('window.__images + window.__minuteries') == 0)
    verifier('zone vidée', page.evaluate("document.querySelector('.jeu-zone').childElementCount") == 0)
    apres = page.evaluate('window.__ctrl.etat()')
    verifier('horloge de jeu figée (%.0f ms)' % apres['temps'], apres['temps'] == etat['temps'] and apres['vies'] == etat['vies'])
    verifier('surFin jamais appelé', page.evaluate('window.__nbFin') == 0 and page.evaluate('window.__resultat') is None)
    page.evaluate('window.__ctrl.arreter()')   # un second appel ne doit rien casser
    page.close()

    print('--- arrêt juste après la dernière vie perdue (avant le rendu du résultat)')
    page = page_jeu(ctx, 779, erreurs)
    page.tap('#commencer')
    page.wait_for_function('window.__ctrl && window.__ctrl.etat().fini', timeout=30000)
    page.evaluate('window.__ctrl.arreter()')
    page.wait_for_timeout(2000)
    verifier('surFin non appelé après arreter()', page.evaluate('window.__nbFin') == 0)
    page.close()

    print('--- fin normale (vies épuisées) : surFin une seule fois')
    page = page_jeu(ctx, 780, erreurs)
    page.evaluate(ESPION)
    page.tap('#commencer')
    page.wait_for_function('window.__nbFin > 0', timeout=30000)
    for (x, y) in [(100, 500), (200, 600), (300, 700)]:
        page.touchscreen.tap(x, y)
    page.wait_for_timeout(600)
    page.evaluate('window.__images = 0; window.__minuteries = 0')
    page.wait_for_timeout(3000)
    r = page.evaluate('window.__resultat')
    verifier('surFin appelé une seule fois', page.evaluate('window.__nbFin') == 1 and page.evaluate("document.querySelectorAll('.voile').length") == 1)
    verifier('résultat sans jouer : niveau 0, progression 0', r['niveau'] == 0 and r['progression'] == 0)
    verifier('plus aucune image ni minuterie après la fin', page.evaluate('window.__images + window.__minuteries') == 0)
    page.evaluate('window.__ctrl.arreter()')
    page.wait_for_timeout(500)
    verifier('arreter() après la fin : toujours un seul surFin', page.evaluate('window.__nbFin') == 1)
    page.close()

    print('  erreurs de console :', propres(erreurs))
    nav.close()
    return ok and not propres(erreurs)


def mode_reel(pw):
    """Entrées réelles : toucher (pointerType touch) puis clic de souris, pilotés depuis Python (lent, niveaux 1 à 3)."""
    erreurs = []
    nav = pw.chromium.launch(channel='chrome', args=ARGS)
    ok = True
    for nom, tactile in (('doigt', True), ('souris', False)):
        ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=tactile, is_mobile=tactile)
        page = page_jeu(ctx, 4242, erreurs)
        if tactile:
            page.tap('#commencer')
        else:
            page.click('#commencer')
        vus, fin = set(), time.time() + 14
        while time.time() < fin and not page.evaluate('!!window.__resultat'):
            for o in page.evaluate('window.__ctrl.cibles()'):
                if o['type'] == 'cible' and o['id'] not in vus:
                    vus.add(o['id'])
                    if tactile:
                        page.touchscreen.tap(o['x'], o['y'])
                    else:
                        page.mouse.move(o['x'], o['y']); page.mouse.down()   # sans relâcher : le toucher doit déjà compter
                        touche = not any(c['id'] == o['id'] for c in page.evaluate('window.__ctrl.cibles()'))
                        page.mouse.up()
                        if not touche:
                            ok = False; print('  souris : cible non touchée à l\'appui')
            page.wait_for_timeout(15)
        e = page.evaluate('window.__ctrl.etat()')
        print('  %-6s : %d cibles vues, niveau %d, vies %d' % (nom, len(vus), e['niveau'], e['vies']))
        ok = ok and e['niveau'] >= 2 and e['vies'] == 3
        page.evaluate('window.__ctrl.arreter()')
        ctx.close()
    print('  erreurs de console :', propres(erreurs))
    nav.close()
    return ok and not propres(erreurs)


# Gel de la page pour les captures : dès qu'une condition est vraie (testée à chaque image), on attend `delai` ms puis on
# suspend minuteries, images et animations CSS ; la capture se fait alors sans que l'effet ait eu le temps de disparaître.
GEL = r"""
() => {
  var sto = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), enPause = [];
  window.__gele = false; window.__gelPret = false;
  window.setTimeout = function (f, ms) { return sto(function tic() { if (window.__gele) sto(tic, 25); else f(); }, ms); };
  window.requestAnimationFrame = function (f) { return raf(function tic(t) { if (window.__gele) raf(tic); else f(t); }); };
  window.__gelQuand = function (pred, delai) {
    window.__gelPret = false;
    (function voir() {
      var ok = false; try { ok = pred(); } catch (e) {}
      if (!ok) { raf(voir); return; }
      sto(function () {
        window.__gele = true;
        enPause = document.getAnimations().filter(function (a) { return a.playState === 'running'; });
        enPause.forEach(function (a) { a.pause(); });
        window.__gelPret = true;
      }, delai || 0);
    })();
  };
  window.__degel = function () { enPause.forEach(function (a) { try { a.play(); } catch (e) {} }); enPause = []; window.__gele = false; window.__gelPret = false; };
}
"""


def mode_captures(pw, largeur=390, hauteur=844, suffixe=''):
    """Captures à des moments choisis (page gelée à l'instant voulu), avec un joueur automatique rapide."""
    erreurs = []
    nav = pw.chromium.launch(channel='chrome', args=ARGS)
    ctx = contexte(nav, largeur, hauteur)

    def gel(page, nom, predicat, delai=0, limite=70000):
        page.evaluate("([p, d]) => window.__gelQuand(new Function('return (' + p + ')'), d)", [predicat, delai])
        try:
            page.wait_for_function('window.__gelPret', timeout=limite, polling=20)
        except Exception:
            print('  (pas vu : %s)' % nom); return
        print('capture', capture(page, 'reaction_' + nom + suffixe))
        page.evaluate('window.__degel()')

    C = 'window.__ctrl && window.__ctrl.cibles()'
    N = 'window.__ctrl.etat().niveau'
    page = page_jeu(ctx, 2024, erreurs)
    page.evaluate(GEL)
    page.evaluate(BOT, dict(PROFILS['parfait'], delai=330, graine=11))
    page.tap('#commencer')
    gel(page, 'a_decompte', "document.querySelector('.jeu-decompte')", 250)
    gel(page, 'b_niveau1', C + ".some(o => o.type === 'cible' && o.depuis > 200)")
    gel(page, 'c_touche', "document.querySelector('.ja-eclat:not(.ja-mal)')", 90)
    gel(page, 'd_ecuyer_seul', C + ".some(o => o.type === 'leurre' && o.depuis > 200)")
    gel(page, 'e_niveau', "document.querySelector('.jeu-msg.vu') && " + N + " >= 5", 220)
    gel(page, 'f_ecuyer_et_cible', N + " >= 9 && " + C + ".length >= 2 && " + C + ".some(o => o.type === 'leurre') && " + C + "[0].depuis > 150")
    gel(page, 'g_double', N + " >= 12 && " + C + ".filter(o => o.type === 'cible').length >= 2 && " + C + "[0].depuis > 150")
    gel(page, 'h_triple', N + " >= 12 && " + C + ".length >= 3 && " + C + "[0].depuis > 150", limite=25000)
    gel(page, 'i_niveau18', N + " >= 18 && " + C + ".length >= 1 && " + C + "[0].depuis > 120", limite=40000)
    try:
        page.wait_for_function('!!window.__resultat', timeout=40000)
        page.wait_for_timeout(400)
        print('capture', capture(page, 'reaction_j_fin' + suffixe))
    except Exception:
        print('  (pas vu : fin)')
    page.close()

    # une cible manquée (personne ne joue), puis un écuyer touché exprès : éclats rouges
    page = page_jeu(ctx, 2025, erreurs)
    page.evaluate(GEL)
    page.tap('#commencer')
    gel(page, 'k_manquee', "document.querySelector('.ja-eclat.ja-mal')", 130)
    page.close()
    page = page_jeu(ctx, 2026, erreurs)
    page.evaluate(GEL)
    page.evaluate(BOT, dict(PROFILS['parfait'], delai=330, pLeurre=1, graine=12))
    page.tap('#commencer')
    gel(page, 'l_ecuyer_touche', "document.querySelector('.ja-eclat.ja-mal')", 130)
    page.close()
    print('  erreurs de console :', propres(erreurs))
    nav.close()


def mode_tailles(pw):
    """Zones de tailles variées : aucune cible ne doit dépasser de la cour ; capture de chaque format."""
    erreurs = []
    nav = pw.chromium.launch(channel='chrome', args=ARGS)
    ok = True
    for (l, h) in [(320, 568), (360, 640), (390, 714), (430, 932)]:
        ctx = contexte(nav, l, h)
        page = page_jeu(ctx, 99, erreurs)
        page.evaluate(BOT, dict(PROFILS['parfait'], delai=300, graine=4))
        page.tap('#commencer')
        page.wait_for_function("window.__ctrl && window.__ctrl.etat().niveau >= 4 && window.__ctrl.cibles().some(o => o.depuis > 100)", timeout=40000, polling=10)
        print('capture', capture(page, 'reaction_taille_%dx%d' % (l, h)))
        if l == 390:   # redimensionnement en cours de partie
            page.set_viewport_size({'width': 340, 'height': 600})
            page.wait_for_timeout(1500)
            page.set_viewport_size({'width': 390, 'height': 714})
        page.wait_for_function("window.__ctrl.etat().niveau >= 9", timeout=60000)
        e = page.evaluate('window.__ctrl.etat()'); st = page.evaluate('window.__botStats')
        print('  %dx%d : zone %dx%d, cour %s, objets hors cour : %d, niveau %d, vies %d' % (l, h, e['zone']['l'], e['zone']['h'], e['cour'], st['hors'], e['niveau'], e['vies']))
        ok = ok and st['hors'] == 0 and e['vies'] == 3
        page.evaluate('window.__botArret = true; window.__ctrl.arreter()')
        ctx.close()
    print('  erreurs de console :', propres(erreurs))
    nav.close()
    return ok and not propres(erreurs)


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'tout'
    n = int(sys.argv[2]) if len(sys.argv) > 2 else None
    g0 = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
    with sync_playwright() as pw:
        if mode in PROFILS:
            mode_profil(pw, mode, n or 4, g0)
        elif mode == 'profils':
            for p in ('debutant', 'moyen_unif', 'applique', 'tres_bon', 'exceptionnel'):
                mode_profil(pw, p, n or 8, g0)
        elif mode == 'arret':
            print('ARRÊT :', 'OK' if mode_arret(pw) else 'ÉCHEC')
        elif mode == 'reel':
            print('ENTRÉES RÉELLES :', 'OK' if mode_reel(pw) else 'ÉCHEC')
        elif mode == 'captures':
            mode_captures(pw)
        elif mode == 'captures640':     # zone d'environ 390 x 640, comme dans le jeu complet
            mode_captures(pw, 390, 714, '_640')
        elif mode == 'tailles':
            print('TAILLES :', 'OK' if mode_tailles(pw) else 'ÉCHEC')
        elif mode == 'tout':
            a = mode_profil(pw, 'parfait', n or 4, g0)
            b = mode_profil(pw, 'moyen', n or 12, g0)
            print('PARFAIT (>= 16) :', 'OK' if min(a) >= 16 else 'ÉCHEC')
            print('MOYEN (vers 5-9) :', 'OK' if 5 <= sorted(b)[len(b) // 2] <= 9 else 'ÉCHEC')
            print('ARRÊT :', 'OK' if mode_arret(pw) else 'ÉCHEC')
            print('ENTRÉES RÉELLES :', 'OK' if mode_reel(pw) else 'ÉCHEC')
            print('TAILLES :', 'OK' if mode_tailles(pw) else 'ÉCHEC')
        else:
            print(__doc__)
