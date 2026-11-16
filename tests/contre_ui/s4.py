import sys, random; sys.path.insert(0,'.')
from lib import *
w,h = int(sys.argv[1]), int(sys.argv[2]); P='a4_%d_'%w
taps=[0]
def t(page, texte, n=0, sel='button:visible', wait=600, nom=None):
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
    print('---', nom, 'taps cumul', taps[0]); print('  guide:', guide(page)); print('  boutons:', visibles(page)[:14])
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
    page.wait_for_timeout(600)
    t(page,"Retour à l'entraînement",wait=300,nom='retour_a'); page.wait_for_timeout(1800); cap(page,P+'retour_b'); etape('retour entrainement',page)
    print(texte(page)[:500])
    t(page,'Chambre',sel='.nav button',nom='chambre2'); etape('chambre apres seance',page)
    page.evaluate("document.querySelector('.ecran').scrollTop=0")
    print(texte(page)[:700])
    # suivre le guide
    for i in range(3):
        if t(page,'',sel='button.mise-en-avant',wait=900,nom='guide%d'%i): etape('apres mise en avant %d'%i,page); print(' ecran', page.evaluate('AG.ecranCourant()'))
        else: break
    nav.close(); print(err)
