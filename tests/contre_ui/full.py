import sys, random; sys.path.insert(0,'.')
from lib import *
w,h = int(sys.argv[1]), int(sys.argv[2]); P='f_%d_'%w
taps=[0]
def t(page, texte, n=0, sel='button:visible', wait=700, nom=None):
    loc = page.locator(sel, has_text=texte)
    if loc.count()<=n: print('!! introuvable', texte, visibles(page)); return False
    loc.nth(n).scroll_into_view_if_needed(); loc.nth(n).tap(); taps[0]+=1; page.wait_for_timeout(wait)
    if nom: cap(page,P+nom)
    return True
def tenir(page, cdp, x, y, ms):
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); page.wait_for_timeout(ms)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
def guide(page): return page.evaluate("(()=>{const g=document.querySelector('.guide');return g?g.innerText.replace(/\\n/g,' | '):null})()")
def etape(nom, page):
    print('---', nom, '| taps', taps[0], '| ecran', page.evaluate('AG.ecranCourant()')); print('  guide:', guide(page)); print('  boutons:', visibles(page)[:16])
with sync_playwright() as pw:
    nav,page,err = ouvrir(pw,w,h)
    cdp = page.context.new_cdp_session(page)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.fill('#nom','Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    t(page,"S'entraîner",sel='button.mise-en-avant'); t(page,'Force',sel='button.parch'); t(page,'Commencer',wait=900)
    rnd = random.Random(3)
    for i in range(40):
        if page.locator('.modale:visible').count(): break
        z=page.locator('.jeu-zone'); b = z.first.bounding_box() if z.count() else None
        if not b: page.wait_for_timeout(500); continue
        tenir(page,cdp,b['x']+b['width']/2,b['y']+b['height']*0.7, rnd.choice([700,900,1100,1300])); page.wait_for_timeout(700)
    t(page,"Retour à l'entraînement",wait=300); page.wait_for_timeout(1500)
    taps[0]=0
    t(page,'Voir mon profil'); etape('profil',page); cap(page,P+'profil')
    # retour : bouton ‹
    back = page.locator('.retour, button[aria-label*="etour"], .ecran-haut button').first
    print('retour btn', page.evaluate("[...document.querySelectorAll('#app button')].slice(0,3).map(b=>b.className+'|'+b.getAttribute('aria-label')+'|'+b.innerText)"))
    page.evaluate("AG.retour()"); taps[0]+=1; page.wait_for_timeout(700); etape('apres retour profil',page); cap(page,P+'apres_profil')
    page.evaluate("AG.aller('chambre',null,{racine:true})"); page.wait_for_timeout(500); etape('chambre',page); cap(page,P+'chambre3')
    t(page,'',sel='button.mise-en-avant',wait=900,nom='tour'); etape('tour',page); print(texte(page)[:900])
    page.evaluate("document.querySelector('.ecran').scrollTop=9999"); cap(page,P+'tour_bas')
    page.evaluate("document.querySelector('.ecran').scrollTop=0")
    t(page,'Combattre',wait=1200,nom='combat0'); etape('combat debut',page); print(texte(page)[:500])
    for i in range(1,5):
        page.wait_for_timeout(3000); cap(page,P+'combat%d'%i)
    print('COMBAT', texte(page)[:500])
    t(page,'Passer',wait=1500,nom='fin_combat'); etape('fin combat',page); print(texte(page)[:1200])
    sc = page.evaluate("(()=>{const els=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY.match(/auto|scroll/)&&e.clientHeight>200);return els.map(e=>e.className+' '+e.scrollHeight+'/'+e.clientHeight)})()"); print('scrollers', sc)
    page.evaluate("(()=>{const els=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY.match(/auto|scroll/)&&e.clientHeight>200);els.forEach(e=>e.scrollTop=99999)})()"); page.wait_for_timeout(300); cap(page,P+'fin_combat_bas')
    t(page,'Analyser le combat',wait=1500,nom='analyse'); etape('analyse',page); print(texte(page)[:1500])
    page.evaluate("(()=>{const els=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY.match(/auto|scroll/)&&e.clientHeight>200);els.forEach(e=>e.scrollTop=700)})()"); cap(page,P+'analyse2')
    page.evaluate("AG.retour()"); page.wait_for_timeout(700); etape('apres analyse retour', page); cap(page,P+'apres_analyse')
    page.evaluate("document.querySelectorAll('.voile').forEach(v=>v.remove()); AG.aller('chambre',null,{racine:true})"); page.wait_for_timeout(600); etape('chambre 4',page); cap(page,P+'chambre4')
    t(page,'',sel='button.mise-en-avant',wait=900,nom='competences'); etape('competences',page); print(texte(page)[:1800])
    page.evaluate("document.querySelector('.ecran').scrollTop=600"); cap(page,P+'competences2')
    page.evaluate("AG.aller('chambre',null,{racine:true})"); page.wait_for_timeout(600); etape('chambre 5',page); cap(page,P+'chambre5')
    t(page,'',sel='button.mise-en-avant',wait=900,nom='repos'); etape('repos',page); print(texte(page)[:1500])
    t(page,'Dormir 6',wait=900,nom='repos_fait'); etape('apres dormir',page); print(texte(page)[:900])
    print(err)
    nav.close()
