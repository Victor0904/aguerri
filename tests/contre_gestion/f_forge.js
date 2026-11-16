/* Démantèlement + forge + relance : rentabilité, boucles, objet parfait. */
'use strict'; var L = require('./charge.js'), AG = L.AG, O = AG.objets, U = AG.util;
var QN = ['Commun', 'Rare', 'Épique', 'Légendaire', 'Mythique'];
function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor((a.length - 1) / 2)]; }
function moy(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
function fmt(x) { return Math.round(x).toLocaleString('fr-FR'); }
[10, 40, 70].forEach(function (niv) {
  console.log('\n=== Objets de niveau ' + niv + ' (rang d\'objet ' + AG.RANGS[O.rangDeNiv ? O.rangDeNiv(niv) : 0] + ')');
  console.log('qualité | valeur moy. | prix vente PNJ | fragments au démantèlement | forge 0→5 : or | fragments | (objets démantelés de même qualité pour la forge complète) | relance 1 : or');
  for (var q = 0; q < 5; q++) {
    var os = []; for (var i = 0; i < 60; i++) os.push(O.generer({ niv: niv, qualite: q, graine: 1000 * q + i }));
    var val = moy(os.map(O.valeur)), pv = moy(os.map(O.prixVente)), fr = moy(os.map(O.fragmentsDe));
    var orF = 0, frF = 0; os.forEach(function (o) { var c = JSON.parse(JSON.stringify(o)); for (var k = 0; k < 5; k++) { orF += O.coutForge(c) / os.length; frF += O.fragmentsForge(c) / os.length; O.forger(c); } });
    console.log(QN[q] + ' | ' + fmt(val) + ' | ' + fmt(pv) + ' | ' + fr.toFixed(1) + ' | ' + fmt(orF) + ' | ' + fmt(frF) + ' | ' + (frF / fr).toFixed(2) + ' | ' + fmt(moy(os.map(function (o) { return O.coutRelance(o); }))));
  }
});
console.log('\n=== Relance du tirage : objets Épiques niveau 40, 400 objets ; relances successives (garde le meilleur)');
function relances(q, niv, N) {
  var res = [], cout = [];
  for (var i = 0; i < N; i++) { var o = O.generer({ niv: niv, qualite: q, graine: 777 + i * 13 }), c = 0, tr = [o.tirage], v0 = O.valeur(o), P = o.prix; for (var k = 0; k < 12; k++) { c += O.coutRelance(o); O.relancer(o); tr.push(o.tirage); } res.push({ tr: tr, c: 0, v0: v0, v1: O.valeur(o), P: P, o: o }); }
  return res;
}
[2, 4].forEach(function (q) {
  var R = relances(q, 40, 400), P = med(R.map(function (r) { return r.P; }));
  console.log('\nQualité ' + QN[q] + ' : prix médian ' + fmt(P));
  [0, 1, 2, 3, 5, 8, 12].forEach(function (k) {
    var o0 = O.generer({ niv: 40, qualite: q, graine: 1 }), cum = 0; for (var j = 0; j < k; j++) cum += O.coutRelance({ id: o0.id, prix: o0.prix, niv: o0.niv, qualite: o0.qualite, slot: o0.slot, tirage: o0.tirage, relances: j, bonus: o0.bonus, plage: o0.plage, effets: o0.effets, type: o0.type, rang: o0.rang, forge: 0, requis: o0.requis });
    var tr = R.map(function (r) { return r.tr[k]; });
    console.log(k + ' relances : tirage médian ' + med(tr) + ', moyen ' + moy(tr).toFixed(1) + ', P(>=80) ' + Math.round(100 * tr.filter(function (x) { return x >= 80; }).length / tr.length) + ' %, P(>=90) ' + Math.round(100 * tr.filter(function (x) { return x >= 90; }).length / tr.length) + ' %, P(=100) ' + Math.round(100 * tr.filter(function (x) { return x >= 99.5; }).length / tr.length) + ' % ; coût cumulé ≈ ' + (cum / P).toFixed(1) + ' × le prix de l\'objet');
  });
  // gain de valeur moyen par relance vs coût
  var dv = moy(R.map(function (r) { return r.v1 - r.v0; })); console.log('valeur marchande gagnée après 12 relances : +' + fmt(dv) + ' (médiane de valeur ' + fmt(med(R.map(function (r) { return r.v0; }))) + ')');
});
console.log('\n=== Boucle "relancer puis revendre" : un objet Épique niv 40 acheté neuf à la boutique puis relancé n fois puis vendu aux enchères (0,70 V) ou au PNJ');
var R2 = relances(2, 40, 400);
[0, 1, 2, 3, 5].forEach(function (k) {
  var net = [], pnj = [];
  R2.forEach(function (r0, i) {
    var o = O.generer({ niv: 40, qualite: 2, graine: 777 + i * 13 }), cout = 0, prixAchat = o.prix; for (var j = 0; j < k; j++) { cout += O.coutRelance(o); O.relancer(o); }
    net.push(0.70 * O.valeur(o) - prixAchat - cout); pnj.push(O.prixVente(o) - prixAchat - cout);
  });
  console.log(k + ' relances : résultat moyen par objet (enchères à 0,70 V) ' + fmt(moy(net)) + ' or ; PNJ ' + fmt(moy(pnj)) + ' or');
});
console.log('\n=== Boucle "forger puis revendre" (60 % de la dépense de forge dans la valeur, 15 % au PNJ) : bilan par objet Épique niv 40, forge 0→5');
var os = []; for (var i = 0; i < 100; i++) os.push(O.generer({ niv: 40, qualite: 2, graine: 31 + i }));
var bl = os.map(function (o) { var c = 0, fr = 0, v0 = O.valeur(o); for (var k = 0; k < 5; k++) { c += O.coutForge(o); fr += O.fragmentsForge(o); O.forger(o); } return { c: c, fr: fr, dv: O.valeur(o) - v0, pv: O.prixVente(o) }; });
console.log('dépense or ' + fmt(moy(bl.map(function (b) { return b.c; }))) + ', fragments ' + fmt(moy(bl.map(function (b) { return b.fr; }))) + ', valeur marchande gagnée ' + fmt(moy(bl.map(function (b) { return b.dv; }))) + ' (soit ' + Math.round(100 * moy(bl.map(function (b) { return b.dv / b.c; }))) + ' % de l\'or) → revente à 0,7 V récupère ' + Math.round(70 * moy(bl.map(function (b) { return b.dv / b.c; }))) + ' % de l\'or investi');
console.log('\n=== Coût en or des fragments si on les achète : boutique de niveau 40, objet Commun acheté puis démantelé');
var cm = []; for (i = 0; i < 100; i++) { var o = O.generer({ niv: 40, qualite: 0, graine: 5000 + i }); cm.push({ p: o.prix, f: O.fragmentsDe(o) }); }
console.log('Commun niv 40 : prix ' + fmt(moy(cm.map(function (c) { return c.p; }))) + ' → ' + moy(cm.map(function (c) { return c.f; })).toFixed(1) + ' fragments, soit ' + fmt(moy(cm.map(function (c) { return c.p / c.f; }))) + ' or par fragment (si acheté) ; la forge complète d\'un Épique demande ' + fmt(moy(bl.map(function (b) { return b.fr; }))) + ' fragments ≈ ' + fmt(moy(bl.map(function (b) { return b.fr; })) * moy(cm.map(function (c) { return c.p / c.f; }))) + ' or de communs achetés (+ ' + fmt(moy(bl.map(function (b) { return b.c; }))) + ' or de forge)');
var ep = []; for (i = 0; i < 100; i++) { o = O.generer({ niv: 40, qualite: 2, graine: 6000 + i }); ep.push({ p: o.prix, f: O.fragmentsDe(o) }); }
console.log('Épique niv 40 démantelé : prix ' + fmt(moy(ep.map(function (c) { return c.p; }))) + ' → ' + moy(ep.map(function (c) { return c.f; })).toFixed(1) + ' fragments (' + fmt(moy(ep.map(function (c) { return c.p / c.f; }))) + ' or par fragment), contre ' + fmt(moy(ep.map(function (c) { return O.prixVente(O.generer({ niv: 40, qualite: 2, graine: 6000 }));}))) + ' or de revente au PNJ');
console.log('Fragments d\'un objet de niveau 5 vs niveau 70 (fongibilité) : Commun niv 5 = ' + O.fragmentsDe(O.generer({ niv: 5, qualite: 0, graine: 1 })) + ', Commun niv 70 = ' + O.fragmentsDe(O.generer({ niv: 70, qualite: 0, graine: 1 })) + ', Mythique niv 70 = ' + O.fragmentsDe(O.generer({ niv: 70, qualite: 4, graine: 1 })) + ' ; forge niveau 1 d\'un Épique niv 70 : ' + O.fragmentsForge(O.generer({ niv: 70, qualite: 2, graine: 1 })));
