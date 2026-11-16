"""G10 : les mots du jeu des conseils de l'analyse sont touchables et ouvrent leur définition.
python3 tests/passe3/g10_termes.py   (après python3 build.py)"""
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'passe2'))
from lib import *
CAP3 = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'captures')
CONSEILS = """() => { const AG = window.AG;
 AG.analyse.conseils = () => [{ id: 'x1', titre: 'Pose Brisé plus tôt', genre: 'offense', gain: 10, comps: [], reglages: [],
   constat: 'Ton combo frappe à vide : la cible n\\'est ni Brisé ni Marqué, Gelé ou Enflammé, et il est Sonné trop tard. Ton mana reste plein.',
   reglage: 'Lance le coup à vide après le poseur de Brisé, puis dépense ton mana.', gainTxt: 'environ 120 dégâts de plus par combo' }];
 }"""
ATTENDU = [('combo', 'Combo'), ('Brisé', 'Brisé'), ('Marqué', 'Marqué'), ('Gelé', 'Gelé'), ('Enflammé', 'Enflammé'), ('Sonné', 'Sonné'), ('à vide', 'Lancer à vide'), ('mana', 'Mana')]
ok = True
with sync_playwright() as pw:
    for t in ('390', '360'):
        w, h = TAILLES[t]; nav, page, err = ouvrir(pw, w, h); preparer(page, 'neuf')
        page.evaluate(CONSEILS); page.evaluate(ANALYSE); page.wait_for_timeout(1800)
        mots = page.evaluate("()=>[...document.querySelectorAll('.an-cs .terme')].map(e=>e.innerText)")
        print(t, 'mots touchables :', mots)
        for (mot, titre) in ATTENDU:
            idx = [i for i, m in enumerate(mots) if m.lower() == mot.lower()]
            if not idx: print('  ABSENT', mot); ok = False; continue
            loc = page.locator('.an-cs .terme').nth(idx[0]); loc.scroll_into_view_if_needed(); loc.tap(); page.wait_for_timeout(350)
            got = page.evaluate("()=>{const b=document.querySelector('.bulle');return b?[b.getAttribute('aria-label'),b.innerText.length]:null}")
            bon = bool(got) and got[0] == titre and got[1] > 30
            print('  %-9s -> %s %s' % (mot, got, 'OK' if bon else 'ECHEC')); ok = ok and bon
            page.evaluate("()=>document.querySelectorAll('.bulle').forEach(b=>b.remove())")
        page.locator('.an-cs .terme').first.scroll_into_view_if_needed(); page.locator('.an-cs .terme').first.tap(); page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(CAP3, 'apres_g10_%s.png' % t))
        # pas de mot de jeu non touchable resté dans le texte des conseils
        nu = page.evaluate("()=>[...document.querySelectorAll('.an-cs p, .an-cs small')].map(p=>{const c=p.cloneNode(true);c.querySelectorAll('.terme').forEach(x=>x.remove());return c.innerText}).join(' ').match(/combo|brisé|marqué|gelé|enflammé|sonné|à vide|mana/gi)")
        print('  restes non touchables :', nu); ok = ok and not nu
        print('  erreurs', [e for e in err if 'favicon' not in e and 'font' not in e.lower()][:3]); nav.close()
print('G10', 'OK' if ok else 'ECHEC'); sys.exit(0 if ok else 1)
