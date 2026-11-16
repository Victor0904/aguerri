from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("""()=>{const AG=window.AG,O=AG.objets,p=AG.perso();AG.etat.or=5000;p.tour.max=20;for(let i=0;i<12;i++)AG.etat.coffre.push(O.generer({niv:3+i%4,qualite:i%5,graine:77+i}));AG.sauver();AG.aller('chambre',null,{racine:true})}""")
    page.wait_for_timeout(500); n=0
    page.tap("button:has-text('Équipement')"); n+=1; page.wait_for_timeout(600)
    page.locator("button:has-text('Emplacement libre')").first.tap(); n+=1; page.wait_for_timeout(700); cap(page,'4_01_choix_slot'); print(txt(page,900)); print(bt(page)[:12])
    page.locator('.parch button, .vue button').nth(3).tap() if False else None
    nav.close()
