// Les seize planètes, réglées comme dans le vrai jeu (grandes cartes, petites unités, missions, brouillard). Usage : node tests/niveaux.js [minutes par planète]
// Vérifie que tout reste valide, que la sauvegarde se recharge, que personne ne reste bloqué une bûche à la main, et que les missions spéciales se gagnent.
globalThis.SPOREE_SMALL = globalThis.SPOREE_VAST = true;
require('../jeu/lang.js'); require('../jeu/sim.js'); const S = globalThis.Sim, minutes = +process.argv[2] || 6, STUCK = 30; let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'RATÉ', n, x); };
const start = m => { const g = S.newGame({ map: m, level: 1, spells: S.known(m, 's'), builds: S.known(m, 'b'), learn: m, fog: S.FOG.includes(m), mission: true, ease: [1, 0.6, 0.3][m] || 0, seed: 0 }); g.camp = true; return g; };
const run = (g, s, each) => { for (let i = 0; i < s * 20 && g.winner == null; i++) { S.step(g, 0.05); g.fx.length = 0; if (each && i % 20 === 0) each(); } };
const wipe = (g, who) => { for (const u of g.units) if (who(u.t)) u.hp = 0; for (const b of g.buildings) if (who(b.t)) b.hp = 0; };

// 1. Une partie sur chaque planète, l'ordinateur joue aussi notre tribu
for (let m = 0; m < S.MAPS.length; m++) {
  let g = start(m), wrong = '', stuck = '', saved = false; g.tribes[0].ai = true; let held = new Map();
  for (let s = 0; s < minutes * 60 && g.winner == null; s++) {
    run(g, 1); const now = new Map();
    for (const u of g.units) {
      if (!isFinite(u.x + u.y + u.z + u.hp)) wrong = wrong || `${u.k} ${u.st} à ${s} s`;
      if (u.st !== 'build' || !u.carry) continue; const q = held.get(u.id), k = q && S.dist(q, u) < 1.5 ? q : { x: u.x, z: u.z, n: 0 }; now.set(u.id, k); if (++k.n > STUCK) stuck = stuck || `${u.id} à ${s} s`;
    }
    held = now; if (s === 45) { g = S.load(S.save(g), 1); saved = !!g; }
  }
  ok(`planète ${m + 1}, ${S.MAPS[m].nom}`, !wrong && !stuck && saved, wrong && 'valeur invalide : ' + wrong || stuck && 'bâtisseur bloqué : ' + stuck || `${Math.round(g.time)} s, populations ${g.tribes.map(t => t.pop).join('/')}`);
}

// 2. Les trois missions que l'ordinateur ne sait pas jouer : on aide un peu, puis la victoire doit tomber
{ const g = start(6), T = g.tribes[0]; for (const c of g.cages) for (let k = 0; k < 240 && !c.free && g.winner == null; k++) { run(g, 1); for (const u of g.units) if (u.t > 0 && u.k !== 'wild' && u.st !== 'captive' && S.dist(u, c) < 14) u.hp = 0; const s = T.shaman; if (s) { s.hp = Math.max(s.hp, 60); if (s.st === 'idle') S.act(g, 0, { k: 'order', y: 'move', u: [s.id], o: { x: c.x, z: c.z } }); } } // gardes retirés, la chamane fait le chemin à pied
  ok('Labyrinthe : quatre enclos libérés, victoire', g.winner === 0, g.won); }
{ const g = start(14); run(g, 30); g.units.filter(u => u.t === 0).forEach((u, i) => { S.leave(u); u.x = 62 + i % 5; u.z = 90 + (i / 5 | 0); u.st = 'idle'; }); run(g, 200); const safe = g.flee.done; wipe(g, t => t === 1); run(g, 90); ok('Île engloutie : évacuer puis abattre la rivale, victoire', safe && g.winner === 0, g.won); }
{ const g = start(15); run(g, 60); wipe(g, t => t > 0 && t < 4); run(g, 90); ok('Chamane seule : abattre les trois tribus, victoire', g.winner === 0, g.won); }

// 3. Chantier dont la porte donne sur une falaise : les porteurs déposent leur bûche en longeant le mur
{ const g = S.newGame({ map: 11, level: 1 }), B = g.tribes[0].base, N = g.N; g.H.fill(1.2); g.navDirty = true; g.mission = g.side = g.seen = null; g.trees.length = g.buildings.length = g.totems.length = g.springs.length = 0; g.bVer++; g.tribes.forEach(t => { t.ai = false; }); const s = g.tribes[0].shaman; g.units = [s];
  const x = Math.round(B.x) + 10, z = Math.round(B.z), b = { id: g.nextId++, t: 0, type: 'hut', x, z: z - 0.7, r: S.BUILD.hut.r, hp: 260, max: 260, wood: 0, need: 3, done: 0, prep: 1, base: 1.2, lvl: 1, up: 0, work: 0, pile: 0, craft: 0, breed: 0, train: 0, inside: [], rot: 0, hitAt: -99, bld: true }; g.buildings.push(b); g.bVer++;
  for (let j = 2; j < 12; j++) for (let i = -9; i < 10; i++) g.H[(z + j) * N + x + i] = 5; g.navDirty = true; run(g, 1); // la porte est au bord d'un plateau, le porteur arrive par le haut
  const u = Object.assign({}, s, { id: g.nextId++, k: 'brave', hp: S.KIND.brave.hp, x, z: z + 8, y: 5, st: 'build', o: { b }, q: null, tgt: null, inB: null, tree: null, carry: 1 }); g.units.push(u); run(g, 15);
  ok('porte contre une falaise : la bûche est déposée', b.wood === 1, 'bois ' + b.wood); }
process.exit(bad ? 1 : 0);
