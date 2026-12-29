// Chaque lieu important d'une planète existe, et on peut poser une tour à ses points forts.
require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0;
S.MAPS.forEach((M, m) => {
  const g = S.newGame({ map: m, learn: m, spells: S.known(m, 's'), builds: S.known(m, 'b') }), N = g.N, P = S.mapOf(m), comp = p => g.comp[(Math.round(p.z) & (N - 1)) * N + (Math.round(p.x) & (N - 1))], base = comp(g.tribes[0].base), out = [];
  const see = (nom, l, n) => { if (l.length < n) { bad++; out.push(`${nom} : ${l.length} sur ${n}`); } l.forEach(p => { if (!comp(p)) { bad++; out.push(`${nom} inaccessible`); } }); };
  see('statues', g.totems.filter(t => t.statue && !t.offer && t.vault == null), S.lessons(m).length); see('totems', g.totems.filter(t => !t.statue), P.totems.length); see('sources', g.springs, P.springs.length);
  for (const p of g.sites) if (![...Array(400)].some((_, i) => S.canPlace(g, 'tower', p.x + (i % 20 - 10) * 0.8, p.z + (Math.floor(i / 20) - 10) * 0.8))) { bad++; out.push(`${p.nom} : aucune tour possible`); }
  console.log(m, M.nom, out.length ? out.join(', ') : 'ok', '| par la mer :', [...g.totems, ...g.springs].filter(p => comp(p) !== base).length);
});
process.exit(bad ? 1 : 0);
