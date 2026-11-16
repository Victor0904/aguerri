import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from fumee import ouvrir, creer, CAP
def cap(page, n): page.screenshot(path=os.path.join(CAP, 'im_%s.png' % n))
def t(page, texte, attente=500):
    loc = page.locator('button:visible', has_text=texte)
    if not loc.count(): print('   !! introuvable :', texte); return False
    loc.first.tap(); page.wait_for_timeout(attente); return True
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw); rate = []
    page.on('requestfailed', lambda r: rate.append(r.url[-40:]))
    page.on('response', lambda r: rate.append(str(r.status) + ' ' + r.url[-40:]) if r.status >= 400 else None)
    creer(page)
    page.evaluate("""() => { const p = AG.perso(); AG.STATS.forEach(s => p.stats[s] = 120); p.rang = 4; p.tour.max = 9; AG.etat.or = 90000;
      const types = ['hache','arc','grimoire','luth','couronne','robe','gantelets','sabots','bague','torque','heaume','rapiere','orbe','manteau','bracelets','sandales','chevaliere','relique','fleau','capuche'];
      types.forEach((ty, i) => AG.etat.coffre.push(AG.objets.generer({niv: 45, qualite: i % 5, graine: 500 + i, type: ty})));
      AG.sauver(); AG.aller('equipement', {onglet: 'coffre'}, {racine: true}); }""")
    page.wait_for_timeout(600); cap(page, 'coffre')
    page.locator('.ob-tuile').first.tap(); page.wait_for_timeout(400); cap(page, 'fiche')
    page.evaluate("document.querySelectorAll('.voile').forEach(v => v.remove()); const p = AG.perso(); ['arme','casque','armure','gants','bottes','anneau','amulette'].forEach(s => { const o = AG.etat.coffre.find(x => x.slot === s && AG.objets.peutPorter(x, p).ok); if (o) AG.regles.equiper(p, o); }); AG.aller('equipement', {onglet: 'porte'}, {racine: true})")
    page.wait_for_timeout(500); cap(page, 'porte')
    page.evaluate("AG.aller('profil', null, {racine: true})"); page.wait_for_timeout(400)
    page.evaluate("document.querySelector('.pf-eq').scrollIntoView({block: 'center'})"); page.wait_for_timeout(300); cap(page, 'profil_equip')
    page.evaluate("AG.aller('encheres', null, {racine: true})"); page.wait_for_timeout(600); cap(page, 'encheres')
    page.evaluate("AG.aller('tour', null, {racine: true})"); page.wait_for_timeout(500); cap(page, 'tour')
    t(page, 'Combattre', 2600); cap(page, 'combat_boss10'); t(page, 'Passer', 1000); cap(page, 'combat_boss10_fin')
    for n in [1, 20, 31, 50, 60, 100]:
        page.evaluate("""(n) => { document.querySelectorAll('.voile').forEach(v => v.remove()); const p = AG.perso(), e = AG.tour.etage(n);
          AG.combatUI.jouer({titre: 'Tour, étage ' + n, a: AG.regles.combattant(p), b: e.combattant, spriteA: AG.sprite(p), spriteB: e.sprite, teinteB: e.teinte, decor: 'combat', surFin: () => ({lignes: null, actions: null})}); }""", n)
        page.wait_for_timeout(2600); cap(page, 'combat_%d' % n)
    page.evaluate("AG.aller('competences', null, {racine: true})"); page.wait_for_timeout(400); t(page, 'Essayer sur le mannequin', 2600); cap(page, 'mannequin')
    page.evaluate("AG.aller('guilde', null, {racine: true})"); page.wait_for_timeout(400); t(page, 'Rejoindre', 700); cap(page, 'guilde')
    manque = page.evaluate("""async () => { const out = []; const noms = []; for (let n = 1; n <= 100; n++) { const e = AG.tour.etage(n); noms.push(e.sprite); }
      for (const s of [...new Set(noms)].concat(['e_mannequin','e_reinecendres','e_taureaufer','e_roipillards'])) for (const u of [AG.img.corps(s), AG.img.tete(s)]) await new Promise(r => { const i = new Image(); i.onload = r; i.onerror = () => { out.push(u); r(); }; i.src = u; });
      for (const ty of Object.keys(AG.objets.TYPES)) { const u = AG.objets.image({type: ty, slot: AG.objets.TYPES[ty].slot}); await new Promise(r => { const i = new Image(); i.onload = r; i.onerror = () => { out.push(ty + ':' + u); r(); }; i.src = u; }); }
      return out; }""")
    print('images manquantes :', manque); print('requêtes en échec :', rate[:6]); print('erreurs', err); nav.close()
