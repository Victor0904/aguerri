import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, creer, CAP
def cap(page, n): page.screenshot(path=os.path.join(CAP, 'g_%s.png' % n))
def toucher(page, texte, attente=500):
    loc = page.locator('button:visible', has_text=texte)
    if not loc.count(): print('   !! introuvable :', texte); return False
    loc.first.tap(); page.wait_for_timeout(attente); return True
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw); creer(page)
    page.evaluate("AG.STATS.forEach(s => AG.perso().stats[s] = 20); AG.sauver(); AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(400)
    toucher(page, 'Rejoindre', 700)
    toucher(page, 'Attaquer le boss', 1500); cap(page, 'boss'); toucher(page, 'Passer', 900); cap(page, 'boss_fin')
    print('boss :', page.inner_text('#app')[-420:].replace('\n', ' | '))
    b = page.locator('.cb-fin button:visible, .modale button:visible'); print('boutons fin :', [b.nth(i).inner_text() for i in range(b.count())])
    if b.count(): b.first.tap(); page.wait_for_timeout(500)
    print('écran', page.evaluate('AG.ecranCourant()'), '| guilde', page.evaluate('JSON.stringify(AG.etat.guilde)'))
    page.evaluate("document.querySelectorAll('.voile').forEach(v => v.remove()); AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(400); cap(page, 'accueil2')
    page.locator('text=Guerre de guildes').first.tap(); page.wait_for_timeout(600); cap(page, 'guerre')
    if toucher(page, 'Défier', 1500): toucher(page, 'Passer', 900); cap(page, 'guerre_fin'); print('guerre :', page.inner_text('#app')[-300:].replace('\n', ' | '))
    print('guilde', page.evaluate('JSON.stringify(AG.etat.guilde)'))
    page.evaluate("document.querySelectorAll('.voile').forEach(v => v.remove()); AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(300)
    toucher(page, 'Membres'); cap(page, 'membres')
    page.evaluate("AG.aller('quetes', null, {racine: true})"); page.wait_for_timeout(300); cap(page, 'quetes'); 
    print('quêtes', page.evaluate('AG.quetes.duJour(AG.perso()).map(q => q.type + ":" + q.prog + "/" + q.but)'))
    for e in ['classements', 'amis', 'profil', 'persos', 'reglages']:
        page.evaluate("(e) => AG.aller(e, null, {racine: true})", e); page.wait_for_timeout(300); cap(page, e)
    print('erreurs', err); nav.close()
