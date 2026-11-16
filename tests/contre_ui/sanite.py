import sys; sys.path.insert(0,'.')
from lib import *
JS=open('mes.js').read()
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,390,844); page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.evaluate("()=>{AG.etat=AG.nouvelEtat();AG.regles.creerPerso({nom:'Y',race:'humain',sexe:'f',cls:'guerrier'});AG.aller('chambre',null,{racine:true})}"); page.wait_for_timeout(600)
    page.evaluate("()=>{const b=document.createElement('button');b.textContent='piege';b.style.cssText='width:30px;height:30px;min-height:0';document.querySelector('.ecran').appendChild(b);const s=document.createElement('p');s.textContent='petit texte test';s.style.fontSize='10px';document.querySelector('.ecran').appendChild(s)}")
    r=page.evaluate(JS); print(r['petites'][-2:], r['texte'])
    # tailles min globales
    print(page.evaluate("[...document.querySelectorAll('#app button')].filter(b=>b.checkVisibility()).map(b=>Math.round(b.getBoundingClientRect().height)).sort((a,b)=>a-b).slice(0,5)"))
    nav.close()
