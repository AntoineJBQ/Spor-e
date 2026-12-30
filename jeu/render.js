/* Sporée : affichage. La grille plate est enroulée autour d'une sphère centrée sur la caméra,
   donc la planète est toujours vue « du dessus » et les règles restent en 2D. */
(function () {
'use strict';
const T3 = THREE, { wrap, wd, heightAt } = Sim;
let N = 128, NS = 7; // taille du monde affiché
let R = 40, atmo; // rayon apparent : grand de près (sol presque plat), petit de loin (planète entière)
const PAL = ['#3f7de8', '#e23b2e', '#f2b632', '#9a5be0'], COL = [...PAL]; // PAL : par tempérament, COL : par tribu de la partie
// Ambiance de chaque planète : sable x2, herbe x2, hauteurs, roche, eau claire, eau profonde, ciel, halo, soleil, arbre, touffes, particules
const BIOME = {
  prairie:    { p: ['#edc47a', '#fadb99', '#5c9e45', '#85bd52', '#a8b35c', '#8a7568', '#4dc7bd', '#0f5c80'], sky: '#231226', halo: [1, 0.62, 0.5], sun: '#fff0cf', tree: 'pine', tuft: ['#ffd84d', '#ff8fb4', '#ffffff'], air: ['#fff3c0', 'pollen'] },
  tropique:   { p: ['#f8dca0', '#fff0c8', '#4fae5a', '#8fd05a', '#6fa84e', '#9a7f66', '#5fe0d0', '#0a7a9a'], sky: '#0d2f3e', halo: [0.5, 0.95, 1], sun: '#fff6dc', tree: 'palm', tuft: ['#ff5e6c', '#ffb02e', '#ffffff'], air: ['#ffffff', 'pollen'] },
  desert:     { p: ['#e6b56a', '#f3c987', '#d99a52', '#e8b266', '#c9803f', '#9c5a3c', '#58c4b0', '#17687a'], sky: '#3a1720', halo: [1, 0.55, 0.3], sun: '#ffe2ae', tree: 'cactus', tuft: ['#7f9a4a', '#a9a552', '#d9643a'], air: ['#f3c987', 'sand'] },
  neige:      { p: ['#c9d3dc', '#e6edf2', '#cfdde6', '#e4edf3', '#bccfde', '#7c8799', '#7fd0e6', '#1a4f7d'], sky: '#132238', halo: [0.6, 0.85, 1], sun: '#d3def0', tree: 'snow', tuft: ['#9fb8c9', '#7d95a8', '#c4dbe8'], air: ['#ffffff', 'snow'] },
  automne:    { p: ['#a98a5a', '#c2a26c', '#b0803a', '#c9a044', '#a3622f', '#6e5a50', '#6fae8a', '#264f4a'], sky: '#2b1a14', halo: [1, 0.7, 0.35], sun: '#ffdca6', tree: 'autumn', tuft: ['#d9572e', '#e8b13a', '#8c3b2a'], air: ['#e8873a', 'leaf'] },
  volcan:     { p: ['#5a4a48', '#766058', '#4f4a4c', '#66605e', '#7a5a50', '#3c3236', '#d98a5a', '#7a2f2a'], sky: '#1f0d10', halo: [1, 0.35, 0.18], sun: '#ffcaa0', tree: 'burnt', tuft: ['#ff7a1a', '#8a8078', '#5b5250'], air: ['#ff9a3c', 'ember'] },
  crepuscule: { p: ['#d9a8b8', '#f0c8cc', '#3f8f86', '#62b39c', '#7a6fb8', '#5e4d7a', '#e59ac0', '#5a3a86'], sky: '#1c0f33', halo: [0.95, 0.5, 0.95], sun: '#ffd9e6', tree: 'giant', tuft: ['#8ff0dc', '#ffd84d', '#f7a8e0'], air: ['#8ff0dc', 'pollen'] }
};
const cam = { x: 34, z: 36, yaw: 0, dist: 30, h: 2, tx: null };
let renderer, scene, camera, sun, tex, data, g, terrain, water, uni, inst = {}, ghosts = {}, terr, terrTex, parts = [], partMesh, decor = [], lastG = null, bio = BIOME.prairie, hemi, offset = 0, bolts = [], time = 0, shake = 0, flash;

/* ---------- Projection carte vers sphère ---------- */
const m4 = new T3.Matrix4(), qa = new T3.Quaternion(), qb = new T3.Quaternion(), v = new T3.Vector3(), sv = new T3.Vector3(), ax = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0);
function project(x, z, h, out) {
  const dx = wd(cam.x, x), dz = wd(cam.z, z), d = Math.hypot(dx, dz), t = d / R, r = R + h, k = d > 1e-4 ? Math.sin(t) * r / d : r / R;
  return out.set(dx * k, r * Math.cos(t) - R, dz * k);
}
function matrix(x, z, h, yaw, sx, sy, sz, lean) {
  const dx = wd(cam.x, x), dz = wd(cam.z, z), d = Math.hypot(dx, dz);
  project(x, z, h, v); if (d > 1e-4) ax.set(dz / d, 0, -dx / d); else ax.set(1, 0, 0);
  qa.setFromAxisAngle(ax, d / R); qb.setFromAxisAngle(UP, yaw); qa.multiply(qb);
  if (lean) { qb.setFromAxisAngle(ax.set(1, 0, 0), lean); qa.multiply(qb); }
  return m4.compose(v, qa, sv.set(sx, sy, sz));
}

/* ---------- Petites formes low-poly fusionnées ---------- */
const cyl = (a, b, h, n = 7) => new T3.CylinderGeometry(a, b, h, n), dome = (r, n = 8) => new T3.SphereGeometry(r, n, 4, 0, Math.PI * 2, 0, Math.PI / 2), box = (a, b, c) => new T3.BoxGeometry(a, b, c), ball = r => new T3.IcosahedronGeometry(r, 0), cone = (r, h, n = 7) => new T3.ConeGeometry(r, h, n);
function merge(list) { // [forme, couleur, teinte de tribu 0/1, x, y, z, échelle, rx, rz]
  const P = [], C = [], T = [], c = new T3.Color(), nrm = [];
  for (const [geo, col, tint, x = 0, y = 0, z = 0, s = [1, 1, 1], rx = 0, rz = 0] of list) {
    const q = geo.index ? geo.toNonIndexed() : geo; q.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, 0, rz)), new T3.Vector3(...s)));
    q.computeVertexNormals(); const p = q.attributes.position; c.set(col);
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(c.r, c.g, c.b); T.push(tint); nrm.push(q.attributes.normal.getX(i), q.attributes.normal.getY(i), q.attributes.normal.getZ(i)); }
  }
  const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(nrm, 3)); o.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); o.setAttribute('tint', new T3.Float32BufferAttribute(T, 1)); return o;
}
const CREAM = '#f3e3c3', DARK = '#3b2620', WOOD = '#8a5a35', WHITE = '#fff8e8', STONE = '#a59b93';
const eyes = (y, z, s = 0.045) => [[ball(s), '#1c1210', 0, -0.09, y, z], [ball(s), '#1c1210', 0, 0.09, y, z]];
const spots = (r, y, l) => l.map(([a, e, s]) => [ball(s), WHITE, 0, Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r * 0.8, Math.sin(a) * Math.cos(e) * r]);
/* Quatre espèces : 0 Lactaires (chapeau creux à cercles), 1 Amanites (dôme à verrues et anneau), 2 Girolles (entonnoir), 3 Cortinaires (cône pointu et voile).
   cap(rayon, hauteur du bas du chapeau, x, z, aplatissement) renvoie les formes du chapeau de l'espèce en cours */
let SP = 0; const NSP = 8, STEM0 = ['#dfe7f2', '#fffaf0', '#f7d794', '#e2d3ee', '#f0dcae', '#f4e8cf', '#f7f3ea', '#d8e6e0'], STEM = [...STEM0], tallCap = () => SP === 3 || SP === 5 || SP === 6, GILL = ['#b9c8e6', '#efe2cf', '#f2b85c', '#b79ad0'];
const ringG = (r, t, n = 10) => new T3.TorusGeometry(r, t, 4, n).rotateX(Math.PI / 2);
/* Les motifs vifs (cercles, verrues, stries) sont réservés aux combattants. Bâtiments, fidèles et décor ont le même chapeau ton sur ton : l'œil trouve les troupes d'abord. */
let CALM = false; const mixC = (a, b, k) => '#' + new T3.Color(a).lerp(new T3.Color(b), k).getHexString();
function cap(...a) { const l = cap0(...a); return !CALM ? l : l.map(q => q[2] ? q : SP === 0 ? [q[0], q[1] === '#33527f' ? '#8f8f8f' : '#cdcdcd', 1, ...q.slice(3)] : [q[0], mixC(q[1], '#8a7f7a', 0.32), 0, ...q.slice(3)]); }
const LOUD = new Set(['warrior', 'fire', 'preacher', 'shaman', 'spy']), shape = k => { CALM = STYLED.includes(k) && !LOUD.has(k); const l = SHAPES[k](); CALM = false; return l; };
const brim = (r, y, col, t = 0.07) => [[ringG(r * (SP === 6 ? 1 : 1.08), t, 12), col, 0, 0, y + r * (SP === 2 ? 0.74 : 0.08)]]; // liseré du métier, lisible d'en haut
function cap0(r, y, x = 0, z = 0, f = 0.8) {
  if (SP === 4) return [[dome(r * 1.04, 10), '#fff', 1, x, y + r * 0.16, z, [1, f * 1.05, 1]], [ringG(r * 0.96, r * 0.12, 11), '#fff', 1, x, y + r * 0.16, z], [cyl(r * 0.94, r * 0.66, r * 0.26, 11), '#e9c94f', 0, x, y + r * 0.02, z], [new T3.IcosahedronGeometry(r * 0.2, 0), '#fff', 0, x - r * 0.35, y + r * (0.16 + f * 0.86), z + r * 0.3, [1.4, 0.25, 1]]]; // bolet : coussin épais, pores jaunes
  if (SP === 5) return [[new T3.IcosahedronGeometry(r * 0.86, 1), '#fff', 1, x, y + r * 0.92, z, [1, 1.3, 1]], ...[...Array(17)].map((_, i) => { const h = 0.93 - i / 16 * 1.6, q = Math.sqrt(Math.max(0, 1 - h * h)), a = i * 2.4; return [new T3.IcosahedronGeometry(r * 0.2, 0), '#4a3524', 0, x + Math.cos(a) * q * r * 0.79, y + r * 0.92 + h * r * 1.04, z + Math.sin(a) * q * r * 0.79, [1, 1.25, 1]]; })]; // morille : alvéoles
  if (SP === 6) return [[cyl(r * 0.5, r * 0.84, r * 1.35, 10), '#fff', 1, x, y + r * 0.62, z], [dome(r * 0.5, 9), '#fff', 1, x, y + r * 1.28, z, [1, 0.9, 1]], [cyl(r * 0.86, r * 0.8, r * 0.14, 10), '#221a26', 0, x, y - r * 0.05, z], ...[...Array(15)].map((_, i) => { const l = i % 3, a = i * 2.094 / 5 * 2 + l * 0.6, R2 = r * (0.8 - l * 0.13); return [cone(r * 0.13, r * 0.34, 4), '#fff8ea', 0, x + Math.cos(a) * R2, y + r * (0.25 + l * 0.4), z + Math.sin(a) * R2, [1, 1, 1], Math.PI]; })]; // coprin : cloche à mèches, bord d'encre
  if (SP === 7) return [[cyl(r * 0.34, r * 1, r * 0.72, 12), '#fff', 1, x, y + r * 0.36, z], [dome(r * 0.35, 9), '#fff', 1, x, y + r * 0.71, z], [cyl(r * 0.94, r * 0.4, r * 0.1, 12), '#b8ffe9', 0, x, y - r * 0.03, z], ...[...Array(9)].map((_, i) => { const a = i * 0.698; return [cyl(r * 0.022, r * 0.04, r * 0.78, 4), '#eafff8', 0, x + Math.cos(a) * r * 0.69, y + r * 0.37, z + Math.sin(a) * r * 0.69, [1, 1, 1], Math.sin(a) * -0.74, Math.cos(a) * 0.74]; }), ...[0, 1, 2, 3, 4].map(i => [ball(r * 0.09), '#b8ffe9', 0, x + Math.cos(i * 1.257) * r * 0.98, y - r * 0.08, z + Math.sin(i * 1.257) * r * 0.98])]; // mycène : cloche striée et gouttes luisantes
  if (SP === 1) return [[dome(r, 10), '#fff', 1, x, y, z, [1, f * 1.12, 1]], [cyl(r * 0.98, r * 0.6, r * 0.08, 10), GILL[1], 0, x, y - r * 0.03, z], ...[[0.4, 0.5, 0.15], [1.7, 0.35, 0.13], [2.9, 0.6, 0.15], [4.1, 0.3, 0.13], [5.3, 0.55, 0.15], [1, 1.25, 0.16]].map(([a, e, q]) => [new T3.IcosahedronGeometry(r * q, 0), WHITE, 0, x + Math.cos(a) * Math.cos(e) * r * 0.97, y + Math.sin(e) * r * f * 1.12, z + Math.sin(a) * Math.cos(e) * r * 0.97, [1, 0.7, 1]])];
  if (SP === 2) return [[cyl(r * 1.12, r * 0.34, r * 0.85, 9), '#fff', 1, x, y + r * 0.3, z], [cyl(r * 0.8, r * 0.95, r * 0.06, 9), '#a8a8a8', 1, x, y + r * 0.72, z, [0.9, 1, 0.9]], ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.898; return [ball(r * 0.3), '#fff', 1, x + Math.cos(a) * r * 1.02, y + r * (0.72 + (i % 2) * 0.12), z + Math.sin(a) * r * 1.02, [1, 0.6, 1]]; })];
  if (SP === 3) return [[cone(r * 1.02, r * 1.35, 9), '#fff', 1, x, y + r * 0.62, z], [ball(r * 0.17), '#fff', 1, x, y + r * 1.3, z], [cyl(r * 1.03, r * 0.98, r * 0.1, 9), '#f3e9ff', 0, x, y - r * 0.02, z], [cyl(r * 0.92, r * 0.42, r * 0.42, 9), GILL[3], 0, x, y - r * 0.2, z]];
  return [[cyl(r * 1.08, r * 0.8, r * 0.34, 11), '#fff', 1, x, y + r * 0.2, z], [ringG(r * 0.93, r * 0.17, 11), '#fff', 1, x, y + r * 0.36, z], [cyl(r * 0.86, r * 0.86, r * 0.05, 11), '#dfeaff', 0, x, y + r * 0.37, z], [cyl(r * 0.66, r * 0.66, r * 0.06, 10), '#fff', 1, x, y + r * 0.385, z], [cyl(r * 0.4, r * 0.4, r * 0.07, 9), '#dfeaff', 0, x, y + r * 0.4, z], [cyl(r * 0.2, r * 0.2, r * 0.08, 7), '#33527f', 0, x, y + r * 0.41, z], [cyl(r * 0.84, r * 0.5, r * 0.12, 10), GILL[0], 0, x, y, z]];
}
const stem = (a, b, h, y, x = 0, z = 0, n = 8) => [[cyl(a * (SP === 7 ? 0.72 : 1), b * (SP === 4 ? 1.24 : SP === 7 ? 0.8 : 1), h, n), STEM[SP], 0, x, y, z], ...(SP === 4 ? [[ball(b * 1.2), STEM[SP], 0, x, y - h * 0.3, z, [1, 0.8, 1]]] : SP === 6 ? [[ringG(a * 1.15, a * 0.2, n), '#fff8ea', 0, x, y - h * 0.1, z]] : []), ...(SP === 1 ? [[cyl(a * 1.1, a * 1.7, h * 0.13, n), '#fffdf6', 0, x, y + h * 0.18, z], [ball(b * 1.12), '#fffaf0', 0, x, y - h * 0.42, z, [1, 0.55, 1]]] : SP === 0 ? [[ringG(b * 0.98, a * 0.12, n), '#b9c8e6', 0, x, y - h * 0.2, z]] : [])]; // pied : anneau et volve chez les Amanites
const STYLED = ['brave', 'warrior', 'fire', 'preacher', 'shaman', 'spy', 'hut1', 'hut2', 'hut3', 'war', 'pit', 'temple', 'tower', 'circle', 'spyhut'];
const SHAPES = {
  brave: () => [...stem(0.16, 0.22, 0.5, 0.25), ...cap(0.38, 0.45), ...eyes(0.33, 0.19)],
  wild: () => [[ball(0.3), '#f7ead0', 0, 0, 0.3, 0, [1, 1.05, 1]], [cyl(0.05, 0.05, 0.16, 5), '#7fae3f', 0, 0, 0.66], [ball(0.17), '#8fcf4a', 0, -0.13, 0.78, 0, [1.25, 0.32, 0.7], 0, 0.5], [ball(0.17), '#8fcf4a', 0, 0.13, 0.78, 0, [1.25, 0.32, 0.7], 0, -0.5], [ball(0.075), '#1c1210', 0, -0.11, 0.38, 0.25], [ball(0.075), '#1c1210', 0, 0.11, 0.38, 0.25], [ball(0.05), '#ff9d8a', 0, -0.2, 0.26, 0.22], [ball(0.05), '#ff9d8a', 0, 0.2, 0.26, 0.22]],
  warrior: () => [...stem(0.2, 0.27, 0.6, 0.3), ...cap(0.47, 0.62, 0, 0, 0.62), ...brim(0.47, 0.62, '#eef2f5', 0.085), [cyl(0.3, 0.34, 0.24, 7), '#8f979e', 0, 0, 0.3], [cyl(0.03, 0.03, 1.2, 5), WOOD, 0, 0.42, 0.6, 0.1], [cone(0.13, 0.42, 4), '#eef2f5', 0, 0.42, 1.36, 0.1], [cyl(0.27, 0.27, 0.07, 8), '#c9d0d6', 0, -0.34, 0.42, 0.24, [1, 1, 1], 1.57], [ball(0.08), '#f2c84b', 0, -0.34, 0.42, 0.29], ...eyes(0.5, 0.21)],
  fire: () => [...stem(0.16, 0.24, 0.6, 0.3), ...cap(0.36, 0.6), ...brim(0.36, 0.6, '#ff8a1f', 0.075), [ball(0.24), '#ffb52e', 0, 0, 1.14], [cone(0.17, 0.46, 5), '#ff7a1a', 0, 0, 1.42], [ball(0.16), '#ff7a1a', 0, 0.36, 0.46, 0.18], [cone(0.1, 0.26, 5), '#ffd23c', 0, 0.36, 0.64, 0.18], ...eyes(0.42, 0.18)],
  preacher: () => [[cone(0.36, 0.95, 8), WHITE, 0, 0, 0.47], [ringG(0.27, 0.035, 8), '#f2c84b', 0, 0, 0.32], ...cap(0.32, 0.82, 0, 0, 0.7), [ringG(0.36, 0.055, 12), '#ffd84d', 0, 0, 1.45], ...eyes(0.7, 0.18)],
  shaman: () => [[cyl(0.17, 0.38, 0.9, 8), '#fff', 1, 0, 0.45], [cyl(0.385, 0.4, 0.07, 8), '#f2c84b', 0, 0, 0.05], [cyl(0.15, 0.17, 0.26), STEM[SP], 0, 0, 0.98], ...cap(0.54, 1.1, 0, 0, 0.78), [ringG(0.5, 0.045, 10), '#f2c84b', 0, 0, 1.08], [cyl(0.035, 0.035, 1.7, 5), WOOD, 0, 0.6, 0.85, 0.12], [ball(0.17), '#8ff0dc', 0, 0.6, 1.8, 0.12], ...eyes(0.99, 0.15)],
  spy: () => [[cone(0.36, 0.9, 7), '#3d3350', 0, 0, 0.45], ...cap(0.34, 0.74), [box(0.36, 0.1, 0.1), '#1c1210', 0, 0, 0.62, 0.17], [ball(0.05), '#ffe27a', 0, -0.08, 0.63, 0.23], [ball(0.05), '#ffe27a', 0, 0.08, 0.63, 0.23]],
  hut1: () => [...stem(0.8, 1.05, 1.1, 0.55, 0, 0, 9), ...cap(1.42, 1.02), [box(0.46, 0.72, 0.12), DARK, 0, 0, 0.36, 1.04]],
  hut2: () => [...stem(0.9, 1.15, 1.5, 0.75, -0.15, 0, 9), ...cap(1.55, 1.38, -0.15), ...stem(0.4, 0.5, 0.85, 0.42, 1.25, 0.55), ...cap(0.72, 0.82, 1.25, 0.55), [box(0.5, 0.82, 0.12), DARK, 0, -0.15, 0.41, 1.13], [box(0.26, 0.26, 0.1), '#ffd36b', 0, 0.42, 0.85, 0.95], [box(0.22, 0.22, 0.1), '#ffd36b', 0, 1.25, 0.45, 1.05]],
  hut3: () => [...stem(1.05, 1.35, 1.5, 0.75, 0, 0, 9), ...cap(1.8, 1.38, 0, 0, 0.62), ...stem(0.62, 0.75, tallCap() ? 2 : 1.4, tallCap() ? 2.6 : 2.4), ...cap(1.08, tallCap() ? 3.7 : 3.15), ...[-1, 1].flatMap(k => [...stem(0.36, 0.45, 0.8, 0.4, k * 1.45, 0.75, 7), ...cap(0.62, 0.78, k * 1.45, 0.75)]), [box(0.56, 0.9, 0.12), DARK, 0, 0, 0.45, 1.3], [box(0.26, 0.28, 0.1), '#ffd36b', 0, -0.6, 0.95, 1.12], [box(0.26, 0.28, 0.1), '#ffd36b', 0, 0.6, 0.95, 1.12]],
  stakes: () => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => { const a = i * 0.785 + 0.39, c = Math.cos(a), q = Math.sin(a); return [[cyl(0.04, 0.05, 0.5, 5), WOOD, 0, c, 0.25, q], [ball(0.07), '#fff', 1, c, 0.52, q]]; }).concat([[cyl(0.98, 0.98, 0.04, 16), '#a98a5e', 0, 0, 0.1]]),
  frame: () => [0, 1, 2, 3, 4, 5].flatMap(i => { const a = i * 1.047 + 0.52, c = Math.cos(a), q = Math.sin(a); return [[cyl(0.05, 0.06, 1, 5), WOOD, 0, c, 0.5, q]]; }).concat([0.35, 0.7, 1].map(h => [new T3.TorusGeometry(1, 0.035, 4, 6).rotateX(Math.PI / 2).rotateY(0.52), '#a9743f', 0, 0, h, 0])),
  war: () => [[cyl(1.5, 1.7, 0.95, 8), WOOD, 0, 0, 0.48], ...cap(1.75, 1, 0, 0, 0.55), [box(0.8, 0.8, 0.2), DARK, 0, 0, 0.4, 1.62], ...[0, 1, 2, 3, 4, 5].map(i => [cone(0.13, 1.1, 5), '#5d3b24', 0, Math.cos(i * 1.05 + 0.5) * 2, 0.5, Math.sin(i * 1.05 + 0.5) * 2]), [cyl(0.05, 0.05, 2.2, 5), WOOD, 0, 0, 2.6], [box(0.8, 0.46, 0.05), '#fff', 1, 0.42, 3.4], ...[-1, 1].flatMap(k => [[cyl(0.03, 0.03, 1.3, 4), '#dfe3e6', 0, k * 0.75, 1, 1.75, [1, 1, 1], 0, k * 0.5]])],
  pit: () => [[cyl(1.6, 1.9, 0.7, 9), STONE, 0, 0, 0.35], [cyl(1.25, 1.25, 0.1, 9), '#ff6a1a', 0, 0, 0.72], [cone(0.6, 1.5, 6), '#ffb52e', 0, 0, 1.4], [cone(0.36, 1, 5), '#ff7a1a', 0, 0.5, 1.1, 0.2], ...[0, 1, 2, 3].flatMap(i => { const c = Math.cos(i * 1.57 + 0.78) * 1.7, q = Math.sin(i * 1.57 + 0.78) * 1.7; return [[cyl(0.16, 0.2, 1.7, 6), STEM[SP], 0, c, 0.85, q], ...cap(0.46, 1.62, c, q)]; })],
  temple: () => [[cyl(1.5, 1.8, 0.4, 8), STONE, 0, 0, 0.2], [cyl(0.8, 1.05, 1.7, 8), WHITE, 0, 0, 1.2], ...cap(1.5, 1.78, 0, 0, 0.45), [cyl(0.4, 0.55, tallCap() ? 2 : 1.3, 8), WHITE, 0, 0, tallCap() ? 3 : 2.7], ...cap(0.9, tallCap() ? 4 : 3.2, 0, 0, 0.6), [ringG(0.5, 0.06, 12), '#f2c84b', 0, 0, tallCap() ? 5.5 : 4.3], [box(0.55, 0.95, 0.14), DARK, 0, 0, 0.8, 1.02]],
  tower: () => [...stem(0.42, 0.75, 3, 1.5, 0, 0, 7), ...(SP === 2 ? [[cyl(1.35, 0.42, 1, 9), '#fff', 1, 0, 2.7], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [ball(0.3), '#fff', 1, Math.cos(i * 0.785) * 1.26, 3.25, Math.sin(i * 0.785) * 1.26, [1, 0.6, 1]])] : SP === 3 ? [[cyl(1.15, 0.45, 0.9, 6), '#fff', 1, 0, 2.75], ...[0, 1, 2, 3, 4, 5].map(i => [cone(0.17, 0.8, 4), '#f3e9ff', 0, Math.cos(i * 1.047 + 0.52) * 1.12, 3.45, Math.sin(i * 1.047 + 0.52) * 1.12])] : SP === 1 ? [[cyl(1.2, 0.5, 0.75, 9), '#fff', 1, 0, 2.85], ...[0, 1, 2, 3, 4, 5, 6].map(i => [ball(0.15), WHITE, 0, Math.cos(i * 0.9) * 0.98, 2.95, Math.sin(i * 0.9) * 0.98])] : [[cyl(1.2, 0.7, 0.45, 10), '#fff', 1, 0, 2.95], [ringG(1.17, 0.12, 10), '#dfeaff', 0, 0, 3.12], [ringG(0.95, 0.09, 10), '#fff', 1, 0, 3.24]]), [cyl(0.98, 0.98, 0.1, 8), WOOD, 0, 0, 3.2], [box(0.35, 0.6, 0.12), DARK, 0, 0, 0.35, 0.68]],
  circle: () => [...Array(8)].flatMap((_, i) => { const a = i * 0.785, c = Math.cos(a) * 2.1, q = Math.sin(a) * 2.1; return [[cyl(0.07, 0.1, 0.22, 5), STONE, 0, c, 0.11, q], [dome(0.2 + (i % 3) * 0.04, 7), '#b5b5b5', 1, c, 0.2, q, [1, 0.75, 1]]]; }).concat([[cyl(1.5, 1.6, 0.1, 12), '#8ff0dc', 0, 0, 0.05]]),
  totem: () => [[cyl(1.3, 1.6, 0.4, 7), STONE, 0, 0, 0.2], [box(1.3, 3, 1.1), '#8f857e', 0, 0, 1.8], [dome(1.35, 8), '#c9743a', 0, 0, 3.2, 0, [1, 0.7, 1]], [box(0.26, 0.3, 0.1), '#ffb52e', 0, -0.32, 2.5, 0.56], [box(0.26, 0.3, 0.1), '#ffb52e', 0, 0.32, 2.5, 0.56], [box(0.7, 0.18, 0.1), DARK, 0, 0, 1.7, 0.56]],
  spyhut: () => [[cyl(1.2, 1.6, 0.9, 6), '#4a3d57', 0, 0, 0.45], ...cap(1.6, 1.05, 0, 0, 0.7), [box(0.5, 0.75, 0.2), '#120c14', 0, 0, 0.38, 1.38], [ball(0.13), '#ffe27a', 0, -0.5, 0.75, 1.2], [ball(0.13), '#ffe27a', 0, 0.5, 0.75, 1.2], [cone(0.3, 0.8, 5), '#4a3d57', 0, 1.2, 0.9, 0.9], [cone(0.3, 0.8, 5), '#4a3d57', 0, -1.2, 0.9, 0.9]],
  port: () => [[box(2.6, 0.2, 3.2), WOOD, 0, 0, 0.35], ...[-1.2, 1.2].flatMap(x => [-1.4, 0, 1.4].map(z => [cyl(0.1, 0.1, 2.1, 5), '#6b4429', 0, x, 0.9, z])), [box(3.1, 0.14, 1.9), '#fff', 1, 0.62, 2.15, -0.5, [0.62, 1, 1], 0, -0.4], [box(3.1, 0.14, 1.9), '#fff', 1, -0.62, 2.15, -0.5, [0.62, 1, 1], 0, 0.4], [dome(0.5, 7), CREAM, 0, 0, 0.45, 1, [0.8, 0.5, 1.5]]],
  hangar: () => [[cyl(1.7, 1.9, 0.6, 8), STONE, 0, 0, 0.3], [cyl(0.06, 0.06, 2.6, 5), WOOD, 0, -1.3, 1.6, 0], [cyl(0.06, 0.06, 2.6, 5), WOOD, 0, 1.3, 1.6, 0], [cyl(0.05, 0.05, 2.7, 5), WOOD, 0, 0, 2.85, 0, [1, 1, 1], 0, 1.57], [new T3.SphereGeometry(1, 8, 6), '#fff', 1, 0, 1.75, 0], [box(0.5, 0.7, 0.14), DARK, 0, 0, 0.35, 1.85]],
  boat: () => [[dome(0.9, 8), WOOD, 0, 0, 0.45, 0, [0.75, -0.6, 1.5]], [cyl(0.9, 0.9, 0.08, 8), '#c89a63', 0, 0, 0.42, 0, [0.72, 1, 1.45]], [cyl(0.05, 0.05, 2, 5), '#6b4429', 0, 0, 1.4, -0.2], [cone(0.85, 1.5, 3), '#fff', 1, 0, 1.6, 0.15, [1, 1, 0.25]]],
  balloon: () => [[cyl(0.5, 0.4, 0.5, 7), WOOD, 0, 0, 0.3], ...[0, 1, 2, 3].map(i => [cyl(0.02, 0.02, 1.4, 4), '#6b4429', 0, Math.cos(i * 1.57) * 0.45, 1.1, Math.sin(i * 1.57) * 0.45]), [new T3.SphereGeometry(1.25, 10, 7), '#fff', 1, 0, 2.7, 0, [1, 1.1, 1]], [cyl(1.27, 1.27, 0.14, 10), CREAM, 0, 0, 2.7], [dome(0.3, 6), CREAM, 0, 0, 4, 0]],
  angel: () => [[cone(0.7, 2.2, 7), '#2a2030', 0, 0, 0.9], [ball(0.4), '#120c14', 0, 0, 2.1], [ball(0.09), '#ff4a3a', 0, -0.15, 2.15, 0.33], [ball(0.09), '#ff4a3a', 0, 0.15, 2.15, 0.33], [cone(0.6, 2.6, 3), '#fff', 1, 1.2, 1.9, -0.2, [1, 1, 0.15], 0, -1], [cone(0.6, 2.6, 3), '#fff', 1, -1.2, 1.9, -0.2, [1, 1, 0.15], 0, 1], [cyl(0.05, 0.05, 2.6, 5), WOOD, 0, 0.8, 1.2, 0.4], [box(1, 0.1, 0.08), '#dfe3e6', 0, 0.4, 2.5, 0.4, [1, 1, 1], 0, 0.3]],
  tuft: () => [[cone(0.06, 0.34, 4), '#6aa84a', 0, 0, 0.15], [cone(0.05, 0.26, 4), '#5c9640', 0, 0.12, 0.12, 0.05, [1, 1, 1], 0, -0.4], [ball(0.1), '#fff', 1, 0, 0.36], [ball(0.07), '#fff', 1, 0.2, 0.26, 0.05]],
  stone: () => [[box(0.7, 0.22, 0.5), '#fff', 1, 0, 0.04, 0, [1, 1, 1], 0.12, 0.1], [box(0.34, 0.16, 0.3), '#fff', 1, 0.46, 0.02, 0.18, [1, 1, 1], -0.1, 0.15], [box(0.5, 0.05, 0.34), '#5f7d3f', 0, -0.04, 0.16, 0, [1, 1, 1], 0.12, 0.1]],
  flag: () => [[cyl(0.04, 0.04, 1.8, 5), WOOD, 0, 0, 0.9], [cone(0.3, 0.8, 3), '#fff', 1, 0.4, 1.55, 0, [1, 1, 0.12], 0, -1.57]],
  pine: () => [[cyl(0.1, 0.16, 0.6, 5), '#6b4429', 0, 0, 0.3], [cone(0.72, 1.1, 6), '#2f7a4c', 0, 0, 0.95], [cone(0.54, 0.95, 6), '#3a8f57', 0, 0, 1.5], [cone(0.34, 0.75, 6), '#4ba566', 0, 0, 2]],
  snow: () => [[cyl(0.1, 0.16, 0.6, 5), '#5b4636', 0, 0, 0.3], [cone(0.72, 1.1, 6), '#3f7a78', 0, 0, 0.95], [cone(0.56, 0.9, 6), '#eef5fa', 0, 0, 1.5], [cone(0.36, 0.75, 6), '#ffffff', 0, 0, 2]],
  palm: () => [[cyl(0.09, 0.15, 1.9, 5), '#a87b4a', 0, 0.1, 0.95, 0, [1, 1, 1], 0, -0.1], ...[0, 1, 2, 3, 4, 5].map(i => [new T3.ConeGeometry(0.24, 1.1, 3).rotateZ(-1.9).translate(0.55, 0, 0).rotateY(i * 1.05), i % 2 ? '#3fa35a' : '#5cbf5e', 0, 0.2, 1.95, 0]), [ball(0.12), '#7a4a2a', 0, 0.3, 1.8, 0.1]],
  cactus: () => [[cyl(0.24, 0.28, 1.6, 7), '#5f8f4a', 0, 0, 0.8], [dome(0.24, 7), '#6fa355', 0, 0, 1.6], [cyl(0.13, 0.13, 0.5, 6), '#5f8f4a', 0, 0.4, 0.8, 0, [1, 1, 1], 0, 1.57], [cyl(0.13, 0.13, 0.6, 6), '#6fa355', 0, 0.62, 1.05], [cyl(0.12, 0.12, 0.45, 6), '#6fa355', 0, -0.42, 1.2], [cyl(0.12, 0.12, 0.4, 6), '#5f8f4a', 0, -0.26, 1, 0, [1, 1, 1], 0, 1.57], [ball(0.1), '#ff6a8a', 0, 0, 1.86]],
  autumn: () => [[cyl(0.1, 0.17, 1, 5), '#4f3526', 0, 0, 0.5], [ball(0.75), '#d9742e', 0, 0, 1.45], [ball(0.5), '#e8a23a', 0, 0.4, 1.75, 0.2], [ball(0.45), '#c4532a', 0, -0.38, 1.7, -0.2]],
  burnt: () => [[cyl(0.08, 0.2, 1.7, 5), '#2c2226', 0, 0, 0.85], [cyl(0.04, 0.08, 0.8, 4), '#2c2226', 0, 0.28, 1.2, 0, [1, 1, 1], 0, -0.8], [cyl(0.04, 0.08, 0.7, 4), '#2c2226', 0, -0.24, 1.45, 0, [1, 1, 1], 0, 0.8], [ball(0.14), '#ff7a1a', 0, 0.56, 1.5], [ball(0.12), '#ffb52e', 0, -0.5, 1.72], [ball(0.12), '#ff7a1a', 0, 0, 1.75]],
  giant: () => [[cyl(0.16, 0.26, 1.7, 7), '#e8d6ee', 0, 0, 0.85], [dome(0.85, 8), '#4fc3b0', 0, 0, 1.6, 0, [1, 0.7, 1]], [cyl(0.83, 0.5, 0.1, 8), '#c9b0dc', 0, 0, 1.58], [ball(0.1), '#eafff8', 0, 0.4, 2.05, 0.3], [ball(0.1), '#eafff8', 0, -0.35, 2.05, 0.35], [ball(0.1), '#eafff8', 0, 0, 2.05, -0.5]],
  spring: () => [[cyl(1.7, 2, 0.35, 10), STONE, 0, 0, 0.14], [cyl(1.4, 1.4, 0.08, 10), '#8ff0dc', 0, 0, 0.33], ...[0, 1, 2, 3, 4].map(i => [cone(0.2, 0.9 + (i % 2) * 0.6, 5), '#c9fff2', 0, Math.cos(i * 1.257) * 1.55, 0.6, Math.sin(i * 1.257) * 1.55]), [cyl(0.05, 0.05, 2.6, 5), WOOD, 0, 0, 1.5], [cone(0.42, 1.2, 3), '#fff', 1, 0.6, 2.4, 0, [1, 1, 0.12], 0, -1.57]],
  tiny: () => [[cyl(0.07, 0.1, 0.35, 5), CREAM, 0, 0, 0.17], [dome(0.22, 7), '#d9b45a', 0, 0, 0.32]],
  /* Lieux de prière : une silhouette et une couleur par rôle, la taille dit l'importance */
  statue: () => [[cyl(1.7, 2, 0.35, 8), '#b8ab98', 0, 0, 0.17], [cyl(1.3, 1.55, 0.35, 8), '#d8ccb8', 0, 0, 0.5], [cyl(0.55, 0.85, 2.7, 8), '#f1e8d6', 0, 0, 2], [cyl(1.62, 0.8, 0.22, 11), '#f6eedd', 0, 0, 3.25], [dome(1.7, 11), '#f2b92f', 0, 0, 3.3, 0, [1, 0.85, 1]], [ringG(1.68, 0.09, 14), '#fff0b8', 0, 0, 3.34], ...[0, 1, 2, 3, 4, 5].map(i => [ball(0.2), '#fff6d8', 0, Math.cos(i * 1.047 + 0.3) * 1.2, 4.2, Math.sin(i * 1.047 + 0.3) * 1.2, [1, 0.5, 1]]), [ball(0.12), '#1c1210', 0, -0.24, 2.5, 0.62], [ball(0.12), '#1c1210', 0, 0.24, 2.5, 0.62], [ball(0.34), '#fff3b0', 0, 0, 5.15], [ringG(0.55, 0.05, 12), '#ffd84d', 0, 0, 5.15]],
  vault: () => [[cyl(1.8, 2.2, 0.4, 6), '#3d3340', 0, 0, 0.2], [cyl(1.35, 1.6, 0.35, 6), '#574a5c', 0, 0, 0.55], [cyl(0.6, 0.9, 2.7, 6), '#d9cbb8', 0, 0, 2.05], [cyl(1.62, 0.8, 0.22, 11), '#f6eedd', 0, 0, 3.3], [dome(1.7, 11), '#f2b92f', 0, 0, 3.35, 0, [1, 0.85, 1]], [ringG(1.68, 0.12, 14), '#e0402f', 0, 0, 3.38], ...[0, 1, 2, 3].map(i => [cone(0.24, 2.3, 4), '#7a2a24', 0, Math.cos(i * 1.571 + 0.785) * 2.1, 1.15, Math.sin(i * 1.571 + 0.785) * 2.1]), ...[0, 1, 2, 3].map(i => [ball(0.2), '#ff7a3c', 0, Math.cos(i * 1.571 + 0.785) * 2.1, 2.4, Math.sin(i * 1.571 + 0.785) * 2.1]), [ball(0.12), '#e0402f', 0, -0.24, 2.55, 0.66], [ball(0.12), '#e0402f', 0, 0.24, 2.55, 0.66], [ball(0.34), '#fff3b0', 0, 0, 5.2]],
  world: () => [[cyl(1.9, 2.1, 0.3, 9), '#4d6a78', 0, 0, 0.15], [box(0.55, 3.2, 0.7), '#7c97a3', 0, -1.25, 1.75, 0, [1, 1, 1], 0, 0.06], [box(0.55, 3.2, 0.7), '#7c97a3', 0, 1.25, 1.75, 0, [1, 1, 1], 0, -0.06], [box(3.4, 0.5, 0.85), '#8fabb7', 0, 0, 3.5], [ball(0.72), '#2fa8d8', 0, 0, 1.9], [ball(0.5), '#6fd07a', 0, 0.28, 2.1, 0.32], [ball(0.34), '#6fd07a', 0, -0.32, 1.65, 0.42], [ringG(1, 0.06, 14), '#c9f2ff', 0, 0, 1.9]],
  offer: () => [[cyl(0.95, 1.15, 0.3, 8), '#8f8577', 0, 0, 0.15], [cyl(0.7, 0.45, 0.4, 8), '#c9bda8', 0, 0, 0.5], [cyl(0.58, 0.58, 0.08, 8), '#8ff0dc', 0, 0, 0.7], ...[0, 1, 2].map(i => [ball(0.15), '#c9fff2', 0, Math.cos(i * 2.094) * 0.24, 0.85, Math.sin(i * 2.094) * 0.24]), ...[0, 1, 2].map(i => [cyl(0.08, 0.11, 0.5, 5), CREAM, 0, Math.cos(i * 2.094 + 1) * 1.3, 0.25, Math.sin(i * 2.094 + 1) * 1.3]), ...[0, 1, 2].map(i => [dome(0.28, 7), '#5fd3bd', 0, Math.cos(i * 2.094 + 1) * 1.3, 0.47, Math.sin(i * 2.094 + 1) * 1.3])],
  obelisk: () => [[cyl(1.3, 1.5, 0.35, 4), '#3b3352', 0, 0, 0.17], [cyl(0.42, 0.85, 4.2, 4), '#6d5bb0', 0, 0, 2.4], [cone(0.42, 0.9, 4), '#d8c8ff', 0, 0, 4.95], [cyl(0.72, 0.76, 0.12, 4), '#d8c8ff', 0, 0, 1.5], [cyl(0.58, 0.62, 0.12, 4), '#d8c8ff', 0, 0, 2.9]],
  cage: () => [...Array(12)].map((_, i) => [cyl(0.09, 0.13, 1.9, 5), i % 2 ? '#6b4429' : '#7d5233', 0, Math.cos(i * 0.5236) * 2, 0.85, Math.sin(i * 0.5236) * 2]).concat([0.6, 1.35].map(y => [ringG(2, 0.07, 12), '#a37a4c', 0, 0, y]), [0, 3, 6, 9].map(i => [cone(0.12, 0.4, 4), '#f3e3c3', 0, Math.cos(i * 0.5236) * 2, 1.95, Math.sin(i * 0.5236) * 2])),
  arrow: () => [[cone(0.5, 1, 6), '#ffcb4d', 0, 0, 0.5, 0, [1, -1, 1]], [cyl(0.17, 0.17, 0.8, 6), '#ffe27a', 0, 0, 1.3]],
  log: () => [[cyl(0.09, 0.09, 0.7, 5), WOOD, 0, 0, 0, 0, [1, 1, 1], 0, 1.57]]
};
/* Parures du joueur : portées par la chamane et les combattants, posées sur le chapeau */
const CROWNS = {
  crownStar: () => [[cyl(0.02, 0.03, 0.22, 4), '#f2c84b', 0, 0, 0.1], [ball(0.09), '#ffe27a', 0, 0, 0.36], ...[0, 1, 2, 3, 4].map(i => { const a = i * 1.2566; return [cone(0.075, 0.22, 4), '#ffcb4d', 0, Math.sin(a) * 0.14, 0.36 + Math.cos(a) * 0.14, 0, [1, 1, 0.6], 0, -a]; })],
  crownCoral: () => [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.9, q = i ? 0.16 : 0; return [cyl(0.025, 0.05, 0.34 + (i % 3) * 0.1, 5), i % 2 ? '#ff7f8f' : '#ff9f7a', 0, Math.cos(a) * q, 0.16, Math.sin(a) * q, [1, 1, 1], Math.sin(a) * 0.5, -Math.cos(a) * 0.5]; }).concat([[ball(0.06), '#ffd6cc', 0, 0, 0.36], [ball(0.05), '#ffd6cc', 0, 0.26, 0.32], [ball(0.05), '#ffd6cc', 0, -0.24, 0.34, 0.1]]),
  crownMoon: () => [[new T3.TorusGeometry(0.2, 0.06, 5, 12, Math.PI * 1.35).rotateZ(-0.6), '#dfe8ff', 0, 0, 0.3], [ball(0.06), '#8ff0dc', 0, 0.1, 0.36, 0], [cyl(0.02, 0.03, 0.14, 4), '#b9c6ee', 0, 0, 0.05]],
  crownSun: () => [[ball(0.15), '#ffb52e', 0, 0, 0.34], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * 0.7854; return [cone(0.04, 0.17, 4), '#ffe27a', 0, Math.sin(a) * 0.24, 0.34 + Math.cos(a) * 0.24, 0, [1, 1, 1], 0, -a]; }), [cyl(0.02, 0.03, 0.2, 4), '#f2c84b', 0, 0, 0.08]],
  crownSky: () => [[ringG(0.3, 0.035, 14), '#ffe27a', 0, 0, 0.3], [ringG(0.2, 0.025, 12), '#8ff0dc', 0, 0, 0.42], ...[0, 1, 2, 3, 4].map(i => [ball(0.055), ['#ff8fb4', '#8ff0dc', '#ffe27a', '#c79bff', '#7fb2ff'][i], 0, Math.cos(i * 1.257) * 0.3, 0.3, Math.sin(i * 1.257) * 0.3])],
  crownGold: () => [[cyl(0.24, 0.21, 0.13, 8), '#f2c84b', 0, 0, 0.06], ...[0, 1, 2, 3, 4, 5].map(i => [cone(0.055, 0.17, 4), '#ffe27a', 0, Math.cos(i * 1.047) * 0.21, 0.2, Math.sin(i * 1.047) * 0.21]), [ball(0.05), '#ff5a6a', 0, 0, 0.08, 0.23]],
  crownLeaf: () => [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.898; return [ball(0.13), i % 2 ? '#6fbf4a' : '#4f9a3c', 0, Math.cos(a) * 0.23, 0.06, Math.sin(a) * 0.23, [1.2, 0.45, 0.8]]; }).concat([[ball(0.07), '#ff6a8a', 0, 0.12, 0.13, 0.2], [ball(0.06), '#ffd84d', 0, -0.16, 0.12, 0.16]]),
  crownHorn: () => [-1, 1].flatMap(k => [[cone(0.09, 0.3, 6), '#f3e3c3', 0, k * 0.2, 0.12, 0, [1, 1, 1], 0, k * -0.7], [cone(0.055, 0.26, 6), '#fff8e8', 0, k * 0.33, 0.3, 0, [1, 1, 1], 0, k * 0.15]]),
  crownFire: () => [[ball(0.13), '#8ff0dc', 0, 0, 0.36], [cyl(0.02, 0.03, 0.3, 4), WOOD, 0, 0, 0.14], ...[0, 1, 2].map(i => [ball(0.045), '#d9fff6', 0, Math.cos(i * 2.1) * 0.25, 0.3 + i * 0.07, Math.sin(i * 2.1) * 0.25])],
  crownFeather: () => [-1, 0, 1].map(k => [ball(0.12), ['#ff7a5e', '#ffcb4d', '#5ab8ff'][k + 1], 0, k * 0.13, 0.24 - Math.abs(k) * 0.04, -0.06, [0.42, 2, 0.2], -0.25, k * -0.4]).concat([[cyl(0.25, 0.25, 0.06, 9), '#8a5a35', 0, 0, 0.03]])
};
const BSHAPE = { hut: 'hut1', war: 'war', fire: 'pit', temple: 'temple', tower: 'tower', circle: 'circle', spy: 'spyhut', port: 'port', hangar: 'hangar' }, TALL = { hut: 2.2, war: 2.4, fire: 2.2, temple: 3.4, tower: 3.4, spy: 2.4, port: 2.4, hangar: 2.8 }, TREES = ['pine', 'snow', 'palm', 'cactus', 'autumn', 'burnt', 'giant'];

const SPH = `uniform sampler2D uMap; uniform ivec2 uBase; uniform int uN; uniform vec2 uFrac; uniform float uTime; uniform float uR; varying vec4 vD; varying vec2 vLoc; varying vec2 vMap; varying vec3 vW;
vec3 sph(vec2 l, float h){ float d=length(l), t=d/uR, r=uR+h; float k=d>1e-4?sin(t)*r/d:r/uR; return vec3(l.x*k, r*cos(t)-uR, l.y*k); }
`;
function patch(mat, vert, frag, extra) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = SPH + s.vertexShader.replace('#include <begin_vertex>', `vLoc=position.xz-uFrac; ivec2 ic=(ivec2(position.xz)+uBase)&(uN-1); vMap=vec2(ivec2(position.xz)+uBase); vD=texelFetch(uMap,ic,0); ${vert} vW=transformed;`);
    s.fragmentShader = `uniform int uN; uniform sampler2D uRoad; uniform sampler2D uTer; uniform sampler2D uFog; uniform float uFogOn; uniform float uTerOn; uniform float uTime; uniform float uR; uniform vec3 uP[8]; uniform vec4 uCur; uniform vec3 uCurCol; uniform vec4 uRange; uniform vec4 uOm[5]; varying vec4 vD; varying vec2 vLoc; varying vec2 vMap; varying vec3 vW;
    float hs(vec2 p){ p=mod(p,float(uN)); return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54); }
    ` + s.fragmentShader.replace('#include <color_fragment>', frag).replace('#include <emissivemap_fragment>', extra || '');
  };
}
let roadTex, fogTex, fogT = 0;
function textures() { // une case du monde = un pixel
  if (tex) { tex.dispose(); terrTex.dispose(); roadTex.dispose(); fogTex.dispose(); }
  fogTex = new T3.DataTexture(new Uint8Array(N * N), N, N, T3.RedFormat, T3.UnsignedByteType); fogTex.unpackAlignment = 1; fogTex.minFilter = fogTex.magFilter = T3.LinearFilter; fogTex.wrapS = fogTex.wrapT = T3.RepeatWrapping;
  roadTex = new T3.DataTexture(new Uint8Array(N * N), N, N, T3.RedFormat, T3.UnsignedByteType); roadTex.unpackAlignment = 1; roadTex.minFilter = roadTex.magFilter = T3.LinearFilter; roadTex.wrapS = roadTex.wrapT = T3.RepeatWrapping;
  data = new Float32Array(N * N * 4); tex = new T3.DataTexture(data, N, N, T3.RGBAFormat, T3.FloatType);
  terr = new Uint8Array(N * N); terrTex = new T3.DataTexture(terr, N, N, T3.RedFormat, T3.UnsignedByteType); terrTex.unpackAlignment = 1; terrTex.minFilter = terrTex.magFilter = T3.LinearFilter; terrTex.wrapS = terrTex.wrapT = T3.RepeatWrapping;
}
const rgb = h => new T3.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
function init(canvas) {
  renderer = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  scene = new T3.Scene(); scene.background = new T3.Color('#231226'); camera = new T3.PerspectiveCamera(46, 1, 0.5, 400);
  hemi = new T3.HemisphereLight('#ffeedd', '#6a4a6e', 1.5); scene.add(hemi);
  sun = new T3.DirectionalLight('#fff0cf', 2.6); sun.position.set(-38, 52, 26); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.far = 140; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.12; scene.add(sun);
  flash = new T3.PointLight('#cfe6ff', 0, 40, 1.2); scene.add(flash);

  textures();
  uni = { uRoad: { value: roadTex }, uN: { value: 128 }, uTer: { value: terrTex }, uTerOn: { value: 0 }, uFog: { value: fogTex }, uFogOn: { value: 0 }, uMap: { value: tex }, uBase: { value: new Int32Array([0, 0]) }, uFrac: { value: new T3.Vector2() }, uTime: { value: 0 }, uR: { value: 40 }, uP: { value: BIOME.prairie.p.map(rgb) }, uCur: { value: new T3.Vector4(0, 0, 0, 0) }, uCurCol: { value: new T3.Color('#fff') }, uRange: { value: new T3.Vector4(0, 0, 0, 0) }, uOm: { value: [0, 1, 2, 3, 4].map(() => new T3.Vector4()) } };
  const M = 129, P = new Float32Array(M * M * 3), Nn = new Float32Array(M * M * 3), ix = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const k = (j * M + i) * 3; P[k] = i - 64; P[k + 2] = j - 64; Nn[k + 1] = 1; if (i < 128 && j < 128) { const a = j * M + i; ix.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); } }
  const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(P, 3)); geo.setAttribute('normal', new T3.BufferAttribute(Nn, 3)); geo.setIndex(ix);
  const mt = new T3.MeshLambertMaterial({ flatShading: true });
  patch(mt, 'vec3 transformed=sph(vLoc, vD.r+vD.g*.4);', `
    vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))); float sl=abs(dot(fn,normalize(vW+vec3(0.,uR,0.)))); float h=vD.r; float r=hs(floor(vMap))*.5+hs(floor(vMap/3.)+7.)*.5;
    vec3 col=mix(uP[0],uP[1],r);
    vec3 grass=mix(uP[2],uP[3],r); grass=mix(grass,uP[4],smoothstep(3.,4.6,h));
    col=mix(col,grass,smoothstep(.28,.6,h+r*.15)); vec3 rock=mix(uP[5],uP[5]*1.25,r);
    col=mix(col,rock,smoothstep(.86,.74,sl)*step(.1,h)); float rd=texture2D(uRoad,(vMap+.5)/float(uN)).r; col=mix(col,mix(uP[0],vec3(.6,.44,.3),.5)*(.86+.24*r),smoothstep(.38,.72,rd+(r-.5)*.3)*.85*step(.12,h)); float cl=smoothstep(.66,.6,sl)*step(.1,h); col=mix(col,rock*(.55+.2*r),cl); col=mix(col,mix(rock*1.12,vec3(.93,.94,.97),smoothstep(6.4,7.4,h)),smoothstep(4.8,6.2,h)*(1.-cl*.8)); col=mix(col,mix(uP[7],uP[0],.3),smoothstep(0.,-1.8,h));
    col=mix(col,vec3(.17,.12,.13),vD.b*.85*(1.-.3*r)); float sw=smoothstep(0.,.3,vD.a); col=mix(col,mix(vec3(.3,.36,.12),vec3(.45,.26,.5),step(.6,r)),sw);
    diffuseColor.rgb=pow(col,vec3(2.2));`, `
    float lv=smoothstep(.05,.45,vD.g); totalEmissiveRadiance+=lv*mix(vec3(1.4,.22,.02),vec3(2.2,1.1,.15),smoothstep(.3,1.4,vD.g)+.25*sin(uTime*3.+vMap.x*2.+vMap.y));
    if(uFogOn>0.){ float f=texture2D(uFog,(vMap+.5)/float(uN)).r; float n=.5+.5*sin(vMap.x*.35+uTime*.4+sin(vMap.y*.3-uTime*.3)*2.); float k=smoothstep(.04,.36,f+(n-.5)*.08); vec3 dim=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),.55)*.42; diffuseColor.rgb=mix(dim,diffuseColor.rgb,smoothstep(.5,.95,f))*k; totalEmissiveRadiance=totalEmissiveRadiance*k+vec3(.035,.022,.06)*(1.-k)*(.7+.9*n); }
    if(uTerOn>0.){ float q=texture2D(uTer,(vMap+.5)/float(uN)).r; diffuseColor.rgb*=mix(.34,1.,smoothstep(.35,.65,q)); totalEmissiveRadiance+=vec3(.55,.9,.8)*smoothstep(.2,0.,abs(q-.5))*.5; }
    if(uCur.w>0.){ float d=length(vLoc-uCur.xy); float a=smoothstep(.16,.04,abs(d-uCur.z))+.13*step(d,uCur.z); diffuseColor.rgb=mix(diffuseColor.rgb,uCurCol,min(1.,a)); totalEmissiveRadiance+=uCurCol*a*.45; }
    for(int i=0;i<5;i++) if(uOm[i].w>0.){ float d=length(vLoc-uOm[i].xy)/uOm[i].z; float k=step(d,1.)*(.22+.5*step(d,uOm[i].w))+smoothstep(.09,.02,abs(d-1.))*(.7+.3*sin(uTime*22.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.12,.06),min(1.,k)); totalEmissiveRadiance+=vec3(1.1,.12,.05)*k*.7; }
    if(uRange.w>0.){ float d=length(vLoc-uRange.xy); float a=smoothstep(.14,.03,abs(d-uRange.z)); totalEmissiveRadiance+=vec3(.55,.9,.8)*a*.8; }`);
  terrain = new T3.Mesh(geo, mt); terrain.frustumCulled = false; terrain.receiveShadow = true; scene.add(terrain);
  const mw = new T3.MeshPhongMaterial({ flatShading: true, transparent: true, shininess: 24, specular: '#1d3838', depthWrite: false });
  patch(mw, 'float ww=.05*sin(vMap.x*.785+uTime*1.3)+.05*sin(vMap.y*.982-uTime)+.03*sin((vMap.x+vMap.y)*1.571+uTime*1.9); vec3 transformed=sph(vLoc, ww-.02);', `
    float dp=clamp(-vD.r/2.2,0.,1.); vec3 col=mix(uP[6],uP[7],dp); float foam=smoothstep(-.42,-.08,vD.r+.07*sin(uTime*1.6+vMap.x)); col=mix(col,vec3(.93,.98,.95),foam*.8); diffuseColor=vec4(pow(col,vec3(2.2)), mix(.62,.93,dp)+foam*.2); if(uFogOn>0.){ float f=texture2D(uFog,(vMap+.5)/float(uN)).r; float k=smoothstep(.04,.36,f); diffuseColor.rgb*=k*mix(.42,1.,smoothstep(.5,.95,f)); }`);
  water = new T3.Mesh(geo, mw); water.frustumCulled = false; water.receiveShadow = true; scene.add(water);
  // Atmosphère et étoiles
  const at = new T3.Mesh(new T3.SphereGeometry(R + 4.5, 48, 32), new T3.ShaderMaterial({ uniforms: { hc: { value: new T3.Vector3(1, 0.62, 0.5) } }, side: T3.BackSide, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, vertexShader: 'varying vec3 n; varying vec3 e; void main(){ n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 hc; varying vec3 n; varying vec3 e; void main(){ float f=pow(clamp(-dot(n,e),0.,1.)*2.1,2.2); gl_FragColor=vec4(hc*f*.55,1.); }' })); atmo = at; scene.add(at);
  const st = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(260); st.set([v.x, v.y, v.z], i * 3); }
  const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(st, 3)); scene.add(new T3.Points(sg, new T3.PointsMaterial({ color: '#ffd9c2', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.75 })));

  const im = new T3.MeshLambertMaterial({ vertexColors: true });
  im.onBeforeCompile = s => { s.vertexShader = 'attribute float tint;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor*=mix(vec3(1.),instanceColor,tint);\n#endif'); };
  const mk = (name, max, as) => { const m = new T3.InstancedMesh(merge(SHAPES[name] ? shape(name) : CROWNS[name]()), im, max); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.setColorAt(0, new T3.Color('#fff')); m.count = 0; scene.add(m); inst[as || name] = m; };
  const mk1 = mk, sty = (k, n) => { for (SP = 0; SP < NSP; SP++) mk1(k, n, k + SP); SP = 0; };
  for (const k of ['brave', 'warrior', 'fire', 'preacher', 'spy']) sty(k, k === 'spy' ? 60 : 200); mk('wild', 200);
  sty('shaman', 8); for (const k of ['hut1', 'hut2', 'hut3', 'war', 'pit', 'temple', 'tower', 'circle', 'spyhut', 'port', 'hangar', 'stakes', 'frame', 'boat', 'balloon', 'flag']) STYLED.includes(k) ? sty(k, 60) : mk(k, 80); mk('angel', 6); mk('totem', 4); mk('statue', 6); mk('vault', 2); mk('world', 3); mk('offer', 3); mk('obelisk', 5); mk('tiny', 80); mk('spring', 6); mk('cage', 6); mk('arrow', 1); for (const k of TREES) mk(k, 420); mk('log', 400); mk('tuft', 420); mk('stone', 120); inst.tuft.castShadow = false;
  for (const k in CROWNS) mk1(k, 120);
  const bub = new T3.InstancedMesh(new T3.IcosahedronGeometry(0.85, 1), new T3.MeshLambertMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.35, depthWrite: false, emissive: '#2a6a80' }), 120); bub.frustumCulled = false; scene.add(bub); inst.bubble = bub;
  for (const k of ['barA', 'barB']) { const m = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).translate(0.5, 0, 0), new T3.MeshBasicMaterial({ depthTest: false, transparent: true }), 260); m.renderOrder = k === 'barA' ? 8 : 9; m.frustumCulled = false; m.setColorAt(0, new T3.Color('#fff')); scene.add(m); inst[k] = m; }
  for (const k in BSHAPE) { const m = new T3.Mesh((inst[BSHAPE[k]] || inst[BSHAPE[k] + 0]).geometry, new T3.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false })); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); ghosts[k] = m; }
  const rg = new T3.RingGeometry(0.5, 0.64, 18).rotateX(-Math.PI / 2).translate(0, 0.12, 0); inst.ring = new T3.InstancedMesh(rg, new T3.MeshBasicMaterial({ depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 260); inst.ring.frustumCulled = false; inst.ring.setColorAt(0, new T3.Color('#fff')); scene.add(inst.ring);
  partMesh = new T3.InstancedMesh(new T3.OctahedronGeometry(0.16, 0), new T3.MeshBasicMaterial(), 900); partMesh.frustumCulled = false; partMesh.setColorAt(0, new T3.Color('#fff')); scene.add(partMesh);
  { const glow = () => new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide }), add = (k, geo, n) => { const m = new T3.InstancedMesh(geo, glow(), n); m.frustumCulled = false; m.setColorAt(0, new T3.Color('#fff')); scene.add(m); inst[k] = m; };
    add('slash', new T3.RingGeometry(0.62, 1, 12, 1, Math.PI * 0.12, Math.PI * 0.76).rotateX(Math.PI / 2), 160); // entaille en croissant devant le guerrier
    add('dash', new T3.BoxGeometry(1, 0.05, 0.13), 700); inst.dash.material.blending = T3.NormalBlending; inst.dash.material.opacity = 0.9; // ondes au sol : prêche et impacts
  }
  const tm = new T3.InstancedMesh(new T3.TorusGeometry(1, 0.32, 5, 9).rotateX(Math.PI / 2), new T3.MeshLambertMaterial({ color: '#d9cdd8', transparent: true, opacity: 0.5, flatShading: true }), 80); tm.frustumCulled = false; scene.add(tm); inst.wind = tm;
  resize();
}
function resize() { const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality ? 2 : 1)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 62 : 46; camera.updateProjectionMatrix(); }
let quality = 1, slow = 0;

/* ---------- Particules ---------- */
function puff(n, x, z, y, col, o = {}) { if (n < 20) n = Math.ceil(n / (1 + parts.length / 220)); for (let i = 0; i < n && parts.length < 890; i++) { const a = Math.random() * 6.3, s = (o.s || 2) * (0.4 + Math.random()); parts.push({ x, z, y: y + Math.random() * 0.4, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up || 2) * (0.5 + Math.random()), g: o.g == null ? 7 : o.g, life: (o.life || 0.8) * (0.6 + Math.random() * 0.6), t: 0, sz: (o.sz || 1) * (0.6 + Math.random() * 0.8), c: Array.isArray(col) ? col[i % col.length] : col }); } }
function fx(e) {
  const h = e.x == null ? 0 : Math.max(0, heightAt(g, e.x, e.z));
  switch (e.t) {
    case 'blast': puff(40, e.x, e.z, h + 0.3, ['#bff7ff', '#fff', '#7fe0f0'], { s: 8, up: 2, life: 0.5, sz: 1.3 }); shake = Math.max(shake, 0.25); break;
    case 'convert': puff(e.small ? 14 : 60, e.x, e.z, h, ['#ffe27a', '#fff', '#ffb8d8'], { s: e.small ? 1 : 3, up: 5, g: 1, life: 1.2 }); break;
    case 'bolt': { bolts.push({ x: e.x, z: e.z, life: 0.35, mesh: null }); puff(30, e.x, e.z, h, ['#fff', '#bcd8ff', '#ffd27a'], { s: 6, up: 6, life: 0.6 }); shake = Math.max(shake, 0.5); break; }
    case 'shield': puff(40, e.x, e.z, h, ['#9fe8ff', '#fff'], { s: 4, up: 3, g: 1 }); break;
    case 'invis': puff(40, e.x, e.z, h, ['#ffffff', '#cfc4ff'], { s: 3, up: 2, g: -1, life: 1.2 }); break;
    case 'rage': puff(44, e.x, e.z, h, ['#ff3a2a', '#ff8a3a'], { s: 3, up: 5, g: 2, life: 1 }); break;
    case 'hypno': puff(60, e.x, e.z, h + 0.5, ['#d58aff', '#8ff0dc', '#fff'], { s: 3, up: 3, g: 0, life: 1.4 }); break;
    case 'ghost': puff(e.tribe == null ? 40 : 8, e.x, e.z, h + 0.4, ['#dfe8ff', '#b8c4e8'], { s: 1.6, up: 3, g: -1, life: 1.1 }); break;
    case 'teleport': puff(60, e.x, e.z, h, ['#8ff0dc', '#fff', '#5ab8ff'], { s: 1.5, up: 10, g: 2, life: 1 }); break;
    case 'swarm': case 'angel': puff(40, e.x, e.z, h + 1, ['#2a2030', '#6a5a72'], { s: 3, up: 5, g: 1 }); break;
    case 'arma': puff(120, e.x, e.z, h + 1, ['#ff3a2a', '#ffd23c', '#fff'], { s: 9, up: 9, sz: 2, life: 1.6 }); break;
    case 'reap': puff(14, e.x, e.z, h + 0.6, ['#ff4a3a', '#2a2030'], { s: 3, up: 4 }); shake = Math.max(shake, 0.15); break;
    case 'cast': puff(10, e.x, e.z, h + 2, ['#8ff0dc', '#fff'], { s: 1.5, up: 3, g: 1 }); break;
    case 'drop': puff(3, e.x, e.z, h + 0.2, '#c89a63', { s: 1, up: 1.5, life: 0.4 }); break;
    case 'launch': puff(24, e.x, e.z, h + 0.5, ['#fff', COL[e.tribe]], { s: 3, up: 4, g: 3 }); break;
    case 'dust': puff(6, e.x, e.z, h, ['#c9ab84', '#a98a6b'], { s: 2, up: 3, life: 0.7, sz: 1.4 }); break;
    case 'quake': shake = Math.max(shake, e.big ? 1 : 0.4); puff(26, e.x, e.z, h, ['#c9ab84', '#8c725c'], { s: 5, up: 5, sz: 1.6 }); break;
    case 'lava': puff(9, e.x, e.z, h + 0.5, ['#ffd23c', '#ff7a1a', '#e23b12'], { s: 3.4, up: 11, g: 12, life: 1.5, sz: 1.8 }); break;
    case 'boom': puff(24, e.x, e.z, h, ['#ffd23c', '#ff7a1a', '#5b4540'], { s: 5, up: 6, sz: 1.7 }); shake = Math.max(shake, 0.3); break;
    case 'burn': puff(4, e.x, e.z, h + 0.5, ['#ffb52e', '#ff6a1a', '#4a3a38'], { s: 0.8, up: 3, g: -1, life: 0.6 }); break;
    case 'swamp': puff(30, e.x, e.z, h, ['#8a9a3a', '#7b4a86'], { s: 4, up: 3 }); break;
    case 'bubble': puff(3, e.x, e.z, h, ['#9db04a', '#7b4a86'], { s: 0.6, up: 2, g: 1 }); break;
    case 'hit': if (e.k === 'spy' && e.big) { puff(18, e.x, e.z, h + 0.9, ['#c79bff', '#fff', '#5a3a86'], { s: 5, up: 4, life: 0.5, sz: 1.3 }); waves.push({ x: e.x, z: e.z, r: 1.8, d: 0.35, t: 0, c: '#c79bff', n: 14 }); } else if (e.k === 'warrior') { if (e.big && slashes.length < 6) shake = Math.max(shake, 0.06); if (slashes.length < 8) slashes.push({ x: e.x, z: e.z, yaw: e.yaw, t: 0, big: e.big ? 1.15 : 0.8, w: Math.random() < 0.5 ? -1 : 1, y: h + 0.95 }); puff(3, e.x, e.z, h + 0.9, ['#ffe9a8', '#ffcb4d'], { s: 3, up: 3, life: 0.28, sz: 0.8 }); } else puff(4, e.x, e.z, h + 0.7, ['#e8d5b8', '#c9ab84'], { s: 2, up: 2, life: 0.32, sz: 0.9 }); break;
    case 'shove': puff(5, e.x, e.z, h, ['#c9ab84', '#e8d5b8'], { s: 2.4, up: 1.6, life: 0.45 }); break;
    case 'shot': puff(4, e.x, e.z, h + 1.1, ['#ffb52e', '#ff7a1a'], { s: 1.2, up: 1.6, life: 0.3, g: 0 }); break;
    case 'sear': puff(4, e.x, e.z, h + 0.5, ['#fff2b0', '#ffb52e', '#ff6a1a'], { s: 1.1, up: 2.6, life: 0.3, sz: 0.8 }); break;
    case 'won': waves.push({ x: e.x, z: e.z, r: 2, d: 0.6, t: 0, c: COL[e.tribe], n: 14 }); puff(16, e.x, e.z, h + 0.8, [COL[e.tribe], '#ffe27a', '#fff'], { s: 1.4, up: 5, g: 2, life: 0.9, sz: 1.2 }); break;
    case 'freed': waves.push({ x: e.x, z: e.z, r: 8, d: 0.9, t: 0, c: '#ffe27a', n: 34 }); puff(40, e.x, e.z, h + 0.8, ['#8a5a35', '#c89a63'], { s: 7, up: 8, sz: 1.6, life: 1.2 }); puff(60, e.x, e.z, h + 1, ['#ffe27a', '#fff', COL[0]], { s: 3, up: 9, g: 3, sz: 1.4, life: 1.5 }); shake = Math.max(shake, 0.35); break;
    case 'spring': puff(50, e.x, e.z, h + 0.5, ['#8ff0dc', COL[e.tribe]], { s: 3, up: 7, sz: 1.3, life: 1.3 }); break;
    case 'surrender': puff(90, e.x, e.z, h + 1, ['#fff', COL[e.to]], { s: 5, up: 8, sz: 1.5, life: 1.5, g: 3 }); break;
    case 'outpost': puff(80, e.x, e.z, h + 2, [COL[e.tribe], '#fff', '#ffe27a'], { s: 5, up: 8, sz: 1.6, life: 1.5, g: 3 }); shake = Math.max(shake, 0.3); break;
    case 'rite': puff(90, e.x, e.z, h + 3, ['#ff7a1a', '#ffb52e', '#fff'], { s: 2, up: 11, sz: 1.6, life: 1.8, g: 0 }); break;
    case 'robbed': puff(60, e.x, e.z, h + 3, [COL[e.tribe], '#fff'], { s: 4, up: 7, sz: 1.4 }); break;
    case 'learn': puff(110, e.x, e.z, h + 2.5, ['#ffe27a', '#8ff0dc', '#fff'], { s: 5, up: 9, sz: 1.7, life: 1.6, g: 3 }); break;
    case 'leaf': break;
    case 'wood': puff(5, e.x, e.z, h + 0.5, ['#8a5a35', '#c89a63'], { s: 2.5, up: 4 }); break;
    case 'die': if (e.k && !e.wet) corpses.push({ k: e.k, tribe: e.tribe, x: e.x, z: e.z, y: e.y > 0 ? e.y : 0, yaw: e.yaw, vx: -Math.sin(e.yaw) * 3, vz: -Math.cos(e.yaw) * 3, vy: 5.5, t: 0 }); if (e.k === 'shaman') { waves.push({ x: e.x, z: e.z, r: 6, d: 0.8, t: 0, c: '#8ff0dc', n: 30 }); puff(50, e.x, e.z, h + 1, ['#8ff0dc', '#fff', COL[e.tribe]], { s: 5, up: 7, sz: 1.5, life: 1.3, g: 3 }); } puff(12, e.x, e.z, h + 0.4, [COL[e.tribe] || '#b9a68a', '#f3e3c3'], { s: 1.4, up: 3, g: 2, life: 1 }); break;
    case 'splash': puff(12, e.x, e.z, 0.1, ['#dff7f2', '#7fd0cc'], { s: 1.6, up: 4 }); break;
    case 'fall': puff(50, e.x, e.z, h + 0.6, ['#8a5a35', COL[e.tribe], '#f3e3c3', '#b9a08a'], { s: 4, up: 6, sz: 2 }); shake = Math.max(shake, 0.35); break;
    case 'built': puff(24, e.x, e.z, h + 1.5, ['#ffe27a', '#fff'], { s: 3, up: 4, g: 3 }); break;
    case 'born': case 'trained': puff(8, e.x, e.z, h + 1, ['#fff', '#ffe27a'], { s: 1, up: 3, g: 2 }); break;
    case 'preach': puff(4, e.x, e.z, h + 1, '#ffe27a', { s: 0.5, up: 2, g: 0 }); break;
    case 'totem': puff(80, e.x, e.z, h + 3, ['#ffb52e', '#ff7a1a', '#fff'], { s: 5, up: 8, sz: 1.6, life: 1.4 }); break;
  }
}

/* ---------- Rendu d'une image ---------- */
const colT = COL.map(c => new T3.Color(c)), white = new T3.Color('#fff'), pale = new T3.Color('#dfe6ff'); colT[Sim.WILD] = new T3.Color('#b9a68a');
const fade = new T3.Color(), gold = new T3.Color('#ffd76a'), hot = new T3.Color('#ffffff'), riftCol = new T3.Color('#ff5a3c'), tmpC = new T3.Color(), v2 = new T3.Vector3();
const hidden = (x, z) => Math.hypot(wd(cam.x, x), wd(cam.z, z)) > 70 || !!g.seen && !g.seen[((Math.round(z) & (N - 1)) << NS) | (Math.round(x) & (N - 1))]; // de l'autre côté de la planète
/* Allure : couleur et espèce de chaque tempérament (le joueur choisit la sienne, la rivale concernée prend l'autre) */
const LOOK = { col: [0, 1, 2, 3].map(i => PAL[i]), sty: [0, 1, 2, 3], stem: null, crown: null, good: '#7fe08a', bad: '#ff6a5e', cvd: false };
const CAPTOP = [0.42, 0.9, 0.78, 1.42, 1.04, 2, 1.72, 1.04], CAPAT = { shaman: [1.1, 0.54], warrior: [0.62, 0.47], preacher: [0.82, 0.32], spy: [0.74, 0.34] }; // sommet du chapeau, pour poser la parure
let worn = '';
function restem() { const sp = LOOK.sty[LOOK.mine || 0], key = sp + (LOOK.stem || ''); if (key === worn || !inst['brave' + sp]) return; const was = worn; worn = key; for (const q of new Set([sp, was === '' ? sp : +was[0]])) { SP = q; STEM[q] = q === sp && LOOK.stem || STEM0[q]; for (const k of STYLED) { const m = inst[k + q], o = m.geometry; m.geometry = merge(shape(k)); o.dispose(); } } SP = 0; } let byT = [0, 1, 2, 3];
function dress() { if (!g) return; restem(); g.tribes.forEach((t, i) => { byT[i] = LOOK.sty[t.who]; COL[i] = LOOK.col[t.who]; colT[i].set(COL[i]); colB[i].set(COL[i]).multiplyScalar(0.78); }); for (const k in ghosts) if (STYLED.includes(BSHAPE[k])) ghosts[k].geometry = inst[BSHAPE[k] + byT[0]].geometry; }
const nm = (k, t) => inst[k] ? k : k + (byT[t] || 0);
function put(name, x, z, h, yaw, sx, sy, sz, col, lean) { if (hidden(x, z)) return; const m = inst[name]; if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count, matrix(x, z, h, yaw, sx, sy, sz, lean)); if (col) m.setColorAt(m.count, col); m.count++; }
let landT = 0; const me0 = v => v.me || 0;
function setWorld() { // change d'ambiance quand la planète change
  lastG = g; corpses = []; slashes = []; waves = []; if (g.N !== N) { N = g.N; NS = Math.log2(N); textures(); uni.uMap.value = tex; uni.uTer.value = terrTex; uni.uRoad.value = roadTex; uni.uFog.value = fogTex; uni.uN.value = N; } g.texDirty = true; roadTex.image.data.set(g.road || new Uint8Array(N * N)); roadTex.needsUpdate = true; uni.uFogOn.value = g.seen ? 1 : 0; if (g.seen) { fogTex.image.data.set(g.seen); fogTex.needsUpdate = true; } dress(); bio = BIOME[g.biome]; uni.uP.value = bio.p.map(rgb); scene.background.set(bio.sky); atmo.material.uniforms.hc.value.set(...bio.halo); sun.color.set(bio.sun); hemi.groundColor.set(bio.p[5]); decor = [];
  const cols = bio.tuft.map(c => new T3.Color(c)), rock = new T3.Color(bio.p[5]).multiplyScalar(0.72);
  for (let i = 0; i < 3000 * (N / 128) ** 2 && decor.length < 480 * (N / 128) ** 1.6; i++) { const x = Math.random() * N, z = Math.random() * N, h = heightAt(g, x, z), st = decor.length % 5 === 4; if (h < 0.55 || h > 6 || g.road && g.road[(Math.round(z) & (N - 1)) << NS | (Math.round(x) & (N - 1))] > 60 || g.tribes.some(t => Sim.dist(t.base, { x, z }) < 4)) continue; decor.push({ x, z, st, r: Math.random() * 6, s: st ? 0.6 + Math.random() * 0.4 : 0.7 + Math.random() * 0.7, c: st ? rock : cols[i % 3] }); }
}
const camR = new T3.Vector3(), BIG = { brave: 1.1, wild: 1.2, warrior: 1.5, fire: 1.45, preacher: 1.45, spy: 1.3, shaman: 1.6 }, SMALL = { brave: 0.72, wild: 0.78, warrior: 0.95, fire: 0.92, preacher: 0.92, spy: 0.82, shaman: 1.12 }; let SIZE = BIG, U = 1; // U : tout ce qui flotte autour d'un corps suit sa taille
function bar(x, z, h, w, f, col, th = 0.16) { if (hidden(x, z)) return; // jauge face caméra
  for (const [k, W, c] of [['barA', w, '#1c1018'], ['barB', Math.max(0.001, w * Sim.clamp(f, 0, 1)), col]]) { const m = inst[k]; if (m.count >= 260) return; project(x, z, h, v); v.addScaledVector(camR, -w / 2); m.setMatrixAt(m.count, m4.compose(v, camera.quaternion, sv.set(k === 'barA' ? W + 0.1 : W, k === 'barA' ? th + 0.1 : th, 1))); m.setColorAt(m.count++, tmpC.set(c)); }
}
function draw(game, dt, view) {
  g = game; if (g !== lastG) setWorld(); SIZE = g.small ? SMALL : BIG; U = g.small ? 0.66 : 1; time += dt; uni.uTime.value = time; if (dt > 0.034) { if (++slow > 90 && quality) { quality = 0; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } resize(); } } else slow = Math.max(0, slow - 1);
  if (cam.want) { cam.dist += (cam.want - cam.dist) * (1 - Math.exp(-dt * 11)); if (Math.abs(cam.want - cam.dist) < 0.05) cam.want = 0; }
  if (cam.tx != null) { const k = 1 - Math.exp(-dt * 7), dx = wd(cam.x, cam.tx), dz = wd(cam.z, cam.tz); cam.x = wrap(cam.x + dx * k); cam.z = wrap(cam.z + dz * k); if (Math.hypot(dx, dz) < 0.1) cam.tx = null; }
  if (g.texDirty) { g.texDirty = false; for (let i = 0; i < N * N; i++) { const k = i * 4; data[k] = g.H[i]; data[k + 1] = g.L[i]; data[k + 2] = g.S[i]; data[k + 3] = g.W[i]; } tex.needsUpdate = true; }
  const bx = Math.floor(cam.x), bz = Math.floor(cam.z); uni.uBase.value[0] = bx; uni.uBase.value[1] = bz; uni.uFrac.value.set(cam.x - bx, cam.z - bz);
  const zr = Sim.clamp((cam.dist - 22) / 55, 0, 1); R = 74 - 34 * zr * zr * (3 - 2 * zr); uni.uR.value = R; atmo.position.y = -R; atmo.scale.setScalar(R / 40);
  if (g.seen && (fogT -= dt) <= 0) { fogT = 0.07; const a = fogTex.image.data, b = g.seen; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { const d = b[i] - a[i]; a[i] += d > 0 ? Math.min(d, 42) : Math.max(d, -16); } fogTex.needsUpdate = true; }
  const c = view.cursor; uni.uCur.value.set(c ? wd(cam.x, c.x) : 0, c ? wd(cam.z, c.z) : 0, c ? c.r : 0, c ? 1 : 0); if (c) uni.uCurCol.value.set(c.col);
  uni.uTerOn.value = view.land ? 1 : 0; if (view.land && (landT -= dt) <= 0) { landT = 0.4; terr.fill(0); for (const b of g.buildings) if (b.t === me0(view) && b.done >= 1 && !b.razed) { const q = Sim.landR(b, view.land === 'tower'), k = Math.ceil(q); for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const d = Math.hypot(i, j); if (d < q + 0.5) { const n = (((Math.round(b.z) + j) & (N - 1)) << NS) | ((Math.round(b.x) + i) & (N - 1)); terr[n] = Math.max(terr[n], Math.min(255, (q + 0.5 - d) * 255)); } } } terrTex.needsUpdate = true; } else if (!view.land) landT = 0;
  uni.uOm.value.forEach((q, i) => { const o = g.omens[i]; q.set(o ? wd(cam.x, o.x) : 0, o ? wd(cam.z, o.z) : 0, o ? Math.max(1.8, Sim.SPELL[o.spell].r) : 1, o ? Math.max(0.02, 1 - o.left / o.d) : 0); });
  const r = view.range; uni.uRange.value.set(r ? wd(cam.x, r.x) : 0, r ? wd(cam.z, r.z) : 0, r ? r.r : 0, r ? 1 : 0);

  for (const k in inst) inst[k].count = 0; camR.set(1, 0, 0).applyQuaternion(camera.quaternion);
  const riders = new Map(), me = view.me;
  for (const u of g.units) {
    if (u.inB && u.st !== 'man' && u.st !== 'ride' || u.inv > 0 && u.t !== me && me != null || g.seen && u.t !== me && Sim.sight(g, u) < 255) continue;
    let ux = u.x, uz = u.z, h = heightAt(g, u.x, u.z) + (u.st === 'drown' ? u.y : Math.max(0, u.y)) + (u.st === 'man' && u.inB ? 3.25 : 0); if (u.st === 'man' && u.inB && u.inB.inside.length > 1) { const q = u.k === 'shaman' ? 0.42 : -0.42; ux += q * Math.cos(cam.yaw); uz -= q * Math.sin(cam.yaw); }
    if (u.st === 'ride') { const w = u.inB, i = riders.get(w) || 0; riders.set(w, i + 1); const a = i * 2.1 + w.rot, q = w.type === 'boat' ? 0.55 : 0.22; ux += Math.cos(a) * q; uz += Math.sin(a) * q; h = Math.max(0, heightAt(g, w.x, w.z)) + w.y + 0.45; }
    const hop = u.moving ? Math.abs(Math.sin(u.walkT * 11)) * 0.16 : u.act ? Math.abs(Math.sin(time * 9 + u.id)) * 0.1 : u.st === 'listen' || u.st === 'captive' ? 0 : Math.sin(time * 2 + u.id) * 0.02;
    const s = u.st === 'listen' ? 0.75 : u.st === 'captive' ? 0.8 : 1; let lean = u.air ? u.light ? -0.55 : time * 9 : u.moving ? 0.12 : u.act ? Math.sin(time * 9 + u.id) * 0.22 : 0;
    let col = u.hitT > 0 ? tmpC2.copy(colT[u.t]).lerp(hot, 0.45) : colT[u.t]; if (!(u.hitT > 0) && (u.inv > 0 || u.ghost && u.t === me || u.k === 'spy' && u.reveal <= 0)) col = tmpC2.copy(col).lerp(pale, u.k === 'spy' ? 0.35 : 0.65); if (u.hypT && Math.sin(time * 8) > 0.3) col = hyp; if (u.rage > 0 && Math.sin(time * 14 + u.id) > 0.4) col = red;
    const strike = (u.k === 'warrior' || u.k === 'brave' || u.k === 'preacher' || u.k === 'shaman') && u.cd > 0.55 && u.cd <= 0.8 && u.tgt || u.k === 'fire' && u.cd > 1.3, veil = me != null && u.k === 'spy' && u.t !== me && u.reveal <= 0; if (strike && !u.air) lean = u.k === 'fire' ? -0.35 : 0.75; if (veil) col = colT[me]; if (strike && !u.air && !u.inB) { const q = u.k === 'fire' ? -0.16 : 0.34; ux += Math.sin(u.yaw) * q; uz += Math.cos(u.yaw) * q; } // l'élan du coup, le recul du tir
    put(veil ? nm('brave', me) : nm(u.k, u.t), ux, uz, h + hop + (strike ? 0.12 : 0), u.yaw, SIZE[u.k], SIZE[u.k] * s * (1 + hop * 0.5), SIZE[u.k], col, lean);
    if (LOOK.crown && u.t === (me || 0) && CAPAT[u.k] && !u.air) { const [y, q] = CAPAT[u.k], f = { shaman: 0.78, warrior: 0.62, preacher: 0.7, spy: 0.8 }[u.k], z = SIZE[u.k], k = z * (u.k === 'shaman' ? 1.25 : 0.95); put(LOOK.crown, ux, uz, h + hop + (y + q * CAPTOP[byT[0]] * ([0, 2, 3, 5, 6, 7].includes(byT[0]) ? 1 : f / 0.8) * 0.96) * z * s, /Star|Moon|Sun|Sky/.test(LOOK.crown) ? time * 0.9 + u.id : u.yaw, k, k, k, null, lean); }
    if (u.st === 'listen' && u.conv > 0) { bar(ux, uz, h + 1.75 * U, U, u.conv, COL[u.ear || 0], 0.15); if (Math.random() < dt * 2.5) puff(1, ux, uz, h + 1.3 * U, '#ffe27a', { s: 0.3, up: 1.3, g: -0.6, life: 1, sz: 0.8 }); }
    if (u.shield > 0) put('bubble', ux, uz, h + 0.7 * U, 0, U, U, U);
    if (u.carry) put('log', ux, uz, h + 1.4 * U, u.yaw, U, U, U);
    if (view.sel.has(u)) { const f = u.hp / Sim.KIND[u.k].hp, q = (u.k === 'shaman' ? 1.6 : 1.15) * U; put('ring', ux, uz, h - Math.max(0, u.y), 0, q, 1, q, LOOK.cvd ? tmpC.set(LOOK.bad).lerp(tmpC2.set(LOOK.good), Math.max(0, f * 1.4 - 0.4)) : tmpC.setHSL(f * 0.33, 0.9, 0.6)); if (f < (view.sel.size > 12 ? 0.6 : 0.97) || view.hover === u) bar(ux, uz, h + 1.9 * U, 0.9 * U, f, f > 0.5 ? LOOK.good : LOOK.bad, 0.1); }
    else if (u.k !== 'shaman' && u.t !== Sim.WILD && (view.hover === u || u.hp < Sim.KIND[u.k].hp * 0.35 && g.time - (u.hitAt == null ? -99 : u.hitAt) < 4)) bar(ux, uz, h + 1.9 * U, 0.9 * U, u.hp / Sim.KIND[u.k].hp, u.t === me ? LOOK.good : LOOK.bad, 0.1);
    else if (u.k === 'shaman' && (view.hover === u || u.hp < Sim.KIND.shaman.hp * 0.97)) bar(ux, uz, h + 2.6 * U, 1.2 * U, u.hp / Sim.KIND.shaman.hp, u.t === me ? LOOK.good : LOOK.bad, 0.12);
  }
  for (let i = corpses.length - 1; i >= 0; i--) { const c = corpses[i]; c.t += dt; if (c.t > 1.1) { corpses.splice(i, 1); continue; } c.vy -= 20 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y = Math.max(0, c.y + c.vy * dt); const q = SIZE[c.k] * Math.min(1, (1.1 - c.t) * 4); put(nm(c.k, c.tribe), c.x, c.z, heightAt(g, c.x, c.z) + c.y + 0.2, c.yaw, q, q, q, colT[c.tribe], -Math.min(1.6, c.t * 7)); }
  for (let i = slashes.length - 1; i >= 0; i--) { const q = slashes[i]; q.t += dt; const k = q.t / 0.2; if (k > 1) { slashes.splice(i, 1); continue; } const S = (0.9 + k * 0.6) * q.big; put('slash', q.x - Math.sin(q.yaw) * 0.7, q.z - Math.cos(q.yaw) * 0.7, q.y, q.yaw + q.w * (0.7 - k * 1.4), S, 1, S, fade.set('#fff3d0').multiplyScalar(1 - k * k), q.w * 0.25); }
  const wave = (x, z, r, n, col, w = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, y = heightAt(g, X, Z); if (y > -0.2) put('dash', X, Z, y + 0.12, a, r * 6.2832 / n * 0.62, 1, w, col); } };
  for (let i = waves.length - 1; i >= 0; i--) { const q = waves[i]; q.t += dt; const k = q.t / q.d; if (k > 1) { waves.splice(i, 1); continue; } wave(q.x, q.z, q.r * (0.25 + 0.75 * Math.sqrt(k)), q.n, fade.set(q.c), 2.6 * (1 - k)); }
  if (view.sel && view.sel.size) { const h = new Set(); for (const u of view.sel) if (u.st === 'in' && u.inB) h.add(u.inB); for (const b of h) put('ring', b.x, b.z, heightAt(g, b.x, b.z) + 0.05, 0, b.r * 1.5, 1, b.r * 1.5, tmpC.set(LOOK.good)); } // des habitants choisis, encore chez eux : on entoure leur hutte
  for (const u of g.units) if (u.k === 'preacher' && (!u.inB || u.st === 'man') && u.hp > 0 && u.preachT != null && g.time - u.preachT < 0.4) { const k = (time * 0.55 + u.id * 0.37) % 1; wave(u.x, u.z, 0.8 + k * (Sim.preachR(g, u) - 0.8), u.inB ? 40 : 26, fade.set(COL[u.t]).lerp(gold, k < 0.5 ? 0.15 : 0.4), 2.4 * (1 - k * k)); }
  for (const c of g.cages || []) { const h = heightAt(g, c.x, c.z); if (!c.free) { put('cage', c.x, c.z, h - 0.05, c.k, 1, 1, 1); if (c.prog > 0) bar(c.x, c.z, h + 2.9, 2.2, c.prog, '#ffe27a'); } }
  if (view.beacon) { const p = view.beacon, h = Math.max(0, heightAt(g, p.x, p.z)); put('arrow', p.x, p.z, h + (p.h || 2.6) + Math.sin(time * 4) * 0.3, time * 1.5, 1, 1, 1); wave(p.x, p.z, 1.2 + (time * 0.9 % 1) * 1.2, 14, fade.set('#ffcb4d'), 1.8 * (1 - time * 0.9 % 1)); }
  if (view.path) for (const p of view.path) put('flag', p.x, p.z, heightAt(g, p.x, p.z), time * 0.5, 0.55, 0.55, 0.55, white);
  const logs = (b, n) => { const c = Math.cos(b.rot), q = Math.sin(b.rot); for (let i = 0; i < Math.min(n, 9); i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i - [0, 4, 7][row], lx = (k - (3 - row) / 2) * 0.24 + b.r * 0.55, lz = b.r + 0.55, X = b.x + lx * c + lz * q, Z = b.z - lx * q + lz * c; put('log', X, Z, heightAt(g, X, Z) + 0.12 + row * 0.17, b.rot + 1.57, 1.3, 1.3, 1.3); } };
  for (const b of g.buildings) {
    const h = heightAt(g, b.x, b.z) - 0.08, sh = b.hitT > 0 ? Math.sin(time * 60) * 0.03 : 0, tall = TALL[b.type] || 1, name = nm(b.type === 'hut' ? 'hut' + b.lvl : BSHAPE[b.type], b.t), c = b.type === 'circle' ? colT[b.t] : colB[b.t];
    if (b.done < 1) { // piquets, puis charpente, puis murs et toit
      put('stakes', b.x, b.z, h, b.rot, b.r, 1, b.r, c);
      if (b.done > 0) { put('frame', b.x, b.z, h, b.rot, b.r * 0.92, tall * Math.min(1, b.done * 2.6), b.r * 0.92); if (b.done > 0.3) { const k = (b.done - 0.3) / 0.7; put(name, b.x, b.z, h, b.rot, 0.7 + k * 0.28, 0.1 + k * 0.88, 0.7 + k * 0.28, c); } }
      logs(b, b.wood - Math.floor(b.done * b.need + 0.01)); bar(b.x, b.z, h + tall + 0.7, 1.9, b.prep < 1 ? b.prep : b.done, b.prep < 1 ? '#c9a06a' : '#ffcb4d');
    } else {
      const hurtK = 1 - Math.max(0, b.hp) / b.max, sink = b.razed ? hurtK : 0;
      put(name, b.x, b.z, h - sink * tall, b.rot, 1, 1, 1, c, sh + hurtK * 0.14);
      if (b.work) put('frame', b.x, b.z, h, b.rot, b.r + 0.35, 1.2 + b.work * (b.lvl === 2 ? 3 : 1.6), b.r + 0.35);
      if (b.outpost) { put('flag', b.x + 1.5, b.z + 0.3, h, Math.sin(time * 1.3) * 0.25, 2.1, 2.1, 2.1, colT[b.t]); put('flag', b.x - 1.5, b.z + 0.3, h, Math.sin(time * 1.3 + 1) * 0.25, 1.6, 1.6, 1.6, colT[b.t]); }
      if (b.pile) logs(b, b.pile);
      if (hurtK > 0.35 && Math.random() < dt * 5) puff(1, b.x + Math.random() - 0.5, b.z + Math.random() - 0.5, h + tall * 0.8, hurtK > 0.65 ? ['#ff8a2a'] : ['#5b4a4c'], { s: 0.3, up: 1.8, g: -1, life: 1.4, sz: 2.2 });
      else if (b.type === 'hut' && b.inside.length && Math.random() < dt * 0.9) puff(1, b.x, b.z, h + [0, 2.3, 2.8, 4.2][b.lvl], '#e9dfe4', { s: 0.15, up: 0.9, g: -0.4, life: 2, sz: 1.3 });
      if (view.selB === b && b.type !== 'circle' || hurtK > 0.03 && g.time - b.hitAt < 5) bar(b.x, b.z, h + tall + 1.1, 2.1, 1 - hurtK, b.t === me ? LOOK.good : LOOK.bad);
      if (b.t === me && b.type === 'hut' && b.up >= 1 && !b.work && b.lvl < 3) bar(b.x, b.z, h + tall + 0.8, 1.2, b.pile / 3, '#c89a63', 0.12);
      if (b.work) bar(b.x, b.z, h + tall + 1.6, 1.9, b.work, '#ffcb4d');
    }
    if (view.selG && view.selG.length > 1 && view.selG.includes(b) && view.selB !== b) put('ring', b.x, b.z, h + 0.08, 0, b.r * 2.1, 1, b.r * 2.1, white);
    if (view.selB === b) { put('ring', b.x, b.z, h + 0.08, 0, b.r * 2.1, 1, b.r * 2.1, white); if (b.rally) put('flag', b.rally.x, b.rally.z, heightAt(g, b.rally.x, b.rally.z), time, 1, 1, 1, c); }
  }
  for (const w of g.vehicles) if (w.t === me || Sim.sight(g, w) === 255) { const h = Math.max(0, heightAt(g, w.x, w.z)) + w.y + (w.type === 'boat' ? Math.sin(time * 1.8 + w.id) * 0.06 - 0.12 : Math.sin(time * 1.4 + w.id) * 0.1 * Math.min(1, w.y)); put(w.type, w.x, w.z, h, w.rot, 1, 1, 1, w.hitT > 0 ? hot : colT[w.t], w.type === 'boat' ? Math.sin(time * 1.3 + w.id) * 0.05 : 0); if (view.selV === w || view.selF && view.selF.includes(w)) put('ring', w.x, w.z, Math.max(0.05, heightAt(g, w.x, w.z)), 0, 2.6, 1, 2.6, white); if (w.hp < w.max * 0.97) bar(w.x, w.z, h + 4, 1.6, w.hp / w.max, w.t === me ? LOOK.good : LOOK.bad); }
  for (const a of g.angels) put('angel', a.x, a.z, a.y + Math.sin(time * 5) * 0.25, a.yaw, 1.15, 1.15, 1.15, colT[a.t], 0.25);
  for (const T of g.totems) { const shp = !T.statue ? 'totem' : T.again ? 'obelisk' : T.offer ? 'offer' : T.deed ? 'world' : T.vault != null ? 'vault' : 'statue'; put(shp, T.x + (T.sink ? Math.sin(time * 40) * 0.05 : 0), T.z, heightAt(g, T.x, T.z) - (T.sink || 0) * 4.6, 0.4 + (T.sink || 0) * 2, 1, T.left || T.statue ? 1 : 0.65, 1); if (T.sink && Math.random() < dt * 20) puff(1, T.x + Math.random() * 2 - 1, T.z + Math.random() * 2 - 1, heightAt(g, T.x, T.z), ['#c9ab84', '#ffe27a'], { s: 1.5, up: 3, sz: 1.3 }); if (!T.statue && T.prog > 0 && T.left && Math.random() < dt * 30) puff(1, T.x + Math.random() - 0.5, T.z + Math.random() - 0.5, heightAt(g, T.x, T.z) + 3.4, ['#ffb52e', COL[T.by]][Math.random() < 0.5 ? 0 : 1], { s: 0.7, up: 5, g: -1, life: 2, sz: 1.5 }); if (T.vault != null && T.left) put('flag', T.x + 2.4, T.z + 0.5, heightAt(g, T.x + 2.4, T.z + 0.5), Math.sin(time) * 0.3, 1.5, 1.5, 1.5, colT[T.vault]); if (T.statue && T.left && Math.random() < dt * 6) puff(1, T.x, T.z, heightAt(g, T.x, T.z) + 3.6, '#8ff0dc', { s: 0.6, up: 1.2, g: -0.5, life: 1.3, sz: 0.8 }); if (T.prog > 0 && T.left) bar(T.x, T.z, heightAt(g, T.x, T.z) + 5.2, 2.4, T.prog, COL[T.by]); }
  for (const p of g.springs) { const h = heightAt(g, p.x, p.z); put('spring', p.x, p.z, h, 0.3, 1, 1, 1, p.by >= 0 ? colT[p.by] : white); if (p.hold > 0) bar(p.x, p.z, h + 3.6, 2.2, p.hold, COL[p.claim]); if (Math.random() < dt * 5) puff(1, p.x, p.z, h + 0.4, '#8ff0dc', { s: 0.8, up: 2, g: -0.3, life: 1.6, sz: 0.8 }); }
  for (const q of g.rings) for (let i = 0; i < 8; i++) { const a = i * 0.785, X = q.x + Math.cos(a) * 1.3, Z = q.z + Math.sin(a) * 1.3; put('tiny', X, Z, heightAt(g, X, Z), a, 1, 0.8 + (i % 3) * 0.2, 1); }
  for (const t of g.trees) if (Math.hypot(wd(cam.x, t.x), wd(cam.z, t.z)) < 66) { const s = 0.45 + Math.min(4, t.size) * 0.17; if (t.log) { for (let i = 0; i < Math.min(6, Math.ceil(t.size)); i++) put('log', t.x + (i % 3 - 1) * 0.26, t.z, heightAt(g, t.x, t.z) + 0.12 + (i / 3 | 0) * 0.22, t.rot, 1, 1, 1); continue; } put(bio.tree, t.x, t.z, heightAt(g, t.x, t.z) - 0.05, t.rot, s, s * (1 + Math.sin(time + t.id) * 0.015), s); }
  for (const q of g.rifts || []) put('ring', q.x, q.z, Math.max(0.05, heightAt(g, q.x, q.z)) + 0.05, 0, 2.4 + Math.sin(time * 6) * 0.3, 1, 2.4 + Math.sin(time * 6) * 0.3, riftCol);
  if (quality && cam.dist < 62) for (const d of decor) if (Math.hypot(wd(cam.x, d.x), wd(cam.z, d.z)) < 44) { const i = ((Math.round(d.z) & (N - 1)) << NS) | (Math.round(d.x) & (N - 1)); if (g.H[i] > 0.4 && g.S[i] < 0.2 && g.W[i] <= 0) put(d.st ? 'stone' : 'tuft', d.x, d.z, heightAt(g, d.x, d.z), d.r, d.s, d.s, d.s, d.c); }
  if (quality && parts.length < 500 && Math.random() < dt * 24) { const a = bio.air[1], up = a === 'ember' ? 1.5 : a === 'pollen' ? 0.4 : -1.4, r = Math.min(40, cam.dist); parts.push({ x: cam.x + (Math.random() - 0.5) * r * 1.6, z: cam.z + (Math.random() - 0.5) * r * 1.6, y: cam.h + (up > 0 ? Math.random() * 4 : 6 + Math.random() * 6), vx: a === 'sand' ? 5 : Math.random() - 0.5, vz: Math.random() - 0.5, vy: up, g: 0, life: 5, t: 0, sz: a === 'leaf' ? 0.7 : 0.4, c: bio.air[0] }); }
  for (const t of g.tornados) for (let i = 0; i < 11; i++) { const k = i / 10, w = Math.min(1, t.life) * Math.min(1, (9 - t.life) * 2 + 0.1), rad = (0.3 + k * k * 1.5) * w; put('wind', t.x + Math.sin(time * 5 + i * 0.7) * 0.35 * k, t.z + Math.cos(time * 5 + i * 0.7) * 0.35 * k, heightAt(g, t.x, t.z) + 0.3 + i * 0.62, time * 12 + i, rad, 0.7, rad); }
  for (const s of g.shots) { const m = s.kind === 'meteor'; if (Math.random() < (m ? 0.9 : 0.5)) puff(1, s.x, s.z, s.y, ['#ff7a1a'], { s: 0.5, up: 1, life: 0.35, sz: m ? 2 : 1, g: 0 }); }
  let n = 0;
  const pp = (x, z, y, s, col) => { if (n >= 900 || hidden(x, z)) return; partMesh.setMatrixAt(n, matrix(x, z, y, time * 5 + n, s, s, s)); partMesh.setColorAt(n++, tmpC.set(col)); };
  for (const s of g.swarms) for (let i = 0; i < 34; i++) { const a = time * (3 + i % 5) + i * 1.7, q = 0.5 + (i % 7) * 0.33; pp(s.x + Math.cos(a) * q, s.z + Math.sin(a * 1.1) * q, heightAt(g, s.x, s.z) + 0.6 + Math.sin(a * 1.7 + i) * 0.5 + (i % 4) * 0.25, 0.65, i % 3 ? '#2a1c12' : '#e8b13a'); }
  for (const s of g.shots) if (Sim.sight(g, s) === 255) pp(s.x, s.z, s.y, s.kind === 'meteor' ? 4 : 1.8, '#ffd23c');
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; pp(p.x, p.z, p.y, p.sz * (1 - p.t / p.life), p.c); }
  partMesh.count = n; partMesh.instanceMatrix.needsUpdate = true; partMesh.instanceColor.needsUpdate = true;
  for (const k in inst) { const m = inst[k]; m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  for (const k in ghosts) ghosts[k].visible = false;
  if (view.ghost) { const q = ghosts[view.ghost.type]; q.visible = true; q.matrix.copy(matrix(view.ghost.x, view.ghost.z, Math.max(0, heightAt(g, view.ghost.x, view.ghost.z)), view.ghost.rot || 0, 1, 1, 1)); q.material.color.set(view.ghost.ok ? LOOK.cvd ? LOOK.good : '#8dffb0' : LOOK.bad); }
  // Éclairs
  flash.intensity = 0;
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.life -= dt; if (b.mesh) { scene.remove(b.mesh); b.mesh.geometry.dispose(); } if (b.life <= 0) { bolts.splice(i, 1); continue; }
    const p = [], h0 = heightAt(g, b.x, b.z); let X = 0, Z = 0; for (let k = 0; k <= 12; k++) { p.push(project(b.x + X, b.z + Z, h0 + k * 2, new T3.Vector3())); X += (Math.random() - 0.5) * 1.6; Z += (Math.random() - 0.5) * 1.6; }
    b.mesh = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(p, false, 'catmullrom', 0), 24, 0.13, 4), boltMat); scene.add(b.mesh); project(b.x, b.z, h0 + 6, flash.position); flash.intensity = 90 * b.life; }
  // Caméra
  let gh = 0; for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) gh += Math.max(0, heightAt(g, cam.x + i, cam.z + j)) / 5; cam.h += (gh - cam.h) * (1 - Math.exp(-dt * 4));
  const t = Sim.clamp((cam.dist - 12) / 80, 0, 1), pitch = (g && g.small ? 0.58 : 0.72) + t * (g && g.small ? 0.76 : 0.62); shake = Math.max(0, shake - dt * 1.4); const k = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : shake * shake * 0.5;
  camera.position.set(Math.sin(cam.yaw) * Math.cos(pitch) * cam.dist + (Math.random() - 0.5) * k, cam.h + Math.sin(pitch) * cam.dist + (Math.random() - 0.5) * k, Math.cos(cam.yaw) * Math.cos(pitch) * cam.dist); camera.lookAt(0, cam.h, 0);
  const S = Math.min(46, 14 + cam.dist * 0.8), sc = sun.shadow.camera; if (Math.abs(sc.right - S) > 1) { sc.left = sc.bottom = -S; sc.right = sc.top = S; sc.updateProjectionMatrix(); }
  const cw = renderer.domElement.clientWidth, ch = renderer.domElement.clientHeight; if (offset && cw > 760) camera.setViewOffset(cw, ch, -cw * offset, 0, cw, ch); else if (camera.view) camera.clearViewOffset();
  renderer.render(scene, camera);
}
const colB = PAL.map(c => new T3.Color(c));
let corpses = [], slashes = [], waves = [];
const tmpC2 = new T3.Color(), hyp = new T3.Color('#d58aff'), red = new T3.Color('#ff2a1a');
const boltMat = new T3.MeshBasicMaterial({ color: '#eaf4ff' });

/* ---------- Souris vers carte, carte vers écran ---------- */
const ray = new T3.Raycaster(), nd = new T3.Vector2();
function pick(px, py) {
  const c = renderer.domElement; nd.set(px / c.clientWidth * 2 - 1, 1 - py / c.clientHeight * 2); ray.setFromCamera(nd, camera);
  const o = ray.ray.origin, d = ray.ray.direction, at = s => { const x = o.x + d.x * s, y = o.y + d.y * s + R, z = o.z + d.z * s, r = Math.hypot(x, y, z), th = Math.acos(y / r), l = Math.hypot(x, z) || 1; return { x: wrap(cam.x + x / l * th * R), z: wrap(cam.z + z / l * th * R), a: r - R }; };
  let prev = 0; for (let s = 1; s < 220; s += 0.5) { const p = at(s); if (p.a < 14 && p.a <= Math.max(0, heightAt(g, p.x, p.z))) { let a = prev, b = s; for (let i = 0; i < 8; i++) { const m = (a + b) / 2, q = at(m); q.a <= Math.max(0, heightAt(g, q.x, q.z)) ? b = m : a = m; } return at(b); } prev = s; }
  return null;
}
function toScreen(x, z, h) { if (hidden(x, z)) return null; // null si derrière l'horizon
  project(x, z, h, v2); const nx = v2.x, ny = v2.y + R, nz = v2.z, l = Math.hypot(nx, ny, nz); const p = camera.position; if ((p.x - v2.x) * nx / l + (p.y - v2.y) * ny / l + (p.z - v2.z) * nz / l < 0) return null;
  v2.project(camera); const c = renderer.domElement; return { x: (v2.x + 1) / 2 * c.clientWidth, y: (1 - v2.y) / 2 * c.clientHeight };
}
window.View = { PAL, LOOK, dress, BIOME, set offset(o) { offset = o; }, set quality(q) { quality = q; slow = 0; sun.castShadow = !!q; resize(); }, get quality() { return quality; }, init, resize, draw, fx, pick, toScreen, cam, COL, focus(x, z) { cam.tx = x; cam.tz = z; }, clear() { parts = []; for (const b of bolts) if (b.mesh) scene.remove(b.mesh); bolts = []; } };
})();
