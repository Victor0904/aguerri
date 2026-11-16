/* node analyse.js [murs|traj|social|or] : lit resultats/camp_*.json (ou avant_ avec AVANT=1). */
'use strict';
var fs = require('fs'), mode = process.argv[2] || 'murs', pre = process.env.PRE || (process.env.AVANT ? 'avant_' : 'camp_');
function med(a) { a = a.filter(function (x) { return x != null && !isNaN(x); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; }
var combos = [['occasionnel', 7], ['occasionnel', 11], ['regulier', 7], ['regulier', 11], ['acharne', 7], ['acharne', 11]];
function charger(c) { return JSON.parse(fs.readFileSync(__dirname + '/resultats/' + pre + c[0] + '_' + c[1] + '.json')); }
function fmt(x) { return x == null ? '-' : Math.round(x).toLocaleString('fr-FR'); }
if (mode === 'murs') {
  console.log('combo | murs>=7 j (nb de runs / N) | cause : rang (stats trop basses), épreuve (ouverte, échecs), puissance (étage ouvert mais défaites) | où (rang) | 2e mur médian');
  combos.forEach(function (c) {
    var R = charger(c), N = R.length, causes = { rang: 0, epreuve: 0, puissance: 0 }, nb = 0, long = [], tous = [];
    R.forEach(function (r) {
      var cur = 0, deb = 0, walls = [];
      r.jours.forEach(function (j, i) { if (j.prog) { if (cur) walls.push({ d: deb, n: cur }); cur = 0; } else { if (!cur) deb = i; cur++; } });
      if (cur) walls.push({ d: deb, n: cur, fin: true });
      walls.forEach(function (w) {
        tous.push(w.n);
        if (w.n < 7) return; nb++;
        var cause = { rang: 0, epreuve: 0, puissance: 0 };
        for (var k = w.d; k < w.d + w.n; k++) { var j = r.jours[k]; if (j.epreuveOuverte) cause.epreuve++; else if (j.blocage) cause.rang++; else cause.puissance++; }
        var top = Object.keys(cause).sort(function (a, b) { return cause[b] - cause[a]; })[0]; causes[top]++;
        long.push(w.n + '@J' + (w.d + 1) + '/R' + r.jours[w.d].rang + (w.fin ? '(fin)' : ''));
      });
    });
    console.log(c.join(' ') + ' | ' + nb + ' murs >=7 j dans ' + N + ' runs | ' + JSON.stringify(causes) + ' | ex : ' + long.slice(0, 8).join(' '));
  });
}
if (mode === 'traj') {
  var J = [1, 3, 7, 14, 28, 42, 60];
  combos.forEach(function (c) {
    var R = charger(c); console.log('\n' + c.join(' ') + ' (médianes sur ' + R.length + ')');
    console.log('jour | total | rang(méd) | étage | puissance | or stock | or gagné/j (moy jusqu\'à ce jour)');
    J.forEach(function (d) {
      var g = function (f) { return med(R.map(function (r) { return f(r.jours[d - 1]); })); };
      console.log([d, fmt(g(function (j) { return j.total; })), g(function (j) { return j.rang; }), g(function (j) { return j.etage; }), fmt(g(function (j) { return j.puissance; })), fmt(g(function (j) { return j.or; })), fmt(med(R.map(function (r) { var t = 0; for (var i = 0; i < d; i++) t += r.jours[i].gagne; return t / d; })))].join(' | '));
    });
  });
}
if (mode === 'social') {
  combos.forEach(function (c) {
    var R = charger(c); console.log('\n' + c.join(' '));
    [1, 5, 10, 20, 30, 45, 60].forEach(function (d) {
      var g = function (f) { return med(R.map(function (r) { return f(r.jours[d - 1]); })); };
      console.log('J' + d + ' place rang ' + g(function (j) { return j.placeRang; }) + ' | place arène ' + g(function (j) { return j.placeArene; }) + ' | rivaux ±25 % ' + g(function (j) { return j.rivaux; }) + ' | bots battus (puiss.) ' + g(function (j) { return j.battus; }) + ' | adversaires à portée (<=106 % ma puiss.) ' + g(function (j) { return j.accessibles; }));
    });
    var minR = R.map(function (r) { return Math.min.apply(null, r.jours.slice(4).map(function (j) { return j.rivaux; })); });
    var jours0 = R.map(function (r) { return r.jours.filter(function (j, i) { return i >= 4 && j.rivaux < 3; }).length; });
    console.log('rivaux min (J5-J60) médian ' + med(minR) + ', pire ' + Math.min.apply(null, minR) + ' ; jours avec <3 rivaux : médian ' + med(jours0) + ' ; jours sans aucun adversaire à portée : médian ' + med(R.map(function (r) { return r.jours.filter(function (j) { return j.accessibles === 0; }).length; })));
  });
}
if (mode === 'or') {
  combos.forEach(function (c) {
    var R = charger(c), N = R.length, src = {}, pu = {}, ts = 0, td = 0;
    R.forEach(function (r) { for (var k in r.cumul.src) { src[k] = (src[k] || 0) + r.cumul.src[k] / N; ts += r.cumul.src[k] / N; } for (k in r.cumul.puits) { pu[k] = (pu[k] || 0) + r.cumul.puits[k] / N; td += r.cumul.puits[k] / N; } });
    console.log('\n' + c.join(' ') + ' : gagné ' + fmt(ts) + ', dépensé ' + fmt(td) + ' ; stock J60 médian ' + fmt(med(R.map(function (r) { return r.final.or; }))) + ' ; stock max (J1-J60) médian ' + fmt(med(R.map(function (r) { return Math.max.apply(null, r.jours.map(function (j) { return j.or; })); }))));
    console.log('  sources : ' + Object.keys(src).sort(function (a, b) { return src[b] - src[a]; }).map(function (k) { return k + ' ' + fmt(src[k]) + ' (' + Math.round(100 * src[k] / ts) + ' %)'; }).join(' ; '));
    console.log('  puits   : ' + Object.keys(pu).sort(function (a, b) { return pu[b] - pu[a]; }).map(function (k) { return k + ' ' + fmt(pu[k]) + ' (' + Math.round(100 * pu[k] / td) + ' %)'; }).join(' ; '));
    // par rang : stock médian au moment où le rang est atteint et or gagné par jour dans ce rang
    var lignes = [];
    for (var rg = 0; rg <= 7; rg++) {
      var jours = []; R.forEach(function (r) { r.jours.forEach(function (j) { if (j.rang === rg) jours.push(j); }); });
      if (jours.length < 20) continue;
      lignes.push('rang ' + 'DCBASS'.charAt(0) + rg + ' : ' + jours.length + ' jours-joueur, gagne ' + fmt(jours.reduce(function (a, j) { return a + j.gagne; }, 0) / jours.length) + '/j, dépense ' + fmt(jours.reduce(function (a, j) { return a + j.depense; }, 0) / jours.length) + '/j, stock médian ' + fmt(med(jours.map(function (j) { return j.or; }))));
    }
    console.log('  par rang : ' + lignes.join(' | '));
  });
}
