from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("""()=>{const AG=window.AG,O=AG.objets,p=AG.perso();AG.etat.or=5000;p.tour.max=20;for(let i=0;i<12;i++)AG.etat.coffre.push(O.generer({niv:3+i%4,qualite:i%5,graine:77+i}));AG.sauver();AG.aller('equipement',null,{racine:true})}""")
    page.wait_for_timeout(500)
    page.locator("button:has-text('Emplacement libre')").nth(1).tap(); page.wait_for_timeout(700)
    page.locator("button:has-text('Équiper')").nth(2).tap(); 
    for i,t in enumerate([100,400,1500]):
        page.wait_for_timeout(t); cap(page,'4_03_equipe_%d'%i)
    print(txt(page,700))
    # tap an equipped slot now
    page.locator("button:has-text('Casque')").first.tap(); page.wait_for_timeout(700); cap(page,'4_04_slot_porte'); print(txt(page,1800)[-500:])
    # item detail from coffre tab
    page.evaluate("document.querySelectorAll('.voile').forEach(v=>v.remove())")
    page.tap("button:has-text('Coffre')"); page.wait_for_timeout(500); cap(page,'4_05_coffre')
    page.locator('#vue button').nth(8).tap(); page.wait_for_timeout(600); cap(page,'4_06_detail_coffre')
    print(txt(page,1800)[-600:])
    nav.close(); print(err)
