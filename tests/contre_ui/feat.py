import sys, json; sys.path.insert(0,'.')
from lib import *
NET="document.querySelectorAll('.voile,.bulle').forEach(v=>v.remove());const t=document.getElementById('toasts');t&&(t.innerHTML='')"
src=open("mesure.py").read(); exec(src[src.index("CREER ="):src.index("JS = open")])
JS=open('mes.js').read()
w,h=int(sys.argv[1]),int(sys.argv[2]); P='ft_%d_'%w
def mes(page,nom):
    r=page.evaluate(JS)
    pet=[x for x in r['petites'] if not x.get('terme')]
    print('  [mesure %s] haut=%s petites=%s texte=%s tronque=%s couvert=%s'%(nom,r['haut'],[(x['t'],x['w'],x['h']) for x in pet][:6],[(x['t'],x['fs']) for x in r['texte']][:6],[(x['t'],x['sw'],x['cw']) for x in r['tronque']][:5],[x for x in r['couvert'] if 'terme' not in x['par']][:5]))
def vis(page): return page.evaluate("""[...document.querySelectorAll('#app button, .modale button')].filter(b=>b.checkVisibility()&&b.getBoundingClientRect().width>0).map(b=>b.innerText.trim().replace(/\\n/g,' ').slice(0,28)).filter(x=>x)""")
def tap(page,sel,txt=None,n=0,wait=600):
    loc=page.locator(sel,has_text=txt) if txt else page.locator(sel)
    if loc.count()<=n: print('  !! introuvable',sel,txt); return False
    loc.nth(n).scroll_into_view_if_needed(); loc.nth(n).tap(); page.wait_for_timeout(wait); return True
def aller(page,e,p=None):
    page.evaluate(NET); page.evaluate("()=>{AG.ui._sections={};AG.ui._pages={}}"); page.evaluate("([e,p])=>AG.aller(e,p,{racine:true})",[e,p]); page.wait_for_timeout(600)
def modale(page): return page.evaluate("(()=>{const m=document.querySelector('.modale');return m?m.innerText.replace(/\\n+/g,' | '):null})()")
with sync_playwright() as pw:
    nav,page,err=ouvrir(pw,w,h); page.wait_for_selector('text=Créer mon personnage',timeout=15000)
    page.evaluate(CREER); page.wait_for_timeout(500); page.evaluate(RANGS); page.wait_for_timeout(300)
    page.evaluate("AG.etat.guide={fini:true}; AG.sauver()")
    # --- équipement
    aller(page,'equipement'); print('EQ porté', texte(page)[:300]); mes(page,'eq porté')
    tap(page,'button.btn, button','Anneau'); cap(page,P+'eq_slot_vide'); print('SLOT VIDE/anneau:', modale(page)); print('  boutons',vis(page)[-6:]); mes(page,'slot vide')
    page.evaluate(NET)
    aller(page,'equipement'); tap(page,'#vue button','Crosse'); cap(page,P+'eq_slot_plein'); print('SLOT PLEIN:', modale(page)); print('  boutons',vis(page)[-8:]); mes(page,'slot plein'); 
    page.evaluate(NET)
    aller(page,'equipement'); page.evaluate("document.querySelectorAll('#vue .onglets button')[1].click()"); page.wait_for_timeout(500)
    n0=page.evaluate("AG.perso().equip.casque?1:0")
    tap(page,'#vue button.parch, #vue .objet, #vue button','Brassards'); cap(page,P+'eq_coffre_fiche'); print('COFFRE fiche:', modale(page)); print('  boutons',vis(page)[-8:]); mes(page,'coffre fiche')
    page.evaluate(NET)
    # forge
    aller(page,'equipement'); page.evaluate("document.querySelectorAll('#vue .onglets button')[2].click()"); page.wait_for_timeout(500); cap(page,P+'forge'); print('FORGE', texte(page)[:900]); mes(page,'forge')
    tap(page,'button','Démanteler'); cap(page,P+'forge_dem'); print('DEMANTELER ->', modale(page) or texte(page)[:200]); print('  boutons',vis(page)[-5:]); mes(page,'demantelement')
    page.evaluate(NET)
    # mystère
    aller(page,'equipement'); page.evaluate("document.querySelectorAll('#vue .onglets button')[4].click()"); page.wait_for_timeout(500); cap(page,P+'mystere'); print('MYSTERE', texte(page)[:900]); mes(page,'mystère')
    page.evaluate("document.querySelector('.ecran').scrollTop=9999"); cap(page,P+'mystere_bas'); mes(page,'mystère bas')
    # --- compétences
    aller(page,'competences'); page.wait_for_timeout(300)
    tap(page,'#vue button','Réglage 1'); cap(page,P+'preset_charge'); print('PRESET tap ->', texte(page)[:400]);
    tap(page,'#vue button','Renommer'); cap(page,P+'preset_renommer'); print('RENOMMER ->', modale(page)); page.evaluate(NET)
    tap(page,'#vue button','Pour la tour'); print('POUR LA TOUR ->', texte(page)[:200]); 
    tap(page,'#vue .eq, #vue button','Brise-garde'); 
    page.evaluate("document.querySelector('.ecran').scrollTop=500"); cap(page,P+'comp_detail'); 
    print('COND ->', page.evaluate("[...document.querySelectorAll('#vue button')].filter(b=>/ondition/.test(b.innerText)).map(b=>b.innerText.replace(/\\n/g,' '))"))
    if tap(page,'#vue button','Condition de lancer'): cap(page,P+'condition'); print('CONDITION ouverte:', modale(page) or texte(page)[300:1200]); mes(page,'condition')
    page.evaluate(NET)
    aller(page,'competences'); 
    if tap(page,'#vue button','Comparer deux'): cap(page,P+'comparer'); print('COMPARER:', texte(page)[:1400]); mes(page,'comparer'); page.evaluate("document.querySelector('.ecran')&&(document.querySelector('.ecran').scrollTop=700)"); cap(page,P+'comparer2'); print('   boutons',vis(page))
    # frise / à vide
    aller(page,'competences'); tap(page,'#vue button','Prévisions'); cap(page,P+'frise'); print('FRISE:', texte(page)[texte(page).find('Prévisions'):][:900]); mes(page,'frise')
    print(err[:3]); nav.close()
