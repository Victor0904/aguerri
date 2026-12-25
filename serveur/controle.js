/* Aguerri — contrôle de vraisemblance des sauvegardes (anti-triche).
   Le jeu se joue dans le navigateur : le serveur ne peut pas empêcher un joueur de modifier sa sauvegarde, mais il peut vérifier qu'elle reste
   possible. À chaque sauvegarde reçue il compare l'état précédent, l'état reçu et le temps réellement écoulé (horloge du serveur) :
     - l'énergie disponible sur ce temps borne le nombre de séances et de combats, donc les gains de caractéristiques, d'étages et d'or ;
     - le rang doit être permis par le total de caractéristiques, l'étage par le rang ;
     - le dernier étage revendiqué est REJOUÉ par le serveur avec le personnage reçu (même moteur de combat, déterministe) ;
     - chaque objet est comparé à ce que le générateur d'objets peut produire pour son type, son niveau et sa qualité.
   Une sauvegarde n'est jamais refusée ni modifiée (un joueur honnête ne perd rien sur un faux positif) : les anomalies sont notées.
   Gravité 2 = impossible : le compte devient « suspect » ; gravité 1 = invraisemblable : suspect à la troisième en sept jours.
   Un compte suspect continue de jouer, mais ses documents publics (arène, journal, enchères) ne sont plus montrés aux autres joueurs. */
'use strict';
var AG = require('./regles.js'), R = AG.regles, O = AG.objets;
var HEURE = 3600000, JOUR = 86400000;

/** Bornes larges, mais mesurées : tests/serveur/honnetes.js fait jouer des joueurs honnêtes simulés (jusqu'à l'acharné très fort aux mini-jeux)
    et vérifie qu'aucun n'approche ces bornes (le plus extrême reste sous la moitié). */
var B = {
  energieParHeure: 12.5,     // un repos de 8 h rend 100 : c'est le meilleur rendement possible
  energieMarge: 60,          // énergie éveillée, arrondis, retour après une absence
  gainSeanceMax: 5,          // plafond écrit dans R.calculGain
  gainJourMax: 45,           // les parts décroissantes du jour ne laissent pas plus, toutes caractéristiques confondues
  etagesParCombat: 0.25,     // au plus un nouvel étage tous les quatre combats possibles (plancher : 6 étages)
  orParCombat: 0.4,          // part de la récompense d'un boss de l'étage atteint, par combat possible
  orForfait: 1500,           // quêtes, objectifs, hauts faits, arène, boss de guilde
  orForfaitEtages: 12,       // … et la même chose exprimée en récompenses d'étage, par jour
  objetMarge: 1.25,          // tolérance sur les bonus d'un objet
  graines: 12,               // combats rejoués pour vérifier un étage
  resteMax: 0.4              // … et part de vie que l'ennemi ne doit pas garder dans tous ces rejeux
};

function fini(x) { return typeof x === 'number' && isFinite(x); }
function A(liste, gravite, motif, detail) { liste.push({ gravite: gravite, motif: motif, detail: detail || '' }); }
function totalDe(p) { var t = 0; AG.STATS.forEach(function (s) { t += Number(p.stats && p.stats[s]) || 0; }); return t; }
function orEtage(n) { return (20 + 6 * Math.max(1, n)) * 4; }   // récompense d'un boss de ce niveau : majorant de l'étage

// ---------- objets : ce que le générateur sait produire pour (niveau, qualité, emplacement)
var _refs = {};
function reference(niv, qualite, slot) {
  var k = niv + '|' + qualite + '|' + slot, r = _refs[k];
  if (r) return r;
  r = { somme: 0, lignes: 0, effets: {}, nbEffets: 0 };
  for (var g = 1; g <= 48; g++) {
    var o = O.generer({ niv: niv, qualite: qualite, slot: slot, graine: 'ctl' + g }), s = 0, n = 0, pl = o.plage || {};
    for (var st in o.bonus) { s += pl[st] ? pl[st][1] : o.bonus[st]; n++; }
    if (s > r.somme) r.somme = s; if (n > r.lignes) r.lignes = n;
    (o.effets || []).forEach(function (e) { var m = fini(e.max) ? e.max : e.val; if (!(r.effets[e.id] >= m)) r.effets[e.id] = m; });
    if ((o.effets || []).length > r.nbEffets) r.nbEffets = (o.effets || []).length;
  }
  if (Object.keys(_refs).length > 4000) _refs = {};
  return (_refs[k] = r);
}
/** Renvoie null si l'objet est possible, sinon la raison. */
function defautObjet(o) {
  if (!o || typeof o !== 'object') return 'objet illisible';
  if (O.SLOTS.indexOf(o.slot) < 0) return 'emplacement inconnu';
  var q = Math.floor(Number(o.qualite)), niv = Math.floor(Number(o.niv)), forge = Math.floor(Number(o.forge) || 0);
  if (!(q >= 0 && q < O.QUALITES.length)) return 'qualité inconnue';
  if (!(niv >= 1 && niv <= 400)) return 'niveau d\'objet hors bornes';
  if (forge < 0 || forge > O.NIV_MAX) return 'niveau de forge hors bornes';
  if (o.type && O.TYPES[o.type] && O.TYPES[o.type].slot !== o.slot) return 'type et emplacement incompatibles';
  var ref = reference(niv, q, o.slot), s = 0, n = 0, st;
  if (!o.bonus || typeof o.bonus !== 'object') return 'bonus illisibles';
  for (st in o.bonus) {
    if (AG.STATS.indexOf(st) < 0) return 'caractéristique inconnue';
    if (!fini(o.bonus[st]) || o.bonus[st] < 0) return 'bonus illisible';
    s += o.bonus[st]; n++;
  }
  if (n > ref.lignes + 1) return 'trop de lignes de bonus';
  if (s > ref.somme * B.objetMarge + 2) return 'bonus trop élevés (' + Math.round(s) + ' pour ' + Math.round(ref.somme) + ' au plus)';
  var ef = Array.isArray(o.effets) ? o.effets : [];
  if (ef.length > ref.nbEffets + 1) return 'trop d\'effets';
  for (var i = 0; i < ef.length; i++) {
    var e = ef[i]; if (!e || !O.EFFETS[e.id]) return 'effet inconnu';
    if (!fini(e.val) || e.val < 0) return 'effet illisible';
    if (ref.effets[e.id] != null && e.val > ref.effets[e.id] * B.objetMarge + 1e-9) return 'effet « ' + e.id + ' » trop élevé';
  }
  return null;
}
function objetsDe(etat) {
  var l = [];
  (etat.coffre || []).forEach(function (o) { l.push(o); });
  (etat.persos || []).forEach(function (p) { for (var k in (p.equip || {})) if (p.equip[k]) l.push(p.equip[k]); });
  var en = etat.encheres; if (en && Array.isArray(en.ventes)) en.ventes.forEach(function (v) { if (v && v.objet) l.push(v.objet); });
  return l;
}
function valeurObjets(l) { var t = 0; l.forEach(function (o) { try { t += O.valeur(o) || 0; } catch (e) {} }); return t; }

// ---------- combat rejoué
/** Rejoue l'étage n avec le personnage reçu et renvoie la plus petite part de vie laissée à l'ennemi (0 = au moins une victoire).
    Un joueur honnête a pu gagner sur un coup de chance qu'aucun rejeu ne retrouve : on ne s'inquiète que si l'ennemi garde beaucoup de vie dans TOUS les rejeux. */
function resteEnnemi(p, n) {
  var c, e, mini = 1; try { c = R.combattant(p, { usage: 'tour' }); e = AG.tour.etage(n).combattant; } catch (x) { return 0; }
  for (var g = 0; g < B.graines; g++) {
    var r; try { r = AG.combat.simuler(c, e, 90001 + 7919 * g + n, { sansJournal: true }); } catch (x) { return 0; }
    if (r.vainqueur === 'a') return 0;
    var f = r.b && r.b.pvMax ? r.b.pvFin / r.b.pvMax : 0; if (f < mini) mini = f;
  }
  return mini;
}

function persoNeuf() { var s = {}; AG.STATS.forEach(function (k) { s[k] = 5; }); return { stats: s, energie: AG.ENERGIE_MAX, rang: 0, tour: { max: 0 } }; }

/** controler(repere, neuf, dtMs) -> [ { gravite, motif, detail } ]
    `repere` : état de référence gardé par le serveur (ou null), `neuf` : état reçu, `dtMs` : temps écoulé AU SERVEUR depuis le repère (Infinity pour un premier envoi).
    Le repère n'est pas la sauvegarde précédente mais un état fixé au plus une fois par jour : les gains sont donc comptés en cumulé sur la journée,
    et découper une triche en mille petites sauvegardes ne la fait pas passer. `mesure`, s'il est fourni, reçoit les rapports gain / borne (essais). */
function controler(ancien, neuf, dtMs, mesure) {
  var al = [], gardeEtat = AG.etat;
  try {
    if (!neuf || typeof neuf !== 'object' || !Array.isArray(neuf.persos)) { A(al, 2, 'sauvegarde illisible'); return al; }
    AG.etat = neuf;
    var premier = !ancien || !Array.isArray(ancien.persos);
    var heures = premier ? 0 : Math.max(0, Math.min(dtMs, 400 * JOUR)) / HEURE, jours = heures / 24;
    if (neuf.persos.length > AG.MAX_PERSOS) A(al, 2, 'trop de personnages', String(neuf.persos.length));
    if (!fini(neuf.or) || neuf.or < 0 || neuf.or > 1e9) A(al, 2, 'or illisible', String(neuf.or));
    if (neuf.fragments != null && (!fini(neuf.fragments) || neuf.fragments < 0 || neuf.fragments > 1e8)) A(al, 2, 'fragments illisibles', String(neuf.fragments));

    var combatsMax = 0, orEtoiles = 0, recMax = orEtage(1), rangMax = 0, anciens = {};
    if (!premier) ancien.persos.forEach(function (p) { if (p && p.id) anciens[p.id] = p; });
    neuf.persos.forEach(function (p) {
      if (!p || typeof p !== 'object' || !p.stats || !p.tour) { A(al, 2, 'personnage illisible'); return; }
      var nom = String(p.nom || '?').slice(0, 20), a = anciens[p.id] || persoNeuf(), mauvais = false;
      AG.STATS.forEach(function (s) { var v = p.stats[s]; if (!fini(v) || v < 5 - 1e-6 || v > 20000) mauvais = true; });
      if (mauvais) { A(al, 2, 'caractéristique impossible', nom); return; }
      if (!fini(p.energie) || p.energie < -0.5 || p.energie > AG.ENERGIE_MAX + 0.5) A(al, 2, 'énergie impossible', nom + ' : ' + p.energie);
      var rang = Math.floor(Number(p.rang) || 0), tot = totalDe(p), max = Math.floor(Number(p.tour.max) || 0);
      if (rang < 0 || rang >= AG.RANGS.length) { A(al, 2, 'rang inconnu', nom); return; }
      if (rang > rangMax) rangMax = rang;
      // le rang demande son total de caractéristiques (elles ne baissent jamais)
      if (tot < AG.SEUILS_RANG[rang] - 1) A(al, 2, 'rang sans le total requis', nom + ' : rang ' + AG.RANGS[rang] + ' avec ' + Math.round(tot) + ' (il faut ' + AG.SEUILS_RANG[rang] + ')');
      // l'étage demande son rang
      if (max > 0 && AG.tour.rangRequis(max) > rang) A(al, 2, 'étage sans le rang requis', nom + ' : étage ' + max + ' au rang ' + AG.RANGS[rang]);
      if (max > 0) recMax = Math.max(recMax, orEtage(max + 1));
      // étoiles : trois au plus par étage vaincu, et aucune récompense de palier sans les étoiles qu'elle demande
      var et = p.tour.et, rs = p.tour.rs && typeof p.tour.rs === 'object' ? p.tour.rs : {}, sansEtoiles = false;
      if (et != null && (typeof et !== 'string' || !/^[0-7]*$/.test(et) || et.replace(/0+$/, '').length > max)) A(al, 2, 'étoiles impossibles', nom);
      Object.keys(rs).forEach(function (k) {
        var m = /^([0-9])\.([01])$/.exec(k); if (!m || AG.bestiaire.section(p, +m[1]) < AG.bestiaire.PALIERS[+m[2]]) { sansEtoiles = true; return; }
        if (!(a.tour && a.tour.rs && a.tour.rs[k])) orEtoiles += AG.bestiaire.recompense(+m[1], +m[2]).or;
      });
      if (sansEtoiles) A(al, 2, 'récompense d\'étoiles sans les étoiles', nom);
      // reliques et compétences
      var nr = Math.floor(Number(p.reliques) || 0);
      if (nr < 0 || nr > AG.RELIQUES.length || (nr > 0 && AG.RELIQUES[nr - 1].rang > rang)) A(al, 2, 'relique sans le rang requis', nom);
      var niv = p.comps && p.comps.niv || {};
      for (var id in niv) if (!fini(niv[id]) || niv[id] < 0 || niv[id] > 20) { A(al, 2, 'niveau de compétence impossible', nom + ' : ' + id + ' ' + niv[id]); break; }

      if (premier) {   // premier envoi : rien à comparer, seul un état cohérent en lui-même est exigé
        if (max > 0 && resteEnnemi(p, max) > B.resteMax) A(al, 1, 'étage hors de portée du personnage', nom + ' : étage ' + max);
        return;
      }
      // énergie disponible depuis la dernière sauvegarde -> nombre d'actions possibles
      var energie = AG.ENERGIE_MAX + B.energieParHeure * heures + B.energieMarge;   // jamais l'énergie écrite dans la sauvegarde : le joueur pourrait la modifier
      var seances = Math.floor(energie / AG.COUT_SEANCE) + 2, combats = Math.floor(energie / AG.COUT_COMBAT) + 2;
      combatsMax += combats;
      // caractéristiques
      var dTot = tot - totalDe(a), borneTot = Math.min(seances * B.gainSeanceMax, B.gainJourMax * (jours + 0.5)) + 10;
      if (mesure) { mesure.stats = Math.max(mesure.stats || 0, dTot / borneTot); mesure.etages = Math.max(mesure.etages || 0, (max - Math.floor(Number(a.tour && a.tour.max) || 0)) / Math.max(6, Math.ceil(combats * B.etagesParCombat))); }
      if (dTot > borneTot * 3) A(al, 2, 'caractéristiques gagnées trop vite', nom + ' : +' + dTot.toFixed(1) + ' en ' + heures.toFixed(1) + ' h (au plus ' + borneTot.toFixed(0) + ')');
      else if (dTot > borneTot) A(al, 1, 'caractéristiques gagnées très vite', nom + ' : +' + dTot.toFixed(1) + ' en ' + heures.toFixed(1) + ' h (au plus ' + borneTot.toFixed(0) + ')');
      AG.STATS.forEach(function (s) { if (fini(a.stats[s]) && p.stats[s] < a.stats[s] - 0.011) A(al, 1, 'caractéristique en baisse', nom + ' : ' + s); });
      // tour
      var dMax = max - Math.floor(Number(a.tour && a.tour.max) || 0);
      var borneEt = Math.max(6, Math.ceil(combats * B.etagesParCombat));
      if (dMax > borneEt * 3) A(al, 2, 'étages gravis trop vite', nom + ' : +' + dMax + ' en ' + heures.toFixed(1) + ' h (au plus ' + borneEt + ')');
      else if (dMax > borneEt) A(al, 1, 'étages gravis très vite', nom + ' : +' + dMax + ' en ' + heures.toFixed(1) + ' h (au plus ' + borneEt + ')');
      var changes = 0; for (var ne = 1; ne <= Math.min(max, 100); ne++) if (AG.bestiaire.etoiles(p, ne) !== (a.tour ? AG.bestiaire.etoiles(a, ne) : 0)) changes++;
      if (mesure) mesure.etoiles = Math.max(mesure.etoiles || 0, changes / combats);
      if (changes > combats + dMax) A(al, 1, 'étoiles gagnées trop vite', nom + ' : ' + changes + ' étages en ' + heures.toFixed(1) + ' h (au plus ' + (combats + dMax) + ')');
      if (dMax > 0) {
        var reste = resteEnnemi(p, max); if (mesure) mesure.reste = Math.max(mesure.reste || 0, reste);
        if (reste > B.resteMax) A(al, 1, 'étage hors de portée du personnage', nom + ' : étage ' + max + ', l\'ennemi garde au moins ' + Math.round(reste * 100) + ' % de sa vie sur ' + B.graines + ' combats rejoués');
      }
    });

    // objets
    var objets = objetsDe(neuf), vus = {}, defauts = 0;
    objets.forEach(function (o) {
      var d = defautObjet(o);
      if (d && defauts < 5) { defauts++; A(al, 2, 'objet impossible', String(o && o.nom || '?').slice(0, 40) + ' : ' + d); }
      if (o && o.id) { if (vus[o.id]) A(al, 1, 'objet en double', String(o.nom || o.id).slice(0, 40)); vus[o.id] = 1; }
      if (o && fini(o.niv) && O.rangDeNiv(o.niv) > rangMax + 2 && o.niv > 30) A(al, 1, 'objet très au-dessus du rang', String(o.nom || '?').slice(0, 40) + ' : niv. ' + o.niv);
    });
    if (objets.length > 2000) A(al, 1, 'coffre démesuré', String(objets.length));

    // or : combats possibles, objets vendus, forfait pour les autres sources
    if (!premier && fini(ancien.or) && fini(neuf.or)) {
      var dOr = neuf.or - ancien.or, restes = {}, partis = [];
      objets.forEach(function (o) { if (o && o.id) restes[o.id] = 1; });
      objetsDe(ancien).forEach(function (o) { if (o && o.id && !restes[o.id]) partis.push(o); });
      var borneOr = combatsMax * recMax * B.orParCombat + valeurObjets(partis) * 2 + (B.orForfait + B.orForfaitEtages * recMax / 4) * (jours + 1) + orEtoiles;
      if (mesure) mesure.or = Math.max(mesure.or || 0, dOr / borneOr);
      if (dOr > borneOr * 5 && dOr > 20000) A(al, 2, 'or gagné trop vite', '+' + Math.round(dOr) + ' en ' + heures.toFixed(1) + ' h (au plus ' + Math.round(borneOr) + ')');
      else if (dOr > borneOr) A(al, 1, 'or gagné très vite', '+' + Math.round(dOr) + ' en ' + heures.toFixed(1) + ' h (au plus ' + Math.round(borneOr) + ')');
    }
  } catch (e) {
    A(al, 1, 'contrôle interrompu', String(e && e.message || e).slice(0, 200));
  } finally { AG.etat = gardeEtat; }
  return al;
}

/** Fiche d'arène recalculée par le serveur à partir de la sauvegarde : le joueur ne choisit pas ses caractéristiques publiques. */
function ficheArene(etat, doc) {
  var garde = AG.etat;
  try {
    AG.etat = etat;
    var p = null, i; for (i = 0; i < etat.persos.length; i++) if (etat.persos[i].id === etat.actif) p = etat.persos[i];
    p = p || etat.persos[0]; if (!p) return null;
    var c = R.combattant(p, { defense: true }), g = etat.guilde, d = doc || {};
    var points = Math.floor(Number(d.points)); if (!fini(points)) points = 1000; points = Math.max(0, Math.min(points, 1000 + 60 * ((p.suivi && p.suivi.combats || 0) + (p.arene && p.arene.nb || 0) + 20)));
    return {
      nom: String(p.nom).slice(0, 20), race: p.race, sexe: p.sexe === 'h' ? 'h' : 'f', cls: p.cls, rang: p.rang, total: Math.floor(totalDe(p)), points: points, etage: p.tour.max,
      guilde: g ? g.id : null, combattant: c, dort: !!p.repos,
      contrib: g && d.contrib && typeof d.contrib === 'object' ? { sem: d.contrib.sem, pts: Math.max(0, Math.min(1e6, Number(d.contrib.pts) || 0)) } : null,
      boss: g && d.boss && typeof d.boss === 'object' ? { sem: d.boss.sem, deg: Math.max(0, Math.min(1e9, Number(d.boss.deg) || 0)) } : null
    };
  } catch (e) { return null; } finally { AG.etat = garde; }
}

/** Document d'enchères : seules les ventes dont l'objet figure dans la sauvegarde du vendeur (et qui est un objet possible) sont publiées ;
    une offre ne peut pas dépasser l'or que le joueur a réellement engagé. */
function docEncheres(etat, doc) {
  if (!doc || typeof doc !== 'object') return null;
  var en = etat && etat.encheres || {}, miennes = {}, engage = {};
  (en.ventes || []).forEach(function (v) { if (v && v.id && v.objet) miennes[v.id] = v; });
  (en.offres || []).forEach(function (o) { if (o && o.src === 'joueur' && o.bloque > 0) engage[o.venteId] = Math.max(engage[o.venteId] || 0, Number(o.montant) || 0); });
  var ventes = (Array.isArray(doc.ventes) ? doc.ventes : []).filter(function (v) { return v && miennes[v.id] && !defautObjet(miennes[v.id].objet); }).slice(0, 12).map(function (v) {
    var m = miennes[v.id]; return { id: m.id, objet: m.objet, mise: m.mise, achat: m.achat, debut: m.debut, fin: m.fin };
  });
  var offres = (Array.isArray(doc.offres) ? doc.offres : []).filter(function (o) { return o && fini(o.montant) && o.montant > 0 && engage[o.vente] >= o.montant; }).slice(0, 60);
  return { v: 1, nom: String(doc.nom || 'Joueur').slice(0, 20), maj: Date.now(), ventes: ventes, closes: (Array.isArray(doc.closes) ? doc.closes : []).slice(0, 60), offres: offres };
}

module.exports = { controler: controler, defautObjet: defautObjet, ficheArene: ficheArene, docEncheres: docEncheres, BORNES: B };
