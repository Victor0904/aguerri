from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("""() => { const AG=window.AG,O=AG.objets;AG.etat.or=20000;AG.perso().tour.max=12;
      for(let i=0;i<6;i++)AG.etat.coffre.push(O.generer({niv:10+i,qualite:i%4,graine:500+i}));AG.sauver();AG.aller('encheres',null,{racine:true})}""")
    page.wait_for_timeout(1200)
    page.locator('.ev-ligne').nth(2).tap(); page.wait_for_timeout(600); cap(page,'5_02_fiche'); print(txt(page,2500)[-1000:]); print([ (b['t'][:26].replace('\n','/'),b['w'],b['h']) for b in page.evaluate(MESURE)][-10:])
    page.tap('text=Offre minimale'); page.wait_for_timeout(300); cap(page,'5_03_offre_min')
    page.tap("button:has-text(\"Faire l'offre\")"); page.wait_for_timeout(600); cap(page,'5_04_offre_faite'); print(txt(page,2500)[-500:])
    page.tap('text=Fermer'); page.wait_for_timeout(300)
    page.tap("button:has-text('Mes offres')"); page.wait_for_timeout(600); cap(page,'5_05_mes_offres'); print('OFFRES',txt(page,900))
    page.tap("button:has-text('Vendre')"); page.wait_for_timeout(600); cap(page,'5_06_vendre'); print('VENDRE',txt(page,900))
    page.tap("button:has-text('récupérer')"); page.wait_for_timeout(600); cap(page,'5_07_recuperer'); print('RECUP',txt(page,600))
    nav.close(); print(err)
