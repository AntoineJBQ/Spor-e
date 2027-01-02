/* Sporée : tutoriel de la première planète. Chaque geste une fois, peu de texte, pas de tracé au sol.
   Une étape : t titre, p consigne, at() repère en jeu, ui bouton à faire briller, ok() réussite, in() préparation. */
(function () {
'use strict';
let A, g, i, step, mem, wait = 0;
const el = () => document.getElementById('tuto'), T = () => g.tribes[0], D = Sim.dist, by = (p, l) => l.sort((a, b) => D(a, p) - D(b, p))[0], wild = () => g.units.filter(u => u.t === Sim.WILD && u.hp > 0),
  mine = k => g.units.filter(u => u.t === 0 && u.k === k && u.hp > 0), blds = (k, d) => g.buildings.filter(b => b.t === 0 && b.type === k && !b.razed && (!d || b.done >= 1)), statue = id => g.totems.find(t => t.statue && t.left && t.gifts.some(x => x.id === id)), sh = () => T().shaman, key = k => A.key(k), kn = k => Touches.name(k);
const STEPS = [
  { t: tr('Regarde ton île'), p: () => tr`Flèches ou ${kn('KeyW')} ${kn('KeyA')} ${kn('KeyS')} ${kn('KeyD')} pour avancer, molette pour zoomer, ${kn('KeyQ')} et ${kn('KeyE')} pour tourner.`, in: () => { const c = A.cam; mem = { x: c.x, z: c.z, d: c.dist, y: c.yaw, n: 0 }; }, ok: () => { const c = A.cam; return D(c, mem) > 7 || Math.abs(c.yaw - mem.y) > 0.5 || Math.abs(c.dist - mem.d) > 6; } },
  { t: tr('Voici ta chamane'), p: () => tr`Clique dessus. ${kn('Space')} la retrouve à tout moment.`, in: () => A.sel.clear(), at: sh, ui: '[data-k=shaman]', ok: () => sh() && A.sel.has(sh()) },
  { t: tr('Fais-la avancer'), p: tr('Clic droit au sol, près des petits sauvages.'), in: () => { const w = by(T().base, wild()) || T().base, b = T().base, d = Math.max(1, D(w, b)), k = Math.max(0, d - 6) / d; mem = { x: b.x + (w.x - b.x) * k, z: b.z + (w.z - b.z) * k }; }, at: () => mem, ok: () => sh() && (D(sh(), mem) < 5 || wild().some(w => D(w, sh()) < 8)) },
  { t: tr('Rallie les sauvages'), p: () => tr`Touche ${key('convert')}, puis clique au milieu d’eux. Ils deviennent tes fidèles.`, in: () => { mem = T().converted; }, at: () => sh() && by(sh(), wild()), ui: '[data-s=convert]', ok: () => T().converted >= mem + 3 || !wild().length },
  { t: tr('Prends-les tous'), p: tr('Double-clique un fidèle : tous ceux à l’écran sont sélectionnés.'), at: () => by(T().base, mine('brave').filter(u => !u.inB)), ok: () => [...A.sel].filter(u => u.k === 'brave').length >= 3 },
  { t: tr('Bâtis deux huttes'), p: () => tr`Touche ${kn('KeyT')}, puis garde Maj enfoncée et clique deux fois près de ta base.`, in: () => { mem = blds('hut').length; }, ui: '[data-b=hut]', ok: () => blds('hut').length >= mem + 2 },
  { t: tr('Ils emménagent'), p: tr('Une fois la hutte finie, ses bâtisseurs s’y installent. Clic droit dessus pour en ajouter. Plus elle est pleine, plus elle donne de naissances et de mana.'), at: () => by(T().base, blds('hut')), h: 3.6, ok: () => blds('hut', 1).some(b => b.inside.length >= 2) },
  { t: tr('Prie devant la statue'), p: tr('Chamane, puis clic droit sur la statue. Elle t’enseigne le camp guerrier.'), at: () => statue('war'), h: 5, ok: () => T().builds.includes('war') },
  { t: tr('Bâtis le camp guerrier'), p: () => tr`Touche ${kn('KeyU')}, pose-le, et attends la fin du chantier.`, at: () => blds('war')[0], h: 4, ui: '[data-b=war]', ok: () => blds('war', 1).length },
  { t: tr('Forme cinq guerriers'), p: tr('Clique le camp, puis « Former 5 ».'), at: () => blds('war')[0], h: 4, ui: '[data-a=t5]', ok: () => mine('warrior').length >= 4 },
  { t: tr('Fais-en un groupe'), p: () => tr`Sélectionne tes guerriers, puis Maj + ${kn('KeyZ')}. Ensuite, ${kn('KeyZ')} seul les rappelle.`, ui: '[data-g="0"]', ok: () => A.groups().some(l => l.filter(u => u.k === 'warrior' && u.hp > 0).length >= 3) },
  { t: tr('Une statue en hauteur'), p: tr('Elle enseigne la tour. Le plateau n’a qu’une rampe : ta chamane la trouvera seule.'), at: () => statue('tower'), h: 5, ok: () => T().builds.includes('tower') },
  { t: tr('Tiens le passage'), p: () => tr`Touche ${kn('KeyY')}. Une tour se pose plus loin que le reste et étend ton territoire.`, in: () => { const s = g.sites[0] || g.tribes[1].base; mem = null; let bd = 1e9; for (let x = -20; x <= 20; x += 2) for (let z = -20; z <= 20; z += 2) { const p = { x: s.x + x, z: s.z + z }, d = D(p, s); if (d < bd && D(p, T().base) < D(p, g.tribes[1].base) && Sim.canPlace(g, 'tower', p.x, p.z, 0)) { bd = d; mem = p; } } }, at: () => blds('tower')[0] || mem, h: 4.4, ui: '[data-b=tower]', ok: () => blds('tower', 1).length },
  { t: tr('Monte la garde'), p: tr('Chamane, puis clic droit sur la tour : elle y est à l’abri et porte plus loin.'), at: () => blds('tower', 1)[0], h: 5, ok: () => blds('tower', 1).some(b => b.inside.some(u => u.k === 'shaman')) },
  { t: tr('Abats la tour de garde'), p: () => tr`Rappelle ton groupe avec ${kn('KeyZ')}, puis clic droit sur la tour ennemie. Forme d’autres guerriers s’il en manque.`, at: () => g.buildings.find(b => b.outpost && b.t), h: 5, ok: () => !g.buildings.some(b => b.outpost && b.t) },
  { t: tr('Prends l’Éclair au totem'), p: tr('Fais-y prier la chamane et quelques fidèles. Ici on te laisse faire. Ailleurs, toutes les tribus l’entendront et viendront.'), at: () => g.totems.find(t => !t.statue && t.left), h: 6, ok: () => T().spells.lightning.n > 0 || !g.totems.some(t => !t.statue && t.left) },
  { t: tr('À toi de jouer'), p: () => tr`Grandis, arme-toi, puis va éteindre les ${A.foe()}. Elles ne t’attendront plus.`, in: () => { g.calm = false; wait = 14; }, last: 1, ok: () => wait <= 0 }
];
function go(n) {
  document.querySelectorAll('#hud .tut').forEach(e => e.classList.remove('tut')); i = g.tuto = n; step = STEPS[n]; mem = null; if (!step) return stop(); if (step.in) step.in();
  const e = el(); e.hidden = false; e.querySelector('i').textContent = tr`Tutoriel, ${n + 1} sur ${STEPS.length}`; e.querySelector('b').textContent = step.t; e.querySelector('p').textContent = typeof step.p === 'function' ? step.p() : step.p; e.querySelector('[data-t=next]').hidden = !!step.last;
}
function stop() { if (g) { g.tuto = -1; g.calm = false; } step = null; el().hidden = true; document.querySelectorAll('#hud .tut').forEach(e => e.classList.remove('tut')); }
window.Tuto = {
  STEPS,
  begin(game, api) { g = game; A = api; step = null; el().hidden = true; if (g.tuto == null || g.tuto < 0) return; g.calm = g.tuto < STEPS.length - 1; go(g.tuto); },
  next() { go(i + 1); }, stop,
  relabel() { if (step && typeof step.p === 'function') el().querySelector('p').textContent = step.p(); },
  tick(dt) { // renvoie le repère à montrer
    if (!step) return null; wait -= dt; if (step.ok()) { A.good(); go(i + 1); if (!step) return null; }
    const q = step.ui; document.querySelectorAll('#hud .tut').forEach(e => { if (!q || !e.matches(q) || e.closest('#body > [hidden], #spells[hidden]')) e.classList.remove('tut'); }); if (q) document.querySelectorAll('#hud ' + q).forEach(e => { const t = e.closest('#body > [hidden], #spells[hidden]'); (t ? document.querySelector(`#tabs [data-tab=${t.id === 'folk' ? 'folk' : 'build'}]`) : e).classList.add('tut'); });
    const p = step.at && step.at(); return p ? { x: p.x, z: p.z, h: step.h } : null;
  }
};
})();
