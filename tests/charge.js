// Places de charge : deux au départ, une de plus avec une source, une autre avec trois ; l'ordre du joueur est respecté.
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim; let bad = 0; const ok = (n, c, x) => { if (!c) { bad++; console.log('RATÉ', n, x === undefined ? '' : JSON.stringify(x)); } else console.log('ok', n); };
const g = S.newGame({ map: 9, level: 1, learn: 9, spells: S.known(9, 's'), builds: S.known(9, 'b'), mission: true, camp: true }), t = g.tribes[0], run = n => { for (let i = 0; i < n; i++) { S.step(g, 0.05); g.fx.length = 0; } };
run(1); ok('deux places sans source', t.places === 2 && t.load.length === 2, t.load);
const before = Object.fromEntries([...t.allow].map(k => [k, t.spells[k].m + t.spells[k].n * 1e4])); run(60); const moved = [...t.allow].filter(k => t.spells[k].m + t.spells[k].n * 1e4 !== before[k]); ok('seuls les sorts en charge avancent', moved.length <= 3 && moved.length > 0, moved);
g.springs.forEach((p, i) => { p.by = i ? -1 : 0; }); S.loads(g, t); ok('une source : trois places', t.places === 3); g.springs.forEach((p, i) => { p.by = i < 2 ? 0 : -1; }); S.loads(g, t); ok('deux sources sur trois : trois places', t.places === 3); g.springs.forEach(p => { p.by = 0; }); S.loads(g, t); ok('trois sources : quatre places', t.places === 4); g.springs.forEach(p => { p.by = -1; }); S.loads(g, t);
const [a, b] = t.load, k = t.order.find(q => !t.load.includes(q) && t.spells[q].n < S.SPELL[q].max); S.chargeFirst(g, t, k); ok('clic droit : passe devant, le plus ancien attend', t.load[0] === k && t.load[1] === a && !t.load.includes(b), t.load);
S.chargeFirst(g, t, k); ok('second clic droit : rend la place', !t.load.includes(k) && t.load.join() === [a, b].join(), t.load);
t.spells[a].n = S.SPELL[a].max; S.loads(g, t); ok('un sort plein laisse sa place au suivant', !t.load.includes(a) && t.load.length === 2, t.load); t.spells[a].n = 0; S.loads(g, t); ok('lancé, il la reprend', t.load[0] === a, t.load);
const m = t.spells[b].m = 5; S.chargeFirst(g, t, b); S.chargeFirst(g, t, b); ok('la charge entamée est gardée', t.spells[b].m === m);
const neu = Object.keys(S.SPELL).find(q => !t.allow.has(q)); t.allow.add(neu); S.loads(g, t); ok('un sort appris passe en tête', t.load[0] === neu, t.load);
delete t.order; delete t.load; run(2); ok('ancienne sauvegarde sans ordre', t.load.length === 2 && t.order.length === t.allow.size);
for (const q of t.allow) t.spells[q].n = S.SPELL[q].max; run(1); ok('tout plein : mana perdu signalé', t.idleMana && !t.load.length);
run(2400); ok('les rivales chargent aussi par places', g.tribes.slice(1).every(q => q.load.length <= q.places && [...q.allow].some(k => q.spells[k].n)));
process.exit(bad ? 1 : 0);
