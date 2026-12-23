// Joue chaque planète en accéléré, les deux camps pilotés par l'IA. Échoue si une valeur devient invalide ou si une sauvegarde ne se recharge pas.
require('../jeu/sim.js'); const S = globalThis.Sim, minutes = +process.argv[2] || 5; let bad = 0;
for (let m = 0; m < 10; m++) {
  const L = m < 8, g0 = S.newGame({ map: m, spells: L ? S.known(m, 's') : S.ALLS, builds: L ? S.known(m, 'b') : S.ALLB, learn: L ? m : -1 }); let g = g0; g.tribes[0].ai = true;
  for (let i = 0; i < 20 * 60 * minutes && g.winner == null; i++) { S.step(g, 0.05); g.fx.length = 0; for (const u of g.units) if (!isFinite(u.x + u.z + u.y + u.hp)) { bad++; console.log('valeur invalide', S.MAPS[m].nom, u.k, u.st); i = 1e9; break; } if (i === 20 * 60 && !g.jobs.length) g = S.load(S.save(g)); }
  console.log(m, S.MAPS[m].nom, Math.floor(g.time) + ' s', 'populations', g.tribes.map(t => t.pop).join('/'), g.winner == null ? '' : 'gagnant ' + g.winner);
}
process.exit(bad ? 1 : 0);
