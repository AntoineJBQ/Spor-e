/* Sporée : règles du jeu, sans aucun affichage.
   Le monde est une grille N x N dont les bords se rejoignent (un tore).
   Tout l'état est dans l'objet g ; step(g, dt) le fait avancer. */
(function (root) {
'use strict';
const N = 128, HALF = N / 2;

/* ---------- Réglages d'équilibrage ---------- */
const KIND = {
  brave:    { nom: 'Fidèle',    hp: 50,  dmg: 6,  spd: 3.2, reach: 1.0 },
  warrior:  { nom: 'Guerrier',  hp: 140, dmg: 17, spd: 3.2, reach: 1.0 },
  fire:     { nom: 'Cracheur',  hp: 70,  dmg: 13, spd: 3.1, reach: 8 },
  preacher: { nom: 'Prêcheur',  hp: 80,  dmg: 7,  spd: 3.0, reach: 1.0 },
  shaman:   { nom: 'Chamane',   hp: 190, dmg: 14, spd: 3.8, reach: 1.0 },
  wild:     { nom: 'Sauvage',   hp: 40,  dmg: 0,  spd: 1.4, reach: 1.0 }
};
const BUILD = {
  circle: { nom: 'Cercle de renaissance', r: 2.2, wood: 0, hp: 9999 },
  hut:    { nom: 'Hutte',        r: 1.7, wood: 3, hp: 260 },
  war:    { nom: 'Camp guerrier', r: 2.2, wood: 5, hp: 420, trains: 'warrior',  mana: 22 },
  fire:   { nom: 'Fosse à feu',  r: 2.2, wood: 5, hp: 420, trains: 'fire',     mana: 32 },
  temple: { nom: 'Temple',       r: 2.2, wood: 5, hp: 420, trains: 'preacher', mana: 34 },
  tower:  { nom: 'Tour de guet', r: 1.1, wood: 2, hp: 220 }
};
const HUTCAP = [0, 3, 5, 7];
const SPELL = {
  blast:     { nom: 'Souffle',      cost: 16,  max: 4, range: 9,  r: 3.4 },
  convert:   { nom: 'Conversion',   cost: 16,  max: 4, range: 9,  r: 4.5 },
  lightning: { nom: 'Éclair',       cost: 60,  max: 4, range: 12, r: 1.6 },
  bridge:    { nom: 'Pont de terre', cost: 60, max: 3, range: 15, r: 2 },
  tornado:   { nom: 'Tornade',      cost: 85,  max: 3, range: 12, r: 2.5 },
  swamp:     { nom: 'Marécage',     cost: 80,  max: 3, range: 11, r: 3 },
  flatten:   { nom: 'Aplanir',      cost: 75,  max: 3, range: 11, r: 5.5 },
  quake:     { nom: 'Séisme',       cost: 130, max: 2, range: 13, r: 6 },
  erosion:   { nom: 'Érosion',      cost: 145, max: 2, range: 13, r: 6 },
  volcano:   { nom: 'Volcan',       cost: 280, max: 1, range: 13, r: 7 },
  firestorm: { nom: 'Pluie de feu', cost: 0,   max: 9, range: 14, r: 7 }
};
const POPMAX = 110, WATER = 0;

/* ---------- Géométrie du tore ---------- */
const wrap = v => ((v % N) + N) % N;
const wd = (a, b) => { let d = (b - a) % N; if (d > HALF) d -= N; else if (d < -HALF) d += N; return d; };
const dist = (a, b) => Math.hypot(wd(a.x, b.x), wd(a.z, b.z));
const I = (x, z) => ((z & (N - 1)) << 7) | (x & (N - 1));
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
function noiseLayer(R, period) { // bruit de valeur qui se raccorde aux bords
  const v = new Float32Array(period * period).map(() => R() * 2 - 1), k = period / N;
  return (x, z) => {
    x *= k; z *= k; const a = Math.floor(x), b = Math.floor(z), u = smooth(x - a), w = smooth(z - b);
    const q = (i, j) => v[((j % period + period) % period) * period + ((i % period + period) % period)];
    return (q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - w) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * w;
  };
}
function newGame(opts) {
  opts = Object.assign({ seed: 7, level: 1 }, opts);
  const R = rng(opts.seed), n1 = noiseLayer(R, 8), n2 = noiseLayer(R, 20), n3 = noiseLayer(R, 44);
  const g = {
    N, seed: opts.seed, level: opts.level, rand: R, time: 0, nextId: 1,
    H: new Float32Array(N * N), L: new Float32Array(N * N), S: new Float32Array(N * N), W: new Float32Array(N * N),
    walk: new Uint8Array(N * N), comp: new Int16Array(N * N), navVer: 0, navDirty: true, navT: 0, texDirty: true,
    fields: new Map(), units: [], buildings: [], trees: [], shots: [], tornados: [], jobs: [], fx: [], buckets: [],
    lavaT: 0, lavaOn: 0, treeT: 0, winner: null, totem: null,
    tribes: [0, 1].map(i => ({
      id: i, ai: i === 1 || !!opts.demo, base: i ? { x: 94, z: 94 } : { x: 34, z: 34 }, mult: i ? [0.7, 1, 1.35][opts.level] : 1,
      income: 0, shaman: null, respawn: 0, out: false, lost: 0, kills: 0, converted: 0, built: 0, casts: 0,
      spells: Object.fromEntries(Object.keys(SPELL).map(k => [k, { n: 0, m: 0, on: true }])),
      brain: { t: 0, nextB: 0, wave: 0, attackAt: [480, 330, 180][opts.level], attacking: false, army: [9, 9, 10][opts.level] }
    }))
  };
  for (const t of g.tribes) { t.spells.convert.n = 3; t.spells.blast.n = 2; }
  const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const p = { x, z }, w = n1(x, z) * 5 + n2(x, z) * 2.5;
    const isl = (cx, cz, r) => (r - dist(p, { x: cx, z: cz }) + w) / 7;
    let f = Math.max(isl(34, 34, 21), isl(94, 94, 21), isl(94, 34, 15), isl(34, 94, 15));
    // deux isthmes : chaque tribu atteint l'île du totem, l'île sauvage reste isolée
    const w2 = n2(x, z) * 3;
    f = Math.max(f, (4.6 - seg(x, z + w2, 34, 34, 94, 34)) / 7, (4.6 - seg(x + w2, z, 94, 94, 94, 34)) / 7);
    let h = f > 0 ? 2.6 * smooth(f / 1.3) + 0.12 : Math.max(-3, f * 3.2);
    if (f > 0.7) h += smooth((f - 0.7) / 1.2) * (Math.max(0, n2(x, z)) * 4.2 + n3(x, z) * 0.5);
    g.H[I(x, z)] = h;
  }
  for (const t of g.tribes) level(g, t.base.x, t.base.z, 8, 2.2, 1, 7);
  level(g, 94, 34, 3.5, 2.6, 1, 4);
  updateNav(g);
  g.totem = { x: 94, z: 34, prog: 0, left: 3, r: 1.4, by: -1 };

  for (let i = 0; i < 1500 && g.trees.length < 250; i++) {
    const x = R() * N, z = R() * N, h = heightAt(g, x, z);
    if (h < 0.6 || h > 4.3 || n2(x + 40, z) < -0.05 && R() < 0.8) continue;
    if (g.tribes.some(t => dist(t.base, { x, z }) < 8) || dist(g.totem, { x, z }) < 4) continue;
    addTree(g, x, z, 1 + R() * 3);
  }
  for (const t of g.tribes) {
    const c = addBuilding(g, t.id, 'circle', t.base.x, t.base.z); c.done = 1; t.circle = c;
    t.shaman = addUnit(g, t.id, 'shaman', t.base.x, t.base.z + 3);
    for (let i = 0; i < 7; i++) addUnit(g, t.id, 'brave', t.base.x + Math.cos(i) * 4, t.base.z + Math.sin(i) * 4);
  }
  const pack = (cx, cz, n) => { for (let i = 0; i < n; i++) { const a = R() * 7, r = R() * 3.5, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (g.walk[cell({ x, z })]) addUnit(g, 2, 'wild', x, z); } };
  for (const t of g.tribes) { pack(t.base.x + 11, t.base.z + 5, 6); pack(t.base.x - 9, t.base.z - 9, 6); pack(t.base.x + 2, t.base.z - 14, 5); }
  pack(34, 94, 9); pack(39, 89, 8); pack(28, 97, 8); pack(89, 30, 5); pack(98, 39, 5);
  return g;
}
function level(g, cx, cz, r, h, k, skirt) {
  disc(cx, cz, r + skirt, (i, d) => { const w = k * (d <= r ? 1 : 1 - smooth((d - r) / skirt)); g.H[i] += (h - g.H[i]) * w; });
  touch(g);
}
const touch = g => { g.navDirty = true; g.texDirty = true; };
function addTree(g, x, z, size) { g.trees.push({ x: wrap(x), z: wrap(z), size, id: g.nextId++, rot: g.rand() * 6, claims: 0 }); }
function addUnit(g, t, k, x, z) {
  const u = { id: g.nextId++, t, k, x: wrap(x), z: wrap(z), y: 0, vx: 0, vy: 0, vz: 0, hp: KIND[k].hp, st: 'idle', yaw: g.rand() * 6, cd: 0, think: g.rand(), nav: 0, los: false, conv: 0, immune: 0, idle: 0, carry: 0, walkT: 0, home: { x, z } };
  g.units.push(u); return u;
}
function addBuilding(g, t, type, x, z) {
  const b = { id: g.nextId++, t, type, x: wrap(x), z: wrap(z), r: BUILD[type].r, hp: BUILD[type].hp, max: BUILD[type].hp, wood: 0, need: BUILD[type].wood, done: 0, lvl: 1, age: 0, breed: 0, train: 0, inside: [], flat: false, rot: g.rand() * 0.6 - 0.3, bld: true };
  g.buildings.push(b); return b;
}

/* ---------- Navigation ---------- */
function updateNav(g) {
  const { H, walk, comp } = g;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = I(x, z), h = H[i];
    const s = Math.max(Math.abs(h - H[I(x + 1, z)]), Math.abs(h - H[I(x - 1, z)]), Math.abs(h - H[I(x, z + 1)]), Math.abs(h - H[I(x, z - 1)]));
    walk[i] = h > 0.05 && s < 1.7 ? 1 : 0;
  }
  comp.fill(0); let c = 0; const st = [];
  for (let i = 0; i < N * N; i++) if (walk[i] && !comp[i]) {
    comp[i] = ++c; st.push(i);
    while (st.length) { const k = st.pop(), x = k & 127, z = k >> 7; for (const n of [I(x + 1, z), I(x - 1, z), I(x, z + 1), I(x, z - 1)]) if (walk[n] && !comp[n]) { comp[n] = c; st.push(n); } }
  }
  g.navVer++; g.navDirty = false;
}
const NB = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
function field(g, tx, tz) { // distances de toutes les cases vers une cible, partagées par tout un groupe
  const key = I(Math.round(tx), Math.round(tz)); let f = g.fields.get(key);
  if (f && f.ver === g.navVer) { f.used = g.time; return f.d; }
  if (!f) {
    if (g.fields.size > 60) { let o = null; for (const [k, v] of g.fields) if (!o || v.used < o[1].used) o = [k, v]; g.fields.delete(o[0]); }
    f = { d: new Uint16Array(N * N) }; g.fields.set(key, f);
  }
  f.ver = g.navVer; f.used = g.time; const d = f.d; d.fill(65535); d[key] = 0;
  const q = [[key], [], [], []]; let left = 1;
  for (let c = 0; left > 0; c++) {
    const cur = q[c & 3]; q[c & 3] = [];
    for (const i of cur) { left--; if (d[i] !== c) continue; const x = i & 127, z = i >> 7;
      for (const [dx, dz, w] of NB) { const n = I(x + dx, z + dz); if (g.walk[n] && d[n] > c + w) { if (w === 3 && !(g.walk[I(x + dx, z)] && g.walk[I(x, z + dz)])) continue; d[n] = c + w; q[(c + w) & 3].push(n); left++; } }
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
  for (let i = 0; i < N * N; i++) if (g.comp[i] === c) { const d = Math.hypot(wd(i & 127, x), wd(i >> 7, z)); if (d < bd) { bd = d; best = i; } }
  return best == null ? { x, z } : { x: best & 127, z: best >> 7 };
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
  const h0 = heightAt(g, u.x, u.z), s = KIND[u.k].spd * dt, h1 = heightAt(g, u.x + vx * 0.5, u.z + vz * 0.5);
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
function hash(g) { const b = g.buckets; for (let i = 0; i < 1024; i++) b[i] ? b[i].length = 0 : b[i] = []; for (const u of g.units) if (!u.inB) b[((u.z >> 2) & 31) * 32 + ((u.x >> 2) & 31)].push(u); }
function near(g, x, z, r, fn) {
  const R = Math.ceil(r / 4), bx = x >> 2, bz = z >> 2, p = { x, z };
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) for (const u of g.buckets[((bz + j) & 31) * 32 + ((bx + i) & 31)]) { const d = dist(p, u); if (d <= r && u.hp > 0) fn(u, d); }
}
function foe(g, u, r) { // ennemi le plus proche, sans interrompre une conversion en cours
  let best = null, bd = 1e9;
  near(g, u.x, u.z, r, (o, d) => { if (o.t === u.t || o.t === 2 || o.st === 'listen' || o.y > 3) return; if (o.k === 'shaman') d -= 1.5; if (d < bd) { bd = d; best = o; } });
  return best;
}

/* ---------- Ordres ---------- */
function leave(u) { if (u.inB) { const b = u.inB; b.inside.splice(b.inside.indexOf(u), 1); u.inB = null; u.x = wrap(b.x + Math.sin(b.rot) * (b.r + 0.8)); u.z = wrap(b.z + Math.cos(b.rot) * (b.r + 0.8)); u.y = 0; } }
function set(u, st, o) { if (u.tree) { u.tree.claims--; u.tree = null; } u.st = st; u.o = o || null; u.idle = 0; u.nav = 0; u.tgt = null; }
function order(g, list, type, o) {
  list = list.filter(u => u.hp > 0 && u.st !== 'drown' && u.st !== 'listen');
  const spread = {};
  list.forEach((u, i) => {
    if ((type === 'train' || type === 'build' || type === 'enter') && u.k !== 'brave') return;
    if (type === 'man' && (u.k !== 'fire' || o.b.inside.length)) return;
    leave(u);
    if (type === 'move') {
      const r = 0.75 * Math.sqrt(i), a = i * 2.4, c = g.comp[cell(u)];
      const a0 = spread[c] || (spread[c] = reachable(g, u, o.x, o.z)); let p = { x: a0.x + Math.cos(a) * r, z: a0.z + Math.sin(a) * r };
      if (!g.walk[cell(p)]) p = a0;
      set(u, 'move', { x: p.x, z: p.z, ax: a0.x, az: a0.z, calm: !!o.calm });
    } else set(u, type, o);
  });
}
function canPlace(g, type, x, z) {
  const r = BUILD[type].r + 0.6; let lo = 99, hi = -99;
  disc(x, z, r, i => { lo = Math.min(lo, g.H[i]); hi = Math.max(hi, g.H[i]); });
  if (lo < 0.2 || hi - lo > 2 || hi > 6.5) return false;
  if (g.totem && dist(g.totem, { x, z }) < r + 2) return false;
  return !g.buildings.some(b => dist(b, { x, z }) < b.r + BUILD[type].r + 0.9);
}
function place(g, t, type, x, z, builders) {
  if (!canPlace(g, type, x, z)) return null;
  const b = addBuilding(g, t, type, x, z);
  if (builders && builders.length) order(g, builders, 'build', { b });
  return b;
}
function castOrder(g, t, spell, x, z) {
  const T = g.tribes[t], s = T.shaman;
  if (!s || !T.spells[spell].n) return false;
  leave(s); set(s, 'cast', { spell, x: wrap(x), z: wrap(z) }); return true;
}
const castRange = (g, u, spell) => SPELL[spell].range + Math.max(0, heightAt(g, u.x, u.z)) * 1.1; // plus haut = plus loin

/* ---------- Dégâts ---------- */
function hurt(g, u, d, by) {
  if (u.hp <= 0) return;
  u.hp -= d; u.hitT = 0.15;
  if (u.st === 'listen') { u.st = 'idle'; u.immune = 2.5; } u.conv = 0;
  if (by >= 0 && by < 2) u.lastBy = by;
}
function fling(g, u, vx, vy, vz) { if (u.inB) return; if (u.st !== 'drown') { if (u.st === 'cast' || u.st === 'listen') set(u, 'idle'); } u.vx = vx; u.vy = vy; u.vz = vz; u.y = Math.max(u.y, 0.05); u.air = true; }
function hurtB(g, b, d) { if (b.type !== 'circle') { b.hp -= d; b.hitT = 0.2; } }
function areaHurt(g, x, z, r, dU, dB, by, push) {
  near(g, x, z, r, (u, d) => {
    if (u.k === 'wild') return;
    const k = 1 - d / r * 0.6; if (dU) hurt(g, u, dU * k, by);
    if (push) { const a = Math.atan2(wd(z, u.z), wd(x, u.x)); fling(g, u, Math.cos(a) * push * k, push * 0.9 * k, Math.sin(a) * push * k); }
  });
  if (dB) for (const b of g.buildings) if (dist(b, { x, z }) < r + b.r) hurtB(g, b, dB);
}

/* ---------- Sorts ---------- */
const CAST = {
  blast(g, t, x, z) {
    g.fx.push({ t: 'blast', x, z });
    near(g, x, z, SPELL.blast.r, (u, d) => { if (u.t === t || u.t === 2) return; hurt(g, u, 22, t); const a = Math.atan2(wd(z, u.z), wd(x, u.x)), k = 9 - d * 1.2; fling(g, u, Math.cos(a) * k, 7.5, Math.sin(a) * k); });
    for (const b of g.buildings) if (b.t !== t && dist(b, { x, z }) < 2.5) hurtB(g, b, 30);
  },
  convert(g, t, x, z) {
    g.fx.push({ t: 'convert', x, z }); const T = g.tribes[t];
    near(g, x, z, SPELL.convert.r, u => { if (u.k !== 'wild' || pop(g, t) >= POPMAX) return; u.k = 'brave'; u.t = t; u.hp = KIND.brave.hp; set(u, 'idle'); T.converted++; });
  },
  lightning(g, t, x, z) { g.fx.push({ t: 'bolt', x, z }); areaHurt(g, x, z, SPELL.lightning.r, 210, 130, t, 5); disc(x, z, 1.6, i => { g.S[i] = 1; }); g.texDirty = true; },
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
    g.jobs.push(dt => { const e = Math.min(dt, 1.8 - p); p += dt; for (const [i, v] of dir) g.H[i] += v * e / 1.8; touch(g); near(g, x, z, 6, u => { if (u.k !== 'wild' && !u.air && g.rand() < dt * 0.9) { hurt(g, u, 18, t); fling(g, u, g.rand() * 4 - 2, 4, g.rand() * 4 - 2); } }); if (g.rand() < dt * 8) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return p >= 1.8; });
  },
  erosion(g, t, x, z) {
    let p = 0; g.fx.push({ t: 'quake', x, z });
    g.jobs.push(dt => { p += dt; disc(x, z, 6.5, (i, d) => { const v = (1 - smooth(d / 6.5)) * 4.6 * dt / 6; if (g.H[i] > -1.5) g.H[i] -= v * (0.6 + g.rand() * 0.8); }); touch(g); if (g.rand() < dt * 5) g.fx.push({ t: 'dust', x: x + g.rand() * 8 - 4, z: z + g.rand() * 8 - 4 }); return p > 6; });
  },
  volcano(g, t, x, z) {
    let p = 0; g.fx.push({ t: 'quake', x, z, big: 1 });
    g.jobs.push(dt => { p += dt;
      if (p < 3) disc(x, z, 7, (i, d) => { g.H[i] += (d < 1.2 ? 1.15 : 1.65 * Math.pow(1 - d / 7, 1.25)) * dt; });
      if (p > 1.5 && p < 9) { disc(x, z, 1.6, i => { g.L[i] = Math.min(2.4, g.L[i] + dt * 3.4); }); g.lavaOn = 40; if (g.rand() < dt * 14) g.fx.push({ t: 'lava', x, z }); if (g.rand() < dt * 1.6) CASTmeteor(g, t, x + g.rand() * 12 - 6, z + g.rand() * 12 - 6); }
      touch(g); return p > 9; });
  },
  firestorm(g, t, x, z) { let p = 0, n = 0; g.jobs.push(dt => { p += dt; while (n < p * 5 && n < 26) { n++; const a = g.rand() * 7, r = Math.sqrt(g.rand()) * 7; CASTmeteor(g, t, x + Math.cos(a) * r, z + Math.sin(a) * r); } return n >= 26; }); }
};
function CASTmeteor(g, t, x, z) { g.shots.push({ kind: 'meteor', x: wrap(x), z: wrap(z), y: 22, t, id: g.nextId++ }); }
const pop = (g, t) => { let n = 0; for (const u of g.units) if (u.t === t && u.hp > 0) n++; return n; };
function housing(g, t) { let n = 10; for (const b of g.buildings) if (b.t === t && b.type === 'hut' && b.done >= 1) n += HUTCAP[b.lvl] * 2; return n; }

/* ---------- Comportement d'une unité ---------- */
function unitStep(g, u, dt) {
  const K = KIND[u.k]; u.moving = false; u.act = false; u.cd -= dt; u.think -= dt; if (u.immune > 0) u.immune -= dt; if (u.hitT > 0) u.hitT -= dt;
  if (u.air) {
    u.vy -= 18 * dt; u.x = wrap(u.x + u.vx * dt); u.z = wrap(u.z + u.vz * dt); u.y += u.vy * dt;
    if (u.y <= 0 && u.vy < 0) { if (u.vy < -11) hurt(g, u, -u.vy * 2.5, -1); u.y = 0; u.air = false; u.nav = 0; g.fx.push({ t: 'thud', x: u.x, z: u.z }); }
    return;
  }
  const c = cell(u), h = heightAt(g, u.x, u.z);
  if (u.inB) { if (u.st !== 'man') { u.x = u.inB.x; u.z = u.inB.z; } }
  else {
    if (h < -0.12) { if (u.st !== 'drown') { set(u, 'drown'); g.fx.push({ t: 'splash', x: u.x, z: u.z }); } u.hp -= dt * K.hp / 1.6; u.y = -(1 - u.hp / K.hp) * 0.8 - h; return; }
    if (u.st === 'drown') { u.y = 0; set(u, 'idle'); }
    if (g.L[c] > 0.12) { hurt(g, u, 130 * dt, -1); if (g.rand() < dt * 5) g.fx.push({ t: 'burn', x: u.x, z: u.z }); }
    if (g.W[c] > 0 && u.k !== 'wild') { hurt(g, u, 60 * dt, -1); if (g.rand() < dt * 4) g.fx.push({ t: 'bubble', x: u.x, z: u.z }); }
  }
  const o = u.o;
  if (u.st === 'listen') { u.y = 0; return; }
  if (u.k === 'wild') { u.idle += dt; if (u.st === 'move') { if (go(g, u, o.x, o.z, 0.4, dt)) set(u, 'idle'); } else if (u.idle > 3 && g.rand() < dt * 0.3) { const p = { x: u.home.x + g.rand() * 7 - 3.5, z: u.home.z + g.rand() * 7 - 3.5 }; if (g.walk[cell(p)]) set(u, 'move', p); } return; }

  const fighter = u.k !== 'brave' && u.k !== 'shaman';
  // Riposte et acquisition de cible
  if (u.think <= 0) {
    u.think = 0.35 + g.rand() * 0.15;
    const passive = u.st === 'cast' || u.st === 'train' || u.st === 'enter' || u.st === 'in' || u.st === 'pray' && !fighter || u.st === 'move' && (o.calm || !fighter) || u.st === 'build';
    if (u.tgt && (u.tgt.hp <= 0 || u.tgt.t === u.t || u.tgt.st === 'listen' || u.st !== 'attack' && dist(u, u.tgt) > 11)) u.tgt = null;
    if (!passive && !u.tgt) u.tgt = foe(g, u, u.st === 'man' ? 14 : fighter ? 8 : 3.2);
  }
  if (u.st === 'man') { if (u.inB) { if (u.tgt && dist(u, u.tgt) < 14) { u.yaw = Math.atan2(wd(u.x, u.tgt.x), wd(u.z, u.tgt.z)); if (u.cd <= 0) shoot(g, u, u.tgt); } return; }
    if (o.b.hp <= 0 || o.b.inside.length) { set(u, 'idle'); return; } const r = go(g, u, o.b.x, o.b.z, o.b.r + 0.5, dt); if (r === 1 && o.b.done >= 1) { u.inB = o.b; o.b.inside.push(u); u.x = o.b.x; u.z = o.b.z; } else if (r === 2) set(u, 'idle'); return; }
  if (u.tgt && u.st !== 'attack') { fight(g, u, u.tgt, dt); u.idle = 0; return; }

  switch (u.st) {
    case 'idle':
      u.idle += dt;
      if (u.k === 'brave' && u.idle > 1.2 && u.think < 0.1) {
        let best = null, bd = 34;
        for (const b of g.buildings) if (b.t === u.t && b.done < 1) { const n = builders(g, b), d = dist(u, b) + n * 6; if (n < 6 && d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; } }
        if (best) { set(u, 'build', { b: best }); break; }
        if (u.idle > 4) { bd = 30; for (const b of g.buildings) if (b.t === u.t && b.type === 'hut' && b.done >= 1 && b.inside.length + (b.coming || 0) < HUTCAP[b.lvl]) { const d = dist(u, b); if (d < bd && g.comp[cell(b)] === g.comp[c]) { bd = d; best = b; } } if (best) set(u, 'enter', { b: best }); }
      }
      break;
    case 'move': if (go(g, u, o.x, o.z, 0.3, dt, { x: o.ax == null ? o.x : o.ax, z: o.az == null ? o.z : o.az })) set(u, 'idle'); break;
    case 'attack': { const T = o.target; if (T.hp <= 0 || T.t === u.t) { set(u, 'idle'); break; } if (u.tgt && fighter && u.tgt !== T && T.bld) { fight(g, u, u.tgt, dt); break; } fight(g, u, T, dt); break; }
    case 'build': buildStep(g, u, o.b, dt); break;
    case 'enter': case 'train': {
      const b = o.b; if (b.hp <= 0 || b.t !== u.t) { set(u, 'idle'); break; }
      const r = go(g, u, b.x, b.z, b.r + 0.4, dt);
      if (r === 2) set(u, 'idle');
      else if (r === 1) { const cap = b.type === 'hut' ? HUTCAP[b.lvl] : 12; if (b.done >= 1 && b.inside.length < cap) { const s = u.st; set(u, 'in'); u.inB = b; b.inside.push(u); u.train = s === 'train'; } else if (b.type === 'hut' || b.done < 1) set(u, 'idle'); }
      break;
    }
    case 'pray': { const T = g.totem; if (!T.left) { set(u, 'idle'); break; } const a = u.id * 2.4; const r = go(g, u, T.x + Math.cos(a) * 2.6, T.z + Math.sin(a) * 2.6, 0.5, dt, T); if (r === 1 || dist(u, T) < 3.4) { u.act = true; u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); T.pray = T.pray || [0, 0]; T.pray[u.t]++; } else if (r === 2) set(u, 'idle'); break; }
    case 'cast': {
      const T = g.tribes[u.t], s = T.spells[o.spell]; if (!s.n) { set(u, 'idle'); break; }
      const d = dist(u, o);
      if (d > castRange(g, u, o.spell)) { const p = o.p || (o.p = reachable(g, u, o.x, o.z)); const r = go(g, u, p.x, p.z, 0.6, dt); if (r) { u.fail = 'range'; set(u, 'idle'); } }
      else { u.yaw = Math.atan2(wd(u.x, o.x), wd(u.z, o.z)); o.w = (o.w || 0) + dt; u.act = true; if (o.w > 0.35) { s.n--; T.casts++; const q = o; set(u, 'idle'); CAST[q.spell](g, u.t, q.x, q.z, { x: u.x, z: u.z }); } }
      break;
    }
  }
}
const builders = (g, b) => { let n = 0; for (const u of g.units) if (u.st === 'build' && u.o.b === b) n++; return n; };
function buildStep(g, u, b, dt) {
  if (b.hp <= 0 || b.done >= 1) { u.carry = 0; set(u, 'idle'); u.idle = 1; return; }
  if (!u.carry && b.wood + carried(g, b, u) < b.need) {
    if (!u.tree || u.tree.size < 1) {
      if (u.tree) { u.tree.claims--; u.tree = null; }
      let best = null, bd = 1e9; const c = g.comp[cell(u)];
      for (const t of g.trees) if (t.size >= 1 && t.claims < 2) { const d = dist(b, t) + dist(u, t) * 0.4; if (d < bd && g.comp[cell(t)] === c) { bd = d; best = t; } }
      if (!best) return; u.tree = best; best.claims++; u.chop = 0;
    }
    const r = go(g, u, u.tree.x, u.tree.z, 0.8, dt);
    if (r === 1) { u.act = true; u.chop += dt; if (u.chop > 1.4) { u.tree.size--; u.tree.claims--; u.tree = null; u.carry = 1; g.fx.push({ t: 'wood', x: u.x, z: u.z }); } }
    else if (r === 2) { u.tree.claims--; u.tree = null; set(u, 'idle'); }
    return;
  }
  if (u.tree) { u.tree.claims--; u.tree = null; }
  const a = u.id * 2.4, r = go(g, u, b.x + Math.cos(a) * b.r, b.z + Math.sin(a) * b.r, 0.7, dt, b);
  if (r === 2) { u.carry = 0; set(u, 'idle'); return; }
  if (r === 1) {
    if (u.carry) { u.carry = 0; b.wood = Math.min(b.need, b.wood + 1); }
    u.act = true; u.yaw = Math.atan2(wd(u.x, b.x), wd(u.z, b.z));
    if (!b.flat) { b.flat = true; for (let i = g.trees.length - 1; i >= 0; i--) if (dist(g.trees[i], b) < b.r + 0.6) { b.wood = Math.min(b.need, b.wood + 1); g.trees[i].size = 0; } const h = Math.max(0.5, heightAt(g, b.x, b.z)); let p = 0; g.jobs.push(dt => { p += dt; level(g, b.x, b.z, b.r + 0.5, h, Math.min(1, dt * 4), 2.2); return p > 1.4; }); }
    b.done = Math.min(b.done + dt / 26, b.wood / b.need);
    if (b.done >= 1) { g.tribes[b.t].built++; b.age = 0; g.fx.push({ t: 'built', x: b.x, z: b.z, tribe: b.t }); }
  }
}
function carried(g, b, me) { let n = 0; for (const u of g.units) if (u !== me && u.st === 'build' && u.o.b === b && (u.carry || u.tree)) n++; return n; }
function shoot(g, u, T) { u.cd = 1.5; u.act = true; g.shots.push({ kind: 'ball', x: u.x, z: u.z, y: heightAt(g, u.x, u.z) + 0.9 + (u.inB ? 3 : 0), target: T, t: u.t, dmg: KIND.fire.dmg, id: g.nextId++ }); }
function fight(g, u, T, dt) {
  const K = KIND[u.k], reach = K.reach + (T.bld ? T.r + 0.3 : 0), d = dist(u, T);
  if (d > reach) { const r = go(g, u, T.x, T.z, reach * 0.95, dt); if (r === 2) { u.tgt = null; if (u.st === 'attack') set(u, 'idle'); } return; }
  u.yaw = Math.atan2(wd(u.x, T.x), wd(u.z, T.z)); u.act = true;
  if (u.k === 'preacher' && !T.bld && T.k !== 'preacher' && T.k !== 'shaman' && T.immune <= 0) return; // il prêche, voir preach()
  if (u.cd > 0) return;
  if (u.k === 'fire') return shoot(g, u, T);
  u.cd = 0.8; if (T.bld) { hurtB(g, T, K.dmg * 0.9); g.fx.push({ t: 'hit', x: u.x, z: u.z }); } else { hurt(g, T, K.dmg * (0.8 + g.rand() * 0.4), u.t); if (!T.tgt && T.st !== 'cast') T.tgt = u; g.fx.push({ t: 'hit', x: T.x, z: T.z }); }
}
function preach(g, dt) {
  for (const u of g.units) if (u.st === 'listen') u.heard = false;
  for (const p of g.units) if (p.k === 'preacher' && p.hp > 0 && !p.air && p.st !== 'drown') near(g, p.x, p.z, 5, u => {
    if (u.t === p.t || u.t === 2 || u.k === 'shaman' || u.k === 'preacher' || u.immune > 0 || u.air || u.st === 'drown' || u.inB) return;
    if (u.st !== 'listen') { set(u, 'listen'); u.carry = 0; g.fx.push({ t: 'preach', x: u.x, z: u.z }); }
    u.heard = true; p.act = true; u.conv += dt / 5; u.yaw = Math.atan2(wd(u.x, p.x), wd(u.z, p.z));
    if (u.conv >= 1) { g.tribes[p.t].converted++; u.t = p.t; u.conv = 0; set(u, 'idle'); u.immune = 1; g.fx.push({ t: 'convert', x: u.x, z: u.z, small: 1 }); }
  });
  for (const u of g.units) if (u.st === 'listen' && !u.heard) { set(u, 'idle'); u.conv = 0; }
}

/* ---------- Bâtiments, mana ---------- */
function tribeStep(g, T, dt) {
  let inc = 0, n = 0;
  for (const u of g.units) if (u.t === T.id && u.hp > 0) { if (u.k !== 'shaman') n++; inc += u.k === 'shaman' ? 1.4 : u.k === 'brave' ? (u.inB ? 0.62 : u.st === 'build' ? 0.5 : u.st === 'pray' ? 0.1 : 0.3) : 0.1; }
  T.income = inc * T.mult; T.pop = n;
  const training = g.buildings.filter(b => b.t === T.id && b.done >= 1 && BUILD[b.type].trains && b.inside.length);
  let budget = T.income * dt;
  if (training.length) { const share = budget * 0.5 / training.length; budget *= 0.5; for (const b of training) {
    b.train += share + dt * 1.2; if (b.train >= BUILD[b.type].mana) { b.train = 0; const u = b.inside[0]; leave(u); u.k = BUILD[b.type].trains; u.hp = KIND[u.k].hp; set(u, 'idle'); g.fx.push({ t: 'trained', x: u.x, z: u.z, tribe: T.id }); } } }
  let w = 0; for (const k in SPELL) { const s = T.spells[k]; if (k !== 'firestorm' && s.on && s.n < SPELL[k].max) w += 1 / Math.sqrt(SPELL[k].cost); }
  if (w) for (const k in SPELL) { const s = T.spells[k], S = SPELL[k]; if (k === 'firestorm' || !s.on || s.n >= S.max) continue; s.m += budget / Math.sqrt(S.cost) / w; if (s.m >= S.cost) { s.m = 0; s.n++; if (T.id === 0) g.fx.push({ t: 'charged', spell: k }); } }
  if (!T.shaman) {
    if (n > 0) { T.respawn -= dt; if (T.respawn <= 0) { const b = T.circle; if (heightAt(g, b.x, b.z) < 0.5) level(g, b.x, b.z, 3, 1.2, 1, 3); T.shaman = addUnit(g, T.id, 'shaman', b.x, b.z + 1); g.fx.push({ t: 'convert', x: b.x, z: b.z }); } }
    else if (!T.out) { T.out = true; if (g.winner == null) g.winner = 1 - T.id; }
  }
}
function buildingStep(g, b, dt) {
  if (b.hitT > 0) b.hitT -= dt; b.age += dt;
  if (b.type === 'hut' && b.done >= 1) {
    const cap = HUTCAP[b.lvl], T = g.tribes[b.t], n = (T.pop || 0) + 1, full = n / housing(g, b.t);
    b.breed += dt / 21 * (0.45 + 0.55 * b.inside.length / cap) * (0.8 + b.lvl * 0.25) * (full < 1 ? 1 : 0.12);
    if (b.breed >= 1) { b.breed = 0; if (n < POPMAX) { const a = b.rot; addUnit(g, b.t, 'brave', b.x + Math.sin(a) * (b.r + 0.8), b.z + Math.cos(a) * (b.r + 0.8)); g.fx.push({ t: 'born', x: b.x, z: b.z }); } }
    if (b.lvl < 3 && b.age > 55 && b.inside.length >= cap - 1) { b.lvl++; b.age = 0; b.max += 120; b.hp += 120; g.fx.push({ t: 'built', x: b.x, z: b.z }); }
  }
  if (b.done >= 1 && b.hp < b.max && b.inside.length) b.hp = Math.min(b.max, b.hp + dt * 1.2);
}
function groundCheck(g) { // un bâtiment sur un sol déformé ou inondé s'effondre
  for (const b of g.buildings) {
    if (b.type === 'circle' || !b.flat) continue; let lo = 99, hi = -99, lava = 0;
    disc(b.x, b.z, b.r, i => { lo = Math.min(lo, g.H[i]); hi = Math.max(hi, g.H[i]); lava = Math.max(lava, g.L[i]); });
    if (b.done >= 1 && hi - lo > 1.25 || lo < 0) hurtB(g, b, b.max * 0.12);
    if (lava > 0.12) { hurtB(g, b, b.max * 0.09); g.fx.push({ t: 'burn', x: b.x + g.rand() * 2 - 1, z: b.z + g.rand() * 2 - 1 }); }
  }
}
function lavaStep(g) { // la lave coule vers le voisin le plus bas, refroidit et devient roche
  const { L, H, S } = g; let any = false;
  for (let i = 0; i < N * N; i++) if (L[i] > 0) {
    any = true; const x = i & 127, z = i >> 7; let b = -1, bh = H[i] + L[i] * 0.5;
    for (const [dx, dz] of NB) { const n = I(x + dx, z + dz), v = H[n] + L[n] * 0.5; if (v < bh) { bh = v; b = n; } }
    if (b >= 0 && L[i] > 0.1) { const q = L[i] * 0.22; L[i] -= q; L[b] += q; }
    S[i] = Math.max(S[i], Math.min(1, L[i] * 4)); L[i] -= 0.011 + L[i] * 0.006; H[i] += 0.0035; if (H[i] < 0) L[i] -= 0.08; if (L[i] < 0.02) L[i] = 0;
  }
  if (any) touch(g); else g.lavaOn = 0;
}

/* ---------- Tribu adverse ---------- */
function brain(g, T, dt) {
  const B = T.brain; B.t -= dt; if (B.t > 0) return; B.t = 1;
  const mine = g.units.filter(u => u.t === T.id && u.hp > 0), bl = g.buildings.filter(b => b.t === T.id), E = g.tribes[1 - T.id], s = T.shaman;
  const cnt = k => bl.filter(b => b.type === k).length, braves = mine.filter(u => u.k === 'brave'), army = mine.filter(u => u.k !== 'brave' && u.k !== 'shaman' && u.st !== 'man');
  const home = T.base;
  // Construire
  if (g.time > B.nextB && bl.filter(b => b.done < 1).length < (braves.length > 14 ? 2 : 1)) {
    B.nextB = g.time + [24, 15, 8][g.level];
    const plan = ['hut', 'hut', 'war', 'hut', 'temple', 'hut', 'fire', 'tower', 'hut', 'hut', 'hut', 'tower', 'hut', 'hut'], have = {}; let want = null;
    for (const p of plan) { have[p] = (have[p] || 0) + 1; if (cnt(p) < have[p]) { want = p; break; } }
    if (want) for (let i = 0; i < 40; i++) { const a = g.rand() * 7, r = 5 + g.rand() * 13, x = home.x + Math.cos(a) * r, z = home.z + Math.sin(a) * r; if (g.comp[I(Math.round(x), Math.round(z))] === g.comp[cell(home)] && canPlace(g, want, x, z)) { place(g, T.id, want, x, z, braves.filter(u => u.st !== 'build' && u.st !== 'train').sort((p, q) => dist(p, { x, z }) - dist(q, { x, z })).slice(0, 4)); break; } }
  }
  // Entraîner
  const camps = bl.filter(b => b.done >= 1 && BUILD[b.type].trains);
  if (camps.length && braves.length > 9 && army.length < 34) { const kinds = { warrior: 5, fire: 3, preacher: 2 }; camps.sort((a, b) => army.filter(u => u.k === BUILD[a.type].trains).length / kinds[BUILD[a.type].trains] - army.filter(u => u.k === BUILD[b.type].trains).length / kinds[BUILD[b.type].trains]); if (camps[0].inside.length < 3) { const u = braves.filter(u => u.st === 'idle' || u.st === 'in' && u.inB && u.inB.type === 'hut').slice(0, 2); order(g, u, 'train', { b: camps[0] }); } }
  for (const b of bl) if (b.type === 'tower' && b.done >= 1 && !b.inside.length) { const f = army.find(u => u.k === 'fire' && u.st === 'idle'); if (f) order(g, [f], 'man', { b }); }
  // Défendre
  const threat = g.units.filter(u => u.t === E.id && u.hp > 0 && u.st !== 'listen' && dist(u, home) < 24);
  if (threat.length) { const p = threat[0]; order(g, army.filter(u => u.st === 'idle'), 'move', { x: p.x, z: p.z }); }
  // Attaquer
  if (!B.attacking && g.time > B.attackAt && army.length >= B.army) { B.attacking = true; B.wave++; B.since = g.time; }
  if (B.attacking) {
    const goals = g.buildings.filter(b => b.t === E.id && b.type !== 'circle'), ref = army[0] || s;
    if (!ref || army.length < 3 || g.time - B.since > 170) { B.attacking = false; B.attackAt = g.time + [130, 80, 45][g.level]; B.army = Math.min(26, B.army + 3); order(g, army, 'move', { x: home.x, z: home.z + 5 }); if (s) order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 }); }
    else {
      let goal = goals.sort((a, b) => dist(a, ref) - dist(b, ref))[0] || g.units.filter(u => u.t === E.id && u.hp > 0).sort((a, b) => dist(a, ref) - dist(b, ref))[0] || E.base;
      const free = army.filter(u => u.st === 'idle' && !u.tgt);
      if (free.length) { if (g.comp[cell(ref)] === g.comp[cell(goal)]) { const close = free.filter(u => dist(u, goal) < 9), far = free.filter(u => dist(u, goal) >= 9); if (goal.hp > 0) order(g, close, 'attack', { target: goal }); order(g, far, 'move', { x: goal.x, z: goal.z }); } else order(g, free, 'move', { x: goal.x, z: goal.z }); }
      if (s && s.st !== 'cast') { const lead = army.slice().sort((a, b) => dist(a, goal) - dist(b, goal))[Math.floor(army.length / 2)]; if (lead && dist(s, lead) > 5) order(g, [s], 'move', { x: lead.x, z: lead.z, calm: 1 }); }
    }
  }
  // Chamane
  if (s && s.st !== 'cast' && !s.air) {
    const c = T.spells, foes = []; near(g, s.x, s.z, 15, u => { if (u.t === E.id && u.st !== 'listen') foes.push(u); });
    const b = g.buildings.filter(b => b.t === E.id && b.type !== 'circle' && dist(b, s) < 17)[0], es = E.shaman && dist(E.shaman, s) < 15 && !E.shaman.inB ? E.shaman : null;
    if (s.hp < 60 && dist(s, home) > 10) order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 });
    else if (foes.length && dist(foes[0], s) < 6 && c.blast.n) castOrder(g, T.id, 'blast', foes[0].x, foes[0].z);
    else if (es && c.lightning.n) castOrder(g, T.id, 'lightning', es.x, es.z);
    else if (b && (c.volcano.n || c.quake.n || c.tornado.n || c.erosion.n) && g.rand() < 0.35) { const k = ['volcano', 'erosion', 'tornado', 'quake'].filter(k => c[k].n); castOrder(g, T.id, k[Math.floor(g.rand() * k.length)], b.x, b.z); }
    else if (foes.length > 4 && c.swamp.n && dist(foes[2], s) > 5) castOrder(g, T.id, 'swamp', foes[2].x, foes[2].z);
    else if (foes.length > 1 && c.lightning.n > 1) castOrder(g, T.id, 'lightning', foes[0].x, foes[0].z);
    else if (B.attacking && c.bridge.n) { const goal = E.base; if (g.comp[cell(s)] !== g.comp[cell(goal)] && g.comp[cell(s)]) { const p = reachable(g, s, goal.x, goal.z); if (dist(s, p) < 1.6) { const d = dist(s, goal), k = Math.min(1, 14 / d); castOrder(g, T.id, 'bridge', s.x + wd(s.x, goal.x) * k, s.z + wd(s.z, goal.z) * k); } else order(g, [s], 'move', { x: p.x, z: p.z, calm: 1 }); } }
    else if (!B.attacking && c.convert.n) { let w = null, wdm = 46; for (const u of g.units) if (u.t === 2 && g.comp[cell(u)] === g.comp[cell(s)]) { const d = dist(u, s); if (d < wdm) { wdm = d; w = u; } } if (w) castOrder(g, T.id, 'convert', w.x, w.z); else if (dist(s, home) > 7 && s.st === 'idle') order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 }); }
    else if (!B.attacking && dist(s, home) > 7 && s.st === 'idle') order(g, [s], 'move', { x: home.x, z: home.z + 3, calm: 1 });
  }
}

/* ---------- Un pas de simulation ---------- */
function step(g, dt) {
  g.time += dt; hash(g);
  for (const T of g.tribes) { tribeStep(g, T, dt); if (T.ai && g.winner == null) brain(g, T, dt); }
  for (const b of g.buildings) buildingStep(g, b, dt);
  if (g.totem) g.totem.pray = [0, 0];
  for (const u of g.units) if (u.hp > 0) unitStep(g, u, dt);
  preach(g, dt);
  // Écartement
  for (const u of g.units) if (!u.inB && !u.air && u.hp > 0) near(g, u.x, u.z, 0.62, (o, d) => { if (o.id <= u.id || o.air) return; const dx = wd(u.x, o.x), dz = wd(u.z, o.z), k = (0.62 - d) * 0.25, l = d || 1, a = d ? dx / l : Math.cos(u.id), b = d ? dz / l : Math.sin(u.id); const nx = wrap(o.x + a * k), nz = wrap(o.z + b * k); if (g.walk[I(Math.round(nx), Math.round(nz))]) { o.x = nx; o.z = nz; } });
  for (let i = g.jobs.length - 1; i >= 0; i--) if (g.jobs[i](dt)) g.jobs.splice(i, 1);
  // Projectiles
  for (let i = g.shots.length - 1; i >= 0; i--) { const s = g.shots[i]; let end = false;
    if (s.kind === 'meteor') { s.y -= 20 * dt; if (s.y <= Math.max(0, heightAt(g, s.x, s.z))) { end = true; g.fx.push({ t: 'boom', x: s.x, z: s.z }); areaHurt(g, s.x, s.z, 2.2, 60, 70, s.t, 5); disc(s.x, s.z, 1.5, i => { if (g.H[i] > 0) { g.S[i] = 1; } }); g.texDirty = true; } }
    else { const T = s.target, ty = heightAt(g, T.x, T.z) + (T.y || 0) + 0.6, dx = wd(s.x, T.x), dz = wd(s.z, T.z), dy = ty - s.y, d = Math.hypot(dx, dz, dy), m = 13 * dt;
      if (d < m + 0.3 || T.hp <= 0) { end = true; g.fx.push({ t: 'burn', x: s.x, z: s.z }); if (T.hp > 0 && T.t !== s.t) { if (T.bld) hurtB(g, T, s.dmg); else { hurt(g, T, s.dmg, s.t); if (!T.inB && !T.air && T.st !== 'drown' && g.rand() < 0.3) fling(g, T, dx / (d || 1) * 3 + g.rand() - 0.5, 3.4, dz / (d || 1) * 3 + g.rand() - 0.5); } } }
      else { s.x = wrap(s.x + dx / d * m); s.z = wrap(s.z + dz / d * m); s.y += dy / d * m; } }
    if (end) g.shots.splice(i, 1); }
  for (let i = g.tornados.length - 1; i >= 0; i--) { const t = g.tornados[i]; t.life -= dt; t.a += (g.rand() - 0.5) * 6 * dt; t.x = wrap(t.x + Math.cos(t.a) * 1.1 * dt); t.z = wrap(t.z + Math.sin(t.a) * 1.1 * dt);
    near(g, t.x, t.z, 2.4, u => { if (u.k !== 'wild' && !u.air) { hurt(g, u, 12, t.t); const a = g.rand() * 7; fling(g, u, Math.cos(a) * 6, 9 + g.rand() * 4, Math.sin(a) * 6); } });
    for (const b of g.buildings) if (dist(b, t) < b.r + 1.6) { hurtB(g, b, 85 * dt); if (g.rand() < dt * 8) g.fx.push({ t: 'wood', x: b.x, z: b.z }); }
    for (const r of g.trees) if (r.size > 0 && dist(r, t) < 1.4) r.size = 0;
    if (t.life <= 0) g.tornados.splice(i, 1); }
  // Totem : les prières de la tribu la plus nombreuse offrent des pluies de feu
  if (g.totem && g.totem.left) { const T = g.totem, [a, b] = T.pray, t = a > b ? 0 : b > a ? 1 : -1; if (t >= 0) { if (T.by !== t) { T.by = t; T.prog = 0; } T.prog += Math.min(12, Math.abs(a - b)) * dt / 380; if (T.prog >= 1) { T.prog = 0; T.left--; g.tribes[t].spells.firestorm.n += 2; g.fx.push({ t: 'totem', x: T.x, z: T.z, tribe: t }); } } }
  // Sol
  g.lavaT += dt; if (g.lavaT > 0.1) { g.lavaT = 0; if (g.lavaOn) lavaStep(g); }
  g.navT += dt; if (g.navT > 0.25) { const e = g.navT; g.navT = 0; if (g.navDirty) updateNav(g); groundCheck(g); let ch = false; for (let i = 0; i < N * N; i++) { if (g.W[i] > 0) { g.W[i] = Math.max(0, g.W[i] - e); ch = ch || !g.W[i]; } if (g.S[i] > 0 && !g.L[i]) { g.S[i] = Math.max(0, g.S[i] - e * 0.012); ch = ch || g.rand() < 0.01; } } if (ch) g.texDirty = true; }
  // Arbres
  g.treeT += dt; if (g.treeT > 2.5) { g.treeT = 0; for (const t of g.trees) { if (t.size > 0 && t.size < 4) t.size = Math.min(4, t.size + 0.05); if (g.H[cell(t)] < 0.05 || g.L[cell(t)] > 0.1) t.size = 0; } if (g.trees.length < 260 && g.trees.length) { const p = g.trees[Math.floor(g.rand() * g.trees.length)], a = g.rand() * 7, q = { x: wrap(p.x + Math.cos(a) * 2), z: wrap(p.z + Math.sin(a) * 2) }; if (p.size > 1.5 && g.H[cell(q)] > 0.5 && g.H[cell(q)] < 4.5 && !g.buildings.some(b => dist(b, q) < b.r + 1.5)) addTree(g, q.x, q.z, 0.4); } }
  g.trees = g.trees.filter(t => t.size > 0.2 || t.claims > 0 && t.size > 0);
  // Morts
  for (const b of g.buildings) if (b.hp <= 0) { while (b.inside.length) leave(b.inside[0]); g.fx.push({ t: 'fall', x: b.x, z: b.z, tribe: b.t }); }
  if (g.buildings.some(b => b.hp <= 0)) g.buildings = g.buildings.filter(b => b.hp > 0);
  let dead = false;
  for (const u of g.units) if (u.hp <= 0) { dead = true; if (u.tree) { u.tree.claims--; u.tree = null; } leave(u); g.fx.push({ t: 'die', x: u.x, z: u.z, tribe: u.t }); if (u.t < 2) { const T = g.tribes[u.t]; T.lost++; if (u.lastBy != null && u.lastBy !== u.t) g.tribes[u.lastBy].kills++; if (u === T.shaman) { T.shaman = null; T.respawn = 14; g.fx.push({ t: 'shamandead', tribe: u.t }); } } }
  if (dead) g.units = g.units.filter(u => u.hp > 0);
}

root.Sim = { N, KIND, BUILD, SPELL, HUTCAP, POPMAX, wrap, wd, dist, heightAt, clamp, newGame, step, order, place, canPlace, castOrder, castRange, housing, pop, leave, near };
})(typeof window !== 'undefined' ? window : globalThis);
