from lib import *
import random
def bt(page): return [ (b['t'].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)]
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw)
    page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom')
    page.tap('#nom'); page.keyboard.type('Ysolde')
    page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    page.tap("button:has-text(\"S'entraîner\")"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Force\")"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Commencer\")"); page.wait_for_timeout(1200)
    cdp=page.context.new_cdp_session(page)
    x,y=195,550; n=0
    for k in range(40):
        if page.locator('.modale:visible').count(): break
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        page.wait_for_timeout(random.randint(500,1400))
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.wait_for_timeout(300)
        if k in (2,5,8): cap(page,'1_13_coup_%d'%k)
        page.wait_for_timeout(1300)
    page.wait_for_timeout(800); cap(page,'1_14_fin'); print('FIN',txt(page,900)); print(bt(page))
    b=page.locator('.modale:visible button')
    print([b.nth(i).inner_text() for i in range(b.count())])
    nav.close(); print(err)
