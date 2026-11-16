import sys, random; sys.path.insert(0,'.')
from lib import *
w,h = 360,640; P='a5_'
def tenir(page, cdp, x, y, ms):
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); page.wait_for_timeout(ms)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
with sync_playwright() as pw:
    nav,page,err = ouvrir(pw,w,h); cdp = page.context.new_cdp_session(page)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); cap(page,P+'creation'); page.fill('#nom','Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(1000); cap(page,P+'chambre')
    page.locator('button.mise-en-avant').first.tap(); page.wait_for_timeout(700); cap(page,P+'entr')
    page.locator('button.parch',has_text='Force').first.tap(); page.wait_for_timeout(700); cap(page,P+'fiche')
    page.locator('button',has_text='Commencer').first.tap(); page.wait_for_timeout(1200); cap(page,P+'seance')
    rnd=random.Random(3)
    for i in range(30):
        m = page.locator('.modale:visible')
        if m.count(): print('modale', m.first.inner_text()[:100].replace('\n',' ')); break
        z=page.locator('.jeu-zone'); b=z.first.bounding_box() if z.count() else None
        print(i, b, page.evaluate('AG.ecranCourant()'))
        if not b: page.wait_for_timeout(500); continue
        tenir(page,cdp,b['x']+b['width']/2,b['y']+b['height']*0.7, rnd.choice([700,900,1100,1300])); page.wait_for_timeout(700)
        if i==1: cap(page,P+'coup')
    cap(page,P+'fin')
    nav.close()
