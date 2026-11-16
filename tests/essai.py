"""Essai d'un mini-jeu : python3 tests/essai.py <id> [secondes] [graine]
Ouvre essai_jeu.html?jeu=<id> (390 x 844, tactile), touche « Commencer », capture l'écran à intervalles
et affiche les erreurs de console et le résultat. À copier en tests/essai_<id>.py pour y ajouter un joueur automatique
(page.evaluate / page.touchscreen.tap / page.mouse)."""
import sys, os, json
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
CAP = os.path.join(ICI, 'captures')


def ouvrir(pw, jeu, graine=12345, seuil=None):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    erreurs = []
    page.on('console', lambda m: erreurs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: erreurs.append('EXCEPTION ' + str(e)))
    url = 'file://' + os.path.join(RACINE, 'essai_jeu.html') + '?jeu=%s&graine=%d' % (jeu, graine) + ('&seuil=%d' % seuil if seuil else '')
    page.goto(url)
    page.wait_for_selector('#commencer', timeout=8000)
    return nav, page, erreurs


def capture(page, nom):
    os.makedirs(CAP, exist_ok=True)
    chemin = os.path.join(CAP, nom + '.png')
    page.screenshot(path=chemin)
    return chemin


if __name__ == '__main__':
    jeu = sys.argv[1]
    duree = float(sys.argv[2]) if len(sys.argv) > 2 else 20
    graine = int(sys.argv[3]) if len(sys.argv) > 3 else 12345
    with sync_playwright() as pw:
        nav, page, erreurs = ouvrir(pw, jeu, graine)
        capture(page, jeu + '_0_intro')
        page.tap('#commencer')
        t = 0.0
        etapes = [2.5, 6.0, duree]
        for i, cible in enumerate(etapes):
            page.wait_for_timeout(int((cible - t) * 1000)); t = cible
            print('capture', capture(page, '%s_%d' % (jeu, i + 1)))
            if page.evaluate('window.__resultat'):
                break
        print('resultat', json.dumps(page.evaluate('window.__resultat'), ensure_ascii=False))
        print('erreurs', [e for e in erreurs if 'favicon' not in e])
        nav.close()
