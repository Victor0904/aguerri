import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw)
    creer(page, cls='mage')
    print(page.evaluate("""() => { const AG = window.AG, p = AG.perso(); return JSON.stringify({ keys: Object.keys(p), comps: p.comps, tour: p.tour, rang: p.rang, energie: p.energie, or: AG.etat.or, social: Object.keys(AG.social||{}), etatKeys: Object.keys(AG.etat) }); }"""))
    print(page.evaluate("() => Object.keys(window.AG.regles).join(',')"))
    print(page.evaluate("() => Object.keys(window.AG.social).join(',')"))
    nav.close()
