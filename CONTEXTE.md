# Sporée : contexte pour reprendre le travail

À lire avant toute modification. Le README décrit les fichiers et les tests ; ici, on trouve les décisions, leurs raisons et les pièges.
État au 30 décembre 2026.

## Le projet en bref

Jeu de stratégie 3D dans le navigateur, inspiré de *Populous: The Beginning*, dans un univers de champignons. On joue une chamane et sa tribu (bleue) contre une à trois rivales. Quatorze planètes de campagne, deux planètes bonus ouvertes par les étoiles, parties libres, et parties à plusieurs par code.

- **Référence :** la branche `main` du dépôt `AntoineJBQ/spor-e`. Le dossier `jeu/` est la source, tout le reste en découle.
- **Technique :** Three.js 0.160, scripts simples sans étape de construction, dans cet ordre : `lang`, `touches`, `sim`, `render`, `tuto`, `campagne`, `son`, `reseau`, `ui`.
- **Artifacts Claude (privés) :**
  - « Sporée, grandes cartes » : https://claude.ai/artifact/7G6zZeA5rpEVsMhnTvSTkk. C'est la version que l'auteur joue, à tenir à jour. Seule différence avec le dépôt : le titre de la page.
  - « Sporée » : https://claude.ai/artifact/PFAX78cj6r1YNyABNTkNf9. Version du 30 décembre au matin, avec les cartes resserrées. L'auteur n'a pas encore dit s'il faut l'aligner ou l'abandonner.
- **itch.io :** `python3 outils/itch.py` fabrique le paquet. La page n'est pas en ligne : le compte, la page et la mise en public reviennent à l'auteur.

## Ce que l'auteur a décidé

**Direction**
- Retrouver les mécaniques et les sensations du jeu d'origine. En cas de doute, chercher comment il faisait.
- Style graphique simple et lisible. Navigateur, souris et clavier. Pas de version mobile.
- Le mycélium est abandonné dans ce jeu : ne pas l'ajouter ici.
- Une ou deux nouveautés par planète. Les sorts les plus forts viennent des totems, avec une ou deux charges.

**Échelle (30 décembre)**
- Par défaut : grandes cartes, petites unités, 200 habitants par tribu, caméra basse. C'est son choix, après comparaison.
- Dans le code : `opts.small` (petites unités, 200 habitants) et `opts.tight` (cartes resserrées), réglables séparément dans les Options. À plusieurs, toujours petites unités et grandes cartes.

**Unités et combats**
- Les rivales n'ont pas de cracheurs, de prêcheurs ni d'espions avant que le joueur ait pu les découvrir. Quand une statue de la planète enseigne une unité, la rivale attend que le joueur l'ait apprise (`g.wait`, `g.kinds`).
- Ordre des découvertes inspiré du jeu d'origine, ramené de 25 à 14 planètes : guerriers à la 1, prêcheurs à la 3, cracheurs à la 5 (monde 8 sur 25 à l'origine), espions à la 7, ballons à la 8.
- Un cracheur ne blesse que sa cible, pas ses voisins.
- Les villageois se défendent quand un ennemi est tout près.
- Un ordre donné tient. À l'assaut d'un bâtiment, on riposte aux agresseurs puis on reprend (`aggressor`). Assis par un sermon, on reprend son ordre en se relevant (`hush`). En marche ou en ronde, on lâche un fuyard au bout de 16 cases (`LEASH`).
- La chamane réapparaît après un délai assez long, et le mana est rare : les sorts doivent compter.
- La chamane lance un sort sans perdre son déplacement. À portée elle ne s'arrête pas ; trop loin, elle s'approche, lance, puis reprend sa route. La téléportation annule l'ordre en cours.

**Pression sur le joueur (proposé le 30 décembre, à confirmer en jouant)**
- Le Labyrinthe : chaque enclos ouvert, sauf le dernier, lance une traque depuis la rivale la plus proche (`hunt`, `huntStep`), qui renonce après 70 secondes.
- Les Dunes et Le Continent, où les rivales se font la guerre : si personne n'attaque le joueur, la plus forte envoie une petite troupe, dès 8 min en Paisible et 7 min en Normal (`PROBE`). Rien de plus en Féroce, ni sur La Grande Faille : essayé, elle s'enlisait.
- L'Archipel, en Normal : les barques ennemies chargent dès 3 min 10 (`LANDING`), pour un premier débarquement de cinq unités vers 4 min au lieu de 5 min 30. Paisible et Féroce inchangés. Une barque en route qui frôle la rive ne débarque plus son équipage.
- Le bilan de partie note les assauts ennemis (`hist.raids`) : trois combattants ou plus à moins de 13 cases d'un bâtiment du joueur.

**Habitants et chantiers**
- Choisir des habitants (« En hutte ») ne les fait pas sortir. Seul un ordre le fait. Ne jamais les rappeler automatiquement vers un chantier.
- Les bâtisseurs remplissent la hutte qu'ils viennent de finir, sauf si un chantier militaire manque de bras.
- Devant un camp, les recrues attendent en file enroulée autour du bâtiment, par ordre d'arrivée, sans s'agiter (`standInLine`, `lineSpots`).
- Prix en bois du jeu d'origine pour les bâtiments, plus cher pour les barques et les ballons. Deux passagers par ballon.
- Bois rare, surtout sur Les Dunes, où il est l'enjeu.

**Prière**
- Un nombre fixe de fidèles par lieu, affiché sur son étiquette. Au complet, vitesse maximale ; chaque absent la divise par deux (huit fois au plus) ; en ajouter ne sert à rien. La chamane compte pour trois. Tout est dans `prayer()`, dans `sim.js`.
- Les savoirs gardés par une rivale doivent être accessibles à pied sans traverser sa base.

**Interface**
- Panneau de gauche : largeur modérée, toute la hauteur utilisée. Deux pages, à toutes les tailles d'écran (2 janvier) : bâtiments et sorts ensemble, population dans l'autre onglet. La page ne change que par un clic ou la touche N, jamais selon la sélection. Le joueur choisit lui-même quels sorts se chargent.
- Les clics dans Population s'ajoutent à la sélection et ne changent pas d'onglet.
- Chaque type de statue a sa silhouette, sa couleur et une étiquette ; le plus important doit sauter aux yeux.
- Pas de fenêtres de tutoriel ni de tracés au sol, hors du petit panneau du premier niveau.
- Sons discrets, surtout ceux des cracheurs.

## Les planètes

| Indice | Planète | Particularité |
| --- | --- | --- |
| 0 | La Clairière | tutoriel |
| 1 | Le Val aux Gués | |
| 2 | Les Deux Isthmes | découverte du temple |
| 3 | Les Trois Terrasses | |
| 4 | L'Archipel | barques, découverte de la fosse à feu |
| 5 | Les Dunes | bois rare |
| 6 | Le Labyrinthe | captifs, brouillard |
| 7 | Le Croissant de givre | siège, ballons |
| 8 | La Tourbière | marée |
| 9 | La Grande Faille | brouillard |
| 10 | La Caldeira | |
| 11 | Le Continent | alliance, brouillard |
| 12 | Le Grand Rond | course à l'Armageddon |
| 13 | Les Mille Îles | deux tribus liguées |
| 14 | L'Île engloutie | bonus, 12 étoiles, évacuation |
| 15 | La Chamane seule | bonus, 24 étoiles, aucun fidèle |

L'auteur compte à partir de 1 : sa « planète 3 » est l'indice 2.

## Pièges connus

- **Commentaire au milieu d'une ligne :** `// …` avale la suite. C'est arrivé deux fois. Vérifier avec `node --check` et relire.
- **Textes :** tout texte visible passe par `tr` et a sa ligne anglaise dans `lang.js`, au caractère près. `tests/langue.js` le vérifie.
- **Ordres :** le joueur agit seulement par `Sim.act(g, tribu, action)`, avec des numéros et non des objets. C'est ce qui permet le jeu à plusieurs.
- **Jeu à plusieurs :** chaque machine calcule la même partie. Pas de `Math.random` ni d'heure réelle dans `sim.js` : utiliser `g.rand()` et `g.time`.
- **Effets qui durent :** ce sont des données dans `g.jobs`, exécutées par `EFFECT`. Une fonction gardée en mémoire serait perdue à la sauvegarde.
- **Totems :** chacun a un numéro unique `t.no`. Des doublons ont déjà envoyé les fidèles au mauvais endroit.
- **Anciennes sauvegardes :** elles doivent rester lisibles ; donner une valeur par défaut à tout nouveau champ.
- **Échelle des tests :** par défaut, les tests jouent l'ancienne échelle. Ajouter `-r ./tests/aide/classique.js` pour celle du jeu. Passer les deux.
- **Seuils des tests :** `economie.js` tolère que dix huttes d'un coup rapportent jusqu'à deux fois plus qu'une construction suivie, à l'échelle du jeu (mesuré : 1,8). C'est un équilibre à surveiller, pas un objectif.

## Mettre à jour le jeu

1. Modifier `jeu/`, puis `node --check` sur les fichiers touchés.
2. Passer les tests, aux deux échelles.
3. Regarder le résultat à l'écran si l'affichage change :

```
pip install playwright
python3 outils/ecran/photo.py 5 300 1   # planète, secondes simulées, tribu à cadrer : écrit photo.png
python3 outils/ecran/souris.py court    # chaque commande à la souris (sans « court » : prières des 16 planètes en plus)
python3 outils/ecran/panneau.py         # panneau de gauche : rien de caché, touches, clic droit
python3 outils/ecran/tuto.py            # le tutoriel de bout en bout, finit par [True, -1]
python3 outils/ecran/duo.py room        # deux navigateurs dans la même partie
```

4. Pour l'équilibre, comparer avant et après : `node outils/mesures/population.js`, `joueur.js`, `chantier.js`, `unites.js`. `missions.js` joue chaque planète jusqu'au bout avec un joueur témoin (durée, assauts, temps morts) ; il ne mesure pas le plaisir, joue mal les îles et ne sait pas jouer La Chamane seule.
5. Envoyer sur `main`, vérifier les tests GitHub.
6. Mettre à jour l'artifact « grandes cartes » : relire sa version en ligne, puis envoyer les fichiers modifiés de `jeu/`, en gardant son titre. Il déclare la capacité `room`, nécessaire au jeu à plusieurs.
7. Refaire le paquet itch.io si besoin.

## Ce qui reste ouvert

- **Difficulté :** premier bilan reçu, planète 2 en Normal : victoire en 5 min, 123 habitants contre 30, mana plein 53 % du temps, donc trop facile. Réponse du 30 décembre : à partir de Normal et en petites unités, les rivales rallient, bâtissent, arment et attaquent plus vite (`brisk` dans `sim.js`), et le mana est réduit d'un quart. À confirmer par ses prochains bilans, les plus utiles pour régler.
- **Sensation du jeu d'origine :** il disait avoir « du mal à ressentir l'ancien jeu ». L'échelle était une piste ; s'il manque encore quelque chose, regarder le rythme, les combats, la chamane et l'ambiance.
- **Stratégie des dix huttes :** encore la plus rentable.
- **Jeu à plusieurs :** vérifié entre navigateurs d'une même machine, jamais entre deux vrais joueurs à distance.
- **Page itch.io :** les textes préparés dans Claude Docs disent encore « singleplayer » ; à corriger après un essai à deux.
- **Petits écrans :** le panneau se resserre par étapes quand la hauteur manque (`squeeze`, dans `ui.js`) et ne défile plus, jusqu'à 600 pixels de haut avec 17 sorts et tous les types d'unités. En dessous, il défile encore.

## Règles de publication

- Ne pas utiliser le nom Populous sur la page du jeu ni dans le paquet, et ne pas reprendre ses images, sons ou textes.
