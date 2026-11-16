from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("button:has-text(\"Tour\")"); page.wait_for_timeout(900)
    page.tap("button:has-text(\"Combattre\")"); 
    for i in range(150):
        page.wait_for_timeout(1000)
        if page.locator('.cb-fin, .modale:visible').count(): break
    page.wait_for_timeout(300); cap(page,'1_20_fin_a'); print('FIN',txt(page,1500)); print(bt(page))
    page.wait_for_timeout(2500); cap(page,'1_20_fin_b')
    page.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20)e.scrollTop=99999});window.scrollTo(0,9999)"); page.wait_for_timeout(300); cap(page,'1_20_fin_c')
    print(bt(page))
    nav.close(); print(err)
