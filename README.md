# Sporée

Jeu de stratégie en 3D dans le navigateur, inspiré des god games de la fin des années 90. On guide une chamane et sa tribu de champignons, de planète en planète.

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
| `jeu/ui.js` | Menus, commandes, barre de sorts, objectifs, plan, conseils, son. |
| `jeu/guide.js` | Textes et étapes de chaque planète. |
| `jeu/index.html` | Page et styles. |

## Modifier une planète

Dans `sim.js`, en coordonnées d'un monde de 128 cases (agrandies ensuite selon `k`) :

- `MAPS` : îles, chaussées, lacs, positions de départ, totems, sauvages.
- `PLAN` : échelle, statues du joueur, sources, bosquets, buts des rivales.
- `RIDGES` : chaînes de montagnes infranchissables et leurs cols.
- `RELIEF` : plateaux à rampes, rivières à gués, points forts à fortifier.

- `ORDER` : ordre de la campagne (quatorze planètes).
- `UNLOCK` : une ou deux nouveautés apprises par planète. Les sorts de `RARE` ne s'apprennent jamais, ils viennent des totems.

Les chemins et les avant-postes se placent seuls. L'itinéraire du joueur s'écrit dans `guide.js`. `node tests/itineraires.js` signale toute étape sans lieu ou inaccessible.

## Tests

```
node tests/itineraires.js   # chaque étape guidée existe et peut être atteinte
node tests/traversees.js    # une troupe traverse chaque carte
node tests/parties.js 5     # cinq minutes de partie sur chaque planète, avec sauvegarde et reprise
```
