"""A2 : l'étape « équipe l'objet que tu viens de gagner » s'affiche quand un objet attend au coffre, et passe sinon."""
from lib import *
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw, 390, 844); preparer(page, 'neuf')
    print(page.evaluate("()=>{const p=AG.perso(); return {equip:Object.keys(p.equip).filter(k=>p.equip[k]), coffre:AG.etat.coffre.length, slots:AG.objets.SLOTS}}"))
    page.evaluate("()=>{const p=AG.perso(); AG.etat.guide=null; AG.guide.relancer(); const g=AG.etat.guide; p.suivi.seances=1; p.suivi.combats=1; g.base={seances:0,combats:0,equip:0}; const sl=AG.objets.SLOTS.find(x=>!p.equip[x]); AG.STATS.forEach(s=>p.stats[s]=30); AG.etat.coffre.push(AG.objets.generer({rang:0,niv:1,qualite:1,slot:sl,graine:31})); AG.aller('chambre',null,{racine:true});}")
    page.wait_for_timeout(600)
    print(page.evaluate("()=>[AG.etat.guide.etape, (document.querySelector('.guide')||{}).innerText, [...document.querySelectorAll('button.mise-en-avant')].map(b=>b.innerText.slice(0,30))]"))
    page.evaluate("AG.aller('equipement',null,{racine:true})"); page.wait_for_timeout(600)
    print(page.evaluate("()=>(document.querySelector('.guide')||{}).innerText")); cap(page, 'equip_guide_390')
    print(err); nav.close()
