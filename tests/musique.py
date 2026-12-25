"""Musique : python3 tests/musique.py [dossier où écrire les .wav]   (node outils/construire.js d'abord)
Niveau de chaque pièce (rendu hors ligne), pièce demandée par écran, silence pendant les mini-jeux, réglages."""
import os, sys, base64, wave
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ICI, 'finition'))
SORTIE = sys.argv[1] if len(sys.argv) > 1 else None; sys.argv = ['x']
import lib
from playwright.sync_api import sync_playwright
echecs = 0
def ok(nom, cond, detail=''):
    global echecs
    if not cond: echecs += 1
    print(('ok     ' if cond else 'ÉCHEC  ') + nom + ('' if cond else '  ' + str(detail)))
MESURE = """async (nom) => { const b = await AG.musique.rendre(nom, 26), d = b.getChannelData(0); let s = 0, p = 0; const w = Math.floor(d.length/52), bas = [];
  for (let i=0;i<d.length;i++){ s += d[i]*d[i]; p = Math.max(p, Math.abs(d[i])); } for (let k=2;k<50;k++){ let t=0; for(let i=k*w;i<(k+1)*w;i++) t += d[i]*d[i]; bas.push(Math.sqrt(t/w)); }
  const o = new Int16Array(d.length); for (let i=0;i<d.length;i++) o[i] = Math.max(-1, Math.min(1, d[i]*2)) * 32767; let c=''; const u = new Uint8Array(o.buffer); for (let i=0;i<u.length;i+=32768) c += String.fromCharCode.apply(null, u.subarray(i, i+32768));
  return { rms: 20*Math.log10(Math.sqrt(s/d.length)), pic: p, creux: 20*Math.log10(Math.min(...bas)+1e-9), son: btoa(c) }; }"""
with sync_playwright() as pw:
    nav, page, err = lib.ouvrir(pw, 390, 844)
    page.wait_for_selector('text=Créer mon personnage', timeout=15000)
    for nom in page.evaluate("()=>Object.keys(AG.musique.PIECES)"):
        P = page.evaluate("(n)=>{const P=AG.musique.PIECES[n]; return [P.notes.long, P.nb*P.mesure];}", nom); ok('%s : le chant tient juste dans ses mesures' % nom, P[0] == P[1], P)
        m = page.evaluate(MESURE, nom)
        ok('%-12s niveau %.1f dBFS, pic %.2f, creux %.0f dBFS' % (nom, m['rms'], m['pic'], m['creux']), -42 < m['rms'] < -20 and m['pic'] < 0.6 and m['creux'] > -75, m['rms'])
        if SORTIE:
            os.makedirs(SORTIE, exist_ok=True)
            with wave.open(os.path.join(SORTIE, nom + '.wav'), 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(44100); f.writeframes(base64.b64decode(m['son']))
    page.evaluate(lib.CREER); page.evaluate(lib.RANG_S); page.mouse.click(195, 500); page.wait_for_timeout(300)
    def piece(): return page.evaluate("()=>AG.musique.piece")
    for e, attendu in (('chambre', 'foyer'), ('tour', 'tour'), ('competences', 'tour'), ('profondeurs', 'profondeurs'), ('equipement', 'profondeurs'), ('guilde', 'foyer')):
        lib.aller(page, e); ok('écran %s : pièce %s' % (e, attendu), piece() == attendu, piece())
    page.evaluate("()=>AG.aller('seance',{stat:'force'})"); page.wait_for_timeout(500); ok('silence pendant un mini-jeu', piece() is None, piece())
    page.evaluate(lib.JOUER_ETAGE); page.wait_for_timeout(500); ok('la mêlée a sa musique', piece() == 'combat', piece())
    page.locator('.cb-haut button', has_text='Passer').click(); page.wait_for_timeout(400); ok('elle se tait à la fin du combat', piece() is None, piece())
    lib.aller(page, 'reglages'); page.locator('button[aria-label^="Musique"]').click(); page.wait_for_timeout(300); lib.aller(page, 'tour'); ok('la musique coupée reste coupée', piece() is None, piece())
    lib.aller(page, 'reglages'); page.locator('button[aria-label^="Musique"]').click(); page.wait_for_timeout(300)
    page.evaluate("()=>{const i=document.querySelector('input[aria-label=\"Volume, musique\"]'); i.value=20; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change'));}")
    ok('le curseur règle le volume', page.evaluate("()=>AG.etat.reglages.volMusique") == 0.2)
    if SORTIE: page.wait_for_timeout(300); page.screenshot(path=os.path.join(SORTIE, 'reglages.png'))
    e = [x for x in err if 'favicon' not in x]; ok('aucune erreur', not e, e); nav.close()
print('TOUT BON' if not echecs else 'DES ÉCHECS'); sys.exit(1 if echecs else 0)
