import sys; sys.path.insert(0,'.')
from lib import *
w,h = int(sys.argv[1]), int(sys.argv[2]); P='a2_%d_'%w
taps=[0]
def t(page, texte, n=0, sel='button:visible', wait=600, nom=None):
    loc = page.locator(sel, has_text=texte)
    if loc.count()<=n: print('!! introuvable', texte, visibles(page)); return False
    loc.nth(n).scroll_into_view_if_needed(); loc.nth(n).tap(); taps[0]+=1; page.wait_for_timeout(wait)
    if nom: cap(page,P+nom)
    return True
with sync_playwright() as pw:
    nav,page,err = ouvrir(pw,w,h)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    page.tap('text=Créer mon personnage'); page.wait_for_selector('#nom'); page.fill('#nom','Ysolde'); page.tap('text=Créer le personnage'); page.wait_for_timeout(1000)
    taps[0]=0
    t(page,"S'entraîner",sel='button.mise-en-avant',nom='entrainement'); print('ENTR', texte(page)[:900]); print('taps',taps[0])
    page.evaluate("document.querySelector('.ecran').scrollTop=9999"); cap(page,P+'entrainement_bas')
    page.evaluate("document.querySelector('.ecran').scrollTop=0")
    t(page,'Force',sel='button.parch',nom='fiche'); print('FICHE', page.locator('.modale').inner_text().replace('\n',' | ')); print('taps',taps[0])
    t(page,'Commencer',wait=900,nom='seance0'); print('taps',taps[0]); print('SEANCE', texte(page)[:400])
    page.wait_for_timeout(1500); cap(page,P+'seance1'); print('SEANCE', texte(page)[:400])
    nav.close()
