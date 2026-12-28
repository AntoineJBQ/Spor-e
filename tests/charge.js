// Recharge des sorts : le joueur ouvre ou coupe chacun, tout le mana se partage à parts égales entre les sorts ouverts.
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0; const ok = (n, c, x) => { if (!c) { bad++; console.log('RATÉ', n, x === undefined ? '' : JSON.stringify(x)); } else console.log('ok', n); };
const g = S.newGame({ map: 9, level: 1, learn: 9, spells: S.known(9, 's'), builds: S.known(9, 'b'), mission: true, camp: true }), t = g.tribes[0], A = [...t.allow], run = n => { for (let i = 0; i < n; i++) { S.step(g, 0.05); g.fx.length = 0; } };
const zero = () => { for (const k of A) { t.spells[k].n = 0; t.spells[k].m = 0; } }, only = l => { for (const k of A) t.spells[k].on = l.includes(k); }, near = (a, b) => Math.abs(a - b) < 0.02 * b;
zero(); only(A); run(1); ok('tout ouvert au départ, sans limite', t.load.length === A.length, t.load); ok('parts égales, tout le mana sert', A.every(k => near(t.spells[k].r, t.income / A.length)));
zero(); only(['lightning']); run(1); ok('un seul ouvert reçoit tout', t.load.length === 1 && near(t.spells.lightning.r, t.income), [t.spells.lightning.r, t.income]);
zero(); only(['lightning', 'swarm']); run(1); ok('deux ouverts : moitié chacun', near(t.spells.swarm.r, t.income / 2) && near(t.spells.lightning.r, t.income / 2)); ok('les coupés ne bougent pas', A.filter(k => !t.spells[k].on).every(k => !t.spells[k].m && !t.spells[k].r));
t.spells.swarm.n = S.SPELL.swarm.max; run(1); ok('un sort plein laisse sa part aux autres', t.load.join() === 'lightning' && near(t.spells.lightning.r, t.income));
const m = t.spells.lightning.m; only([]); run(1); ok('tout coupé : charge gardée, mana perdu signalé', t.spells.lightning.m === m && t.idleMana);
const was = t.income; g.springs[0].by = 0; run(1); ok('une source ajoute son mana', t.income > was + S.SPRING * 0.8, [was, t.income]);
delete t.load; only(A); run(2); ok('ancienne sauvegarde', t.load.length > 0);
run(2400); ok('les rivales chargent trois sorts au plus à la fois', g.tribes.slice(1).every(q => q.load.length <= 3 && [...q.allow].some(k => q.spells[k].n)));
process.exit(bad ? 1 : 0);
