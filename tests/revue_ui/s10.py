from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("button:has-text(\"Tour\")"); page.wait_for_timeout(900)
    page.tap("button:has-text(\"Combattre\")"); 
    page.wait_for_timeout(1500); page.tap("button:has-text(\"Passer\")"); page.wait_for_timeout(1500)
    print(txt(page,300))
    page.tap("button:has-text(\"Analyser\")"); page.wait_for_timeout(1500)
    print('ANA',page.evaluate('AG.ecranCourant()'),txt(page,2500)); print(bt(page)); cap(page,'1_21_analyse')
    for k in range(1,5):
        page.evaluate("(k)=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=k*600});window.scrollTo(0,k*600)}",k); page.wait_for_timeout(300); cap(page,'1_21_analyse_s%d'%k)
    print(page.evaluate("document.documentElement.scrollHeight"), page.evaluate("[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible').map(e=>e.className+':'+e.scrollHeight)"))
    nav.close(); print(err)
