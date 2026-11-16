from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("button:has-text(\"S'entraîner\")"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Force\")"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Commencer\")"); page.wait_for_timeout(1200)
    cdp=page.context.new_cdp_session(page)
    for k in range(40):
        if page.locator('.modale:visible').count(): break
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':550}]})
        page.wait_for_timeout(random.randint(500,1400))
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        page.wait_for_timeout(1600)
    page.wait_for_timeout(500)
    page.tap("button:has-text(\"Retour\")"); page.wait_for_timeout(800)
    print('apres retour',page.evaluate('AG.ecranCourant()')); cap(page,'1_15_retour_seance'); print(txt(page,400))
    page.tap("nav >> text=Chambre") if page.locator('nav').count() else page.tap("button:has-text(\"Chambre\")")
    page.wait_for_timeout(600); cap(page,'1_16_chambre_apres'); print(txt(page,500))
    page.tap("button:has-text(\"Tour\")"); page.wait_for_timeout(900)
    cap(page,'1_17_tour'); print('TOUR',txt(page,1200)); print(bt(page))
    page.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20)e.scrollTop=99999});window.scrollTo(0,9999)"); page.wait_for_timeout(300); cap(page,'1_17b_tour_bas')
    nav.close(); print(err)
