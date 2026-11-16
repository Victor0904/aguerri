from lib import *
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
    cap(page,'1_08_seance_debut'); print('S',page.evaluate('AG.ecranCourant()'),txt(page,800)); print(bt(page))
    page.wait_for_timeout(2500); cap(page,'1_09_seance_2s'); print(txt(page,500))
    # hold & release via touch events on center
    vp=page.viewport_size
    for k in range(4):
        z=page.locator('.jeu-zone'); b=z.first.bounding_box() if z.count() else None
        print('zone',b)
        x=vp['width']/2; y=vp['height']*0.65
        cdp=page.context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        page.wait_for_timeout(700); cap(page,'1_10_charge_%d'%k)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.wait_for_timeout(500); cap(page,'1_11_relache_%d'%k)
        page.wait_for_timeout(1800)
    print(txt(page,600))
    for i in range(30):
        if page.locator('.modale:visible').count(): break
        page.wait_for_timeout(1000)
    cap(page,'1_12_fin_seance'); print('FIN',txt(page,900)); print(bt(page))
    nav.close(); print(err)
