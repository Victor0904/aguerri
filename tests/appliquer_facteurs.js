/* Outil : applique des facteurs de puissance { id: k } aux compétences de src/competences.js (réécrit les lignes def(...) concernées).
 *   node tests/appliquer_facteurs.js facteurs.json */
'use strict';
var fs = require('fs'), path = require('path');
var AG = require('./charger.js'), U = AG.util;
var fac = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), f = path.join(__dirname, '..', 'src', 'competences.js'), txt = fs.readFileSync(f, 'utf8');
function r(x) { return Math.round(x * 100) / 100; }
function ech(fx, k) {
  var o = U.copie(fx), x;
  if (o.deg) o.deg = r(o.deg * k);
  if (o.soin) o.soin = r(o.soin * k);
  if (o.bouclier) { if (o.bouclier.pv) o.bouclier.pv = r(o.bouclier.pv * k); if (o.bouclier.soin) o.bouclier.soin = r(o.bouclier.soin * k); }
  if (o.volMana) o.volMana = Math.round(o.volMana * k);
  if (o.riposte) o.riposte.coef = r(o.riposte.coef * k);
  if (o.critPret) o.critPret.mult = r(1 + (o.critPret.mult - 1) * k);
  if (o.bonus) for (x in o.bonus) if (x !== 'duree') o.bonus[x] = r(o.bonus[x] * k);
  if (o.malus) for (x in o.malus) if (x !== 'duree') o.malus[x] = r(o.malus[x] * k);
  if (o.silence) o.silence = Math.round(o.silence * k * 2) / 2;
  if (o.accumule) o.accumule.par = r(o.accumule.par * k);
  if (o.selon) o.selon.mult = r(1 + (o.selon.mult - 1) * k);
  if (o.si) o.si.mult = r(1 + (o.si.mult - 1) * k);
  if (o.prolonge) o.prolonge.mult = r(1 + (o.prolonge.mult - 1) * k);
  return o;
}
function ser(v) {
  if (Array.isArray(v)) return '[' + v.map(ser).join(', ') + ']';
  if (v && typeof v === 'object') return '{ ' + Object.keys(v).map(function (k) { return k + ': ' + ser(v[k]); }).join(', ') + ' }';
  return typeof v === 'string' ? "'" + v + "'" : String(v);
}
Object.keys(fac).forEach(function (id) {
  var d = AG.competences.liste[id], re = new RegExp("(    def\\('" + d.cls + "', " + d.ordre + ", '" + id + "', '(?:[^'\\\\]|\\\\.)*', '\\w+', '\\w+', [\\d.]+, [\\d.]+, )(\\{.*\\})(\\)[,]?)\\s*$", 'm');
  var m = re.exec(txt); if (!m) throw new Error('ligne introuvable ' + id);
  txt = txt.replace(re, function (_, a, b, c) { return a + ser(ech(d.fx, fac[id])) + c; });
});
fs.writeFileSync(f, txt); console.log('competences.js mis à jour pour ' + Object.keys(fac).length + ' compétences');
