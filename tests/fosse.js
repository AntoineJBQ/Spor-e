/* Planète 3 : apprendre la fosse, la bâtir et former des cracheurs doit tenir en deux minutes, contre une rivale qui n'a pas déjà tout rallié. */
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0;
const ok = (n, v, d) => { if (!v) bad++; console.log(v ? 'ok  ' : 'RATÉ', n, d); };
const g = S.newGame({ map: 2, level: 1, learn: 2, spells: S.known(2, 's'), builds: S.known(2, 'b'), mission: true, camp: true, seed: 0 }), T = g.tribes[0], B = T.base;
const run = (s, f) => { for (let i = 0; i < s * 20; i++) { S.step(g, .05); g.fx.length = 0; if (f && f()) return true; } return false; }, mine = k => g.units.filter(u => u.t === 0 && u.k === k);
const crew = n => { const l = mine('brave').filter(u => !u.inB); for (const b of g.buildings) if (b.t === 0 && b.type === 'hut') l.push(...b.inside.slice(1)); return l.slice(0, n).map(u => u.id); }; // comme le joueur : les fidèles dehors, puis des habitants choisis dans les huttes
const put = (y, n) => { for (let k = 0; k < 1500; k++) { const a = k * 2.4, r = 5 + Math.sqrt(k) * .55, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r; if (S.canPlace(g, y, x, z, 0)) { S.act(g, 0, { k: 'place', y, x, z, u: crew(n) }); return g.buildings[g.buildings.length - 1]; } } };
put('hut', 5); put('hut', 0); const st = g.totems.find(t => t.statue && t.gifts && t.gifts.some(x => x.id === 'fire')); run(1); S.act(g, 0, { k: 'order', y: 'pray', u: [T.shaman.id], o: {}, r: { t: S.refOf(st) } });
ok('la statue enseigne la fosse', run(90, () => T.builds.includes('fire')), `${g.time | 0} s`); run(Math.max(0, 60 - g.time)); ok('à une minute, la rivale reste à portée', g.tribes[1].pop <= 26, g.tribes[1].pop);
{ const inn = mine('brave').filter(u => u.inB); run(8); ok('sans ordre, personne ne sort des huttes', inn.length > 1 && inn.every(u => u.inB), inn.length); }
const f = put('fire', 5), t0 = g.time; run(200, () => f.done >= 1); ok('les habitants choisis bâtissent la fosse', f.done >= 1 && g.time - t0 < 65, `${g.time - t0 | 0} s`);
S.act(g, 0, { k: 'order', y: 'train', u: mine('brave').slice(0, 3).map(u => u.id), o: {}, r: { b: S.refOf(f) } }); const t1 = g.time; ok('trois cracheurs formés', run(60, () => mine('fire').length >= 3), `${g.time - t1 | 0} s`);
for (const m of [0, 1, 2]) { const g = S.newGame({ map: m, level: 2, learn: m, spells: S.known(m, 's'), builds: S.known(m, 'b'), mission: true, camp: true, seed: 0 }); let seen = 0; for (let i = 0; i < 480 * 20 && g.winner == null; i++) { S.step(g, .05); g.fx.length = 0; if (i % 40 === 0) seen += g.units.filter(u => u.t > 0 && u.k === 'fire').length + g.buildings.filter(b => b.t > 0 && b.type === 'fire').length; } ok(`planète ${m + 1} : aucun cracheur rival tant que la fosse n’est pas apprise`, !seen, seen); }
process.exit(bad ? 1 : 0);
