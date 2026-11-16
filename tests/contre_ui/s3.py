import sys, random; sys.path.insert(0,'.')
from lib import *
w,h = int(sys.argv[1]), int(sys.argv[2]); P='a3_%d_'%w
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
with sync_playwright() as pw:
    nav,page,err = ouvrir(pw,w,h)
    cdp = page.context.new_cdp_session(page)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.fill('#nom','Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    t(page,"S'entraîner",sel='button.mise-en-avant'); t(page,'Force',sel='button.parch'); t(page,'Commencer',wait=900)
    rnd = random.Random(3); k=0
    for i in range(40):
        z = page.locator('.jeu-zone'); 
        if page.locator('.modale:visible').count(): break
        b = z.first.bounding_box() if z.count() else None
        if not b: page.wait_for_timeout(500); continue
        k+=1
        tenir(page,cdp,b['x']+b['width']/2,b['y']+b['height']*0.7, rnd.choice([700,900,1100,1300]))
        page.wait_for_timeout(700)
        if k in (1,2): cap(page,P+'coup%d'%k); print('apres coup',k, texte(page)[:200])
    page.wait_for_timeout(800); cap(page,P+'fin_seance'); print('FIN', page.locator('.modale').inner_text().replace('\n',' | ') if page.locator('.modale').count() else texte(page)[:300])
    print('boutons', visibles(page))
    nav.close(); print(err)
