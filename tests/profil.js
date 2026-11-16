/* Profil des classes en réglage auto : node tests/profil.js [emplacements] [json de réglage] — lancers par compétence, part des combos, durées. */
'use strict';
var E = require('./equilibre.js'), AG = E.AG;
if (process.argv[3]) require('./regler.js').appliquer(JSON.parse(process.argv[3]));
var nb = Number(process.argv[2] || 3);
E.CLASSES.forEach(function (cls) {
  var n = 0, dur = 0, att = 0, dAtt = 0, dComp = 0, dEtat = 0, soin = 0, par = {}, consoOk = 0, consoTot = 0, manaFin = 0;
  E.CLASSES.forEach(function (adv) {
    for (var g = 1; g <= 40; g++) {
      var r = AG.combat.simuler(E.perso(cls, 300, nb), E.perso(adv, 300, nb), g * 13 + 1); n++; dur += r.duree;
      r.evts.forEach(function (e) {
        if (e.src !== 'a') { if (e.type === 'esquive' && e.comp) { par[e.comp] = (par[e.comp] || 0) + 1; } return; }
        if (e.type === 'attaque') { att++; dAtt += e.deg; }
        if (e.type === 'competence') { par[e.comp] = (par[e.comp] || 0) + 1; dComp += e.deg || 0; soin += e.soin || 0; if (AG.competences.liste[e.comp].consomme) { consoTot++; if (e.consomme) consoOk++; } }
        if (e.type === 'etat') dEtat += e.deg || 0; if (e.type === 'soin') soin += e.soin || 0;
      });
    }
  });
  var tot = dAtt + dComp + dEtat;
  console.log(cls.padEnd(9) + ' durée ' + (dur / n).toFixed(1).padStart(5) + ' | base ' + (100 * dAtt / tot).toFixed(0) + ' % comp ' + (100 * (dComp + dEtat) / tot).toFixed(0) + ' % | combos ' + (100 * consoOk / Math.max(1, consoTot)).toFixed(0).padStart(3) + ' % des ' + (consoTot / n).toFixed(1) + ' | soins/dégâts ' + (100 * soin / tot).toFixed(0) + ' % | ' +
    AG.competences.configParDefaut(cls, nb).map(function (c) { return AG.competences.liste[c.id].nom.split(' ')[0].slice(0, 9) + ' ' + ((par[c.id] || 0) / n).toFixed(1); }).join(', '));
});
