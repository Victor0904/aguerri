"""Outils de la seconde passe d'interface (mesures avant/après). AG_DIST=<dossier dist> pour mesurer une autre version."""
import os, sys, json
import importlib.util
_sp = importlib.util.spec_from_file_location('finlib', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'finition', 'lib.py'))
_fl = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(_fl)
globals().update({k: v for k, v in vars(_fl).items() if not k.startswith('__')})   # ouvrir, CREER, RANG_S, aller, ouvrir_tout, TAILLES, sync_playwright
ICI2 = os.path.dirname(os.path.abspath(__file__)); CAP2 = os.path.join(ICI2, 'captures'); os.makedirs(CAP2, exist_ok=True)
def cap(page, nom): page.screenshot(path=os.path.join(CAP2, nom + '.png'))
def hauteur(page): return page.evaluate("()=>{const v=document.getElementById('vue');return v.scrollHeight}")
def preparer(page, etat):
    page.wait_for_selector('text=Créer mon personnage', timeout=15000); page.wait_for_timeout(300)
    page.evaluate(CREER); page.wait_for_timeout(500)
    if etat == 'rangS':
        page.evaluate(RANG_S); page.evaluate("AG.aller('guilde',null,{racine:true})"); page.wait_for_timeout(600)
        l = page.locator('button:visible', has_text='Rejoindre')
        if l.count(): l.first.tap(); page.wait_for_timeout(900)
def onglet(page, texte):
    page.evaluate("(t)=>{const b=[...document.querySelectorAll('#vue .onglets button')].find(b=>b.innerText.trim()===t); b&&b.click();}", texte); page.wait_for_timeout(500)
