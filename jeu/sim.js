/* Sporée : règles du jeu, sans aucun affichage.
   Le monde est une grille N x N dont les bords se rejoignent (un tore).
   Tout l'état est dans l'objet g ; step(g, dt) le fait avancer. */
/* Hors du navigateur (tests), lang.js n'est pas chargé : les textes restent en français. */
if (!globalThis.tr) globalThis.tr = (s, ...v) => typeof s === 'string' ? s : String.raw({ raw: s }, ...v);
(function (root) {
'use strict';
/* Sinus, arctangente et compagnie varient d'un navigateur à l'autre au dernier chiffre : à plusieurs, les parties divergeraient.
   On les recalcule avec + - × ÷ et √, identiques partout. */
const Math = (() => {
  const M = globalThis.Math, H = 1.5707963267948966, S = x => { const y = x * x; return x * (1 + y * (-1 / 6 + y * (1 / 120 + y * (-1 / 5040 + y * (1 / 362880 + y * (-1 / 39916800 + y / 6227020800)))))); }, C = x => { const y = x * x; return 1 + y * (-1 / 2 + y * (1 / 24 + y * (-1 / 720 + y * (1 / 40320 + y * (-1 / 3628800 + y * (1 / 479001600 - y / 87178291200)))))); };
  const sin = x => { const k = M.round(x / H), r = x - k * 1.5707963109016418 - k * 1.5893254773528196e-8, q = k & 3; return q === 0 ? S(r) : q === 1 ? C(r) : q === 2 ? -S(r) : -C(r); }, cos = x => { const k = M.round(x / H), r = x - k * 1.5707963109016418 - k * 1.5893254773528196e-8, q = k & 3; return q === 0 ? C(r) : q === 1 ? -S(r) : q === 2 ? -C(r) : S(r); };
  const at = x => { let k = 0; if (x > 0.4142135623730951) { if (x > 2.414213562373095) { k = H; x = -1 / x; } else { k = H / 2; x = (x - 1) / (x + 1); } } const h = x / (1 + M.sqrt(1 + x * x)), y = h * h; return k + 2 * h * (1 + y * (-1 / 3 + y * (1 / 5 + y * (-1 / 7 + y * (1 / 9 + y * (-1 / 11 + y * (1 / 13 + y * (-1 / 15 + y / 17)))))))); };
  const atan2 = (y, x) => { if (x === 0 && y === 0) return 0; const a = M.abs(x) >= M.abs(y) ? at(M.abs(y / x)) : H - at(M.abs(x / y)), b = x < 0 ? 2 * H - a : a; return y < 0 ? -b : b; };
  const LN2 = 0.6931471805599453, exp = x => { if (x < -700) return 0; const k = M.round(x / LN2), r = x - k * LN2; let t = 1, e = 1; for (let i = 1; i < 14; i++) { t *= r / i; e += t; } let p = 1; const b = k < 0 ? 0.5 : 2; for (let i = M.abs(k); i > 0; i--) p *= b; return e * p; };
  const log = x => { let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < 0.75) { x *= 2; k--; } const z = (x - 1) / (x + 1), y = z * z; let t = z, e = 0; for (let i = 1; i < 32; i += 2) { e += t / i; t *= y; } return 2 * e + k * LN2; };
  return { PI: M.PI, abs: M.abs, ceil: M.ceil, floor: M.floor, imul: M.imul, max: M.max, min: M.min, round: M.round, sign: M.sign, sqrt: M.sqrt, random: M.random, sin, cos, atan2, exp, log, log2: x => log(x) / LN2, pow: (a, b) => a <= 0 ? 0 : exp(b * log(a)), hypot: (a, b, c) => M.sqrt(a * a + b * b + (c ? c * c : 0)) };
})();
const WILD = 9;
/* Taille du monde : 128 ou 256 cases de côté (toujours une puissance de deux) */
let N = 128, HALF = 64, SH = 7, MK = 127, BK = 31;
function setSize(n) { N = n; HALF = n / 2; SH = Math.round(Math.log2(n)); MK = n - 1; BK = (n >> 2) - 1; }

/* Camps : deux tribus du même camp ne s'attaquent pas (alliée du Continent, ligue des Mille Îles) */
let SIDE = null;
const enemy = (a, b) => a !== b && !(SIDE && a >= 0 && b >= 0 && SIDE[a] != null && SIDE[a] === SIDE[b]);

/* ---------- Réglages d'équilibrage ---------- */
const KIND = { // reach : les corps se repoussent à 1,1, une allonge plus courte ne touche jamais
  brave:    { nom: tr('Fidèle'),    hp: 50,  dmg: 6,  spd: 3.2, reach: 1.35 },
  warrior:  { nom: tr('Guerrier'),  hp: 140, dmg: 17, spd: 3.2, reach: 1.6 },
  fire:     { nom: tr('Cracheur'),  hp: 80,  dmg: 18, spd: 3.1, reach: 9 },
  preacher: { nom: tr('Prêcheur'),  hp: 80,  dmg: 7,  spd: 3.0, reach: 1.4 },
  spy:      { nom: tr('Espion'),    hp: 60,  dmg: 9,  spd: 3.6, reach: 1.4 },
  shaman:   { nom: tr('Chamane'),   hp: 190, dmg: 14, spd: 3.8, reach: 1.45 },
  wild:     { nom: tr('Sauvage'),   hp: 40,  dmg: 0,  spd: 1.4, reach: 1.0 }
};
const BUILD = { // bois : quantités du jeu d'origine pour les bâtiments ; barques et ballons plus chers
  circle:  { nom: tr('Rond de sorcières'), r: 2.2, wood: 0, hp: 9999 },
  hut:     { nom: tr('Hutte'),          r: 1.7, wood: 3, hp: 260 },
  tower:   { nom: tr('Tour de guet'),   r: 1.1, wood: 5, hp: 220 },
  war:     { nom: tr('Camp guerrier'),  r: 2.2, wood: 8, hp: 420, trains: 'warrior',  mana: 22 },
  fire:    { nom: tr('Fosse à feu'),    r: 2.2, wood: 8, hp: 420, trains: 'fire',     mana: 32 },
  temple:  { nom: tr('Temple'),         r: 2.2, wood: 8, hp: 420, trains: 'preacher', mana: 34 },
  spy:     { nom: tr('Repaire'),        r: 2.0, wood: 8, hp: 380, trains: 'spy',      mana: 28 },
  port:    { nom: tr('Chantier naval'), r: 2.0, wood: 5, hp: 360, makes: 'boat',    vwood: 7 },
  hangar:  { nom: tr('Atelier à ballons'), r: 2.1, wood: 11, hp: 360, makes: 'balloon', vwood: 8 }
};
const VEH = { boat: { nom: tr('Barque'), cap: 5, spd: 5.2, hp: 240 }, balloon: { nom: tr('Ballon'), cap: 2, spd: 4.6, hp: 150 } };
const HUT = { cap: [0, 3, 4, 5], room: [0, 3, 6, 9], wood: [0, 4, 5, 0], birth: [0, 34, 27, 21], nom: ['', tr('Petite hutte'), tr('Hutte moyenne'), tr('Grande hutte')] };
const SPELL = {
  blast:     { nom: tr('Souffle'),       cost: 26,  max: 4, range: 9,  r: 3.4 },
  convert:   { nom: tr('Conversion'),    cost: 26,  max: 4, range: 9,  r: 4.5 },
  lightning: { nom: tr('Éclair'),        cost: 110,  max: 3, range: 12, r: 1.6 },
  swarm:     { nom: tr('Essaim'),        cost: 60,  max: 4, range: 12, r: 2.8 },
  invis:     { nom: tr('Invisibilité'),  cost: 95,  max: 3, range: 10, r: 4 },
  shield:    { nom: tr('Bouclier'),      cost: 115,  max: 3, range: 10, r: 4 },
  bridge:    { nom: tr('Pont de terre'), cost: 120,  max: 4, range: 15, r: 2 },
  tornado:   { nom: tr('Tornade'),       cost: 190,  max: 2, range: 12, r: 2.5 },
  swamp:     { nom: tr('Marécage'),      cost: 190,  max: 2, range: 11, r: 3 },
  flatten:   { nom: tr('Aplanir'),       cost: 140,  max: 3, range: 11, r: 5.5 },
  quake:     { nom: tr('Séisme'),        cost: 270, max: 2, range: 13, r: 6 },
  hypno:     { nom: tr('Hypnose'),       cost: 280, max: 2, range: 11, r: 3.6 },
  ghost:     { nom: tr('Armée fantôme'), cost: 80,  max: 3, range: 11, r: 2 },
  teleport:  { nom: tr('Téléportation'), cost: 220,  max: 2, range: 45, r: 2.6 },
  rage:      { nom: tr('Rage'),          cost: 180,  max: 3, range: 10, r: 4 },
  erosion:   { nom: tr('Érosion'),       cost: 340, max: 2, range: 13, r: 6 },
  firestorm: { nom: tr('Pluie de feu'),  cost: 420, max: 2, range: 14, r: 7 },
  angel:     { nom: tr('Ange de la mort'), cost: 600, max: 1, range: 14, r: 2 },
  volcano:   { nom: tr('Volcan'),        cost: 650, max: 1, range: 13, r: 7 },
  arma:      { nom: tr('Armageddon'),    cost: 1000, max: 1, range: 16, r: 9 }
};
const POPMAX = 100, ALLB = Object.keys(BUILD).filter(k => k !== 'circle'), ALLS = Object.keys(SPELL), LEARN = ALLS.filter(k => !['hypno', 'rage', 'teleport', 'firestorm', 'angel', 'volcano', 'arma'].includes(k));

/* ---------- Planètes ----------
   isles [x, z, rayon] · paths [ax, az, bx, bz, largeur] · lakes [x, z, rayon] · peaks [x, z, rayon, hauteur]
   starts : la première place est celle du joueur · totems [x, z, sort offert, rituels possibles, charges par rituel] */
const ring = (n, r, f) => [...Array(n)].map((_, i) => f(64 + Math.cos(i / n * 6.2832) * r, 64 + Math.sin(i / n * 6.2832) * r, i));
const MAPS = [
  { nom: tr('La Clairière'), foes: [1], biome: 'prairie', seed: 11, tree: 1, isles: [[42, 64, 25], [82, 64, 25]], peaks: [[62, 48, 9, 2.6]], lakes: [[62, 80, 5]], starts: [[34, 64], [92, 64]], totems: [[64, 64, 'lightning', 1, 2]], packs: [[52, 64, 8]], txt: tr('Une seule île, une seule rivale. Idéale pour prendre la main.') },
  { nom: tr('Les Deux Isthmes'), foes: [2], biome: 'prairie', seed: 7, tree: 1, isles: [[34, 34, 21], [94, 94, 21], [94, 34, 15], [34, 94, 15]], paths: [[34, 34, 94, 34, 4.6], [94, 94, 94, 34, 4.6]], starts: [[34, 34], [94, 94]], totems: [[96, 32, 'quake', 1, 1]], packs: [[34, 94, 9], [39, 89, 8], [28, 97, 8], [89, 30, 5], [98, 39, 5]], txt: tr('Deux langues de terre mènent au totem. Une île sauvage attend qui saura la rejoindre.') },
  { nom: tr('L’Archipel'), foes: [3], biome: 'tropique', seed: 23, tree: 1.1, isles: [[30, 30, 20], [98, 98, 20], [64, 64, 13], [98, 30, 14], [30, 98, 14], [64, 18, 7], [64, 110, 7]], starts: [[30, 30], [98, 98]], totems: [[64, 64, 'volcano', 1, 1]], packs: [[98, 30, 9], [94, 34, 7], [30, 98, 9], [34, 94, 7], [64, 68, 5]], txt: tr('Rien que des îles. Ponts de terre et barques décident de la partie.') },
  { nom: tr('Les Dunes'), foes: [1, 2], biome: 'desert', seed: 31, tree: 0.55, isles: [[64, 64, 47]], lakes: [[64, 62, 9], [42, 84, 5], [86, 40, 5]], peaks: [[48, 48, 8, 2.4], [82, 80, 9, 2.6]], starts: [[32, 44], [98, 54], [56, 98]], totems: [[64, 82, 'firestorm', 1, 1]], packs: [[50, 62, 7], [78, 64, 7], [66, 44, 6]], txt: tr('Un vaste continent aride, peu d’arbres. Le bois vaut de l’or.') },
  { nom: tr('Le Croissant de givre'), foes: [3, 1], biome: 'neige', seed: 44, tree: 1.2, isles: [[27, 64, 20], [40, 36, 17], [68, 24, 19], [40, 92, 17], [70, 106, 19], [82, 64, 10]], peaks: [[34, 46, 9, 3.4], [34, 82, 9, 3.4]], starts: [[26, 64], [76, 23], [78, 106]], totems: [[84, 64, 'teleport', 1, 2]], packs: [[44, 34, 7], [44, 94, 7], [82, 60, 5]], txt: tr('Les cols enneigés allongent la portée des sorts. Tiens les hauteurs.') },
  { nom: tr('La Tourbière'), foes: [2, 3], biome: 'automne', seed: 58, tree: 1.3, isles: [[64, 64, 50]], lakes: [[64, 64, 7], [46, 50, 5], [82, 52, 5], [50, 78, 5], [80, 80, 6], [64, 36, 5], [40, 66, 4], [90, 66, 4], [66, 94, 4]], starts: [[34, 32], [98, 36], [64, 106]], totems: [[64, 50, 'hypno', 1, 2]], packs: [[56, 62, 7], [72, 68, 7], [66, 82, 5], [48, 40, 5]], txt: tr('Entre les mares, les passages sont étroits. Parfait pour les pièges.') },
  { nom: tr('La Caldeira'), foes: [1, 2, 3], biome: 'volcan', seed: 63, tree: 0.8, meteors: 38, isles: [...ring(8, 41, (x, z) => [x, z, 16]), [64, 64, 14]], paths: [[64, 64, 100, 64, 3.6], [64, 64, 28, 64, 3.6]], peaks: [], starts: [[64, 22], [105, 72], [64, 106], [23, 72]], totems: [[64, 64, 'volcano', 1, 2]], packs: [[90, 34, 7], [36, 34, 7], [90, 94, 6], [36, 94, 6]], txt: tr('Un anneau de cendres sous une pluie de météores. Au centre, le totem du volcan.') },
  { nom: tr('Le Grand Rond'), foes: [1, 2, 3], biome: 'crepuscule', seed: 77, tree: 1, isles: [[32, 32, 22], [96, 32, 22], [96, 96, 22], [32, 96, 22], [64, 64, 12]], paths: [[32, 32, 96, 32, 4.2], [96, 32, 96, 96, 4.2], [96, 96, 32, 96, 4.2], [32, 96, 32, 32, 4.2], [64, 64, 32, 32, 3.2]], starts: [[32, 32], [96, 32], [96, 96], [32, 96]], totems: [[66, 66, 'arma', 1, 1]], packs: [[60, 58, 6], [40, 38, 5], [88, 40, 5], [88, 88, 5], [40, 88, 5]], txt: tr('Quatre continents, toutes les magies. La dernière tribu debout hérite du monde.') }
];
MAPS.push(
  { nom: tr('Le Continent'), size: 256, foes: [1, 2, 3], biome: 'prairie', seed: 91, tree: 2.6, isles: [[128, 128, 90]], lakes: [[128, 100, 12], [92, 140, 9], [166, 134, 10], [128, 164, 9], [100, 82, 7], [158, 178, 7]], peaks: [[98, 112, 14, 3], [160, 100, 14, 3], [140, 146, 13, 2.8], [106, 176, 12, 2.6]], starts: [[66, 76], [190, 76], [186, 186], [68, 182]], totems: [[128, 128, 'hypno', 1, 2], [128, 62, 'firestorm', 1, 2], [128, 196, 'angel', 1, 1]], packs: [[104, 66, 8], [152, 70, 8], [200, 128, 9], [54, 128, 9], [104, 200, 8], [150, 196, 8], [118, 122, 7], [142, 116, 7]], txt: tr('Un continent immense. L’espace pour bâtir loin, s’étendre de tour en tour et manœuvrer.') },
  { nom: tr('Les Mille Îles'), size: 256, foes: [3, 1, 2], biome: 'tropique', seed: 97, tree: 2.2, isles: [[58, 58, 27], [198, 58, 27], [198, 198, 27], [58, 198, 27], [128, 128, 24], [128, 48, 17], [208, 128, 17], [128, 208, 17], [48, 128, 17], [96, 96, 11], [160, 96, 11], [160, 160, 11], [96, 160, 11], [92, 58, 8], [164, 58, 8], [198, 94, 8], [198, 164, 8], [164, 198, 8], [92, 198, 8], [58, 164, 8], [58, 94, 8]], starts: [[58, 58], [198, 58], [198, 198], [58, 198]], totems: [[128, 128, 'volcano', 1, 1], [96, 96, 'rage', 1, 2]], packs: [[128, 48, 9], [208, 128, 9], [128, 208, 9], [48, 128, 9], [96, 96, 6], [160, 96, 6], [160, 160, 6], [96, 160, 6], [120, 136, 8]], txt: tr('Vingt et une îles sur une mer immense. Ponts, barques et ballons deviennent indispensables.') }
);
MAPS.push(
  { nom: tr('Le Val aux Gués'), foes: [1], biome: 'automne', seed: 103, tree: 1.1, isles: [[44, 64, 27], [86, 64, 26], [65, 64, 22]], starts: [[32, 62], [98, 66]], totems: [[76, 62, 'tornado', 1, 1]], packs: [[52, 64, 8], [44, 40, 6], [80, 86, 7]], txt: tr('Une rivière, deux gués. Qui les tient choisit la bataille.') },
  { nom: tr('Les Trois Terrasses'), foes: [2], biome: 'prairie', seed: 111, tree: 1.1, isles: [[64, 64, 45]], starts: [[31, 64], [99, 60]], totems: [[65, 64, 'hypno', 1, 1]], packs: [[40, 84, 8], [64, 84, 7], [64, 44, 6]], txt: tr('Trois terrasses séparées par deux murailles. On ne passe que par les portes.') },
  { nom: tr('Le Labyrinthe'), foes: [1, 3], biome: 'crepuscule', seed: 127, tree: 1.1, isles: [[64, 64, 48]], starts: [[27, 58], [103, 56], [56, 101]], totems: [[78, 72, 'rage', 1, 2]], packs: [[34, 82, 8], [56, 30, 7], [78, 30, 6], [54, 66, 6]], txt: tr('Des murs de roche et des brèches étroites. Le chemin le plus court n’est pas le plus sûr.') },
  { nom: tr('La Grande Faille'), foes: [1, 3], biome: 'desert', seed: 139, tree: 0.9, isles: [[64, 64, 50]], starts: [[34, 36], [94, 36], [64, 102]], totems: [[90, 84, 'firestorm', 1, 1], [38, 84, 'teleport', 1, 2]], packs: [[50, 28, 7], [28, 52, 7], [40, 92, 7], [66, 78, 7]], txt: tr('Une faille coupe le monde en deux. Un seul pont naturel, tout le monde le veut.') }
);
/* ---------- Plan de chaque niveau ----------
   k : échelle (1 = monde de 128 cases, au-delà = monde de 256) · steps : statues, de la plus sûre à la plus risquée, réservées au joueur
   springs : sources de mana à tenir · groves : bosquets riches en bois · aims : buts de chaque rivale, dans l'ordre de foes
   Buts : rush attaque tôt · spring tient les sources · turtle se fortifie puis frappe fort · expand s'étend par des tours
          raid harcèle les huttes · hunt traque ta chamane · feud s'en prend d'abord aux autres rivales */
const PLAN = [
  { k: 1, time: tr('8 à 10 min'), steps: [[44, 54], [44, 82]], springs: [], groves: [[26, 78]], aims: [['turtle']], but: tr('Apprends à grandir : deux statues de ton côté, puis un col à prendre avant la base des Amanites.') },
  { k: 1, time: tr('10 à 12 min'), steps: [[46, 26], [20, 47], [84, 40]], springs: [[62, 34]], groves: [[34, 94]], aims: [['spring']], but: tr('Apprends le Pont de terre, va chercher les sauvages de l’île d’en face, puis force le col.') },
  { k: 1.25, time: tr('12 à 15 min'), steps: [[22, 40], [42, 24], [64, 20]], springs: [[98, 30], [30, 98]], groves: [[98, 36], [36, 98]], aims: [['raid', 'spring']], but: tr('Rien que de l’eau entre vous : ponts de terre ou barques, à toi de choisir ta route.') },
  { k: 1.4, time: tr('15 min'), steps: [[22, 54], [47, 32], [66, 52]], springs: [[44, 76], [80, 64]], groves: [[30, 64], [90, 78]], aims: [['rush'], ['expand', 'spring']], but: tr('Le bois est rare : avance de bosquet en bosquet avant que les Girolles n’occupent les oasis.') },
  { k: 1.4, time: tr('15 à 18 min'), steps: [[22, 56], [34, 94], [79, 58]], springs: [[46, 28], [48, 98]], groves: [[30, 76]], aims: [['raid', 'feud'], ['rush', 'feud']], but: tr('Tes rivales se détestent. Profite de leur guerre pour rejoindre l’îlot central en ballon.') },
  { k: 1.5, time: '18 min', steps: [[24, 44], [72, 62]], springs: [[50, 48], [84, 62], [50, 88]], groves: [[30, 60], [84, 86]], aims: [['turtle', 'spring'], ['hunt']], but: tr('Trois sources entre les mares, et des Cortinaires qui traquent ta chamane. Ne la laisse pas seule.') },
  { k: 1.45, time: '20 min', steps: [[52, 26], [56, 60]], springs: [[94, 36], [34, 36], [94, 94], [34, 94]], groves: [[84, 28]], aims: [['rush'], ['turtle'], ['hunt', 'spring']], but: tr('Une source sépare chaque tribu de sa voisine. Au cœur du cratère, la statue du Volcan.') },
  { k: 1.6, time: tr('20 à 25 min'), steps: [[24, 38], [57, 59]], springs: [[64, 32], [96, 64], [64, 96], [32, 64]], groves: [[36, 24], [92, 100]], aims: [['rush', 'feud'], ['expand'], ['hunt', 'spring']], but: tr('Quatre tribus, quatre passages, une source sur chacun. L’Armageddon attend au centre.') },
  { time: tr('25 min et plus'), springs: [[128, 90], [90, 128], [168, 128], [128, 172]], groves: [[84, 98], [176, 98], [172, 160], [88, 164]], aims: [['rush'], ['expand', 'spring'], ['raid', 'spring']], but: tr('Étends-toi de tour en tour et tiens les quatre sources du cœur.') },
  { time: tr('25 min et plus'), springs: [[128, 48], [208, 128], [128, 208], [48, 128]], groves: [[96, 96], [160, 160]], aims: [['raid', 'spring'], ['rush'], ['expand', 'spring']], but: tr('Chaque île médiane abrite une source. Qui tient la mer tient le mana.') }
];
PLAN.push(
  { k: 1, time: '10 min', steps: [[42, 46], [40, 82]], springs: [[82, 84]], groves: [[24, 76]], aims: [['raid']], but: tr('La rivière te protège : tiens les deux gués, puis traverse en force.') },
  { k: 1.25, time: '12 min', steps: [[36, 44]], springs: [[65, 90], [65, 38]], groves: [[30, 82]], aims: [['expand', 'spring']], but: tr('Trois terrasses, deux murailles. Prends celle du milieu avant les Girolles.') },
  { k: 1.4, time: tr('15 min'), steps: [[30, 38], [54, 46]], springs: [[56, 62], [78, 40]], groves: [[30, 80]], aims: [['rush'], ['raid', 'hunt']], but: tr('Des brèches étroites entre les murs : espionne, leurre, et frappe là où personne ne regarde.') },
  { k: 1.5, time: '18 min', steps: [[22, 48]], springs: [[44, 52], [84, 52], [64, 80]], groves: [[30, 24]], aims: [['rush', 'feud'], ['turtle', 'spring']], but: tr('Un seul pont naturel sur la faille. Le Séisme peut le détruire, le Pont de terre en refaire un.') }
);
/* Chaînes de montagnes infranchissables : [ax, az, bx, bz, largeur, hauteur, cols], un col = [position 0 à 1 le long de la chaîne, demi-largeur] */
const RIDGES = [
  [[64, 40, 64, 92, 5, 6.5, [[0.47, 4.2], [0.2, 2]]]],
  [[78, 77, 112, 77, 4.6, 6.5, [[0.47, 3]]]],
  [],
  [[65, 45, 66, 16, 5, 6.5, [[0.5, 3]]], [55, 70, 20, 86, 5, 6.5, [[0.33, 3.4]]], [74, 70, 100, 96, 5, 6.5, [[0.5, 3]]]],
  [[12, 45, 50, 47, 5, 7, [[0.52, 2.8]]], [12, 83, 50, 81, 5, 7, [[0.52, 2.8]]]],
  [[64, 31, 64, 12, 5, 6.5, [[0.5, 2.8]]], [41, 71, 16, 82, 5, 6.5, [[0.45, 2.8]]], [89, 71, 112, 82, 5, 6.5, [[0.45, 2.8]]]],
  [45, 135, 225, 315].map(a => { const c = Math.cos(a * Math.PI / 180), q = Math.sin(a * Math.PI / 180); return [64 + c * 25, 64 + q * 25, 64 + c * 60, 64 + q * 60, 4.5, 6.5, [[0.46, 3.2]]]; }),
  [],
  [[128, 86, 128, 34, 7, 8, [[0.46, 4.6]]], [84, 128, 34, 128, 7, 8, [[0.5, 4]]], [174, 128, 224, 128, 7, 8, [[0.5, 4]]], [128, 178, 128, 224, 7, 8, [[0.4, 4.6]]]],
  [],
  [],
  [[50, 14, 50, 114, 5, 7, [[0.3, 3], [0.72, 2.4]]], [80, 14, 80, 114, 5, 7, [[0.5, 3.2]]]],
  [[42, 20, 42, 74, 4.6, 7, [[0.42, 2.2]]], [66, 46, 66, 112, 4.6, 7, [[0.36, 2.2]]], [90, 14, 90, 78, 4.6, 7, [[0.62, 2.2]]]],
  [[64, 12, 64, 52, 5, 7, [[0.55, 3]]]]
];
/* mesas [x, z, rayon, hauteur, rampes en degrés (0 = est, 90 = sud)] : plateaux à falaises, on n'y monte que par les rampes
   rivers [ax, az, bx, bz, demi-largeur, gués] : un gué = [position 0 à 1, demi-largeur]
   sites [x, z, nom] : points forts où une tour change la partie */
const RELIEF = [
  { mesas: [[44, 82, 6.5, 2.8, [270]], [84, 46, 6.5, 3, [100]]], sites: [[59, 64, tr('le Col du Milieu')]] },
  { mesas: [[96, 32, 7.5, 3, [180, 75]], [20, 47, 5, 2.6, [0]]], sites: [[93, 33, tr('le Belvédère')]] },
  { mesas: [[64, 64, 7, 3, [180, 0]], [96, 28, 5.5, 2.8, [200]]], sites: [[40, 40, tr('la Pointe sud')]] },
  { mesas: [[64, 82, 7.5, 3.2, [270, 150]], [86, 74, 5.5, 3, [200]], [47, 32, 5.5, 2.8, [120]]], sites: [[60, 31, tr('le Col du Nord')], [47, 73, tr('le Col de la Source')]] },
  { mesas: [[84, 64, 6, 3, [180]], [34, 94, 5, 2.6, [270]]], sites: [[32, 50, tr('le Col du Nord')], [32, 77, tr('le Col du Sud')]] },
  { mesas: [[64, 50, 6, 2.8, [180, 0]], [84, 94, 6, 3, [250]]], rivers: [[46, 50, 40, 66, 1.7, [[0.5, 1.8]]], [40, 66, 50, 78, 1.7, [[0.5, 1.8]]], [82, 52, 90, 66, 1.7, [[0.5, 1.8]]], [90, 66, 80, 80, 1.7, [[0.5, 1.8]]], [46, 50, 64, 36, 1.7, [[0.45, 1.8]]]], sites: [[54, 43, tr('le Gué du Nord')], [43, 58, tr('le Gué de l’Ouest')]] },
  { mesas: [[64, 64, 7.5, 3.2, [0, 180]]], sites: [[90, 32, tr('le Col de l’Est')], [38, 32, tr('le Col de l’Ouest')]] },
  { mesas: [[66, 66, 7, 3, [225]], [47, 24, 5.5, 3, [110]], [24, 47, 5.5, 3, [340]]], sites: [[47, 26, tr('le Belvédère de l’Est')], [26, 47, tr('le Belvédère du Sud')]] },
  { mesas: [[128, 128, 10, 3.2, [0, 90, 180, 270]], [92, 96, 8, 3, [300]], [160, 164, 8, 3, [120]]], rivers: [[128, 100, 92, 140, 2.4, [[0.5, 2.6]]], [128, 100, 166, 134, 2.4, [[0.5, 2.6]]], [92, 140, 128, 164, 2.4, [[0.5, 2.6]]], [166, 134, 128, 164, 2.4, [[0.5, 2.6]]]], sites: [[108, 118, tr('le Gué de l’Ouest')], [120, 60, tr('le Col du Nord')]] },
  { mesas: [[128, 128, 9, 3.2, [45, 225]], [128, 46, 7, 3, [180]]], sites: [[74, 66, tr('la Pointe est')]] },
  { mesas: [[40, 82, 6, 2.8, [270]], [86, 44, 6, 3, [90]]], rivers: [[65, 34, 65, 96, 2.2, [[0.27, 2.2], [0.72, 2.2]]]], sites: [[58, 50, tr('le Gué du Nord')], [58, 78, tr('le Gué du Sud')]] },
  { mesas: [[65, 64, 6.5, 3, [180, 0]]], sites: [[55, 44, tr('la Première Porte')], [75, 64, tr('la Seconde Porte')]] },
  { mesas: [[78, 72, 6, 3, [90, 270]], [54, 46, 5, 2.6, [90]]], sites: [[38, 43, tr('la Brèche')], [38, 78, tr('le Grand Détour')]] },
  { mesas: [[90, 84, 6.5, 3, [200]], [38, 84, 6, 3, [340]]], rivers: [[2, 64, 126, 64, 3.4, [[0.5, 4.8, 3.1]]]], sites: [[59, 34, tr('le Col')], [60, 57, tr('le Pont naturel')]] }
];
/* Ordre de la campagne : les listes ci-dessus sont rangées dans leur ordre d'écriture, on les remet ici dans l'ordre de jeu */
const ORDER = [0, 10, 1, 11, 2, 3, 12, 4, 5, 13, 6, 8, 7, 9];
for (const L of [MAPS, PLAN, RIDGES, RELIEF]) { const c = L.slice(); ORDER.forEach((o, i) => { L[i] = c[o]; }); }
/* Placement des tribus, inspiré des cartes d'origine : le joueur n'est pas toujours au milieu.
   hate { tribu: sa cible } : une guerre entre rivales. Elles s'y consacrent tant que leur cible vit, sauf si le joueur les provoque. */
Object.assign(MAPS[5], { starts: [[27, 62], [94, 35], [94, 91]], lakes: [[63, 64, 7], [40, 98, 4], [112, 64, 4]], peaks: [], totems: [[66, 34, 'firestorm', 1, 1]], packs: [[56, 50, 7], [58, 80, 7], [34, 42, 6], [78, 52, 5]], txt: tr('Deux tribus se font la guerre à l’est. Toi, tu es à l’ouest, derrière une crête à deux passages.') });
Object.assign(PLAN[5], { steps: [[26, 44], [28, 86]], springs: [[92, 63], [56, 66]], groves: [[24, 76], [78, 78]], hate: { 1: 2, 2: 1 }, aims: [['rush'], ['expand', 'spring']], but: tr('Deux rivales se disputent la source de l’est. Grandis à l’abri, puis choisis ton moment : aider l’une, achever l’autre, ou cueillir la gagnante.') });
RIDGES[5] = [[45, 16, 47, 112, 5, 6.8, [[0.29, 3], [0.71, 3]]], [70, 63, 116, 63, 5, 6.5, [[0.48, 4]]]];
RELIEF[5] = { mesas: [[66, 34, 6.5, 3, [90]], [66, 92, 6, 3, [270]], [28, 86, 5, 2.6, [270]]], sites: [[40, 44, tr('le Col du Nord')], [40, 84, tr('le Col du Sud')]] };
Object.assign(MAPS[9], { starts: [[62, 100], [34, 36], [94, 36]], txt: tr('Une faille coupe le monde en deux. Au nord, deux tribus s’entre-déchirent. Au sud, il n’y a que toi.') });
Object.assign(PLAN[9], { steps: [[44, 104]], springs: [[64, 82], [44, 54], [84, 54]], hate: { 1: 3, 3: 1 }, aims: [['rush'], ['spring']], but: tr('Tout le sud est à toi, avec ses deux totems. La guerre du nord finira par désigner une gagnante, et elle passera le Pont naturel.') });
RELIEF[9].sites = [[64, 72, tr('le Pont naturel')], [64, 34, tr('le Col')]];
Object.assign(MAPS[11], { starts: [[66, 76], [190, 76], [128, 130], [184, 186]], totems: [[66, 186, 'hypno', 1, 2], [128, 62, 'firestorm', 1, 2], [128, 196, 'angel', 1, 1]], txt: tr('Une tribu retranchée au centre, deux autres qui veulent sa peau. Toi, tu es dans un coin, pour l’instant oublié.') });
Object.assign(PLAN[11], { hate: { 1: 2, 3: 2 }, aims: [['rush'], ['turtle', 'spring'], ['raid', 'spring']], but: tr('La citadelle du centre est assiégée de deux côtés. Laisse-la tomber et prends sa place, ou sauve-la pour occuper tes ennemies.') });
RELIEF[11].mesas = [[66, 186, 9, 3.2, [315]], [92, 96, 8, 3, [300]], [160, 164, 8, 3, [120]]];
MAPS[12].paths.push([64, 64, 96, 32, 3.2], [64, 64, 96, 96, 3.2], [64, 64, 32, 96, 3.2]);
Object.assign(MAPS[12], { txt: tr('Quatre continents, trois routes chacun, et une colline en escalier au milieu. Tout le monde la veut.') }); PLAN[12].but = tr('Chaque tribu a trois routes : deux vers ses voisines, une vers la colline centrale et son Armageddon. Garde les trois.');
RELIEF[12].mesas[0] = [64, 64, 8, 3.4, [45, 135, 225, 315]]; MAPS[12].totems = [[64, 64, 'arma', 1, 1]];
/* Les Dunes : la planète du bois. Presque rien ne pousse hors des oasis, et les plus belles sont entre les tribus. */
Object.assign(MAPS[5], { tree: 0.1, dry: true, txt: tr('Un désert où rien ne pousse, sauf autour de cinq oasis. Deux rivales s’y font la guerre à l’est.') });
Object.assign(PLAN[5], { groves: [[24, 76], [40, 43], [56, 80], [78, 78], [76, 40]], but: tr('Le bois vaut de l’or. Une seule oasis est à toi, les autres sont au-delà de la crête. Un arbre abattu ne revient presque pas : avance d’oasis en oasis, et garde celles que tu prends.') });
/* Cohérence : chaque texte dit ce que la carte montre, chaque rivale joue selon son caractère, deux planètes voisines n'ont pas le même décor */
PLAN[0].aims = [['rush']]; MAPS[2].biome = 'crepuscule';
PLAN[2].but = tr('Apprends le Pont de terre, va chercher les sauvages de l’île d’en face, puis tiens le Belvédère avant de forcer la porte des Girolles.');
MAPS[3].txt = tr('Deux murailles, une porte dans chacune, et les deux sources sur la terrasse du milieu.');
MAPS[4].txt = tr('Un totem de Volcan sur l’île centrale, une source sur deux îles voisines, et une rivale tout au bout.');
PLAN[8].steps = [PLAN[8].steps[0], [28, 52]];
MAPS[8].txt = tr('Des mares, des gués, et une eau qui ne s’arrêtera pas de monter.');
MAPS[10].txt = tr('Un anneau de cendres sous une pluie de météores. Au centre, le totem du Volcan.'); PLAN[10].but = tr('Une source sépare chaque tribu de sa voisine. Au cœur du cratère, le totem du Volcan attend une tribu assez forte pour prier sous les météores.');
MAPS[13].txt = tr('Une quinzaine d’îles sur une mer immense. Ponts, barques et ballons deviennent indispensables.');
/* Les trois dernières planètes ont leur mission : une alliée, une course, une ligue */
Object.assign(PLAN[11], { mission: 'ally', time: tr('20 à 25 min'), but: tr('La tribu du centre est attaquée de deux côtés, et elle te demande de l’aide. Sauve-la et élimine ses deux ennemies. Si elle tombe, tu perds.') });
MAPS[11].txt = tr('Une citadelle au centre, assiégée de deux côtés. Toi, tu es dans un coin, et tu es son seul espoir.');
Object.assign(PLAN[12], { mission: 'race', aims: [['spring'], ['expand'], ['hunt', 'spring']], time: '20 min', but: tr('La première tribu à prier assez longtemps au totem central déclenche l’Armageddon et gagne. Ta progression est gardée d’une prière à l’autre, celle des rivales aussi : prie, protège, et chasse-les de la colline.') });
Object.assign(PLAN[13], { mission: 'league', aims: [['spring'], ['rush'], ['expand', 'spring']], time: tr('30 min et plus'), but: tr('La bataille finale. Les trois chamanes ont fait la paix entre elles, contre toi. Elles attaquent ensemble : abats-les une par une.') });
MAPS[13].txt = tr('Une quinzaine d’îles sur une mer immense, et trois tribus liguées contre la tienne.');
MAPS[7].totems = [[84, 64, 'firestorm', 1, 2]]; MAPS[7].packs[2][2] = 16;
Object.assign(MAPS[10], { rifts: 75, meteors: 90, txt: tr('Un anneau de cendres qui se fend. Au centre, le totem du Volcan.') }); PLAN[10].but = tr('Des failles s’ouvrent sans prévenir près des bases, et la lave suit une demi-minute plus tard : referme-les avec Aplanir. Au cœur du cratère attend le totem du Volcan.');
PLAN[4].deeds = [{ k: 'isle', d: 24, r: 9, n: 10 }]; PLAN[8].deeds = [{ k: 'hill', d: 30, r: 9 }]; PLAN[9].deeds = [{ k: 'drop', d: 28, r: 7, to: [64, 64] }]; PLAN[13].deeds = [{ k: 'isle', d: 26, r: 12, n: 14 }];
/* Planètes à mission : on n'y gagne pas en éliminant tout le monde (en campagne seulement) */
Object.assign(PLAN[6], { mission: 'captives', time: tr('10 à 15 min'), cages: [[32, 84, 2], [50, 34, 3], [58, 82, 4], [76, 46, 5]], but: tr('Ta tribu est prisonnière, ta chamane est seule. Libère les quatre groupes de captifs : élimine leurs gardes, puis approche-toi.') });
Object.assign(PLAN[7], { mission: 'siege', time: '12 min', but: tr('Deux tribus se liguent contre toi. Tiens douze minutes derrière tes deux cols, avec au moins une hutte debout. L’îlot du large, à portée de ballon, garde des sauvages et deux Pluies de feu.') });
Object.assign(PLAN[8], { mission: 'tide', time: '13 min', but: tr('L’eau monte et noiera les terres basses. Gagne les hauteurs, et sois encore quinze quand elle s’arrêtera.') });
/* Planètes bonus : deux scénarios à part, inspirés des niveaux « From the Depths » et « Solo » du jeu d'origine */
MAPS.push(
  { nom: tr('L’Île engloutie'), foes: [3], biome: 'crepuscule', seed: 211, tree: 1, isles: [[26, 66, 15], [66, 100, 21], [104, 40, 20], [70, 62, 12]], starts: [[26, 66], [104, 40]], totems: [[80, 106, 'firestorm', 1, 1]], packs: [[60, 96, 8], [74, 108, 7]], txt: tr('Une petite île condamnée, un refuge au sud, et une rivale bien installée au nord-est.') },
  { nom: tr('La Chamane seule'), foes: [1, 2, 3], biome: 'neige', seed: 223, tree: 0.8, isles: [[24, 64, 12], [60, 30, 17], [102, 62, 17], [60, 100, 17]], paths: [[24, 64, 60, 30, 4]], starts: [[24, 64], [60, 30], [102, 62], [60, 100]], totems: [], packs: [], txt: tr('Trois petites îles, trois tribus, et une chamane sans personne.') }
);
PLAN.push(
  { k: 1, mission: 'flee', time: '20 min', steps: [], springs: [[66, 112]], groves: [[56, 106], [76, 94]], aims: [['raid']], deeds: [{ k: 'isle', near: [66, 100], d: 14, r: 9, n: 12 }, { k: 'doom', near: [70, 62], d: 4, r: 26, to: [104, 40], long: 5 }], but: tr('Ton île sombre. Deux barques t’attendent : embarque ta tribu et gagne le refuge du sud avant que tout ne disparaisse. Entre les deux, sur l’îlot du milieu, un totem bien gardé peut rendre la pareille à la rivale.') },
  { k: 1, mission: 'solo', time: tr('25 min et plus'), steps: [], springs: [], groves: [], aims: [[], [], []], but: tr('Aucun fidèle, aucun mana, et quelques vies seulement. Les obélisques donnent des sorts et se rechargent lentement. Vaincs les trois tribus l’une après l’autre, et prends-leur de quoi passer à l’île suivante.') }
);
RIDGES.push([], []); RELIEF.push({ mesas: [], sites: [] }, { mesas: [], sites: [] });
const OBELISKS = [[0, 9, [['lightning', 3], ['blast', 4], ['swarm', 2]]], [1, 13, [['tornado', 1], ['swarm', 3], ['ghost', 2]]], [2, 13, [['hypno', 2], ['lightning', 3], ['shield', 2]]], [3, 13, [['firestorm', 1], ['quake', 1], ['lightning', 2]]]];
const passes = M => (M.ridges || []).flatMap(([a, b, c, d, , , l]) => l.map(([t]) => ({ x: a + (c - a) * t, z: b + (d - b) * t })));
/* Échelle classique (small) : corps plus petits et plus serrés, 200 habitants par tribu, naissances plus rapides. Les grandes cartes peuvent en plus être resserrées (tight). */
const TINY = 0.72, small0 = () => !!root.SPOREE_SMALL, tight0 = () => small0() && !root.SPOREE_VAST, big = new Map();
function mapOf(i, tight = tight0()) { // tight : grande carte resserrée
  const P = PLAN[i], F = RELIEF[i], M = Object.assign({ rivers: [] }, MAPS[i], P, { ridges: RIDGES[i] }, F), K = P.k > 1 && tight ? 1 + (P.k - 1) * 0.45 : P.k, key = i + (tight ? 's' : ''); if (!K || K === 1) return M; if (big.has(key)) return big.get(key);
  const c = v => Math.round(128 + (v - 64) * K), B = Object.assign({}, M, { size: 256, tree: M.tree * K * K, isles: M.isles.map(([x, z, r]) => [c(x), c(z), r * K]), paths: (M.paths || []).map(([a, b, d, e, w]) => [c(a), c(b), c(d), c(e), w * (1 + (K - 1) * 0.5)]), lakes: (M.lakes || []).map(([x, z, r]) => [c(x), c(z), r * (1 + (K - 1) * 0.8)]), peaks: (M.peaks || []).map(([x, z, r, h]) => [c(x), c(z), r * K, h * 1.1]), starts: M.starts.map(([x, z]) => [c(x), c(z)]), totems: M.totems.map(([x, z, ...q]) => [c(x), c(z), ...q]), packs: M.packs.flatMap(([x, z, n]) => [[c(x), c(z), n], [c(x) + 9, c(z) - 6, 5]]), steps: P.steps.map(([x, z, q]) => [c(x), c(z), q]), springs: P.springs.map(([x, z]) => [c(x), c(z)]), cages: P.cages && P.cages.map(([x, z, n]) => [c(x), c(z), n]), ridges: RIDGES[i].map(([a, b, d, e, w, h, l]) => [c(a), c(b), c(d), c(e), w * 1.15, h, l.map(([t, q]) => [t, q * 1.2])]), mesas: F.mesas.map(([x, z, r, h, a]) => [c(x), c(z), r * (1 + (K - 1) * 0.6), h, a]), rivers: (F.rivers || []).map(([a, b, d, e, w, l]) => [c(a), c(b), c(d), c(e), w * 1.15, l]), sites: F.sites.map(([x, z, n]) => [c(x), c(z), n]), deeds: P.deeds && P.deeds.map(d => Object.assign({}, d, d.to ? { to: d.to.map(c) } : {})), groves: P.groves.map(([x, z]) => [c(x), c(z)]) });
  big.set(key, B); return B;
}
/* Tempérament des tribus : 0 = joueur, 1 = Amanites, 2 = Girolles, 3 = Cortinaires.
   first / pause : délai avant la première attaque et entre deux vagues · army : taille d'une vague · kinds : proportions de l'armée */
const HUTS = ['hut', 'hut', 'hut', 'hut', 'hut'];
const STYLE = [
  { first: 1, pause: 1, army: 9, mana: 1, birth: 1, kinds: { warrior: 5, fire: 3, preacher: 2 }, plan: ['hut', 'hut', 'war', 'hut', 'temple', 'hut', 'fire', 'hut', 'tower', ...HUTS.slice(2), 'tower', 'hut', 'hut'], extra: [] },
  { first: 0.88, pause: 0.85, army: 7, mana: 0.85, birth: 0.94, kinds: { warrior: 7, fire: 3 }, plan: ['hut', 'war', 'hut', 'hut', 'fire', 'hut', 'hut', 'war', 'hut', 'tower', 'hut', 'hut'], extra: [] },
  { first: 1.25, pause: 1.35, army: 11, mana: 0.9, birth: 1, kinds: { warrior: 5, fire: 2, preacher: 3 }, plan: ['hut', 'hut', 'hut', 'temple', 'hut', 'hut', 'war', 'hut', 'tower', 'hut', 'hut', 'fire', 'hut', 'hut', 'tower', 'hut'], extra: ['temple'] },
  { first: 1.05, pause: 0.95, army: 9, mana: 1.5, birth: 1.08, kinds: { warrior: 4, fire: 5, spy: 1.5 }, plan: ['hut', 'hut', 'fire', 'hut', 'war', 'hut', 'spy', 'hut', 'hangar', 'tower', 'hut', 'hut', 'tower', 'hut'], extra: ['fire', 'spy', 'hangar'] }
];
/* Campagne : du neuf sur chaque planète jusqu'à l'avant-dernière, comme dans le jeu d'origine.
   b, s : ce qu'enseignent les statues, de la plus sûre à la plus risquée · v : un savoir de plus, gardé par la rivale who à l'écart de son camp ; elle s'en sert déjà
   o : une offrande, quelques charges d'un sort qu'on n'apprendra que plus tard. RARE : jamais appris, seulement par les totems. */
const RARE = ['rage', 'teleport', 'arma'], HEAVY = ['hypno', 'firestorm', 'angel', 'volcano'];
const UNLOCK = [
  { s: ['blast', 'convert'], b: ['hut', 'war', 'tower'] },
  { s: ['swarm', 'lightning'], b: [], v: { id: 'lightning', who: 1 } },
  { s: ['bridge'], b: ['temple'], o: ['tornado', 2] }, // comme dans le jeu d'origine : le temple tôt, la fosse au tiers de la campagne
  { s: ['tornado'], b: [], o: ['invis', 2] },
  { s: [], b: ['port', 'fire'] },
  { s: ['flatten', 'invis'], b: [], v: { id: 'invis', who: 2 }, o: ['shield', 2] },
  { s: ['ghost'], b: ['spy'], o: ['swamp', 2] },
  { s: ['shield'], b: ['hangar'], o: ['quake', 1] },
  { s: ['swamp'], b: [], o: ['erosion', 1] },
  { s: ['quake', 'hypno'], b: [], v: { id: 'hypno', who: 3 } },
  { s: ['erosion', 'firestorm'], b: [], v: { id: 'firestorm', who: 1 } },
  { s: ['angel'], b: [], v: { id: 'angel', who: 3 }, o: ['teleport', 2] },
  { s: ['volcano'], b: [], v: { id: 'volcano', who: 1 }, o: ['rage', 2] },
  { s: [], b: [] }, { s: [], b: [] }, { s: [], b: [] }
];
/* Planètes bonus : hors campagne, ouvertes par les étoiles, avec un savoir fixe */
const BONUS = { 14: { stars: 12, s: ['blast', 'convert', 'swarm', 'lightning', 'bridge', 'tornado', 'shield'], b: ['hut', 'war', 'tower', 'fire', 'temple', 'port'] }, 15: { stars: 24, s: [], b: [] } };
/* Ce que le joueur sait en arrivant sur la planète i ; le reste s'apprend en priant devant les statues. */
const START = { s: ['blast', 'convert'], b: ['hut'] };
/* Barques et ballons : seulement là où l'eau ou les îles leur donnent un rôle. Brouillard : planètes à explorer. */
const ONLY = { port: [4, 8, 12, 13, 14], hangar: [7, 9, 10, 13] }, FOG = [6, 9, 11], fits = (m, b) => !ONLY[b] || m == null || ONLY[b].includes(m);
const knownAt = i => BONUS[i] ? { s: [...BONUS[i].s], b: [...BONUS[i].b] } : i ? { s: UNLOCK.slice(0, i).flatMap(u => u.s), b: UNLOCK.slice(0, i).flatMap(u => u.b).filter(b => fits(i, b)) } : START;
const lessons = i => { const k = knownAt(i), l = [...UNLOCK[i].b.filter(b => !k.b.includes(b)).map(id => ({ id, b: true })), ...UNLOCK[i].s.filter(s => !k.s.includes(s) && !(UNLOCK[i].v && UNLOCK[i].v.id === s)).map(id => ({ id }))], n = Math.min(3, l.length), out = [...Array(n)].map(() => []); l.forEach((x, j) => out[j % n].push(x)); return out; };
/* Les sorts dévastateurs restent rares chez les rivales : celle qui garde le savoir sur sa planète, puis une chacune à la bataille finale */
const mayUse = (m, who, k) => !HEAVY.includes(k) || UNLOCK[m].v && UNLOCK[m].v.id === k && UNLOCK[m].v.who === who || m === 13 && { 1: 'firestorm', 2: 'hypno', 3: 'angel' }[who] === k;
const known = (i, k) => BONUS[i] ? i === 15 ? k === 's' ? ['blast', 'lightning', 'swarm'] : ['hut', 'war', 'tower', 'fire', 'temple'] : [...BONUS[i][k]] : UNLOCK.slice(0, i + 1).flatMap(u => u[k]).filter(b => fits(i, b));

/* ---------- Géométrie du tore ---------- */
const wrap = v => ((v % N) + N) % N;
const wd = (a, b) => { let d = (b - a) % N; if (d > HALF) d -= N; else if (d < -HALF) d += N; return d; };
const dist = (a, b) => Math.hypot(wd(a.x, b.x), wd(a.z, b.z));
const I = (x, z) => ((z & MK) << SH) | (x & MK);
const cell = p => I(Math.round(p.x), Math.round(p.z));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

function heightAt(g, x, z) {
  const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0, H = g.H;
  const a = H[I(x0, z0)], b = H[I(x0 + 1, z0)], c = H[I(x0, z0 + 1)], d = H[I(x0 + 1, z0 + 1)];
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}
function disc(cx, cz, r, fn) {
  const R = Math.ceil(r) + 1, bx = Math.round(cx), bz = Math.round(cz);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const d = Math.hypot(bx + i - cx, bz + j - cz);
    if (d <= r) fn(I(bx + i, bz + j), d, bx + i, bz + j);
  }
}


/* ---------- Création du monde ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noiseLayer(R, base) { let period = base; // bruit de valeur qui se raccorde aux bords
  period = base * N / 128; const v = new Float32Array(period * period).map(() => R() * 2 - 1), k = base / 128;
  return (x, z) => {
    x *= k; z *= k; const a = Math.floor(x), b = Math.floor(z), u = smooth(x - a), w = smooth(z - b);
    const q = (i, j) => v[((j % period + period) % period) * period + ((i % period + period) % period)];
    return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - w) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * w;
  };
}

function terrain(map, seed, tight) {
  const M = mapOf(map, tight), was = N; setSize(M.size || 128); const out = shape(M, seed); out.N = N; setSize(was); return out;
}
function shape(M, seed) {
  const R = rng(seed || M.seed), n1 = noiseLayer(R, 8), n2 = noiseLayer(R, 20), n3 = noiseLayer(R, 44), H = new Float32Array(N * N);
  const seg = (x, z, [ax, az, bx, bz]) => { const dx = wd(ax, bx), dz = wd(az, bz), px = wd(ax + dx / 2, x) + dx / 2, pz = wd(az + dz / 2, z) + dz / 2, t = clamp((px * dx + pz * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - dx * t, pz - dz * t); };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const p = { x, z }, w = n1(x, z) * 5 + n2(x, z) * 2.5, w2 = n2(x, z) * 3; let f = -9;
    for (const [cx, cz, r] of M.isles) f = Math.max(f, (r - dist(p, { x: cx, z: cz }) + w) / 7);
    for (const s of M.paths || []) f = Math.max(f, (s[4] - seg(x + w2 * 0.6, z + w2 * 0.6, s)) / 7);
    for (const [cx, cz, r] of M.lakes || []) f = Math.min(f, (dist(p, { x: cx, z: cz }) - r + w * 0.4) / 5);
    let h = f > 0 ? 2.6 * smooth(f / 1.3) + 0.12 : Math.max(-3, f * 3.2);
    if (f > 0.7) h += smooth((f - 0.7) / 1.2) * (Math.max(0, n2(x, z)) * 4.2 + n3(x, z) * 0.5);
    if (f > 0) for (const [cx, cz, r, a] of M.peaks || []) h += a * smooth(1 - dist(p, { x: cx, z: cz }) / r);
    if (h > 0) for (const q of M.ridges || []) { // la chaîne s'efface au niveau des cols
      const [ax, az, bx, bz, w, a, l] = q, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), wob = n2(x, z) * 1.1, px = wd(ax + dx / 2, x) + dx / 2, pz = wd(az + dz / 2, z) + dz / 2, t = (px * dx + pz * dz) / (L * L), d = Math.hypot(px - dx * clamp(t, 0, 1), pz - dz * clamp(t, 0, 1)) + wob * 0.6; if (d > w) continue;
      let k = 1; for (const [c, g] of l) k = Math.min(k, smooth((Math.abs(t - c) * L - g) / 2.6)); h += a * smooth(1 - Math.max(0, d) / w) * k * (0.9 + n3(x, z) * 0.15) * smooth(h / 0.7); }
    if (h > 0) for (const [cx, cz, cr, a, l] of M.mesas || []) { // plateau : bord abrupt, sauf face aux rampes
      const dx = wd(cx, x), dz = wd(cz, z), d = Math.hypot(dx, dz) + n2(x, z) * 0.7; if (d > cr + 7) continue; let ramp = 0;
      for (const g of l) { const c = Math.cos(g * Math.PI / 180), q = Math.sin(g * Math.PI / 180), al = dx * c + dz * q, off = Math.abs(dx * q - dz * c); if (al > 0) ramp = Math.max(ramp, 1 - smooth((off - 2) / 1.2)); }
      const wall = smooth((cr - d) / 1.7 + 0.5), slope = clamp((cr + 5.5 - d) / 6.5, 0, 1), k = Math.max(wall, ramp * slope), flat = Math.min(2.4, h) + a; if (k > 0) h += (flat - h) * k * smooth(h / 0.8); }
    if (h > 0) for (const [ax, az, bx, bz, w, l] of M.rivers || []) {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), px = wd(ax + dx / 2, x) + dx / 2, pz = wd(az + dz / 2, z) + dz / 2, t = (px * dx + pz * dz) / (L * L), d = Math.hypot(px - dx * clamp(t, 0, 1), pz - dz * clamp(t, 0, 1)) + n2(x, z) * 0.7; if (d > w + 4) continue;
      let ford = 0, up = 1.35; for (const [c, g, e] of l) { ford = Math.max(ford, 1 - smooth((Math.abs(t - c) * L - g) / 1.6)); up = e || up; } const bed = -0.9 + ford * up, k = 1 - smooth((d - w) / 3.6); h += (Math.min(h, bed) - h) * k; }
    H[I(x, z)] = h;
  }
  return { H, R, n2 };
}
/* Bois : une forêt nourrit un village, pas dix. Un arbre regagne une bûche en deux minutes ; un arbre abattu ne revient que par un jeune plant, bien plus tard. */
const WOODS = 135, REGROW = 0.02, SAPLING = 16;
function newGame(opts) {
  opts = Object.assign({ map: 1, level: 1, foes: 9, spells: LEARN, builds: ALLB, ease: 0, learn: -1 }, opts); if (!opts.demo) opts.builds = opts.builds.filter(b => fits(opts.map, b));
  const small = opts.small == null ? small0() : !!opts.small, M = mapOf(opts.map, opts.tight == null ? tight0() : !!opts.tight); setSize(M.size || 128); const who = [0, ...(opts.who || M.foes)], { H, R, n2 } = shape(M, opts.seed), nt = Math.min(M.starts.length, who.length, 1 + opts.foes);
  const g = {
    N, large: !!M.size, small, popmax: small ? 200 : M.size ? 130 : 100, map: opts.map, biome: M.biome, meteors: M.meteors || 0, riftEvery: M.rifts || 0, rifts: [], level: opts.level, demo: !!opts.demo, rand: R, time: 0, nextId: 1, H,
    L: new Float32Array(N * N), S: new Float32Array(N * N), W: new Float32Array(N * N), walk: new Uint8Array(N * N), sail: new Uint8Array(N * N), comp: new Int16Array(N * N),
    mission: opts.mission && M.mission || null, cages: [], tide: opts.mission && M.mission === 'tide' ? { max: 2.6, from: 90, to: 750, now: 0, t: 0 } : null,
    navVer: 0, bVer: 0, bmap: new Int16Array(N * N), navDirty: true, navT: 0, texDirty: true, fields: new Map(), units: [], buildings: [], vehicles: [], trees: [], shots: [], tornados: [], swarms: [], angels: [], jobs: [], omens: [], rings: [], fx: [], buckets: [],
    lavaT: 0, lavaOn: 0, treeT: 0, winner: null, totems: [], springs: [], alertT: -99, builds: opts.builds,
    tribes: M.starts.slice(0, nt).map(([x, z], i) => ({
      id: i, who: who[i], aims: i ? M.aims[Math.min(M.aims.length - 1, opts.who ? (M.foes.indexOf(who[i]) >= 0 ? M.foes.indexOf(who[i]) : i - 1) : i - 1)] : [], builds: i ? [...new Set([...opts.builds, ...(opts.learn < 0 || opts.learn > 2 ? STYLE[who[i]].extra.filter(b => fits(opts.map, b) && (opts.learn < 0 || known(opts.learn, 'b').includes(b))) : [])])] : opts.learn < 0 ? [...opts.builds] : [...knownAt(opts.learn).b], ai: i > 0 && !(opts.humans && opts.humans.includes(i)) || !!opts.demo, human: !!(opts.humans && opts.humans.includes(i)), base: { x, z }, mult: i && !(opts.humans && opts.humans.includes(i)) ? [0.65, 1, 1.25][opts.level] * (1 - opts.ease * 0.25) * STYLE[who[i]].mana : 1, allow: new Set(opts.learn < 0 ? opts.spells : i ? opts.spells.filter(k => mayUse(opts.learn, who[i], k)) : knownAt(opts.learn).s),
      income: 0, shaman: null, respawn: 0, out: false, lost: 0, kills: 0, converted: 0, built: 0, casts: 0, pop: 0, room: 10,
      spells: Object.fromEntries(ALLS.map(k => [k, { n: 0, m: 0, on: true }])),
      brain: { t: i * 0.27, nextB: 0, wave: 0, attackAt: [480, 330, 180][opts.level] * STYLE[who[i]].first + opts.ease * 120 + (i > 1 ? (i - 1) * 70 : 0), attacking: false, army: STYLE[who[i]].army + (opts.level > 1 ? 1 : 0), foe: 0 }
    }))
  };
  for (const t of g.tribes) { t.spells.convert.n = 3; t.spells.blast.n = 2; }
  for (const t of g.tribes) level(g, t.base.x, t.base.z, 8, 2.2, 1, 7);
  for (const [x, z, gift, left, n] of M.totems) { level(g, x, z, 2.7, Math.max(1.6, heightAt(g, x, z)), 1, 1.3); g.totems.push({ k: g.totems.length, x, z, gift, n: n || 1, left, prog: 0, r: 1.4, by: -1, pray: [] }); }
  g.wait = opts.learn >= 0 ? UNLOCK[opts.learn].b.filter(b => BUILD[b].trains && b !== 'war') : []; // ce qu'une statue enseigne ici, la rivale ne s'en sert qu'une fois que le joueur l'a appris
  if (opts.learn >= 0) g.kinds = new Set(['shaman', 'brave', 'warrior', ...known(opts.learn, 'b').filter(b => !g.wait.includes(b)).map(b => BUILD[b].trains).filter(Boolean)]);
  g.multi = !!opts.humans; g.side = opts.humans && opts.side || null; if (g.mission === 'ally') { const a = g.tribes.find(t => t.id && t.who === 2); g.side = g.tribes.map(t => t.id === a.id ? 0 : t.id); } if (g.mission === 'league') g.side = g.tribes.map(t => t.id ? 1 : 0); if (g.mission === 'race') g.race = g.tribes.map(() => 0); SIDE = g.side;
  if (g.mission === 'league') { const T0 = g.tribes[0]; for (let i = 0; i < 12; i++) addUnit(g, 0, i < 8 ? 'brave' : i < 10 ? 'warrior' : 'fire', T0.base.x - 5 + i, T0.base.z + 6); T0.spells.lightning.n = 2; T0.spells.hypno.n = 1; T0.gifted = new Set(['hypno']); }
  if (g.mission === 'league') g.tribes.forEach(t => { if (t.id) t.brain.attackAt = [900, 780, 600][g.level]; });
  for (const t of g.tribes) { const h = t.id && (M.hate || {})[t.who], q = h && g.tribes.find(q => q.id && q.who === h); if (q && !g.multi && (!g.mission || g.mission === 'ally')) { t.hate = q.id; if (g.large) { t.brain.attackAt += 150; if (!q.dug) { q.dug = true; for (let i = 0; i < (g.mission === 'ally' ? 16 : 8); i++) addUnit(g, q.id, i % 8 < 5 ? 'brave' : i > 8 ? 'fire' : 'warrior', q.base.x - 3 + i, q.base.z + 5); } } } }
  for (const t of g.tribes) { const B = t.brain, a = t.aims; if (a.includes('rush')) { B.attackAt *= 0.88; B.army -= 1; } if (a.includes('turtle')) { B.attackAt *= 1.3; B.army += 4; } if (g.N > 128) B.attackAt += 30; }
  updateNav(g);
  /* points d'intérêt : posés sur la terre praticable la plus proche de l'endroit prévu */
  const snap = (x, z, free = 6) => { let best = null, bd = 1e9; disc(x, z, 16, (i, d) => { const p = { x: i & MK, z: i >> SH }; if (d < bd && g.walk[i] && H[i] > 0.6 && H[i] < 6 && ![...g.totems, ...g.springs].some(t => dist(t, p) < free) && !g.tribes.some(t => dist(t.base, p) < 11)) { bd = d; best = p; } }); return best; };
  M.springs.forEach(([x, z], k) => { const p = snap(x, z); if (p) { level(g, p.x, p.z, 2.6, Math.max(0.9, heightAt(g, p.x, p.z)), 1, 3); g.springs.push({ k, x: p.x, z: p.z, r: 1.6, by: -1, hold: 0, claim: -1 }); } });
  if (opts.learn >= 0) lessons(opts.learn).forEach((gifts, k) => { // une étape = une statue, placée à la main dans PLAN
    const [x, z] = M.steps[k] || M.steps[M.steps.length - 1], p = snap(x, z, 5); if (!p) { for (const q of gifts) q.b ? g.tribes[0].builds.push(q.id) : g.tribes[0].allow.add(q.id); return; }
    level(g, p.x, p.z, 2.3, heightAt(g, p.x, p.z), 1, 1.3); g.totems.push({ k, x: p.x, z: p.z, gifts, left: 1, prog: 0, r: 1.4, by: -1, pray: [], statue: true });
  });
  if (opts.learn >= 0) { const U = UNLOCK[opts.learn], B0 = g.tribes[0].base, C0 = g.comp[cell(B0)], stone = (p, o) => { level(g, p.x, p.z, 2.3, Math.max(0.9, heightAt(g, p.x, p.z)), 1, 1.3); g.totems.push(Object.assign({ k: 5, x: p.x, z: p.z, left: 1, prog: 0, r: 1.4, by: -1, pray: [], statue: true }, o)); };
    const far = (p, d) => [...g.totems, ...g.springs, ...M.steps && M.steps.map(([x, z]) => ({ x, z })) || []].every(t => dist(t, p) > d), pick = (score) => { let best = null, bs = 1e9; for (let z = 0; z < N; z += 2) for (let x = 0; x < N; x += 2) { const i = I(x, z), p = { x, z }; if (!g.walk[i] || H[i] < 0.8 || H[i] > 5.5) continue; const q = score(p, i); if (q != null && q < bs) { bs = q; best = p; } } return best; };
    if (U.o) { const p = pick((p, i) => { const d = dist(p, B0); return d < 17 || d > 34 || g.comp[i] !== C0 || g.tribes.some(t => t.id && dist(t.base, p) < 34) || !far(p, 9) || g.tide && H[i] < g.tide.max + 0.5 ? null : Math.abs(d - 24) * 0.4 + (p.x * 7 + p.z * 13) % 5; }); if (p) stone(p, { gifts: [{ id: U.o[0], n: U.o[1] }], offer: true }); }
    for (const D of M.deeds || []) { let to = null; const isl = D.near && D.d < 6, O = D.near ? { x: D.near[0], z: D.near[1] } : B0, CO = g.comp[cell(O)]; // l'effet, puis la pierre qui le déclenche
      if (D.to) to = { x: D.to[0], z: D.to[1] }; else if (D.k === 'isle') { let bs = 1e9; for (let z = 0; z < N; z += 2) for (let x = 0; x < N; x += 2) { const p = { x, z }, d = dist(p, O); if (d < 24 || d > 60 || H[I(x, z)] > -0.6) continue; let ok = true, near1 = 99; disc(x, z, D.r + 4, (i, e) => { if (H[i] > -0.2) { if (e < D.r - 1) ok = false; near1 = Math.min(near1, e); } }); const q = Math.abs(d - 34) + near1 * 0.3; if (ok && q < bs) { bs = q; to = p; } } }
      else if (D.k === 'hill') to = pick((p, i) => { const d = dist(p, O); return d < 11 || d > 26 || g.comp[i] !== CO || H[i] > 2 || !far(p, 9) ? null : d + H[i] * 3; });
      if (!to) continue; const p = pick((p, i) => { const d = dist(p, O); return d < (isl ? 0 : D.d - 9) || d > D.d + 12 || g.comp[i] !== CO || g.tribes.some(t => t.id && dist(t.base, p) < (isl ? 20 : 30)) || !far(p, 9) || dist(p, to) < (isl ? 0 : D.r + 6) || g.tide && H[i] < g.tide.max + 0.5 ? null : Math.abs(d - D.d) + (p.x * 3 + p.z * 11) % 4; }); if (p) stone(p, { deed: { k: D.k, x: to.x, z: to.z, r: D.r, n: D.n || 0, long: D.long || 1 } }); }
  }
  updateNav(g);
  const nTree = Math.round(WOODS * M.tree);
  for (let i = 0; i < 2600 * M.tree + 1500 && g.trees.length < nTree; i++) {
    const x = R() * N, z = R() * N, h = heightAt(g, x, z);
    if (h < 0.6 || h > 5 || n2(x + 40, z) < -0.05 && R() < 0.8) continue;
    if (g.tribes.some(t => dist(t.base, { x, z }) < 8) || [...g.totems, ...g.springs].some(t => dist(t, { x, z }) < 4)) continue;
    addTree(g, x, z, 1 + R() * 3);
  }
  for (const [x, z] of M.groves) for (let i = 0; i < 15; i++) { const a = R() * 7, d = Math.sqrt(R()) * 5.5, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; if (heightAt(g, p.x, p.z) > 0.5 && g.walk[cell(p)] && ![...g.totems, ...g.springs].some(t => dist(t, p) < 3)) addTree(g, p.x, p.z, 4 + R() * 3); } // bosquets anciens : deux fois plus de bois par arbre
  if (M.dry) g.dry = M.groves.map(([x, z]) => ({ x, z, r: 9 })); // oasis : le seul bois qui repousse vite
  g.maxTrees = g.trees.length + 10;
  for (const t of g.tribes) for (let i = 0, k = 0; i < 200 && k < (M.dry ? 5 : 14); i++) { const a = R() * 7, r = 8.5 + R() * 6, x = t.base.x + Math.cos(a) * r, z = t.base.z + Math.sin(a) * r, h = heightAt(g, x, z); if (h > 0.6 && h < 4.5) { addTree(g, x, z, 3 + R()); k++; } } // du bois garanti près de chaque base
  for (const t of g.tribes) {
    const c = addBuilding(g, t.id, 'circle', t.base.x, t.base.z); c.done = 1; c.prep = 1; t.circle = c;
    t.shaman = addUnit(g, t.id, 'shaman', t.base.x, t.base.z + 3);
    if (t.id || g.mission !== 'captives' && g.mission !== 'solo') for (let i = 0; i < (g.small && g.mission !== 'flee' ? 12 : 7); i++) addUnit(g, t.id, 'brave', t.base.x + Math.cos(i) * 4, t.base.z + Math.sin(i) * 4);
  }
  /* Avant-postes : une tour gardée par une poignée d'unités, à mi-chemin et jamais près du joueur */
  if (opts.posts !== false && g.mission !== 'solo' && g.mission !== 'flee') for (const T of g.tribes.slice(1)) {
    const cols = passes(M), P = g.tribes[0].base, all = dist(T.base, P); let best = null, bs = 1e9;
    for (let z = 0; z < N; z += 2) for (let x = 0; x < N; x += 2) { const p = { x, z }, i = I(x, z); if (!g.walk[i] || H[i] < 0.6 || H[i] > 5) continue; const d0 = dist(p, P), dT = dist(p, T.base);
      if (d0 < Math.max(32, all * 0.48) || dT < 17 || dT > all * 0.75 || g.tribes.some(q => dist(q.base, p) < (q === T ? 17 : 30)) || g.totems.some(t => t.statue && dist(t, p) < 19) || g.buildings.some(b => b.outpost && dist(b, p) < 24)) continue;
      const q = Math.abs(d0 - all * 0.56) + Math.abs(dT - all * 0.45) * 0.6 + (g.comp[i] === g.comp[cell(T.base)] ? 0 : 14) + (g.comp[i] === g.comp[cell(P)] ? 0 : 6) - (g.springs.some(s => dist(s, p) < 9) ? 7 : 0) - (cols.some(c => { const d = dist(c, p); return d > 5 && d < 10 && d0 > dist(c, P); }) ? 12 : 0) + (M.packs.some(([a, b]) => dist({ x: a, z: b }, p) < 17) ? 5 : 0); if (q < bs && canPlace(g, 'tower', x, z)) { bs = q; best = p; } }
    if (!best) continue; const h = Math.max(0.8, heightAt(g, best.x, best.z)); level(g, best.x, best.z, 2.4, h, 1, 3); g.trees = g.trees.filter(t => dist(t, best) > 2.6);
    const b = addBuilding(g, T.id, 'tower', best.x, best.z); b.done = b.prep = 1; b.wood = b.need; b.outpost = true; b.max = b.hp = 340; b.home = T.id; T.postAt = { x: b.x, z: b.z };
    if (!g.kinds || g.kinds.has('fire')) { const w = addUnit(g, T.id, 'fire', b.x, b.z); set(w, 'man', { b }); w.inB = b; b.inside.push(w); } garrison(g, T, b, Math.max(1, [2, 3, 5][opts.level] - (opts.ease ? 1 : 0) + (opts.map > 8 ? 2 : opts.map > 4 ? 1 : 0)));
  }
  for (const T of g.tribes) if (T.id) T.ease = opts.ease; // premières planètes : elle rallie peu à peu, et laisse des sauvages au joueur
  g.rally = opts.learn >= 0 && opts.learn < 6 && opts.level < 2 ? opts.learn : null;
  if (opts.learn >= 0 && UNLOCK[opts.learn].v) placeVault(g, UNLOCK[opts.learn].v, opts);
  roads(g); g.sites = (M.sites || []).map(([x, z, nom]) => ({ x, z, nom })); updateNav(g);
  const pack = (cx, cz, n) => { for (let i = 0; i < n; i++) { const a = R() * 7, r = R() * 3.5, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (g.walk[cell({ x, z })]) addUnit(g, WILD, 'wild', x, z); } };
  if (g.mission !== 'solo') for (const t of g.tribes) for (let i = 0, k = 0; i < 60 && k < 3; i++) { const a = R() * 7, r = 10 + R() * 5, p = { x: t.base.x + Math.cos(a) * r, z: t.base.z + Math.sin(a) * r }; if (g.comp[cell(p)] && g.comp[cell(p)] === g.comp[cell(t.base)]) { pack(p.x, p.z, 6); k++; } }
  if (g.mission !== 'captives') for (const p of M.packs) pack(...p);
  if (g.mission === 'captives') { // des enclos gardés, de plus en plus près des rivales
    g.units = g.units.filter(u => u.t !== WILD || dist(u, g.tribes[0].base) > 26); g.tribes[0].spells.lightning.n = [3, 2, 1][g.level]; g.tribes[0].spells.blast.n = 4;
    M.cages.forEach(([x, z, n], k) => { const p = snap(x, z, 5) || { x, z }; level(g, p.x, p.z, 2.6, Math.max(0.9, heightAt(g, p.x, p.z)), 1, 2); g.trees = g.trees.filter(t => dist(t, p) > 4); const c = { k, x: p.x, z: p.z, prog: 0, free: false }; g.cages.push(c);
      for (let i = 0; i < 10; i++) { const a = i * 0.7, u = addUnit(g, 0, 'brave', p.x + Math.cos(a) * (i ? 0.95 : 0), p.z + Math.sin(a) * (i ? 0.95 : 0)); u.st = 'captive'; u.o = { x: u.x, z: u.z, c }; }
      const R = g.tribes.slice(1).sort((a, b) => dist(a.base, p) - dist(b.base, p))[0], ks = R.who === 3 ? ['warrior', 'fire', 'warrior', 'warrior', 'fire'] : ['warrior', 'warrior', 'warrior', 'fire', 'warrior']; for (let i = 0; i < Math.max(1, n + g.level - 2 - (k < 2 && g.level < 2 ? 1 : 0)); i++) { const a = i * 1.7 + 0.5, u = addUnit(g, R.id, ks[i % 5], p.x + Math.cos(a) * 3.6, p.z + Math.sin(a) * 3.6); u.post = { x: u.x, z: u.z, cage: 1 }; } });
    updateNav(g); for (const t of g.tribes) if (t.id) t.brain.attackAt = Math.max(t.brain.attackAt, [720, 600, 480][g.level]);
  }
  if (g.mission === 'flee') { const B = g.tribes[0].base; g.flee = { x: B.x, z: B.z, r: 26, from: [40, 25, 15][g.level], to: [190, 135, 105][g.level], t: 0, home: false }; for (let i = 0; i < 2; i++) floatBoat(g, 0, B.x + 8, B.z + 8); for (let i = 0; i < 18; i++) addUnit(g, 0, i < 12 ? 'brave' : i < 16 ? 'warrior' : 'fire', B.x - 4 + i % 9, B.z + 5 + (i / 9 | 0)); g.tribes[1].brain.attackAt = Math.max(g.tribes[1].brain.attackAt, 480);
    const D = g.totems.find(t => t.deed && t.deed.k === 'doom'); if (D) for (let i = 0; i < 300; i++) { const a = i * 2.4, r = 4.5 + i * 0.03, x = wrap(D.x + Math.cos(a) * r), z = wrap(D.z + Math.sin(a) * r); if (!canPlace(g, 'tower', x, z)) continue; const T = g.tribes[1], b = addBuilding(g, 1, 'tower', x, z); b.done = b.prep = 1; b.wood = b.need; b.outpost = true; b.max = b.hp = 340; b.home = 1; T.postAt = { x, z }; const w = addUnit(g, 1, 'fire', x, z); set(w, 'man', { b }); w.inB = b; b.inside.push(w); garrison(g, T, b, [5, 8, 11][g.level]); break; } }
  if (g.mission === 'solo') { const T0 = g.tribes[0]; T0.mult = 0; T0.allow = new Set(); T0.gifted = new Set(); T0.lives = [6, 5, 4][g.level]; T0.spells.convert.n = 0; T0.spells.blast.n = 4; T0.spells.lightning.n = 1; T0.gifted.add('blast').add('lightning');
    OBELISKS.forEach(([i, d0, l]) => { const t = g.tribes[i]; if (!t) return; let best = null, bs = 1e9; disc(t.base.x, t.base.z, d0 + 5, (j, d) => { const p = { x: j & MK, z: j >> SH }; if (g.walk[j] && g.H[j] > 0.8 && d > d0 - 3 && g.comp[j] === g.comp[cell(t.base)]) { const q = Math.abs(d - d0) + dist(p, T0.base) * 0.15; if (q < bs) { bs = q; best = p; } } }); if (best) { g.totems.push({ k: 6, x: best.x, z: best.z, left: 1, prog: 0, r: 1.4, by: -1, pray: [], statue: true, offer: true, again: [40, 55, 75][g.level], cool: 0, gifts: l.map(([id, n]) => ({ id, n })) }); g.trees = g.trees.filter(q => dist(q, best) > 2.5); } });
    for (const t of g.tribes) if (t.id) { for (let i = 0; i < [1, 4, 8][g.level]; i++) addUnit(g, t.id, i % 3 ? 'warrior' : 'fire', t.base.x - 3 + i, t.base.z + 5); t.brain.attackAt = 1e9; t.aims = []; t.builds = ['hut', 'war', 'fire', 'tower']; if (t.id < 3) floatBoat(g, t.id, t.base.x, t.base.z); } floatBoat(g, 3, g.tribes[3].base.x, g.tribes[3].base.z); }
  if (g.mission === 'siege') for (const t of g.tribes) if (t.id) t.builds = t.builds.filter(b => b !== 'hangar'); // on assiège par les cols, pas par les airs
  if (g.mission === 'siege') for (const t of g.tribes) if (t.id) { t.aims = ['rush']; t.brain.attackAt = [230, 190, 160][g.level] + (t.id - 1) * 45; t.brain.foe = 0; }
  if (g.mission === 'siege') { // la tribu est déjà installée : deux huttes, un camp, une tour à chaque col
    const T = g.tribes[0], B = T.base, put = (type, x, z) => { let best = null, bd = 1e9; for (let i = 0; i < 500; i++) { const a = i * 2.4, q = Math.sqrt(i) * 0.6, p = { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q }; if (q < bd && canPlace(g, type, p.x, p.z)) { bd = q; best = p; break; } } if (!best) return; level(g, best.x, best.z, BUILD[type].r + 0.5, heightAt(g, best.x, best.z), 1, 2.2); const b = addBuilding(g, 0, type, best.x, best.z, 0); b.done = b.prep = 1; b.wood = b.need; ramp(g, b); return b; };
    put('hut', B.x - 7, B.z - 3); put('hut', B.x - 7, B.z + 4); put('war', B.x + 7, B.z); const tw = g.sites.map(p => put('tower', p.x, p.z)); g.trees = g.trees.filter(t => !g.buildings.some(b => dist(b, t) < b.r + 1));
    ['warrior', 'warrior', 'warrior', 'warrior', 'fire', 'fire'].forEach((k, i) => { const u = addUnit(g, 0, k, B.x - 2 + i, B.z + 6), b = tw[i - 4]; if (b) { set(u, 'man', { b }); u.inB = b; b.inside.push(u); } }); for (let i = 0; i < 5; i++) addUnit(g, 0, 'brave', B.x - 3 + i, B.z + 8); updateNav(g);
  }
  g.learn = opts.learn >= 0 ? opts.learn : null; number(g); if (g.multi) evenOut(g); if (opts.fog) { g.seen = new Uint8Array(N * N); look(g); } return g;
}
/* ---------- Chemins ----------
   Tracés entre les lieux clés en suivant la pente la plus douce. Ils guident l'œil, écartent les arbres, et on y marche un peu plus vite. */
function trace(g, a, b) { // plus court chemin pondéré par la pente ; un chemin déjà tracé attire le suivant
  const { H, walk, road } = g, start = cell(b), goal = cell(a); if (g.comp[start] !== g.comp[goal] || !g.comp[start]) return null;
  const D = new Float64Array(N * N).fill(1e12), from = new Int32Array(N * N).fill(-1), Q = Array.from({ length: 128 }, () => []); D[start] = 0; Q[0].push(start); let left = 1;
  for (let c = 0; left > 0 && c < 60000; c++) { const q = Q[c & 127]; for (let n = 0; n < q.length; n++) { const i = q[n]; left--; if (D[i] !== c) continue; if (i === goal) { left = 0; break; } const x = i & MK, z = i >> SH;
    for (const [dx, dz, w] of NB) { const j = I(x + dx, z + dz); if (!walk[j] || w === 3 && !(walk[I(x + dx, z)] && walk[I(x, z + dz)])) continue; const up = Math.abs(H[j] - H[i]), v = c + Math.min(120, Math.max(1, Math.round(w * (road[j] ? 2 : 5) * (1 + up * 2.2) + (H[j] < 0.5 ? 6 : 0)))); if (v < D[j]) { D[j] = v; from[j] = i; Q[v & 127].push(j); left++; } } } q.length = 0; }
  if (D[goal] > 1e11) return null; const l = []; for (let i = goal; i !== -1 && l.length < 900; i = from[i]) l.push(i); return l;
}
function roads(g) {
  g.road = new Uint8Array(N * N); const A = g.tribes[0].base, all = [], lay = (a, b, trim) => { const l = trace(g, a, b); if (!l) return; const q = l.slice(3, Math.max(4, l.length - trim)); all.push(q); for (const i of q) g.road[i] = 1; }, op = g.buildings.filter(b => b.outpost), near1 = g.totems.filter(t => t.statue).sort((a, b) => a.k - b.k);
  for (const T of g.tribes.slice(1)) lay(A, T.base, 4); // les grands axes d'abord, les embranchements ensuite
  for (const b of op) { lay(b, g.tribes[b.t].base, 4); }
  for (const p of [...near1, ...g.totems.filter(t => !t.statue), ...g.springs]) { const l = [A, ...g.tribes.slice(1).map(t => t.base)].filter(q => g.comp[cell(q)] === g.comp[cell(p)]).sort((a, b) => dist(a, p) - dist(b, p)); if (p.vault != null && g.comp[cell(A)] === g.comp[cell(p)]) lay(A, p, 3); else if (l[0]) lay(l[0], p, 3); }
  const W = new Float32Array(N * N); for (const l of all) for (const i of l) disc(i & MK, i >> SH, 1.7, (j, d) => { W[j] = Math.max(W[j], 1 - smooth((d - 0.5) / 1.3)); });
  for (let pass = 0; pass < 3; pass++) { const h = Float32Array.from(g.H); for (let i = 0; i < N * N; i++) if (W[i] > 0.05 && h[i] > 0.3) { const x = i & MK, z = i >> SH, m = (h[I(x + 1, z)] + h[I(x - 1, z)] + h[I(x, z + 1)] + h[I(x, z - 1)]) / 4; if (m > 0.3) g.H[i] += (m - h[i]) * 0.55 * W[i]; } }
  for (let i = 0; i < N * N; i++) g.road[i] = Math.round(W[i] * 255);
  g.trees = g.trees.filter(t => g.road[cell(t)] < 60); g.maxTrees = g.trees.length + 10; touch(g);
}
/* Savoir gardé par une rivale : un sanctuaire à l'écart de son camp, avec quelques gardes. On doit pouvoir l'atteindre sans traverser sa base. */
function placeVault(g, v, opts) {
  const T = g.tribes.find(t => t.id && t.who === v.who), me = g.tribes[0], B0 = me.base; if (!T) { me.allow.add(v.id); return; }
  const C = g.comp[cell(T.base)], land = g.comp[cell(B0)] === C, { H } = g; g.road = g.road || new Uint8Array(N * N); let l = [];
  const others = [...g.totems, ...g.springs, ...g.buildings.filter(b => b.outpost)], half = dist(T.base, B0);
  for (let z = 0; z < N; z += 3) for (let x = 0; x < N; x += 3) { const p = { x, z }, i = I(x, z), d = dist(p, T.base); if (!g.walk[i] || g.comp[i] !== C || H[i] < 0.8 || H[i] > 5 || d < 17 || d > 44 || dist(p, B0) < 30 || others.some(t => dist(t, p) < 9) || g.tribes.some(t => t !== T && t.id && dist(t.base, p) < 26)) continue;
    let sea = 0; if (!land) { sea = 14; disc(x, z, 12, (j, e) => { if (g.sail[j] && e < sea) sea = e; }); } l.push([Math.abs(d - 30) * 0.8 + sea * 1.5 + (land ? Math.max(0, dist(p, B0) - half) * 0.4 : 0), p, d]); }
  l.sort((a, b) => a[0] - b[0]); let best = null, bs = 1e9; const tried = [];
  for (const [q, p, d] of l) { if (tried.length >= 14) break; if (tried.some(t => dist(t, p) < 8)) continue; tried.push(p); let near1 = d; if (land) { const path = trace(g, B0, p); if (!path) continue; for (const i of path) near1 = Math.min(near1, Math.hypot(wd(i & MK, T.base.x), wd(i >> SH, T.base.z))); } const w = q + Math.max(0, 24 - near1) * 4; if (w < bs) { bs = w; best = p; } }
  if (!best) { me.allow.add(v.id); return; }
  level(g, best.x, best.z, 3.2, Math.max(0.9, heightAt(g, best.x, best.z)), 1, 2.5); g.trees = g.trees.filter(t => dist(t, best) > 4); g.totems.push({ k: 5, x: best.x, z: best.z, left: 1, prog: 0, r: 1.4, by: -1, pray: [], statue: true, gifts: [{ id: v.id }], vault: T.id }); updateNav(g);
  garrison(g, T, { x: best.x, z: best.z, shrine: true }, [2, 4, 6][opts.level] - (opts.ease ? 1 : 0));
}
function garrison(g, T, b, n) { // gardes postés au pied d'un avant-poste
  const ks = [, ['warrior', 'warrior', 'warrior'], ['warrior', 'preacher', 'warrior'], ['warrior', 'fire', 'warrior']][T.who] || ['warrior'];
  for (let i = 0; i < n; i++) { const a = i * 2.1 + 0.6, p = { x: b.x + Math.cos(a) * 2.6, z: b.z + Math.sin(a) * 2.6 }, u = addUnit(g, T.id, ks[i % ks.length], g.walk[cell(p)] ? p.x : b.x + 1.8, g.walk[cell(p)] ? p.z : b.z); u.post = { x: u.x, z: u.z, b }; }
}
function level(g, cx, cz, r, h, k, skirt) {
  disc(cx, cz, r + skirt, (i, d) => { const w = k * (d <= r ? 1 : 1 - smooth((d - r) / skirt)); g.H[i] += (h - g.H[i]) * w; });
  touch(g);
}
const touch = g => { g.navDirty = true; g.texDirty = true; };
function addTree(g, x, z, size) { g.trees.push({ x: wrap(x), z: wrap(z), size, id: g.nextId++, rot: g.rand() * 6, claims: 0, tree: true }); }
function addUnit(g, t, k, x, z) { if (t > 0 && t < WILD && g.kinds && !g.kinds.has(k)) k = 'warrior'; // une rivale n'aligne pas ce que la campagne n'a pas encore fait découvrir
 
  const u = { id: g.nextId++, t, k, x: wrap(x), z: wrap(z), y: 0, vx: 0, vy: 0, vz: 0, hp: KIND[k].hp, st: 'idle', yaw: g.rand() * 6, cd: 0, think: g.rand(), nav: 0, los: false, conv: 0, immune: 0, idle: 0, carry: 0, walkT: 0, shield: 0, inv: 0, rage: 0, ghost: 0, hypT: 0, reveal: 0, q: null, home: { x, z } };
  g.units.push(u); return u;
}
function addBuilding(g, t, type, x, z, rot) {
  const b = { id: g.nextId++, t, type, x: wrap(x), z: wrap(z), r: BUILD[type].r, hp: BUILD[type].hp, max: BUILD[type].hp, wood: 0, need: BUILD[type].wood, done: 0, prep: 0, lvl: 1, up: 0, work: 0, pile: 0, craft: 0, breed: 0, train: 0, inside: [], rot: rot == null ? g.rand() * 0.6 - 0.3 : rot, hitAt: -99, bld: true };
  g.buildings.push(b); g.bVer++; return b;
}

/* ---------- Navigation ---------- */
const STEEP = 1.25; // dénivelé d'une case à l'autre au-delà duquel personne ne passe
function updateNav(g) {
  const { H, walk, comp, sail } = g;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = I(x, z), h = H[i];
    const s = Math.max(Math.abs(h - H[I(x + 1, z)]), Math.abs(h - H[I(x - 1, z)]), Math.abs(h - H[I(x, z + 1)]), Math.abs(h - H[I(x, z - 1)]));
    walk[i] = h > 0.05 && h < 6.4 && s < STEEP ? 1 : 0; sail[i] = h < -0.25 ? 1 : 0;
  }
  comp.fill(0); let c = 0; const st = []; let from = [];
  for (let i = 0; i < N * N; i++) if (walk[i] && !comp[i]) {
    comp[i] = ++c; st.push(i); from = [i];
    while (st.length) { const k = st.pop(), x = k & MK, z = k >> SH; for (const n of [I(x + 1, z), I(x - 1, z), I(x, z + 1), I(x, z - 1)]) if (walk[n] && !comp[n]) { comp[n] = c; st.push(n); if (from.length < 60) from.push(n); } }
    if (from.length < 60 && H[i] > 4) for (const n of from) { walk[n] = 0; comp[n] = 0; } // replats perdus au sommet des montagnes
  }
  g.navVer++; g.navDirty = false;
}
/* Les bâtiments sont des obstacles : pmap dit quel bâtiment occupe une case, pass quelles cases restent libres. La porte reste toujours dégagée. */
function updatePass(g) {
  if (!g.pass || g.pass.length !== N * N) { g.pass = new Uint8Array(N * N); g.pmap = new Int16Array(N * N); }
  g.pmap.fill(0); g.pass.set(g.walk); g.pVer = (g.pVer || 0) + 1; g.pDone = g.bVer; g.pNav = g.navVer;
  g.buildings.forEach((b, n) => { if (b.type !== 'circle' && !b.razed) disc(b.x, b.z, b.r, i => { g.pmap[i] = n + 1; }); });
  g.buildings.forEach((b, n) => { if (b.type !== 'circle') for (const d of [0.2, 0.7, 1.3]) { const i = cell(door(b, d)); if (g.pmap[i] === n + 1) g.pmap[i] = 0; } });
  for (let i = 0; i < N * N; i++) if (g.pmap[i]) g.pass[i] = 0;
}
const fresh = g => { if (!g.pass || g.pDone !== g.bVer || g.pNav !== g.navVer) updatePass(g); };
const NB = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
const FQ = [0, 1, 2, 3].map(() => new Int32Array(256 * 256 * 3)), FL = [0, 0, 0, 0];
function field(g, tx, tz, grid, sea) { // distances de toutes les cases vers une cible, partagées par tout un groupe
  const start = I(Math.round(tx), Math.round(tz)), raw = !sea && grid, key = start + (sea ? N * N : raw ? 2 * N * N : 0); let f = g.fields.get(key), own = 0; if (!grid) { fresh(g); grid = g.pass; own = g.pmap[start]; } const ver = sea || raw ? g.navVer : g.navVer + g.pVer * 1e5;
  if (f && (f.ver === ver || g.fieldN <= 0 && g.time - f.made < 2)) { f.used = g.time; return f.d; }
  g.fieldN--;
  if (!f) {
    if (g.fields.size > 60) { let o = null; for (const [k, v] of g.fields) if (!o || v.used < o[1].used) o = [k, v]; g.fields.delete(o[0]); }
    f = { d: new Uint16Array(N * N) }; g.fields.set(key, f);
  }
  f.ver = ver; f.used = f.made = g.time; const d = f.d; d.fill(65535); d[start] = 0;
  const opened = []; if (own) { const b = g.buildings[own - 1]; if (b) disc(b.x, b.z, b.r, i => { if (g.pmap[i] === own && g.walk[i]) { g.pass[i] = 1; opened.push(i); } }); } // le bâtiment visé, lui, s'ouvre
  FL.fill(0); FQ[0][FL[0]++] = start; let left = 1; const D = N * N, top = N - 1;
  for (let c = 0; left > 0; c++) {
    const b = c & 3, cur = FQ[b], len = FL[b], q2 = (c + 2) & 3, q3 = (c + 3) & 3, A = FQ[q2], B = FQ[q3]; left -= len;
    for (let k = 0; k < len; k++) { const i = cur[k]; if (d[i] !== c) continue; const x = i & MK, row = i - x, e = row | ((x + 1) & top), w = row | ((x - 1) & top), so = (i + N) & (D - 1), no = (i - N + D) & (D - 1), v2 = c + 2, v3 = c + 3, ge = grid[e], gw = grid[w], gs = grid[so], gn = grid[no];
      if (ge && d[e] > v2) { d[e] = v2; A[FL[q2]++] = e; left++; } if (gw && d[w] > v2) { d[w] = v2; A[FL[q2]++] = w; left++; }
      if (gs) { if (d[so] > v2) { d[so] = v2; A[FL[q2]++] = so; left++; } let n = (e + N) & (D - 1); if (ge && grid[n] && d[n] > v3) { d[n] = v3; B[FL[q3]++] = n; left++; } n = (w + N) & (D - 1); if (gw && grid[n] && d[n] > v3) { d[n] = v3; B[FL[q3]++] = n; left++; } }
      if (gn) { if (d[no] > v2) { d[no] = v2; A[FL[q2]++] = no; left++; } let n = (e - N + D) & (D - 1); if (ge && grid[n] && d[n] > v3) { d[n] = v3; B[FL[q3]++] = n; left++; } n = (w - N + D) & (D - 1); if (gw && grid[n] && d[n] > v3) { d[n] = v3; B[FL[q3]++] = n; left++; } }
    }
    FL[b] = 0;
  }
  for (const i of opened) g.pass[i] = 0;
  return d;
}
function clearLine(g, u, dx, dz, d, own) {
  const n = Math.ceil(d * 2);
  for (let i = 1; i <= n; i++) { const k = I(Math.round(u.x + dx * i / n), Math.round(u.z + dz * i / n)); if (!g.pass[k] && !(own && g.pmap[k] === own && g.walk[k])) return false; }
  return true;
}
function reachable(g, u, x, z) { // case accessible la plus proche de la cible
  const c = g.comp[cell(u)]; if (!c || g.comp[I(Math.round(x), Math.round(z))] === c) return { x, z };
  let best = null, bd = 1e9;
  for (let i = 0; i < N * N; i++) if (g.comp[i] === c) { const d = Math.hypot(wd(i & MK, x), wd(i >> SH, z)); if (d < bd) { bd = d; best = i; } }
  return best == null ? { x, z } : { x: best & MK, z: best >> SH };
}
/* 0 = en route, 1 = arrivé, 2 = bloqué */
function go(g, u, tx, tz, stop, dt, anchor) {
  const dx = wd(u.x, tx), dz = wd(u.z, tz), d = Math.hypot(dx, dz);
  if (d <= stop) return 1;
  u.nav -= dt;
  const paused = g.time - (u.pg == null ? -9 : u.pg) > 0.6; u.pg = g.time;
  if (paused || Math.hypot(wd(u.x, u.px), wd(u.z, u.pz)) > 0.5) { u.px = u.x; u.pz = u.z; u.pt = g.time; } // marche sans avancer : on repasse par le terrain brut, puis on fait un pas de côté
  else if (g.time - u.pt > 2.5) { u.pt = g.time - 1; u.sq = g.time + 2; u.wx = null; u.los = false; const a = g.rand() * 6.3, x = wrap(u.x + Math.cos(a) * 0.55), z = wrap(u.z + Math.sin(a) * 0.55); if (g.walk[I(Math.round(x), Math.round(z))]) { u.x = x; u.z = z; } }
  fresh(g); const goal = I(Math.round(tx), Math.round(tz)), own = g.pmap[goal] || anchor && g.pmap[I(Math.round(anchor.x), Math.round(anchor.z))], mine = I(Math.round(u.x), Math.round(u.z)), wall = g.pmap[mine] && g.pmap[mine] !== own;
  if (u.nav <= 0) { u.nav = 0.3 + g.rand() * 0.25; u.wx = null; u.los = d < 50 && !wall && clearLine(g, u, dx, dz, Math.max(0, d - stop), own); }
  let vx = dx / d, vz = dz / d;
  if (!u.los) {
    if (u.wx != null && Math.hypot(wd(u.x, u.wx), wd(u.z, u.wz)) < 0.35) u.wx = null;
    if (u.wx == null) { // prochain repère : la case la plus loin sur l'itinéraire qu'on puisse rejoindre tout droit
      const a = anchor || { x: tx, z: tz }; let f = field(g, a.x, a.z), x = Math.round(u.x), z = Math.round(u.z); if (f[mine] === 65535 && !wall) u.sq = g.time + 2; if (u.sq > g.time) f = field(g, a.x, a.z, g.walk); // enfermé entre des murs : on se faufile
      let b = f[mine], hit = null; if (b === 0) return 1;
      for (let n = 0; n < 7; n++) { let bx = 0, bz = 0; for (const [i, j] of NB) { const v = f[I(x + i, z + j)]; if (v < b) { b = v; bx = i; bz = j; } } if (!bx && !bz) break; x += bx; z += bz; const ex = wd(u.x, x), ez = wd(u.z, z); if (n && !clearLine(g, u, ex, ez, Math.hypot(ex, ez), own)) break; hit = [x, z]; if (wall || u.sq > g.time) break; }
      if (!hit) { const w = wall && g.buildings[g.pmap[mine] - 1]; if (!w) return 2; const ox = wd(w.x, u.x) || 0.01, oz = wd(w.z, u.z), q = Math.hypot(ox, oz); hit = [u.x + ox / q, u.z + oz / q]; }
      u.wx = wrap(hit[0]); u.wz = wrap(hit[1]);
    }
    vx = wd(u.x, u.wx); vz = wd(u.z, u.wz); const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
  }
  const bi = g.pmap[I(Math.round(u.x + vx * 0.7), Math.round(u.z + vz * 0.7))]; // le long d'un mur, on glisse au lieu d'entrer dedans
  if (bi && bi !== own && !(u.sq > g.time)) { const b = g.buildings[bi - 1]; if (b) { const ox = wd(b.x, u.x), oz = wd(b.z, u.z), q = Math.hypot(ox, oz) || 0.01, nx = ox / q, nz = oz / q, k = vx * nx + vz * nz; if (q < b.r + 0.45 && k < 0) { const ax = vx - nx * k, az = vz - nz * k, l = Math.hypot(ax, az); if (l > 0.12) { vx = ax / l + nx * 0.12; vz = az / l + nz * 0.12; } else { const e = u.id % 2 ? 1 : -1; vx = -nz * e; vz = nx * e; } const m = Math.hypot(vx, vz); vx /= m; vz /= m; } } }
  const h0 = heightAt(g, u.x, u.z), s = KIND[u.k].spd * (u.rage > 0 ? 1.35 : 1) * (g.road && g.road[cell(u)] > 120 ? 1.12 : 1) * dt, h1 = heightAt(g, u.x + vx * 0.5, u.z + vz * 0.5);
  const k = s * clamp(1 - (h1 - h0) * 0.5, 0.45, 1.15) * (u.carry ? 0.85 : 1);
  const here = g.walk[cell(u)], ok = (x, z) => !here || g.walk[I(Math.round(x), Math.round(z))];
  const m = Math.min(k, d);
  if (ok(u.x + vx * m, u.z + vz * m)) { u.x += vx * m; u.z += vz * m; }
  else if (ok(u.x + Math.sign(vx) * m, u.z)) u.x += Math.sign(vx) * m;
  else if (ok(u.x, u.z + Math.sign(vz) * m)) u.z += Math.sign(vz) * m;
  else { u.los = false; u.nav = 1.2; } // arête de falaise : on repasse par l'itinéraire case par case
  u.x = wrap(u.x); u.z = wrap(u.z); u.yaw = Math.atan2(vx, vz); u.walkT += dt; u.moving = true;
  return 0;
}


/* ---------- Voisinage ---------- */
function hash(g) { const b = g.buckets; for (let i = 0; i < (BK + 1) * (BK + 1); i++) b[i] ? b[i].length = 0 : b[i] = []; for (const u of g.units) if (!u.inB) b[((u.z >> 2) & BK) * (BK + 1) + ((u.x >> 2) & BK)].push(u); }
function near(g, x, z, r, fn) {
  const R = Math.ceil(r / 4), bx = x >> 2, bz = z >> 2, p = { x, z };
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) for (const u of g.buckets[((bz + j) & BK) * (BK + 1) + ((bx + i) & BK)]) { const d = dist(p, u); if (d <= r && u.hp > 0) fn(u, d); }
}
const LEASH = 16; // distance de poursuite d'une troupe au repos, en marche ou en ronde
function foe(g, u, r) { // ennemi visible le plus proche, sans interrompre une conversion en cours
  if (g.calm && u.t && !(g.time - (u.hitAt == null ? -99 : u.hitAt) < 3)) return null; // tutoriel : la rivale ne fait que riposter
  let best = null, bd = 1e9;
  const seer = u.k === 'preacher';
  near(g, u.x, u.z, r, (o, d) => { if (!foeOf(o, u.t) || o.st === 'listen' || o.y > 3 || !seer && o.inv > 0 && d > 1.8 || !seer && o.k === 'spy' && o.reveal <= 0 && d > (u.st === 'man' ? 10 : 1.2)) return; if (o.k === 'shaman') d -= 1.5; if (u.k !== 'fire' && o !== u.tgt && o.mob > 1) d += (o.mob - 1) * 1.3; if (u.k === 'fire') d -= (o.k === 'preacher' ? 4 : 0) + (1 - o.hp / KIND[o.k].hp) * 4; // les tirs se concentrent sur les blessés
    if (u.k === 'preacher' && !hears(o)) d += 5; else if (u.k === 'preacher' && o.k === 'fire') d += 3; if (seer && !open2(g, o)) d += 4; if (d < bd) { bd = d; best = o; } });
  if (!best && u.k === 'fire') for (const v of g.vehicles) if (enemy(v.t, u.t) && v.inside.length) { const d = dist(u, v); if (d < r && d < bd) { bd = d; best = v; } }
  return best;
}
/* Assaut d'un bâtiment sur ordre du joueur : seuls comptent ceux qui s'en prennent aux nôtres, de près, ou de plus loin si l'un du groupe vient d'être touché. Un cracheur, lui, tire dès qu'ils approchent.
   Tout se déduit de l'instant présent : dès que l'agresseur tombe, fuit ou s'occupe d'autre chose, l'assaut reprend. */
const onAssault = (g, u) => u.st === 'attack' && u.o.target.bld && !g.tribes[u.t].ai;
function aggressor(g, u) {
  let hot = false, best = null, bd = 1e9; const far = KIND.fire.reach + 1; near(g, u.x, u.z, 5, q => { if (q.t === u.t && g.time - (q.hitAt == null ? -99 : q.hitAt) < 3) hot = true; });
  near(g, u.x, u.z, hot || u.k === 'fire' ? far : 4, (o, d) => { if (!foeOf(o, u.t) || o.st === 'listen' || o.y > 3 || o.inv > 0 && d > 1.8 || o.k === 'spy' && o.reveal <= 0 && d > 1.2) return;
    const T = o.tgt || o.st === 'attack' && o.o.target, bad = T && !T.bld && T.t === u.t || o.k === 'preacher' && g.time - (o.preachT == null ? -9 : o.preachT) < 0.5 || o.k === 'shaman' && hot; if (!bad) return;
    if (o === u.tgt) d -= 1.5; if (d < bd) { bd = d; best = o; } });
  return best;
}
function foeB(g, u, r) { if (g.calm && u.t) return null; let best = null, bd = r; for (const b of g.buildings) if (enemy(b.t, u.t) && b.type !== 'circle' && !b.razed && b.hp > 0) { const d = dist(u, b) - b.r; if (d < bd) { bd = d; best = b; } } return best; }


/* ---------- Ordres ---------- */
function leave(u) { const b = u.inB; if (b) { b.inside.splice(b.inside.indexOf(u), 1); u.inB = null; const n = b.outN = ((b.outN || 0) + 1) % 15, c = (n % 5 - 2) * 0.62, f = b.r + 0.8 + (n / 5 | 0) * 0.62, s = Math.sin(b.rot || 0), k = Math.cos(b.rot || 0); u.x = wrap(b.x + s * f + k * c); u.z = wrap(b.z + k * f - s * c); u.y = 0; } } // on sort en éventail, pas en pile
function dropTree(u) { if (u.tree) { u.tree.claims--; u.tree = null; } }
function set(u, st, o) { dropTree(u); u.wx = null; u.bd = 1e9; u.bt = 0; u.st = st; u.o = o || null; u.idle = 0; u.nav = 0; u.tgt = null; u.lead = null; u.slack = 0; }
const BRAVE_ONLY = { train: 1, build: 1, enter: 1, repair: 1, harvest: 1 };
const RANK = { warrior: 0, spy: 1, brave: 1, preacher: 2, fire: 3, shaman: 4 };
/* Place libre la plus proche d'un point : praticable, reliée, et à distance des places déjà prises. */
function freeSpot(g, x, z, taken, comp) {
  fresh(g); for (let n = 0; n < 260; n++) { const r = 0.58 * Math.sqrt(n), a = n * 2.39996, p = { x: wrap(x + Math.cos(a) * r), z: wrap(z + Math.sin(a) * r) }, i = cell(p); if (g.pass[i] && (!comp || g.comp[i] === comp) && !taken.some(q => dist(q, p) < 0.95)) return p; }
  return { x, z };
}
function muster(g, u, p) { // une recrue rejoint le point de ralliement à côté des autres, pas dessus
  const to = reachable(g, u, p.x, p.z), t = []; for (const q of g.units) if (q.t === u.t && q !== u && !q.inB) { const w = q.st === 'move' && q.o ? q.o : q.st === 'idle' ? q : null; if (w && dist(w, to) < 9) t.push(w); }
  set(u, 'move', Object.assign(freeSpot(g, to.x, to.z, t, g.comp[cell(to)]), { ax: to.x, az: to.z }));
}
function formation(g, list, o) { // rangs face à la destination : guerriers devant, tireurs et chamane derrière
  const out = new Map(), groups = {}, taken = []; fresh(g);
  for (const u of list) { const c = u.inB ? g.comp[cell(door(u.inB))] : g.comp[cell(u)]; (groups[c] = groups[c] || []).push(u); }
  for (const c in groups) {
    const l = groups[c], f = l[0], to = reachable(g, f.inB ? door(f.inB) : f, o.x, o.z); let mx = 0, mz = 0; for (const u of l) { mx += wd(u.x, to.x) / l.length; mz += wd(u.z, to.z) / l.length; }
    const sp = g.small ? TINY : 1, face = Math.hypot(mx, mz) > 1.5 ? Math.atan2(mx, mz) : f.yaw, fx = Math.sin(face), fz = Math.cos(face), n = l.length, w = n < 5 ? n : Math.ceil(Math.sqrt(n * 2));
    l.sort((a, b) => RANK[a.k] - RANK[b.k] || a.id - b.id);
    for (let row = 0; row * w < n; row++) {
      const line = l.slice(row * w, row * w + w).sort((a, b) => (wd(to.x, a.x) * fz - wd(to.z, a.z) * fx) - (wd(to.x, b.x) * fz - wd(to.z, b.z) * fx));
      line.forEach((u, i) => { const k = (i - (line.length - 1) / 2) * 1.05 * sp, d = row * 1.05 * sp; let p = { x: to.x + fz * k - fx * d, z: to.z - fx * k - fz * d }; if (!g.pass[cell(p)] || g.comp[cell(p)] !== g.comp[cell(to)] || taken.some(q => dist(q, p) < 0.8 * sp)) p = freeSpot(g, p.x, p.z, taken, g.comp[cell(to)]); taken.push(p); out.set(u, { x: p.x, z: p.z, ax: to.x, az: to.z, face, calm: !!o.calm, post: o.post }); });
    }
  }
  return out;
}
const manned = (b, u) => b.inside.some(q => (q.k === 'shaman') === (u.k === 'shaman')); // une tour abrite un cracheur ou un prêcheur, et la chamane
function issue(u, type, o) { if (type === 'man' && manned(o.b, u)) return; leave(u); u.camp = null; u.post = o && o.post || null; set(u, type, Object.assign({}, o)); if (type === 'move' && o.calm) u.tgt = null; }
function stop(g, list) { // tout lâcher : ordre en cours, file et cible
  let n = 0; for (const u of list) if (u.st === 'listen') u.q = null; else if (u.hp > 0 && !u.inB && !u.air && !['drown', 'listen', 'ride', 'captive', 'in'].includes(u.st)) { u.q = null; u.tgt = null; u.post = null; u.camp = null; u.think = 0.6; set(u, 'idle'); n++; } return n;
}
function order(g, list, type, o, queue) { // queue : l'ordre s'ajoute à la suite des précédents
  list = list.filter(u => u.hp > 0 && u.st !== 'drown' && !(u.st === 'listen' && g.tribes[u.t].ai) && u.st !== 'ride' && u.st !== 'captive' && !(u.ghost && type !== 'move' && type !== 'attack') && !(BRAVE_ONLY[type] && u.k !== 'brave') && !(type === 'man' && u.k !== 'fire' && u.k !== 'preacher' && u.k !== 'shaman' && u.k !== 'spy'));
  const pos = (type === 'move' || type === 'patrol') && list.length ? formation(g, list, o) : null;
  for (const u of list) {
    const p = pos ? pos.get(u) : o; if (type === 'patrol') Object.assign(p, { bx: u.x, bz: u.z, leg: 0, post: null }); if (type === 'torch' && u.k !== 'spy' || type === 'escort' && u.k === 'shaman') continue;
    if (u.st === 'listen' && !queue) u.q = null; // assis par un sermon : il obéira en se relevant
    if (u.st === 'listen' || queue && u.st !== 'idle' && u.st !== 'in') { u.q = u.q || []; if (u.q.length < 16) u.q.push({ type, o: Object.assign({}, p) }); }
    else { u.q = null; issue(u, type, p); }
  }
  return list.length;
}
/* ---------- Actions du joueur ----------
   Tout ce qu'un joueur fait passe par act(), avec des numéros au lieu d'objets : à plusieurs, on envoie l'action telle quelle et chacun l'exécute au même instant.
   Une action ne touche que la tribu de celui qui l'envoie. */
const GIVEN = new Set(['patrol', 'escort', 'torch', 'move', 'attack', 'build', 'repair', 'harvest', 'enter', 'train', 'pray', 'man', 'board']);
const refOf = o => o.veh ? { V: o.id } : o.bld ? { B: o.id } : o.hp != null ? { U: o.id } : { T: o.no };
const byId = (l, id) => l.find(q => q.id === id), deref = (g, r) => r.B != null ? byId(g.buildings, r.B) : r.U != null ? byId(g.units, r.U) : r.V != null ? byId(g.vehicles, r.V) : g.totems.find(q => q.no === r.T);
const number = g => g.totems.forEach((t, i) => { t.no = i; }); // un numéro unique par totem, statue, offrande ou obélisque : c'est lui que les ordres désignent
const canCast = (g, t, spell, x, z, queue) => { const T = g.tribes[t], s = T.shaman, p = { x: wrap(x), z: wrap(z) }; if (!s || T.spells[spell].n <= (queue ? pending(s, spell) : 0) || spell === 'teleport' && !g.walk[cell(p)]) return false; const perch = s.st === 'ride' || s.st === 'man' && s.inB; return !perch || dist(s, p) <= castRange(g, s, spell); };
function act(g, t, a) {
  const T = g.tribes[t]; if (!T || T.out) return 0; const num = v => typeof v === 'number' && isFinite(v), mineB = id => { const b = byId(g.buildings, id); return b && b.t === t ? b : null; }, us = l => { const m = new Map(g.units.map(u => [u.id, u])); return (l || []).map(i => m.get(i)).filter(u => u && u.t === t && u.hp > 0); };
  switch (a.k) {
    case 'order': { if (!GIVEN.has(a.y)) return 0; const o = {}, l = us(a.u); for (const k of ['x', 'z', 'calm', 'hand']) if (num(a.o[k])) o[k] = a.o[k]; for (const k in a.r || {}) { if (!(o[k] = deref(g, a.r[k]))) return 0; if (k === 'b' && o.b.t !== t) return 0; } if (['move', 'patrol', 'torch'].includes(a.y) && !(num(o.x) && num(o.z))) return 0; const n = order(g, l, a.y, o, a.q); if (a.s) for (const u of l) if (a.s > 1 || u.st === 'move' || u.st === 'idle') u.stay = 40; return n; }
    case 'place': return BUILD[a.y] && num(a.x) && num(a.z) ? place(g, t, a.y, a.x, a.z, us(a.u), num(a.rot) ? a.rot : 0, a.q) : null;
    case 'cast': return T.spells[a.y] && num(a.x) && num(a.z) ? castOrder(g, t, a.y, a.x, a.z, a.q) : false;
    case 'stop': { const l = us(a.u), n = stop(g, l); for (const u of l) u.stay = 40; return n; }
    case 'charge': for (const k of a.l) if (T.spells[k]) T.spells[k].on = !!a.v; return 1;
    case 'rally': for (const i of a.b) { const b = mineB(i); if (b && num(a.x) && num(a.z)) b.rally = { x: a.x, z: a.z }; } return 1;
    case 'sail': { const v = byId(g.vehicles, a.v); return v && v.t === t && num(a.x) && num(a.z) ? sendVehicle(g, v, a.x, a.z) : false; }
    case 'off': { const v = byId(g.vehicles, a.v); if (!v || v.t !== t) return false; if (v.y > 1) { if (g.walk[cell(v)] && clearV(g, v, v)) { v.goal = null; v.land = true; return true; } const p = shore(g, v); return p ? sendVehicle(g, v, p.x, p.z) : false; } return !!unload(g, v); }
    case 'raze': { const b = mineB(a.b); if (b && b.type !== 'circle' && !b.razed) { b.razed = true; b.salvage = Math.floor((b.done >= 1 ? b.need + (b.type === 'hut' ? [0, 0, 4, 9][b.lvl] : 0) + b.pile : b.wood) / 2); } return !!b; }
    case 'shut': for (const i of a.b) { const b = mineB(i); if (b) b.shut = g.time + 20; } return 1;
    case 'out': { const l = us(a.u).filter(u => u.st === 'in' && u.inB && u.inB.type === 'hut'); for (const u of l) { leave(u); u.st = 'idle'; u.o = null; u.idle = 0; u.stay = 40; } return l.length; }
    case 'bot': T.ai = true; T.human = false; T.mult = 1; return 1; // un joueur est parti : l'ordinateur reprend sa tribu
  }
  return 0;
}
/* Empreinte de la partie : deux ordinateurs d'accord donnent le même nombre. */
function print(g) { let h = 7; const add = v => { h = Math.imul(h ^ (v * 4096 | 0), 16777619) >>> 0; }; for (const u of g.units) { add(u.id); add(u.x); add(u.z); add(u.hp); add(u.t); } for (const b of g.buildings) { add(b.id); add(b.hp); add(b.done); } for (const T of g.tribes) add(T.pop); return h; }
/* À plusieurs, chaque base doit avoir autant de sauvages à rallier autour d'elle. */
function evenOut(g) {
  const R = g.large ? 45 : 32, B = g.tribes.map(t => t.base), n = B.map(b => g.units.filter(u => u.t === WILD && dist(u, b) < R).length), top = Math.max(...n);
  B.forEach((b, i) => { const c = g.comp[cell(b)]; for (let k = 0; k < 900 && n[i] < top; k++) { const a = k * 2.4, r = 14 + (k % 9), p = { x: wrap(b.x + Math.cos(a) * r), z: wrap(b.z + Math.sin(a) * r) }; if (g.walk[cell(p)] && g.comp[cell(p)] === c && !B.some((q, j) => j !== i && dist(q, p) < R) && !g.trees.some(t => dist(t, p) < 0.8)) { addUnit(g, WILD, 'wild', p.x, p.z); n[i]++; } } });
}
/* On ne bâtit qu'à proximité d'une structure terminée ; une tour se pose plus loin et étend le territoire. */
const LAND = 9, LANDT = 16;
const landR = (b, tower) => b.r + (tower ? LANDT : b.type === 'tower' ? LAND + 4 : LAND);
const inLand = (g, t, x, z, tower) => g.buildings.some(b => b.t === t && b.done >= 1 && !b.razed && dist(b, { x, z }) <= landR(b, tower));
const crowded = (g, t, x, z) => g.buildings.some(b => b.t === t && b.type === 'tower' && dist(b, { x, z }) < 4); // juste de quoi circuler entre deux tours
const GAP = 1.6; // ruelle minimale entre deux bâtiments : une file de front y passe toujours
function canPlace(g, type, x, z, t) {
  if (t != null && !inLand(g, t, x, z, type === 'tower')) return false;
  if (type === 'tower' && t != null && crowded(g, t, x, z)) return false;
  const r = BUILD[type].r + 0.6; let lo = 99, hi = -99, sea = false;
  disc(x, z, r, i => { lo = Math.min(lo, g.H[i]); hi = Math.max(hi, g.H[i]); });
  if (lo < 0.2 || hi - lo > 2 || hi > 6.2 || !g.walk[I(Math.round(x), Math.round(z))]) return false;
  if (type === 'port') { disc(x, z, 7, i => { sea = sea || g.sail[i]; }); if (!sea) return false; }
  if (g.totems.some(q => dist(q, { x, z }) < r + (q.vault != null && q.vault === t ? 8 : 2)) || g.springs.some(t => dist(t, { x, z }) < r + 1.8)) return false;
  return !g.buildings.some(b => dist(b, { x, z }) < b.r + BUILD[type].r + GAP);
}
function place(g, t, type, x, z, builders, rot, queue) {
  if (!g.tribes[t].builds.includes(type) || !canPlace(g, type, x, z, t)) return null;
  const b = addBuilding(g, t, type, x, z, rot);
  if (builders && builders.length) order(g, builders, 'build', { b }, queue);
  return b;
}
const castRange = (g, u, spell) => SPELL[spell].range + Math.max(0, heightAt(g, u.x, u.z)) * 1.1 + (u.st === 'ride' && u.inB.type === 'balloon' ? 3 : u.st === 'man' && u.inB ? 5 : 0); // plus haut = plus loin
const pending = (s, spell) => (s.st === 'cast' && s.o.spell === spell || s.chant && s.chant.spell === spell ? 1 : 0) + (s.q || []).filter(q => q.type === 'cast' && q.o.spell === spell).length;
function castOrder(g, t, spell, x, z, queue) { // queue : le sort s'ajoute à la suite des ordres de la chamane
  const T = g.tribes[t], s = T.shaman, p = { x: wrap(x), z: wrap(z) };
  if (!s || T.spells[spell].n <= (queue ? pending(s, spell) : 0)) return false;
  if (spell === 'teleport' && !g.walk[cell(p)]) return false;
  const perch = s.st === 'ride' || s.st === 'man' && s.inB, ok = perch && dist(s, p) <= castRange(g, s, spell);
  if (ok) { fire(g, T, spell, p.x, p.z, s); return true; } // depuis une tour, un ballon ou une barque
  if (s.st === 'ride' || perch && !T.ai) return false;
  if (queue && s.st !== 'idle' && s.st !== 'in') { s.q = s.q || []; if (s.q.length < 16) s.q.push({ type: 'cast', o: { spell, x: p.x, z: p.z } }); return true; }
  if (!T.ai && spell !== 'teleport' && !s.inB && !s.air && (GOING.has(s.st) || s.st === 'cast' && s.o.keep)) { // en route : à portée, elle lance sans s'arrêter ; sinon elle s'approche, lance, puis reprend ce qu'elle faisait
    if (s.st !== 'cast' && dist(s, p) <= castRange(g, s, spell)) { if (s.chant) { const c = s.chant; s.chant = null; if (T.spells[c.spell].n) fire(g, T, c.spell, c.x, c.z, s); if (!T.spells[spell].n) return true; } s.chant = { spell, x: p.x, z: p.z, w: 0 }; return true; }
    set(s, 'cast', { spell, x: p.x, z: p.z, keep: s.st === 'cast' ? s.o.keep : { type: s.st, o: s.o } }); return true;
  }
  s.q = null; leave(s); set(s, 'cast', { spell, x: p.x, z: p.z }); return true;
}
const GOING = new Set(['move', 'patrol', 'pray', 'attack', 'board', 'enter', 'man']);
function castDone(u) { const k = u.o && u.o.keep; set(u, 'idle'); if (k) u.q = [k, ...(u.q || [])]; }
const OMEN = new Set(['lightning', 'tornado', 'swamp', 'quake', 'erosion', 'hypno', 'firestorm', 'volcano', 'angel', 'arma']);
function fire(g, T, spell, x, z, s) { T.spells[spell].n--; T.casts++; if (T.id === (g.me || 0) && g.hist) { const c = g.hist.cast || (g.hist.cast = {}); c[spell] = (c[spell] || 0) + 1; } s.inv = 0;
  if (T.ai && OMEN.has(spell)) { const d = [2.4, 1.9, 1.4][g.level]; g.omens.push({ spell, t: T.id, x, z, s: { x: s.x, z: s.z }, left: d, d }); g.fx.push({ t: 'omen', x, z, spell, tribe: T.id }); } // les rivales annoncent leurs gros sorts
  else CAST[spell](g, T.id, x, z, { x: s.x, z: s.z }); g.fx.push({ t: 'cast', x: s.x, z: s.z }); }

/* ---------- Dégâts ---------- */
function hurt(g, u, d, by, magic) {
  if (u.hp <= 0 || u.st === 'captive') return;
  if (u.shield > 0) d *= magic ? 0.1 : 0.45;
  if (u.ghost) d = 999;
  u.hp -= d; u.hitT = 0.15; u.hitAt = g.time; if (u.k === 'preacher') { u.shock = g.time + 1.1; u.warm = 0; } // un prêcheur frappé perd le fil de son sermon
  if (u.st === 'listen') { u.st = 'idle'; u.immune = 2.5; } u.conv = 0;
  if (by >= 0 && by < WILD) { u.lastBy = by; if (u.t < WILD) g.tribes[u.t].lastFoe = by; } if (!by && u.t && u.t < WILD) g.tribes[u.t].provoked = g.time;
  if (by >= 0 && by < WILD && u.t !== by && (u.t === 0 || u.t < WILD && g.tribes[u.t].human)) alarm(g, u, u.t);
}
function alarm(g, p, t = 0) { const T = g.tribes[t]; if (g.time - (T.alertT == null ? -99 : T.alertT) > 15) { T.alertT = g.time; g.fx.push({ t: 'alert', x: p.x, z: p.z, tribe: t, ui: 1 }); } }
function fling(g, u, vx, vy, vz) { if (u.inB || u.st === 'captive' || u.shield > 0) return; if (u.st === 'cast' || u.st === 'listen') set(u, 'idle'); u.chant = null; u.vx = vx; u.vy = vy; u.vz = vz; u.y = Math.max(u.y, 0.05); u.air = true; u.light = false; }
function hurtB(g, b, d, by) { if (b.type === 'circle') return; if (by === 0 && b.t) g.tribes[b.t].provoked = g.time; if (b.outpost && b.hp > 0 && b.hp <= d) { if (by >= 0 && by < WILD) g.tribes[by].posts = (g.tribes[by].posts || 0) + 1; g.fx.push({ t: 'outpost', x: b.x, z: b.z, tribe: by, old: b.t }); for (const u of g.units) if (u.post && u.post.b === b) u.post = null; } b.hp -= d; b.hitT = 0.2; b.hitAt = g.time; b.hitBy = by; if (b.t === 0 && by > 0) alarm(g, b); }
function burn(b, t) { if (b.type !== 'circle' && !b.veh) { b.burn = 7; b.burnBy = t; } }
function areaHurt(g, x, z, r, dU, dB, by, push) {
  near(g, x, z, r, (u, d) => {
    if (u.k === 'wild' || u.t !== by && !enemy(u.t, by)) return; // un sort épargne les alliées
    const k = 1 - d / r * 0.6; if (dU) hurt(g, u, dU * k, by, 1);
    if (push) { const a = Math.atan2(wd(z, u.z), wd(x, u.x)); fling(g, u, Math.cos(a) * push * k, push * 0.9 * k, Math.sin(a) * push * k); }
  });
  if (dB) for (const b of [...g.buildings, ...g.vehicles]) if ((b.t === by || enemy(b.t, by)) && dist(b, { x, z }) < r + b.r) { hurtB(g, b, dB, by); burn(b, by); }
}
const foeOf = (u, t) => enemy(u.t, t) && u.t !== WILD && u.st !== 'captive';

/* ---------- Sorts ---------- */
const buff = (k, secs) => (g, t, x, z) => { g.fx.push({ t: k, x, z }); near(g, x, z, SPELL[k].r, u => { if (u.t === t) u[k === 'invis' ? 'inv' : k] = secs; }); };
/* Failles : le sol se fend et fume, puis crache sa lave si personne ne l'a aplani à temps */
const RIFT = 32;
function riftStep(g, dt) {
  if ((g.riftT = (g.riftT == null ? 170 : g.riftT) - dt) <= 0) { g.riftT = g.riftEvery * (0.8 + g.rand() * 0.4); const l = g.tribes.filter(t => !t.out), T = l.length ? g.tribes[0].out || g.rand() < 0.5 ? l[Math.floor(g.rand() * l.length)] : g.multi ? l[Math.floor(g.rand() * l.length)] : g.tribes[0] : null;
    if (T) for (let i = 0; i < 60; i++) { const a = g.rand() * 7, r = 9 + g.rand() * 10, p = { x: wrap(T.base.x + Math.cos(a) * r), z: wrap(T.base.z + Math.sin(a) * r) }, c = cell(p); if (!g.walk[c] || g.H[c] < 0.7 || g.comp[c] !== g.comp[cell(T.base)] || g.totems.some(t => dist(t, p) < 7) || g.rifts.some(q => dist(q, p) < 12)) continue; g.rifts.push({ x: p.x, z: p.z, left: RIFT, tribe: T.id, id: g.nextId++ }); disc(p.x, p.z, 2.2, (i, d) => { g.S[i] = Math.max(g.S[i], 1 - d / 3); }); g.texDirty = true; g.fx.push({ t: 'rift', x: p.x, z: p.z, tribe: T.id }); break; } }
  for (const q of g.rifts) { q.left -= dt; if (g.rand() < dt * (q.left < 10 ? 9 : 3)) g.fx.push({ t: 'burn', x: q.x + g.rand() * 2 - 1, z: q.z + g.rand() * 2 - 1 }); if (q.left <= 0) { q.done = true; const { x, z } = q; g.fx.push({ t: 'quake', x, z, big: 1 }, { t: 'erupt', x, z, tribe: q.tribe });
    g.jobs.push({ k: 'rift', x, z, p: 0 }); } }
  if (g.rifts.some(q => q.done)) g.rifts = g.rifts.filter(q => !q.done);
}
/* Effets qui durent : chacun est une simple donnée { k, p, … } dans g.jobs. Ils s'enregistrent donc avec la partie et reprennent là où ils en étaient. */
const EFFECT = {
  rift(g, j, dt) { const { x, z } = j; j.p += dt; if (j.p < 2) disc(x, z, 5, (i, d) => { g.H[i] += 0.55 * (d < 1.1 ? 0.7 : 1 - d / 5) * dt; }); if (j.p < 6) { disc(x, z, 1.4, i => { g.L[i] = Math.min(1.7, g.L[i] + dt * 2.2); }); g.lavaOn = 40; if (g.rand() < dt * 12) g.fx.push({ t: 'lava', x, z }); if (g.rand() < dt * 1.1) meteor(g, -1, x + g.rand() * 12 - 6, z + g.rand() * 12 - 6); } touch(g); return j.p > 6; },
  bridge(g, j, dt) { const { ax, az, dx, dz, L, h0, h1 } = j; const q = Math.min(1, j.p + dt / 2.2);
      for (let k = j.p * L; k <= q * L + 0.5; k += 0.5) { const f = k / L, h = h0 + (h1 - h0) * f, X = ax + dx * f, Z = az + dz * f; disc(X, Z, 2.4, (i, d) => { const w = h - Math.max(0, d - 1.3) * 0.75; if (g.H[i] < w) g.H[i] = w; }); if (g.rand() < 0.4) g.fx.push({ t: 'dust', x: X, z: Z }); }
      j.p = q; touch(g); return j.p >= 1; },
  flatten(g, j, dt) { const { x, z, h } = j; j.p += dt; level(g, x, z, 4, h, Math.min(1, dt * 4), 2.5); return j.p > 1.6; },
  quake(g, j, dt) { const { x, z, t, a } = j; const e = Math.min(dt, 1.8 - j.p); j.p += dt; disc(x, z, 7, (i, d, X, Z) => { const ox = X - x, oz = Z - z, side = ox * Math.sin(a) - oz * Math.cos(a), f = 1 - smooth(d / 7); g.H[i] += (Math.abs(side) < 0.9 ? -3.4 * f : (side > 0 ? 1 : -1) * 1.5 * f * Math.exp(-Math.abs(side) * 0.35)) * e / 1.8; }); touch(g); for (const b of g.buildings) if (dist(b, { x, z }) < 6 + b.r) hurtB(g, b, 70 * dt, t); near(g, x, z, 6, u => { if (u.k !== 'wild' && !u.air && u.st !== 'ride' && g.rand() < dt * 0.9) { hurt(g, u, 18, t, 1); fling(g, u, g.rand() * 4 - 2, 4, g.rand() * 4 - 2); } }); if (g.rand() < dt * 8) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return j.p >= 1.8; },
  erosion(g, j, dt) { const { x, z, t } = j; j.p += dt; disc(x, z, 6.5, (i, d) => { const v = (1 - smooth(d / 6.5)) * 4.6 * dt / 6; if (g.H[i] > -1.5) g.H[i] -= v * (0.6 + g.rand() * 0.8); }); touch(g); for (const b of g.buildings) if (dist(b, { x, z }) < 5 + b.r) hurtB(g, b, 16 * dt, t); if (g.rand() < dt * 5) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return j.p > 6; },
  volcano(g, j, dt) { const { x, z, t } = j; j.p += dt;
      if (j.p < 3) disc(x, z, 7, (i, d) => { g.H[i] += (d < 1.2 ? 1.15 : 1.65 * Math.pow(1 - d / 7, 1.25)) * dt; });
      if (j.p > 1.5 && j.p < 9) { disc(x, z, 1.6, i => { g.L[i] = Math.min(2.4, g.L[i] + dt * 3.4); }); g.lavaOn = 40; if (g.rand() < dt * 14) g.fx.push({ t: 'lava', x, z }); if (g.rand() < dt * 1.6) meteor(g, t, x + g.rand() * 12 - 6, z + g.rand() * 12 - 6); }
      touch(g); return j.p > 9; },
  firestorm(g, j, dt) { const { x, z, t } = j; j.p += dt; while (j.n < j.p * 5 && j.n < 26) { j.n++; const a = g.rand() * 7, r = Math.sqrt(g.rand()) * 7; meteor(g, t, x + Math.cos(a) * r, z + Math.sin(a) * r); } return j.n >= 26; },
  arma(g, j, dt) { const { x, z } = j; j.p += dt; level(g, x, z, 9, 3.2, Math.min(1, dt * 3), 5);
      if (j.p > 2.2 && !j.done) { j.done = true; const c = {}; for (const u of g.units) if (u.t !== WILD && u.hp > 0 && !u.air) { leave(u); const i = c[u.t] = (c[u.t] || 0) + 1, a = u.t / g.tribes.length * 6.283 + (i % 9 - 4) * 0.12, r = 7.5 - Math.floor(i / 9) * 0.55; u.x = wrap(x + Math.cos(a) * Math.max(1, r)); u.z = wrap(z + Math.sin(a) * Math.max(1, r)); set(u, 'move', { x, z }); } g.fx.push({ t: 'teleport', x, z }); }
      return j.p > 2.4; },
  rise(g, j, dt) { const { x, z, r, h, secs, n: wilds } = j; j.p += dt; disc(x, z, r + 3, (i, d) => { const to = h * (1 - smooth((d - r * 0.35) / (r * 0.75))) - 0.6 * smooth((d - r) / 3); if (g.H[i] < to) g.H[i] += Math.max(0, to - g.H[i]) * Math.min(1, dt * 3 / secs * (1 + j.p)); }); touch(g); if (g.rand() < dt * 8) g.fx.push({ t: 'dust', x: x + g.rand() * r * 2 - r, z: z + g.rand() * r * 2 - r }); if (j.p < secs) return false; disc(x, z, r + 3, (i, d) => { g.H[i] = Math.max(g.H[i], h * (1 - smooth((d - r * 0.35) / (r * 0.75))) - 0.6 * smooth((d - r) / 3)); }); touch(g); if (wilds) settle(g, x, z, r, wilds); return true; },
  sink(g, j, dt) { const { x, z, r, secs } = j; j.p += dt; disc(x, z, r + 2, (i, d) => { const to = -1.7 + 2.2 * smooth((d - r) / 2 + 0.2), v = Math.max(0.12, (g.H[i] - to) / Math.max(0.6, secs - j.p)) * dt; if (g.H[i] > to) g.H[i] = Math.max(to, g.H[i] - v * (d < r * clamp(j.p / secs * 1.25, 0.3, 1.2) ? 1.6 : 0.35)); }); touch(g); if (g.rand() < dt * 5) g.fx.push({ t: 'dust', x: x + g.rand() * r * 2 - r, z: z + g.rand() * r * 2 - r }); return j.p >= secs; }
};
const CAST = {
  blast(g, t, x, z) {
    g.fx.push({ t: 'blast', x, z });
    near(g, x, z, SPELL.blast.r, (u, d) => { if (!foeOf(u, t)) return; hurt(g, u, 22, t, 1); const a = Math.atan2(wd(z, u.z), wd(x, u.x)), k = 9 - d * 1.2; fling(g, u, Math.cos(a) * k, 7.5, Math.sin(a) * k); });
    for (const b of g.buildings) if (enemy(b.t, t) && dist(b, { x, z }) < 2.6 + b.r) hurtB(g, b, 75, t);
  },
  convert(g, t, x, z) {
    g.fx.push({ t: 'convert', x, z }); const T = g.tribes[t];
    near(g, x, z, SPELL.convert.r, u => { if (u.k !== 'wild' || pop(g, t) >= g.popmax) return; u.k = 'brave'; u.t = t; u.hp = KIND.brave.hp; set(u, 'idle'); T.converted++; });
  },
  lightning(g, t, x, z) { g.fx.push({ t: 'bolt', x, z }); areaHurt(g, x, z, SPELL.lightning.r, 210, 200, t, 5); disc(x, z, 1.6, i => { g.S[i] = 1; }); g.texDirty = true; },
  bridge(g, t, x, z, s) {
    const ax = s.x, az = s.z, dx = wd(ax, x), dz = wd(az, z), L = Math.hypot(dx, dz), h0 = Math.max(0.7, heightAt(g, ax, az)), h1 = Math.max(0.7, heightAt(g, x, z));
    g.jobs.push({ k: 'bridge', ax, az, dx, dz, L, h0, h1, p: 0 });
  },
  tornado(g, t, x, z) { g.tornados.push({ x, z, t, life: 9, a: g.rand() * 6, id: g.nextId++ }); g.fx.push({ t: 'wind', x, z }); },
  swamp(g, t, x, z) { disc(x, z, SPELL.swamp.r, i => { if (g.H[i] > 0) g.W[i] = 45; }); g.texDirty = true; g.fx.push({ t: 'swamp', x, z }); },
  flatten(g, t, x, z) { if (g.rifts && g.rifts.some(q => dist(q, { x, z }) < 6)) { g.fx.push({ t: 'sealed', x, z, tribe: t }); g.tribes[t].sealed = (g.tribes[t].sealed || 0) + 1; g.rifts = g.rifts.filter(q => dist(q, { x, z }) >= 6); } const h = Math.max(0.6, heightAt(g, x, z)); g.fx.push({ t: 'quake', x, z }); g.jobs.push({ k: 'flatten', x, z, h, p: 0 }); },
  quake(g, t, x, z) {
    const a = g.rand() * Math.PI;
    g.fx.push({ t: 'quake', x, z, big: 1 });
    g.jobs.push({ k: 'quake', x, z, t, a, p: 0 });
  },
  erosion(g, t, x, z) {
    g.fx.push({ t: 'quake', x, z });
    g.jobs.push({ k: 'erosion', x, z, t, p: 0 });
  },
  volcano(g, t, x, z) {
    g.fx.push({ t: 'quake', x, z, big: 1 });
    g.jobs.push({ k: 'volcano', x, z, t, p: 0 });
  },
  firestorm(g, t, x, z) { g.jobs.push({ k: 'firestorm', x, z, t, p: 0, n: 0 }); },
  shield: buff('shield', 28), invis: buff('invis', 35), rage: buff('rage', 25),
  swarm(g, t, x, z) { g.swarms.push({ x, z, t, life: 9, id: g.nextId++ }); g.fx.push({ t: 'swarm', x, z }); },
  hypno(g, t, x, z) { g.fx.push({ t: 'hypno', x, z }); let n = 0; near(g, x, z, SPELL.hypno.r, u => { if (!foeOf(u, t) || u.k === 'shaman' || u.shield > 0 || u.st === 'ride' || n >= 7) return; n++; if (!u.hypT) u.hypO = u.t; u.t = t; u.hypT = 28; leave(u); set(u, 'idle'); u.q = null; }); },
  ghost(g, t, x, z) { g.fx.push({ t: 'ghost', x, z }); const ks = ['warrior', 'warrior', 'fire', 'warrior', 'preacher', 'warrior']; ks.forEach((k, i) => { const p = { x: x + Math.cos(i) * 1.6, z: z + Math.sin(i) * 1.6 }; if (g.walk[cell(p)]) { const u = addUnit(g, t, k, p.x, p.z); u.ghost = 45; } }); },
  teleport(g, t, x, z, s) { g.fx.push({ t: 'teleport', x: s.x, z: s.z }, { t: 'teleport', x, z }); let i = 0; const l = []; near(g, s.x, s.z, SPELL.teleport.r, u => { if (u.t === t && !u.inB) l.push(u); }); for (const u of l) { const p = { x: x + Math.cos(i * 2.4) * 0.5 * Math.sqrt(i), z: z + Math.sin(i * 2.4) * 0.5 * Math.sqrt(i) }; i++; const q = g.walk[cell(p)] ? p : { x, z }; u.x = wrap(q.x); u.z = wrap(q.z); set(u, 'idle'); } },
  angel(g, t, x, z) { g.angels.push({ x, z, t, y: 14, life: 32, cd: 1, yaw: 0, id: g.nextId++ }); g.fx.push({ t: 'angel', x, z }); },
  arma(g, t, x, z) { // tous les vivants sont convoqués dans l'arène
    g.fx.push({ t: 'quake', x, z, big: 1 }, { t: 'arma', x, z });
    g.jobs.push({ k: 'arma', x, z, p: 0 });
  }
};
function meteor(g, t, x, z) { g.shots.push({ kind: 'meteor', x: wrap(x), z: wrap(z), y: 22, t, id: g.nextId++ }); }
const pop = (g, t) => { let n = 0; for (const u of g.units) if (u.t === t && u.hp > 0 && !u.ghost) n++; return n; };
const baseRoom = g => g.small ? 16 : 10, SMALLROOM = [0, 4, 8, 12];
function housing(g, t) { let n = baseRoom(g); for (const b of g.buildings) if (b.t === t && b.done >= 1) n += b.type === 'hut' ? (g.small ? SMALLROOM : HUT.room)[b.lvl] : 0; return n; }

/* ---------- Bois et chantiers ---------- */
const vehiclesOf = (g, b) => g.vehicles.filter(v => v.from === b).length;
function pileNeed(g, b) { // bois attendu devant l'entrée d'un bâtiment terminé
  if (b.done < 1) return 0;
  if (b.type === 'hut') return b.lvl < 3 && b.up >= 1 && !b.work ? HUT.wood[b.lvl] : 0;
  return BUILD[b.type].makes && vehiclesOf(g, b) < 3 ? BUILD[b.type].vwood : 0;
}
function carriers(g, b, me) { let n = 0; for (const u of g.units) if (u !== me && u.o && u.o.b === b && (u.st === 'build' || u.st === 'fetch' || u.st === 'harvest') && (u.carry || u.tree)) n++; return n; }
const wants = (g, b, me) => (b.done < 1 ? b.prep >= 1 ? b.need - b.wood : 0 : pileNeed(g, b) - b.pile) - carriers(g, b, me);
const builders = (g, b) => { let n = 0; for (const u of g.units) if ((u.st === 'build' || u.st === 'repair') && u.o.b === b) n++; return n; };
function chop(g, u, by, dt) { // vrai quand l'unité porte une bûche ; 'none' s'il n'y a plus d'arbre
  if (u.carry) return true;
  if (!u.tree || u.tree.size < 1) {
    dropTree(u); let best = null, bd = 1e9; const c = g.comp[cell(u)];
    for (const t of g.trees) if (t.size >= 1 && t.claims < 2) { const d = dist(by, t) + dist(u, t) * 0.4; if (d < bd && g.comp[cell(t)] === c) { bd = d; best = t; } }
    if (!best) return 'none'; u.tree = best; best.claims++; u.chopT = 0;
  }
  const r = go(g, u, u.tree.x, u.tree.z, 1.3, dt);
  if (r === 1) { u.act = true; u.yaw = Math.atan2(wd(u.x, u.tree.x), wd(u.z, u.tree.z)); u.chopT += dt; if (u.chopT > 1.4) { u.tree.size--; dropTree(u); u.carry = 1; g.tribes[u.t].cut = (g.tribes[u.t].cut || 0) + 1; g.fx.push({ t: 'wood', x: u.x, z: u.z }); return true; } }
  else if (r === 2) { dropTree(u); return 'none'; }
  return false;
}
/* Le terrain bouge : si la case devant la porte n'est plus praticable, on entre en longeant le mur. */
const atDoor = (g, u, b, p, stop, dt) => !g.walk[cell(p)] && dist(u, b) < b.r + 1.8 ? 1 : go(g, u, p.x, p.z, stop, dt);
/* File d'attente d'un camp. b.line : numéros des fidèles dans l'ordre d'arrivée ; on y entre en approchant, on en sort dès qu'on fait autre chose. */
function standInLine(g, b, u) {
  if (b.lineT !== g.time) { b.lineT = g.time; const here = b.lineS || []; b.line = Array.isArray(b.line) ? b.line.filter(i => here.includes(i)) : []; b.lineS = []; }
  b.lineS.push(u.id); const i = b.line.indexOf(u.id); if (i >= 0) return i; if (dist(u, b) < b.r + 6) return b.line.push(u.id) - 1; return Math.max(3, b.line.length);
}
/* Places de la file, de la porte vers l'arrière puis en cercles plus larges ; le devant reste libre pour ceux qui sortent. */
function lineSpots(g, b) {
  const key = (g.navVer || 0) + ':' + (g.bVer || 0); if (b.spotK === key) return b.spots; const step = g.small ? 0.78 : 1.08, l = [], C = g.comp[cell(door(b, 1))];
  for (let ring = 0; ring < 5 && l.length < 80; ring++) { const k = b.r + 0.8 + ring * step, n = Math.floor((6.283 - 1.5) * k / step); for (let i = 0; i <= n; i++) { const a = b.rot + 0.75 + (ring % 2 ? n - i : i) * step / k, q = { x: wrap(b.x + Math.sin(a) * k), z: wrap(b.z + Math.cos(a) * k) }; if (g.walk[cell(q)] && g.comp[cell(q)] === C && !g.buildings.some(o => o !== b && dist(o, q) < o.r + 0.5)) l.push(q); } }
  b.spotK = key; return b.spots = l;
}
const door = (b, d = 0.7) => ({ x: b.x + Math.sin(b.rot) * (b.r + d), z: b.z + Math.cos(b.rot) * (b.r + d) });
function ramp(g, b) { // un chantier en pente ne doit jamais isoler le bâtiment : on taille un chemin jusqu'au terrain voisin
  if (g.navDirty) updateNav(g); const n = {}, p0 = door(b, 0.9); disc(b.x, b.z, b.r + 9, (i, d) => { if (d > b.r + 4 && g.comp[i]) n[g.comp[i]] = (n[g.comp[i]] || 0) + 1; });
  const main = +Object.keys(n).sort((x, y) => n[y] - n[x])[0]; if (!main || g.comp[cell(p0)] === main) return false;
  const h0 = heightAt(g, b.x, b.z); let best = null, bs = 1e9;
  for (let k = 0; k < 32; k++) { const a = b.rot + k * Math.PI / 16; for (let L = b.r + 3; L < b.r + 14; L++) { const e = { x: b.x + Math.sin(a) * L, z: b.z + Math.cos(a) * L }; if (g.comp[cell(e)] !== main) continue; const m = Math.abs(heightAt(g, e.x, e.z) - h0) / (L - b.r - 0.5), q = Math.max(0, m - 0.8) * 60 + L * 0.5 + Math.min(k, 32 - k) * 0.12; if (q < bs) { bs = q; best = { a, L, h: heightAt(g, e.x, e.z) }; } } }
  if (!best) return false; const c = Math.sin(best.a), q = Math.cos(best.a), r0 = b.r + 0.5;
  disc(b.x + c * best.L / 2, b.z + q * best.L / 2, best.L / 2 + 3, (i, d, X, Z) => { const px = X - b.x, pz = Z - b.z, t = px * c + pz * q, off = Math.abs(px * q - pz * c); if (t < r0 - 0.5 || t > best.L + 0.7) return; const w = 1 - smooth((off - 1.3) / 1.6), h = h0 + (best.h - h0) * clamp((t - r0) / (best.L - r0), 0, 1); g.H[i] += (h - g.H[i]) * w; });
  touch(g); updateNav(g); return true;
}
/* Répartition : une fois par seconde, chaque tribu déplace ses bâtisseurs du chantier le plus fourni vers le moins fourni.
   Avec beaucoup de plans et peu de bras, on termine quelques chantiers au lieu de les commencer tous.
   Un ordre donné à la main (o.hand) est respecté : seul le surplus au-delà de cinq part ailleurs. */
const openSites = (g, t) => g.buildings.filter(b => b.t === t && b.done < 1 && !b.razed && b.hp > 0);
function share(g, t) {
  const S = openSites(g, t); if (S.length < 2) return; const W = new Map(S.map(b => [b, []])); for (const u of g.units) if (u.t === t && u.st === 'build' && W.has(u.o.b)) W.get(u.o.b).push(u);
  let all = 0; for (const l of W.values()) all += l.length; const step2 = b => (b.prep || 0) + b.done * 3 + b.wood * 0.2; // une équipe de trois par chantier : on ouvre autant de chantiers qu'on a d'équipes, les plus avancés d'abord
  const open = new Set(S.slice().sort((a, b) => step2(b) - step2(a) || W.get(b).length - W.get(a).length || a.id - b.id).slice(0, Math.max(1, Math.floor(all / 3)))), load = b => W.get(b).length + (open.has(b) ? 0 : 3);
  for (let k = 0; k < 8; k++) { S.sort((a, b) => load(a) - load(b)); let moved = false;
    for (const to of S) { const n = load(to); if (!open.has(to)) continue; for (let i = S.length - 1; i >= 0 && !moved; i--) { const from = S[i], l = W.get(from); if (from === to || !l.length) continue; if (load(from) - n < (open.has(from) ? 2 : 1)) break;
        const u = l.filter(u => !u.carry && !u.tree && !u.air && (!u.o.hand || l.length > 5) && g.time - (u.movedT == null ? -9 : u.movedT) > 5 && g.comp[cell(u)] === g.comp[cell(to)] && dist(u, to) < (n ? 34 : 60) && (l.length > 1 || !open.has(from))).sort((a, b) => dist(a, to) - dist(a, from) * 0.3 - dist(b, to) + dist(b, from) * 0.3)[0];
        if (u) { const q = u.q; set(u, 'build', { b: to }); u.q = q; u.movedT = g.time; l.splice(l.indexOf(u), 1); W.get(to).push(u); moved = true; } } if (moved) break; }
    if (!moved) return; }
}
/* Chantier terminé : on passe à un chantier que personne ne tient, sinon on s'installe dans la hutte */
function nextSite(g, u) {
  if (u.q) u.q = u.q.filter(n => !(n.type === 'build' && (n.o.b.done >= 1 || n.o.b.hp <= 0 || n.o.b.razed || builders(g, n.o.b) > 0))); if (u.q && u.q.length) return null;
  return openSites(g, u.t).filter(b => builders(g, b) < 3 && g.comp[cell(b)] === g.comp[cell(u)] && dist(u, b) < 40).sort((a, b) => dist(a, u) + team(builders(g, a)) - dist(b, u) - team(builders(g, b)))[0];
}
const team = n => n > 2 ? n * 9 : n ? -14 : 4; // on complète une équipe de trois avant d'ouvrir le chantier suivant
const labour = b => 60 + b.need * 6; // secondes de travail pour un seul bâtisseur : hutte 78, tour 90, camp 108
function buildStep(g, u, b, dt) {
  if (b.hp <= 0 || b.done >= 1) { u.carry = 0; set(u, 'idle'); u.idle = 1; let n = 9; if (b.hp > 0 && b.type === 'hut' && !b.razed && !(u.q && u.q.length)) { n = b.inside.length; for (const q of g.units) if (q.st === 'enter' && q.o.b === b) n++; }
    if (n < 2 && !g.tribes[u.t].ai) { const site = openSites(g, u.t).find(q => q.type !== 'hut' && builders(g, q) < 4 && g.comp[cell(q)] === g.comp[cell(u)] && dist(u, q) < 40); if (site) { set(u, 'build', { b: site }); u.lent = b.id; return; } } // un camp ou une fosse attend des bras : on y va d'abord, on s'installera après
    if (n >= 2) { const next = nextSite(g, u); if (next) { set(u, 'build', { b: next }); return; } const h = u.lent && g.buildings.find(q => q.id === u.lent); u.lent = 0; if (h && h.hp > 0 && h.done >= 1 && !h.razed && h.inside.length < HUT.cap[h.lvl || 1]) { set(u, 'enter', { b: h }); return; } } if (n < HUT.cap[b.lvl || 1]) set(u, 'enter', { b }); return; } // deux bâtisseurs s'installent dans leur hutte, les autres vont au chantier suivant
  if (b.prep >= 1 && (u.carry || u.tree || wants(g, b, u) > 0) && !u.carry) { const r = chop(g, u, b, dt); if (r !== 'none') return; }
  if (u.o.a == null || dist(u, b) > b.r + 2.5) u.o.a = Math.atan2(wd(b.z, u.z), wd(b.x, u.x)) + (u.id % 5 - 2) * 0.42;
  const a = b.prep < 1 ? u.id * 2.4 : u.o.a, k = b.prep < 1 ? b.r * (0.35 + (u.id % 3) * 0.3) : b.r + 0.1, p = u.carry ? door(b) : { x: b.x + Math.cos(a) * k, z: b.z + Math.sin(a) * k }, r = u.carry ? atDoor(g, u, b, p, 0.6, dt) : go(g, u, p.x, p.z, 0.6, dt, b.prep < 1 ? b : null);
  if (r === 2) { u.carry = 0; set(u, 'idle'); return; }
  if (r !== 1) return;
  if (u.carry) { u.carry = 0; b.wood = Math.min(b.need, b.wood + 1); g.fx.push({ t: 'drop', x: u.x, z: u.z }); return; }
  u.act = true; u.yaw = Math.atan2(wd(u.x, b.x), wd(u.z, b.z));
  if (b.prep < 1) { // 1. on tasse le sol et on dégage les arbres
    if (b.base == null) { b.base = Math.max(0.5, heightAt(g, b.x, b.z)); let gap = 0; disc(b.x, b.z, b.r + 2.5, i => { gap = Math.max(gap, Math.abs(g.H[i] - b.base)); }); b.skirt = clamp(gap * 1.7, 2.2, 4.5); for (const t of g.trees) if (dist(t, b) < b.r + 0.7) { b.wood = Math.min(b.need, b.wood + 1); t.size = 0; } }
    b.prep = Math.min(1, b.prep + dt / 26); level(g, b.x, b.z, b.r + 0.5, b.base, Math.min(1, dt * 1.6), b.skirt || 2.2); if (g.rand() < dt * 1.5) g.fx.push({ t: 'dust', x: u.x, z: u.z });
    if (b.prep >= 1) { level(g, b.x, b.z, b.r + 0.5, b.base, 1, b.skirt || 2.2); ramp(g, b); }
    return;
  }
  b.done = Math.min(b.done + dt / labour(b), b.wood / b.need); // 2. puis chaque bûche fait monter les murs
  if (b.done >= 1) { g.tribes[b.t].built++; g.fx.push({ t: 'built', x: b.x, z: b.z, tribe: b.t, type: b.type }); }
}
function woodStep(g, u, dt) { // fetch : un habitant ravitaille sa hutte ; harvest : récolte ; repair : réparation
  const o = u.o; let b = o.b;
  if (u.st === 'harvest') { if (!u.carry) { const r = chop(g, u, u, dt); if (r === 'none') { set(u, 'idle'); } if (r !== true) return; }
    if (!b || b.hp <= 0 || wants(g, b, u) <= 0) { b = null; let bd = 60; for (const q of g.buildings) if (q.t === u.t && wants(g, q, u) > 0) { const d = dist(u, q); if (d < bd && g.comp[cell(q)] === g.comp[cell(u)]) { bd = d; b = q; } } if (!b) { u.carry = 0; set(u, 'idle'); u.idle = 2; return; } o.b = b; } }
  else { if (b.hp <= 0 || b.t !== u.t || u.st === 'repair' && b.hp >= b.max * 0.98) { u.carry = 0; set(u, 'idle'); u.idle = 1; return; }
    if (!u.carry) { if (u.st === 'fetch' && wants(g, b, u) <= 0) { set(u, 'enter', { b }); return; } const r = chop(g, u, b, dt); if (r === 'none') set(u, 'idle'); if (r !== true) return; } }
  const p = door(b), r = atDoor(g, u, b, p, 0.7, dt); if (r === 2) { u.carry = 0; set(u, 'idle'); }
  if (r !== 1) return; u.carry = 0; g.fx.push({ t: 'drop', x: u.x, z: u.z });
  if (u.st === 'repair') { b.hp = Math.min(b.max, b.hp + Math.max(90, b.max * 0.35)); return; }
  if (b.done < 1) b.wood = Math.min(b.need, b.wood + 1); else b.pile++;
  if (u.st === 'fetch') set(u, 'enter', { b }); else if (u.q && u.q.length) set(u, 'idle');
}

/* ---------- Comportement d'une unité ---------- */
function unitStep(g, u, dt) {
  if (u.st === 'captive') { u.x = u.o.x; u.z = u.o.z; u.y = 0; u.moving = u.act = false; return; }
  const K = KIND[u.k]; if (u.hp < K.hp && u.k !== 'wild' && !u.ghost && u.st !== 'drown' && g.time - (u.hitAt == null ? -99 : u.hitAt) > 8) u.hp = Math.min(K.hp, u.hp + K.hp * dt * (u.st === 'in' ? 0.05 : 0.015)); // au calme on se remet, trois fois plus vite dans une hutte
  u.moving = false; u.act = false; u.cd -= dt; u.think -= dt; if (u.immune > 0) u.immune -= dt; if (u.hitT > 0) u.hitT -= dt;
  if (u.shield > 0) u.shield -= dt; if (u.inv > 0) u.inv -= dt; if (u.rage > 0) u.rage -= dt; if (u.reveal > 0) u.reveal -= dt;
  if (u.ghost) { u.ghost -= dt; if (u.ghost <= 0) { u.hp = 0; return; } }
  if (u.hypT) { u.hypT -= dt; if (u.hypT <= 0) { u.hypT = 0; if (!g.tribes[u.hypO].out) { leave(u); u.t = u.hypO; set(u, 'idle'); } } }
  if (u.air) {
    u.vy -= 18 * dt; u.x = wrap(u.x + u.vx * dt); u.z = wrap(u.z + u.vz * dt); u.y += u.vy * dt;
    if (u.y <= 0 && u.vy < 0) { if (u.vy < -11) hurt(g, u, -u.vy * 2.5, -1); u.y = 0; u.air = false; u.nav = 0; if (!u.light) g.fx.push({ t: 'thud', x: u.x, z: u.z }); }
    return;
  }
  const c = cell(u), h = heightAt(g, u.x, u.z);
  if (u.inB) { u.x = u.inB.x; u.z = u.inB.z; if (u.st === 'ride') { if (u.k === 'fire') guard(g, u, 11); return; } }
  else {
    if (h < -0.12) { if (u.st !== 'drown') { set(u, 'drown'); g.fx.push({ t: 'splash', x: u.x, z: u.z }); } u.hp -= dt * K.hp / 1.6; u.y = -(1 - u.hp / K.hp) * 0.8 - h; return; }
    if (u.st === 'drown') { u.y = 0; set(u, 'idle'); }
    if (g.L[c] > 0.12) { hurt(g, u, 130 * dt, -1); if (g.rand() < dt * 5) g.fx.push({ t: 'burn', x: u.x, z: u.z }); }
    if (g.W[c] > 0 && u.k !== 'wild') { hurt(g, u, 60 * dt, -1, 1); if (g.rand() < dt * 4) g.fx.push({ t: 'bubble', x: u.x, z: u.z }); }
  }
  if (u.chant) { const c = u.chant, T = g.tribes[u.t]; if ((c.w += dt) > 0.35) { u.chant = null; if (T.spells[c.spell].n) fire(g, T, c.spell, c.x, c.z, u); } } // sort lancé en marchant
  if (u.st === 'in' && !u.inB) set(u, 'idle');
  const o = u.o;
  if (u.st === 'listen') { u.y = 0; return; }
  if (u.k === 'wild') { u.idle += dt; if (u.st === 'move') { if (go(g, u, o.x, o.z, 0.4, dt)) set(u, 'idle'); } else if (u.idle > 3 && g.rand() < dt * 0.3) { const p = { x: u.home.x + g.rand() * 7 - 3.5, z: u.home.z + g.rand() * 7 - 3.5 }; if (g.walk[cell(p)]) set(u, 'move', p); } return; }

  const fighter = u.k !== 'brave' && u.k !== 'shaman' && u.k !== 'spy';
  if (u.k === 'preacher' && !u.inB && g.time - (u.preachT == null ? -9 : u.preachT) < 0.2 && !(o && o.calm) && u.st !== 'man' && u.st !== 'pray') { u.tgt = null; u.idle = 0; return; } // on l'écoute : il ne bouge plus tant que dure le sermon
  if (u.think <= 0) { // riposte et acquisition de cible
    u.think = 0.35 + g.rand() * 0.15;
    // un fidèle au travail ou en marche se défend si l'ennemi est tout près, puis reprend sa tâche ; en prière, seulement s'il est frappé
    const hand = u.k === 'brave' && !(o && o.calm) && (['build', 'fetch', 'repair', 'harvest', 'move'].includes(u.st) || u.st === 'pray' && g.time - (u.hitAt == null ? -99 : u.hitAt) < 2);
    const passive = hand ? false : u.st === 'cast' || u.st === 'train' || u.st === 'enter' || u.st === 'in' || u.st === 'board' || u.st === 'pray' && !fighter || u.st === 'move' && (o.calm || !fighter) || o && o.calm || u.st === 'build' || u.st === 'fetch' || u.st === 'repair' || u.st === 'harvest' || u.k === 'spy' && u.reveal <= 0;
    if (u.tgt && (u.tgt.hp <= 0 || u.tgt.t === u.t || u.tgt.st === 'listen' || u.tgt.inB || passive || u.st !== 'attack' && dist(u, u.tgt) > (hand ? 5 : u.k === 'brave' ? g.time - (u.sore == null ? -9 : u.sore) < 5 ? 13 : 9 : 17))) u.tgt = null;
    if (u.st === 'escort' && u.tgt) { const s = g.tribes[u.t].shaman; if (s && dist(s, u.tgt) > 13) u.tgt = null; } // l'escorte ne s'éloigne pas de sa chamane
    if (u.post && u.st === 'idle' && dist(u, u.post) > 10) { const p = u.post; set(u, 'move', { x: p.x, z: p.z, calm: 1 }); return; } // en faction : on ne poursuit pas
    if (fighter && u.tgt && !u.tgt.bld && u.st !== 'attack' && u.st !== 'man' && !passive) { // on ne court pas après un fuyard quand un autre ennemi est là, et une troupe au repos ne s'éloigne pas
      const far = dist(u, u.tgt); if (far > reachOf(g, u, u.tgt) + 1) { const q = foe(g, u, Math.min(far, 9)); if (q && q !== u.tgt && dist(u, q) + 2 < far) u.tgt = q; }
      if (u.camp && u.st === 'idle' && dist(u, u.tgt) > 3 && dist(u, u.camp) > LEASH) { const p = u.camp; set(u, 'move', { x: p.x, z: p.z, back: 1 }); u.camp = p; return; } }
    if (fighter && onAssault(g, u)) u.tgt = aggressor(g, u);
    else if (!passive && (!u.tgt || u.tgt.bld)) u.tgt = foe(g, u, u.st === 'man' ? TOWER + 5 : fighter ? o && o.back ? 5 : u.st === 'move' && u.k !== 'fire' ? 9 : 12.5 : hand ? 3 : u.k === 'brave' ? 5 : 3.2) || u.tgt;
    if (!passive && fighter && !u.post && !u.tgt && u.st !== 'attack' && u.st !== 'patrol' && u.st !== 'escort') u.tgt = foeB(g, u, u.st === 'move' ? 7 : 12); // personne en vue : on s'en prend aux bâtiments à portée
    if (!passive && (u.st === 'move' || u.st === 'patrol') && !g.tribes[u.t].ai) { // en marche ou en ronde : trop loin de l'endroit où la poursuite a commencé, on reprend sa route et, quatre secondes, on ne répond qu'aux agresseurs
      if (u.tgt && !u.tgt.bld) { u.lead = u.lead || { x: u.x, z: u.z }; if (dist(u, u.lead) > LEASH) { u.slack = g.time + 4; u.lead = null; } } else u.lead = null;
      if (u.slack > g.time) u.tgt = aggressor(g, u); }
    if (fighter && u.st === 'idle' && !u.post && !(u.q && u.q.length) && !g.tribes[u.t].ai && !u.ghost) { // troupe du joueur au repos : elle retient sa place et y revient après le combat
      if (u.tgt) u.camp = u.camp || { x: u.x, z: u.z }; else if (u.camp) { const p = u.camp; if (dist(u, p) < 3) u.camp = null; else if (u.idle > 1.5) { set(u, 'move', { x: p.x, z: p.z, back: 1 }); return; } } }
  }
  if (u.st === 'man') { if (u.inB) { if (u.k === 'fire') guard(g, u, TOWER + 5); else u.tgt = null; if (u.k === 'spy' && u.think <= 0) { u.think = 0.5; near(g, u.x, u.z, 20, q => { if (q.k === 'spy' && enemy(q.t, u.t)) q.reveal = Math.max(q.reveal || 0, 2); }); } return; } // un espion de guet démasque les autres
    if (o.b.hp <= 0 || o.b.t !== u.t || manned(o.b, u)) { set(u, 'idle'); return; } const r = go(g, u, o.b.x, o.b.z, o.b.r + 0.5, dt); if (r === 1 && o.b.done >= 1) { u.inB = o.b; o.b.inside.push(u); } else if (r === 2) set(u, 'idle'); return; }
  if (u.tgt && u.st !== 'attack') { fight(g, u, u.tgt, dt); u.idle = 0; return; }

  switch (u.st) {
    case 'idle':
      if (u.q && u.q.length) { const n = u.q.shift(); issue(u, n.type, n.o); break; }
      u.idle += dt;
      if (u.k === 'brave' && !u.ghost && u.idle > 1.2 && u.think < 0.1) {
        const ai = g.tribes[u.t].ai; let best = null, bd = ai ? 90 : 34, st = 'build';
        for (const b of g.buildings) if (b.t === u.t) { const site = b.done < 1, fix = !site && b.hp < b.max * 0.7 && g.time - b.hitAt > 6; if (!site && !fix) continue; const n = builders(g, b), d = dist(u, b) + (site ? team(n) : n * 9); if (n < (site ? 6 : 2) && d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; st = site ? 'build' : 'repair'; } }
        if (best) { set(u, st, { b: best }); break; }
        if (u.stay > 0) u.stay -= 0.45; else if (u.idle > 4) { bd = ai && u.idle > 12 ? 140 : 30; for (const b of g.buildings) if (b.t === u.t && b.type === 'hut' && b.done >= 1 && b.inside.length < HUT.cap[b.lvl] && !(b.shut > g.time)) { const d = dist(u, b) - b.inside.length * 5; if (d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; } } if (best) set(u, 'enter', { b: best }); }
      }
      break;
    case 'move': { const left = dist(u, o); if (left < u.bd - 0.15) { u.bd = left; u.bt = 0; } else u.bt = (u.bt || 0) + dt; // la place est prise ou la foule bouche : on s'arrête là
      if (left < 2.4 && u.bt > 0.9 || left < 6 && u.bt > 7) { set(u, 'idle'); break; }
      if (go(g, u, o.x, o.z, 0.3, dt, { x: o.ax == null ? o.x : o.ax, z: o.az == null ? o.z : o.az })) { set(u, 'idle'); if (o.face != null) u.yaw = o.face; } break; }
    case 'patrol': { // aller et retour entre deux points, en attaquant ce qui passe
      if (o.rest > 0) { o.rest -= dt; break; } const p = o.leg ? { x: o.bx, z: o.bz } : o, d = dist(u, p); if (d < (o.best == null ? 1e9 : o.best) - 0.2) { o.best = d; o.bt = 0; } else o.bt = (o.bt || 0) + dt;
      if (go(g, u, p.x, p.z, 0.5, dt) || d < 3 && o.bt > 1 || o.bt > 8) { o.leg = o.leg ? 0 : 1; o.best = null; o.bt = 0; o.rest = 1.5; } break; }
    case 'escort': { const s = g.tribes[u.t].shaman; if (!s || s.inB || s.air) { u.idle = 0; break; } let n = 0, i = 0; for (const q of g.units) if (q.t === u.t && q.st === 'escort') { if (q === u) i = n; n++; } const a = i / n * 6.2832, r = 1.7 + n * 0.09, p = { x: wrap(s.x + Math.cos(a) * r), z: wrap(s.z + Math.sin(a) * r) }; if (dist(u, p) > (s.moving ? 0.5 : 1.1)) { const q = g.walk[cell(p)] ? p : s; go(g, u, q.x, q.z, 0.4, dt); } else u.yaw = a === a ? Math.atan2(Math.cos(a), Math.sin(a)) : u.yaw; break; }
    case 'torch': { // un espion met le feu aux arbres, l'un après l'autre
      if (!o.tree || o.tree.size <= 0 || !g.trees.includes(o.tree)) { let best = null, bd = 1e9; if ((o.n || 0) < 6) for (const t of g.trees) if (dist(t, o) < 6) { const d = dist(t, u); if (d < bd && g.comp[cell(t)] === g.comp[c]) { bd = d; best = t; } } if (!best) { set(u, 'idle'); break; } o.tree = best; o.w = 0; }
      const r = go(g, u, o.tree.x, o.tree.z, 1.2, dt); if (r === 2) { set(u, 'idle'); break; } if (r === 1) { u.act = true; u.yaw = Math.atan2(wd(u.x, o.tree.x), wd(u.z, o.tree.z)); if ((o.w += dt) > 1.6) { g.fx.push({ t: 'burn', x: o.tree.x, z: o.tree.z, high: 1 }, { t: 'burn', x: o.tree.x, z: o.tree.z }); o.tree.size = 0; o.tree = null; o.n = (o.n || 0) + 1; u.reveal = 1.5; } } break; }
    case 'attack': { const T = o.target; if (T.hp <= 0 || T.t === u.t || T.inB) { set(u, 'idle'); break; } if (u.tgt && fighter && u.tgt !== T && T.bld) { fight(g, u, u.tgt, dt); break; } fight(g, u, T, dt); break; }
    case 'build': buildStep(g, u, o.b, dt); break;
    case 'fetch': case 'harvest': case 'repair': woodStep(g, u, dt); break;
    case 'board': { const v = o.v, mine = v.t === u.t; if (!mine && v.inside.length || v.hp <= 0 || v.inside.length >= VEH[v.type].cap || v.y > 1 || v.goal) { set(u, 'idle'); break; } if (dist(u, v) < 2.4) { climb(g, u, v); break; } const p = o.p || (o.p = reachable(g, u, v.x, v.z)); if (go(g, u, p.x, p.z, 0.4, dt)) { if (dist(u, v) < 4.5) climb(g, u, v); else set(u, 'idle'); } break; }
    case 'enter': case 'train': {
      const b = o.b; if (b.hp <= 0 || b.t !== u.t) { set(u, 'idle'); break; }
      if (u.st === 'train' && b.done >= 1) { const w = standInLine(g, b, u); // la file s'enroule autour du bâtiment, par ordre d'arrivée ; seules les premières places vont à la porte
        if (w >= Math.min(3, 12 - b.inside.length)) { const l = lineSpots(g, b), q = l[Math.min(w, l.length - 1)]; if (!q) { u.yaw = Math.atan2(wd(u.x, b.x), wd(u.z, b.z)); break; }
          const d = dist(u, q); if (o.at !== w && d < 0.3) o.at = w; // rendu à sa place, on n'en bouge plus pour une bousculade
          if (d > (o.at === w ? 0.8 : 0.25)) { if (o.at === w) o.at = null; go(g, u, q.x, q.z, 0.2, dt, d > 6 ? door(b, 1.3) : null); } else u.yaw = Math.atan2(wd(u.x, b.x), wd(u.z, b.z)); break; } }
      const p = door(b, 0.2), r = atDoor(g, u, b, p, 0.6, dt);
      if (r === 2) set(u, 'idle');
      else if (r === 1) { const cap = b.type === 'hut' ? HUT.cap[b.lvl] : BUILD[b.type].makes ? 3 : 12; if (b.done >= 1 && b.inside.length < cap) { const s = u.st; set(u, 'in'); u.inB = b; b.inside.push(u); u.train = s === 'train'; } else if (b.type === 'hut' || b.done < 1 || BUILD[b.type].makes) set(u, 'idle'); }
      break;
    }
    case 'pray': { const T = o.t; if (!T.left) { set(u, 'idle'); break; } const a = u.id * 2.4; const r = go(g, u, T.x + Math.cos(a) * 2.6, T.z + Math.sin(a) * 2.6, 0.5, dt, T); if (r === 1 || dist(u, T) < 3.4) { u.act = true; u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); T.pray[u.t] = (T.pray[u.t] || 0) + (u.k === 'shaman' ? PRIEST : 1); } else if (r === 2) set(u, 'idle'); break; }
    case 'cast': {
      const T = g.tribes[u.t]; if (!T.spells[o.spell].n) { castDone(u); break; }
      if (dist(u, o) > castRange(g, u, o.spell)) { const p = o.p || (o.p = reachable(g, u, o.x, o.z)); if (go(g, u, p.x, p.z, 0.6, dt)) { g.fx.push({ t: 'toofar', tribe: u.t, ui: 1 }); castDone(u); } }
      else { u.yaw = Math.atan2(wd(u.x, o.x), wd(u.z, o.z)); o.w = (o.w || 0) + dt; u.act = true; if (o.w > 0.35) { castDone(u); fire(g, T, o.spell, o.x, o.z, u); } }
      break;
    }
  }
}
const TOWER = 13; // portée d'un cracheur posté dans une tour
const edge = (g, u, T) => clamp((heightAt(g, u.x, u.z) - heightAt(g, T.x, T.z)) * 1.4, -2.5, 5); // tirer de haut en bas porte plus loin, de bas en haut moins loin
const reachOf = (g, u, T) => (u.k === 'preacher' && !T.bld && enemy(T.t, u.t) && hears(T) ? (T.k === 'fire' ? CLOSE : PREACH) - 0.8 : u.k !== 'fire' ? KIND[u.k].reach : u.st === 'man' && u.inB ? TOWER + Math.max(0, edge(g, u, T)) : KIND.fire.reach + edge(g, u, T));
function guard(g, u, r) { if (u.think <= 0) { u.think = 0.4; u.tgt = foe(g, u, r); } const T = u.tgt; if (T && T.hp > 0 && enemy(T.t, u.t) && dist(u, T) < (u.st === 'man' ? reachOf(g, u, T) : r)) { u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); if (u.cd <= 0) shoot(g, u, T); } }
/* Bousculade : la cible quitte le sol un instant et recule. Jamais deux fois en moins de 1,6 s, pour qu'aucune unité ne soit clouée. */
function knock(g, T, x, z, p) {
  if (T.bld || T.hp <= 0 || T.air || T.inB || T.shield > 0 || T.rage > 0 || (T.shoveT || 0) > g.time) return false; if (T.k === 'shaman') p *= 0.6;
  const dx = wd(x, T.x), dz = wd(z, T.z), d = Math.hypot(dx, dz) || 1; T.shoveT = g.time + 1.6; const tg = T.tgt; fling(g, T, dx / d * p, 2 + p * 0.35, dz / d * p); T.light = true; g.fx.push({ t: 'shove', x: T.x, z: T.z }); if (T.st !== 'idle' || !T.tgt) T.tgt = tg; return true;
}
const wound = u => 0.6 + 0.4 * clamp(u.hp / KIND[u.k].hp, 0, 1); // un blessé frappe moins fort
function shoot(g, u, T) { g.fx.push({ t: 'shot', x: u.x, z: u.z }); u.cd = u.rage > 0 ? 0.6 : 1.05; u.act = true; u.inv = 0; g.shots.push({ kind: 'ball', fx: u.x, fz: u.z, x: u.x, z: u.z, y: heightAt(g, u.x, u.z) + 0.9 + (u.inB ? 3 : 0), target: T, t: u.t, by: u.id, dmg: u.ghost ? 0 : KIND.fire.dmg * wound(u) * (u.rage > 0 ? 1.5 : 1), id: g.nextId++ }); }
/* Touché de loin au repos : on va chercher le tireur, avec les voisins désœuvrés, au lieu de se laisser abattre sur place. */
function shotAt(g, T, s) {
  if (T.hp <= 0 || T.st !== 'idle' || T.tgt || T.k === 'shaman' || T.k === 'preacher' || T.k === 'spy' || g.calm && T.t) return; const A = g.units.find(u => u.id === s.by); if (!A || A.hp <= 0 || !enemy(A.t, T.t)) return; const brave = T.k === 'brave';
  if (A.inB && (brave || !A.inB.hp || !enemy(A.inB.t, T.t))) return; near(g, T.x, T.z, 4, q => { if (q.t === T.t && q.k === T.k && q.st === 'idle' && !q.tgt && !q.post && !q.ghost) { q.tgt = A.inB || A; q.sore = g.time; q.think = 0.4; } });
}
function fight(g, u, T, dt) {
  if (T.st === 'listen' && T.ear != null && !enemy(T.ear, u.t)) { u.tgt = null; if (u.st === 'attack' && u.o.target === T) set(u, 'idle'); u.think = 0; return; } // il écoute un des nôtres : on ne le réveille pas
  const K = KIND[u.k], reach = reachOf(g, u, T) + (T.bld ? T.r + 0.3 : 0), d = dist(u, T);
  if (u.k === 'fire' && !T.bld && !u.inB && T.k !== 'fire' && u.st !== 'ride') { // le cracheur se décale quand on lui arrive dessus
    if (u.backT > 0) { u.backT -= dt; const q = Math.max(0.1, d), p = { x: wrap(u.x - wd(u.x, T.x) / q * 2.5), z: wrap(u.z - wd(u.z, T.z) / q * 2.5) }; if (g.walk[cell(p)]) { go(g, u, p.x, p.z, 0.2, dt); return; } u.backT = 0; }
    else if (d > 1.2 && d < (T.k === 'preacher' ? 4.2 : 3) && (u.kiteT || 0) < g.time) { u.kiteT = g.time + (T.k === 'preacher' ? 2.6 : 4.5); u.backT = 0.9; return; }
  }
  if (d > reach) { u.run = (u.run || 0) + dt; let X = T.x, Z = T.z, lim = reach * 0.95;
    if (!T.bld && T.mob > 1 && d < 5 && u.k !== 'fire' && u.k !== 'preacher') { const a = Math.atan2(wd(T.x, u.x), wd(T.z, u.z)) + ((u.id % 5) - 2) * 0.55, p = { x: wrap(T.x + Math.sin(a) * reach * 0.8), z: wrap(T.z + Math.cos(a) * reach * 0.8) }; if (g.walk[cell(p)]) { X = p.x; Z = p.z; lim = 0.25; } } // à plusieurs, on encercle
    const r = go(g, u, X, Z, lim, dt); if (r === 2) { u.tgt = null; if (u.st === 'attack' && u.o.target === T) set(u, 'idle'); } return; }
  u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); u.act = true;
  if (u.k === 'preacher' && !T.bld && hears(T) && (open2(g, T) || d > KIND.preacher.reach)) return; // il prêche, voir preach() ; sinon il attend, sans frapper de loin
  if (u.cd > 0) return;
  if (u.k === 'fire' && (T.bld || u.inB || d > 1.3 || !KIND[T.k])) return shoot(g, u, T); // au contact, il ne lui reste que ses poings
  u.inv = 0; const m = (u.rage > 0 ? 2 : 1) * (u.ghost ? 0 : 1);
  if (u.k === 'spy' && T.bld) { u.cd = 2.2; u.reveal = 1.2; hurtB(g, T, 52, u.t); g.fx.push({ t: 'burn', x: T.x, z: T.z }); return; } // sabotage
  const stab = u.k === 'spy' && u.reveal <= 0; if (u.k === 'spy') u.reveal = 4;
  u.cd = 0.8; if (T.bld) { hurtB(g, T, K.dmg * 1.5 * m, u.t); g.fx.push({ t: 'hit', x: u.x, z: u.z, k: u.k, yaw: u.yaw, b: 1 }); } else { 
    let dmg = (u.k === 'fire' ? 11 : K.dmg) * m * wound(u) * (0.8 + g.rand() * 0.4), big = 0;
    if (stab) { dmg *= 10; big = 2; } // l'espion frappe d'abord dans le dos
    else if (u.k === 'warrior') { u.combo = (u.combo || 0) + 1; if (u.run > 0.8) { dmg *= 1.6; big = 1; } else if (u.combo % 4 === 0) { dmg *= 1.25; big = 1; } } // charge, puis un grand coup sur quatre
    else if (u.k === 'brave') { let n = 0; near(g, u.x, u.z, 1.8, q => { if (q.t === u.t && q.k === 'brave' && q !== u && q.tgt) n++; }); dmg *= 1 + Math.min(5, n) * 0.14; } // les fidèles valent par le nombre
    u.run = 0; if (T.k === 'preacher') u.brawl = g.time; if (T.k !== 'fire') T.brawl = g.time; if (m) hurt(g, T, dmg, u.t); // pris dans la mêlée, on n'écoute plus aucun sermon
    if (big === 1 && m) knock(g, T, u.x, u.z, T.k === 'warrior' ? 2.6 : 3); if (!T.tgt && T.st !== 'cast' && !(T.st === 'move' && T.o && T.o.calm)) T.tgt = u; g.fx.push({ t: 'hit', x: T.x, z: T.z, k: u.k, yaw: u.yaw, big }); }
}
/* Les prêcheurs arrêtent l'ennemi à distance : guerriers, fidèles et espions s'assoient et écoutent, cinq par prêcheur, puis changent de camp.
   Les cracheurs tirent d'un peu plus loin et ne se laissent prendre que de près ; chamanes et prêcheurs sont immunisés. Un coup reçu réveille l'auditeur. */
const PREACH = 7.5, CLOSE = 2.4, FLOCK = 3, preachR = (g, p) => p.inB ? PREACH + 4.5 + clamp((heightAt(g, p.x, p.z) - 1.2) * 0.8, 0, 3) : PREACH, hears = u => u.k !== 'shaman' && u.k !== 'preacher' && u.k !== 'wild';
const BRAWL = 1.2, open2 = (g, u) => !(u.immune > 0) && !(g.time - (u.brawl == null ? -9 : u.brawl) < BRAWL); // prêt à entendre un sermon
function hush(g, u) { // assis par un sermon : l'ordre donné passe en tête de file et reprend s'il se relève ; un converti perd sa file
  const k = !g.tribes[u.t].ai && GIVEN.has(u.st) ? { type: u.st, o: Object.assign({}, u.o, u.post ? { post: u.post } : null) } : null; set(u, 'listen'); if (k) u.q = [k, ...(u.q || [])];
}
function preach(g, dt) {
  for (const u of g.units) if (u.st === 'listen') u.heard = false;
  for (const p of g.units) if (p.k === 'preacher' && p.hp > 0 && !p.air && p.st !== 'drown' && (!p.inB || p.st === 'man') && !p.ghost && !((p.shock || 0) > g.time) && !(p.o && p.o.calm)) {
    const jolt = p.inB && g.time - (p.inB.hitAt == null ? -9 : p.inB.hitAt) < 1.1; // tour secouée : il garde son auditoire, mais n'en gagne pas
    const l = []; near(g, p.x, p.z, preachR(g, p), (u, d) => { if (jolt && u.st !== 'listen' || !enemy(u.t, p.t) || u.t === WILD || u.st === 'captive' || !hears(u) || u.st !== 'listen' && !open2(g, u) || u.ghost || u.air || u.st === 'drown' || u.inB || u.heard || u.k === 'fire' && d > CLOSE && u.st !== 'listen') return; l.push([u.st === 'listen' ? d - 20 : d, u]); });
    p.warm = l.length ? (p.warm || 0) + dt : 0; if (p.warm < 0.7) continue; // il lui faut un instant pour prendre la parole
    l.sort((a, b) => a[0] - b[0]); let shy = 0; for (const [, u] of l.slice(0, FLOCK)) { if (u.k === 'fire' && ++shy > 1) continue; // un seul cracheur à la fois
      if (u.st !== 'listen') { hush(g, u); u.carry = 0; u.inv = 0; if (u.k === 'spy') u.reveal = 4; g.fx.push({ t: 'preach', x: u.x, z: u.z }); }
      u.heard = true; u.ear = p.t; p.preachT = g.time; p.act = true; p.yaw = Math.atan2(wd(p.x, u.x), wd(p.z, u.z)); u.conv += dt / (p.t && !g.tribes[p.t].human ? [9, 7, 6][g.level] : 7) * (u.k === 'fire' ? 0.6 : u.k === 'warrior' ? 0.7 : 1); u.yaw = Math.atan2(wd(u.x, p.x), wd(u.z, p.z));
      if (u.conv >= 1) { g.fx.push({ t: 'won', x: u.x, z: u.z, tribe: p.t }); g.tribes[p.t].converted++; u.t = p.t; u.conv = 0; set(u, 'idle'); u.immune = 1; u.hypT = 0; u.q = null; u.post = null; u.camp = null; u.keep = false; g.fx.push({ t: 'convert', x: u.x, z: u.z, small: 1 }); }
    } }
  for (const u of g.units) if (u.st === 'listen' && !u.heard) { set(u, 'idle'); u.conv *= 0.5; }
}


/* ---------- Bâtiments, mana ---------- */
/* Prier : chaque lieu demande un nombre fixe de fidèles. Au complet, il va à sa pleine vitesse, et d'autres fidèles n'ajoutent rien ;
   chaque absent la divise par deux, jusqu'à huit fois moins. La chamane compte pour trois. Sans personne, la prière s'efface lentement.
   Durées au complet, calées sur le reste du jeu : une offrande le temps de former une ou deux unités, un savoir le temps d'un camp,
   un totem du monde celui d'une fosse, un rituel celui de deux chantiers. */
const PRIEST = 3;
function prayer(g, T) {
  const l = g.learn == null ? 9 : g.learn, [need, secs] = T.gift === 'arma' && g.race ? [12, 160] : !T.statue ? [6, 75] : T.offer ? [T.again ? 3 : 2, 15] : T.deed ? [T.deed.long > 1 ? 6 : 5, T.deed.long > 1 ? 90 : 50] : T.vault != null ? [5, 45] : l < 2 ? [3, 30] : l < 7 ? [3, 40] : [5, 45];
  let a = 0, b = 0; T.pray.forEach((n, i) => { if (T.statue && i) return; if (n > a) { b = a; a = n; } else if (n > b) b = n; }); const n = Math.max(0, a - b), miss = need - n;
  return { need, secs, n, pace: !n ? 0 : need === 12 ? Math.min(1, n / need) : miss <= 0 ? 1 : Math.max(0.125, 0.5 ** miss) }; // l'Armageddon, course de fond, avance au prorata
}
const FAITH = 25, thin = m => m <= FAITH ? m : FAITH + (m - FAITH) * 0.35; // une grande tribu ne noie pas le jeu sous les sorts : au-delà de 25, chaque fidèle rapporte trois fois moins
const REBIRTH = (g, T) => g.mission === 'solo' && !T.id ? 8 : g.calm || g.mission === 'captives' && !T.id ? 14 : Math.min(60, 20 + 10 * (T.shDead || 1)); // absence de la chamane : 30 s, puis 10 s de plus à chaque mort
const FLOW = 1.5; // mana de la tribu : 1,5 × racine de ce que donnent ses fidèles, plus les sources
/* Sorts qui se rechargent : ceux que le joueur laisse ouverts et qui ne sont pas pleins. Une rivale se concentre sur trois à la fois, du moins cher au plus fort. */
function loads(g, T) {
  const L = [...T.allow].filter(k => T.spells[k].on && T.spells[k].n < SPELL[k].max); if (!T.ai) return T.load = L;
  if (!T.load || g.time >= (T.loadT || 0) || T.load.some(k => !L.includes(k))) { T.loadT = g.time + 2; const v = k => (T.spells[k].n + 0.3) * SPELL[k].cost * (1 - 0.5 * T.spells[k].m / SPELL[k].cost); T.load = L.sort((a, b) => v(a) - v(b)).slice(0, 3); } return T.load;
}
const SPRING = 2; // mana par seconde d'une source tenue
function tribeStep(g, T, dt) {
  if (T.out) { T.pop = 0; return; }
  let inc = 0, n = 0, faith = 0, cap = 0; // le mana vient des fidèles : 1 par seconde en hutte, 0,75 au travail, 0,55 sans rien faire
  for (const u of g.units) if (u.t === T.id && u.hp > 0 && !u.ghost) { if (u.st === 'captive') { cap++; continue; } if (u.k !== 'shaman') n++; if (u.k === 'brave') { const q = u.st === 'in' ? 1 : u.st === 'build' || u.st === 'fetch' || u.st === 'harvest' ? 0.75 : 0.55; inc += q; faith++; } else inc += u.k === 'shaman' ? 0.8 : 0.08; }
  // une rivale brisée se rend au lieu de se cacher jusqu'à la dernière unité
  if (T.yield || T.ai && !g.demo && g.time > 200 && n <= 6 && !g.buildings.some(b => b.t === T.id && b.type === 'hut' && b.done >= 1)) { T.broken = (T.broken || 0) + dt;
    if (T.broken > 10 || T.yield) { const near1 = g.tribes.filter(q => enemy(q.id, T.id) && !q.out).sort((a, b) => Math.min(...g.units.filter(u => u.t === a.id).map(u => dist(u, T.base)), 999) - Math.min(...g.units.filter(u => u.t === b.id).map(u => dist(u, T.base)), 999))[0];
      if (near1) { g.fx.push({ t: 'surrender', tribe: T.id, to: near1.id, x: T.base.x, z: T.base.z }); for (const u of g.units) if (u.t === T.id) { if (u.k === 'shaman' || u.ghost || g.mission === 'solo') { u.hp = 0; continue; } if (u.st === 'ride') continue; leave(u); u.t = near1.id; u.hypT = 0; u.q = null; set(u, 'idle'); near1.converted++; } T.shaman = null; n = 0; } } } else T.broken = 0;
  if (g.mission === 'captives' && !T.id && n < 12) inc += 5; // la chamane seule garde un peu de magie
  T.income = (FLOW * (g.small ? 0.75 : 1) * Math.sqrt(thin(inc)) + g.springs.filter(p => p.by === T.id).length * SPRING) * T.mult; T.faith = faith; T.pop = n; T.room = housing(g, T.id); if (!T.id) { T.topPop = Math.max(T.topPop || 0, n); T.topArmy = Math.max(T.topArmy || 0, n - faith); }
  const training = g.buildings.filter(b => b.t === T.id && b.done >= 1 && BUILD[b.type].trains && b.inside.length);
  let budget = T.income * dt;
  if (training.length) { const share = budget * 0.5 / training.length; budget *= 0.5; for (const b of training) {
    b.train += Math.min(share + dt * 1.2, dt * BUILD[b.type].mana / 3.2); // un camp forme au mieux une recrue toutes les 3,2 s : pour aller plus vite, il faut plus de camps
    if (b.train >= BUILD[b.type].mana) { b.train = 0; const u = b.inside[0]; leave(u); u.k = BUILD[b.type].trains; u.hp = KIND[u.k].hp; set(u, 'idle'); muster(g, u, b.rally || door(b, 4.5)); g.fx.push({ t: 'trained', x: u.x, z: u.z, tribe: T.id }); } } }
  // tout le mana se partage à parts égales entre les sorts ouverts : moins il y en a, plus ils vont vite
  const got = {}, open = loads(g, T);
  for (const k of T.allow) T.spells[k].r = 0; T.idleMana = !open.length;
  if (open.length) { const add = budget / open.length; for (const k of open) got[k] = add; }
  for (const k in got) { const s = T.spells[k], S = SPELL[k]; s.r = got[k] / dt; s.m += got[k]; if (s.m >= S.cost) { s.m = 0; s.n++; if (!T.ai) g.fx.push({ t: 'charged', spell: k, tribe: T.id, ui: 1 }); } }
  if (!T.shaman) {
    if (n > 0 || cap > 0 || T.lives && (T.shDead || 0) < T.lives) { if (!(T.id && T.last != null)) T.respawn -= dt; // une rivale à bout ne la revoit plus
      if (T.respawn <= 0) { const b = T.lives && T.fell ? g.totems.filter(t => t.again).sort((a, b) => dist(a, T.fell) - dist(b, T.fell))[0] || T.circle : T.circle; if (heightAt(g, b.x, b.z) < 0.5) level(g, b.x, b.z, 3, 1.2, 1, 3); T.shaman = addUnit(g, T.id, 'shaman', b.x, b.z + 1); if (T.lives) { T.shaman.inv = 12; T.shaman.z = wrap(b.z + 3); } g.fx.push({ t: 'convert', x: b.x, z: b.z }); } }
    else { T.out = true; for (const b of g.buildings) if (b.t === T.id && b.type !== 'circle') b.razed = true; g.fx.push({ t: 'out', tribe: T.id, ui: 1 }); const left = g.tribes.filter(q => !q.out); if (g.winner == null && g.multi) { if (!left.some(a => left.some(b => enemy(a.id, b.id))) || !left.some(q => q.human)) g.winner = left.length ? left[0].id : T.id; } else if (g.winner == null) { if (g.mission === 'ally' && T.id === g.side.lastIndexOf(0)) { g.winner = 1; g.lostBy = 'ally'; } else if (left.length <= 1 || left.every(q => q.id === 0 || !enemy(q.id, 0))) { g.winner = left.some(q => !q.id) ? 0 : left.length ? left[0].id : 1; if (!g.winner && g.mission) g.won = g.mission; } else if (T.id === 0 && !g.demo) g.winner = 1; } }
  }
}
const CROWD = [0, 1, 2, 3, 4, 5].map(n => [0, 1, 2, 3, 4, 5].map(c => c ? n / c * Math.sqrt(n / c) : 0));
const birthRate = (g, b) => { const T = g.tribes[b.t], n = b.inside.length; return (g.small ? 2.1 / (1 + T.pop / 90) : 1) * (T.human ? 1 : STYLE[T.who].birth) * (T.id && !T.human ? [0.75, 1, 1.12][g.level] : 1) * (0.06 + 0.94 * CROWD[Math.min(n, HUT.cap[b.lvl])][HUT.cap[b.lvl]]) / HUT.birth[b.lvl]; }; // naissances par seconde : une hutte pleine vaut mieux que trois huttes à moitié vides
function buildingStep(g, b, dt) {
  if (b.hitT > 0) b.hitT -= dt; if (b.burn > 0) { b.burn -= dt; hurtB(g, b, 11 * dt, b.burnBy); if (g.rand() < dt * 5) g.fx.push({ t: 'burn', x: b.x + g.rand() * 2 - 1, z: b.z + g.rand() * 2 - 1, high: 1 }); } if (b.razed) { b.hp -= b.max * dt / 2.5; b.hitT = 0.1; return; } if (b.done < 1) return;
  const n = b.inside.length;
  if (b.type === 'hut') {
    const T = g.tribes[b.t]; // naissance : proportionnelle aux habitants + 1, plus rapide dans une grande hutte
    if (T.pop < Math.min(T.room, T.id && g.mission === 'captives' ? [30, 38, 50][g.level] : T.id && g.mission === 'solo' ? 0 : T.id && g.calm ? 22 : T.id && g.mission === 'league' ? [42, 55, 70][g.level] : T.id && g.small && g.rally != null ? 60 + g.rally * 16 : g.popmax)) { b.breed += dt * birthRate(g, b); if (b.breed >= 1) { b.breed = 0; T.pop++; const p = door(b); addUnit(g, b.t, 'brave', p.x, p.z); g.fx.push({ t: 'born', x: b.x, z: b.z }); } }
    if (b.lvl < 3) {
      if (b.work) { if (n) { b.work += dt / 10 * (0.6 + n * 0.25); b.inside.forEach(u => { u.act = true; }); if (g.rand() < dt * 2) g.fx.push({ t: 'dust', x: b.x + g.rand() * 3 - 1.5, z: b.z + g.rand() * 3 - 1.5 }); } if (b.work >= 1) { b.lvl++; b.work = 0; b.up = 0; b.max += 130; b.hp = Math.min(b.max, b.hp + 130); g.fx.push({ t: 'built', x: b.x, z: b.z, tribe: b.t, type: 'hut', lvl: b.lvl }); } }
      else if (b.up < 1) { if (n) b.up = Math.min(1, b.up + dt / 38 * (0.7 + 0.3 * n / HUT.cap[b.lvl])); }
      else if (b.pile >= HUT.wood[b.lvl]) { b.pile -= HUT.wood[b.lvl]; b.work = 0.01; }
    }
  } else if (BUILD[b.type].makes && n && b.pile >= BUILD[b.type].vwood && vehiclesOf(g, b) < 3) {
    b.craft += dt / 26 * (0.5 + n * 0.25); if (b.craft >= 1) { b.craft = 0; b.pile -= BUILD[b.type].vwood; launch(g, b); }
  }
  // un habitant à la fois sort chercher le bois manquant
  b.fetchT = (b.fetchT || 0) - dt; if (n && b.fetchT <= 0) { b.fetchT = 1; if (wants(g, b) > 0 && carriers(g, b) < 1 && !g.units.some(u => u.st === 'fetch' && u.o.b === b)) { const u = b.inside[n - 1]; leave(u); set(u, 'fetch', { b }); } }
}
function groundCheck(g) { // un bâtiment sur un sol déformé ou inondé s'effondre
  for (const b of g.buildings) {
    if (b.type === 'circle' || b.prep < 1) continue; let lo = 99, hi = -99, lava = 0;
    disc(b.x, b.z, b.r, i => { lo = Math.min(lo, g.H[i]); hi = Math.max(hi, g.H[i]); lava = Math.max(lava, g.L[i]); });
    if (b.done >= 1 && hi - lo > 1.25 || lo < 0) hurtB(g, b, b.max * 0.12);
    if (lava > 0.12) { hurtB(g, b, b.max * 0.09); g.fx.push({ t: 'burn', x: b.x + g.rand() * 2 - 1, z: b.z + g.rand() * 2 - 1 }); }
  }
}
function lavaStep(g) { // la lave coule vers le voisin le plus bas, refroidit et devient roche
  const { L, H, S } = g; let any = false;
  for (let i = 0; i < N * N; i++) if (L[i] > 0) {
    any = true; const x = i & MK, z = i >> SH; let b = -1, bh = H[i] + L[i] * 0.5;
    for (const [dx, dz] of NB) { const n = I(x + dx, z + dz), v = H[n] + L[n] * 0.5; if (v < bh) { bh = v; b = n; } }
    if (b >= 0 && L[i] > 0.1) { const q = L[i] * 0.22; L[i] -= q; L[b] += q; }
    S[i] = Math.max(S[i], Math.min(1, L[i] * 4)); L[i] -= 0.011 + L[i] * 0.006; H[i] += 0.0035; if (H[i] < 0) L[i] -= 0.08; if (L[i] < 0.02) L[i] = 0;
  }
  if (any) touch(g); else g.lavaOn = 0;
}


/* ---------- Barques et ballons ---------- */
const SIDEV = 2; // écart entre deux véhicules à l'arrêt
const clearV = (g, v, p) => !g.vehicles.some(w => w !== v && w.hp > 0 && dist(w.goal || w, p) < SIDEV);
function berth(g, v, p, test) { for (let n = 0; n < 90; n++) { const r = 0.95 * Math.sqrt(n), a = n * 2.39996, q = { x: wrap(p.x + Math.cos(a) * r), z: wrap(p.z + Math.sin(a) * r) }; if (test(cell(q)) && clearV(g, v, q)) return q; } return null; } // place libre la plus proche
function shore(g, p, r = 40) { let best = null, bd = 1e9; disc(p.x, p.z, r, (i, d) => { if (g.walk[i] && d < bd) { bd = d; best = i; } }); return best == null ? null : { x: best & MK, z: best >> SH }; } // terre praticable la plus proche
/* Totems du monde : une prière qui change la carte. Le joueur seul les entend. */
const DEEDS = { isle: tr('fait remonter une île engloutie'), hill: tr('fait surgir une colline à l’abri des eaux'), drop: tr('fait tomber le Pont naturel'), doom: tr('engloutit l’île de la rivale') };
function rise(g, x, z, r, h, secs, n) { g.fx.push({ t: 'quake', x, z, big: 1 }); g.jobs.push({ k: 'rise', x, z, r, h, secs, n: n || 0, p: 0 }); }
function sink(g, x, z, r, secs) { g.fx.push({ t: 'quake', x, z, big: 1 }); g.jobs.push({ k: 'sink', x, z, r, secs, p: 0 }); }
function floatBoat(g, t, x, z) { let best = null, bd = 1e9; disc(x, z, 34, (i, d) => { if (g.sail[i] && d < bd && clearV(g, null, { x: i & MK, z: i >> SH })) { bd = d; best = i; } }); if (best == null) return; const p = { x: best & MK, z: best >> SH }; g.vehicles.push({ id: g.nextId++, type: 'boat', t, x: p.x, z: p.z, y: 0, rot: 0, r: 0.6, hp: VEH.boat.hp, max: VEH.boat.hp, inside: [], from: null, bld: true, veh: true, hitAt: -99 }); g.fx.push({ t: 'launch', x: p.x, z: p.z, type: 'boat', tribe: t }); }
function settle(g, x, z, r, n) { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n) * r * 0.45, p = { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q }; if (heightAt(g, p.x, p.z) > 0.4) addUnit(g, WILD, 'wild', p.x, p.z); } for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, q = r * 0.55, p = { x: x + Math.cos(a) * q, z: z + Math.sin(a) * q }; if (heightAt(g, p.x, p.z) > 0.6) addTree(g, p.x, p.z, 4); } } // les sauvages et les arbres de l'île remontée
function deed(g, T) { const D = T.deed; g.fx.push({ t: 'deed', k: D.k, x: D.x, z: D.z, tribe: 0 });
  if (D.k === 'isle') rise(g, D.x, D.z, D.r, 2.2, 5, D.n);
  else if (D.k === 'hill') rise(g, D.x, D.z, D.r, 4.4, 5); else if (D.k === 'drop') sink(g, D.x, D.z, D.r, 6); else if (D.k === 'doom') sink(g, D.x, D.z, D.r, 50); }
function launch(g, b) {
  const type = BUILD[b.type].makes; let p = door(b, 1.6);
  if (type === 'boat') { let best = null, bd = 1e9; disc(b.x, b.z, 9, (i, d) => { if (g.sail[i] && d < bd && clearV(g, null, { x: i & MK, z: i >> SH })) { bd = d; best = i; } }); if (best == null) return; p = { x: best & MK, z: best >> SH }; }
  else p = berth(g, null, p, i => g.walk[i]) || p;
  g.vehicles.push({ id: g.nextId++, type, t: b.t, x: wrap(p.x), z: wrap(p.z), y: 0, rot: b.rot, r: 0.6, hp: VEH[type].hp, max: VEH[type].hp, inside: [], from: b, bld: true, veh: true, hitAt: -99 });
  g.fx.push({ t: 'launch', x: p.x, z: p.z, type, tribe: b.t });
}
function sendVehicle(g, v, x, z) {
  v.dest = { x: wrap(x), z: wrap(z) }; v.land = false;
  if (v.type === 'balloon') { const c = cell(v.dest); if (g.H[c] > 0.05 && !g.walk[c]) v.dest = shore(g, v.dest, 16) || v.dest; const dry = g.walk[cell(v.dest)]; v.goal = berth(g, v, v.dest, i => dry ? g.walk[i] : g.H[i] <= 0.05) || v.dest; return true; } // on ne se pose pas sur un pic
  const f = field(g, v.x, v.z, g.sail, 1); let best = null, bd = 1e9;
  for (let i = 0; i < N * N; i++) if (f[i] < 65535) { const d = Math.hypot(wd(i & MK, x), wd(i >> SH, z)) + f[i] * 0.004; if (d < bd) { bd = d; best = i; } }
  if (best == null) return false; const q = { x: best & MK, z: best >> SH }; v.goal = berth(g, v, q, i => f[i] < 65535) || q; return true;
}
function unload(g, v) {
  const d = v.dest || v; let best = null, bd = 1e9;
  disc(v.x, v.z, v.type === 'boat' ? 6 : 3.5, i => { if (g.walk[i]) { const q = Math.hypot(wd(i & MK, d.x), wd(i >> SH, d.z)) + 0.3 * Math.hypot(wd(i & MK, v.x), wd(i >> SH, v.z)); if (q < bd) { bd = q; best = i; } } });
  if (best == null) { if (v.type === 'balloon' && v.inside.length) { const p = shore(g, v); if (p) { v.goal = v.dest = p; v.land = false; } } return false; } let i = 0; const out = []; // un ballon mal posé repart vers la terre la plus proche
  while (v.inside.length) { const u = v.inside.pop(), p = { x: (best & MK) + Math.cos(i * 2.4) * 0.5 * Math.sqrt(i), z: (best >> SH) + Math.sin(i * 2.4) * 0.5 * Math.sqrt(i) }; i++; const q = g.walk[cell(p)] ? p : { x: best & MK, z: best >> SH }; u.inB = null; u.x = wrap(q.x); u.z = wrap(q.z); u.y = 0; set(u, 'idle'); out.push(u); }
  v.landT = g.time; return out;
}
function climb(g, u, v) { if (v.t !== u.t) { g.fx.push({ t: 'stolen', x: v.x, z: v.z, tribe: u.t, old: v.t, type: v.type }); g.tribes[u.t].stolen = (g.tribes[u.t].stolen || 0) + 1; v.t = u.t; v.from = null; v.goal = null; v.away = 0; } set(u, 'ride'); u.inB = v; v.inside.push(u); } // monter dans un véhicule vide, c'est le prendre
function vehicleStep(g, v, dt) {
  if (v.hitT > 0) v.hitT -= dt; const fly = v.type === 'balloon', spd = VEH[v.type].spd * dt; let up = 0;
  if (v.goal && (v.inside.length || !fly)) {
    const dx = wd(v.x, v.goal.x), dz = wd(v.z, v.goal.z), d = Math.hypot(dx, dz);
    if (d < 0.6) { v.goal = null; if (!fly && v.inside.length && !g.sail[cell(v.dest)] && !unload(g, v)) g.fx.push({ t: 'noshore', tribe: v.t, ui: 1 }); if (fly) v.land = true; }
    else { let vx = dx / d, vz = dz / d; up = 1;
      if (!fly) { const f = field(g, v.goal.x, v.goal.z, g.sail, 1), cx = Math.round(v.x), cz = Math.round(v.z); let b = f[I(cx, cz)], bx = 0, bz = 0; for (const [i, j] of NB) { const q = f[I(cx + i, cz + j)]; if (q < b) { b = q; bx = i; bz = j; } } if (!bx && !bz && b) v.goal = null; else if (bx || bz) { vx = cx + bx - v.x; vz = cz + bz - v.z; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; } }
      if (!fly || v.y > 3) { v.away = 0; v.x = wrap(v.x + vx * spd); v.z = wrap(v.z + vz * spd); }
      const a = Math.atan2(vx, vz); v.rot += Math.atan2(Math.sin(a - v.rot), Math.cos(a - v.rot)) * Math.min(1, dt * 4); }
  } else if (fly) v.goal = null;
  if (!fly && !g.sail[cell(v)]) { // le sol est monté sous la coque : on débarque, puis la barque glisse vers l'eau ou se brise ; en route, frôler la rive ne débarque personne
    let best = null, bd = 1e9; disc(v.x, v.z, 9, (i, d) => { if (g.sail[i] && d < bd) { bd = d; best = i; } });
    if (g.H[cell(v)] > 0.05 && v.inside.length && (!v.goal || bd > 1.6)) { v.dest = null; unload(g, v); } if (best == null) v.hp -= VEH.boat.hp / 6 * dt; else if (!v.goal || bd > 1.6) { const dx = wd(v.x, best & MK), dz = wd(v.z, best >> SH), l = Math.hypot(dx, dz) || 1; v.x = wrap(v.x + dx / l * Math.min(l, spd * 0.6)); v.z = wrap(v.z + dz / l * Math.min(l, spd * 0.6)); } }
  const T = g.tribes[v.t]; if (!v.inside.length && !v.goal && (T.out || T.ai && dist(v, T.base) > 45 && !(v.from && v.from.hp > 0 && dist(v, v.from) < 14))) { v.away = (v.away || 0) + dt; if (v.away > 30) v.hp -= v.max / 12 * dt; } // abandonné au loin par une rivale : il s'affaisse, et l'atelier peut en refaire un
  if (fly) { const over = g.H[cell(v)] < 0.05; if (over && !up) up = 1; v.y += clamp((up ? 5 : 0) - v.y, -2.5 * dt, 2.5 * dt); if (v.land && v.y < 0.2) { v.land = false; unload(g, v); } }
}

/* ---------- Sauvegarde : graphe d'objets aplati, terrain compacté ---------- */
/* ---------- Brouillard de guerre : 0 inconnu, SEEN déjà vu, 255 en vue. Seul le joueur y est soumis. ---------- */
const SEEN = 110;
function look(g) {
  const F = g.seen, done = new Set(); if (!F) return; for (let i = 0; i < F.length; i++) if (F[i] > SEEN) F[i] = SEEN;
  const eye = (p, r) => { const h = heightAt(g, p.x, p.z), q = Math.round(r + Math.max(0, h - 1.5) * 1.3), X = Math.round(p.x), Z = Math.round(p.z), key = ((Z >> 1) * 256 + (X >> 1)) * 40 + q; if (done.has(key)) return; done.add(key); for (let j = -q; j <= q; j++) { const w = Math.floor(Math.sqrt(q * q - j * j)); for (let i = -w; i <= w; i++) F[I(X + i, Z + j)] = 255; } };
  const us = t => t === 0 || g.side && t > 0 && t < WILD && !enemy(t, 0); for (const b of g.buildings) if (us(b.t)) eye(b, b.type === 'tower' && b.done >= 1 ? 18 : 10); for (const v of g.vehicles) if (us(v.t)) eye(v, v.type === 'balloon' ? 17 : 12); for (const u of g.units) if (us(u.t) && u.hp > 0 && !u.inB) eye(u, u.k === 'shaman' ? 14 : u.k === 'spy' ? 13 : 10);
}
const sight = (g, p) => g.seen ? g.seen[I(Math.round(p.x), Math.round(p.z))] : 255;
const NOSAVE = new Set(['me', 'rand', 'fields', 'buckets', 'walk', 'sail', 'comp', 'fx', 'bmap', 'pass', 'pmap', 'H', 'L', 'S', 'W', 'road', 'seen']);
function save(g) {
  const ids = new Map(), out = [], enc = x => x && typeof x === 'object' ? { $: ref(x) } : typeof x === 'number' && !Number.isInteger(x) ? +x.toFixed(3) : x;
  function ref(o) {
    if (ids.has(o)) return ids.get(o); const id = out.length; ids.set(o, id); out.push(null);
    if (Array.isArray(o)) out[id] = ['a', ...Array.from(o, enc)]; else if (o instanceof Set) out[id] = ['s', ...o];
    else { const v = {}; for (const k in o) if (!(o === g && NOSAVE.has(k)) && o[k] !== undefined && typeof o[k] !== 'function') v[k] = enc(o[k]); out[id] = v; }
    return id;
  }
  ref(g); const h = new Uint8Array(N * N * 2); for (let i = 0; i < N * N; i++) { const v = clamp(Math.round(g.H[i] * 800), -32767, 32767) + 32768; h[i * 2] = v & 255; h[i * 2 + 1] = v >> 8; }
  let bin = ''; for (let i = 0; i < h.length; i += 4096) bin += String.fromCharCode(...h.subarray(i, i + 4096));
  const sparse = a => { const l = []; for (let i = 0; i < a.length; i++) if (a[i] > 0.01) l.push(i, +a[i].toFixed(2)); return l; };
  const fog = []; if (g.seen) { let on = 0; for (let i = 0; i < N * N; i++) if ((g.seen[i] > 0 ? 1 : 0) !== on) { on = 1 - on; fog.push(i); } }
  return JSON.stringify({ v: 3, F: g.seen ? fog : 0, o: out, H: btoa(bin), L: sparse(g.L), S: sparse(g.S), W: sparse(g.W), R: g.road ? sparse(Float32Array.from(g.road, v => v / 255)) : [] });
}
function load(text, seed) {
  const d = JSON.parse(text); if (d.v !== 3) throw Error('version'); const objs = d.o.map(v => Array.isArray(v) ? v[0] === 's' ? new Set(v.slice(1)) : [] : {}), dec = x => x && typeof x === 'object' ? objs[x.$] : x;
  d.o.forEach((v, i) => { if (Array.isArray(v)) { if (v[0] === 'a') for (let k = 1; k < v.length; k++) objs[i].push(dec(v[k])); } else for (const k in v) objs[i][k] = dec(v[k]); });
  const g = objs[0]; setSize(g.N || 128); SIDE = g.side || null; const bin = atob(d.H), grid = l => { const a = new Float32Array(N * N); for (let i = 0; i < l.length; i += 2) a[l[i]] = l[i + 1]; return a; };
  g.H = new Float32Array(N * N); for (let i = 0; i < N * N; i++) g.H[i] = (bin.charCodeAt(i * 2) + bin.charCodeAt(i * 2 + 1) * 256 - 32768) / 800;
  Object.assign(g, { L: grid(d.L), S: grid(d.S), W: grid(d.W), road: Uint8Array.from(grid(d.R || []), v => v * 255), walk: new Uint8Array(N * N), sail: new Uint8Array(N * N), comp: new Int16Array(N * N), bmap: new Int16Array(N * N), bVer: 1, bDone: 0, fields: new Map(), buckets: [], jobs: g.jobs || [], fx: [], rand: rng(seed || Date.now()), texDirty: true });
  g.omens = g.omens || []; g.rings = g.rings || []; g.springs = g.springs || []; g.cages = g.cages || []; g.sites = g.sites || []; for (const t of g.tribes) t.aims = t.aims || []; g.popmax = g.popmax || 100; g.units = g.units.filter(u => !u.guard); for (const t of g.totems) { t.guarded = t.disputed = false; } for (const t of g.tribes) t.prio = null; if (g.totems.some(t => t.no == null)) number(g); // parties enregistrées avant cette version
  if (d.F) { g.seen = new Uint8Array(N * N); for (let k = 0; k < d.F.length; k += 2) g.seen.fill(SEEN, d.F[k], d.F[k + 1] ?? N * N); look(g); }
  updateNav(g); for (const b of g.buildings) if (b.prep >= 1 && b.type !== 'circle') ramp(g, b); return g;
}

/* ---------- Tribu adverse ----------
   Une fois par seconde, chaque rivale : loge et fait grandir sa tribu, compose une armée qui répond à l'adversaire, défend ce qui est attaqué,
   choisit une cible qu'elle peut battre, rassemble sa troupe, marche groupée, et se replie quand le combat tourne mal. */
const VAL = { brave: 0.35, warrior: 1.6, fire: 1.4, preacher: 1.6, spy: 0.4, shaman: 2.6 };
const worth = u => u.ghost ? 0 : (VAL[u.k] || 0) * (0.35 + 0.65 * u.hp / KIND[u.k].hp);
function force(g, p, r, test) { let n = 0; near(g, p.x, p.z, r, u => { if (test(u)) n += worth(u); }); for (const b of g.buildings) if (b.type === 'tower' && b.inside.length && dist(b, p) < r && test(b.inside[0])) n += 2.4; return n; }
const brisk = g => g.small && g.level > 0 && !g.calm; // petites unités : tout le monde grandit plus vite, les rivales doivent suivre
const waveSize = (g, T) => { const w = T.brain.wave, a = T.aims; return (g.mission === 'league' ? [0.5, 0.65, 0.85][g.level] : 1) * Math.min(Math.round(g.popmax * 0.42), Math.round([5, 9, 14, 20, 27, 34][Math.min(5, w)] * STYLE[T.who].army / 9 * [0.8, 1, 1.12][g.level] * (1 - (T.ease || 0) * 0.35)) + (a.includes('turtle') ? 3 : 0) - (a.includes('rush') ? 1 : 0)); };
function cluster(g, T, foes, r, own) { // le point qui touche le plus d'ennemis, en épargnant les siens
  let best = null, top = 0; for (const f of foes.slice(0, 14)) { let n = 0; near(g, f.x, f.z, r, u => { if (foeOf(u, T.id) && !(u.shield > 0)) n += worth(u); else if (own && u.t === T.id) n -= worth(u) * 1.3; }); if (n > top) { top = n; best = f; } } return best && { x: best.x, z: best.z, n: top };
}
const MAGIC = { blast: 0.5, lightning: 2.2, swarm: 1.2, tornado: 1.8, hypno: 4, firestorm: 5, angel: 6, volcano: 3, quake: 2, swamp: 1.5, shield: 1.5, rage: 1.5, ghost: 0.8 };
const magic = T => { if (!T.shaman) return 0; let n = 2; for (const k in MAGIC) n += MAGIC[k] * Math.min(2, T.spells[k].n); return n; }; // ce que vaut la chamane avec ses sorts prêts
/* Caractère : la Furieuse (1) se venge, la Patiente (2) contre-attaque après avoir repoussé un assaut, la Sournoise (3) frappe quand ton armée est loin */
const free = (g, T) => (!g.mission || g.mission === 'tide' || g.mission === 'race' || g.mission === 'league') && enemy(T.id, 0) && !(g.mission === 'league' && g.time < 780); // la rivale suit-elle son caractère ?
const talk = (g, T, k) => { if (T && T.id && T.ai && !g.demo && !g.calm) g.fx.push({ t: 'say', tribe: T.id, k }); };
const hated = (g, T) => T.fix > g.time && !g.tribes[0].out ? 0 : T.hate != null && g.tribes[T.hate] && !g.tribes[T.hate].out && !(T.provoked && g.time - T.provoked < 75) ? T.hate : null;
/* Une rivale « feud » laisse le joueur en paix, mais pas quand il prend le large : passé 4 min, si sa tribu dépasse la plus grande rivale, la querelle cesse. */
const feuding = (g, T) => { if (g.multi || !T.aims.includes('feud') || g.time > 720) return false; const l = g.tribes.filter(q => q.id && !q.out); return l.length > 1 && !(g.time > 240 && g.tribes[0].pop >= 70 && g.tribes[0].pop > 1.35 * Math.max(...l.map(q => q.pop))); };
const spared = (g, T, q) => !g.multi && T.id && q.id && !g.mission && g.time < 780 && g.tribes.some(t => t.aims.includes('feud')) && T.hate == null && q.pop < 32; // entre rivales, on affaiblit sans achever : sinon le joueur hérite d'un monde vide
function pickTarget(g, T, from, r) { // la cible la plus rentable : proche, utile, mal défendue
  let best = null, bs = 1e9; const home = g.comp[cell(T.base)], only0 = g.mission === 'siege', foeX = hated(g, T), feud = feuding(g, T);
  for (const b of g.buildings) { if (!enemy(b.t, T.id) || b.type === 'circle' || b.razed || g.tribes[b.t].out || feud && !b.t || spared(g, T, g.tribes[b.t]) || only0 && b.t || foeX != null && b.t !== foeX) continue; const d = dist(from, b); if (r && d > r) continue;
    const def = force(g, b, 11, u => u.t === b.t && !u.inB), s = d * 0.55 + def * [0.4, 2.2, 3][g.level] + (g.comp[cell(b)] === home ? 0 : 25) - ({ hut: 5, war: 6, fire: 6, temple: 6 }[b.type] || 2) - (b.outpost ? 9 : 0) + g.rand() * [26, 9, 4][g.level]; if (s < bs) { bs = s; best = b; } }
  return best;
}
const truce = (g, T) => !g.multi && T.id && !g.mission && g.time < 780 && T.hate == null && g.tribes.some(t => t.aims.includes('feud')) && T.lastFoe !== 0;
function lastStand(g, T, mine) { // une rivale condamnée jette tout dans un dernier assaut, puis se rend : la partie se termine au lieu de traîner
  if (g.calm || g.mission === 'siege') return false;
  const B = T.brain, n = mine.filter(u => u.k !== 'shaman').length; T.peak = Math.max(T.peak || 0, n);
  if (T.last == null) {
    if (truce(g, T)) return false; // affaiblie par une rivale, elle se relève au lieu de se rendre
    if (T.id && !enemy(T.id, 0)) return false; const best = Math.max(...g.tribes.filter(q => enemy(q.id, T.id) && !q.out).map(q => q.pop)), lost = g.time > 300 && T.peak >= 20 && n <= Math.max(9, T.peak * 0.38) && n < best * 0.34;
    B.lostT = lost ? (B.lostT || 0) + 1 : Math.max(0, (B.lostT || 0) - 2); if (B.lostT < [40, 30, 30][g.level]) return false;
    T.last = g.time; g.fx.push({ t: 'last', tribe: T.id, x: T.base.x, z: T.base.z }); for (const u of mine) { u.rage = 30; u.post = null; u.keep = u.raid = false; }
  }
  const C = g.comp[cell(T.base)], l = mine.filter(u => u.k !== 'shaman' && u.st !== 'ride'), foeN = g.buildings.filter(b => enemy(b.t, T.id) && b.type !== 'circle' && !g.tribes[b.t].out && g.comp[cell(b)] === C).sort((a, b) => dist(a, T.base) - dist(b, T.base))[0];
  if (!foeN || l.length < 3 || g.time - T.last > 80) { T.yield = true; return true; }
  order(g, l.filter(u => !u.tgt && u.st !== 'attack'), 'attack', { target: foeN }); const s = T.shaman, m = l[l.length >> 1]; if (s && s.st !== 'cast' && dist(s, m) > 6) order(g, [s], 'move', { x: m.x, z: m.z, calm: 1 });
  if (s && T.spells.blast.n) { const e = g.units.find(u => foeOf(u, T.id) && u.hp > 0 && !u.inB && dist(u, s) < 8); if (e) castOrder(g, T.id, 'blast', e.x, e.z); }
  return true;
}
const PROBE = { maps: [5, 11], first: [480, 420], every: [300, 240], size: [5, 9], min: 6 }; // en secondes et en unités, en Facile et en Normal ; en Féroce, comme sur La Grande Faille, les assauts suffisent
const LANDING = { map: 4, level: 1, at: 190 }; // L'Archipel, en Normal : les barques chargent dès 3 min 10, pour un premier débarquement vers 4 min au lieu de 5 min 30
function brain(g, T, dt) {
  const B = T.brain; B.t -= dt; if (B.t > 0 || T.out) return; B.t = 1;
  if (T.id && !g.demo && lastStand(g, T, g.units.filter(u => u.t === T.id && u.hp > 0 && !u.ghost))) return;
  T.rally = g.rally == null ? 1e9 : brisk(g) ? 3 + g.rally * 4 + g.time / 60 * (2 + g.rally) : 1 + g.rally + g.time / 60 * (1 + g.rally * 0.5); const lv = g.level, mine = g.units.filter(u => u.t === T.id && u.hp > 0 && !u.ghost), bl = g.buildings.filter(b => b.t === T.id), s = T.shaman, home = T.base, Y = STYLE[T.who], C = g.comp[cell(home)];
  const cnt = k => bl.filter(b => b.type === k && !b.outpost).length, braves = mine.filter(u => u.k === 'brave'), army = mine.filter(u => u.k !== 'brave' && u.k !== 'shaman' && u.k !== 'spy' && u.st !== 'man' && u.st !== 'ride' && !u.raid), troop = army.filter(u => !u.post && !u.keep), spies = mine.filter(u => u.k === 'spy');
  const spare = braves.filter(u => u.st === 'idle' || u.st === 'in' && u.inB && u.inB.type === 'hut'), aim = k => T.aims.includes(k), c = T.spells;
  if (!g.tribes[B.foe] || !enemy(B.foe, T.id) || g.tribes[B.foe].out) { const l = g.tribes.filter(q => enemy(q.id, T.id) && !q.out); if (!l.length) return; B.foe = l.sort((a, b) => dist(a.base, home) - dist(b.base, home))[0].id; }
  { const h = hated(g, T); if (h != null && !B.attacking) B.foe = h; }
  const isle = !g.tribes.some(q => q !== T && !q.out && enemy(q.id, T.id) && g.comp[cell(q.base)] === C); // aucune ennemie joignable à pied
  const E = g.tribes[B.foe], foeU = u => foeOf(u, T.id) && u.hp > 0 && !g.calm && u.st !== 'listen' && !(u.inv > 0) && !(u.k === 'spy' && u.reveal <= 0);

  const hot0 = B.hot || 0;

  if (g.calm) { B.attackAt = Math.max(B.attackAt, g.time + 90); B.nextRaid = g.time + 90; } // tutoriel : la rivale attend
  if (g.tide) { const wet = mine.filter(u => (u.st === 'idle' || u.st === 'in') && heightAt(g, u.x, u.z) < 0.55); if (wet.length) { let top = null, bh = 0; disc(home.x, home.z, 34, (i, d) => { const h = g.H[i] - d * 0.03; if (g.walk[i] && g.comp[i] === g.comp[cell(wet[0])] && h > bh) { bh = h; top = i; } }); if (top != null) order(g, wet, 'move', { x: top & MK, z: top >> SH, calm: 1 }); } } // la marée : on monte
  // S'étendre : une tour vers le prochain point d'intérêt, jamais dans le jardin d'une autre tribu
  const posts = bl.filter(b => b.type === 'tower' && b.done >= 1 && dist(b, home) > 12 && (!b.outpost || aim('expand')));
  if (aim('expand') && g.time > 150 && g.time > (B.nextPost || 0) && posts.length < Math.min(4, 1 + g.time / 200) && T.builds.includes('tower') && cnt('hut') >= 4) { const goal = g.springs.filter(p => p.by !== T.id && g.comp[cell(p)] === C).sort((a, b) => dist(a, home) - dist(b, home))[0] || E.base; let best = null, bd = 1e9;
    for (let i = 0; i < 60; i++) { const from = g.rand() < 0.6 && posts.length ? posts[Math.floor(g.rand() * posts.length)] : home, a = g.rand() * 7, r = 9 + g.rand() * 8, p = { x: from.x + Math.cos(a) * r, z: from.z + Math.sin(a) * r }, d = dist(p, goal); if (d < bd && dist(p, home) > 13 && !g.tribes.some(q => q !== T && !q.out && dist(p, q.base) < Math.max(38, dist(home, q.base) * 0.5)) && g.comp[cell(p)] === C && canPlace(g, 'tower', p.x, p.z, T.id)) { bd = d; best = p; } }
    B.nextPost = g.time + 60; if (best) place(g, T.id, 'tower', best.x, best.z, spare.slice(0, 3)); }

  // Un chantier sans personne depuis 25 secondes est abandonné : il ne doit jamais bloquer les suivants
  for (const b of bl) if (b.done < 1 && !b.razed) { const n = b.prep + b.wood + b.done; if (n !== b.seenN || builders(g, b)) { b.seenN = n; b.lateT = g.time; } else if (g.time - (b.lateT || 0) > 25) b.razed = true; }
  const annex = cnt('hut') >= 5 ? posts.filter(p => dist(p, home) < 48) : []; // on ne s'installe au loin qu'une fois le village debout
  // Construire : des toits d'abord quand la tribu est à l'étroit
  if (g.time > B.nextB && bl.filter(b => b.done < 1).length < (braves.length > 14 ? brisk(g) && braves.length > 26 ? 3 : 2 : 1)) {
    if (g.wait && g.wait.length) g.wait = g.wait.filter(b => !g.tribes[0].builds.includes(b) || !g.kinds.add(BUILD[b].trains));
    const plan = Y.plan.filter(k => T.builds.includes(k) && !(g.wait && g.wait.includes(k))), have = {}; let want = null; const tight = T.pop >= T.room - 2 && T.room < g.popmax && !bl.some(b => b.type === 'hut' && b.done < 1);
    for (const p of plan) { have[p] = (have[p] || 0) + 1; if (cnt(p) < have[p]) { want = p; break; } }
    if (T.builds.includes('port') && isle && !cnt('port') && cnt('hut') >= 5 && g.time > (B.portT || 0) && bl.some(b => BUILD[b.type].trains && b.done >= 1)) { want = 'port'; B.portT = g.time + 20; }
    if (tight && lv && cnt('hut') < (g.small ? 22 : 15) && (cnt('war') || !T.builds.includes('war') || cnt('hut') < 3)) want = 'hut'; else if (!want && T.pop >= T.room - 6 && T.room < g.popmax && cnt('hut') < (g.small ? 22 : 15)) want = 'hut';
    if (want) for (let i = 0; i < 70; i++) { const at = annex.length && g.rand() < 0.4 ? annex[Math.floor(g.rand() * annex.length)] : home, a = g.rand() * 7, r = (at === home ? 5 : 3.5) + g.rand() * (at === home ? want === 'port' ? 32 : 14 : 8), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r; if (g.comp[I(Math.round(x), Math.round(z))] === C && !(g.tide && i < 45 && drowns(g, { x, z })) && canPlace(g, want, x, z, T.id)) { B.nextB = g.time + [24, 14, 8][lv] * (brisk(g) ? 0.6 : 1); place(g, T.id, want, x, z, braves.filter(u => u.st !== 'build' && u.st !== 'train' && u.st !== 'fetch').sort((p, q) => dist(p, { x, z }) - dist(q, { x, z })).slice(0, 4), Math.atan2(wd(x, home.x), wd(z, home.z))); break; } }
  }

  // Entraîner ce qui répond à l'armée d'en face, en gardant assez de fidèles pour peupler les huttes
  const camps = bl.filter(b => b.done >= 1 && BUILD[b.type].trains && Y.kinds[BUILD[b.type].trains]);
  if (camps.length && braves.length > 9 + Math.min(8, cnt('hut')) && army.length + spies.length < Math.min(g.calm ? 2 : 999, g.popmax * 0.46, 3 + g.time / ([36, 25, 17][lv] * (brisk(g) ? 0.65 : 1)), lv && hot0 < 2 ? Math.max(4, T.pop * 0.45) : 99)) {
    const en = { warrior: 0, fire: 0, preacher: 0 }; for (const u of g.units) if (u.t === E.id && en[u.k] != null) en[u.k]++; const tot = en.warrior + en.fire + en.preacher;
    const kinds = Object.assign({}, Y.kinds); if (lv && tot > 4) { if (en.fire > tot * 0.45) kinds.warrior *= 1.7; if (en.warrior > tot * 0.55) { if (kinds.preacher) kinds.preacher *= 1.8; if (kinds.fire) kinds.fire *= 1.4; } if (en.preacher > tot * 0.3 && kinds.fire) kinds.fire *= 2; }
    const k = b => mine.filter(u => u.k === BUILD[b.type].trains).length / kinds[BUILD[b.type].trains]; camps.sort((a, b) => k(a) - k(b)); if (camps[0].inside.length < 3) order(g, spare.sort((a, b) => dist(a, camps[0]) - dist(b, camps[0])).slice(0, 2), 'train', { b: camps[0] }); }
  for (const b of bl) if (b.type === 'tower' && b.done >= 1 && !b.inside.some(u => u.k !== 'shaman') && !mine.some(u => u.st === 'man' && u.o.b === b && u.k !== 'shaman')) { const f = troop.filter(u => (u.k === 'fire' || u.k === 'preacher' && !b.outpost && (u.id + b.id) % 2) && u.st === 'idle' && !u.tgt && g.comp[cell(u)] === g.comp[cell(b)]).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (f && (dist(f, b) < 30 || g.time > 240)) order(g, [f], 'man', { b }); }
  // Relève de l'avant-poste
  const op = bl.find(b => b.outpost); if (op && !B.attacking && g.time > (B.nextRelief || 150)) { B.nextRelief = g.time + 70; const n = [2, 3, 5][lv] - mine.filter(u => u.post && u.post.b === op).length; if (n > 0 && troop.length >= 5 + n && g.comp[cell(op)] === C) troop.filter(u => u.st === 'idle' && !u.tgt).slice(0, n).forEach((u, i) => { const a = i * 2.1, p = { x: op.x + Math.cos(a) * 2.6, z: op.z + Math.sin(a) * 2.6 }; order(g, [u], 'move', { x: p.x, z: p.z, post: { x: p.x, z: p.z, b: op } }); }); }

  // Un point important se reprend : la tour abattue est rebâtie dès que la voie est libre
  if (op) B.opT = g.time; else if (T.postAt && lv && !B.attacking && g.time - (B.opT || 0) > 110 && troop.length >= 8 && spare.length > 4 && g.comp[cell(T.postAt)] === C && force(g, T.postAt, 15, foeU) < 1 && canPlace(g, 'tower', T.postAt.x, T.postAt.z)) { B.opT = g.time; const b = addBuilding(g, T.id, 'tower', T.postAt.x, T.postAt.z); b.outpost = true; b.home = T.id; order(g, spare.slice(0, 3), 'build', { b }); order(g, troop.filter(u => u.st === 'idle').slice(0, 4), 'move', { x: b.x + 2, z: b.z + 2, post: { x: b.x + 2, z: b.z + 2, b } }); }

  // Espions, raids en ballon (Cortinaires) et débarquements
  const raze = u => { const b = g.buildings.filter(b => b.t === E.id && b.type !== 'circle' && b.type !== 'tower' && g.comp[cell(b)] === g.comp[cell(u)]).sort((p, q) => dist(p, u) - dist(q, u))[0]; if (b) order(g, [u], 'attack', { target: b }); return b; };
  if (g.time > B.attackAt * 0.8 || B.wave) for (const u of spies) if (u.st === 'idle' && g.rand() < 0.2) raze(u);
  for (const u of mine) if (u.raid && u.st === 'idle' && !u.tgt && !raze(u)) u.raid = false;
  for (const b of bl) if (BUILD[b.type].makes && b.done >= 1 && !b.inside.length && vehiclesOf(g, b) < 2 && braves.length > 12) order(g, spare.slice(0, 2), 'enter', { b });
  if (B.seaGo && g.time > B.seaGo) { B.seaGo = 0; B.landN = (B.landN || 0) + 1; }
  const fleetN = g.vehicles.filter(v => v.t === T.id && v.type === 'boat' && mine.some(u => u.st === 'board' && u.o.v === v)).length;
  if ((g.time > B.attackAt * 0.8 || B.wave || g.map === LANDING.map && lv === LANDING.level && !g.multi && g.time > LANDING.at) && !g.calm) for (const v of g.vehicles) if (v.t === T.id && !v.goal && v.y < 0.3) {
    const boat = v.type === 'boat', coming = mine.filter(u => u.st === 'board' && u.o.v === v).length, near1 = dist(v, home) < 26 || v.from && v.from.hp > 0 && dist(v, v.from) < 14;
    if (v.inside.length >= 2 && !coming && near1) { if (g.time < (B.seaT || 0) && g.time > (B.seaGo || 0) || boat && fleetN) continue; // les barques partent ensemble, une fois toutes chargées
      const rich = b => force(g, b, 10, u => u.t === b.t), alt = boat ? g.tribes.filter(q => q !== T && !q.out && enemy(q.id, T.id)) : [E], to = alt[(B.landN || 0) % alt.length], q = g.buildings.filter(b => b.t === to.id && b.type === 'hut' && b.done >= 1).sort((a, b) => rich(a) - rich(b)); let ok = false;
      for (const b of lv ? q.slice(0, 5) : q.sort((a, b) => a.id * 7 % 11 - b.id * 7 % 11).slice(0, 5)) { const a = g.rand() * 7, p = { x: b.x + Math.cos(a) * 5, z: b.z + Math.sin(a) * 5 }; sendVehicle(g, v, p.x, p.z); if (boat) { const w = v.goal && shore(g, v.goal, 6); if (!w || g.comp[cell(w)] !== g.comp[cell(b)]) continue; v.dest = w; } ok = true; break; } // la barque ne part que si l'on peut ensuite rejoindre la hutte à pied
      if (ok) { if (g.time >= (B.seaT || 0)) { B.seaGo = g.time + 9; B.seaT = g.time + [120, 80, 55][lv] * (g.tribes.length > 2 && boat ? 1.5 : 1); } v.inside.forEach(u => { u.raid = true; }); } else { v.goal = null; B.landN = (B.landN || 0) + 1; unload(g, v); v.rest = g.time + 20; } }
    else if (!coming && !v.inside.length && near1 && !(v.rest > g.time) && !(B.hot > 3)) { const l = troop.filter(u => (u.k === 'fire' || boat && u.k === 'warrior') && (u.st === 'idle' || B.attacking && isle && u.st === 'move') && g.comp[cell(u)] === C).sort((a, b) => dist(a, v) - dist(b, v)).slice(0, VEH[v.type].cap); if (l.length > (boat ? 2 : 1)) order(g, l, 'board', { v }); }
    else if (!coming && v.inside.length === 1 && near1) unload(g, v);
    else if (boat && !near1 && !coming && g.time - (v.landT == null ? -99 : v.landT) > 12) { // une troupe restée au loin sans cible remonte à bord, puis la barque rentre
      const lost = v.inside.length < 5 && !(v.pick > g.time) ? army.filter(u => u.st === 'idle' && !u.tgt && !u.post && dist(u, v) < 30 && g.comp[cell(u)] !== C && g.comp[cell(u)] === g.comp[cell(shore(g, v, 6) || home)]).slice(0, 5 - v.inside.length) : [];
      if (lost.length) { v.pick = g.time + 40; order(g, lost, 'board', { v }); } else if (v.from && v.from.hp > 0) sendVehicle(g, v, v.from.x, v.from.z); else sendVehicle(g, v, home.x, home.z); }
  }
  // Sources : un détachement part prendre la plus proche qui n'est pas à elle, si elle n'est pas trop gardée
  if (!B.attacking && g.springs.length && g.time > (aim('spring') ? 130 : 300) + lv * -20 && troop.length >= 5 && g.time > (B.nextSpring || 0)) { const p = g.springs.filter(p => p.by !== T.id && g.comp[cell(p)] === C && (aim('spring') || dist(p, home) < 45) && force(g, p, 10, foeU) < troop.length * (lv ? 1 : 9)).sort((a, b) => dist(a, home) - dist(b, home))[0]; if (p) { B.nextSpring = g.time + (aim('spring') ? 45 : 90); const n = (aim('spring') ? 5 : 3) - army.filter(u => u.post === p).length; if (n > 0) order(g, troop.filter(u => u.st === 'idle' && !u.tgt).slice(0, n), 'move', { x: p.x, z: p.z, post: p }); } }
  // Harceler : quelques unités brûlent la hutte la moins défendue
  if (aim('raid') && !B.attacking && g.time > (B.wave ? 0 : B.attackAt * 0.75) && g.time > (B.nextRaid || 0) && troop.length >= 7) { const h = g.buildings.filter(b => b.t === E.id && b.type === 'hut' && g.comp[cell(b)] === C).sort((a, b) => force(g, a, 9, u => u.t === E.id) * 4 - dist(a, E.base) - force(g, b, 9, u => u.t === E.id) * 4 + dist(b, E.base))[0]; if (h) { B.nextRaid = g.time + 80; const l = troop.filter(u => u.st === 'idle' && !u.tgt).slice(0, 4); l.forEach(u => { u.raid = true; }); order(g, l, 'attack', { target: h }); } }
  // Rituel d'un totem : une autre tribu prie, on vient l'interrompre
  const heard = g.calm ? null : g.totems.find(t => t.left && !t.statue && t.cry != null && enemy(t.by, T.id) && g.comp[cell(t)] === C && !(T.aims.includes('feud') && t.by === 0 && g.time < 420)); B.rite = null;
  if (heard && !B.attacking && !(B.hot > 3) && g.time > [240, 150, 90][lv] && g.tribes.filter(q => q.id !== heard.by && q.ai && !q.out).sort((a, b) => dist(a.base, heard) - dist(b.base, heard)).indexOf(T) < [1, 2, 3][lv]) {
    const go1 = troop.filter(u => u.st !== 'pray').sort((a, b) => dist(a, heard) - dist(b, heard)).slice(0, Math.max(4, Math.ceil(troop.length * 0.6))); if (go1.length >= 3 && (!lv || go1.reduce((a, u) => a + worth(u), 0) > force(g, heard, 11, foeU) * 0.8)) { B.rite = heard; order(g, go1.filter(u => u.st === 'idle' && !u.tgt && dist(u, heard) > 4), 'move', { x: heard.x, z: heard.z }); } }
  // Lancer son propre rituel quand l'armée est assez grande
  const R0 = B.myRite, praying = R0 ? 1 : 0;
  if (R0) { // une partie prie, le reste monte la garde ; on reprend la prière après chaque combat
    const danger = force(g, R0, 13, foeU), here = troop.reduce((a, u) => a + (dist(u, R0) < 14 ? worth(u) : 0), 0);
    if (!R0.left || g.time > B.riteEnd || troop.length < 4 || B.hot > 5 || danger > 6 && danger > here * 1.6) { B.myRite = null; B.nextRite = g.time + 110; for (const u of troop) if (u.st === 'pray') set(u, 'idle'); }
    else { const pr = troop.filter(u => u.st === 'pray').length, { need } = prayer(g, R0), want = Math.min(need, Math.max(Math.min(6, troop.length - 2), Math.ceil(troop.length * 0.6))); if (danger < 1.5 && pr < want) order(g, troop.filter(u => u.st === 'idle' && !u.tgt).sort((a, b) => dist(a, R0) - dist(b, R0)).slice(0, want - pr), 'pray', { t: R0 }); order(g, troop.filter(u => u.st === 'idle' && !u.tgt && dist(u, R0) > 9), 'move', { x: R0.x + 3, z: R0.z + 3 }); }
  } else if (!B.attacking && !B.rite && !(B.hot > 0) && !((T.ease || 0) > 0.5) && g.time > (B.nextRite || [480, 330, 230][lv] + T.who * 30) && troop.length >= 8) {
    const t = g.totems.filter(t => t.left && !t.statue && g.comp[cell(t)] === C && force(g, t, 13, foeU) < troop.length * 0.7).sort((a, b) => dist(a, home) - dist(b, home))[0]; B.nextRite = g.time + (g.race ? 45 : 90); if (t) { B.myRite = t; B.riteEnd = g.time + (g.race ? 420 : 230); } }

  // Défendre : l'intrus le plus proche d'un bâtiment, avec juste ce qu'il faut de monde
  let threat = null, td = 1e9; for (const u of g.units) if (foeU(u) && !u.inB) { const dh = dist(u, home); if (dh > 60) continue; let d = dh - 12; for (const b of bl) if (!b.outpost) d = Math.min(d, dist(u, b)); if (d < 10 && d < td) { td = d; threat = u; } }
  const hot = threat ? force(g, threat, 11, foeU) : 0; B.hot = hot;
  if (threat) {
    const near1 = troop.concat(army.filter(u => u.keep)).filter(u => (u.st === 'idle' || u.st === 'pray') && !u.tgt).sort((a, b) => dist(a, threat) - dist(b, threat)); let p = 0; const l = []; for (const u of near1) { if (p > hot * [1.2, 1.8, 2][lv] + 2) break; l.push(u); p += worth(u); }
    order(g, l, 'move', { x: threat.x, z: threat.z });
    if (lv && B.attacking && hot > 5 && p < hot * 0.8 && dist(ref0(troop) || home, home) > 20 && dist(ref0(troop) || home, B.goal || home) > 18) retreat(); // la maison brûle : on rentre
    const us = p + force(g, threat, 10, u => u.t === T.id); if (lv && dist(threat, home) < 14 && us < hot && us + 2.8 > hot * 0.8 && braves.length > 14) order(g, spare.sort((a, b) => dist(a, threat) - dist(b, threat)).slice(0, 8), 'attack', { target: threat }); // quelques fidèles en renfort, seulement si cela suffit à gagner
  }
  function ref0(l) { return l.length ? l[Math.floor(l.length / 2)] : null; }
  function retreat() { if (B.attacking && B.foe === 0) talk(g, T, 'repel'); B.attacking = false; if (B.probe) { B.probe = false; T.fix = 0; } for (const u of army) u.keep = false; B.goal = null; B.attackAt = g.time + [130, 85, 50][lv] * Y.pause * (g.mission === 'siege' ? [0.75, 0.75, 2.0][lv] : 1) * (lv ? clamp(1.35 - g.time / 1500, 0.45, 1) : 1); // la pression monte avec le temps
    order(g, troop, 'move', threat ? { x: threat.x, z: threat.z } : { x: home.x, z: home.z + 5, calm: 1 }); if (s && s.st !== 'cast') order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 }); }

  // Attaquer : seulement une cible à sa portée
  if (g.mission === 'siege' && !B.attacking && g.time > B.attackAt && hot < 3) { const want = Math.max(3, Math.round([4, 6, 8, 10, 13, 16, 19][Math.min(6, B.wave)] * [0.45, 0.58, 0.5][lv])), ks = ['warrior', 'fire', 'warrior', T.who === 2 ? 'preacher' : 'warrior']; for (let i = troop.length; i < want; i++) { const u = addUnit(g, T.id, ks[i % 4], home.x + Math.cos(i) * 3, home.z + Math.sin(i) * 3); troop.push(u); army.push(u); } B.wait = 99; troop.forEach((u, i) => { u.keep = i >= want; }); troop.length = Math.min(troop.length, want); } // renforts du siège
  if (hot >= 4 && threat && threat.t === 0) B.peak = g.time; if (g.mission === 'ally' && !enemy(T.id, 0) && hot >= 5 && g.time > (B.helpT || 0)) { B.helpT = g.time + 75; g.fx.push({ t: 'say', tribe: T.id, k: 'help', x: T.base.x, z: T.base.z }); }
  let why = null; const me0 = g.tribes[0];
  if (lv && !g.calm && free(g, T) && !me0.out && !g.demo && !B.attacking && !B.rite && troop.length >= 5 && g.time > (B.moodT || 0) && g.time > 150 && g.comp[cell(me0.base)] === C) {
    if (T.who === 1 && T.grudgeAt && g.time - T.grudgeAt < 90 && hot < 3) why = 'grudge';
    else if (T.who === 2 && B.peak && g.time - B.peak > 4 && g.time - B.peak < 30 && hot < 1) why = 'counter';
    else if (T.who === 3 && hot < 2) { const A = g.units.filter(u => u.t === 0 && u.hp > 0 && u.st !== 'man' && (u.k === 'warrior' || u.k === 'fire' || u.k === 'preacher')); if (A.length >= 6 && A.filter(u => dist(u, me0.base) > 42).length > A.length * 0.65) why = 'far'; }
    if (why) { T.grudgeAt = B.peak = 0; B.moodT = g.time + [0, 200, 130][lv]; T.fix = g.time + 120; B.foe = 0; B.attackAt = g.time - 0.1; B.wait = 0; talk(g, T, why); }
  }
  // Deux tribus en guerre n'oublient pas le joueur : quand personne ne l'a attaqué depuis un moment, la plus forte envoie une petite troupe tâter ses défenses, puis retourne à sa querelle
  const probe = lv < 2 && PROBE.maps.includes(g.map) && T.hate != null && g.tribes[T.hate] && !g.tribes[T.hate].out && !g.multi && !g.calm && !me0.out && enemy(T.id, 0) && !B.attacking && !B.rite && !praying && hot < 2 && troop.length >= PROBE.min && g.time > PROBE.first[lv] && g.time > (g.probeT || 0) && !g.tribes.some(q => q.id && q !== T && !q.out && enemy(q.id, 0) && q.pop > T.pop) && g.comp[cell(me0.base)] === C;
  if (probe) { g.probeT = g.time + 30; B.probe = true; T.fix = g.time + 120; B.foe = 0; B.attackAt = g.time - 0.1; }
  const bold = lv && !g.calm && free(g, T) && !B.attacking && !B.rite && hot < 2 && troop.length >= 6 && g.time > [0, 170, 125][lv] * (1 + (T.ease || 0) * 0.4) && g.time > (B.boldT || 0) && !(g.large && T.hate != null && g.time < 420) && g.comp[cell(E.base)] === C && g.units.reduce((n, u) => n + (u.t === E.id && u.hp > 0 && (u.k === 'warrior' || u.k === 'fire' || u.k === 'preacher') ? 1 : 0), 0) < troop.length * 0.45;
  if (bold) { B.boldT = g.time + 110; B.attackAt = Math.min(B.attackAt, g.time - 0.1); }
  if (!B.attacking && !B.rite && !praying && g.time > B.attackAt && hot < 3 && troop.length >= Math.min(waveSize(g, T), Math.max(5, g.popmax * 0.4), g.mission === 'siege' ? 3 : why ? 5 : bold ? 6 : probe ? PROBE.min : 99)) {
    const t = pickTarget(g, T, home); if (t) { const q = g.tribes[t.t], near2 = dist(t, q.base) < 30, def = force(g, t, 22, u => u.t === t.t) + (near2 ? magic(q) * 0.8 : 0), me = troop.reduce((a, u) => a + worth(u), 0) + magic(T) * 0.8;
      if (lv && me < def * [0, 1.15, 1.05][lv] * (why ? 0.6 : probe ? 0 : 1) * (brisk(g) ? 0.85 : 1) && (B.wait || 0) < (brisk(g) ? 4 : 9)) { B.wait = (B.wait || 0) + 1; B.attackAt = g.time + 18; } // pas encore : on grossit la troupe
      else { B.wait = 0; B.attacking = true; B.wave++; if (T.id && g.mission === 'league') for (const q of g.tribes) if (q.id && q !== T && !q.out && !q.brain.attacking) q.brain.attackAt = Math.min(q.brain.attackAt, g.time + 15); // la ligue frappe ensemble
        if (t.t === 0 && lv < 2) g.probeT = g.time + PROBE.every[lv]; if (t.t === 0 && !why) talk(g, T, 'attack'); B.since = B.gather = g.time; B.goal = t; B.foe = t.t; B.phase = 0; if (lv && troop.length > 9 && g.mission !== 'siege') troop.slice().sort((a, b) => (b.k === 'fire') - (a.k === 'fire') || dist(a, home) - dist(b, home)).slice(0, Math.round(troop.length * 0.2)).forEach(u => { u.keep = true; }); if (bold && lv < 2) troop.slice(8).forEach(u => { u.keep = true; }); if (probe) troop.filter(u => !u.keep).slice(PROBE.size[lv]).forEach(u => { u.keep = true; }); B.start = troop.filter(u => !u.keep).length; } } else { B.attackAt = g.time + 30; if (probe) { B.probe = false; T.fix = 0; } }
  }
  const goalOk = b => b && b.hp > 0 && enemy(b.t, T.id) && !spared(g, T, g.tribes[b.t]) && !b.razed && g.buildings.includes(b);
  if (B.attacking) {
    if (!goalOk(B.goal)) { const m = ref0(troop) || home; B.goal = pickTarget(g, T, m, 34) || pickTarget(g, T, m); if (B.goal) B.foe = B.goal.t; else if (g.tribes[B.foe] && spared(g, T, g.tribes[B.foe])) return retreat(); }
    const F = g.tribes[B.foe], prey = aim('hunt') && F.shaman && !F.shaman.inB && !(F.shaman.inv > 0) && dist(F.shaman, ref0(troop) || home) < 24 ? F.shaman : null, last = g.units.find(u => u.t === F.id && u.hp > 0 && !u.inB), goal = prey || B.goal || last || F.base;
    const byGoal = troop.slice().sort((a, b) => dist(a, goal) - dist(b, goal)), mid = byGoal[Math.floor(byGoal.length / 2)];
    if (!mid || troop.length < Math.max(3, B.start * [0.2, 0.3, 0.35][lv]) || g.time - B.since > (g.N > 128 ? 300 : 230)) retreat();
    else if (B.phase === 0) { // rassemblement au bord de la base
      const d = Math.max(1, dist(home, goal)), p = { x: home.x + wd(home.x, goal.x) / d * 10, z: home.z + wd(home.z, goal.z) / d * 10 }, q = g.comp[cell(p)] === C ? p : { x: home.x, z: home.z + 5 };
      order(g, troop.filter(u => u.st === 'idle' && !u.tgt && dist(u, q) > 6 || u.st === 'pray'), 'move', q); if (s && s.st === 'idle' && dist(s, q) > 6) order(g, [s], 'move', { x: q.x, z: q.z, calm: 1 });
      if (!lv || troop.filter(u => dist(u, q) < 8).length > troop.length * 0.75 || g.time - B.gather > 28) B.phase = 1;
    } else {
      const F1 = force(g, mid, 13, foeU), M1 = force(g, mid, 13, u => u.t === T.id);
      if (lv && F1 > M1 * [9, 2, 1.6][lv] && F1 > 5) retreat(); // le combat est perdu : on sauve ce qui reste
      else {
        const same = g.comp[cell(mid)] === g.comp[cell(goal)], dm = dist(mid, goal), lone = u => lv && same && F1 < 1 && dist(u, goal) > 12 && dist(u, goal) < dm - 7; // l'avant-garde attend les autres
        for (const u of troop) if (u.st === 'move' && !u.tgt && lone(u)) set(u, 'idle');
        const free = troop.filter(u => (u.st === 'idle' || u.st === 'pray') && !u.tgt && !lone(u));
        if (same && goal.hp > 0) { order(g, free.filter(u => dist(u, goal) < 10), 'attack', { target: goal }); order(g, free.filter(u => dist(u, goal) >= 10), 'move', { x: goal.x, z: goal.z }); } else order(g, free, 'move', { x: goal.x, z: goal.z });
        if (lv) { const es = F.shaman; if (es && !es.inB && !(es.inv > 0)) order(g, troop.filter(u => u.k === 'fire' && dist(u, es) < 9 && u.tgt !== es).slice(0, 6), 'attack', { target: es }); } // tir groupé sur la chamane
        if (s && s.st !== 'cast' && s.st !== 'man' && g.comp[cell(mid)] === g.comp[cell(s)] && dist(s, mid) > 5) order(g, [s], 'move', { x: mid.x, z: mid.z, calm: 1 });
      }
    }
  }
  if (!B.attacking && !threat && !B.rite && !B.myRite) { const l = troop.filter(u => u.st === 'idle' && !u.tgt && dist(u, home) > 26); if (l.length) order(g, l, 'move', { x: home.x, z: home.z + 5, calm: 1 }); }

  // Recharges : on ne gaspille pas de mana sur des sorts sans usage
  if (g.rand() < 0.1) { const wild = g.units.some(u => u.t === WILD && g.comp[cell(u)] === C), land = g.tribes.every(q => q === T || q.out || g.comp[cell(q.base)] === C); c.flatten.on = !lv || !!g.riftEvery; c.teleport.on = !lv; c.convert.on = wild || !lv; c.bridge.on = !land || !lv; }

  // Chamane
  if (!s || s.st === 'cast' || s.air || s.st === 'ride') return;
  const inTower = s.st === 'man' && s.inB, foes = [], pals = []; near(g, s.x, s.z, inTower ? 19 : 15, u => { if (foeU(u)) foes.push(u); else if (u.t === T.id && u.k !== 'brave' && dist(u, s) < 6) pals.push(u); });
  foes.sort((a, b) => dist(a, s) - dist(b, s)); const back = () => order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 });
  // chez elle, elle se met à l'abri dans une tour et lance ses sorts de là-haut
  if (lv && !B.attacking && threat && !inTower && s.st !== 'man' && hot > 2) { const t = bl.filter(b => b.type === 'tower' && b.done >= 1 && !b.inside.some(u => u.k === 'shaman') && dist(b, s) < 14 && dist(b, threat) > 3 && dist(b, threat) < 15).sort((a, b) => dist(a, s) - dist(b, s))[0]; if (t) return order(g, [s], 'man', { b: t }); }
  if (inTower && (B.attacking || !foes.length && (!threat || dist(threat, s) > 20))) return order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 });
  if (s.st === 'man' && !inTower) return;
  if (!inTower && s.hp < (lv ? 85 : 60) && dist(s, home) > 10) return back();
  const rdy = k => c[k].n > 0, cast = (k, p) => { B.castAt = g.time + [5, 1.1, 0.7][lv]; return castOrder(g, T.id, k, p.x, p.z); };
  if (foes.length && dist(foes[0], s) < 6 && rdy('blast')) { const p = cluster(g, T, foes.filter(u => dist(u, s) < 8), 3.4) || foes[0]; return cast('blast', p); }
  if (g.time < (B.castAt || 0)) return;
  if (g.rifts && g.rifts.length && rdy('flatten') && !foes.length) { const q = g.rifts.find(q => dist(q, home) < 22 && g.comp[cell(q)] === g.comp[cell(s)]); if (q) return cast('flatten', q); } // une faille près des huttes : on la referme
  const inR = (p, k) => dist(p, s) < castRange(g, s, k) + (inTower ? 0 : 3), es = foes.find(u => u.k === 'shaman' && !(u.shield > 0)), b = g.buildings.filter(b => enemy(b.t, T.id) && !g.tribes[b.t].out && b.type !== 'circle' && !b.razed && dist(b, s) < 17).sort((p, q) => (B.goal === q) - (B.goal === p) || dist(p, s) - dist(q, s))[0], F0 = foes.reduce((a, u) => a + worth(u), 0), fear = (p, r) => { let n = 0; near(g, p.x, p.z, r, u => { if (u.t === T.id) n += worth(u); }); return n; };
  if (es && rdy('lightning') && inR(es, 'lightning')) return cast('lightning', es);
  if ((F0 > 4 || b && F0 > 1) && pals.length > 4 && rdy('shield') && !(pals[0].shield > 0)) return cast('shield', s);
  if (F0 > (T.who === 1 ? 3 : 6) && pals.length > (T.who === 1 ? 2 : 4) && rdy('rage') && !(pals[0].rage > 0)) return cast('rage', s);
  if (F0 > 6 && rdy('angel')) return cast('angel', foes[0]);
  if (T.who === 3 && B.attacking && !foes.length && pals.length > 3 && rdy('invis') && !(pals[0].inv > 0) && B.goal && dist(s, B.goal) < 30) return cast('invis', s);
  if (foes.length === 1 || foes.length === 2) { if (rdy('swarm') && F0 > 1.2 && !g.swarms.some(w => w.t === T.id) && inR(foes[0], 'swarm')) return cast('swarm', foes[0]); if (c.lightning.n > 2 && F0 > 1.2 && inR(foes[0], 'lightning')) return cast('lightning', foes[0]); }
  if (foes.length > 2) {
    const h = rdy('hypno') && cluster(g, T, foes.filter(u => u.k !== 'shaman' && u.k !== 'brave'), 3.6); if (h && h.n > (T.who === 2 ? 2.5 : 3.5) && inR(h, 'hypno')) return cast('hypno', h);
    const fs = rdy('firestorm') && cluster(g, T, foes, 7, true); if (fs && fs.n > 6 && inR(fs, 'firestorm')) return cast('firestorm', fs);
    const sw = rdy('swamp') && cluster(g, T, foes, 3, true); if (sw && sw.n > 4 && inR(sw, 'swamp')) return cast('swamp', sw);
    const lt = c.lightning.n > (es ? 1 : 0) && cluster(g, T, foes, 1.8, true); if (lt && lt.n > (c.lightning.n > 1 ? 1.5 : 2.6) && inR(lt, 'lightning')) return cast('lightning', lt);
    if (rdy('swarm') && !g.swarms.some(w => w.t === T.id)) { const p = cluster(g, T, foes, 2.8) || foes[0]; if (inR(p, 'swarm')) return cast('swarm', p); }
    if (F0 > 4 && rdy('ghost')) return cast('ghost', s);
  }
  if (b && (B.attacking || dist(b, home) < 30)) { const l = ['volcano', 'erosion', 'quake', 'firestorm', 'tornado'].filter(k => rdy(k) && inR(b, k) && fear(b, SPELL[k].r * 0.8) < (k === 'tornado' ? 3 : 1.5)); const near2 = g.buildings.filter(q => q.t === b.t && q.type !== 'circle' && dist(q, b) < 7).length;
    if (l.length && g.rand() < (T.who === 3 ? 0.8 : 0.5)) { const k = l.find(k => near2 > 1 || k === 'tornado' || k === 'quake') || l[l.length - 1]; return cast(k, b); } if (c.lightning.n > 2 && inR(b, 'lightning')) return cast('lightning', b); }
  const to = B.goal || E.base;
  if (B.attacking && !inTower && T.allow.has('bridge') && g.comp[cell(s)] && g.comp[cell(s)] !== g.comp[cell(to)]) { // île en île, par ponts successifs
    const p = reachable(g, s, to.x, to.z); if (dist(s, p) > 1.6) order(g, [s], 'move', { x: p.x, z: p.z, calm: 1 }); else if (rdy('bridge')) { const d = dist(s, to), k = Math.min(1, 14 / d); cast('bridge', { x: s.x + wd(s.x, to.x) * k, z: s.z + wd(s.z, to.z) * k }); } }
  else if (!B.attacking && !threat && rdy('convert') && T.pop < g.popmax && T.converted < T.rally) { let w = null, bs = 1e9; for (const u of g.units) if (u.t === WILD && g.comp[cell(u)] === g.comp[cell(s)] && !g.tribes.some(q => q !== T && !q.out && dist(u, q.base) < dist(u, home) + 6)) { const d = dist(u, s); if (d > 46) continue; let n = 0; near(g, u.x, u.z, 4.5, q => { if (q.t === WILD) n++; }); const q = d - n * 3; if (q < bs) { bs = q; w = u; } } if (w && force(g, w, 12, foeU) < 3) cast('convert', w); else if (dist(s, home) > 7 && s.st === 'idle') back(); }
  else if (!B.attacking && dist(s, home) > 7 && s.st === 'idle') back();
}


/* ---------- Un pas de simulation ---------- */
function step(g, dt) {
  SIDE = g.side || null; g.time += dt; g.fieldN = N > 128 ? 1 : 2; hash(g); const seenFx = g.fx.length;
  if (g.bDone !== g.bVer) { g.bDone = g.bVer; g.bmap.fill(0); g.buildings.forEach((b, n) => { if (b.type !== 'circle') disc(b.x, b.z, b.r + 0.9, i => { g.bmap[i] = n + 1; }); }); }
  if (g.seen && (g.lookT = (g.lookT || 0) - dt) <= 0) { g.lookT = 0.35; look(g); }
  for (const u of g.units) u.mob = 0; for (const u of g.units) if (u.tgt && !u.tgt.bld && u.k !== 'fire' && u.k !== 'preacher') u.tgt.mob = (u.tgt.mob || 0) + 1;
  for (const T of g.tribes) { tribeStep(g, T, dt); if (T.ai && g.winner == null) brain(g, T, dt); }
  if ((g.shareT = (g.shareT || 0) - dt) <= 0) { g.shareT = 1; for (const T of g.tribes) if (!T.out) share(g, T.id); }
  for (const b of g.buildings) buildingStep(g, b, dt);
  for (const t of g.totems) t.pray = [];
  for (const v of g.vehicles) vehicleStep(g, v, dt);
  for (const u of g.units) if (u.hp > 0) unitStep(g, u, dt);
  preach(g, dt);
  // Écartement
  const shove = (o, a, b, k) => { const x = wrap(o.x + a * k), z = wrap(o.z + b * k); const i = I(Math.round(x), Math.round(z)); if (g.walk[i] && (g.pass[i] || !g.pass[cell(o)])) { o.x = x; o.z = z; } }; fresh(g);
  for (const u of g.units) if (!u.inB && !u.air && u.hp > 0) near(g, u.x, u.z, 1.3, (o, d) => { // les unités à l'arrêt cèdent le passage à celles qui marchent
    if (o.id <= u.id || o.air) return; const m = u.moving, n = o.moving, R = (u.st === 'train' && o.st === 'train' && u.o.b === o.o.b ? 0.6 : 1) * (g.small ? TINY : 1) * ((u.tgt || o.tgt) && (g.time - (u.brawl || -9) < 1.5 || g.time - (o.brawl || -9) < 1.5) ? 1.3 : m && n ? 0.55 : 0.84); if (d >= R) return;
    const a = d ? wd(u.x, o.x) / d : Math.cos(u.id), b = d ? wd(u.z, o.z) / d : Math.sin(u.id), k = (R - d) * 0.25;
    if (m === n) { shove(o, a, b, k); shove(u, -a, -b, k * 0.5); } else if (m) shove(o, a - b * 0.6, b + a * 0.6, k * 2); else shove(u, -a - b * 0.6, -b + a * 0.6, k * 2); });
  for (const u of g.units) if (u.moving && !u.inB && !u.air && !(u.sq > g.time)) { const b = g.buildings[g.bmap[cell(u)] - 1]; if (!b || b.done <= 0.05 || u.o && (u.o.b === b || u.o.target === b) || u.tgt === b) continue; const ox = wd(b.x, u.x), oz = wd(b.z, u.z), q = Math.hypot(ox, oz) || 0.01; if (q < b.r + 0.1) shove(u, ox / q, oz / q, Math.min(b.r + 0.1 - q, dt * 4)); } // personne ne traverse un mur
  for (const u of g.units) if (u.st === 'idle' && !u.inB && !u.air) { const b = g.buildings[g.bmap[cell(u)] - 1]; if (b && b.done > 0.3) { const ox = wd(b.x, u.x), oz = wd(b.z, u.z), q = Math.hypot(ox, oz) || 0.01; if (q < b.r + 0.3) { const p = { x: wrap(u.x + ox / q * dt * 2.5), z: wrap(u.z + oz / q * dt * 2.5) }; if (g.walk[cell(p)]) { u.x = p.x; u.z = p.z; } } const e = door(b, 0.7), dx = wd(e.x, u.x), dz = wd(e.z, u.z), w = Math.hypot(dx, dz) || 0.01; if (w < 1.15) { const s = dx * Math.cos(b.rot) - dz * Math.sin(b.rot) > 0 ? 1 : -1; shove(u, Math.cos(b.rot) * s, -Math.sin(b.rot) * s, dt * 2); } } }
  for (let i = g.jobs.length - 1; i >= 0; i--) if (EFFECT[g.jobs[i].k](g, g.jobs[i], dt)) g.jobs.splice(i, 1);
  // Projectiles
  for (let i = g.shots.length - 1; i >= 0; i--) { const s = g.shots[i]; let end = false;
    if (s.kind === 'meteor') { s.y -= 20 * dt; if (s.y <= Math.max(0, heightAt(g, s.x, s.z))) { end = true; g.fx.push({ t: 'boom', x: s.x, z: s.z }); areaHurt(g, s.x, s.z, 2.2, 60, 95, s.t, 5); disc(s.x, s.z, 1.5, i => { if (g.H[i] > 0) { g.S[i] = 1; } }); g.texDirty = true; } }
    else { const T = s.target, ty = heightAt(g, T.x, T.z) + (T.y || 0) + 0.6, dx = wd(s.x, T.x), dz = wd(s.z, T.z), dy = ty - s.y, d = Math.hypot(dx, dz, dy), m = 13 * dt;
      if (d < m + 0.3 || T.hp <= 0) { end = true; g.fx.push({ t: 'burn', x: s.x, z: s.z }); if (T.hp > 0 && enemy(T.t, s.t)) { if (T.bld) { hurtB(g, T, s.dmg * 0.9, s.t); if (s.dmg && g.rand() < 0.2) burn(T, s.t); } else if (!(T.st === 'listen' && T.ear != null && !enemy(T.ear, s.t))) { g.fx.push({ t: 'sear', x: T.x, z: T.z }); hurt(g, T, s.dmg * (T.k === 'preacher' ? 1.9 : 1), s.t); shotAt(g, T, s); if (s.dmg && T.st !== 'drown') knock(g, T, s.fx ?? s.x, s.fz ?? s.z, 1.5); } } }
      else { s.x = wrap(s.x + dx / d * m); s.z = wrap(s.z + dz / d * m); s.y += dy / d * m; } }
    if (end) g.shots.splice(i, 1); }
  for (let i = g.tornados.length - 1; i >= 0; i--) { const t = g.tornados[i]; t.life -= dt; t.a += (g.rand() - 0.5) * 6 * dt; t.x = wrap(t.x + Math.cos(t.a) * 1.1 * dt); t.z = wrap(t.z + Math.sin(t.a) * 1.1 * dt);
    near(g, t.x, t.z, 2.4, u => { if (u.k !== 'wild' && !u.air) { hurt(g, u, 12, t.t, 1); const a = g.rand() * 7; fling(g, u, Math.cos(a) * 6, 9 + g.rand() * 4, Math.sin(a) * 6); } });
    for (const b of g.buildings) if (dist(b, t) < b.r + 1.6) { hurtB(g, b, 85 * dt, t.t); if (g.rand() < dt * 8) g.fx.push({ t: 'wood', x: b.x, z: b.z }); }
    for (const r of g.trees) if (r.size > 0 && dist(r, t) < 1.4) r.size = 0;
    if (t.life <= 0) g.tornados.splice(i, 1); }
  for (const o of g.omens) { o.left -= dt; if (o.left <= 0) CAST[o.spell](g, o.t, o.x, o.z, o.s); }
  if (g.omens.length) g.omens = g.omens.filter(o => o.left > 0);
  for (const T of g.totems) if (T.statue && !T.left) T.sink = (T.sink || 0) + dt / 3.5; // le savoir acquis, la statue s'enfonce
  if (g.totems.some(T => T.sink >= 1)) { for (const T of g.totems) if (T.sink >= 1) g.rings.push({ x: T.x, z: T.z }); g.totems = g.totems.filter(T => !(T.sink >= 1)); }
  for (const s of g.swarms) { s.life -= dt; let q = null, bd = 9; near(g, s.x, s.z, 9, (u, d) => { if (!foeOf(u, s.t)) return; if (d < bd) { bd = d; q = u; } if (d < SPELL.swarm.r) { hurt(g, u, 8 * dt, s.t, 1); if (u.k !== 'shaman' && !u.shield && !u.air && !u.inB && u.st !== 'listen' && !u.fleeing && g.rand() < dt * 1.5) { const a = g.rand() * 7, p = { x: u.x + Math.cos(a) * 6, z: u.z + Math.sin(a) * 6 }; if (g.walk[cell(p)]) set(u, 'move', { x: p.x, z: p.z, calm: 1 }); } } }); for (const b of g.buildings) if (enemy(b.t, s.t) && b.type !== 'circle' && dist(b, s) < SPELL.swarm.r + b.r) { hurtB(g, b, 12 * dt, s.t); if (b.inside.length && g.rand() < dt) { const u = b.inside[0]; leave(u); set(u, 'idle'); } } if (q) { const d = Math.max(0.1, bd); s.x = wrap(s.x + wd(s.x, q.x) / d * 1.7 * dt); s.z = wrap(s.z + wd(s.z, q.z) / d * 1.7 * dt); } }
  g.swarms = g.swarms.filter(s => s.life > 0);
  for (const a of g.angels) { a.life -= dt; a.cd -= dt; let q = a.tgt; if (!q || q.hp <= 0 || !foeOf(q, a.t) || q.inB || q.bld) { q = null; let bd = 40; for (const u of g.units) if (foeOf(u, a.t) && u.hp > 0 && !u.inB && !(u.inv > 0)) { const d = dist(a, u); if (d < bd) { bd = d; q = u; } } if (!q) { let bd = 40; for (const b of g.buildings) if (enemy(b.t, a.t) && b.type !== 'circle' && !b.razed) { const d = dist(a, b); if (d < bd) { bd = d; q = b; } } } a.tgt = q; }
    const h = q ? 1.8 : 7; a.y += clamp(Math.max(0, heightAt(g, a.x, a.z)) + h - a.y, -9 * dt, 6 * dt); if (q) { const dx = wd(a.x, q.x), dz = wd(a.z, q.z), d = Math.hypot(dx, dz) || 1; a.yaw = Math.atan2(dx, dz); const m = Math.min(d, 7 * dt); a.x = wrap(a.x + dx / d * m); a.z = wrap(a.z + dz / d * m); if (d < 1.2 && a.cd <= 0) { a.cd = 0.75; if (q.bld) hurtB(g, q, 90, a.t); else hurt(g, q, 170, a.t, 1); g.fx.push({ t: 'reap', x: q.x, z: q.z }); } } }
  g.angels = g.angels.filter(a => a.life > 0);
  if (g.riftEvery) riftStep(g, dt);
  if (g.meteors) { g.metT = (g.metT || g.meteors) - dt; if (g.metT <= 0) { g.metT = g.meteors * (0.6 + g.rand() * 0.8); for (let i = 0; i < 40; i++) { const p = { x: g.rand() * N, z: g.rand() * N }; if (g.walk[cell(p)] && !g.tribes.some(t => dist(t.base, p) < 14)) { for (let k = 0; k < 4; k++) meteor(g, -1, p.x + g.rand() * 6 - 3, p.z + g.rand() * 6 - 3); break; } } } }
  // Sources : la tribu seule autour la capte en 6 s et la garde ensuite, même en partant
  if ((g.sprT = (g.sprT || 0) - dt) <= 0) { g.sprT = 0.5; if (g.springs.length && g.springs.every(p => p.by === 0)) g.tribes[0].allSpr = true; for (const p of g.springs) { const c = {}; near(g, p.x, p.z, 4.5, u => { if (u.t !== WILD && !u.ghost && u.st !== 'listen') c[u.t] = (c[u.t] || 0) + 1; }); const l = Object.keys(c); if (p.by >= 0 && g.tribes[p.by].out) p.by = -1;
    if (l.length === 1 && +l[0] !== p.by) { if (p.claim !== +l[0]) { p.claim = +l[0]; p.hold = 0; } p.hold += 0.5 / 6; if (p.hold >= 1) { const old = p.by; p.by = p.claim; p.hold = 0; g.fx.push({ t: 'spring', x: p.x, z: p.z, tribe: p.by, old }); } } else p.hold = Math.max(0, p.hold - 0.08); } }
  // Totems : la tribu la plus nombreuse en prière reçoit un sort en cadeau
  for (const T of g.totems) if (T.left) {
    if (T.statue) { if (T.cool > 0) { T.cool -= dt; continue; } const P = prayer(g, T); if (!P.n) { if (!g.calm) T.prog = Math.max(0, T.prog - dt / P.secs / 4); continue; } T.by = 0; T.prog += P.pace * dt / P.secs; if (T.prog < 1) continue; // savoir : réservé au joueur
      T.left = 0; if (T.again) { T.left = 1; T.prog = 0; T.cool = T.again; } if (T.deed) { deed(g, T); continue; } const q = g.tribes[0]; for (const x of T.gifts) if (x.n) { q.spells[x.id].n = T.again ? Math.max(q.spells[x.id].n, Math.min(SPELL[x.id].max, q.spells[x.id].n + x.n)) : q.spells[x.id].n + x.n; (q.gifted = q.gifted || new Set()).add(x.id); } else if (x.b) { if (!q.builds.includes(x.id)) q.builds.push(x.id); } else { q.allow.add(x.id); q.spells[x.id].n = Math.max(1, q.spells[x.id].n); } g.fx.push({ t: 'learn', x: T.x, z: T.z, tribe: 0, gifts: T.gifts, vault: T.vault }); continue; }
    let t = -1, a = 0, b = 0; T.pray.forEach((n, i) => { if (n > a) { b = a; a = n; t = i; } else if (n > b) b = n; }); // totem : sort bonus, long rituel que toutes les tribus entendent
    if (t < 0 && g.race && T.gift === 'arma') { T.cry = null; T.prog = 0; continue; }
    if (t < 0 || a <= b) { if (t < 0 && T.prog > 0) { T.prog = Math.max(0, T.prog - dt / 90); if (!T.prog) T.cry = null; } continue; }
    if (g.race && T.gift === 'arma') {
      if (T.by !== t) { T.by = t; T.cry = null; } g.race[t] += prayer(g, T).pace * dt / prayer(g, T).secs * (t ? [0.6, 0.85, 1][g.level] : 1); T.prog = g.race[t]; if (T.cry == null) { T.cry = g.time; if (g.time > (T.loudT || 0)) { T.loudT = g.time + 45; g.fx.push({ t: 'rite', tribe: t, x: T.x, z: T.z, gift: T.gift }); } }
      if (g.race[t] >= 1 && g.winner == null) { T.left = 0; g.tribes[t].rites = (g.tribes[t].rites || 0) + 1; g.fx.push({ t: 'arma', x: T.x, z: T.z }); g.winner = t; if (t) g.lostBy = 'race'; else g.won = 'race'; } continue;
    }
    if (T.by !== t) { T.by = t; T.prog = 0; T.cry = null; }
    { const P = prayer(g, T); T.prog += P.pace * dt / P.secs * (g.calm ? 2 : 1); } if (T.cry == null && T.prog > 0.015) { T.cry = g.time; g.fx.push({ t: 'rite', tribe: t, x: T.x, z: T.z, gift: T.gift }); }
    if (T.prog >= 1) { T.prog = 0; T.left--; T.cry = null; g.tribes[t].rites = (g.tribes[t].rites || 0) + 1; g.tribes[t].spells[T.gift].n += T.n || 1; for (const u of g.units) if (u.t === t && u.st === 'pray' && u.o.t === T) set(u, 'idle'); g.fx.push({ t: 'totem', x: T.x, z: T.z, tribe: t, gift: T.gift }); } }
  // Sol
  g.lavaT += dt; if (g.lavaT > 0.1) { g.lavaT = 0; if (g.lavaOn) lavaStep(g); }
  g.navT += dt; if (g.navT > 0.25) { const e = g.navT; g.navT = 0; if (g.navDirty) updateNav(g); groundCheck(g); let ch = false; for (let i = 0; i < N * N; i++) { if (g.W[i] > 0) { g.W[i] = Math.max(0, g.W[i] - e); ch = ch || !g.W[i]; } if (g.S[i] > 0 && !g.L[i]) { g.S[i] = Math.max(0, g.S[i] - e * 0.012); ch = ch || g.rand() < 0.01; } } if (ch) g.texDirty = true; }
  // Arbres
  g.treeT += dt; if (g.treeT > 2.5) { g.treeT = 0; for (const t of g.trees) { if (t.size > 0 && t.size < 4 && !t.log) t.size = Math.min(4, t.size + REGROW * (g.dry ? g.dry.some(o => dist(o, t) < o.r) ? 1.5 : 0.25 : 1)); if (g.H[cell(t)] < 0.05 || g.L[cell(t)] > 0.1) t.size = 0; } if ((g.sapT = (g.sapT || 0) + 2.5 * (g.dry ? 0.5 : g.large ? 2.5 : 1)) >= SAPLING && !(g.sapT = 0) && g.trees.length < g.maxTrees && g.trees.length) { const p = g.trees[Math.floor(g.rand() * g.trees.length)], a = g.rand() * 7, q = { x: wrap(p.x + Math.cos(a) * 2), z: wrap(p.z + Math.sin(a) * 2) }; if (p.size > 1.5 && !p.log && g.H[cell(q)] > 0.5 && g.H[cell(q)] < 4.5 && !g.buildings.some(b => dist(b, q) < b.r + 1.5)) addTree(g, q.x, q.z, 0.4); } }
  g.trees = g.trees.filter(t => t.size > 0.2 || t.claims > 0 && t.size > 0);
  // Morts
  for (const b of g.buildings) if (b.hp <= 0 && b.razed && b.salvage > 0) { addTree(g, b.x, b.z, b.salvage); g.trees[g.trees.length - 1].log = true; b.salvage = 0; } // la moitié des bûches reste sur place, en tas
  for (const b of g.buildings) if (b.hp <= 0 && b.type === 'hut' && b.done >= 1 && !b.razed) { g.tribes[b.t].hutsLost = (g.tribes[b.t].hutsLost || 0) + 1; if (b.hitBy === 0 && b.t) g.tribes[b.t].grudgeAt = g.time; }
  for (const b of g.buildings) if (b.hp <= 0) { while (b.inside.length) { const u = b.inside[0]; leave(u); set(u, 'idle'); } g.fx.push({ t: 'fall', x: b.x, z: b.z, tribe: b.t }); }
  for (const v of g.vehicles) if (v.hp <= 0) { const y = v.y; for (const u of [...v.inside]) { u.inB = null; set(u, 'idle'); fling(g, u, g.rand() * 4 - 2, 3, g.rand() * 4 - 2); u.y = Math.max(u.y, y); u.air = true; } v.inside = []; g.fx.push({ t: 'fall', x: v.x, z: v.z, tribe: v.t }); }
  if (g.vehicles.some(v => v.hp <= 0)) g.vehicles = g.vehicles.filter(v => v.hp > 0);
  if (g.buildings.some(b => b.hp <= 0)) { g.buildings = g.buildings.filter(b => b.hp > 0); g.bVer++; }
  let dead = false;
  for (const u of g.units) if (u.hp <= 0) { dead = true; if (u.tree) { u.tree.claims--; u.tree = null; } leave(u); g.fx.push({ t: u.ghost !== 0 ? 'ghost' : 'die', x: u.x, z: u.z, tribe: u.t, k: u.k, yaw: u.yaw, y: u.y, wet: u.st === 'drown' }); if (u.ghost) { continue; } if (u.t < WILD) { const T = g.tribes[u.t]; T.lost++; if (u.st === 'drown') T.drowned = (T.drowned || 0) + 1; if (u.k === 'shaman') { T.shDead = (T.shDead || 0) + 1; if (u.lastBy === 0 && T.id) { T.grudgeAt = g.time; talk(g, T, 'dead'); } else if (!T.id && u.lastBy > 0 && u.lastBy < WILD) talk(g, g.tribes[u.lastBy], 'kill'); } if (u.lastBy != null && u.lastBy !== u.t) g.tribes[u.lastBy].kills++; if (u === T.shaman) { T.shaman = null; T.respawn = REBIRTH(g, T); g.fx.push({ t: 'shamandead', wait: T.respawn, tribe: u.t, by: u.lastBy, ui: 1 }); } } }
  if (dead) g.units = g.units.filter(u => u.hp > 0);
  if (g.mission && g.winner == null) missionStep(g, dt);
  chronicle(g, dt, seenFx);
}
function missionStep(g, dt) {
  const T = g.tribes[0], win = () => { g.winner = 0; g.won = g.mission; }, lose = why => { g.winner = 1; g.lostBy = why; };
  if (g.mission === 'captives') {
    for (const c of g.cages) if (!c.free) { let guard = 0, mine = 0; near(g, c.x, c.z, 8, (u, d) => { if (u.st === 'captive') return; if (u.t === 0) { if (d < 3.6) mine++; } else if (u.t !== WILD && u.st !== 'listen') guard++; }); c.guard = guard;
      c.prog = mine && !guard ? c.prog + dt / 2.5 : Math.max(0, c.prog - dt); if (c.prog >= 1) { c.free = true; for (const u of g.units) if (u.st === 'captive' && u.o.c === c) { set(u, 'idle'); u.stay = 30; } const k = ['lightning', 'hypno', 'volcano'][g.cages.filter(q => q.free).length - 1]; if (k) { T.spells[k].n += k === 'lightning' ? 2 : 1; (T.gifted = T.gifted || new Set()).add(k); hunt(g, c, g.cages.filter(q => q.free).length); } g.fx.push({ t: 'freed', x: c.x, z: c.z, tribe: 0, n: g.cages.filter(q => q.free).length, gift: k }); } }
    if (g.cages.every(c => c.free)) win(); else huntStep(g, dt);
  } else if (g.mission === 'siege') {
    if (g.time > 150) { g.bare = g.buildings.some(b => b.t === 0 && b.type === 'hut' && b.done >= 1 && !b.razed) ? 0 : (g.bare || 0) + dt; if (g.bare > 15) return lose('huts'); }
    if (g.time >= SIEGE) win();
  } else if (g.mission === 'flee') fleeStep(g, dt);
  else if (g.mission === 'solo') { if (T.shaman) T.fell = { x: T.shaman.x, z: T.shaman.z }; g.driftT = (g.driftT || 0) + dt; if (g.driftT > 6) { g.driftT = 0; const s = T.shaman; if (s && !s.inB && !s.air && s.st !== 'drown') { const C = g.comp[cell(s)]; if (C && !g.tribes.some(t => t.id && !t.out && g.comp[cell(t.base)] === C) && !g.vehicles.some(v => { const p = shore(g, v, 7); return p && g.comp[cell(p)] === C; })) floatBoat(g, 0, s.x, s.z); } } } // île conquise sans rien pour en repartir : une barque s'échoue
  else if (g.mission === 'tide') { const M = g.tide; if ((M.t += dt) < 2.5) return; M.t = 0;
    const goal = M.max * clamp((g.time - M.from) / (M.to - M.from), 0, 1), d = goal - M.now; if (d > 0) { M.now = goal; for (let i = 0; i < N * N; i++) g.H[i] -= d; for (const b of g.buildings) if (b.base != null) b.base -= d; g.springs = g.springs.filter(p => heightAt(g, p.x, p.z) > 0.05); for (const t of g.totems) if (t.left && heightAt(g, t.x, t.z) < 0.05) t.left = 0; touch(g); }
    if (g.time > M.to + 5) T.pop >= 15 ? win() : lose('tide'); }
}
/* Un enclos ouvert donne l'alerte : la rivale la plus proche lance une troupe sur la piste des évadés, plus nombreuse à chaque fois. Elle renonce après HUNT secondes. */
const HUNT = 70;
function hunt(g, c, n) {
  const T = g.tribes.filter(t => t.id && !t.out).sort((a, b) => dist(a.base, c) - dist(b.base, c))[0]; if (!T) return;
  const want = Math.max(1, n + [-1, 0, 2][g.level]), l = g.units.filter(u => u.t === T.id && u.hp > 0 && (u.k === 'warrior' || u.k === 'fire') && u.st === 'idle' && !u.post && !u.tgt && !u.inB).sort((a, b) => dist(a, T.base) - dist(b, T.base)).slice(0, want);
  for (let i = l.length; i < want; i++) l.push(addUnit(g, T.id, i % 3 === 2 ? 'fire' : 'warrior', T.base.x + Math.cos(i) * 3, T.base.z + Math.sin(i) * 3));
  for (const u of l) { u.raid = true; u.hunt = g.time + HUNT; } order(g, l, 'move', { x: c.x, z: c.z }); talk(g, T, 'hunt');
}
function huntStep(g, dt) { // toutes les trois secondes, les traqueuses repartent vers l'évadé le plus proche
  if ((g.huntT = (g.huntT || 0) + dt) < 3) return; g.huntT = 0; const prey = g.units.filter(u => u.t === 0 && u.hp > 0 && !u.inB && u.st !== 'captive' && !(u.inv > 0));
  for (const u of g.units) if (u.hunt) { if (u.t === 0 || g.time > u.hunt || !prey.length) { u.hunt = 0; u.raid = false; continue; } if (u.tgt || u.st === 'listen' || u.air) continue; const q = prey.reduce((a, b) => dist(b, u) < dist(a, u) ? b : a); if (u.st !== 'move' || !u.o || dist(u.o, q) > 6) order(g, [u], 'move', { x: q.x, z: q.z }); }
}
/* L'île condamnée se ronge par les bords ; dès qu'une partie de la tribu a pris pied ailleurs, son rond de sorcières y repousse */
function fleeStep(g, dt) {
  const F = g.flee, T = g.tribes[0]; if ((F.t += dt) < 1) return; F.t = 0;
  if (g.time > F.from && !F.done) { const k = clamp((g.time - F.from) / (F.to - F.from), 0, 1), R = F.r * (1 - k * 0.9); disc(F.x, F.z, F.r, (i, d) => { if ((d > R || k >= 1) && g.H[i] > -1.7) g.H[i] -= k >= 1 ? 0.5 : 0.28; }); touch(g); if (g.time > F.to + 12) F.done = true; if (g.rand() < 0.5) { const a = g.rand() * 7; g.fx.push({ t: 'dust', x: F.x + Math.cos(a) * R, z: F.z + Math.sin(a) * R }); } }
  if (!F.home) { const l = g.units.filter(u => u.t === 0 && u.hp > 0 && !u.inB && !u.air && u.st !== 'drown' && dist(u, F) > F.r + 3 && g.walk[cell(u)]); if (l.length >= 4 || g.time > F.to && l.length) {
    const c = g.comp[cell(l[0])], p = freeSpot(g, l[0].x, l[0].z, [], c); let best = null, bs = 1e9; disc(p.x, p.z, 12, (i, d) => { if (!g.walk[i] || g.comp[i] !== c || g.H[i] < 0.9 || g.totems.some(t => dist(t, { x: i & MK, z: i >> SH }) < 6) || g.springs.some(t => dist(t, { x: i & MK, z: i >> SH }) < 6)) return; const q = d - g.H[i]; if (q < bs) { bs = q; best = { x: i & MK, z: i >> SH }; } }); const to = best || p;
    F.home = true; level(g, to.x, to.z, 4, Math.max(1.4, heightAt(g, to.x, to.z)), 1, 4); g.trees = g.trees.filter(t => dist(t, to) > 3); T.circle.x = T.base.x = to.x; T.circle.z = T.base.z = to.z; g.bVer++; touch(g); g.fx.push({ t: 'rooted', x: to.x, z: to.z, tribe: 0 }, { t: 'convert', x: to.x, z: to.z }); } }
}
const SIEGE = 720, drowns = (g, p) => g.tide && heightAt(g, p.x, p.z) < g.tide.max - g.tide.now + 0.25; // cet endroit sera-t-il sous l'eau à la fin ?
/* Bilan de partie : une mesure toutes les cinq secondes, et les moments qui ont compté */
const TELL = new Set(['freed', 'learn', 'outpost', 'totem', 'rite', 'shamandead', 'out', 'last', 'surrender', 'spring']);
const FIGHT = new Set(['warrior', 'fire', 'preacher']);
function chronicle(g, dt, from) {
  const H = g.hist || (g.hist = { every: 5, next: 0, pop: g.tribes.map(() => []), army: g.tribes.map(() => []), mana: g.tribes.map(() => []), marks: [], full: 0, waste: 0, idle: 0, inHut: 0, faith: 0 }), t = g.tribes[g.me || 0];
  for (let i = from; i < g.fx.length; i++) { const e = g.fx[i]; if (TELL.has(e.t) && H.marks.length < 400) H.marks.push({ at: Math.round(g.time), t: e.t, tribe: e.tribe, by: e.by, old: e.old, to: e.to, gift: e.gift || (e.gifts ? e.gifts.map(q => q.id).join('+') : undefined) }); }
  if (!t.out && g.time > 30) { if (t.room < g.popmax && t.pop >= t.room) H.full += dt; if (t.idleMana && t.allow.size > 2) H.waste += dt; }
  if (!t.out && t.load) { const L = H.load || (H.load = {}); H.loadT = (H.loadT || 0) + dt; for (const k of t.load) L[k] = (L[k] || 0) + dt; }
  if (g.time < H.next) return; H.next = g.time + H.every; const pop = g.tribes.map(() => 0), army = g.tribes.map(() => 0);
  for (const u of g.units) if (u.t < WILD && u.hp > 0 && !u.ghost && u.k !== 'shaman') { pop[u.t]++; if (u.k !== 'brave') army[u.t]++; else if (u.t === (g.me || 0)) { H.faith++; if (u.st === 'in') H.inHut++; else if (u.st === 'idle') H.idle++; } }
  const home = g.buildings.filter(b => b.t === (g.me || 0) && !b.razed), n = t.out || !home.length ? 0 : g.units.reduce((k, u) => k + (u.hp > 0 && !u.ghost && u.st !== 'captive' && u.t < WILD && FIGHT.has(u.k) && enemy(u.t, t.id) && home.some(b => dist(b, u) < 13) ? 1 : 0), 0), R = H.raids || (H.raids = []), last = R[R.length - 1]; // un assaut : trois combattants ennemis ou plus près d'un bâtiment ; moins de 20 s d'accalmie, c'est le même
  if (n >= 3) { if (last && g.time - last.end <= 20) { last.end = Math.round(g.time); last.n = Math.max(last.n, n); } else if (R.length < 60) R.push({ at: Math.round(g.time), end: Math.round(g.time), n }); }
  g.tribes.forEach((q, i) => { H.pop[i].push(pop[i]); H.army[i].push(army[i]); H.mana[i].push(q.out ? 0 : Math.round(q.income)); });
}


root.Sim = { baseRoom, prayer, PRIEST, BONUS, DEEDS, RIFT, act, refOf, canCast, print, loads, FAITH, GAP, stop, enemy, preachR, FOG, fits, sight, look, SIEGE, drowns, birthRate, PREACH, field, reachable, roads, ramp, TOWER, STEEP, passes, crowded, manned, pending, ORDER, RARE, LEARN, mapOf, PLAN, SPRING, inLand, landR, knownAt, lessons, save, load, STYLE, WILD, KIND, BUILD, SPELL, VEH, HUT, MAPS, UNLOCK, HEAVY, mayUse, known, ALLB, ALLS, POPMAX, wrap, wd, dist, heightAt, clamp, terrain, newGame, step, order, place, canPlace, castOrder, castRange, housing, pop, leave, near, sendVehicle, unload, pileNeed, vehiclesOf, door };
})(typeof window !== 'undefined' ? window : globalThis);
