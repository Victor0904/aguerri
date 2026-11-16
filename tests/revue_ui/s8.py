from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("button:has-text(\"Tour\")"); page.wait_for_timeout(900)
    page.tap("button:has-text(\"Combattre\")"); 
    for i in range(14):
        page.wait_for_timeout(450); cap(page,'1_18_combat_%02d'%i)
        if i in (0,5,13): print(i,page.evaluate('AG.ecranCourant()'),txt(page,500)); print(bt(page))
    for i in range(40):
        t=txt(page,3000)
        if 'Victoire' in t or 'Défaite' in t or 'Étage suivant' in t: break
        page.wait_for_timeout(1000)
    page.wait_for_timeout(800); cap(page,'1_19_fin_combat'); print('FIN',txt(page,1500)); print(bt(page))
    nav.close(); print(err)
