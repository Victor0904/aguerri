"""Q5 : « valeur estimée » des cartes de compétence : affichée (une graine) contre moyenne sur 100 graines. python3 q5_valeurs.py classe"""
import sys, re; sys.path.insert(0, '/home/claude/aguerri/jeu/tests/contre_combat')
from ui import *
CLS = sys.argv[1] if len(sys.argv) > 1 else 'mage'
REEL = """(n) => { const AG = window.AG, p = AG.perso(), R = AG.regles, cb = R.combattant(p, { usage: 'aucun' }); const X = AG.competences.liste; const out = {};
  const sp = () => { const m = AG.tour.mannequin(); let t = 0, k = 0; for (const s in cb.stats) { t += cb.stats[s]; k++; } AG.STATS.forEach(s => m.stats[s] = t / k); m.mods = { pv: 80, degats: 1 }; return m; };
  AG.competences.deClasse(p.cls).forEach(def => {
    let poseur = null; if (def.consomme) for (const k in X) if (X[k].cls === def.cls && X[k].pose === def.consomme) { poseur = X[k]; break; }
    const jouer = (ids, seed) => { const a = Object.assign({}, cb, { competences: ids.map((id, i) => ({ id, niv: 1, mode: 'auto', prio: i + 1 })) }); const r = AG.combat.simuler(a, sp(), seed, { sansJournal: false }); let c = 0; r.evts.forEach(e => { if (e.src === 'a' && e.type === 'competence' && e.comp === def.id) c++; }); return { deg: r.a.degats, n: c }; };
    const vals = [];
    for (let s = 0; s < n; s++) { const sans = jouer(poseur ? [poseur.id] : [], 777 + s * 31), avec = jouer(poseur ? [poseur.id, def.id] : [def.id], 777 + s * 31); if (avec.n > 0) vals.push((avec.deg - sans.deg) / avec.n); }
    const m = vals.reduce((a, b) => a + b, 0) / (vals.length || 1), sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) * (b - m), 0) / (vals.length || 1));
    const un = jouer(poseur ? [poseur.id] : [], 777), un2 = jouer(poseur ? [poseur.id, def.id] : [def.id], 777);
    out[def.nom] = { moy: m, sd: sd, une: un2.n ? (un2.deg - un.deg) / un2.n : null, n: vals.length };
  }); return out; }"""
with sync_playwright() as pw:
    nav, ctx, page, err = ouvrir(pw, scale=1)
    creer(page, cls=CLS)
    page.evaluate("""() => { const AG = window.AG, p = AG.perso(); p.rang = 4; p.tour.max = 95; AG.STATS.forEach(s => p.stats[s] = 150); AG.etat.or = 99999; Object.keys(AG.competences.liste).forEach(id => { p.comps.niv[id] = 1; }); AG.sauver(); }""")
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(900)
    page.evaluate("() => window.AG.aller('competences')"); page.wait_for_timeout(600)
    page.evaluate("() => { const t = Array.from(document.querySelectorAll('button')).find(b => /Compétences à débloquer/.test(b.textContent) && b.getAttribute('aria-expanded') === 'false'); if (t) t.click(); }")
    disp = page.evaluate("() => Array.from(document.querySelectorAll('.cp-carte')).map(c => ({ nom: (c.querySelector('h3, .cp-nom, b') || {}).textContent, est: (c.querySelector('.cp-est') || {}).textContent || null }))")
    print('cartes avec valeur :', len([d for d in disp if d['est']]), '/', len(disp))
    reel = page.evaluate(REEL, 60)
    json.dump({'disp': disp, 'reel': reel}, open(os.path.join(ICI, 'data', 'valeurs_%s.json' % CLS), 'w'))
    for d in disp:
        nom = (d['nom'] or '').strip(); r = reel.get(nom)
        if not d['est']: continue
        m = re.search(r'([−-]?[\d  ]+) dégâts de plus', d['est'] or ''); aff = int(re.sub(r'[^\d−-]', '', m.group(1)).replace('−', '-')) if m else None
        print('%-22s affiché %8s | moyenne 60 graines %9s (écart-type %7s) | une graine %9s | %s' % (nom[:22], aff, round(r['moy']) if r else None, round(r['sd']) if r else None, round(r['une']) if r and r['une'] is not None else None, (d['est'] or '')[:70]))
    print('erreurs', utiles(err)); nav.close()
