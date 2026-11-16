from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("AG.perso().tour.max=12;AG.sauver();AG.aller('competences',null,{racine:true})"); page.wait_for_timeout(600)
    page.tap("button:has-text(\"Timer\") >> nth=0"); page.wait_for_timeout(400)
    def val(): return page.evaluate("[...document.querySelectorAll('.parch b, .parch strong, .parch span')].map(e=>e.innerText).filter(t=>/ s$/.test(t))")[:4]
    print(val())
    plus=page.locator("button:has-text('+')"); print(plus.count())
    plus.nth(1).tap(); page.wait_for_timeout(200); print('apres + (toutes les)',val())
    page.tap("button:has-text('−') >> nth=1"); page.tap("button:has-text('−') >> nth=1");page.wait_for_timeout(200); print('apres 2x -',val())
    # long press
    bb=page.locator("button:has-text('−')").nth(1).bounding_box(); cdp=page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':bb['x']+20,'y':bb['y']+20}]}); page.wait_for_timeout(1500)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); print('apres appui long',val())
    # tap automatic on a skill: priority
    nav.close(); print(err)
