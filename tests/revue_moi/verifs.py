import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, creer
ICI = os.path.dirname(os.path.abspath(__file__))
def b(page): return [x.inner_text().replace('\n', ' ')[:40] for x in page.locator('button:visible').all()]
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw); creer(page)
    # quêtes : faire 5 séances par les règles puis réclamer au toucher
    page.evaluate("""() => { const p = AG.perso(), R = AG.regles; ['force','precision','intelligence','reflexes','endurance'].forEach(s => { R.depenser(p, AG.COUT_SEANCE); R.terminerSeance(p, s, {niveau: 8, progression: 0.5}); }); AG.sauver(); AG.aller('quetes', null, {racine: true}); }""")
    page.wait_for_timeout(500); page.screenshot(path=os.path.join(ICI, 'v_quetes.png'))
    print('quêtes :', page.evaluate('AG.quetes.duJour(AG.perso()).map(q => q.type + ":" + q.prog + "/" + q.but + (q.recu ? " reçu" : ""))'), '| boutons', b(page))
    orav = page.evaluate('AG.etat.or')
    for t in ['Recevoir', 'Récupérer', 'Prendre']:
        l = page.locator('button:visible', has_text=t)
        if l.count(): l.first.tap(); page.wait_for_timeout(500); print('   touché', t); break
    print('   or', orav, '→', page.evaluate('AG.etat.or'))
    # repos : dormir 1 h, avancer l'horloge, se réveiller au toucher
    page.evaluate("AG.perso().energie = 20; AG.sauver(); AG.aller('repos', null, {racine: true})"); page.wait_for_timeout(400)
    print('repos, boutons :', b(page))
    l = page.locator('button:visible', has_text='Dormir'); l.first.tap(); page.wait_for_timeout(600)
    print('   dort', page.evaluate('AG.regles.dort(AG.perso())'), '| boutons', b(page))
    if not page.evaluate('AG.regles.dort(AG.perso())'):
        l = page.locator('button:visible', has_text='Dormir'); l.last.tap(); page.wait_for_timeout(600); print('   2e appui → dort', page.evaluate('AG.regles.dort(AG.perso())'), b(page))
    page.evaluate("(() => { const d = Date.now; Date.now = () => d() + 9 * 3600000; })()"); page.wait_for_timeout(1500)
    page.evaluate("AG.aller('chambre', null, {racine: true})"); page.wait_for_timeout(1200); page.screenshot(path=os.path.join(ICI, 'v_reveil.png'))
    print('   après 9 h, chambre :', b(page), '| énergie', page.evaluate('AG.perso().energie'), '| dort', page.evaluate('AG.regles.dort(AG.perso())'))
    for t in ['réveill', 'Réveill', 'lever', 'Lever']:
        l = page.locator('button:visible', has_text=t)
        if l.count(): l.first.tap(); page.wait_for_timeout(700); print('   touché', t); break
    print('   énergie', page.evaluate('AG.perso().energie'), '| dort', page.evaluate('AG.regles.dort(AG.perso())'), '| bonus', page.evaluate('JSON.stringify(AG.perso().bonusRepos)')[:120], '| boutons', b(page)[:6])
    # guilde : boss et guerre au toucher
    page.evaluate("document.querySelectorAll('.voile').forEach(v => v.remove()); AG.STATS.forEach(s => AG.perso().stats[s] = 30); AG.perso().energie = 100; AG.sauver(); AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(400)
    l = page.locator('button:visible', has_text='Rejoindre'); l.first.tap(); page.wait_for_timeout(700); print('guilde, boutons :', b(page)[:14])
    print('erreurs', err); nav.close()
