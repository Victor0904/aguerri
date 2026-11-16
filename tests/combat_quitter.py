"""Les gains d'un combat de tour sont acquis dès la simulation : quitter en cours de route, recharger ou « Revoir » ne changent rien ; surFin n'est appelé qu'une fois.
python3 tests/combat_quitter.py"""
import os, sys, json
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import creer, CAP, RACINE

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
    creer(page)
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); AG.STATS.forEach(s => p.stats[s] = 60); p.energie = 100; AG.sauver(); window.__n = 0;
        const o = AG.regles.finEtage; AG.regles.finEtage = function () { window.__n++; return o.apply(this, arguments); }; }""")
    avant = page.evaluate("() => ({ or: window.AG.etat.or, max: window.AG.perso().tour.max })")
    page.evaluate("() => window.AG.aller('tour', null, { racine: true })"); page.wait_for_timeout(500)
    page.locator('button', has_text='Combattre').first.tap(); page.wait_for_timeout(1200)
    mid = page.evaluate("() => ({ ecran: window.AG.ecranCourant(), or: window.AG.etat.or, max: window.AG.perso().tour.max, n: window.__n })")
    print('avant', avant, '| 1,2 s après le début du combat (écran', mid['ecran'] + ')', mid)
    page.evaluate("() => window.AG.retour()"); page.wait_for_timeout(500)     # on quitte en plein combat
    apres = page.evaluate("() => ({ ecran: window.AG.ecranCourant(), or: window.AG.etat.or, max: window.AG.perso().tour.max, n: window.__n })")
    print('après avoir quitté', apres)
    page.reload(); page.wait_for_timeout(1500)
    rech = page.evaluate("() => ({ or: window.AG.etat.or, max: window.AG.perso().tour.max })")
    print('après rechargement', rech)
    ok = mid['max'] > avant['max'] and mid['or'] > avant['or'] and apres['n'] == 1 and rech['max'] == mid['max'] and rech['or'] == mid['or']
    print('RÉSULTAT', 'OK : étage validé et or donné dès la simulation, une seule fois, conservé après rechargement' if ok else 'ÉCHEC', '| erreurs', err)
    nav.close()
