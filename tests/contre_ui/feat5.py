import sys; sys.path.insert(0,'.')
sys.argv=['x','390','844']
exec(open('feat.py').read().split("with sync_playwright() as pw:")[0])
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,390,844); page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.locator('button',has_text='Nain').first.tap(); page.wait_for_timeout(300); cap(page,'cr_nain')
    page.fill('#nom','Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(800)
    page.evaluate("AG.etat.guide={fini:true};AG.sauver()")
    aller(page,'equipement'); tap(page,'#vue button','Casque'); cap(page,'cr_slot_vide'); print('SLOT VIDE NEUF:', modale(page)); print(vis(page)[-4:])
    page.evaluate(NET); aller(page,'quetes'); cap(page,'cr_quetes'); print('QUETES', texte(page)[:600]); 
    aller(page,'reglages'); cap(page,'cr_reglages'); print('REGLAGES', texte(page)[:500])
    nav.close()
