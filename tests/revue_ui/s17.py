from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.tap("text=Épreuve du rang C"); page.wait_for_timeout(600); cap(page,'6_01_epreuve'); print('EPR',page.evaluate('AG.ecranCourant()'),[ (b['t'][:20],b['h']) for b in page.evaluate(MESURE)], page.locator('nav').count())
    page.evaluate("AG.aller('chambre',null,{racine:true})"); page.wait_for_timeout(400)
    # scroll to Personnages
    page.evaluate("document.querySelector('#vue').scrollTop=999"); page.wait_for_timeout(300); cap(page,'6_02_chambre_bas')
    page.tap("button:has-text('Personnages')",timeout=3000); page.wait_for_timeout(500)
    page.tap("text=Supprimer"); page.wait_for_timeout(600); cap(page,'6_03_supprimer'); print('SUPPR',txt(page,600))
    nav.close()
    nav,page,err=debut(pw)
    page.tap("button[aria-label], .fer.retour >> nth=0") if False else None
    page.evaluate("AG.aller('reglages',null,{racine:true})"); page.wait_for_timeout(400)
    page.tap("text=Tout effacer"); page.wait_for_timeout(600); cap(page,'6_04_effacer'); print('EFF',txt(page,600), page.evaluate('AG.ecranCourant()'))
    # ico button sound / gear aria
    print(page.evaluate("[...document.querySelectorAll('button')].filter(b=>!b.innerText.trim()).map(b=>b.getAttribute('aria-label')||b.title||'SANS NOM')"))
    nav.close()
