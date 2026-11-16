from lib import *
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000); page.wait_for_timeout(800)
    cap(page,'1_01_bienvenue'); print('BIENVENUE',txt(page)); print(petites(page))
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.wait_for_timeout(500)
    cap(page,'1_02_creation'); print('CREATION',txt(page,1500)); print(petites(page))
    page.evaluate("window.scrollTo(0,99999);document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=99999})")
    page.wait_for_timeout(300); cap(page,'1_02b_creation_bas')
    print([ (b['t'],b['y']) for b in page.evaluate(MESURE)])
    nav.close(); print(err)
