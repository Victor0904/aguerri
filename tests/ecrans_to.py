"""Essai des écrans tour et équipement : python3 tests/ecrans_to.py
Crée un personnage (neuf, avancé de rang 4 avec 40 objets, puis avec une sauvegarde d'anciens objets de tests/anciens_objets.json), parcourt les onglets, équipe, vend, forge, achète, ouvre la tour, lance un combat."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fumee
from fumee import creer, CAP
from playwright.sync_api import sync_playwright

def ouvrir(pw, h=844, w=390):
    nav = pw.chromium.launch(channel='chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
    ctx = nav.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1.5, has_touch=True, is_mobile=True)
    page = ctx.new_page(); err = []
    page.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: err.append('EXCEPTION ' + str(e)))
    page.goto('file://' + os.path.join(fumee.RACINE, 'dist', 'index.html'))
    return nav, page, err

def snap(page, nom, h):
    page.wait_for_timeout(350); page.screenshot(path=os.path.join(CAP, 'to_%s_%d.png' % (nom, h)))

def cliquer(page, texte, **kw):
    page.locator('text=' + texte).first.tap(**kw)

def parcours(pw, h, mode, w=390):
    avance = mode != 'neuf'
    ancien = mode == 'ancien'
    nav, page, err = ouvrir(pw, h=h, w=w)
    creer(page)
    anciens = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'anciens_objets.json'), encoding='utf-8'))
    page.evaluate("""([mode, anciens]) => {
      const AG = window.AG, p = AG.perso(), O = AG.objets;
      if (mode === 'av') { p.rang = 4; p.tour.max = 47; p.energie = 100; AG.etat.or = 250000;
        Object.assign(p.stats, { force: 150, endurance: 140, precision: 110, reflexes: 90, intelligence: 60, memoire: 60 });
        for (let i = 0; i < 40; i++) AG.etat.coffre.push(O.generer({ niv: 1 + (i * 7) % 52, qualite: i % 5, graine: 500 + i }));
        for (const s of O.SLOTS.slice(0, 5)) { const o = O.generer({ niv: 33, qualite: 2 + (s.length % 3), slot: s, graine: 900 + s.length }); o.forge = 2; p.equip[s] = o; }
        // un objet porté dont le prérequis n'est plus rempli (changement de règle) : il doit rester porté
        p.equip.anneau = O.generer({ niv: 52, qualite: 4, slot: 'anneau', graine: 31 });
      } else if (mode === 'ancien') { p.rang = 4; p.tour.max = 47; p.energie = 100; AG.etat.or = 250000;
        Object.assign(p.stats, { force: 150, endurance: 140, precision: 110, reflexes: 90, intelligence: 60, memoire: 60 });
        anciens.forEach((o, i) => { if (i < 4 && o.rang <= 4) p.equip[o.slot] = o; else AG.etat.coffre.push(o); });
      } else { AG.etat.or = 500; }
      AG.sauver();
    }""", [mode, anciens])
    if ancien:   # recharge : AG.normaliser complète les anciens objets au chargement
        page.reload(); page.wait_for_function('window.AG && window.AG.etat && window.AG.perso && window.AG.perso()', timeout=15000)
        bad = page.evaluate("() => { const O = window.AG.objets, l = window.AG.etat.coffre.concat(Object.values(window.AG.perso().equip).filter(Boolean)); return l.filter(o => !(o.type && o.niv >= 1 && o.requis && o.plage && typeof o.tirage === 'number')).length + ' incomplets sur ' + l.length; }")
        print(mode, h, 'anciens objets après rechargement :', bad)
    tag = {'neuf': 'neuf', 'av': 'av', 'ancien': 'anc'}[mode]
    # --- équipement
    page.evaluate("window.AG.aller('equipement', null, {racine: true})"); snap(page, tag + '_porte', h)
    page.evaluate("document.getElementById('vue').scrollTop = 600"); snap(page, tag + '_porte_bas', h)
    page.evaluate("document.getElementById('vue').scrollTop = 0")
    cliquer(page, 'Arme'); snap(page, tag + '_feuille_slot', h)
    page.keyboard.press('Escape'); page.locator('.voile').first.click(position={'x': 5, 'y': 5}) if page.locator('.voile').count() else None
    for onglet in ['Coffre', 'Forge', 'Boutique']:
        page.locator('.onglets button', has_text=onglet).tap(); snap(page, tag + '_' + onglet.lower(), h)
        page.evaluate("document.getElementById('vue').scrollTop = 700"); snap(page, tag + '_' + onglet.lower() + '_bas', h)
        page.evaluate("document.getElementById('vue').scrollTop = 0")
    if avance:
        # règle : un objet aux prérequis non remplis ne peut pas être équipé ; un objet porté dont le prérequis manque reste porté
        verdict = page.evaluate("""() => { const AG = window.AG, p = AG.perso(), O = AG.objets, R = AG.regles;
          const trop = O.generer({ niv: 45, qualite: 4, slot: 'gants', graine: 4242 }); trop.requis = { memoire: 999 }; AG.etat.coffre.push(trop);
          const avant = AG.etat.coffre.length, ok = R.equiper(p, trop);
          const bon = O.generer({ niv: 45, qualite: 3, slot: 'gants', graine: 4243 }); bon.requis = { force: 10 }; AG.etat.coffre.push(bon);
          const ok2 = R.equiper(p, bon); AG.etat.coffre.splice(AG.etat.coffre.indexOf(trop), 1);
          return JSON.stringify({ refuse: ok === false, reste: AG.etat.coffre.indexOf(trop) < 0 && avant > 0, accepte: ok2 === true, porteToujours: !!p.equip.anneau && !O.peutPorter(p.equip.anneau, p).ok }); }""")
        print(mode, h, 'règle d\'équipement', verdict)
        # boutique : acheter
        page.locator('button', has_text='Acheter').first.tap(); page.wait_for_timeout(300)
        # forge
        page.locator('.onglets button', has_text='Forge').tap(); page.locator('button', has_text='Forger').first.tap(); snap(page, tag + '_forge_apres', h)
        # coffre : détail, équiper, vendre épique
        page.locator('.onglets button', has_text='Coffre').tap()
        page.locator('.ob-ligne').first.tap(); snap(page, tag + '_detail_coffre', h)
        page.locator('.voile button', has_text='Vendre').first.tap(); snap(page, tag + '_confirmation', h)
        page.locator('.voile button', has_text='Vendre').last.tap(); page.wait_for_timeout(300)
        # tri du coffre, puis cherche un objet équipable (le bouton Équiper est désactivé quand un prérequis manque) et capture un cas bloqué
        page.evaluate("document.querySelectorAll('.sec-tete[aria-expanded=false]').forEach(b=>b.click())"); page.wait_for_timeout(200)   # filtres du coffre repliés par défaut
        for tri in ('Niveau', 'Tirage', 'Valeur', 'Qualité'):
            page.locator('.ob-tris button', has_text=tri).tap(); page.wait_for_timeout(150)
            if tri == 'Valeur': snap(page, tag + '_coffre_valeur', h)
        bloque = False; fait = False
        for i in range(0, 30):
            page.locator('.ob-ligne').nth(i).tap(); page.wait_for_timeout(200)
            bt = page.locator('.voile button', has_text='Équiper').first
            if bt.count() and not bt.is_enabled() and not bloque:
                snap(page, tag + '_detail_bloque', h); bloque = True; print(tag, h, 'Équiper désactivé :', page.locator('.ob-raison').first.inner_text())
            if bt.count() and bt.is_enabled():
                snap(page, tag + '_detail_equipable', h); bt.tap(); page.wait_for_timeout(300); fait = True; break
            page.keyboard.press('Escape'); page.wait_for_timeout(100)
            if page.locator('.voile').count(): page.locator('.voile').first.click(position={'x': 5, 'y': 5}); page.wait_for_timeout(150)
        print(tag, h, 'objet équipé :', fait, ', cas bloqué vu :', bloque)
        page.locator('.onglets button', has_text='Porté').tap(); snap(page, tag + '_porte_apres', h)
    # --- tour
    page.evaluate("window.AG.aller('tour', null, {racine: true})"); snap(page, tag + '_tour', h)
    page.evaluate("document.getElementById('vue').scrollTop = 900"); snap(page, tag + '_tour_bas', h)
    page.evaluate("document.getElementById('vue').scrollTop = 0")
    if avance:
        page.locator('.tr-fait').first.tap(); snap(page, tag + '_tour_choix', h)
        page.locator('.tr-toi').tap()
    page.locator('button', has_text='Combattre').first.tap(); snap(page, tag + '_combat', h)
    if page.locator('.voile button', has_text='Retour à la tour').count(): page.locator('.voile button', has_text='Retour à la tour').tap(); snap(page, tag + '_retour', h)
    print(tag, h, 'erreurs', [x for x in err if 'favicon' not in x and 'ERR_' not in x])
    nav.close()

with sync_playwright() as pw:
    for (w, h) in ((390, 844), (360, 640)):
        for mode in ('neuf', 'av', 'ancien'):
            parcours(pw, h, mode, w)
