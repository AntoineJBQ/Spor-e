// Cohérence des planètes : ce que disent les textes et les objectifs doit être vrai sur la carte.
require('../jeu/sim.js'); globalThis.window = globalThis; require('../jeu/campagne.js'); const S = globalThis.Sim, C = globalThis.Campagne; let bad = 0;
const check = (m, nom, ok) => { if (!ok) { bad++; console.log('RATÉ', m + 1, S.MAPS[m].nom, ':', nom); } };
for (let m = 0; m < S.MAPS.length; m++) {
  const P = S.PLAN[m], g = S.newGame({ map: m, learn: m, spells: S.known(m, 's'), builds: S.known(m, 'b'), mission: true }), at = p => g.comp[(Math.round(p.z) & (g.N - 1)) * g.N + (Math.round(p.x) & (g.N - 1))], B = g.tribes[0].base, home = at(B);
  for (const t of g.totems) if (t.statue) { check(m, 'statue inaccessible', at(t) === home || [1, 2, 3].some(k => at({ x: t.x + k, z: t.z }) === home || at({ x: t.x, z: t.z + k }) === home || at({ x: t.x - k, z: t.z }) === home || at({ x: t.x, z: t.z - k }) === home)); if (g.tide) check(m, 'statue noyée par la marée', S.heightAt(g, t.x, t.z) > g.tide.max + 0.3); }
  for (const b of g.buildings) if (b.outpost) for (const t of g.tribes) if (t.id !== b.t) check(m, 'tour de garde collée à une autre base', S.dist(b, t.base) >= 29);
  for (const [k, a] of C.PLANETS[m]) { if (k === 'spr') check(m, 'objectif sources sans source', g.springs.length > 0); if (k === 'rite') check(m, 'pas assez de totems', g.totems.filter(t => !t.statue).reduce((n, t) => n + t.left, 0) >= a); if (k === 'posts') check(m, 'pas assez d’avant-postes', g.buildings.filter(b => b.outpost && S.enemy(b.t, 0)).length >= a); if (k === 'conv') check(m, 'pas assez de sauvages', g.units.filter(u => u.t === S.WILD).length >= a * 1.5); if (k === 'pop') check(m, 'population impossible', g.popmax >= a); }
  if (m) check(m, 'même décor que la planète précédente', S.MAPS[m].biome !== S.MAPS[m - 1].biome); if (P.mission === 'siege') check(m, 'ballons pendant le siège', g.tribes.slice(1).every(t => !t.builds.includes('hangar')));
}
{ const g = S.newGame({ map: 9, learn: 9 }), N = g.N, ok = []; for (let x = 0; x < N; x++) { let p = true; for (let z = 118; z <= 138; z++) if (!g.walk[z * N + x]) p = false; if (p) ok.push(x); } check(9, 'la faille doit avoir un seul passage', ok.length > 1 && ok[ok.length - 1] - ok[0] < 16); }
console.log(bad ? bad + ' incohérences' : 'quatorze planètes cohérentes'); process.exit(bad ? 1 : 0);
