// Une planète ne doit pas laisser le joueur tranquille trop longtemps : traque au Labyrinthe, sondes des tribus en guerre.
globalThis.SPOREE_SMALL = globalThis.SPOREE_VAST = true;
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'RATÉ', n, x); };
const start = (m, level) => S.newGame({ map: m, level, spells: S.known(m, 's'), builds: S.known(m, 'b'), learn: m, fog: S.FOG.includes(m), mission: true, seed: 0 });
const run = (g, s, f) => { for (let i = 0; i < s * 20 && g.winner == null; i++) { S.step(g, 0.05); if (f) f(); g.fx.length = 0; } };

for (const level of [0, 1, 2]) { // on ouvre le premier enclos : la traque part, suit les évadés, puis renonce
  let g = start(6, level); const c = g.cages[0], s = g.tribes[0].shaman; run(g, 1); for (const u of g.units) if (u.t > 0 && u.t < 9 && S.dist(u, c) < 14) u.hp = 0; s.x = c.x + 1; s.z = c.z; let said = 0; run(g, 4, () => { said += g.fx.filter(e => e.t === 'say' && e.k === 'hunt').length; });
  const l = () => g.units.filter(u => u.hunt); const n = l().length, d0 = Math.min(...l().map(u => S.dist(u, c))); ok(`Labyrinthe, niveau ${level} : la traque part`, c.free && said === 1 && n === Math.max(1, 1 + [-1, 0, 2][level]), `${n} unités`);
  g = S.load(S.save(g), 1); let near = 1e9; run(g, 45, () => { for (const u of l()) for (const q of g.units) if (q.t === 0 && q.st !== 'captive' && q.hp > 0) near = Math.min(near, S.dist(u, q)); }); ok('  elle rejoint les évadés, même après une reprise', near < 12, `de ${d0.toFixed(0)} à ${near.toFixed(1)} cases`);
  run(g, 35); ok('  elle renonce', !l().length); }

for (const level of [0, 1, 2]) { // Les Dunes, joueur armé qui ne provoque personne (sans armée, il est déjà attaqué) : une petite troupe vient, sauf en Féroce où les assauts ordinaires suffisent
  const g = start(5, level), T = g.tribes[0], one = g.units.find(u => u.t === 0 && u.k === 'brave'); for (let i = 0; i < 24; i++) g.units.push(Object.assign({}, one, { id: g.nextId++, k: 'warrior', hp: S.KIND.warrior.hp, x: T.base.x - 6 + i % 8, z: T.base.z + 5 + (i / 8 | 0) })); for (let i = 0, n = 0; i < 400 && n < 2; i++) { const b = S.place(g, 0, 'hut', T.base.x + Math.cos(i) * (6 + i * 0.02), T.base.z + Math.sin(i) * (6 + i * 0.02), []); if (b) { n++; b.done = b.prep = 1; b.wood = b.need; } } let at = null, size = 0; run(g, 560, () => { for (const t of g.tribes) if (t.id && t.brain.probe && t.brain.attacking && at == null) { at = g.time; size = g.units.filter(u => u.t === t.id && ['warrior', 'fire', 'preacher'].includes(u.k) && !u.keep && !u.post && u.st !== 'man').length; } });
  if (level === 2) ok('Dunes, Féroce : pas de sonde', at == null); else ok(`Dunes, niveau ${level} : une troupe vient tâter le joueur`, at >= [480, 420][level] && at < 560 && size <= [5, 9][level], `${at | 0} s, ${size} unités`); }
for (const [nom, seed] of [['campagne', 0], ['escarmouche', 7920], ['escarmouche', 31677]]) for (const level of [0, 1]) { // L'Archipel : en Normal, la première barque débarque vers 4 min ; les graines 7920 et 31677 perdaient leur équipage sur leur propre rive
  const g = S.newGame(seed ? { tight: false, map: 4, level, spells: S.LEARN, builds: S.ALLB, learn: -1, seed } : { map: 4, level, spells: S.known(4, 's'), builds: S.known(4, 'b'), learn: 4, mission: true, seed: 0 }), b = g.tribes[0].brain; g.tribes[0].ai = true; b.attackAt = b.seaT = 1e9; run(g, 270); const r = (g.hist.raids || [])[0];
  if (level) ok(`Archipel, ${nom} ${seed}, Normal : débarquement noté au bilan`, r && r.at > 190 && r.at < 265 && r.n >= 3, r && `${r.at} s, ${r.n} unités`); else ok(`Archipel, ${nom} ${seed}, Paisible : pas si tôt`, !r); }
process.exit(bad ? 1 : 0);
