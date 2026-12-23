/* Sporée : règles du jeu, sans aucun affichage.
   Le monde est une grille N x N dont les bords se rejoignent (un tore).
   Tout l'état est dans l'objet g ; step(g, dt) le fait avancer. */
(function (root) {
'use strict';
const WILD = 9;
/* Taille du monde : 128 ou 256 cases de côté (toujours une puissance de deux) */
let N = 128, HALF = 64, SH = 7, MK = 127, BK = 31;
function setSize(n) { N = n; HALF = n / 2; SH = Math.log2(n); MK = n - 1; BK = (n >> 2) - 1; }

/* ---------- Réglages d'équilibrage ---------- */
const KIND = {
  brave:    { nom: 'Fidèle',    hp: 50,  dmg: 6,  spd: 3.2, reach: 1.0 },
  warrior:  { nom: 'Guerrier',  hp: 140, dmg: 17, spd: 3.2, reach: 1.0 },
  fire:     { nom: 'Cracheur',  hp: 70,  dmg: 13, spd: 3.1, reach: 8 },
  preacher: { nom: 'Prêcheur',  hp: 80,  dmg: 7,  spd: 3.0, reach: 1.0 },
  spy:      { nom: 'Espion',    hp: 60,  dmg: 9,  spd: 3.6, reach: 1.0 },
  shaman:   { nom: 'Chamane',   hp: 190, dmg: 14, spd: 3.8, reach: 1.0 },
  wild:     { nom: 'Sauvage',   hp: 40,  dmg: 0,  spd: 1.4, reach: 1.0 }
};
const BUILD = { // quantités de bois de l'original pour les huttes et les engins
  circle:  { nom: 'Rond de sorcières', r: 2.2, wood: 0, hp: 9999 },
  hut:     { nom: 'Hutte',          r: 1.7, wood: 3, hp: 260 },
  tower:   { nom: 'Tour de guet',   r: 1.1, wood: 3, hp: 220 },
  war:     { nom: 'Camp guerrier',  r: 2.2, wood: 6, hp: 420, trains: 'warrior',  mana: 22 },
  fire:    { nom: 'Fosse à feu',    r: 2.2, wood: 6, hp: 420, trains: 'fire',     mana: 32 },
  temple:  { nom: 'Temple',         r: 2.2, wood: 6, hp: 420, trains: 'preacher', mana: 34 },
  spy:     { nom: 'Repaire',        r: 2.0, wood: 6, hp: 380, trains: 'spy',      mana: 28 },
  port:    { nom: 'Chantier naval', r: 2.0, wood: 5, hp: 360, makes: 'boat',    vwood: 4 },
  hangar:  { nom: 'Atelier à ballons', r: 2.1, wood: 8, hp: 360, makes: 'balloon', vwood: 3 }
};
const VEH = { boat: { nom: 'Barque', cap: 5, spd: 5.2, hp: 240 }, balloon: { nom: 'Ballon', cap: 3, spd: 4.6, hp: 150 } };
const HUT = { cap: [0, 3, 4, 5], room: [0, 3, 6, 9], birth: [0, 46, 32, 23], nom: ['', 'Petite hutte', 'Hutte moyenne', 'Grande hutte'] };
const SPELL = {
  blast:     { nom: 'Souffle',       cost: 26,  max: 4, range: 9,  r: 3.4 },
  convert:   { nom: 'Conversion',    cost: 26,  max: 4, range: 9,  r: 4.5 },
  lightning: { nom: 'Éclair',        cost: 110,  max: 4, range: 12, r: 1.6 },
  swarm:     { nom: 'Essaim',        cost: 60,  max: 4, range: 12, r: 2.8 },
  invis:     { nom: 'Invisibilité',  cost: 95,  max: 3, range: 10, r: 4 },
  shield:    { nom: 'Bouclier',      cost: 115,  max: 3, range: 10, r: 4 },
  bridge:    { nom: 'Pont de terre', cost: 120,  max: 4, range: 15, r: 2 },
  tornado:   { nom: 'Tornade',       cost: 190,  max: 3, range: 12, r: 2.5 },
  swamp:     { nom: 'Marécage',      cost: 190,  max: 3, range: 11, r: 3 },
  flatten:   { nom: 'Aplanir',       cost: 140,  max: 3, range: 11, r: 5.5 },
  quake:     { nom: 'Séisme',        cost: 270, max: 2, range: 13, r: 6 },
  hypno:     { nom: 'Hypnose',       cost: 280, max: 2, range: 11, r: 3.6 },
  ghost:     { nom: 'Armée fantôme', cost: 80,  max: 3, range: 11, r: 2 },
  teleport:  { nom: 'Téléportation', cost: 220,  max: 2, range: 45, r: 2.6 },
  rage:      { nom: 'Rage',          cost: 180,  max: 3, range: 10, r: 4 },
  erosion:   { nom: 'Érosion',       cost: 340, max: 2, range: 13, r: 6 },
  firestorm: { nom: 'Pluie de feu',  cost: 420, max: 2, range: 14, r: 7 },
  angel:     { nom: 'Ange de la mort', cost: 600, max: 1, range: 14, r: 2 },
  volcano:   { nom: 'Volcan',        cost: 650, max: 1, range: 13, r: 7 },
  arma:      { nom: 'Armageddon',    cost: 1000, max: 1, range: 16, r: 9 }
};
const POPMAX = 100, ALLB = Object.keys(BUILD).filter(k => k !== 'circle'), ALLS = Object.keys(SPELL);

/* ---------- Planètes ----------
   isles [x, z, rayon] · paths [ax, az, bx, bz, largeur] · lakes [x, z, rayon] · peaks [x, z, rayon, hauteur]
   starts : la première place est celle du joueur · totems [x, z, sort offert, nombre de fois] */
const ring = (n, r, f) => [...Array(n)].map((_, i) => f(64 + Math.cos(i / n * 6.2832) * r, 64 + Math.sin(i / n * 6.2832) * r, i));
const MAPS = [
  { nom: 'La Clairière', foes: [1], biome: 'prairie', seed: 11, tree: 1, isles: [[42, 64, 25], [82, 64, 25]], peaks: [[62, 48, 9, 2.6]], lakes: [[62, 80, 5]], starts: [[34, 64], [92, 64]], totems: [], packs: [[62, 62, 8]], txt: 'Une seule île, une seule rivale. Idéale pour prendre la main.' },
  { nom: 'Les Deux Isthmes', foes: [2], biome: 'prairie', seed: 7, tree: 1, isles: [[34, 34, 21], [94, 94, 21], [94, 34, 15], [34, 94, 15]], paths: [[34, 34, 94, 34, 4.6], [94, 94, 94, 34, 4.6]], starts: [[34, 34], [94, 94]], totems: [[94, 34, 'firestorm', 3]], packs: [[34, 94, 9], [39, 89, 8], [28, 97, 8], [89, 30, 5], [98, 39, 5]], txt: 'Deux langues de terre mènent au totem. Une île sauvage attend qui saura la rejoindre.' },
  { nom: 'L’Archipel', foes: [3], biome: 'tropique', seed: 23, tree: 1.1, isles: [[30, 30, 20], [98, 98, 20], [64, 64, 13], [98, 30, 14], [30, 98, 14], [64, 18, 7], [64, 110, 7]], starts: [[30, 30], [98, 98]], totems: [[64, 64, 'volcano', 2]], packs: [[98, 30, 9], [94, 34, 7], [30, 98, 9], [34, 94, 7], [64, 68, 5]], txt: 'Rien que des îles. Ponts de terre et barques décident de la partie.' },
  { nom: 'Les Dunes', foes: [1, 2], biome: 'desert', seed: 31, tree: 0.55, isles: [[64, 64, 47]], lakes: [[64, 62, 9], [42, 84, 5], [86, 40, 5]], peaks: [[48, 48, 8, 2.4], [82, 80, 9, 2.6]], starts: [[32, 44], [98, 54], [56, 98]], totems: [[64, 78, 'angel', 1]], packs: [[50, 62, 7], [78, 64, 7], [66, 44, 6]], txt: 'Un vaste continent aride, peu d’arbres. Le bois vaut de l’or.' },
  { nom: 'Le Croissant de givre', foes: [3, 1], biome: 'neige', seed: 44, tree: 1.2, isles: [[27, 64, 20], [40, 36, 17], [68, 24, 19], [40, 92, 17], [70, 106, 19], [82, 64, 10]], peaks: [[34, 46, 9, 3.4], [34, 82, 9, 3.4]], starts: [[26, 64], [76, 23], [78, 106]], totems: [[82, 64, 'erosion', 2]], packs: [[44, 34, 7], [44, 94, 7], [82, 60, 5]], txt: 'Les cols enneigés allongent la portée des sorts. Tiens les hauteurs.' },
  { nom: 'La Tourbière', foes: [2, 3], biome: 'automne', seed: 58, tree: 1.3, isles: [[64, 64, 50]], lakes: [[64, 64, 7], [46, 50, 5], [82, 52, 5], [50, 78, 5], [80, 80, 6], [64, 36, 5], [40, 66, 4], [90, 66, 4], [66, 94, 4]], starts: [[34, 32], [98, 36], [64, 106]], totems: [[64, 50, 'swamp', 3]], packs: [[56, 62, 7], [72, 68, 7], [66, 82, 5], [48, 40, 5]], txt: 'Entre les mares, les passages sont étroits. Parfait pour les pièges.' },
  { nom: 'La Caldeira', foes: [1, 2, 3], biome: 'volcan', seed: 63, tree: 0.8, meteors: 38, isles: [...ring(8, 41, (x, z) => [x, z, 16]), [64, 64, 14]], paths: [[64, 64, 100, 64, 3.6], [64, 64, 28, 64, 3.6]], peaks: [[64, 64, 10, 3]], starts: [[64, 22], [105, 72], [64, 106], [23, 72]], totems: [[64, 64, 'volcano', 3]], packs: [[90, 34, 7], [36, 34, 7], [90, 94, 6], [36, 94, 6]], txt: 'Un anneau de cendres sous une pluie de météores. Au centre, le totem du volcan.' },
  { nom: 'Le Grand Rond', foes: [1, 2, 3], biome: 'crepuscule', seed: 77, tree: 1, isles: [[32, 32, 22], [96, 32, 22], [96, 96, 22], [32, 96, 22], [64, 64, 12]], paths: [[32, 32, 96, 32, 4.2], [96, 32, 96, 96, 4.2], [96, 96, 32, 96, 4.2], [32, 96, 32, 32, 4.2], [64, 64, 32, 32, 3.2]], starts: [[32, 32], [96, 32], [96, 96], [32, 96]], totems: [[64, 64, 'arma', 1]], packs: [[62, 60, 6], [40, 38, 5], [88, 40, 5], [88, 88, 5], [40, 88, 5]], txt: 'Quatre continents, toutes les magies. La dernière tribu debout hérite du monde.' }
];
MAPS.push(
  { nom: 'Le Continent', size: 256, foes: [1, 2, 3], biome: 'prairie', seed: 91, tree: 2.6, isles: [[128, 128, 90]], lakes: [[128, 100, 12], [92, 140, 9], [166, 134, 10], [128, 164, 9], [100, 82, 7], [158, 178, 7]], peaks: [[98, 112, 14, 3], [160, 100, 14, 3], [140, 146, 13, 2.8], [106, 176, 12, 2.6]], starts: [[66, 76], [190, 76], [186, 186], [68, 182]], totems: [[128, 128, 'firestorm', 3], [128, 62, 'erosion', 2], [128, 196, 'angel', 1]], packs: [[104, 66, 8], [152, 70, 8], [200, 128, 9], [54, 128, 9], [104, 200, 8], [150, 196, 8], [118, 122, 7], [142, 116, 7]], txt: 'Un continent immense. L’espace pour bâtir loin, s’étendre de tour en tour et manœuvrer.' },
  { nom: 'Les Mille Îles', size: 256, foes: [3, 1, 2], biome: 'tropique', seed: 97, tree: 2.2, isles: [[58, 58, 27], [198, 58, 27], [198, 198, 27], [58, 198, 27], [128, 128, 24], [128, 48, 17], [208, 128, 17], [128, 208, 17], [48, 128, 17], [96, 96, 11], [160, 96, 11], [160, 160, 11], [96, 160, 11], [92, 58, 8], [164, 58, 8], [198, 94, 8], [198, 164, 8], [164, 198, 8], [92, 198, 8], [58, 164, 8], [58, 94, 8]], starts: [[58, 58], [198, 58], [198, 198], [58, 198]], totems: [[128, 128, 'volcano', 2]], packs: [[128, 48, 9], [208, 128, 9], [128, 208, 9], [48, 128, 9], [96, 96, 6], [160, 96, 6], [160, 160, 6], [96, 160, 6], [120, 136, 8]], txt: 'Vingt et une îles sur une mer immense. Ponts, barques et ballons deviennent indispensables.' }
);
/* ---------- Plan de chaque niveau ----------
   k : échelle (1 = monde de 128 cases, au-delà = monde de 256) · steps : statues, de la plus sûre à la plus risquée ; vs = disputée
   springs : sources de mana à tenir · groves : bosquets riches en bois · aims : buts de chaque rivale, dans l'ordre de foes
   Buts : rush attaque tôt · spring tient les sources · turtle se fortifie puis frappe fort · expand s'étend par des tours
          raid harcèle les huttes · hunt traque ta chamane · feud s'en prend d'abord aux autres rivales */
const PLAN = [
  { k: 1, time: '8 à 10 min', steps: [[44, 54], [62, 66]], springs: [], groves: [[26, 78]], aims: [['turtle']], but: 'Apprends à grandir : une statue sûre, puis une autre au milieu de l’île, qu’il faut aller chercher.' },
  { k: 1, time: '10 à 12 min', steps: [[46, 26], [24, 46], [86, 38]], springs: [[62, 34]], groves: [[34, 94]], aims: [['spring']], but: 'Tiens la source de l’isthme : elle nourrit tes sorts et bloque le passage.' },
  { k: 1.25, time: '12 à 15 min', steps: [[22, 40], [42, 24], [64, 20]], springs: [[98, 30], [30, 98]], groves: [[98, 36], [36, 98]], aims: [['raid', 'spring']], but: 'Apprends le port chez toi, puis prends la mer : le Pont de terre s’enseigne sur un îlot.' },
  { k: 1.4, time: '15 min', steps: [[22, 54], [48, 34], [66, 52, 1]], springs: [[44, 76], [80, 64]], groves: [[30, 64], [90, 78]], aims: [['rush'], ['expand', 'spring']], but: 'Le bois est rare : avance de bosquet en bosquet avant que les Girolles n’occupent les oasis.' },
  { k: 1.4, time: '15 à 18 min', steps: [[24, 52], [36, 92], [80, 60]], springs: [[46, 28], [48, 98]], groves: [[30, 76]], aims: [['raid', 'feud'], ['rush', 'feud']], but: 'Tes rivales se détestent. Profite de leur guerre pour rejoindre l’îlot central en ballon.' },
  { k: 1.5, time: '18 min', steps: [[24, 44], [72, 62, 1]], springs: [[50, 48], [84, 62], [50, 88]], groves: [[30, 60], [84, 86]], aims: [['turtle', 'spring'], ['hunt']], but: 'Trois sources entre les mares, et des Cortinaires qui traquent ta chamane. Ne la laisse pas seule.' },
  { k: 1.45, time: '20 min', steps: [[52, 26], [64, 54, 1]], springs: [[94, 36], [34, 36], [94, 94], [34, 94]], groves: [[84, 28]], aims: [['rush'], ['turtle'], ['hunt', 'spring']], but: 'Une source sépare chaque tribu de sa voisine. Au cœur du cratère, la statue du Volcan.' },
  { k: 1.6, time: '20 à 25 min', steps: [[24, 38], [58, 58, 1]], springs: [[64, 32], [96, 64], [64, 96], [32, 64]], groves: [[36, 24], [92, 100]], aims: [['rush', 'feud'], ['expand'], ['hunt', 'spring']], but: 'Quatre tribus, quatre passages, une source sur chacun. L’Armageddon attend au centre.' },
  { time: '25 min et plus', springs: [[128, 90], [90, 128], [168, 128], [128, 172]], groves: [[84, 98], [176, 98], [172, 160], [88, 164]], aims: [['rush'], ['expand', 'spring'], ['raid', 'spring']], but: 'Étends-toi de tour en tour et tiens les quatre sources du cœur.' },
  { time: '25 min et plus', springs: [[128, 48], [208, 128], [128, 208], [48, 128]], groves: [[96, 96], [160, 160]], aims: [['raid', 'spring'], ['rush'], ['expand', 'spring']], but: 'Chaque île médiane abrite une source. Qui tient la mer tient le mana.' }
];
const big = new Map();
function mapOf(i) {
  const P = PLAN[i], M = Object.assign({}, MAPS[i], P), K = P.k; if (!K || K === 1) return M; if (big.has(i)) return big.get(i);
  const c = v => Math.round(128 + (v - 64) * K), B = Object.assign({}, M, { size: 256, tree: M.tree * K * K, isles: M.isles.map(([x, z, r]) => [c(x), c(z), r * K]), paths: (M.paths || []).map(([a, b, d, e, w]) => [c(a), c(b), c(d), c(e), w * (1 + (K - 1) * 0.5)]), lakes: (M.lakes || []).map(([x, z, r]) => [c(x), c(z), r * (1 + (K - 1) * 0.8)]), peaks: (M.peaks || []).map(([x, z, r, h]) => [c(x), c(z), r * K, h * 1.1]), starts: M.starts.map(([x, z]) => [c(x), c(z)]), totems: M.totems.map(([x, z, ...q]) => [c(x), c(z), ...q]), packs: M.packs.flatMap(([x, z, n]) => [[c(x), c(z), n], [c(x) + 9, c(z) - 6, 5]]), steps: P.steps.map(([x, z, q]) => [c(x), c(z), q]), springs: P.springs.map(([x, z]) => [c(x), c(z)]), groves: P.groves.map(([x, z]) => [c(x), c(z)]) });
  big.set(i, B); return B;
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
/* Campagne : chaque planète ouvre de nouveaux sorts et bâtiments, qui restent acquis ensuite. */
const UNLOCK = [
  { s: ['blast', 'convert', 'lightning'], b: ['hut', 'war'] },
  { s: ['swarm', 'flatten', 'tornado'], b: ['fire', 'tower'] },
  { s: ['bridge', 'invis', 'ghost'], b: ['temple', 'port'] },
  { s: ['shield', 'swamp', 'hypno'], b: ['spy'] },
  { s: ['quake', 'teleport'], b: ['hangar'] },
  { s: ['erosion', 'rage'], b: [] },
  { s: ['firestorm', 'volcano'], b: [] },
  { s: ['angel', 'arma'], b: [] }
];
/* Ce que le joueur sait en arrivant sur la planète i ; le reste s'apprend en priant devant les statues. */
const START = { s: ['blast', 'convert'], b: ['hut'] };
const knownAt = i => i ? { s: UNLOCK.slice(0, i).flatMap(u => u.s), b: UNLOCK.slice(0, i).flatMap(u => u.b) } : START;
const lessons = i => { const k = knownAt(i), l = [...UNLOCK[i].b.filter(b => !k.b.includes(b)).map(id => ({ id, b: true })), ...UNLOCK[i].s.filter(s => !k.s.includes(s)).map(id => ({ id }))], n = Math.min(3, l.length), out = [...Array(n)].map(() => []); l.forEach((x, j) => out[j % n].push(x)); return out; };
const known = (i, k) => UNLOCK.slice(0, i + 1).flatMap(u => u[k]);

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

function terrain(map, seed) {
  const M = mapOf(map), was = N; setSize(M.size || 128); const out = shape(M, seed); out.N = N; setSize(was); return out;
}
function shape(M, seed) {
  const R = rng(seed || M.seed), n1 = noiseLayer(R, 8), n2 = noiseLayer(R, 20), n3 = noiseLayer(R, 44), H = new Float32Array(N * N);
  const seg = (x, z, [ax, az, bx, bz]) => { const dx = wd(ax, bx), dz = wd(az, bz), px = wd(ax, x), pz = wd(az, z), t = clamp((px * dx + pz * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - dx * t, pz - dz * t); };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const p = { x, z }, w = n1(x, z) * 5 + n2(x, z) * 2.5, w2 = n2(x, z) * 3; let f = -9;
    for (const [cx, cz, r] of M.isles) f = Math.max(f, (r - dist(p, { x: cx, z: cz }) + w) / 7);
    for (const s of M.paths || []) f = Math.max(f, (s[4] - seg(x + w2 * 0.6, z + w2 * 0.6, s)) / 7);
    for (const [cx, cz, r] of M.lakes || []) f = Math.min(f, (dist(p, { x: cx, z: cz }) - r + w * 0.4) / 5);
    let h = f > 0 ? 2.6 * smooth(f / 1.3) + 0.12 : Math.max(-3, f * 3.2);
    if (f > 0.7) h += smooth((f - 0.7) / 1.2) * (Math.max(0, n2(x, z)) * 4.2 + n3(x, z) * 0.5);
    if (f > 0) for (const [cx, cz, r, a] of M.peaks || []) h += a * smooth(1 - dist(p, { x: cx, z: cz }) / r);
    H[I(x, z)] = h;
  }
  return { H, R, n2 };
}
function newGame(opts) {
  opts = Object.assign({ map: 1, level: 1, foes: 9, spells: ALLS, builds: ALLB, ease: 0, learn: -1 }, opts);
  const M = mapOf(opts.map); setSize(M.size || 128); const who = [0, ...(opts.who || M.foes)], { H, R, n2 } = shape(M, opts.seed), nt = Math.min(M.starts.length, who.length, 1 + opts.foes);
  const g = {
    N, large: !!M.size, popmax: M.size ? 130 : 100, map: opts.map, biome: M.biome, meteors: M.meteors || 0, level: opts.level, demo: !!opts.demo, rand: R, time: 0, nextId: 1, H,
    L: new Float32Array(N * N), S: new Float32Array(N * N), W: new Float32Array(N * N), walk: new Uint8Array(N * N), sail: new Uint8Array(N * N), comp: new Int16Array(N * N),
    navVer: 0, bVer: 0, bmap: new Int16Array(N * N), navDirty: true, navT: 0, texDirty: true, fields: new Map(), units: [], buildings: [], vehicles: [], trees: [], shots: [], tornados: [], swarms: [], angels: [], jobs: [], omens: [], rings: [], fx: [], buckets: [],
    lavaT: 0, lavaOn: 0, treeT: 0, winner: null, totems: [], springs: [], alertT: -99, builds: opts.builds,
    tribes: M.starts.slice(0, nt).map(([x, z], i) => ({
      id: i, who: who[i], aims: i ? M.aims[Math.min(M.aims.length - 1, opts.who ? (M.foes.indexOf(who[i]) >= 0 ? M.foes.indexOf(who[i]) : i - 1) : i - 1)] : [], builds: i ? [...new Set([...opts.builds, ...STYLE[who[i]].extra])] : opts.learn < 0 ? [...opts.builds] : [...knownAt(opts.learn).b], ai: i > 0 || !!opts.demo, base: { x, z }, mult: i ? [0.65, 1, 1.25][opts.level] * (1 - opts.ease * 0.25) * STYLE[who[i]].mana : 1, allow: new Set(i || opts.learn < 0 ? opts.spells : knownAt(opts.learn).s),
      income: 0, shaman: null, respawn: 0, out: false, lost: 0, kills: 0, converted: 0, built: 0, casts: 0, pop: 0, room: 10,
      spells: Object.fromEntries(ALLS.map(k => [k, { n: 0, m: 0, on: true }])),
      brain: { t: 0, nextB: 0, wave: 0, attackAt: [480, 330, 180][opts.level] * STYLE[who[i]].first + opts.ease * 120 + (i > 1 ? (i - 1) * 70 : 0), attacking: false, army: STYLE[who[i]].army + (opts.level > 1 ? 1 : 0), foe: 0 }
    }))
  };
  for (const t of g.tribes) { t.spells.convert.n = 3; t.spells.blast.n = 2; }
  for (const t of g.tribes) level(g, t.base.x, t.base.z, 8, 2.2, 1, 7);
  for (const [x, z, gift, left] of M.totems) { level(g, x, z, 3.5, Math.max(1.6, heightAt(g, x, z)), 1, 4); g.totems.push({ x, z, gift, left, prog: 0, r: 1.4, by: -1, pray: [] }); }
  for (const t of g.tribes) { const B = t.brain, a = t.aims; if (a.includes('rush')) { B.attackAt *= 0.88; B.army -= 1; } if (a.includes('turtle')) { B.attackAt *= 1.3; B.army += 4; } if (g.N > 128) B.attackAt += 30; }
  updateNav(g);
  /* points d'intérêt : posés sur la terre praticable la plus proche de l'endroit prévu */
  const snap = (x, z, free = 6) => { let best = null, bd = 1e9; disc(x, z, 16, (i, d) => { const p = { x: i & MK, z: i >> SH }; if (d < bd && g.walk[i] && H[i] > 0.6 && H[i] < 5.5 && ![...g.totems, ...g.springs].some(t => dist(t, p) < free) && !g.tribes.some(t => dist(t.base, p) < 11)) { bd = d; best = p; } }); return best; };
  for (const [x, z] of M.springs) { const p = snap(x, z); if (p) { level(g, p.x, p.z, 2.6, Math.max(0.9, heightAt(g, p.x, p.z)), 1, 3); g.springs.push({ x: p.x, z: p.z, r: 1.6, by: -1, hold: 0, claim: -1 }); } }
  if (opts.learn >= 0) lessons(opts.learn).forEach((gifts, k) => { // une étape = une statue, placée à la main dans PLAN
    const [x, z, vs] = M.steps[k] || M.steps[M.steps.length - 1], p = snap(x, z, 5); if (!p) { for (const q of gifts) q.b ? g.tribes[0].builds.push(q.id) : g.tribes[0].allow.add(q.id); return; }
    level(g, p.x, p.z, 3, heightAt(g, p.x, p.z), 1, 3); g.totems.push({ x: p.x, z: p.z, gifts, left: 1, prog: 0, r: 1.4, by: -1, pray: [], statue: true, disputed: !!vs });
  });
  updateNav(g);
  const nTree = Math.round(250 * M.tree);
  for (let i = 0; i < 2600 * M.tree + 1500 && g.trees.length < nTree; i++) {
    const x = R() * N, z = R() * N, h = heightAt(g, x, z);
    if (h < 0.6 || h > 5 || n2(x + 40, z) < -0.05 && R() < 0.8) continue;
    if (g.tribes.some(t => dist(t.base, { x, z }) < 8) || [...g.totems, ...g.springs].some(t => dist(t, { x, z }) < 4)) continue;
    addTree(g, x, z, 1 + R() * 3);
  }
  for (const [x, z] of M.groves) for (let i = 0; i < 26; i++) { const a = R() * 7, d = Math.sqrt(R()) * 5.5, p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; if (heightAt(g, p.x, p.z) > 0.5 && g.walk[cell(p)] && ![...g.totems, ...g.springs].some(t => dist(t, p) < 3)) addTree(g, p.x, p.z, 4 + R() * 3); } // bosquets anciens : deux fois plus de bois par arbre
  g.maxTrees = g.trees.length + 10;
  for (const t of g.tribes) for (let i = 0, k = 0; i < 200 && k < 14; i++) { const a = R() * 7, r = 8.5 + R() * 6, x = t.base.x + Math.cos(a) * r, z = t.base.z + Math.sin(a) * r, h = heightAt(g, x, z); if (h > 0.6 && h < 4.5) { addTree(g, x, z, 3 + R()); k++; } } // du bois garanti près de chaque base
  for (const t of g.tribes) {
    const c = addBuilding(g, t.id, 'circle', t.base.x, t.base.z); c.done = 1; c.prep = 1; t.circle = c;
    t.shaman = addUnit(g, t.id, 'shaman', t.base.x, t.base.z + 3);
    for (let i = 0; i < 7; i++) addUnit(g, t.id, 'brave', t.base.x + Math.cos(i) * 4, t.base.z + Math.sin(i) * 4);
  }
  for (const s of g.totems) { if (s.disputed) { const f = g.tribes.slice(1).filter(t => g.comp[cell(t.base)] === g.comp[cell(s)]).sort((a, b) => dist(a.base, s) - dist(b.base, s))[0]; if (f) s.rival = f.id; else s.disputed = false; } }
  const pack = (cx, cz, n) => { for (let i = 0; i < n; i++) { const a = R() * 7, r = R() * 3.5, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (g.walk[cell({ x, z })]) addUnit(g, WILD, 'wild', x, z); } };
  for (const t of g.tribes) for (let i = 0, k = 0; i < 60 && k < 3; i++) { const a = R() * 7, r = 10 + R() * 5, p = { x: t.base.x + Math.cos(a) * r, z: t.base.z + Math.sin(a) * r }; if (g.comp[cell(p)] && g.comp[cell(p)] === g.comp[cell(t.base)]) { pack(p.x, p.z, 6); k++; } }
  for (const p of M.packs) pack(...p);
  return g;
}
function level(g, cx, cz, r, h, k, skirt) {
  disc(cx, cz, r + skirt, (i, d) => { const w = k * (d <= r ? 1 : 1 - smooth((d - r) / skirt)); g.H[i] += (h - g.H[i]) * w; });
  touch(g);
}
const touch = g => { g.navDirty = true; g.texDirty = true; };
function addTree(g, x, z, size) { g.trees.push({ x: wrap(x), z: wrap(z), size, id: g.nextId++, rot: g.rand() * 6, claims: 0, tree: true }); }
function addUnit(g, t, k, x, z) {
  const u = { id: g.nextId++, t, k, x: wrap(x), z: wrap(z), y: 0, vx: 0, vy: 0, vz: 0, hp: KIND[k].hp, st: 'idle', yaw: g.rand() * 6, cd: 0, think: g.rand(), nav: 0, los: false, conv: 0, immune: 0, idle: 0, carry: 0, walkT: 0, shield: 0, inv: 0, rage: 0, ghost: 0, hypT: 0, reveal: 0, q: null, home: { x, z } };
  g.units.push(u); return u;
}
function addBuilding(g, t, type, x, z, rot) {
  const b = { id: g.nextId++, t, type, x: wrap(x), z: wrap(z), r: BUILD[type].r, hp: BUILD[type].hp, max: BUILD[type].hp, wood: 0, need: BUILD[type].wood, done: 0, prep: 0, lvl: 1, up: 0, work: 0, pile: 0, craft: 0, breed: 0, train: 0, inside: [], rot: rot == null ? g.rand() * 0.6 - 0.3 : rot, hitAt: -99, bld: true };
  g.buildings.push(b); g.bVer++; return b;
}

/* ---------- Navigation ---------- */
function updateNav(g) {
  const { H, walk, comp, sail } = g;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = I(x, z), h = H[i];
    const s = Math.max(Math.abs(h - H[I(x + 1, z)]), Math.abs(h - H[I(x - 1, z)]), Math.abs(h - H[I(x, z + 1)]), Math.abs(h - H[I(x, z - 1)]));
    walk[i] = h > 0.05 && s < 1.7 ? 1 : 0; sail[i] = h < -0.25 ? 1 : 0;
  }
  comp.fill(0); let c = 0; const st = [];
  for (let i = 0; i < N * N; i++) if (walk[i] && !comp[i]) {
    comp[i] = ++c; st.push(i);
    while (st.length) { const k = st.pop(), x = k & MK, z = k >> SH; for (const n of [I(x + 1, z), I(x - 1, z), I(x, z + 1), I(x, z - 1)]) if (walk[n] && !comp[n]) { comp[n] = c; st.push(n); } }
  }
  g.navVer++; g.navDirty = false;
}
const NB = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
function field(g, tx, tz, grid, sea) { // distances de toutes les cases vers une cible, partagées par tout un groupe
  const start = I(Math.round(tx), Math.round(tz)), key = start + (sea ? N * N : 0); let f = g.fields.get(key); grid = grid || g.walk;
  if (f && (f.ver === g.navVer || g.fieldN <= 0 && g.time - f.made < 2)) { f.used = g.time; return f.d; }
  g.fieldN--;
  if (!f) {
    if (g.fields.size > 60) { let o = null; for (const [k, v] of g.fields) if (!o || v.used < o[1].used) o = [k, v]; g.fields.delete(o[0]); }
    f = { d: new Uint16Array(N * N) }; g.fields.set(key, f);
  }
  f.ver = g.navVer; f.used = f.made = g.time; const d = f.d; d.fill(65535); d[start] = 0;
  const q = [[start], [], [], []]; let left = 1;
  for (let c = 0; left > 0; c++) {
    const cur = q[c & 3]; q[c & 3] = [];
    for (const i of cur) { left--; if (d[i] !== c) continue; const x = i & MK, z = i >> SH;
      for (const [dx, dz, w] of NB) { const n = I(x + dx, z + dz); if (grid[n] && d[n] > c + w) { if (w === 3 && !(grid[I(x + dx, z)] && grid[I(x, z + dz)])) continue; d[n] = c + w; q[(c + w) & 3].push(n); left++; } }
    }
  }
  return d;
}
function clearLine(g, u, dx, dz, d) {
  const n = Math.ceil(d * 2);
  for (let i = 1; i <= n; i++) if (!g.walk[I(Math.round(u.x + dx * i / n), Math.round(u.z + dz * i / n))]) return false;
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
  if (u.nav <= 0) { u.nav = 0.3 + g.rand() * 0.25; u.los = d < 50 && clearLine(g, u, dx, dz, Math.max(0, d - stop)); }
  let vx = dx / d, vz = dz / d;
  if (!u.los) {
    const a = anchor || { x: tx, z: tz }, f = field(g, a.x, a.z), cx = Math.round(u.x), cz = Math.round(u.z);
    let b = f[I(cx, cz)], bx = 0, bz = 0; if (b === 0) return 1;
    for (const [i, j] of NB) { const v = f[I(cx + i, cz + j)]; if (v < b) { b = v; bx = i; bz = j; } }
    if (!bx && !bz) return 2;
    vx = cx + bx - u.x; vz = cz + bz - u.z; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
  }
  if (!u.avOff) { const bi = g.bmap[I(Math.round(u.x + vx * 0.8), Math.round(u.z + vz * 0.8))], b = bi && g.buildings[bi - 1]; // on longe les bâtiments au lieu de les traverser
    if (b && b.done > 0 && Math.hypot(wd(b.x, tx), wd(b.z, tz)) >= b.r) {
      const ox = wd(b.x, u.x), oz = wd(b.z, u.z), q = Math.hypot(ox, oz) || 0.01, keep = b.r + 0.35;
      if (q < keep + 0.5 && (vx * ox + vz * oz) / q < 0.2) { if (u.avB !== b.id) { u.avB = b.id; u.avS = vz * ox - vx * oz > 0 ? 1 : -1; } u.avT = (u.avT || 0) + dt; if (u.avT > 4) { u.avOff = 1.5; u.avT = 0; }
        const k = q < keep ? 0.6 : 0.05; vx = -oz / q * u.avS + ox / q * k; vz = ox / q * u.avS + oz / q * k; const l = Math.hypot(vx, vz); vx /= l; vz /= l; }
    } else if (!bi) { u.avB = 0; u.avT = Math.max(0, (u.avT || 0) - dt); }
  } else { u.avOff -= dt; if (u.avOff < 0) u.avOff = 0; }
  const h0 = heightAt(g, u.x, u.z), s = KIND[u.k].spd * (u.rage > 0 ? 1.35 : 1) * dt, h1 = heightAt(g, u.x + vx * 0.5, u.z + vz * 0.5);
  const k = s * clamp(1 - (h1 - h0) * 0.5, 0.45, 1.15) * (u.carry ? 0.85 : 1);
  const here = g.walk[cell(u)], ok = (x, z) => !here || g.walk[I(Math.round(x), Math.round(z))];
  const m = Math.min(k, d);
  if (ok(u.x + vx * m, u.z + vz * m)) { u.x += vx * m; u.z += vz * m; }
  else if (ok(u.x + Math.sign(vx) * m, u.z)) u.x += Math.sign(vx) * m;
  else if (ok(u.x, u.z + Math.sign(vz) * m)) u.z += Math.sign(vz) * m;
  else u.nav = 0;
  u.x = wrap(u.x); u.z = wrap(u.z); u.yaw = Math.atan2(vx, vz); u.walkT += dt; u.moving = true;
  return 0;
}


/* ---------- Voisinage ---------- */
function hash(g) { const b = g.buckets; for (let i = 0; i < (BK + 1) * (BK + 1); i++) b[i] ? b[i].length = 0 : b[i] = []; for (const u of g.units) if (!u.inB) b[((u.z >> 2) & BK) * (BK + 1) + ((u.x >> 2) & BK)].push(u); }
function near(g, x, z, r, fn) {
  const R = Math.ceil(r / 4), bx = x >> 2, bz = z >> 2, p = { x, z };
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) for (const u of g.buckets[((bz + j) & BK) * (BK + 1) + ((bx + i) & BK)]) { const d = dist(p, u); if (d <= r && u.hp > 0) fn(u, d); }
}
function foe(g, u, r) { // ennemi visible le plus proche, sans interrompre une conversion en cours
  let best = null, bd = 1e9;
  near(g, u.x, u.z, r, (o, d) => { if (!foeOf(o, u.t) || o.st === 'listen' || o.y > 3 || o.inv > 0 && d > 1.8 || o.k === 'spy' && o.reveal <= 0 && d > (u.st === 'man' ? 10 : 1.2)) return; if (o.k === 'shaman') d -= 1.5; if (d < bd) { bd = d; best = o; } });
  if (!best && u.k === 'fire') for (const v of g.vehicles) if (v.t !== u.t && v.inside.length) { const d = dist(u, v); if (d < r && d < bd) { bd = d; best = v; } }
  return best;
}
function foeB(g, u, r) { let best = null, bd = r; for (const b of g.buildings) if (b.t !== u.t && b.type !== 'circle' && !b.razed && b.hp > 0) { const d = dist(u, b) - b.r; if (d < bd) { bd = d; best = b; } } return best; }


/* ---------- Ordres ---------- */
function leave(u) { const b = u.inB; if (b) { b.inside.splice(b.inside.indexOf(u), 1); u.inB = null; u.x = wrap(b.x + Math.sin(b.rot) * (b.r + 0.8)); u.z = wrap(b.z + Math.cos(b.rot) * (b.r + 0.8)); u.y = 0; } }
function dropTree(u) { if (u.tree) { u.tree.claims--; u.tree = null; } }
function set(u, st, o) { dropTree(u); u.st = st; u.o = o || null; u.idle = 0; u.nav = 0; u.tgt = null; }
const BRAVE_ONLY = { train: 1, build: 1, enter: 1, repair: 1, harvest: 1 };
const RANK = { warrior: 0, spy: 1, brave: 1, preacher: 2, fire: 3, shaman: 4 };
function formation(g, list, o) { // rangs face à la destination : guerriers devant, tireurs et chamane derrière
  const out = new Map(), groups = {};
  for (const u of list) { const c = u.inB ? g.comp[cell(door(u.inB))] : g.comp[cell(u)]; (groups[c] = groups[c] || []).push(u); }
  for (const c in groups) {
    const l = groups[c], f = l[0], to = reachable(g, f.inB ? door(f.inB) : f, o.x, o.z); let mx = 0, mz = 0; for (const u of l) { mx += wd(u.x, to.x) / l.length; mz += wd(u.z, to.z) / l.length; }
    const face = Math.hypot(mx, mz) > 1.5 ? Math.atan2(mx, mz) : f.yaw, fx = Math.sin(face), fz = Math.cos(face), n = l.length, w = n < 5 ? n : Math.ceil(Math.sqrt(n * 2));
    l.sort((a, b) => RANK[a.k] - RANK[b.k] || a.id - b.id);
    for (let row = 0; row * w < n; row++) {
      const line = l.slice(row * w, row * w + w).sort((a, b) => (wd(to.x, a.x) * fz - wd(to.z, a.z) * fx) - (wd(to.x, b.x) * fz - wd(to.z, b.z) * fx));
      line.forEach((u, i) => { const k = (i - (line.length - 1) / 2) * 1.05, d = row * 1.05; let p = { x: to.x + fz * k - fx * d, z: to.z - fx * k - fz * d }; if (!g.walk[cell(p)] || g.comp[cell(p)] !== g.comp[cell(to)]) p = { x: to.x + Math.cos(i * 2.4) * 0.4, z: to.z + Math.sin(i * 2.4) * 0.4 }; out.set(u, { x: p.x, z: p.z, ax: to.x, az: to.z, face, calm: !!o.calm, post: o.post }); });
    }
  }
  return out;
}
function issue(u, type, o) { if (type === 'man' && o.b.inside.length) return; leave(u); u.post = o && o.post || null; set(u, type, Object.assign({}, o)); }
function order(g, list, type, o, queue) { // queue : l'ordre s'ajoute à la suite des précédents
  list = list.filter(u => u.hp > 0 && u.st !== 'drown' && u.st !== 'listen' && u.st !== 'ride' && !(u.ghost && type !== 'move' && type !== 'attack') && !(BRAVE_ONLY[type] && u.k !== 'brave') && !(type === 'man' && u.k !== 'fire'));
  const pos = type === 'move' && list.length ? formation(g, list, o) : null;
  for (const u of list) {
    const p = pos ? pos.get(u) : o;
    if (queue && u.st !== 'idle' && u.st !== 'in') { u.q = u.q || []; if (u.q.length < 8) u.q.push({ type, o: Object.assign({}, p) }); }
    else { u.q = null; issue(u, type, p); }
  }
  return list.length;
}
/* On ne bâtit qu'à proximité d'une structure terminée ; une tour se pose plus loin et étend le territoire. */
const LAND = 9, LANDT = 16;
const landR = (b, tower) => b.r + (tower ? LANDT : b.type === 'tower' ? LAND + 4 : LAND);
const inLand = (g, t, x, z, tower) => g.buildings.some(b => b.t === t && b.done >= 1 && !b.razed && dist(b, { x, z }) <= landR(b, tower));
function canPlace(g, type, x, z, t) {
  if (t != null && !inLand(g, t, x, z, type === 'tower')) return false;
  const r = BUILD[type].r + 0.6; let lo = 99, hi = -99, sea = false;
  disc(x, z, r, i => { lo = Math.min(lo, g.H[i]); hi = Math.max(hi, g.H[i]); });
  if (lo < 0.2 || hi - lo > 2 || hi > 7) return false;
  if (type === 'port') { disc(x, z, 7, i => { sea = sea || g.sail[i]; }); if (!sea) return false; }
  if (g.totems.some(t => dist(t, { x, z }) < r + 2) || g.springs.some(t => dist(t, { x, z }) < r + 1.8)) return false;
  return !g.buildings.some(b => dist(b, { x, z }) < b.r + BUILD[type].r + 0.9);
}
function place(g, t, type, x, z, builders, rot) {
  if (!g.tribes[t].builds.includes(type) || !canPlace(g, type, x, z, t)) return null;
  const b = addBuilding(g, t, type, x, z, rot);
  if (builders && builders.length) order(g, builders, 'build', { b });
  return b;
}
const castRange = (g, u, spell) => SPELL[spell].range + Math.max(0, heightAt(g, u.x, u.z)) * 1.1 + (u.st === 'ride' && u.inB.type === 'balloon' ? 3 : 0); // plus haut = plus loin
function castOrder(g, t, spell, x, z) {
  const T = g.tribes[t], s = T.shaman, p = { x: wrap(x), z: wrap(z) };
  if (!s || !T.spells[spell].n) return false;
  if (spell === 'teleport' && !g.walk[cell(p)]) return false;
  if (s.st === 'ride') { if (dist(s, p) > castRange(g, s, spell)) return false; fire(g, T, spell, p.x, p.z, s); return true; } // depuis un ballon ou une barque
  leave(s); set(s, 'cast', { spell, x: p.x, z: p.z }); return true;
}
const OMEN = new Set(['lightning', 'tornado', 'swamp', 'quake', 'erosion', 'hypno', 'firestorm', 'volcano', 'angel', 'arma']);
function fire(g, T, spell, x, z, s) { T.spells[spell].n--; T.casts++; s.inv = 0;
  if (T.ai && OMEN.has(spell)) { const d = [2.4, 1.9, 1.4][g.level]; g.omens.push({ spell, t: T.id, x, z, s: { x: s.x, z: s.z }, left: d, d }); g.fx.push({ t: 'omen', x, z, spell, tribe: T.id }); } // les rivales annoncent leurs gros sorts
  else CAST[spell](g, T.id, x, z, { x: s.x, z: s.z }); g.fx.push({ t: 'cast', x: s.x, z: s.z }); }

/* ---------- Dégâts ---------- */
function hurt(g, u, d, by, magic) {
  if (u.hp <= 0) return;
  if (u.shield > 0) d *= magic ? 0.1 : 0.45;
  if (u.ghost) d = 999;
  u.hp -= d; u.hitT = 0.15; u.hitAt = g.time;
  if (u.st === 'listen') { u.st = 'idle'; u.immune = 2.5; } u.conv = 0;
  if (by >= 0 && by < WILD) u.lastBy = by;
  if (u.t === 0 && by > 0) alarm(g, u);
}
function alarm(g, p) { if (g.time - g.alertT > 15) { g.alertT = g.time; g.fx.push({ t: 'alert', x: p.x, z: p.z, ui: 1 }); } }
function fling(g, u, vx, vy, vz) { if (u.inB || u.shield > 0) return; if (u.st === 'cast' || u.st === 'listen') set(u, 'idle'); u.vx = vx; u.vy = vy; u.vz = vz; u.y = Math.max(u.y, 0.05); u.air = true; }
function hurtB(g, b, d, by) { if (b.type === 'circle') return; b.hp -= d; b.hitT = 0.2; b.hitAt = g.time; if (b.t === 0 && by > 0) alarm(g, b); }
function burn(b, t) { if (b.type !== 'circle' && !b.veh) { b.burn = 7; b.burnBy = t; } }
function areaHurt(g, x, z, r, dU, dB, by, push) {
  near(g, x, z, r, (u, d) => {
    if (u.k === 'wild') return;
    const k = 1 - d / r * 0.6; if (dU) hurt(g, u, dU * k, by, 1);
    if (push) { const a = Math.atan2(wd(z, u.z), wd(x, u.x)); fling(g, u, Math.cos(a) * push * k, push * 0.9 * k, Math.sin(a) * push * k); }
  });
  if (dB) for (const b of [...g.buildings, ...g.vehicles]) if (dist(b, { x, z }) < r + b.r) { hurtB(g, b, dB, by); burn(b, by); }
}
const foeOf = (u, t) => u.t !== t && u.t !== WILD;

/* ---------- Sorts ---------- */
const buff = (k, secs) => (g, t, x, z) => { g.fx.push({ t: k, x, z }); near(g, x, z, SPELL[k].r, u => { if (u.t === t) u[k === 'invis' ? 'inv' : k] = secs; }); };
const CAST = {
  blast(g, t, x, z) {
    g.fx.push({ t: 'blast', x, z });
    near(g, x, z, SPELL.blast.r, (u, d) => { if (!foeOf(u, t)) return; hurt(g, u, 22, t, 1); const a = Math.atan2(wd(z, u.z), wd(x, u.x)), k = 9 - d * 1.2; fling(g, u, Math.cos(a) * k, 7.5, Math.sin(a) * k); });
    for (const b of g.buildings) if (b.t !== t && dist(b, { x, z }) < 2.6 + b.r) hurtB(g, b, 75, t);
  },
  convert(g, t, x, z) {
    g.fx.push({ t: 'convert', x, z }); const T = g.tribes[t];
    near(g, x, z, SPELL.convert.r, u => { if (u.k !== 'wild' || pop(g, t) >= g.popmax) return; u.k = 'brave'; u.t = t; u.hp = KIND.brave.hp; set(u, 'idle'); T.converted++; });
  },
  lightning(g, t, x, z) { g.fx.push({ t: 'bolt', x, z }); areaHurt(g, x, z, SPELL.lightning.r, 210, 200, t, 5); disc(x, z, 1.6, i => { g.S[i] = 1; }); g.texDirty = true; },
  bridge(g, t, x, z, s) {
    const ax = s.x, az = s.z, dx = wd(ax, x), dz = wd(az, z), L = Math.hypot(dx, dz), h0 = Math.max(0.7, heightAt(g, ax, az)), h1 = Math.max(0.7, heightAt(g, x, z)); let p = 0;
    g.jobs.push(dt => { const q = Math.min(1, p + dt / 2.2);
      for (let k = p * L; k <= q * L + 0.5; k += 0.5) { const f = k / L, h = h0 + (h1 - h0) * f, X = ax + dx * f, Z = az + dz * f; disc(X, Z, 2.4, (i, d) => { const w = h - Math.max(0, d - 1.3) * 0.75; if (g.H[i] < w) g.H[i] = w; }); if (g.rand() < 0.4) g.fx.push({ t: 'dust', x: X, z: Z }); }
      p = q; touch(g); return p >= 1; });
  },
  tornado(g, t, x, z) { g.tornados.push({ x, z, t, life: 9, a: g.rand() * 6, id: g.nextId++ }); g.fx.push({ t: 'wind', x, z }); },
  swamp(g, t, x, z) { disc(x, z, SPELL.swamp.r, i => { if (g.H[i] > 0) g.W[i] = 45; }); g.texDirty = true; g.fx.push({ t: 'swamp', x, z }); },
  flatten(g, t, x, z) { const h = Math.max(0.6, heightAt(g, x, z)); let p = 0; g.fx.push({ t: 'quake', x, z }); g.jobs.push(dt => { p += dt; level(g, x, z, 4, h, Math.min(1, dt * 4), 2.5); return p > 1.6; }); },
  quake(g, t, x, z) {
    const a = g.rand() * Math.PI, dir = []; let p = 0;
    disc(x, z, 7, (i, d, X, Z) => { const ox = X - x, oz = Z - z, across = Math.abs(ox * Math.sin(a) - oz * Math.cos(a)), side = ox * Math.sin(a) - oz * Math.cos(a) > 0 ? 1 : -1; const f = 1 - smooth(d / 7); dir.push([i, across < 0.9 ? -3.4 * f : side * 1.5 * f * Math.exp(-across * 0.35)]); });
    g.fx.push({ t: 'quake', x, z, big: 1 });
    g.jobs.push(dt => { const e = Math.min(dt, 1.8 - p); p += dt; for (const [i, v] of dir) g.H[i] += v * e / 1.8; touch(g); for (const b of g.buildings) if (dist(b, { x, z }) < 6 + b.r) hurtB(g, b, 70 * dt, t); near(g, x, z, 6, u => { if (u.k !== 'wild' && !u.air && g.rand() < dt * 0.9) { hurt(g, u, 18, t, 1); fling(g, u, g.rand() * 4 - 2, 4, g.rand() * 4 - 2); } }); if (g.rand() < dt * 8) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return p >= 1.8; });
  },
  erosion(g, t, x, z) {
    let p = 0; g.fx.push({ t: 'quake', x, z });
    g.jobs.push(dt => { p += dt; disc(x, z, 6.5, (i, d) => { const v = (1 - smooth(d / 6.5)) * 4.6 * dt / 6; if (g.H[i] > -1.5) g.H[i] -= v * (0.6 + g.rand() * 0.8); }); touch(g); for (const b of g.buildings) if (dist(b, { x, z }) < 5 + b.r) hurtB(g, b, 16 * dt, t); if (g.rand() < dt * 5) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return p > 6; });
  },
  volcano(g, t, x, z) {
    let p = 0; g.fx.push({ t: 'quake', x, z, big: 1 });
    g.jobs.push(dt => { p += dt;
      if (p < 3) disc(x, z, 7, (i, d) => { g.H[i] += (d < 1.2 ? 1.15 : 1.65 * Math.pow(1 - d / 7, 1.25)) * dt; });
      if (p > 1.5 && p < 9) { disc(x, z, 1.6, i => { g.L[i] = Math.min(2.4, g.L[i] + dt * 3.4); }); g.lavaOn = 40; if (g.rand() < dt * 14) g.fx.push({ t: 'lava', x, z }); if (g.rand() < dt * 1.6) meteor(g, t, x + g.rand() * 12 - 6, z + g.rand() * 12 - 6); }
      touch(g); return p > 9; });
  },
  firestorm(g, t, x, z) { let p = 0, n = 0; g.jobs.push(dt => { p += dt; while (n < p * 5 && n < 26) { n++; const a = g.rand() * 7, r = Math.sqrt(g.rand()) * 7; meteor(g, t, x + Math.cos(a) * r, z + Math.sin(a) * r); } return n >= 26; }); },
  shield: buff('shield', 28), invis: buff('invis', 35), rage: buff('rage', 25),
  swarm(g, t, x, z) { g.swarms.push({ x, z, t, life: 9, id: g.nextId++ }); g.fx.push({ t: 'swarm', x, z }); },
  hypno(g, t, x, z) { g.fx.push({ t: 'hypno', x, z }); let n = 0; near(g, x, z, SPELL.hypno.r, u => { if (!foeOf(u, t) || u.k === 'shaman' || u.shield > 0 || n >= 7) return; n++; if (!u.hypT) u.hypO = u.t; u.t = t; u.hypT = 28; leave(u); set(u, 'idle'); u.q = null; }); },
  ghost(g, t, x, z) { g.fx.push({ t: 'ghost', x, z }); const ks = ['warrior', 'warrior', 'fire', 'warrior', 'preacher', 'warrior']; ks.forEach((k, i) => { const p = { x: x + Math.cos(i) * 1.6, z: z + Math.sin(i) * 1.6 }; if (g.walk[cell(p)]) { const u = addUnit(g, t, k, p.x, p.z); u.ghost = 45; } }); },
  teleport(g, t, x, z, s) { g.fx.push({ t: 'teleport', x: s.x, z: s.z }, { t: 'teleport', x, z }); let i = 0; const l = []; near(g, s.x, s.z, SPELL.teleport.r, u => { if (u.t === t && !u.inB) l.push(u); }); for (const u of l) { const p = { x: x + Math.cos(i * 2.4) * 0.5 * Math.sqrt(i), z: z + Math.sin(i * 2.4) * 0.5 * Math.sqrt(i) }; i++; const q = g.walk[cell(p)] ? p : { x, z }; u.x = wrap(q.x); u.z = wrap(q.z); set(u, 'idle'); } },
  angel(g, t, x, z) { g.angels.push({ x, z, t, y: 14, life: 32, cd: 1, yaw: 0, id: g.nextId++ }); g.fx.push({ t: 'angel', x, z }); },
  arma(g, t, x, z) { // tous les vivants sont convoqués dans l'arène
    let p = 0, done = false; g.fx.push({ t: 'quake', x, z, big: 1 }, { t: 'arma', x, z });
    g.jobs.push(dt => { p += dt; level(g, x, z, 9, 3.2, Math.min(1, dt * 3), 5);
      if (p > 2.2 && !done) { done = true; const c = {}; for (const u of g.units) if (u.t !== WILD && u.hp > 0 && !u.air) { leave(u); const i = c[u.t] = (c[u.t] || 0) + 1, a = u.t / g.tribes.length * 6.283 + (i % 9 - 4) * 0.12, r = 7.5 - Math.floor(i / 9) * 0.55; u.x = wrap(x + Math.cos(a) * Math.max(1, r)); u.z = wrap(z + Math.sin(a) * Math.max(1, r)); set(u, 'move', { x, z }); } g.fx.push({ t: 'teleport', x, z }); }
      return p > 2.4; });
  }
};
function meteor(g, t, x, z) { g.shots.push({ kind: 'meteor', x: wrap(x), z: wrap(z), y: 22, t, id: g.nextId++ }); }
const pop = (g, t) => { let n = 0; for (const u of g.units) if (u.t === t && u.hp > 0 && !u.ghost) n++; return n; };
function housing(g, t) { let n = 10; for (const b of g.buildings) if (b.t === t && b.type === 'hut' && b.done >= 1) n += HUT.room[b.lvl]; return n; }

/* ---------- Bois et chantiers ---------- */
const vehiclesOf = (g, b) => g.vehicles.filter(v => v.from === b).length;
function pileNeed(g, b) { // bois attendu devant l'entrée d'un bâtiment terminé
  if (b.done < 1) return 0;
  if (b.type === 'hut') return b.lvl < 3 && b.up >= 1 && !b.work ? 3 : 0;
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
  const r = go(g, u, u.tree.x, u.tree.z, 0.8, dt);
  if (r === 1) { u.act = true; u.yaw = Math.atan2(wd(u.x, u.tree.x), wd(u.z, u.tree.z)); u.chopT += dt; if (u.chopT > 1.4) { u.tree.size--; dropTree(u); u.carry = 1; g.fx.push({ t: 'wood', x: u.x, z: u.z }); return true; } }
  else if (r === 2) { dropTree(u); return 'none'; }
  return false;
}
const door = (b, d = 0.7) => ({ x: b.x + Math.sin(b.rot) * (b.r + d), z: b.z + Math.cos(b.rot) * (b.r + d) });
function buildStep(g, u, b, dt) {
  if (b.hp <= 0 || b.done >= 1) { u.carry = 0; set(u, 'idle'); u.idle = 1; return; }
  if (b.prep >= 1 && (u.carry || u.tree || wants(g, b, u) > 0) && !u.carry) { const r = chop(g, u, b, dt); if (r !== 'none') return; }
  const a = u.id * 2.4, k = b.prep < 1 ? b.r * (0.35 + (u.id % 3) * 0.3) : b.r + 0.1, p = u.carry ? door(b) : { x: b.x + Math.cos(a) * k, z: b.z + Math.sin(a) * k }, r = go(g, u, p.x, p.z, 0.6, dt, b);
  if (r === 2) { u.carry = 0; set(u, 'idle'); return; }
  if (r !== 1) return;
  if (u.carry) { u.carry = 0; b.wood = Math.min(b.need, b.wood + 1); g.fx.push({ t: 'drop', x: u.x, z: u.z }); return; }
  u.act = true; u.yaw = Math.atan2(wd(u.x, b.x), wd(u.z, b.z));
  if (b.prep < 1) { // 1. on tasse le sol et on dégage les arbres
    if (b.base == null) { b.base = Math.max(0.5, heightAt(g, b.x, b.z)); for (const t of g.trees) if (dist(t, b) < b.r + 0.7) { b.wood = Math.min(b.need, b.wood + 1); t.size = 0; } }
    b.prep = Math.min(1, b.prep + dt / 14); level(g, b.x, b.z, b.r + 0.5, b.base, Math.min(1, dt * 1.6), 2.2); if (g.rand() < dt * 1.5) g.fx.push({ t: 'dust', x: u.x, z: u.z });
    if (b.prep >= 1) level(g, b.x, b.z, b.r + 0.5, b.base, 1, 2.2);
    return;
  }
  b.done = Math.min(b.done + dt / (b.need * 9), b.wood / b.need); // 2. puis chaque bûche fait monter les murs
  if (b.done >= 1) { g.tribes[b.t].built++; g.fx.push({ t: 'built', x: b.x, z: b.z, tribe: b.t, type: b.type }); }
}
function woodStep(g, u, dt) { // fetch : un habitant ravitaille sa hutte ; harvest : récolte ; repair : réparation
  const o = u.o; let b = o.b;
  if (u.st === 'harvest') { if (!u.carry) { const r = chop(g, u, u, dt); if (r === 'none') { set(u, 'idle'); } if (r !== true) return; }
    if (!b || b.hp <= 0 || wants(g, b, u) <= 0) { b = null; let bd = 60; for (const q of g.buildings) if (q.t === u.t && wants(g, q, u) > 0) { const d = dist(u, q); if (d < bd && g.comp[cell(q)] === g.comp[cell(u)]) { bd = d; b = q; } } if (!b) { u.carry = 0; set(u, 'idle'); u.idle = 2; return; } o.b = b; } }
  else { if (b.hp <= 0 || b.t !== u.t || u.st === 'repair' && b.hp >= b.max * 0.98) { u.carry = 0; set(u, 'idle'); u.idle = 1; return; }
    if (!u.carry) { if (u.st === 'fetch' && wants(g, b, u) <= 0) { set(u, 'enter', { b }); return; } const r = chop(g, u, b, dt); if (r === 'none') set(u, 'idle'); if (r !== true) return; } }
  const p = door(b), r = go(g, u, p.x, p.z, 0.7, dt); if (r === 2) { u.carry = 0; set(u, 'idle'); }
  if (r !== 1) return; u.carry = 0; g.fx.push({ t: 'drop', x: u.x, z: u.z });
  if (u.st === 'repair') { b.hp = Math.min(b.max, b.hp + Math.max(90, b.max * 0.35)); return; }
  if (b.done < 1) b.wood = Math.min(b.need, b.wood + 1); else b.pile++;
  if (u.st === 'fetch') set(u, 'enter', { b }); else if (u.q && u.q.length) set(u, 'idle');
}

/* ---------- Comportement d'une unité ---------- */
function unitStep(g, u, dt) {
  const K = KIND[u.k]; u.moving = false; u.act = false; u.cd -= dt; u.think -= dt; if (u.immune > 0) u.immune -= dt; if (u.hitT > 0) u.hitT -= dt;
  if (u.shield > 0) u.shield -= dt; if (u.inv > 0) u.inv -= dt; if (u.rage > 0) u.rage -= dt; if (u.reveal > 0) u.reveal -= dt;
  if (u.ghost) { u.ghost -= dt; if (u.ghost <= 0) { u.hp = 0; return; } }
  if (u.hypT) { u.hypT -= dt; if (u.hypT <= 0) { u.hypT = 0; if (!g.tribes[u.hypO].out) { leave(u); u.t = u.hypO; set(u, 'idle'); } } }
  if (u.air) {
    u.vy -= 18 * dt; u.x = wrap(u.x + u.vx * dt); u.z = wrap(u.z + u.vz * dt); u.y += u.vy * dt;
    if (u.y <= 0 && u.vy < 0) { if (u.vy < -11) hurt(g, u, -u.vy * 2.5, -1); u.y = 0; u.air = false; u.nav = 0; g.fx.push({ t: 'thud', x: u.x, z: u.z }); }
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
  if (u.st === 'in' && !u.inB) set(u, 'idle');
  const o = u.o;
  if (u.st === 'listen') { u.y = 0; return; }
  if (u.k === 'wild') { u.idle += dt; if (u.st === 'move') { if (go(g, u, o.x, o.z, 0.4, dt)) set(u, 'idle'); } else if (u.idle > 3 && g.rand() < dt * 0.3) { const p = { x: u.home.x + g.rand() * 7 - 3.5, z: u.home.z + g.rand() * 7 - 3.5 }; if (g.walk[cell(p)]) set(u, 'move', p); } return; }

  const fighter = u.k !== 'brave' && u.k !== 'shaman' && u.k !== 'spy';
  if (u.think <= 0) { // riposte et acquisition de cible
    u.think = 0.35 + g.rand() * 0.15;
    const passive = u.st === 'cast' || u.st === 'train' || u.st === 'enter' || u.st === 'in' || u.st === 'board' || u.st === 'pray' && !fighter || u.st === 'move' && (o.calm || !fighter) || o && o.calm || u.st === 'build' || u.st === 'fetch' || u.st === 'repair' || u.st === 'harvest' || u.k === 'spy' && u.reveal <= 0;
    if (u.tgt && (u.tgt.hp <= 0 || u.tgt.t === u.t || u.tgt.st === 'listen' || u.tgt.inB || passive || u.st !== 'attack' && dist(u, u.tgt) > 17)) u.tgt = null;
    if (u.post && u.st === 'idle' && dist(u, u.post) > 10) { const p = u.post; set(u, 'move', { x: p.x, z: p.z, calm: 1 }); return; } // en faction : on ne poursuit pas
    if (!passive && (!u.tgt || u.tgt.bld)) u.tgt = foe(g, u, u.st === 'man' ? 14 : fighter ? u.st === 'move' ? 9 : 12.5 : 3.2) || u.tgt;
    if (!passive && fighter && !u.post && !u.tgt && u.st !== 'attack') u.tgt = foeB(g, u, u.st === 'move' ? 7 : 12); // personne en vue : on s'en prend aux bâtiments à portée
  }
  if (u.st === 'man') { if (u.inB) { guard(g, u, 14); return; }
    if (o.b.hp <= 0 || o.b.inside.length) { set(u, 'idle'); return; } const r = go(g, u, o.b.x, o.b.z, o.b.r + 0.5, dt); if (r === 1 && o.b.done >= 1) { u.inB = o.b; o.b.inside.push(u); } else if (r === 2) set(u, 'idle'); return; }
  if (u.tgt && u.st !== 'attack') { fight(g, u, u.tgt, dt); u.idle = 0; return; }

  switch (u.st) {
    case 'idle':
      if (u.q && u.q.length) { const n = u.q.shift(); issue(u, n.type, n.o); break; }
      u.idle += dt;
      if (u.k === 'brave' && !u.ghost && u.idle > 1.2 && u.think < 0.1) {
        let best = null, bd = 34, st = 'build';
        for (const b of g.buildings) if (b.t === u.t) { const site = b.done < 1, fix = !site && b.hp < b.max * 0.7 && g.time - b.hitAt > 6; if (!site && !fix) continue; const n = builders(g, b), d = dist(u, b) + n * 6; if (n < (site ? 6 : 2) && d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; st = site ? 'build' : 'repair'; } }
        if (best) { set(u, st, { b: best }); break; }
        if (u.stay > 0) u.stay -= 0.45; else if (u.idle > 4) { bd = 30; for (const b of g.buildings) if (b.t === u.t && b.type === 'hut' && b.done >= 1 && b.inside.length < HUT.cap[b.lvl] && !b.closed) { const d = dist(u, b) + (b.inside.length ? 0 : -4); if (d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; } } if (best) set(u, 'enter', { b: best }); }
      }
      break;
    case 'move': if (go(g, u, o.x, o.z, 0.3, dt, { x: o.ax == null ? o.x : o.ax, z: o.az == null ? o.z : o.az })) { set(u, 'idle'); if (o.face != null) u.yaw = o.face; } break;
    case 'attack': { const T = o.target; if (T.hp <= 0 || T.t === u.t || T.inB) { set(u, 'idle'); break; } if (u.tgt && fighter && u.tgt !== T && T.bld) { fight(g, u, u.tgt, dt); break; } fight(g, u, T, dt); break; }
    case 'build': buildStep(g, u, o.b, dt); break;
    case 'fetch': case 'harvest': case 'repair': woodStep(g, u, dt); break;
    case 'board': { const v = o.v; if (v.hp <= 0 || v.inside.length >= VEH[v.type].cap || v.y > 1 || v.goal) { set(u, 'idle'); break; } if (dist(u, v) < 2.4) { set(u, 'ride'); u.inB = v; v.inside.push(u); break; } const p = o.p || (o.p = reachable(g, u, v.x, v.z)); if (go(g, u, p.x, p.z, 0.4, dt)) { if (dist(u, v) < 4.5) { set(u, 'ride'); u.inB = v; v.inside.push(u); } else set(u, 'idle'); } break; }
    case 'enter': case 'train': {
      const b = o.b; if (b.hp <= 0 || b.t !== u.t) { set(u, 'idle'); break; }
      const p = door(b, 0.2), r = go(g, u, p.x, p.z, 0.6, dt);
      if (r === 2) set(u, 'idle');
      else if (r === 1) { const cap = b.type === 'hut' ? HUT.cap[b.lvl] : BUILD[b.type].makes ? 3 : 12; if (b.done >= 1 && b.inside.length < cap) { const s = u.st; set(u, 'in'); u.inB = b; b.inside.push(u); u.train = s === 'train'; } else if (b.type === 'hut' || b.done < 1 || BUILD[b.type].makes) set(u, 'idle'); }
      break;
    }
    case 'pray': { const T = o.t; if (!T.left) { set(u, 'idle'); break; } const a = u.id * 2.4; const r = go(g, u, T.x + Math.cos(a) * 2.6, T.z + Math.sin(a) * 2.6, 0.5, dt, T); if (r === 1 || dist(u, T) < 3.4) { u.act = true; u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); T.pray[u.t] = (T.pray[u.t] || 0) + (u.k === 'shaman' && T.statue ? 4 : 1); } else if (r === 2) set(u, 'idle'); break; }
    case 'cast': {
      const T = g.tribes[u.t]; if (!T.spells[o.spell].n) { set(u, 'idle'); break; }
      if (dist(u, o) > castRange(g, u, o.spell)) { const p = o.p || (o.p = reachable(g, u, o.x, o.z)); if (go(g, u, p.x, p.z, 0.6, dt)) { if (u.t === 0) g.fx.push({ t: 'toofar', ui: 1 }); set(u, 'idle'); } }
      else { u.yaw = Math.atan2(wd(u.x, o.x), wd(u.z, o.z)); o.w = (o.w || 0) + dt; u.act = true; if (o.w > 0.35) { set(u, 'idle'); fire(g, T, o.spell, o.x, o.z, u); } }
      break;
    }
  }
}
function guard(g, u, r) { if (u.think <= 0) { u.think = 0.4; u.tgt = foe(g, u, r); } const T = u.tgt; if (T && T.hp > 0 && T.t !== u.t && dist(u, T) < r) { u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); if (u.cd <= 0) shoot(g, u, T); } }
function shoot(g, u, T) { u.cd = u.rage > 0 ? 0.8 : 1.5; u.act = true; u.inv = 0; g.shots.push({ kind: 'ball', x: u.x, z: u.z, y: heightAt(g, u.x, u.z) + 0.9 + (u.inB ? 3 : 0), target: T, t: u.t, dmg: u.ghost ? 0 : KIND.fire.dmg * (u.rage > 0 ? 1.5 : 1), id: g.nextId++ }); }
function fight(g, u, T, dt) {
  const K = KIND[u.k], reach = K.reach + (T.bld ? T.r + 0.3 : 0), d = dist(u, T);
  if (d > reach) { const r = go(g, u, T.x, T.z, reach * 0.95, dt); if (r === 2) { u.tgt = null; if (u.st === 'attack') set(u, 'idle'); } return; }
  u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); u.act = true;
  if (u.k === 'preacher' && !T.bld && T.k !== 'preacher' && T.k !== 'shaman' && T.immune <= 0) return; // il prêche, voir preach()
  if (u.cd > 0) return;
  if (u.k === 'fire') return shoot(g, u, T);
  u.inv = 0; const m = (u.rage > 0 ? 2 : 1) * (u.ghost ? 0 : 1);
  if (u.k === 'spy' && T.bld) { u.cd = 2.2; u.reveal = 1.2; hurtB(g, T, 52, u.t); g.fx.push({ t: 'burn', x: T.x, z: T.z }); return; } // sabotage
  if (u.k === 'spy') u.reveal = 4;
  u.cd = 0.8; if (T.bld) { hurtB(g, T, K.dmg * 1.5 * m, u.t); g.fx.push({ t: 'hit', x: u.x, z: u.z }); } else { if (m) hurt(g, T, K.dmg * m * (0.8 + g.rand() * 0.4), u.t); if (!T.tgt && T.st !== 'cast') T.tgt = u; g.fx.push({ t: 'hit', x: T.x, z: T.z }); }
}
function preach(g, dt) {
  for (const u of g.units) if (u.st === 'listen') u.heard = false;
  for (const p of g.units) if (p.k === 'preacher' && p.hp > 0 && !p.air && p.st !== 'drown' && !p.inB && !p.ghost) { let crowd = 0; near(g, p.x, p.z, 5, u => {
    if (u.t === p.t || u.t === WILD || u.k === 'shaman' || u.k === 'preacher' || u.immune > 0 || u.ghost || u.air || u.st === 'drown' || u.inB) return;
    if (u.heard || crowd >= 3) return; crowd++; // trois auditeurs au plus par prêcheur
    if (u.st !== 'listen') { set(u, 'listen'); u.carry = 0; g.fx.push({ t: 'preach', x: u.x, z: u.z }); }
    u.heard = true; p.act = true; u.conv += dt / (p.t ? [9, 6.5, 5][g.level] : 5); u.yaw = Math.atan2(wd(u.x, p.x), wd(u.z, p.z));
    if (u.conv >= 1) { g.tribes[p.t].converted++; u.t = p.t; u.conv = 0; set(u, 'idle'); u.immune = 1; u.hypT = 0; u.q = null; g.fx.push({ t: 'convert', x: u.x, z: u.z, small: 1 }); }
  }); }
  for (const u of g.units) if (u.st === 'listen' && !u.heard) { set(u, 'idle'); u.conv = 0; }
}


/* ---------- Bâtiments, mana ---------- */
const SPRING = 5; // mana par seconde d'une source tenue
function tribeStep(g, T, dt) {
  if (T.out) { T.pop = 0; return; }
  let inc = 0, n = 0, faith = 0; // le mana vient des fidèles : 1 par seconde en hutte, 0,75 au travail, 0,55 sans rien faire
  for (const u of g.units) if (u.t === T.id && u.hp > 0 && !u.ghost) { if (u.k !== 'shaman') n++; if (u.k === 'brave') { const q = u.st === 'in' ? 1 : u.st === 'build' || u.st === 'fetch' || u.st === 'harvest' ? 0.75 : 0.55; inc += q; faith++; } else inc += u.k === 'shaman' ? 0.8 : 0.08; }
  // une rivale brisée se rend au lieu de se cacher jusqu'à la dernière unité
  if (T.ai && !g.demo && g.time > 200 && n <= 6 && !g.buildings.some(b => b.t === T.id && b.type === 'hut' && b.done >= 1)) { T.broken = (T.broken || 0) + dt;
    if (T.broken > 10) { const near1 = g.tribes.filter(q => q !== T && !q.out).sort((a, b) => Math.min(...g.units.filter(u => u.t === a.id).map(u => dist(u, T.base)), 999) - Math.min(...g.units.filter(u => u.t === b.id).map(u => dist(u, T.base)), 999))[0];
      if (near1) { g.fx.push({ t: 'surrender', tribe: T.id, to: near1.id, x: T.base.x, z: T.base.z }); for (const u of g.units) if (u.t === T.id) { if (u.k === 'shaman' || u.ghost) { u.hp = 0; continue; } if (u.st === 'ride') continue; leave(u); u.t = near1.id; u.hypT = 0; u.q = null; set(u, 'idle'); near1.converted++; } T.shaman = null; n = 0; } } } else T.broken = 0;
  T.income = (inc + g.springs.filter(p => p.by === T.id).length * SPRING) * T.mult; T.faith = faith; T.pop = n; T.room = housing(g, T.id);
  const training = g.buildings.filter(b => b.t === T.id && b.done >= 1 && BUILD[b.type].trains && b.inside.length);
  let budget = T.income * dt;
  if (training.length) { const share = budget * 0.5 / training.length; budget *= 0.5; for (const b of training) {
    b.train += share + dt * 1.2; if (b.train >= BUILD[b.type].mana) { b.train = 0; const u = b.inside[0]; leave(u); u.k = BUILD[b.type].trains; u.hp = KIND[u.k].hp; set(u, 'idle'); if (b.rally) order(g, [u], 'move', b.rally); g.fx.push({ t: 'trained', x: u.x, z: u.z, tribe: T.id }); } } }
  // seuls les sorts activés se rechargent ; ce qu'un sort ne peut pas absorber profite aux autres
  let open = []; for (const k of T.allow) { const s = T.spells[k]; s.r = 0; if (s.on && s.n < SPELL[k].max) open.push(k); }
  T.idleMana = !open.length; let left = budget; const got = {}, TOP = 4.5 * dt;
  for (let pass = 0; pass < 3 && open.length && left > 1e-6; pass++) { let w = 0; for (const k of open) w += 1 / Math.sqrt(SPELL[k].cost); const pot = left, next = []; for (const k of open) { const add = Math.min(pot / Math.sqrt(SPELL[k].cost) / w, TOP - (got[k] || 0)); got[k] = (got[k] || 0) + add; left -= add; if (got[k] < TOP - 1e-9) next.push(k); } open = next; }
  for (const k in got) { const s = T.spells[k], S = SPELL[k]; s.r = got[k] / dt; s.m += got[k]; if (s.m >= S.cost) { s.m = 0; s.n++; if (T.id === 0) g.fx.push({ t: 'charged', spell: k, ui: 1 }); } }
  if (!T.shaman) {
    if (n > 0) { T.respawn -= dt; if (T.respawn <= 0) { const b = T.circle; if (heightAt(g, b.x, b.z) < 0.5) level(g, b.x, b.z, 3, 1.2, 1, 3); T.shaman = addUnit(g, T.id, 'shaman', b.x, b.z + 1); g.fx.push({ t: 'convert', x: b.x, z: b.z }); } }
    else { T.out = true; for (const b of g.buildings) if (b.t === T.id && b.type !== 'circle') b.razed = true; g.fx.push({ t: 'out', tribe: T.id, ui: 1 }); const left = g.tribes.filter(q => !q.out); if (g.winner == null) { if (left.length <= 1) g.winner = left.length ? left[0].id : 1; else if (T.id === 0 && !g.demo) g.winner = 1; } }
  }
}
function buildingStep(g, b, dt) {
  if (b.hitT > 0) b.hitT -= dt; if (b.burn > 0) { b.burn -= dt; hurtB(g, b, 11 * dt, b.burnBy); if (g.rand() < dt * 5) g.fx.push({ t: 'burn', x: b.x + g.rand() * 2 - 1, z: b.z + g.rand() * 2 - 1, high: 1 }); } if (b.razed) { b.hp -= b.max * dt / 2.5; b.hitT = 0.1; return; } if (b.done < 1) return;
  const n = b.inside.length;
  if (b.type === 'hut') {
    const T = g.tribes[b.t]; // naissance : proportionnelle aux habitants + 1, plus rapide dans une grande hutte
    if (T.pop < Math.min(T.room, g.popmax)) { b.breed += dt / HUT.birth[b.lvl] * STYLE[T.who].birth * (T.id ? [0.75, 1, 1.12][g.level] : 1) * (n + 1) / (HUT.cap[b.lvl] + 1); if (b.breed >= 1) { b.breed = 0; T.pop++; const p = door(b); addUnit(g, b.t, 'brave', p.x, p.z); g.fx.push({ t: 'born', x: b.x, z: b.z }); } }
    if (b.lvl < 3) {
      if (b.work) { if (n) { b.work += dt / 10 * (0.6 + n * 0.25); b.inside.forEach(u => { u.act = true; }); if (g.rand() < dt * 2) g.fx.push({ t: 'dust', x: b.x + g.rand() * 3 - 1.5, z: b.z + g.rand() * 3 - 1.5 }); } if (b.work >= 1) { b.lvl++; b.work = 0; b.up = 0; b.max += 130; b.hp = Math.min(b.max, b.hp + 130); g.fx.push({ t: 'built', x: b.x, z: b.z, tribe: b.t, type: 'hut', lvl: b.lvl }); } }
      else if (b.up < 1) { if (n) b.up = Math.min(1, b.up + dt / 38 * (0.7 + 0.3 * n / HUT.cap[b.lvl])); }
      else if (b.pile >= 3) { b.pile -= 3; b.work = 0.01; }
    }
  } else if (BUILD[b.type].makes && n && b.pile >= BUILD[b.type].vwood && vehiclesOf(g, b) < 3) {
    b.craft += dt / 14 * (0.5 + n * 0.25); if (b.craft >= 1) { b.craft = 0; b.pile -= BUILD[b.type].vwood; launch(g, b); }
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
function launch(g, b) {
  const type = BUILD[b.type].makes; let p = door(b, 1.6);
  if (type === 'boat') { let best = null, bd = 1e9; disc(b.x, b.z, 9, (i, d) => { if (g.sail[i] && d < bd) { bd = d; best = i; } }); if (best == null) return; p = { x: best & MK, z: best >> SH }; }
  g.vehicles.push({ id: g.nextId++, type, t: b.t, x: wrap(p.x), z: wrap(p.z), y: 0, rot: b.rot, r: 0.6, hp: VEH[type].hp, max: VEH[type].hp, inside: [], from: b, bld: true, veh: true, hitAt: -99 });
  g.fx.push({ t: 'launch', x: p.x, z: p.z, type, tribe: b.t });
}
function sendVehicle(g, v, x, z) {
  v.dest = { x: wrap(x), z: wrap(z) };
  if (v.type === 'balloon') { v.goal = v.dest; return true; }
  const f = field(g, v.x, v.z, g.sail, 1); let best = null, bd = 1e9;
  for (let i = 0; i < N * N; i++) if (f[i] < 65535) { const d = Math.hypot(wd(i & MK, x), wd(i >> SH, z)) + f[i] * 0.004; if (d < bd) { bd = d; best = i; } }
  if (best == null) return false; v.goal = { x: best & MK, z: best >> SH }; return true;
}
function unload(g, v) {
  const d = v.dest || v; let best = null, bd = 1e9;
  disc(v.x, v.z, v.type === 'boat' ? 6 : 3.5, i => { if (g.walk[i]) { const q = Math.hypot(wd(i & MK, d.x), wd(i >> SH, d.z)) + 0.3 * Math.hypot(wd(i & MK, v.x), wd(i >> SH, v.z)); if (q < bd) { bd = q; best = i; } } });
  if (best == null) return false; let i = 0; const out = [];
  while (v.inside.length) { const u = v.inside.pop(), p = { x: (best & MK) + Math.cos(i * 2.4) * 0.5 * Math.sqrt(i), z: (best >> SH) + Math.sin(i * 2.4) * 0.5 * Math.sqrt(i) }; i++; const q = g.walk[cell(p)] ? p : { x: best & MK, z: best >> SH }; u.inB = null; u.x = wrap(q.x); u.z = wrap(q.z); u.y = 0; set(u, 'idle'); out.push(u); }
  return out;
}
function vehicleStep(g, v, dt) {
  if (v.hitT > 0) v.hitT -= dt; const fly = v.type === 'balloon', spd = VEH[v.type].spd * dt; let up = 0;
  if (v.goal && (v.inside.length || !fly)) {
    const dx = wd(v.x, v.goal.x), dz = wd(v.z, v.goal.z), d = Math.hypot(dx, dz);
    if (d < 0.6) { v.goal = null; if (!fly && v.inside.length && g.walk[cell(v.dest)]) unload(g, v); if (fly) v.land = true; }
    else { let vx = dx / d, vz = dz / d; up = 1;
      if (!fly) { const f = field(g, v.goal.x, v.goal.z, g.sail, 1), cx = Math.round(v.x), cz = Math.round(v.z); let b = f[I(cx, cz)], bx = 0, bz = 0; for (const [i, j] of NB) { const q = f[I(cx + i, cz + j)]; if (q < b) { b = q; bx = i; bz = j; } } if (!bx && !bz && b) v.goal = null; else if (bx || bz) { vx = cx + bx - v.x; vz = cz + bz - v.z; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; } }
      if (!fly || v.y > 3) { v.x = wrap(v.x + vx * spd); v.z = wrap(v.z + vz * spd); }
      const a = Math.atan2(vx, vz); v.rot += Math.atan2(Math.sin(a - v.rot), Math.cos(a - v.rot)) * Math.min(1, dt * 4); }
  } else if (fly) v.goal = null;
  if (fly) { const over = g.H[cell(v)] < 0.05; if (over && !up) up = 1; v.y += clamp((up ? 5 : 0) - v.y, -2.5 * dt, 2.5 * dt); if (v.land && v.y < 0.2) { v.land = false; unload(g, v); } }
}

/* ---------- Sauvegarde : graphe d'objets aplati, terrain compacté ---------- */
const NOSAVE = new Set(['rand', 'fields', 'buckets', 'walk', 'sail', 'comp', 'jobs', 'fx', 'bmap', 'H', 'L', 'S', 'W']);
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
  return JSON.stringify({ v: 3, o: out, H: btoa(bin), L: sparse(g.L), S: sparse(g.S), W: sparse(g.W) });
}
function load(text) {
  const d = JSON.parse(text); if (d.v !== 3) throw Error('version'); const objs = d.o.map(v => Array.isArray(v) ? v[0] === 's' ? new Set(v.slice(1)) : [] : {}), dec = x => x && typeof x === 'object' ? objs[x.$] : x;
  d.o.forEach((v, i) => { if (Array.isArray(v)) { if (v[0] === 'a') for (let k = 1; k < v.length; k++) objs[i].push(dec(v[k])); } else for (const k in v) objs[i][k] = dec(v[k]); });
  const g = objs[0]; setSize(g.N || 128); const bin = atob(d.H), grid = l => { const a = new Float32Array(N * N); for (let i = 0; i < l.length; i += 2) a[l[i]] = l[i + 1]; return a; };
  g.H = new Float32Array(N * N); for (let i = 0; i < N * N; i++) g.H[i] = (bin.charCodeAt(i * 2) + bin.charCodeAt(i * 2 + 1) * 256 - 32768) / 800;
  Object.assign(g, { L: grid(d.L), S: grid(d.S), W: grid(d.W), walk: new Uint8Array(N * N), sail: new Uint8Array(N * N), comp: new Int16Array(N * N), bmap: new Int16Array(N * N), bVer: 1, bDone: 0, fields: new Map(), buckets: [], jobs: [], fx: [], rand: rng(Date.now()), texDirty: true });
  g.omens = g.omens || []; g.rings = g.rings || []; g.springs = g.springs || []; for (const t of g.tribes) t.aims = t.aims || []; g.popmax = g.popmax || 100; g.units = g.units.filter(u => !u.guard); for (const t of g.totems) t.guarded = false; for (const t of g.tribes) t.prio = null; // parties enregistrées avant cette version
  updateNav(g); return g;
}

/* ---------- Tribu adverse ---------- */
function brain(g, T, dt) {
  const B = T.brain; B.t -= dt; if (B.t > 0 || T.out) return; B.t = 1;
  const mine = g.units.filter(u => u.t === T.id && u.hp > 0 && !u.ghost), bl = g.buildings.filter(b => b.t === T.id), s = T.shaman, home = T.base, Y = STYLE[T.who];
  const cnt = k => bl.filter(b => b.type === k).length, braves = mine.filter(u => u.k === 'brave'), army = mine.filter(u => u.k !== 'brave' && u.k !== 'shaman' && u.k !== 'spy' && u.st !== 'man' && u.st !== 'ride' && !u.raid), spies = mine.filter(u => u.k === 'spy');
  if (g.tribes[B.foe] === T || !g.tribes[B.foe] || g.tribes[B.foe].out || !B.attacking && g.rand() < 0.02) { const l = g.tribes.filter(q => q !== T && !q.out); if (!l.length) return; B.foe = (!g.tribes[0].out && T.id && g.rand() < 0.45 ? g.tribes[0] : l[Math.floor(g.rand() * l.length)]).id; }
  const E = g.tribes[B.foe];
  const aim = k => T.aims.includes(k), T0 = g.tribes[0];
  if (aim('feud') && !B.attacking) { const l = g.tribes.filter(q => q !== T && q !== T0 && !q.out); if (l.length && g.time < 720) { B.foe = l[0].id; } }
  const E1 = g.tribes[B.foe];
  // S'étendre : une tour posée vers le prochain point d'intérêt, puis des huttes autour
  const posts = bl.filter(b => b.type === 'tower' && b.done >= 1 && dist(b, home) > 12);
  if (aim('expand') && g.time > 110 && g.time > (B.nextPost || 0) && posts.length < 4 && T.builds.includes('tower') && cnt('hut') >= 4) { const goal = g.springs.filter(p => p.by !== T.id && g.comp[cell(p)] === g.comp[cell(home)]).sort((a, b) => dist(a, home) - dist(b, home))[0] || E1.base; let best = null, bd = 1e9;
    for (let i = 0; i < 60; i++) { const from = g.rand() < 0.6 && posts.length ? posts[Math.floor(g.rand() * posts.length)] : home, a = g.rand() * 7, r = 9 + g.rand() * 8, p = { x: from.x + Math.cos(a) * r, z: from.z + Math.sin(a) * r }, d = dist(p, goal); if (d < bd && dist(p, home) > 13 && g.comp[cell(p)] === g.comp[cell(home)] && canPlace(g, 'tower', p.x, p.z, T.id)) { bd = d; best = p; } }
    B.nextPost = g.time + 45; if (best) place(g, T.id, 'tower', best.x, best.z, braves.filter(u => u.st === 'idle' || u.st === 'in').slice(0, 3)); }
  // Construire
  if (g.time > B.nextB && bl.filter(b => b.done < 1).length < (braves.length > 14 ? 2 : 1)) {
    const plan = Y.plan.filter(k => T.builds.includes(k)), have = {}; let want = null; if (cnt('hut') >= 7 && !plan.some(k => cnt(k) < plan.filter(q => q === k).length)) plan.push(...Array(10).fill('hut').slice(0, T.who === 2 ? 3 : 2).map(() => 'hut'));
    for (const p of plan) { have[p] = (have[p] || 0) + 1; if (cnt(p) < have[p]) { want = p; break; } }
    if (want) for (let i = 0; i < 70; i++) { const at = posts.length && g.rand() < 0.5 ? posts[Math.floor(g.rand() * posts.length)] : home, a = g.rand() * 7, r = (at === home ? 5 : 3.5) + g.rand() * (at === home ? 14 : 8), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r; if (g.comp[I(Math.round(x), Math.round(z))] === g.comp[cell(home)] && canPlace(g, want, x, z, T.id)) { B.nextB = g.time + [24, 15, 8][g.level]; place(g, T.id, want, x, z, braves.filter(u => u.st !== 'build' && u.st !== 'train' && u.st !== 'fetch').sort((p, q) => dist(p, { x, z }) - dist(q, { x, z })).slice(0, 4), Math.atan2(wd(x, home.x), wd(z, home.z))); break; } }
  }
  // Entraîner, en gardant assez de fidèles pour peupler les huttes
  const camps = bl.filter(b => b.done >= 1 && BUILD[b.type].trains && Y.kinds[BUILD[b.type].trains]);
  if (camps.length && braves.length > 9 + Math.min(8, cnt('hut')) && army.length + spies.length < Math.min(34, 3 + g.time / [36, 27, 18][g.level])) { const kinds = Y.kinds, k = b => mine.filter(u => u.k === BUILD[b.type].trains).length / kinds[BUILD[b.type].trains]; camps.sort((a, b) => k(a) - k(b)); if (camps[0].inside.length < 3) order(g, braves.filter(u => u.st === 'idle' || u.st === 'in' && u.inB && u.inB.type === 'hut').slice(0, 2), 'train', { b: camps[0] }); }
  for (const b of bl) if (b.type === 'tower' && b.done >= 1 && !b.inside.length) { const f = army.find(u => u.k === 'fire' && u.st === 'idle'); if (f) order(g, [f], 'man', { b }); }
  // Espions et raids en ballon (Cortinaires)
  const raze = u => { const b = g.buildings.filter(b => b.t === E.id && b.type !== 'circle' && b.type !== 'tower' && g.comp[cell(b)] === g.comp[cell(u)]).sort((p, q) => dist(p, u) - dist(q, u))[0]; if (b) order(g, [u], 'attack', { target: b }); return b; };
  if (g.time > B.attackAt * 0.8) for (const u of spies) if (u.st === 'idle' && g.rand() < 0.2) raze(u);
  for (const u of mine) if (u.raid && u.st === 'idle' && !u.tgt && !raze(u)) u.raid = false;
  for (const b of bl) if (b.type === 'hangar' && b.done >= 1 && !b.inside.length && vehiclesOf(g, b) < 2 && braves.length > 12) order(g, braves.filter(u => u.st === 'idle' || u.st === 'in' && u.inB.type === 'hut').slice(0, 2), 'enter', { b });
  if (g.time > B.attackAt * 0.8) for (const v of g.vehicles) if (v.t === T.id && v.type === 'balloon' && !v.goal && v.y < 0.3) {
    const coming = mine.filter(u => u.st === 'board' && u.o.v === v).length;
    if (v.inside.length >= 2 && !coming) { const q = g.buildings.filter(b => b.t === E.id && b.type === 'hut'); const b = q[Math.floor(g.rand() * q.length)] || E.circle; v.inside.forEach(u => { u.raid = true; }); const a = g.rand() * 7; sendVehicle(g, v, b.x + Math.cos(a) * 5, b.z + Math.sin(a) * 5); }
    else if (!coming && !v.inside.length && dist(v, home) < 26) { const l = army.filter(u => u.k === 'fire' && u.st === 'idle').slice(0, 3); if (l.length > 1) order(g, l, 'board', { v }); }
    else if (!coming && v.inside.length === 1) unload(g, v);
  }
  // Sources : un détachement part prendre la plus proche qui n'est pas à elle
  if (!B.attacking && g.springs.length && g.time > (aim('spring') ? 130 : 300) + g.level * -20 && army.length >= 5 && g.time > (B.nextSpring || 0)) { const p = g.springs.filter(p => p.by !== T.id && g.comp[cell(p)] === g.comp[cell(home)] && (aim('spring') || dist(p, home) < 45)).sort((a, b) => dist(a, home) - dist(b, home))[0]; if (p) { B.nextSpring = g.time + (aim('spring') ? 45 : 90); const n = (aim('spring') ? 5 : 3) - army.filter(u => u.post === p).length; if (n > 0) order(g, army.filter(u => u.st === 'idle' && !u.tgt && !u.post).slice(0, n), 'move', { x: p.x, z: p.z, post: p }); } }
  // Harceler : quelques unités rapides brûlent une hutte isolée
  if (aim('raid') && !B.attacking && g.time > B.attackAt * 0.6 && g.time > (B.nextRaid || 0) && army.length >= 7) { const h = g.buildings.filter(b => b.t === E1.id && b.type === 'hut' && g.comp[cell(b)] === g.comp[cell(home)]).sort((a, b) => dist(b, E1.base) - dist(a, E1.base))[0]; if (h) { B.nextRaid = g.time + 80; const l = army.filter(u => u.st === 'idle' && !u.tgt).slice(0, 4); l.forEach(u => { u.raid = true; }); order(g, l, 'attack', { target: h }); } }
  // Statue disputée : la rivale la plus proche vient y prier
  const D = g.totems.find(t => t.disputed && t.left && t.rival === T.id); if (D && !B.attacking && g.time > [260, 170, 110][g.level] && !(D.cool > g.time)) { const there = mine.filter(u => u.st === 'pray').length; if (there < 4) order(g, army.filter(u => u.st === 'idle' && !u.tgt && !u.post).slice(0, 4 - there), 'pray', { t: D }); }
  // Défendre
  const threat = g.units.find(u => foeOf(u, T.id) && u.hp > 0 && u.st !== 'listen' && !u.inB && dist(u, home) < 22 && !(u.inv > 0) && !(u.k === 'spy' && u.reveal <= 0));
  if (threat) order(g, army.filter(u => u.st === 'idle'), 'move', { x: threat.x, z: threat.z });
  // Attaquer
  if (!B.attacking && g.time > B.attackAt && army.length >= B.army) { B.attacking = true; B.wave++; B.since = g.time; }
  if (B.attacking) {
    const ref = army[0] || s, by = (a, b) => dist(a, ref) - dist(b, ref);
    if (!ref || army.length < 3 || g.time - B.since > 190) { B.attacking = false; B.attackAt = g.time + [130, 80, 45][g.level] * Y.pause; B.army = Math.min(26, B.army + 3); order(g, army, 'move', { x: home.x, z: home.z + 5 }); if (s) order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 }); }
    else {
      const prey = aim('hunt') && E.shaman && !E.shaman.inB && !(E.shaman.inv > 0) && g.comp[cell(E.shaman)] === g.comp[cell(ref)] && dist(E.shaman, ref) < 45 ? E.shaman : null;
      const goal = prey || g.buildings.filter(b => b.t === E.id && b.type !== 'circle').sort(by)[0] || g.units.filter(u => u.t === E.id && u.hp > 0 && !u.inB).sort(by)[0] || E.base;
      const free = army.filter(u => (u.st === 'idle' || u.st === 'pray') && !u.tgt);
      if (free.length) { if (g.comp[cell(ref)] === g.comp[cell(goal)]) { if (goal.hp > 0) order(g, free.filter(u => dist(u, goal) < 9), 'attack', { target: goal }); order(g, free.filter(u => dist(u, goal) >= 9), 'move', { x: goal.x, z: goal.z }); } else order(g, free, 'move', { x: goal.x, z: goal.z }); }
      if (s && s.st !== 'cast') { const lead = army.slice().sort((a, b) => dist(a, goal) - dist(b, goal))[Math.floor(army.length / 2)]; if (lead && g.comp[cell(lead)] === g.comp[cell(goal)] && dist(s, lead) > 5) order(g, [s], 'move', { x: lead.x, z: lead.z, calm: 1 }); }
    }
  }
  // Chamane
  if (!s || s.st === 'cast' || s.air || s.st === 'ride') return;
  const c = T.spells, foes = [], pals = []; near(g, s.x, s.z, 15, u => { if (foeOf(u, T.id) && u.st !== 'listen' && !(u.inv > 0)) foes.push(u); else if (u.t === T.id && u.k !== 'brave' && dist(u, s) < 6) pals.push(u); });
  foes.sort((a, b) => dist(a, s) - dist(b, s));
  const b = g.buildings.find(b => b.t !== T.id && !g.tribes[b.t].out && b.type !== 'circle' && dist(b, s) < 17), es = foes.find(u => u.k === 'shaman'), cast = (k, p) => castOrder(g, T.id, k, p.x, p.z), back = () => order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 });
  if (s.hp < 60 && dist(s, home) > 10) back();
  else if (foes.length && dist(foes[0], s) < 6 && c.blast.n) cast('blast', foes[0]);
  else if (es && c.lightning.n) cast('lightning', es);
  else if ((foes.length > 3 || b) && pals.length > 4 && c.shield.n && !(pals[0].shield > 0)) cast('shield', s);
  else if (foes.length > (T.who === 1 ? 1 : 4) && pals.length > (T.who === 1 ? 2 : 4) && c.rage.n && !(pals[0].rage > 0)) cast('rage', s);
  else if (foes.length > 5 && c.angel.n) cast('angel', foes[0]);
  else if (T.who === 3 && B.attacking && !foes.length && pals.length > 3 && c.invis.n && !(pals[0].inv > 0) && dist(s, E.base) < 40) cast('invis', s);
  else if (foes.length > (T.who === 2 ? 2 : 4) && c.hypno.n) cast('hypno', foes[Math.min(2, foes.length - 1)]);
  else if (b && g.rand() < (T.who === 3 ? 0.6 : 0.35) && ['volcano', 'erosion', 'tornado', 'quake', 'firestorm'].some(k => c[k].n)) { const l = ['volcano', 'erosion', 'tornado', 'quake', 'firestorm'].filter(k => c[k].n); cast(l[Math.floor(g.rand() * l.length)], b); }
  else if (foes.length > 2 && c.swarm.n && !g.swarms.some(w => w.t === T.id)) cast('swarm', foes[1]);
  else if (foes.length > 4 && c.swamp.n && dist(foes[2], s) > 5) cast('swamp', foes[2]);
  else if (foes.length > 1 && c.lightning.n > 1) cast('lightning', foes[0]);
  else if (foes.length > 3 && c.ghost.n) cast('ghost', s);
  else if (B.attacking && T.allow.has('bridge') && g.comp[cell(s)] && g.comp[cell(s)] !== g.comp[cell(E.base)]) { // île en île, par ponts successifs
    const p = reachable(g, s, E.base.x, E.base.z); if (dist(s, p) > 1.6) order(g, [s], 'move', { x: p.x, z: p.z, calm: 1 }); else if (c.bridge.n) { const d = dist(s, E.base), k = Math.min(1, 14 / d); cast('bridge', { x: s.x + wd(s.x, E.base.x) * k, z: s.z + wd(s.z, E.base.z) * k }); } }
  else if (!B.attacking && c.convert.n) { let w = null, wdm = 46; for (const u of g.units) if (u.t === WILD && g.comp[cell(u)] === g.comp[cell(s)] && !g.tribes.some(q => q !== T && !q.out && dist(u, q.base) < dist(u, home) + 6)) { const d = dist(u, s); if (d < wdm) { wdm = d; w = u; } } if (w) cast('convert', w); else if (dist(s, home) > 7 && s.st === 'idle') back(); }
  else if (!B.attacking && dist(s, home) > 7 && s.st === 'idle') back();
}


/* ---------- Un pas de simulation ---------- */
function step(g, dt) {
  g.time += dt; g.fieldN = 2; hash(g);
  if (g.bDone !== g.bVer) { g.bDone = g.bVer; g.bmap.fill(0); g.buildings.forEach((b, n) => { if (b.type !== 'circle') disc(b.x, b.z, b.r + 0.9, i => { g.bmap[i] = n + 1; }); }); }
  for (const T of g.tribes) { tribeStep(g, T, dt); if (T.ai && g.winner == null) brain(g, T, dt); }
  for (const b of g.buildings) buildingStep(g, b, dt);
  for (const t of g.totems) t.pray = [];
  for (const v of g.vehicles) vehicleStep(g, v, dt);
  for (const u of g.units) if (u.hp > 0) unitStep(g, u, dt);
  preach(g, dt);
  // Écartement
  const shove = (o, a, b, k) => { const x = wrap(o.x + a * k), z = wrap(o.z + b * k); if (g.walk[I(Math.round(x), Math.round(z))]) { o.x = x; o.z = z; } };
  for (const u of g.units) if (!u.inB && !u.air && u.hp > 0) near(g, u.x, u.z, 0.84, (o, d) => { // les unités à l'arrêt cèdent le passage à celles qui marchent
    if (o.id <= u.id || o.air) return; const m = u.moving, n = o.moving, R = m && n ? 0.55 : 0.84; if (d >= R) return;
    const a = d ? wd(u.x, o.x) / d : Math.cos(u.id), b = d ? wd(u.z, o.z) / d : Math.sin(u.id), k = (R - d) * 0.25;
    if (m === n) { shove(o, a, b, k); shove(u, -a, -b, k * 0.5); } else if (m) shove(o, a - b * 0.6, b + a * 0.6, k * 2); else shove(u, -a - b * 0.6, -b + a * 0.6, k * 2); });
  for (const u of g.units) if (u.st === 'idle' && !u.inB && !u.air) { const b = g.buildings[g.bmap[cell(u)] - 1]; if (b && b.done > 0.3) { const ox = wd(b.x, u.x), oz = wd(b.z, u.z), q = Math.hypot(ox, oz) || 0.01; if (q < b.r + 0.3) { const p = { x: wrap(u.x + ox / q * dt * 2.5), z: wrap(u.z + oz / q * dt * 2.5) }; if (g.walk[cell(p)]) { u.x = p.x; u.z = p.z; } } const e = door(b, 0.7), dx = wd(e.x, u.x), dz = wd(e.z, u.z), w = Math.hypot(dx, dz) || 0.01; if (w < 1.15) { const s = dx * Math.cos(b.rot) - dz * Math.sin(b.rot) > 0 ? 1 : -1; shove(u, Math.cos(b.rot) * s, -Math.sin(b.rot) * s, dt * 2); } } }
  for (let i = g.jobs.length - 1; i >= 0; i--) if (g.jobs[i](dt)) g.jobs.splice(i, 1);
  // Projectiles
  for (let i = g.shots.length - 1; i >= 0; i--) { const s = g.shots[i]; let end = false;
    if (s.kind === 'meteor') { s.y -= 20 * dt; if (s.y <= Math.max(0, heightAt(g, s.x, s.z))) { end = true; g.fx.push({ t: 'boom', x: s.x, z: s.z }); areaHurt(g, s.x, s.z, 2.2, 60, 95, s.t, 5); disc(s.x, s.z, 1.5, i => { if (g.H[i] > 0) { g.S[i] = 1; } }); g.texDirty = true; } }
    else { const T = s.target, ty = heightAt(g, T.x, T.z) + (T.y || 0) + 0.6, dx = wd(s.x, T.x), dz = wd(s.z, T.z), dy = ty - s.y, d = Math.hypot(dx, dz, dy), m = 13 * dt;
      if (d < m + 0.3 || T.hp <= 0) { end = true; g.fx.push({ t: 'burn', x: s.x, z: s.z }); if (T.hp > 0 && T.t !== s.t) { if (T.bld) { hurtB(g, T, s.dmg * 1.3, s.t); if (s.dmg && g.rand() < 0.2) burn(T, s.t); } else { hurt(g, T, s.dmg, s.t); if (!T.inB && !T.air && T.st !== 'drown' && g.rand() < 0.3) fling(g, T, dx / (d || 1) * 3 + g.rand() - 0.5, 3.4, dz / (d || 1) * 3 + g.rand() - 0.5); } } }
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
  for (const s of g.swarms) { s.life -= dt; let q = null, bd = 9; near(g, s.x, s.z, 9, (u, d) => { if (!foeOf(u, s.t)) return; if (d < bd) { bd = d; q = u; } if (d < SPELL.swarm.r) { hurt(g, u, 8 * dt, s.t, 1); if (u.k !== 'shaman' && !u.shield && !u.air && !u.inB && u.st !== 'listen' && !u.fleeing && g.rand() < dt * 1.5) { const a = g.rand() * 7, p = { x: u.x + Math.cos(a) * 6, z: u.z + Math.sin(a) * 6 }; if (g.walk[cell(p)]) set(u, 'move', { x: p.x, z: p.z, calm: 1 }); } } }); for (const b of g.buildings) if (b.t !== s.t && b.type !== 'circle' && dist(b, s) < SPELL.swarm.r + b.r) { hurtB(g, b, 12 * dt, s.t); if (b.inside.length && g.rand() < dt) { const u = b.inside[0]; leave(u); set(u, 'idle'); } } if (q) { const d = Math.max(0.1, bd); s.x = wrap(s.x + wd(s.x, q.x) / d * 1.7 * dt); s.z = wrap(s.z + wd(s.z, q.z) / d * 1.7 * dt); } }
  g.swarms = g.swarms.filter(s => s.life > 0);
  for (const a of g.angels) { a.life -= dt; a.cd -= dt; let q = a.tgt; if (!q || q.hp <= 0 || !foeOf(q, a.t) || q.inB || q.bld) { q = null; let bd = 40; for (const u of g.units) if (foeOf(u, a.t) && u.hp > 0 && !u.inB && !(u.inv > 0)) { const d = dist(a, u); if (d < bd) { bd = d; q = u; } } if (!q) { let bd = 40; for (const b of g.buildings) if (b.t !== a.t && b.type !== 'circle' && !b.razed) { const d = dist(a, b); if (d < bd) { bd = d; q = b; } } } a.tgt = q; }
    const h = q ? 1.8 : 7; a.y += clamp(Math.max(0, heightAt(g, a.x, a.z)) + h - a.y, -9 * dt, 6 * dt); if (q) { const dx = wd(a.x, q.x), dz = wd(a.z, q.z), d = Math.hypot(dx, dz) || 1; a.yaw = Math.atan2(dx, dz); const m = Math.min(d, 7 * dt); a.x = wrap(a.x + dx / d * m); a.z = wrap(a.z + dz / d * m); if (d < 1.2 && a.cd <= 0) { a.cd = 0.75; if (q.bld) hurtB(g, q, 90, a.t); else hurt(g, q, 170, a.t, 1); g.fx.push({ t: 'reap', x: q.x, z: q.z }); } } }
  g.angels = g.angels.filter(a => a.life > 0);
  if (g.meteors) { g.metT = (g.metT || g.meteors) - dt; if (g.metT <= 0) { g.metT = g.meteors * (0.6 + g.rand() * 0.8); for (let i = 0; i < 40; i++) { const p = { x: g.rand() * N, z: g.rand() * N }; if (g.walk[cell(p)] && !g.tribes.some(t => dist(t.base, p) < 14)) { for (let k = 0; k < 4; k++) meteor(g, -1, p.x + g.rand() * 6 - 3, p.z + g.rand() * 6 - 3); break; } } } }
  // Sources : la tribu seule autour la capte en 6 s et la garde ensuite, même en partant
  if ((g.sprT = (g.sprT || 0) - dt) <= 0) { g.sprT = 0.5; for (const p of g.springs) { const c = {}; near(g, p.x, p.z, 4.5, u => { if (u.t !== WILD && !u.ghost && u.st !== 'listen') c[u.t] = (c[u.t] || 0) + 1; }); const l = Object.keys(c); if (p.by >= 0 && g.tribes[p.by].out) p.by = -1;
    if (l.length === 1 && +l[0] !== p.by) { if (p.claim !== +l[0]) { p.claim = +l[0]; p.hold = 0; } p.hold += 0.5 / 6; if (p.hold >= 1) { const old = p.by; p.by = p.claim; p.hold = 0; g.fx.push({ t: 'spring', x: p.x, z: p.z, tribe: p.by, old }); } } else p.hold = Math.max(0, p.hold - 0.08); } }
  // Totems : la tribu la plus nombreuse en prière reçoit un sort en cadeau
  for (const T of g.totems) if (T.left) { let t = -1, a = 0, b = 0; T.pray.forEach((n, i) => { if (n > a) { b = a; a = n; t = i; } else if (n > b) b = n; }); if (t >= 0 && a > b) { if (T.by !== t) { T.by = t; T.prog = 0; if (T.disputed && t === T.rival) g.fx.push({ t: 'contest', tribe: t, x: T.x, z: T.z, ui: 1 }); } T.prog += Math.min(12, a - b) * dt / (T.statue ? t ? 260 : 130 : 380); if (T.prog >= 1 && T.statue && t) { T.prog = 0; T.by = -1; T.cool = g.time + 110; const q = g.tribes[t], k = T.gifts[0].b || SPELL[T.gifts[0].id].cost > 400 ? 'lightning' : T.gifts[0].id; q.spells[k].n++; for (const u of g.units) if (u.t === t && u.st === 'pray') set(u, 'idle'); g.fx.push({ t: 'robbed', tribe: t, x: T.x, z: T.z, spell: k }); } else if (T.prog >= 1 && T.statue) { T.left = 0; const q = g.tribes[t]; for (const x of T.gifts) if (x.b) { if (!q.builds.includes(x.id)) q.builds.push(x.id); } else { q.allow.add(x.id); if (SPELL[x.id].cost < 500) q.spells[x.id].n = Math.max(1, q.spells[x.id].n); } g.fx.push({ t: 'learn', x: T.x, z: T.z, tribe: t, gifts: T.gifts }); } else if (T.prog >= 1) { T.prog = 0; T.left--; g.tribes[t].spells[T.gift].n += T.gift === 'arma' || T.gift === 'angel' || T.gift === 'volcano' ? 1 : 2; g.fx.push({ t: 'totem', x: T.x, z: T.z, tribe: t, gift: T.gift }); } } }
  // Sol
  g.lavaT += dt; if (g.lavaT > 0.1) { g.lavaT = 0; if (g.lavaOn) lavaStep(g); }
  g.navT += dt; if (g.navT > 0.25) { const e = g.navT; g.navT = 0; if (g.navDirty) updateNav(g); groundCheck(g); let ch = false; for (let i = 0; i < N * N; i++) { if (g.W[i] > 0) { g.W[i] = Math.max(0, g.W[i] - e); ch = ch || !g.W[i]; } if (g.S[i] > 0 && !g.L[i]) { g.S[i] = Math.max(0, g.S[i] - e * 0.012); ch = ch || g.rand() < 0.01; } } if (ch) g.texDirty = true; }
  // Arbres
  g.treeT += dt; if (g.treeT > 2.5) { g.treeT = 0; for (const t of g.trees) { if (t.size > 0 && t.size < 4) t.size = Math.min(4, t.size + 0.05); if (g.H[cell(t)] < 0.05 || g.L[cell(t)] > 0.1) t.size = 0; } if (g.trees.length < g.maxTrees && g.trees.length) { const p = g.trees[Math.floor(g.rand() * g.trees.length)], a = g.rand() * 7, q = { x: wrap(p.x + Math.cos(a) * 2), z: wrap(p.z + Math.sin(a) * 2) }; if (p.size > 1.5 && g.H[cell(q)] > 0.5 && g.H[cell(q)] < 4.5 && !g.buildings.some(b => dist(b, q) < b.r + 1.5)) addTree(g, q.x, q.z, 0.4); } }
  g.trees = g.trees.filter(t => t.size > 0.2 || t.claims > 0 && t.size > 0);
  // Morts
  for (const b of g.buildings) if (b.hp <= 0) { while (b.inside.length) { const u = b.inside[0]; leave(u); set(u, 'idle'); } g.fx.push({ t: 'fall', x: b.x, z: b.z, tribe: b.t }); }
  for (const v of g.vehicles) if (v.hp <= 0) { const y = v.y; for (const u of [...v.inside]) { u.inB = null; set(u, 'idle'); fling(g, u, g.rand() * 4 - 2, 3, g.rand() * 4 - 2); u.y = Math.max(u.y, y); u.air = true; } v.inside = []; g.fx.push({ t: 'fall', x: v.x, z: v.z, tribe: v.t }); }
  if (g.vehicles.some(v => v.hp <= 0)) g.vehicles = g.vehicles.filter(v => v.hp > 0);
  if (g.buildings.some(b => b.hp <= 0)) { g.buildings = g.buildings.filter(b => b.hp > 0); g.bVer++; }
  let dead = false;
  for (const u of g.units) if (u.hp <= 0) { dead = true; if (u.tree) { u.tree.claims--; u.tree = null; } leave(u); g.fx.push({ t: u.ghost !== 0 ? 'ghost' : 'die', x: u.x, z: u.z, tribe: u.t, k: u.k, yaw: u.yaw, y: u.y, wet: u.st === 'drown' }); if (u.ghost) { continue; } if (u.t < WILD) { const T = g.tribes[u.t]; T.lost++; if (u.lastBy != null && u.lastBy !== u.t) g.tribes[u.lastBy].kills++; if (u === T.shaman) { T.shaman = null; T.respawn = 14; g.fx.push({ t: 'shamandead', tribe: u.t, by: u.lastBy, ui: 1 }); } } }
  if (dead) g.units = g.units.filter(u => u.hp > 0);
}


root.Sim = { mapOf, PLAN, SPRING, inLand, landR, knownAt, lessons, save, load, STYLE, WILD, KIND, BUILD, SPELL, VEH, HUT, MAPS, UNLOCK, known, ALLB, ALLS, POPMAX, wrap, wd, dist, heightAt, clamp, terrain, newGame, step, order, place, canPlace, castOrder, castRange, housing, pop, leave, near, sendVehicle, unload, pileNeed, vehiclesOf, door };
})(typeof window !== 'undefined' ? window : globalThis);
