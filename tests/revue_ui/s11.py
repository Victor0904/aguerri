from base import *
import json
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("AG.perso().tour.max=12;AG.perso().energie=100;AG.sauver()")
    page.evaluate("AG.aller('chambre',null,{racine:true})"); page.wait_for_timeout(500)
    n=0
    page.tap("button:has-text(\"Compétences\")"); n+=1; page.wait_for_timeout(700)
    page.tap("button:has-text(\"Timer\")"); n+=1; page.wait_for_timeout(700); cap(page,'3_01_timer')
    print(txt(page,1500)); print(bt(page))
    page.evaluate("document.querySelector('#vue').scrollTop=330"); page.wait_for_timeout(300); cap(page,'3_02_timer_suite')
    print([ (b['t'],b['w'],b['h']) for b in page.evaluate(MESURE) if b['h']<44])
    # inputs
    print(page.evaluate("[...document.querySelectorAll('input,select')].map(e=>e.type+':'+e.value+':'+Math.round(e.getBoundingClientRect().height))"))
    # tap on a frise row
    page.evaluate("document.querySelector('#vue').scrollTop=700"); page.wait_for_timeout(300); cap(page,'3_03_frise')
    page.evaluate("document.querySelector('#vue').scrollTop=1100"); page.wait_for_timeout(300); cap(page,'3_04_suite')
    print(err); nav.close()
