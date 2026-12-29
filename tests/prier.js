/* Prier : un nombre fixe par lieu, pleine vitesse au complet, moitié moins par absent, et des durées du même ordre que les chantiers. */
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0;
const ok = (n, v, d) => { if (!v) bad++; console.log(v ? 'ok  ' : 'RATÉ', n, d); };
const camp = m => S.newGame({ map: m, level: 1, learn: m, spells: S.known(m, 's'), builds: S.known(m, 'b'), mission: true, camp: true, seed: 0 });
function time(m, pick, k, shaman, max = 400) { // k fidèles posés au pied du lieu, rivales endormies
  const g = camp(m), t = g.totems.find(pick), T = g.tribes[0]; for (const q of g.tribes) q.ai = false; g.units = g.units.filter(u => u.t === 0 && u.k === 'shaman'); const s = T.shaman, l = [];
  for (let i = 0; i < k; i++) { const u = Object.assign({}, s, { id: g.nextId++, k: 'brave', hp: 50, st: 'idle', o: null, q: null, tgt: null }); g.units.push(u); l.push(u); } if (shaman) l.push(s); l.forEach((u, i) => { u.x = t.x + Math.cos(i * 2.4) * 2.6; u.z = t.z + Math.sin(i * 2.4) * 2.6; });
  S.act(g, 0, { k: 'order', y: 'pray', u: l.map(u => u.id), o: {}, r: { t: S.refOf(t) } }); const P = S.prayer(g, t); let i = 0; for (; i < max * 20 && t.left; i++) { S.step(g, .05); g.fx.length = 0; } return { s: i / 20, need: P.need, secs: P.secs };
}
const st = t => t.statue && !t.offer && !t.deed && t.vault == null, near = (a, b) => Math.abs(a - b) < Math.max(3, b * .12);
const full = time(2, st, 3, false); ok('au complet, la durée annoncée', near(full.s, full.secs), JSON.stringify(full));
ok('dix fidèles ne vont pas plus vite', near(time(2, st, 10, false).s, full.secs), ''); ok('la chamane seule suffit sur les premières planètes', near(time(2, st, 0, true).s, full.secs), '');
{ const a = time(2, st, 2, false).s; ok('un absent : deux fois plus long', near(a, full.secs * 2), a); } { const a = time(2, st, 1, false).s; ok('deux absents : quatre fois plus long', near(a, full.secs * 4), a); }
for (const [n, m, f, lo, hi] of [['offrande', 2, t => t.offer, 10, 20], ['savoir', 3, st, 30, 50], ['savoir chez la rivale', 4, t => t.vault != null, 35, 60], ['totem du monde', 4, t => t.deed, 40, 70]]) { const r = time(m, f, 12, false); ok(`${n} : ${r.need} fidèles`, r.s >= lo && r.s <= hi, `${r.s.toFixed(0)} s`); }
{ const g = camp(2), t = g.totems.find(st); t.prog = .5; for (const q of g.tribes) q.ai = false; for (let i = 0; i < 400; i++) S.step(g, .05); ok('sans personne, la prière s’efface lentement', t.prog < .45 && t.prog > .3, t.prog.toFixed(2)); }
process.exit(bad ? 1 : 0);
