from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("button:has-text('Tour')"); page.wait_for_timeout(700)
    page.tap("button:has-text('Combattre')"); page.wait_for_timeout(1200); page.tap("button:has-text('Passer')"); page.wait_for_timeout(1500)
    page.tap("button:has-text('Étage suivant')"); page.wait_for_timeout(1200); print(page.evaluate('AG.ecranCourant()'),txt(page,300)); cap(page,'7_01_etage_suivant')
    page.tap("button:has-text('×2')"); page.wait_for_timeout(500); cap(page,'7_02_x2'); print(txt(page,200))
    page.tap("button:has-text('Passer')"); page.wait_for_timeout(1500); page.tap("button:has-text('Retour à la tour')"); page.wait_for_timeout(800); cap(page,'7_03_tour2'); print(txt(page,500))
    page.tap("button:has-text('Mes timers')"); page.wait_for_timeout(800); print(page.evaluate('AG.ecranCourant()')); cap(page,'7_04_mes_timers')
    page.tap("button:has-text('Retour'), .retour >> nth=0") if False else None
    page.locator('button.retour, .fer.retour').first.tap(); page.wait_for_timeout(600); print('retour depuis timers ->',page.evaluate('AG.ecranCourant()'))
    nav.close(); print(err)
