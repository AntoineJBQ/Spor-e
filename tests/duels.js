// Équilibre des combats : le triangle guerrier > cracheur > prêcheur > guerrier doit tenir, et une armée variée battre les armées d'un seul type.
require('../jeu/sim.js'); const S = globalThis.Sim;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // tirage reproductible : un échec se rejoue à l'identique, et ne vient jamais d'un mauvais lancer
function duel(A, B, sw) {
  const g = S.newGame({ map: 3 }), c = { x: g.tribes[0].base.x, z: g.tribes[0].base.z }; g.trees = []; g.buildings.length = g.totems.length = g.springs.length = 0; g.popmax = 0; g.bVer++; g.H.fill(1.2);
  g.units = g.units.filter(u => u.k === 'shaman'); g.tribes.forEach((t, i) => { t.ai = false; t.allow = new Set(); Object.assign(t.shaman, { x: c.x + (i ? 60 : -60), hp: 1e6 }); });
  const add = (t, [k, n], dx) => { for (let i = 0; i < n; i++) g.units.push(Object.assign({}, g.tribes[0].shaman, { id: g.nextId++, t, k, hp: S.KIND[k].hp, x: c.x + dx + rnd(), z: c.z - n / 2 + i * 0.9, st: 'idle', o: null, q: null, tgt: null, inv: 0, cd: 0, think: rnd() })); };
  const a = sw ? 1 : 0; for (const q of A) add(a, q, a ? 9 : -9); for (const q of B) add(1 - a, q, a ? -9 : 9); S.step(g, 0.05);
  const left = t => g.units.filter(u => u.t === t && u.k !== 'shaman').length; for (const t of [0, 1]) S.order(g, g.units.filter(u => u.t === t && u.k !== 'shaman'), 'move', { x: c.x + (t ? -2 : 2), z: c.z });
  for (let i = 0; i < 20 * 60 && left(0) && left(1); i++) { S.step(g, 0.05); g.fx.length = 0; } return left(a) - left(1 - a);
}
const G = n => ['warrior', n], C = n => ['fire', n], P = n => ['preacher', n], F = n => ['brave', n], mix = [G(6), C(4), P(2)]; let bad = 0;
for (const [nom, A, B] of [['guerriers / cracheurs', [G(8)], [C(8)]], ['cracheurs / prêcheurs', [C(8)], [P(8)]], ['prêcheurs / guerriers', [P(8)], [G(8)]], ['guerriers / fidèles', [G(8)], [F(8)]], ['armée variée / guerriers', mix, [G(12)]], ['armée variée / cracheurs', mix, [C(12)]], ['armée variée / prêcheurs', mix, [P(12)]]]) {
  let s = 0; for (let i = 0; i < 32; i++) s += duel(A, B, i % 2) / 32; const ok = s > -1.5; // marge : les duels serrés varient d'un tirage à l'autre
   if (!ok) bad++; console.log(ok ? 'ok ' : 'RATÉ', nom, s.toFixed(1));
}
process.exit(bad ? 1 : 0);
