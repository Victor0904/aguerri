"""Contraste rail / fond / remplissage des jauges : python3 tests/passe3/rail.py   (écrans de la chambre, profil, entraînement, objectifs, analyse)"""
import os, sys, io
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'passe2'))
from lib import *
from PIL import Image
def lum(c):
    f = lambda v: (v/255/12.92) if v/255 <= .03928 else ((v/255+.055)/1.055)**2.4
    return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2])
def cr(a, b):
    la, lb = lum(a), lum(b); la, lb = max(la, lb), min(la, lb); return (la+.05)/(lb+.05)
with sync_playwright() as pw:
    nav, page, err = ouvrir(pw, 390, 844); preparer(page, 'rangS')
    pire = {}
    for ecr in ['chambre', 'profil', 'entrainement', 'objectifs', 'tour', 'guilde']:
        aller(page, ecr)
        page.evaluate("document.getElementById('vue').scrollTop=0")
        for passe in range(3):
            js = page.evaluate("""()=>[...document.querySelectorAll('.jauge')].map(j=>{const r=j.getBoundingClientRect(),i=j.querySelector('i'),q=i.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,fw:q.width,vis:r.top>0&&r.bottom<innerHeight&&r.width>0,cls:j.className}})""")
            img = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
            for j in js:
                if not j['vis'] or j['fw'] > j['w']-12 : continue
                cy = int(j['y']+j['h']/2); rail = img.getpixel((int(j['x']+j['w']-6), cy)); rem = img.getpixel((int(j['x']+max(4, j['fw']-6)), cy))
                bg = [img.getpixel((int(j['x']+j['w']/2), int(j['y']-5))), img.getpixel((int(j['x']+j['w']/2), int(j['y']+j['h']+5)))]
                b = min(bg, key=lambda c: cr(rail, c))
                print(ecr, j['cls'], 'rail', rail, 'fond', b, 'rail/fond %.2f' % cr(rail, b), 'rail/remplissage %.2f' % cr(rail, rem))
            page.evaluate("document.getElementById('vue').scrollBy(0,600)"); page.wait_for_timeout(200)
    nav.close()
