/* Assemble le jeu : node outils/construire.js  ->  dist/index.html + dist/img/
   Même résultat que build.py (qui reste utilisable) ; l'ordre de chargement des fichiers est dans src/ordre.json. */
'use strict';
var fs = require('fs'), path = require('path');
var ICI = path.join(__dirname, '..'), SRC = path.join(ICI, 'src'), DIST = path.join(ICI, 'dist');
function lire(p) { return fs.readFileSync(p, 'utf8'); }
var ordre = JSON.parse(lire(path.join(SRC, 'ordre.json'))), js = [], absents = [];
ordre.forEach(function (f) { var p = path.join(SRC, f); if (fs.existsSync(p)) js.push('// ===== ' + f + '\n' + lire(p)); else absents.push(f); });
var jeux = fs.readdirSync(path.join(SRC, 'jeux')).filter(function (f) { return /\.js$/.test(f); }).sort();
jeux.forEach(function (f) { js.push('// ===== jeux/' + f + '\n' + lire(path.join(SRC, 'jeux', f))); });
var code = js.join('\n').split('</script').join('<\\/script');
var html = lire(path.join(SRC, 'index.tpl.html')).split('/*CSS*/').join(lire(path.join(SRC, 'style.css'))).split('/*JS*/').join(code);
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'index.html'), html);
fs.rmSync(path.join(DIST, 'img'), { recursive: true, force: true });
fs.cpSync(path.join(ICI, 'img'), path.join(DIST, 'img'), { recursive: true });
console.log('dist/index.html : ' + Math.floor(Buffer.byteLength(html) / 1024) + ' Ko ; ' + fs.readdirSync(path.join(DIST, 'img')).length + ' images ; jeux : ' + jeux.map(function (f) { return f.slice(0, -3); }).join(', ') + (absents.length ? ' ; ABSENTS : ' + absents.join(', ') : ''));
if (absents.length) process.exit(1);
