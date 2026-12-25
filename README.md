# Aguerri

RPG web et mobile : on entraîne son personnage soi-même par des mini-jeux, on règle ses compétences, puis on l'envoie se battre
(combats automatiques) dans une tour de 100 étages, dans les Profondeurs qui courent dessous, dans une arène, des guildes et un
hôtel des ventes. Jeu gratuit, sans achat.

Le jeu n'a aucune dépendance : du JavaScript, du CSS et des images. Il tourne de deux façons, avec le même code :

| Où | Sauvegarde et joueurs | Comptes |
|---|---|---|
| Artefact Claude | base de l'artefact | compte Claude |
| Serveur du jeu (ce dépôt) | fichier SQLite du serveur | pseudo et mot de passe |

Servi par ce serveur en HTTPS (ou sur `localhost`), le jeu se copie dans le navigateur : il s'ouvre et se joue sans réseau, et la partie repart sur le
compte au retour de la connexion. Si on a joué sur deux appareils pendant ce temps, la partie la plus récente l'emporte.

Ouvert sans serveur (fichier `dist/index.html` seul), le jeu fonctionne aussi : la partie reste alors sur l'appareil.

## Démarrer sur un PC

Il faut **Node 22.13 ou plus récent** (https://nodejs.org), rien d'autre.

```
git clone https://github.com/Victor0904/aguerri.git
cd aguerri
npm run demarrer
```

Puis ouvrir http://localhost:8080. La base est créée dans `donnees/aguerri.sqlite` au premier lancement.

Pour y jouer depuis un téléphone du même réseau : `AG_HOTE=0.0.0.0 npm run demarrer` (PowerShell : `$env:AG_HOTE="0.0.0.0"; npm run demarrer`),
puis ouvrir `http://<adresse du PC>:8080` sur le téléphone.

## Mettre en ligne sur Netlify

`netlify.toml` contient les réglages : il suffit d'importer ce dépôt dans Netlify, et chaque envoi sur la branche choisie met le site à jour.
C'est le jeu seul, sans le serveur : la partie reste sur l'appareil, sans compte ni échange entre joueurs.

## Ce que contient le dépôt

```
src/                le jeu : règles, moteur de combat, écrans, mini-jeux (src/jeux/), style
src/ordre.json      ordre de chargement des fichiers
img/                images du jeu (personnages, ennemis, objets, décors, icône)
outils/construire.js   assemble dist/index.html + dist/img/   (build.py fait la même chose en Python)
outils/admin.js     administration du serveur (comptes, suspects, mot de passe provisoire…)
serveur/            serveur Node sans dépendance
  index.js          HTTP, fichiers du jeu, routes /api, limites de débit
  base.js           base SQLite (module intégré à Node)
  comptes.js        comptes et sessions
  regles.js         charge les règles du jeu (src/) sous Node
  controle.js       contrôle des sauvegardes (anti-triche)
  hors_ligne.js     service worker : le jeu s'ouvre et se joue sans réseau
tests/              parcours automatiques du jeu (Python + Playwright) et mesures d'équilibre (Node)
tests/serveur/      essais du serveur
docs/DEV.md         notes de développement : architecture, règles, conventions
docs/revue/         relectures de l'interface, de la gestion et des combats
images_sources/     planches d'images d'origine et scripts de découpe
```

## Réglages du serveur

Par variables d'environnement :

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `8080` | port d'écoute |
| `AG_HOTE` | `127.0.0.1` | adresse d'écoute ; `0.0.0.0` pour l'ouvrir au réseau |
| `AG_BASE` | `donnees/aguerri.sqlite` | fichier de la base |
| `AG_INSCRIPTIONS` | `1` | `0` ferme les inscriptions |
| `AG_COOKIE_SUR` | `0` | `1` derrière HTTPS (cookie de session « Secure ») |
| `AG_PROXY` | `0` | `1` derrière un proxy de confiance (Coolify, Caddy, nginx) |
| `AG_ADMIN_CLE` | vide | clé qui ouvre `/api/admin/controles` (en-tête `X-Admin-Cle`) ; vide = fermé |

## Comptes

Pseudo (3 à 20 caractères, unique sans tenir compte de la casse) et mot de passe (8 caractères au moins) ; l'e-mail est facultatif.
Le mot de passe est haché (scrypt, sel par compte) ; la session tient dans un cookie `HttpOnly`, dont la base ne garde qu'une empreinte.
On peut jouer sans compte : la partie reste sur l'appareil, et se rattache au compte le jour où on en crée un.

Il n'y a **pas d'envoi d'e-mail** : un mot de passe oublié se remplace à la main par `node outils/admin.js mot-de-passe <pseudo>`.

## Anti-triche : ce qu'il fait, ce qu'il ne fait pas

Le jeu se calcule dans le navigateur, donc un joueur peut modifier sa sauvegarde. Le serveur ne l'empêche pas ; il vérifie que ce qu'il
reçoit reste possible, avec les règles du jeu chargées telles quelles (`serveur/regles.js`) :

- **temps réel** : l'énergie disponible sur le temps écoulé à l'horloge du serveur borne les séances et les combats, donc les gains de
  caractéristiques, d'étages et d'or. Le calcul se fait en cumul sur la journée contre un repère gardé par le serveur : découper une triche
  en petites sauvegardes ne la fait pas passer ;
- **cohérence** : le rang demande son total de caractéristiques, l'étage son rang, une relique son rang ;
- **combat rejoué** : le dernier étage revendiqué est rejoué par le serveur avec le personnage reçu ;
- **objets** : chaque objet est comparé à ce que le générateur peut produire pour son type, son niveau et sa qualité ;
- **documents publics** : la fiche d'arène est recalculée par le serveur à partir de la sauvegarde ; une vente aux enchères n'est publiée que
  si l'objet est dans la sauvegarde du vendeur ; une offre ne dépasse pas l'or engagé.

Une sauvegarde n'est **jamais refusée** : un joueur honnête ne perd rien sur un faux positif. Les anomalies sont notées ; un compte
« suspect » (une anomalie impossible, ou trois invraisemblables en sept jours) continue de jouer, mais disparaît de l'arène, du journal
et des enchères des autres joueurs. `node outils/admin.js suspects` les liste, `blanchir <pseudo>` lève la marque.

Limites connues :

- un tricheur qui reste sous les bornes n'est pas détecté. Son gain est plafonné : environ 70 points de caractéristiques par jour, contre
  45 pour le joueur honnête le plus fort des essais ;
- les mini-jeux ne sont pas vérifiables : un score de mini-jeu envoyé par le navigateur est cru, dans la limite des bornes ci-dessus ;
- l'hôtel des ventes garde son fonctionnement sans arbitre (chaque joueur règle sa part) ; le serveur filtre ce qui est publié, il ne tient
  pas encore le registre des transactions.

## Essais

```
npm test                         essais du serveur (API, anti-triche, parcours navigateur si Python + Playwright sont installés)
bash tests/tout.sh               les 25 parcours automatiques du jeu (Python + Playwright + Chrome)
node tests/profondeurs.js 60       règles et équilibre des Profondeurs
node tests/bestiaire.js           règles du bestiaire et des étoiles
python3 tests/musique.py         niveaux de la musique et pièce de chaque écran
node tests/equilibre.js classes 150 60,300,1000,2000 3,4,5      équilibre des classes
```

## Mettre en ligne (étape suivante, non testée)

Un `Dockerfile` est fourni pour Coolify ou tout hébergeur de conteneurs : il construit le jeu et lance le serveur sur le port 8080.
Il faut monter un volume persistant sur `/app/donnees` (la base) et régler `AG_COOKIE_SUR=1` et `AG_PROXY=1` derrière HTTPS.
Ce fichier n'a pas encore été essayé sur un vrai serveur.
