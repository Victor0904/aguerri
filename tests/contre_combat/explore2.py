import sys; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw)
    creer(page, cls='guerrier')
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); AG.STATS.forEach(s => p.stats[s] = 60); p.energie = 100; p.rang = 2; AG.sauver(); }""")
    for ecr in ['arene', 'guilde', 'competences']:
        page.evaluate("(e) => window.AG.aller(e, null, {racine: true})", ecr); page.wait_for_timeout(900)
        print(ecr, page.evaluate("() => Array.from(document.querySelectorAll('button')).map(b => b.textContent.trim().slice(0,30)).filter(Boolean).join(' | ')"))
        snap(page, 'ex_' + ecr)
    print(page.evaluate("""() => { const AG = window.AG, p = AG.perso(); return JSON.stringify({ arene: p.arene, guilde: AG.etat.guilde, obj: p.obj, quetes: p.quetes, att: AG.social.attaquesRestantes(p, AG.social.adversaires(p,0)[0]), advs: AG.social.adversaires(p,0).length }); }"""))
    nav.close()
