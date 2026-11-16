"""« À vide » affiché pour un consommateur lancé sans état, chiffres flottants sans chevauchement, légende du mana. python3 tests/combat_vide.py -> captures cv_*.png"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import creer, CAP, RACINE
with sync_playwright() as pw:
    for (w, h, tag) in [(390, 844, 'm'), (360, 640, 's')]:
        nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
        page = ctx.new_page(); err = []
        page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
        page.goto('file://' + os.path.join(RACINE, 'dist', 'index.html'))
        creer(page)
        page.evaluate("""() => { const AG = window.AG, p = AG.perso(); AG.STATS.forEach(s => p.stats[s] = 60); AG.sauver();
          const a = AG.regles.combattant(p); a.competences = [{ id: 'frappe_lourde', niv: 1, mode: 'auto', prio: 1, cond: { t: 'vide' } }, { id: 'cri_de_guerre', niv: 1, mode: 'auto', prio: 2 }, { id: 'coup_de_bouclier', niv: 1, mode: 'auto', prio: 3 }];
          const et = AG.tour.etage(12); AG.aller('tour', null, { racine: true });
          AG.combatUI.jouer({ titre: 'Essai', a: a, b: et.combattant, spriteA: AG.sprite(p), spriteB: et.sprite, decor: 'combat', graine: 5, surFin: () => ({ lignes: [] }) }); }""")
        for k in range(60):
            page.wait_for_timeout(250)
            if page.evaluate("() => document.querySelectorAll('.cb-vol.vide').length") > 0: break
        pop = page.evaluate("""() => Array.from(document.querySelectorAll('.cb-vol')).map(n => { const r = n.getBoundingClientRect(); return { t: n.textContent, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }; })""")
        rec = 0
        for i in range(len(pop)):
            for j in range(i + 1, len(pop)):
                a, b = pop[i], pop[j]
                if min(a['x1'], b['x1']) - max(a['x0'], b['x0']) > 4 and min(a['y1'], b['y1']) - max(a['y0'], b['y0']) > 4: rec += 1
        page.screenshot(path=os.path.join(CAP, 'cv_%s_1.png' % tag))
        page.wait_for_timeout(1200); page.screenshot(path=os.path.join(CAP, 'cv_%s_2.png' % tag))
        vide = page.evaluate("() => Array.from(document.querySelectorAll('.cb-vol.vide')).length")
        print(tag, 'chiffres visibles', [p['t'] for p in pop], '| chevauchements', rec, '| « À vide » vus à cet instant', vide, '| erreurs', err)
        nav.close()
