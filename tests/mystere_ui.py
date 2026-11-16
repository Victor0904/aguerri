"""Parcours de l'onglet Mystère : python3 tests/mystere_ui.py  (après python3 build.py)
Personnage neuf sans or, personnage moyen, personnage de rang S riche ; 390x844 et 360x640 ; captures dans tests/captures/my_*.png."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fumee
from fumee import creer, CAP
from playwright.sync_api import sync_playwright

def ouvrir(pw, w, h, reduit=False):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True, reduced_motion='reduce' if reduit else 'no-preference')
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(fumee.RACINE, 'dist', 'index.html'))
    return nav, page, err

def snap(page, nom, w, h, attente=250):
    page.wait_for_timeout(attente); page.screenshot(path=os.path.join(CAP, 'my_%s_%dx%d.png' % (nom, w, h)))

def etat(page):
    return page.evaluate("() => ({ or: AG.etat.or, coffre: AG.etat.coffre.length, n: (AG.etat.mystere || {}).n || 0, hist: ((AG.etat.mystere || {}).hist || []).length })")

def parcours(pw, mode, w, h, reduit=False):
    nav, page, err = ouvrir(pw, w, h, reduit)
    creer(page)
    page.evaluate("""(mode) => { const p = AG.perso();
      if (mode === 'neuf') AG.etat.or = 0;
      else if (mode === 'moyen') { p.rang = 1; p.tour.max = 13; AG.etat.or = 6000; Object.assign(p.stats, { force: 60, endurance: 50, precision: 40, reflexes: 40, intelligence: 30, memoire: 30 }); }
      else { p.rang = 4; p.tour.max = 47; AG.etat.or = 400000; Object.assign(p.stats, { force: 220, endurance: 200, precision: 180, reflexes: 160, intelligence: 120, memoire: 120 }); }
      AG.sauver(); AG.aller('equipement', { onglet: 'mystere' }, { racine: true }); }""", mode)
    tag = '%s%s' % (mode, '_rm' if reduit else '')
    snap(page, tag + '_onglet', w, h)
    # les cinq onglets tiennent dans la largeur
    larg = page.evaluate("() => { const b = [...document.querySelectorAll('.onglets button')]; return b.map(x => [x.scrollWidth, x.clientWidth, Math.round(x.getBoundingClientRect().height)]); }")
    print(tag, w, h, 'onglets (scrollWidth, clientWidth, hauteur) :', larg)
    assert all(a <= b + 1 for a, b, _ in larg), 'onglet tronqué'
    # boutons - et + de 44 px
    tailles = page.evaluate("() => [...document.querySelectorAll('.ob-my-pas')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })")
    print(tag, 'boutons de niveau :', tailles); assert all(t[0] >= 44 and t[1] >= 44 for t in tailles)
    page.evaluate("document.getElementById('vue').scrollTop = 2000"); snap(page, tag + '_onglet_bas', w, h, 150)
    page.evaluate("document.getElementById('vue').scrollTop = 0")
    # pas de niveau
    nv = lambda: int(page.locator('.ob-my-val').inner_text().split('\n')[0])
    n0 = nv()
    page.locator('.ob-my-pas', has_text='−5').tap(); page.wait_for_timeout(120); n1 = nv()
    page.locator('.ob-my-pas', has_text='+1').tap(); page.wait_for_timeout(120); n2 = nv()
    page.locator('button', has_text='Mon niveau').tap(); page.wait_for_timeout(120); n3 = nv()
    print(tag, 'niveaux', n0, n1, n2, n3)
    assert n3 == n0 and n1 == max(1, n0 - 5) and n2 == min(n0, n1 + 1)
    # qualité fermée : toast, sélection inchangée
    fermees = page.locator('.ob-my-q.ferme').count(); print(tag, 'qualités fermées :', fermees)
    if fermees:
        page.locator('.ob-my-q.ferme').first.tap(force=True); snap(page, tag + '_ferme', w, h, 200)
    acheter = page.locator('.ob-my-achat button', has_text='Acheter')
    off = acheter.is_disabled(); print(tag, 'Acheter désactivé :', off, '|', page.locator('.ob-my-achat .px > span').inner_text())
    if mode == 'neuf':
        assert off; assert 'Il te manque' in page.locator('.ob-my-achat .px > span').inner_text()
        e0 = etat(page); acheter.tap(force=True); page.wait_for_timeout(300); assert etat(page) == e0, 'rien ne doit changer'
        page.locator('.ob-my-q', has_text='Rare').tap(); snap(page, tag + '_rare', w, h, 150)
    else:
        if mode == 'riche':
            page.locator('.ob-my-q', has_text='Mythique').tap(); page.wait_for_timeout(150); snap(page, tag + '_mythique', w, h, 100)
            page.locator('.ob-my-q', has_text='Épique').tap(); page.wait_for_timeout(150)
        else:
            page.locator('.ob-my-q', has_text='Rare').tap(); page.wait_for_timeout(150)
        e0 = etat(page); prix = page.evaluate("() => { const p = AG.perso(); return AG.regles.prixMystere(p, +document.querySelector('.ob-my-val').innerText.split('\\n')[0], [...document.querySelectorAll('.ob-my-q')].findIndex(b => b.classList.contains('on'))); }")
        acheter.tap(); voile = page.locator('.ob-my-voile').count()
        if not reduit:
            assert voile == 1, 'voile présent pendant la révélation'
            snap(page, tag + '_scene1', w, h, 0); snap(page, tag + '_scene2', w, h, 250)
            page.wait_for_selector('.voile .modale', timeout=2500)
        else:
            assert voile == 0 and page.locator('.voile .modale').count() == 1, 'sans animation : fiche directe'
        snap(page, tag + '_fiche', w, h, 400)
        e1 = etat(page); print(tag, 'avant', e0, 'prix', prix, 'après', e1)
        assert e1['or'] == e0['or'] - prix and e1['coffre'] == e0['coffre'] + 1 and e1['n'] == e0['n'] + 1, 'un achat exactement'
        page.locator('.voile .modale').evaluate("e => e.scrollTop = 4000"); snap(page, tag + '_fiche_bas', w, h, 200)
        # Encore un
        page.locator('.voile button', has_text='Encore un').tap()
        if not reduit:
            page.wait_for_timeout(150); page.locator('.ob-my-voile').tap()   # on passe la scène d'un toucher
        page.wait_for_selector('.voile .modale', timeout=2500); page.wait_for_timeout(200)
        e2 = etat(page); assert e2['coffre'] == e1['coffre'] + 1 and e2['n'] == e1['n'] + 1, 'Encore un = un seul objet de plus'
        page.locator('.voile button', has_text='Fermer').tap(); page.wait_for_timeout(300)
        page.evaluate("document.getElementById('vue').scrollTop = 2000"); snap(page, tag + '_historique', w, h, 150)
        # Équiper depuis la fiche (si possible)
        page.evaluate("document.getElementById('vue').scrollTop = 0")
        page.locator('.ob-my-achat button', has_text='Acheter').tap(); page.wait_for_selector('.voile .modale', timeout=2500)
        eq = page.locator('.voile button', has_text='Équiper').first
        print(tag, 'Équiper actif :', eq.is_enabled())
        if eq.is_enabled(): eq.tap(); page.wait_for_timeout(300)
        else: page.locator('.voile button', has_text='Fermer').tap()
        page.wait_for_timeout(200)
        # les autres onglets fonctionnent
    for o in ('Porté', 'Coffre', 'Forge', 'Boutique'):
        page.locator('.onglets button', has_text=o).tap(); page.wait_for_timeout(250)
        assert page.locator('.onglets button[aria-pressed=true]').inner_text() == o
    print(tag, w, h, 'erreurs', [x for x in err if 'favicon' not in x and 'ERR_' not in x])
    assert not [x for x in err if 'favicon' not in x and 'ERR_' not in x]
    nav.close()

with sync_playwright() as pw:
    for (w, h) in ((390, 844), (360, 640)):
        for mode in ('neuf', 'moyen', 'riche'):
            parcours(pw, mode, w, h)
    parcours(pw, 'riche', 390, 844, reduit=True)
print('ok')
