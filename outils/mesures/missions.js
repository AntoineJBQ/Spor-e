// Une partie complète par planète, jouée par un témoin au savoir-faire constant. Mesure la durée, les assauts reçus et les temps morts, pas le plaisir.
// Usage : node outils/mesures/missions.js [niveaux, « 1 » ou « 0,1,2 »] [tirages] [planètes, « 1-16 » ou « 3,7 »] [minutes au plus]. Quatre parties à la fois ; JSON=fichier garde le détail.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
globalThis.SPOREE_SMALL = globalThis.SPOREE_VAST = true;
const jeu = process.env.JEU || __dirname + '/../../jeu';
require(jeu + '/lang.js'); require(jeu + '/sim.js'); const S = globalThis.Sim;
const VAL = { brave: 0.35, warrior: 1.6, fire: 1.4, preacher: 1.6, spy: 0.4, shaman: 2.6 };

/* Le témoin : la tribu bleue suit la même intelligence que les rivales, toujours au niveau Normal, et fait en plus ce qu'elles ne savent pas faire :
   prier aux statues, libérer les captifs, embarquer pour fuir l'île engloutie. */
function skill(g, level) { // cerveau du témoin en Normal, celui des rivales au niveau demandé
  g.tribes.forEach((T, i) => { let t = T.brain.t; Object.defineProperty(T.brain, 't', { get() { g.level = i ? level : 1; return t; }, set(v) { t = v; }, enumerable: true, configurable: true }); });
}
function help(g, M) {
  const T = g.tribes[0], s = T.shaman, C = p => g.comp[(Math.round(p.z) & (g.N - 1)) * g.N + (Math.round(p.x) & (g.N - 1))], ids = l => l.map(u => u.id), mine = g.units.filter(u => u.t === 0 && u.hp > 0 && u.st !== 'captive'), braves = mine.filter(u => u.k === 'brave');
  if (g.mission === 'flee' && !g.flee.home) { // tout le monde à bord, cap au sud, puis débarquement
    T.ai = false; const F = g.flee, off = mine.filter(u => !u.inB && S.dist(u, F) < F.r + 2);
    for (const v of g.vehicles) if (v.t === 0 && !v.goal) { const away = S.dist(v, F) > 30; if (away) { if (v.inside.length) { if (g.time > (v.offT || 0)) { v.offT = g.time + 3; S.act(g, 0, { k: 'off', v: v.id }); } } else S.act(g, 0, { k: 'sail', v: v.id, x: F.x + 10, z: F.z + 12 }); } else if (v.inside.length >= 5 || v.inside.length && g.time > (v.waitT || (v.waitT = g.time + 25))) { v.waitT = 0; S.act(g, 0, { k: 'sail', v: v.id, x: 60, z: 88 }); } else { const l = off.filter(u => u.st !== 'board').sort((a, b) => S.dist(a, v) - S.dist(b, v)).slice(0, 5 - v.inside.length - mine.filter(u => u.st === 'board' && u.o.v === v).length); if (l.length) S.act(g, 0, { k: 'order', y: 'board', u: ids(l), o: {}, r: { v: { V: v.id } } }); } }
    return;
  }
  T.ai = true;
  if (g.mission === 'captives' && s && !s.air) {
    const c = g.cages.filter(c => !c.free).sort((a, b) => S.dist(a, s) - S.dist(b, s))[0]; if (!c) return;
    const guards = g.units.filter(u => u.t > 0 && u.k !== 'wild' && u.hp > 0 && S.dist(u, c) < 12), troop = mine.filter(u => u.k !== 'shaman' && u.k !== 'brave'), at = guards.sort((a, b) => S.dist(a, s) - S.dist(b, s))[0];
    if (at && s.st !== 'cast') { for (const k of ['lightning', 'swarm', 'blast']) if (T.spells[k].n > 0 && S.dist(at, s) < S.SPELL[k].range + 4) { S.act(g, 0, { k: 'cast', y: k, x: at.x, z: at.z }); return; } }
    const ready = !guards.length || T.spells.lightning.n + T.spells.blast.n * 0.5 >= 1 && s.hp > 70 || troop.length >= guards.length * 1.5 + 2; if (ready && troop.length >= 4) S.act(g, 0, { k: 'order', y: 'move', u: ids(troop.filter(u => u.st === 'idle' && !u.tgt)), o: { x: c.x + 2, z: c.z } });
    if (ready && s.st !== 'cast' && (s.st !== 'move' || S.dist(s.o, c) > 1)) S.act(g, 0, { k: 'order', y: 'move', u: [s.id], o: { x: c.x, z: c.z } }); return;
  }
  if (g.mission === 'solo') return;
  if (braves.length < 14 || T.brain.hot > 2) return;
  const danger = p => g.units.some(u => u.t > 0 && u.k !== 'wild' && u.hp > 0 && S.dist(u, p) < 16), q = g.totems.filter(t => t.statue && t.left && !t.deed && !t.again && C(t) === C(T.base) && !danger(t)).sort((a, b) => S.dist(a, T.base) - S.dist(b, T.base))[0]; if (!q) return;
  const need = S.prayer(g, q).need, on = mine.filter(u => u.st === 'pray' && u.o.t === q).length; if (on < need) S.act(g, 0, { k: 'order', y: 'pray', u: ids(braves.filter(u => u.st === 'idle' || u.st === 'in').sort((a, b) => S.dist(a, q) - S.dist(b, q)).slice(0, need - on)), o: {}, r: { t: { T: q.no } } });
}
function play(m, level, draw, minutes) {
  const g = S.newGame({ map: m, level, learn: m, spells: S.known(m, 's'), builds: S.known(m, 'b'), fog: S.FOG.includes(m), mission: true, ease: [1, 0.6, 0.3][m] || 0, seed: 0 }); g.camp = true; for (let i = 0; i < draw * 17; i++) g.rand(); skill(g, level);
  const T = g.tribes[0], R = { m, level, draw, waves: [], sent: 0, quiet: 0, dull: 0, ev: {}, pop: [], foe: [], learn: 0 }; let wave = null, act = 0, last = 60, sum = '', was = g.tribes.map(() => false), secs = 0;
  T.ai = true; while (g.winner == null && g.time < minutes * 60) {
    g.level = level; S.step(g, 0.05); for (const e of g.fx) { if (['meteor', 'rift', 'erupt', 'learn', 'rite', 'totem', 'freed', 'outpost', 'spring', 'out', 'surrender', 'last', 'rooted', 'omen'].includes(e.t)) { R.ev[e.t] = (R.ev[e.t] || 0) + 1; if (e.t !== 'meteor' && e.t !== 'omen') act = 1; } if (e.t === 'learn') R.learn++; } g.fx.length = 0;
    T.broken = 0; // le témoin ne se rend jamais, comme un joueur
    if (g.time < secs) continue; secs += 1; if (!(secs % 2)) help(g, m); g.level = level;
    g.tribes.forEach((q, i) => { const a = i && !q.out && q.brain.attacking && q.brain.foe === 0; if (a && !was[i]) { R.sent++; if (R.first == null) R.first = g.time | 0; } was[i] = a; });
    const own = g.buildings.filter(b => b.t === 0 && !b.razed); let near = 0, def = 0; for (const u of g.units) { if (u.hp <= 0 || u.t === 9 || u.ghost || u.st === 'captive') continue; const w = VAL[u.k] || 0; if (u.t && S.enemy(u.t, 0)) { if (u.k !== 'brave' && own.some(b => S.dist(b, u) < 13)) near += w; } else if (!u.t && u.k !== 'brave' && S.dist(u, T.base) < 34) def += w; }
    if (near >= 3) { if (!wave || g.time - wave.end > 20) { wave = { at: g.time | 0, end: 0, top: 0, def }; R.waves.push(wave); } wave.end = g.time; wave.top = Math.max(wave.top, near); }
    const k = T.kills + '/' + T.lost + '/' + T.converted; if (k !== sum) { sum = k; act = 1; } if (near >= 3) act = 1; if (act) { last = Math.max(last, g.time); act = 0; } else if (g.time > 60) { R.quiet = Math.max(R.quiet, g.time - last); if (g.time - last > 45) R.dull++; }
    if (secs % 60 === 0) { R.pop.push(T.pop); R.foe.push(g.tribes.slice(1).map(t => t.pop)); }
  }
  return Object.assign(R, { time: g.time | 0, win: g.winner === 0 ? 1 : g.winner == null ? 0.5 : 0, why: g.won || g.lostBy || '', dead: T.shDead || 0, huts: T.hutsLost || 0, lost: T.lost, kills: T.kills, free: g.cages.filter(c => c.free).length, tribes: g.tribes.length });
}
if (!isMainThread) { parentPort.on('message', j => parentPort.postMessage(play(...j))); return; }
const [lv = '1', draws = '2', maps = '1-16', minutes = '30'] = process.argv.slice(2), range = s => s.split(',').flatMap(p => { const [a, b = a] = p.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const jobs = []; for (const l of range(lv)) for (const m of range(maps)) for (let d = 0; d < +draws; d++) jobs.push([m - 1, l, d, +minutes]); jobs.sort((a, b) => b[0] - a[0]); const all = [], total = jobs.length;
const mid = l => { l = l.filter(v => v != null).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : null; }, clock = s => s == null ? '-' : `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function report() {
  if (process.env.JSON) require('fs').writeFileSync(process.env.JSON, globalThis.JSON.stringify(all));
  console.log('niv planète                  victoires durée  1er assaut  assauts/10min  plus gros (nous)  plus long calme  %creux  huttes perdues  chamane morte  savoirs');
  for (const l of range(lv)) for (const m of range(maps)) { const r = all.filter(r => r.m === m - 1 && r.level === l), rate = r.map(q => q.waves.length / q.time * 600), top = r.map(q => q.waves.slice().sort((a, b) => b.top - a.top)[0] || { top: 0, def: 0 }).sort((a, b) => a.top - b.top)[r.length >> 1];
    console.log(l, String(m).padStart(2), S.MAPS[m - 1].nom.padEnd(22), `${r.filter(q => q.win === 1).length}/${r.filter(q => !q.win).length}/${r.filter(q => q.win === 0.5).length}`.padEnd(9), clock(mid(r.map(q => q.time))).padEnd(7), clock(mid(r.map(q => q.waves[0] && q.waves[0].at))).padEnd(12), mid(rate).toFixed(1).padEnd(14), `${top.top.toFixed(0)} (${top.def.toFixed(0)})`.padEnd(17), clock(mid(r.map(q => q.quiet))).padEnd(16), String(Math.round(100 * mid(r.map(q => q.dull / q.time)))).padEnd(7), String(mid(r.map(q => q.huts))).padEnd(15), String(mid(r.map(q => q.dead))).padEnd(14), mid(r.map(q => q.learn)), r.map(q => q.why).filter(Boolean).join()); }
}
for (let i = 0; i < Math.min(4, total); i++) { const w = new Worker(__filename); const next = () => jobs.length ? w.postMessage(jobs.shift()) : w.terminate(); w.on('message', r => { all.push(r); if (all.length === total) report(); next(); }); w.on('error', e => { console.error(e); process.exit(1); }); next(); }
