"""Captures de chaque écran (état rang S, haut de page). python3 tests/finition/captures.py <avant|apres> [390|360|tous] [ecrans]
AG_DIST=/tmp/dist_avant pour l'état d'origine. Sortie : captures/<etiquette>_<taille>_<scene>.png"""
from lib import *
if __name__ == '__main__':
    etiq = sys.argv[1]; sys.argv = [sys.argv[0], 'rangS'] + sys.argv[2:]
    etats, tailles, only = args()
    out = os.path.join(ICI, 'captures'); os.makedirs(out, exist_ok=True)
    for t in tailles:
        w, h = TAILLES[t]
        def rappel(page, nom, ouvert):
            if ouvert: return
            page.evaluate(NETTOYER)
            page.screenshot(path=os.path.join(out, '%s_%s_%s.png' % (etiq, t, re.sub(r'[^A-Za-z0-9]+', '_', nom))))
        errs = parcours(w, h, 'rangS', only, rappel)
        print(t, 'erreurs', errs[:3])
