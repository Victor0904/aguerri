"""B2 : deux click() dans la même tâche JavaScript sur chaque bouton qui lance un combat ou qui paie : une seule action doit partir.
On compte les appels aux fonctions d'effet (combat lancé, achat, forge, enchère…) avant/après."""
from lib import *
COMPTEURS = """() => { window.__n = {}; const w = (o, nom, cle) => { const f = o[nom]; if (!f || f.__w) return; const g = function () { window.__n[cle] = (window.__n[cle] || 0) + 1; return f.apply(this, arguments); }; g.__w = 1; o[nom] = g; };
  const R = AG.regles, E = AG.encheres;
  w(AG.combatUI, 'jouer', 'combat');
  ['acheter', 'relancer', 'forger', 'acheterMystere', 'relancerBoutique'].forEach(n => w(R, n, 'R.' + n));
  ['encherir', 'acheterMaintenant', 'mettreEnVente', 'recuperer'].forEach(n => w(E, n, 'E.' + n)); }"""
DOUBLE = """([sel, re, dansModale]) => { const rx = new RegExp(re);
  const rac = dansModale ? document.querySelectorAll('.voile button') : document.querySelectorAll('#vue button, .nav button');
  const b = [...rac].find(b => rx.test(b.innerText.trim()) && (!b.disabled || /récupérer/.test(b.innerText)));
  if (b) b.disabled = false;
  if (!b) return 'absent'; window.__n = {}; b.click(); b.click(); return JSON.stringify(window.__n); }"""
def ferme(page): page.evaluate(NETTOYER); page.evaluate("()=>{ for (const v of document.querySelectorAll('.cb-voile,.cb')) v.remove(); }")
SCEN = [
  ('tour : Combattre', 'tour', None, '^Combattre', False, 'combat'),
  ('arène : Attaquer', 'arene', None, '^Attaquer', False, 'combat'),
  ('boutique : Renouveler', 'equipement', {'onglet': 'boutique'}, '^Renouveler', False, 'R.relancerBoutique'),
  ('boutique : Acheter (ligne)', 'equipement', {'onglet': 'boutique'}, '^Acheter', False, 'R.acheter'),
  ('mystère : Acheter', 'equipement', {'onglet': 'mystere'}, '^Acheter', False, 'R.acheterMystere'),
  ('forge : Forger', 'equipement', {'onglet': 'forge'}, '^Forger', False, 'R.forger'),
  ('enchères : Tout récupérer', 'encheres', {'onglet': 'boite'}, '^Tout récupérer', False, 'E.recuperer'),
  ('guilde : Attaquer le boss', 'guilde', None, '^Attaquer le boss', False, 'combat'),
]
ok = True
with sync_playwright() as pw:
    for t in ['390', '360']:
        w, h = TAILLES[t]
        nav, page, err = ouvrir(pw, w, h); preparer(page, 'rangS')
        for nom, ecran, prm, re_, mod, cle in SCEN:
            page.evaluate(COMPTEURS); page.evaluate("()=>{AG.etat.or=250000; AG.perso().energie=100; AG.ui._verrou=null;}")
            ferme(page); aller(page, ecran, prm)
            if ecran == 'equipement' and prm and prm.get('onglet') == 'forge':
                page.evaluate("()=>{const p=AG.perso(); const o=p.equip[AG.objets.SLOTS[0]]; if(o) AG.etat.forge=o; }")
            r = page.evaluate(DOUBLE, ['', re_, mod]); page.wait_for_timeout(300)
            n = 0
            if r not in ('absent',): n = json.loads(r).get(cle, 0)
            etat = 'OK' if (r != 'absent' and n <= 1) else ('absent' if r == 'absent' else 'ÉCHEC')
            if etat == 'ÉCHEC': ok = False
            print(t, nom, r, etat)
        print(t, 'erreurs console :', [e[:100] for e in err][:3])
        nav.close()
print('RÉSULTAT', 'OK' if ok else 'ÉCHEC')
