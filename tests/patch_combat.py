"""Branche l'analyse et les sons dans la visionneuse de combat : python3 tests/patch_combat.py <chemin de ecrans_combat.js>. Sans effet si déjà fait."""
import sys
f = sys.argv[1]; t = open(f, encoding='utf-8').read()
if 'function sonEvt(' in t: print('déjà branché'); sys.exit(0)
a = "  function preavis(V, i) {\n    var e = V.res.evts[i], v = V.vis[i], X = V.X; if (!X || !V.d) return;\n    var retard = Math.max(0, V.t - (e.t - v.lead)), c = v.att;\n"
assert a in t, 'preavis introuvable'
son = """  /** Son d'un événement : lame, enclume sur un critique, luth pour la magie et les soins. Jamais plus d'un son toutes les 90 ms. */
  function sonEvt(V, e, v, retard) {
    if (retard > 0.35 || !AG.son || !AG.son.jouer) return;
    var m = Date.now(); if (V._son && m - V._son < 90) return;
    var nom = null;
    if (v.kind === 'comp') nom = v.sk === 'soin' ? 'soin' : v.sk === 'bouclier' ? 'bouclier' : e.crit ? 'coup' : v.mag ? 'magie' : 'epee';
    else if (v.kind === 'base') nom = e.crit ? 'coup' : (v.mag ? null : 'epee');
    else if (v.kind === 'coup') nom = 'tambour';
    if (nom) { V._son = m; AG.son.jouer(nom); }
  }
"""
t = t.replace(a, son + a + "    sonEvt(V, e, v, retard);\n")
a = "        ui.bouton('Journal complet', { style: 'fer', icone: 'quetes', surClic: function () { journalComplet(V); } })));\n    d.fin.appendChild(boite);"
assert a in t, 'panneau de fin introuvable'
b = """        ui.bouton('Journal complet', { style: 'fer', icone: 'quetes', surClic: function () { journalComplet(V); } })),
      (AG.analyse && AG.analyse.ouvrir && V.o.a && V.o.b) ? ui.bouton('Analyser le combat', { style: 'fer', large: true, icone: 'competences', surClic: function () { AG.analyse.ouvrir({ resultat: V.res, a: V.o.a, b: V.o.b, titre: V.o.titre || 'Combat' }); } }) : null);
    if (!V._sonFin) { V._sonFin = true; if (AG.son && AG.son.jouer) AG.son.jouer(gagne ? 'victoire' : 'defaite'); }
    d.fin.appendChild(boite);"""
t = t.replace(a, b)
open(f, 'w', encoding='utf-8').write(t); print('branché :', f)
