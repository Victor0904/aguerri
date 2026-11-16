from lib import *
def bt(page): return [ (b['t'].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)]
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.tap('#nom'); page.keyboard.type('Ysolde')
    page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    page.tap("button:has-text(\"S'entraîner\")"); page.wait_for_timeout(800)
    cap(page,'1_05_entrainement'); print('ENTR',txt(page,1500)); print(bt(page)); print(page.evaluate('AG.ecranCourant()'))
    page.evaluate("window.scrollTo(0,9999);document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=99999})")
    page.wait_for_timeout(300); cap(page,'1_05b_entrainement_bas')
    page.evaluate("document.querySelectorAll('*').forEach(e=>e.scrollTop=0)")
    # tap first game card
    cards=page.locator('button:visible')
    print([cards.nth(i).inner_text().replace('\n','/') for i in range(cards.count())])
    nav.close(); print(err)
