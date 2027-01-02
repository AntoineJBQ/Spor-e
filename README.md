# Sporée

Jeu de stratégie en 3D dans le navigateur, inspiré des god games de la fin des années 90. On guide une chamane et sa tribu de champignons, de planète en planète.

Pour reprendre le développement, lire d'abord [CONTEXTE.md](CONTEXTE.md) : décisions, pièges et marche à suivre.

## Lancer le jeu

Aucune installation. Servir le dossier `jeu/` puis ouvrir la page :

```
cd jeu && python3 -m http.server 8000
```

Le jeu charge Three.js 0.160 et ses polices depuis internet. Il est prévu pour l'ordinateur, à la souris et au clavier.

## Organisation

| Fichier | Rôle |
| --- | --- |
| `jeu/sim.js` | Toutes les règles : cartes, unités, bâtiments, sorts, IA, sauvegarde. Aucun affichage, donc testable avec Node. |
| `jeu/render.js` | Affichage 3D : planète, silhouettes des quatre tribus, effets. |
| `jeu/ui.js` | Menus, commandes, panneau à onglets, plan, bilan de partie, son. |
| `jeu/lang.js` | Version anglaise. Le français reste écrit dans le code et sert de clé : `tr('texte')` ou `` tr`texte ${x}` ``. Une ligne absente s'affiche en français. |
| `jeu/touches.js` | Touches modifiables : le code parle toujours de la touche d'origine (« KeyT »), ce fichier la traduit et donne le nom à afficher. |
| `jeu/reseau.js` | Parties à plusieurs : salon par code et tours synchronisés. Seuls les ordres circulent ; chaque machine calcule la même partie, compare une empreinte et se recale sur l'hôte en cas d'écart. Liaison par la salle de la page Claude, ou directe entre navigateurs (PeerJS) ailleurs. |
| `jeu/son.js` | Bruitages synthétisés, avec délai minimal par son et budget commun en combat, et enchaînement des musiques. |
| `jeu/musique/` | Cinq morceaux mp3, composés et rendus par `outils/musique.py`. Pour en remplacer un, garder le même nom et ajuster sa durée dans `DUR` (`son.js`). |
| `jeu/index.html` | Page et styles. |

Aussi dans `jeu/` : `tuto.js`, le tutoriel de la première planète, une étape par geste ; `campagne.js`, les objectifs à étoiles et les répliques des chamanes.

## Modifier une planète

Dans `sim.js`, en coordonnées d'un monde de 128 cases (agrandies ensuite selon `k`) :

- `MAPS` : îles, chaussées, lacs, positions de départ, totems, sauvages.
- `PLAN` : échelle, statues du joueur, sources, bosquets, buts des rivales.
- `RIDGES` : chaînes de montagnes infranchissables et leurs cols.
- `RELIEF` : plateaux à rampes, rivières à gués, points forts à fortifier.

- `mission` dans `PLAN` : `captives`, `siege`, `tide`, `ally`, `race` ou `league`. `g.side` : les camps (deux tribus du même camp ne s'attaquent pas). `hate` : qui fait la guerre à qui. `FOG` : planètes sous brouillard. `ONLY` : planètes avec barques ou ballons.
- `ORDER` : ordre de la campagne (quatorze planètes).
- `UNLOCK` : une ou deux nouveautés apprises par planète. Les sorts de `RARE` ne s'apprennent jamais, ils viennent des totems.

Les découvertes de chaque planète sont dans `UNLOCK` : `b` et `s` (statues, aux places `steps`), `v` (savoir gardé dans le camp d'une rivale) et `o` (offrande, quelques charges à l'essai). Le savoir gardé et l'offrande se placent seuls. `dry: true` fait une planète sèche : le bois n'y repousse que dans les bosquets.

`deeds` pose des totems du monde (`isle`, `hill`, `drop`, `doom`), `rifts` ouvre des failles. Les planètes bonus viennent après les quatorze de la campagne : leur savoir et leurs étoiles sont dans `BONUS`.

Les chemins et les avant-postes se placent seuls. `node tests/lieux.js` signale tout lieu manquant ou inaccessible.

## Tests

```
node tests/lieux.js         # statues, totems, sources et points forts sont accessibles
node tests/traversees.js    # une troupe traverse chaque carte
node tests/coherence.js     # textes, objectifs et cartes d'accord
node tests/langue.js        # chaque texte a sa traduction anglaise
node tests/foule.js         # foules, ruelles entre huttes, sorties de bâtiments
node tests/ordres.js        # repli, déplacement, arrêt
node tests/assaut.js        # l'ordre tient : riposte puis reprise de l'assaut, reprise après un sermon, fuyards lâchés
node tests/charge.js        # recharge ouverte ou coupée, partage du mana
node tests/duels.js         # triangle des unités et armées variées
node tests/melee.js         # prêcheurs en pleine bataille, poursuites et retour en place
node tests/oisifs.js        # personne ne reste figé ou sans travail sur de vraies parties
node tests/vehicules.js     # barques et ballons, et débarquements des rivales
node tests/economie.js      # durée des chantiers et croissance de la population
node tests/scenarios.js     # ronde, escorte, vol, totems du monde, failles, planètes bonus
node tests/pression.js      # traque au Labyrinthe, sondes des tribus en guerre, débarquement sur L'Archipel
node tests/incantation.js   # la chamane lance un sort sans perdre sa route
node tests/file.js          # file d'attente devant un camp : calme et par ordre d'arrivée
node tests/prieres.js       # prier au bon totem, par les mêmes ordres que la souris
node tests/prier.js         # nombre fixe de fidèles par lieu, durées comparées aux chantiers
node tests/fosse.js         # planète 5 : la fosse et trois cracheurs en temps raisonnable
node tests/reprise.js       # les effets en cours survivent à une sauvegarde
node -r ./tests/aide/classique.js tests/fosse.js   # n'importe quel test, joué à l'échelle par défaut du jeu (grandes cartes, petites unités)
node tests/reseau.js        # deux à quatre machines calculent exactement la même partie
node tests/liaison.js       # salon, retards, pertes, départs et recalage
node tests/niveaux.js       # les seize planètes avec les réglages du vrai jeu, missions spéciales comprises
node tests/parties.js 5     # cinq minutes de partie sur chaque planète, avec sauvegarde et reprise
```

## Publier sur itch.io

`python3 outils/itch.py` construit `sporee-itch.zip`, le jeu autonome (bibliothèque 3D et polices incluses) à déposer tel quel sur itch.io.
