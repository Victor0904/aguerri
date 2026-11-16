from base import *
with sync_playwright() as pw:
    nav,page,err=debut(pw)
    page.evaluate("""()=>{const AG=window.AG,O=AG.objets,p=AG.perso();AG.etat.or=5000;p.tour.max=20;for(let i=0;i<12;i++)AG.etat.coffre.push(O.generer({niv:3+i%4,qualite:i%5,graine:77+i}));AG.sauver();AG.aller('equipement',null,{racine:true})}""")
    page.wait_for_timeout(500)
    page.locator("button:has-text('Emplacement libre')").nth(1).tap(); page.wait_for_timeout(700); cap(page,'4_02_sheet_casque'); print(txt(page,1800)[-900:]); 
    print([ (b['t'][:30].replace('\n','/'),b['w'],b['h'],b['y']) for b in page.evaluate(MESURE)][-8:])
    # tap item
    page.screenshot(path='captures/4_02.png')
    nav.close(); print(err)
