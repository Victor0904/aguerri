"""Nouveautés du combat : réglages nommés, conditions, valeur estimée, comparaison, recherche, chance, « À vide ».
python3 tests/combat_nouveau.py  -> captures tests/captures/cn_*.png, erreurs console, vérifications."""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fumee import creer, CAP

PREP = """() => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 25; AG.STATS.forEach(s => p.stats[s] = 70);
  p.comps.equipees = ['brise_garde','frappe_lourde','execution'].map((id, i) => ({ id, mode: 'auto', prio: i + 1, debut: 0, intervalle: 0 }));
  AG.etat.or = 99999; AG.sauver(); return AG.regles.connues(p).map(d => d.id); }"""

def run(w, h, tag, pw):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(os.path.dirname(CAP), '..', 'dist', 'index.html'))
    creer(page, cls='guerrier')
    ids = page.evaluate(PREP); print(tag, 'connues', ids)
    def snap(n): page.screenshot(path=os.path.join(CAP, 'cn_%s_%s.png' % (tag, n)))
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(700)
    # réglages nommés : ranger, charger
    # les réglages nommés sont rangés dans la section repliée « Mes réglages » : on l'ouvre d'abord
    page.evaluate("() => { var b = Array.from(document.querySelectorAll('button.sec-tete')).find(x => /Mes réglages/.test(x.textContent)); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }"); page.wait_for_timeout(300)
    page.evaluate("() => document.querySelector('.cp-pre').scrollIntoView()"); page.wait_for_timeout(200)
    page.locator('.cp-pre button').nth(0).tap(); page.wait_for_timeout(300)
    page.locator('.cp-pre button').nth(1).tap(); page.wait_for_timeout(300)
    snap('1_presets')
    # condition sur la compétence choisie
    page.evaluate("() => document.querySelector('.cp-cond-d').scrollIntoView()"); page.wait_for_timeout(200)
    page.evaluate("() => document.querySelector('.cp-cond-d summary').click()"); page.wait_for_timeout(300)
    snap('2_cond')
    page.locator('.cp-cond .cp-chip', has_text='Ma vie sous 50').tap(); page.wait_for_timeout(400)
    print(tag, 'cond', page.evaluate("() => JSON.stringify(window.AG.perso().comps.equipees.map(x => x.cond || null))"),
          'preset suit', page.evaluate("() => JSON.stringify(window.AG.perso().comps.presets[1].liste.map(x => x.cond || null))"))
    snap('3_cond_ok')
    page.evaluate("() => document.querySelector('.cp-ref').scrollIntoView()"); page.wait_for_timeout(200); snap('4_ref')
    page.evaluate("() => document.querySelector('.cp-est').scrollIntoView()"); page.wait_for_timeout(200); snap('5_valeur')
    print(tag, 'valeurs', page.evaluate("() => Array.from(document.querySelectorAll('.cp-est')).slice(0,3).map(n => n.textContent)"))
    # comparaison
    page.evaluate("() => window.AG.comparer.ouvrir()"); page.wait_for_timeout(500); snap('6_comparer')
    page.locator('.cp-chips button', has_text='Réglage de départ').first.tap(); page.wait_for_timeout(200)
    page.locator('button', has_text='Lancer la comparaison').tap(); page.wait_for_timeout(2500); snap('7_comparer_res')
    print(tag, 'verdict', page.evaluate("() => (document.querySelector('.cp-verdict')||{}).textContent"))
    # combat, fin, chance, analyse
    page.evaluate("() => { const AG = window.AG, p = AG.perso(); AG.aller('tour', null, {racine: true}); }"); page.wait_for_timeout(400)
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(), et = AG.tour.etage(p.tour.max + 1); window.__or = AG.etat.or;
      AG.combatUI.jouer({ titre: 'Essai', a: AG.regles.combattant(p), b: et.combattant, spriteA: AG.sprite(p), spriteB: et.sprite, decor: 'combat', surFin: () => ({ lignes: [] }) }); }""")
    page.wait_for_timeout(500); snap('8_combat')
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Passer/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(1200)
    snap('9_fin')
    print(tag, 'chance', page.evaluate("() => (document.querySelector('.cb-chance')||{}).textContent"))
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Estimer ce duel/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(900); snap('10_estim')
    page.evaluate("() => { const b = Array.from(document.querySelectorAll('button')).find(x => /Analyser le combat/.test(x.textContent)); if (b) b.click(); }"); page.wait_for_timeout(600)
    for k in range(12):
        page.wait_for_timeout(1000)
        if page.evaluate("() => /Meilleur réglage/.test(document.body.textContent) && !document.querySelector('[role=progressbar]')"): break
    snap('11_analyse')
    page.evaluate("() => document.querySelector('#vue').scrollTo(0, 500)"); page.wait_for_timeout(300); snap('12_analyse2')
    print(tag, 'recherche', page.evaluate("() => { const d = Array.from(document.querySelectorAll('details')).find(x => /Meilleur réglage/.test(x.textContent)); return d ? d.textContent.slice(0, 300) : null; }"))
    ov = page.evaluate("""() => { const bad = []; document.querySelectorAll('#vue *').forEach(n => { const r = n.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push(n.className + ':' + Math.round(r.right)); }); return bad.slice(0, 8); }""")
    print(tag, 'débordement', ov, page.evaluate("() => Array.from(document.querySelectorAll('#vue *')).filter(n => { const r = n.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).slice(0,4).map(n => n.tagName + '.' + n.className + ':' + (n.textContent||'').slice(0,30))"), 'erreurs', [e for e in err if 'favicon' not in e])
    nav.close()

with sync_playwright() as pw:
    for (w, h, t) in [(390, 844, 'm'), (360, 640, 's')]: run(w, h, t, pw)
