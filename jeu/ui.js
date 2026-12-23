/* Sporée : commandes, interface, son. */
{
'use strict';
const $ = id => document.getElementById(id), { SPELL, BUILD, KIND, dist, wd, wrap } = Sim, V = View, cam = V.cam;
const S = d => `<svg viewBox="0 0 32 32" fill="none" stroke="#fff3df" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const shroom = (col, x = '') => S(`<path d="M13 18v8h6v-8" fill="#f3e3c3" stroke="none"/><path d="M4 18C4 9 10 5 16 5s12 4 12 13z" fill="${col}" stroke="none"/>${x}`);
const ICON = {
  blast: S('<circle cx="16" cy="16" r="4"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3"/>'), convert: S('<path d="M16 27S4 20 4 12a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 15-12 15z" fill="#ff8fb4" stroke="none"/>'),
  lightning: S('<path d="M19 2L7 18h8l-3 12 13-17h-8z" fill="#ffe27a" stroke="none"/>'), bridge: S('<path d="M2 20c5-9 23-9 28 0"/><path d="M2 27h28" stroke="#5fc3c9"/><path d="M9 16v7M16 14v9M23 16v7"/>'),
  tornado: S('<path d="M4 6h24M7 12h18M11 18h11M13 24h6M16 29h1"/>'), swamp: S('<path d="M3 24c4-3 8 3 13 0s8 3 13 0" stroke="#a9c04a"/><circle cx="10" cy="14" r="3" stroke="#a9c04a"/><circle cx="20" cy="9" r="4" stroke="#c58ad6"/>'),
  flatten: S('<path d="M3 24h26M16 4v12M11 12l5 5 5-5"/>'), quake: S('<path d="M2 14h9l3 6 3-9 3 7 2-4h8"/><path d="M12 28l4-4 3 4"/>'), erosion: S('<path d="M3 12c5 0 7-5 13-5s8 5 13 5"/><path d="M8 17v6M16 15v11M24 17v6" stroke="#5fc3c9"/>'),
  volcano: S('<path d="M3 28l9-15h8l9 15z" fill="#8d6a60" stroke="none"/><path d="M12 13c0 6 2 8 4 8s4-2 4-8z" fill="#ff7a1a" stroke="none"/><path d="M16 9V3M10 8L7 4M22 8l3-4" stroke="#ffb52e"/>'), firestorm: S('<path d="M8 4l-3 9M17 2l-3 9M26 5l-3 9" stroke="#ffb52e"/><circle cx="5" cy="18" r="3" fill="#ff7a1a" stroke="none"/><circle cx="14" cy="17" r="4" fill="#ff7a1a" stroke="none"/><circle cx="22" cy="20" r="3" fill="#ff7a1a" stroke="none"/><path d="M3 28h26"/>'),
  hut: shroom(V.COL[0], '<path d="M14.500 26v-5h3v5" fill="#3b2620" stroke="none"/><circle cx="11" cy="12" r="2" fill="#fff" stroke="none"/><circle cx="20" cy="11" r="2.500" fill="#fff" stroke="none"/>'), war: S('<path d="M6 26L24 6M8 6l18 20"/><path d="M4 22l6 6M28 22l-6 6"/>'), fire: S('<path d="M16 3c2 7 9 9 9 16a9 9 0 0 1-18 0c0-4 3-5 4-9 3 2 5 0 5-7z" fill="#ff7a1a" stroke="none"/><path d="M16 27a4 4 0 0 0 4-4c0-3-3-4-4-7-1 3-4 4-4 7a4 4 0 0 0 4 4z" fill="#ffe27a" stroke="none"/>'), temple: S('<path d="M4 12L16 4l12 8z" fill="#3f7de8" stroke="none"/><path d="M8 14v11M16 14v11M24 14v11M4 27h24"/>'), tower: S('<path d="M9 5v5h14V5M12 10l-2 18h12l-2-18M16 5v5"/>'),
  shaman: shroom('#3f7de8', '<circle cx="11" cy="12" r="2" fill="#fff" stroke="none"/><circle cx="20" cy="11" r="2.500" fill="#fff" stroke="none"/><path d="M5 18h22" stroke="#f2c84b"/>'), brave: shroom('#3f7de8')
};
ICON.warrior = ICON.war; ICON.cracheur = ICON.fire; ICON.preacher = S('<circle cx="16" cy="9" r="5"/><path d="M8 28c0-9 4-12 8-12s8 3 8 12z" fill="#fff3df" stroke="none"/><ellipse cx="16" cy="3" rx="6" ry="1.500" stroke="#f2c84b"/>');
const KEYS = Object.keys(SPELL), BK = ['hut', 'war', 'fire', 'temple', 'tower'];
const TIP = { blast: 'projette les ennemis au loin', convert: 'rallie les sauvages à ta tribu', lightning: 'frappe un point, tue presque tout', bridge: 'fait surgir un passage depuis la chamane', tornado: 'emporte unités et bâtiments', swamp: 'piège mortel, même pour les tiens', flatten: 'nivelle le sol à la hauteur visée', quake: 'fend le sol, les bâtiments s’effondrent', erosion: 'fait sombrer un pan de terre dans la mer', volcano: 'dresse un cratère, la lave suit la pente', firestorm: 'offerte par le totem quand ta tribu y prie' };
const BTIP = { hut: 'fait naître des fidèles', war: 'forme des guerriers', fire: 'forme des cracheurs de feu', temple: 'forme des prêcheurs qui convertissent', tower: 'poste un cracheur en hauteur' };

let g, level = 1, running = false, paused = false, speed = 1, sel = new Set(), selB = null, mode = null, mouse = { x: 0, y: 0, in: false }, msgT = 0, over = false, demo = true, keys = {}, uiT = 0, hintN = 0;
const view = { sel, cursor: null, range: null, ghost: null, selB: null };

/* ---------- Son synthétisé ---------- */
let AC = null, mute = false, last = {};
function snd(kind) {
  if (!AC || mute) return; const now = AC.currentTime; if (last[kind] && now - last[kind] < 0.07) return; last[kind] = now;
  const tone = (f, f2, d, type, vol, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + at + d); a.gain.setValueAtTime(vol, now + at); a.gain.exponentialRampToValueAtTime(0.0008, now + at + d); o.connect(a).connect(AC.destination); o.start(now + at); o.stop(now + at + d); };
  const noise = (d, f, vol) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; a.gain.value = vol; s.connect(l).connect(a).connect(AC.destination); s.start(); };
  ({ order: () => tone(420, 620, 0.09, 'triangle', 0.07), sel: () => tone(560, 700, 0.07, 'sine', 0.07), no: () => tone(190, 120, 0.18, 'square', 0.04), hit: () => noise(0.06, 1800, 0.05), blast: () => { noise(0.35, 900, 0.35); tone(300, 60, 0.3, 'sine', 0.25); }, bolt: () => { noise(0.7, 3500, 0.5); tone(90, 30, 0.6, 'sawtooth', 0.2); }, quake: () => { noise(1.6, 180, 0.9); }, boom: () => { noise(0.5, 500, 0.4); }, convert: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.09, i * 0.08)), built: () => [392, 523].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.1, i * 0.1)), charged: () => tone(880, 1320, 0.15, 'sine', 0.04), fall: () => noise(0.7, 400, 0.4), die: () => tone(500, 140, 0.2, 'triangle', 0.05), splash: () => noise(0.25, 1200, 0.12), wind: () => noise(1.5, 500, 0.3), totem: () => [330, 440, 554, 659].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.1, i * 0.12)) }[kind] || (() => {}))();
}
function say(t, s = 4) { $('msg').textContent = t; msgT = s; }

/* ---------- Partie ---------- */
function start(isDemo) {
  demo = isDemo; g = Sim.newGame({ seed: isDemo ? 7 : 1 + Math.floor(Math.random() * 1e6), level, demo: isDemo }); sel.clear(); selB = null; mode = null; over = false; hintN = 0; V.clear();
  cam.x = 34; cam.z = 37; cam.yaw = 0; cam.dist = isDemo ? 62 : 32; cam.tx = null; $('hud').hidden = isDemo; $('end').hidden = true; if (!isDemo) { $('intro').hidden = true; sel.add(g.tribes[0].shaman); } bars(true); window.SPOREE.g = g;
}
const T = () => g.tribes[0], mine = k => g.units.filter(u => u.t === 0 && u.k === k && u.hp > 0);
function setMode(m) { mode = m; if (m) selB = null; $('c').classList.toggle('aim', !!m); bars(); if (m) say(m.spell ? `${SPELL[m.spell].nom} : ${TIP[m.spell]}. Clique une cible.` : `${BUILD[m.build].nom} (${BUILD[m.build].wood} bois) : ${BTIP[m.build]}. Clique l’emplacement.`, 8); else msgT = 0; }
function pickSpell(k) { if (mode && mode.spell === k) return setMode(null); const s = T().spells[k]; if (!T().shaman) { snd('no'); return say('La chamane renaît bientôt.'); } if (!s.n) { snd('no'); return say(k === 'firestorm' ? `${SPELL[k].nom} : ${TIP[k]}.` : `${SPELL[k].nom} se recharge : ${TIP[k]}.`); } setMode({ spell: k }); }
function selectKind(k, all) {
  let l = mine(k); if (k === 'shaman') { if (l[0]) { V.focus(l[0].x, l[0].z); } } else { l.sort((a, b) => (a.st === 'build' || a.st === 'train' ? 60 : 0) + dist(a, cam) - (b.st === 'build' || b.st === 'train' ? 60 : 0) - dist(b, cam)); if (!all) l = l.slice(0, 10); }
  sel.clear(); l.forEach(u => sel.add(u)); selB = null; snd('sel'); if (l.length) say(`${l.length} ${KIND[k].nom.toLowerCase()}${l.length > 1 ? 's' : ''} : clic droit pour ordonner.`, 3);
}
const bAt = p => p && g.buildings.find(b => dist(b, p) < b.r + 0.5);
function uAt(px, py, r, test) { let best = null, bd = r; for (const u of g.units) if ((!u.inB || u.st === 'man') && u.hp > 0 && test(u)) { const s = V.toScreen(u.x, u.z, Sim.heightAt(g, u.x, u.z) + 0.5 + (u.inB ? 3 : 0)); if (s) { const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = u; } } } return best; }
function command(px, py) {
  const p = V.pick(px, py), l = [...sel]; if (!p || !l.length) return; const foe = uAt(px, py, 24, u => u.t === 1), b = bAt(p); snd('order');
  if (foe) { Sim.order(g, l, 'attack', { target: foe }); mark(foe, '#ff6a5e'); }
  else if (b && b.t === 1 && b.type !== 'circle') { Sim.order(g, l, 'attack', { target: b }); mark(b, '#ff6a5e', b.r); }
  else if (b && b.t === 0 && b.type !== 'circle') {
    const br = l.filter(u => u.k === 'brave');
    if (b.done < 1) { Sim.order(g, br, 'build', { b }); if (!br.length) say('Seuls les fidèles construisent.'); }
    else if (BUILD[b.type].trains) { Sim.order(g, br, 'train', { b }); say(br.length ? `${br.length} en formation : ${KIND[BUILD[b.type].trains].nom.toLowerCase()}. Chaque recrue coûte du mana.` : 'Seuls les fidèles peuvent être formés.'); }
    else if (b.type === 'hut') Sim.order(g, br, 'enter', { b });
    else if (b.type === 'tower') { const f = l.filter(u => u.k === 'fire'); Sim.order(g, f.slice(0, 1), 'man', { b }); if (!f.length) say('Une tour accueille un cracheur de feu.'); }
    mark(b, '#8ff0dc', b.r);
  } else if (g.totem && g.totem.left && dist(g.totem, p) < 2.6) { Sim.order(g, l.filter(u => u.k !== 'shaman'), 'pray', {}); mark(g.totem, '#ffcb4d', 2.6); say('Ils prient. Le totem offrira deux pluies de feu.'); }
  else { Sim.order(g, l, 'move', { x: p.x, z: p.z, calm: l.every(u => u.k === 'brave' || u.k === 'shaman') }); mark(p, '#fff3df'); }
}
let pin = null; const mark = (p, col, r = 0.9) => { pin = { x: p.x, z: p.z, col, r, t: 0.45 }; };
function click(px, py, shift, touch) {
  const p = V.pick(px, py);
  if (mode && p) {
    if (mode.spell) { const k = mode.spell; if (Sim.castOrder(g, 0, k, p.x, p.z)) { snd('order'); setMode(null); } else { snd('no'); say('La chamane ne peut pas lancer ce sort.'); } }
    else { let br = [...sel].filter(u => u.k === 'brave'); if (!br.length) br = mine('brave').filter(u => u.st === 'idle' || u.st === 'in' && !u.train || u.st === 'move').sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 5); const b = Sim.place(g, 0, mode.build, p.x, p.z, br); if (b) { snd('order'); if (!shift) setMode(null); if (!br.length) say('Chantier posé : il attend des fidèles.'); } else { snd('no'); say('Terrain trop pentu, trop bas ou occupé.'); } }
    return;
  }
  const u = uAt(px, py, touch ? 30 : 22, u => u.t === 0);
  if (u) { if (shift) sel.has(u) ? sel.delete(u) : sel.add(u); else { sel.clear(); sel.add(u); } selB = null; snd('sel'); return; }
  if (touch && sel.size) { command(px, py); return; }
  const b = bAt(p); if (!shift) sel.clear(); selB = b && b.t === 0 ? b : null;
}

/* ---------- Souris, clavier, tactile ---------- */
const cv = $('c'), ptr = new Map(); let drag = null, pinch = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (!running) return; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); mouse = { x: e.clientX, y: e.clientY, in: true }; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, b: e.button, touch: e.pointerType === 'touch', moved: false }; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), dist: cam.dist, yaw: cam.yaw }; drag = null; } });
cv.addEventListener('pointermove', e => {
  mouse = { x: e.clientX, y: e.clientY, in: true }; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()]; cam.dist = Sim.clamp(pinch.dist * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 12, 105); cam.yaw = pinch.yaw + Math.atan2(b.y - a.y, b.x - a.x) - pinch.a; return; }
  if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true; if (!drag.moved) return;
  const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
  if (drag.touch) pan(-dx * cam.dist / cv.clientHeight * 1.05, -dy * cam.dist / cv.clientHeight * 1.3); else if (drag.b) cam.yaw -= dx * 0.006;
  else if (!mode) { const s = $('box').style; $('box').hidden = false; s.left = Math.min(drag.x, e.clientX) + 'px'; s.top = Math.min(drag.y, e.clientY) + 'px'; s.width = Math.abs(e.clientX - drag.x) + 'px'; s.height = Math.abs(e.clientY - drag.y) + 'px'; }
});
const up = e => {
  ptr.delete(e.pointerId); if (pinch) { if (!ptr.size) pinch = null; return; } if (!drag) return; const d = drag; drag = null; $('box').hidden = true; if (e.type === 'pointercancel' || paused && !running) return;
  if (d.moved && !d.touch && d.b === 0 && !mode) { if (!e.shiftKey) sel.clear(); selB = null; const x0 = Math.min(d.x, e.clientX), x1 = Math.max(d.x, e.clientX), y0 = Math.min(d.y, e.clientY), y1 = Math.max(d.y, e.clientY); for (const u of g.units) if (u.t === 0 && !u.inB) { const s = V.toScreen(u.x, u.z, Sim.heightAt(g, u.x, u.z) + 0.4); if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) sel.add(u); } if (sel.size) snd('sel'); }
  else if (!d.moved || mode && d.b === 0 && !d.touch) { if (d.b === 2) mode ? setMode(null) : command(e.clientX, e.clientY); else if (d.b === 0) click(e.clientX, e.clientY, e.shiftKey, d.touch); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mouse.in = false; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (running) cam.dist = Sim.clamp(cam.dist * Math.exp(Sim.clamp(e.deltaY, -120, 120) * 0.0014), 12, 105); }, { passive: false });
function pan(r, f) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.tx = null; cam.x = wrap(cam.x + r * c + f * s); cam.z = wrap(cam.z - r * s + f * c); }
addEventListener('keydown', e => { if (!running || e.ctrlKey || e.metaKey) return; keys[e.code] = 1; const d = /^Digit(\d)$/.exec(e.code); if (/^(Arrow|Space|Digit)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (d) pickSpell(KEYS[(+d[1] + 9) % 10]); else if (e.code === 'Escape') { mode ? setMode(null) : sel.clear(); } else if (e.code === 'Space') selectKind('shaman'); else if (e.key.toLowerCase() === 'p') pause(); else if (e.key.toLowerCase() === 'f') pickSpell('firestorm'); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { keys = {}; }); addEventListener('resize', () => V.resize());

/* ---------- Interface ---------- */
$('folk').innerHTML = [['shaman', 'Chamane'], ['brave', 'Fidèles'], ['warrior', 'Guerriers'], ['fire', 'Cracheurs'], ['preacher', 'Prêcheurs']].map(([k, n]) => `<button data-k="${k}" title="${k === 'shaman' ? 'Santé en %. Clic : sélectionner la chamane (Espace)' : 'Clic : les 10 plus proches. Double clic : tous'}">${ICON[k === 'fire' ? 'cracheur' : k]}<span>${n}</span><b>0</b></button>`).join('');
$('folk').querySelectorAll('button').forEach(b => { b.onclick = () => selectKind(b.dataset.k); b.ondblclick = () => selectKind(b.dataset.k, true); });
$('build').innerHTML = BK.map(k => `<button data-b="${k}" aria-label="${BUILD[k].nom}" title="${BUILD[k].nom} : ${BTIP[k]} (${BUILD[k].wood} bois)">${ICON[k]}<span class="n">${{ hut: 'Hutte', war: 'Camp', fire: 'Fosse', temple: 'Temple', tower: 'Tour' }[k]}</span></button>`).join('');
$('spells').innerHTML = KEYS.map((k, i) => `<button data-s="${k}" aria-label="${SPELL[k].nom}" title="${SPELL[k].nom} : ${TIP[k]}"><i class="f"></i><span class="k desk">${i < 9 ? i + 1 : i === 9 ? 0 : 'F'}</span>${ICON[k]}<span class="n"></span></button>`).join('');
$('build').querySelectorAll('button').forEach(b => b.onclick = () => setMode(mode && mode.build === b.dataset.b ? null : { build: b.dataset.b }));
$('spells').querySelectorAll('button').forEach(b => { b.onclick = () => pickSpell(b.dataset.s); b.oncontextmenu = e => { e.preventDefault(); const k = b.dataset.s, s = T().spells[k]; if (k === 'firestorm') return; s.on = !s.on; say(`${SPELL[k].nom} : recharge ${s.on ? 'activée' : 'arrêtée, le mana va aux autres sorts'}.`); bars(); }; });
function bars() {
  if (demo) return; const t = T();
  $('spells').querySelectorAll('button').forEach(b => { const k = b.dataset.s, s = t.spells[k], m = SPELL[k].max; b.classList.toggle('no', !s.n); b.classList.toggle('off', !s.on); b.classList.toggle('on', !!mode && mode.spell === k); b.querySelector('.f').style.transform = `scaleY(${s.n >= m ? 1 : SPELL[k].cost ? s.m / SPELL[k].cost : 0})`; const n = k === 'firestorm' ? `${s.n}` : `${s.n}/${m}`, q = b.querySelector('.n'); if (q.textContent !== n) q.textContent = n; });
  $('build').querySelectorAll('button').forEach(b => b.classList.toggle('on', !!mode && mode.build === b.dataset.b));
  $('folk').querySelectorAll('button').forEach(b => { const n = mine(b.dataset.k).length, q = b.querySelector('b'), x = b.dataset.k === 'shaman' ? (n ? Math.ceil(t.shaman.hp / KIND.shaman.hp * 100) : Math.max(0, Math.ceil(t.respawn)) + ' s') : n; if (q.textContent !== '' + x) q.textContent = x; b.dataset.zero = n ? 0 : 1; });
  $('stat').innerHTML = `<span title="Population et places de logement">Tribu <b>${t.pop || 0}</b>/${Sim.housing(g, 0)}</span><span title="Mana produit par seconde">Mana <b>+${t.income.toFixed(1)}</b></span>`;
  const cnt = k => g.buildings.filter(b => b.t === 0 && b.type === k && b.done >= 1).length, army = mine('warrior').length + mine('fire').length + mine('preacher').length;
  const H = [['Rallie des sauvages : sort Conversion, puis clique un groupe', 'Ce sont les petits champignons bruns près de ta base.', t.converted >= 3], ['Bâtis deux huttes', 'Les fidèles coupent le bois eux-mêmes. Plus de huttes, plus de naissances.', cnt('hut') >= 2], ['Bâtis un camp guerrier', 'Il transforme les fidèles en guerriers.', cnt('war') + cnt('fire') + cnt('temple') >= 1], ['Forme 5 combattants', 'Choisis « Fidèles » à gauche, puis clic droit sur le camp.', army >= 5], ['Anéantis les Amanites', 'Leur base est au bout des terres, vers le point rouge de la carte. En chemin, le totem offre des pluies de feu.', false]];
  while (hintN < 4 && H[hintN][2]) hintN++; const h = `${H[hintN][0]}<small>${H[hintN][1]}</small>`; if ($('hint').dataset.n !== '' + hintN) { $('hint').innerHTML = h; $('hint').dataset.n = hintN; $('hint').hidden = false; if (hintN === 4) setTimeout(() => { if (hintN === 4) $('hint').hidden = true; }, 15000); }
  if (msgT <= 0) { let m = ''; if (selB) { const b = selB; m = b.done < 1 ? `${BUILD[b.type].nom} : bois ${b.wood}/${b.need}, chantier ${Math.floor(b.done * 100)} %` : b.type === 'hut' ? `Hutte niveau ${b.lvl}, ${b.inside.length}/${Sim.HUTCAP[b.lvl]} habitants, naissance à ${Math.floor(b.breed * 100)} %` : BUILD[b.type].trains ? `${BUILD[b.type].nom} : ${b.inside.length} en file, formation ${Math.floor(b.train / BUILD[b.type].mana * 100)} %` : BUILD[b.type].nom; } else if (sel.size > 1) m = `${sel.size} unités sélectionnées`; $('msg').textContent = m; }
}
const mc = $('map').getContext('2d'), off = document.createElement('canvas'); off.width = off.height = 128; const oc = off.getContext('2d'), im = oc.createImageData(128, 128);
function minimap() {
  for (let i = 0; i < 16384; i++) { const h = g.H[i], k = i * 4; let c = h < -1 ? [22, 84, 110] : h < 0.05 ? [60, 160, 165] : h < 0.4 ? [240, 208, 140] : h < 4 ? [100 + h * 14, 160 + h * 8, 72] : [170, 150, 135]; if (g.S[i] > 0.4) c = [70, 50, 52]; if (g.L[i] > 0.1) c = [255, 110, 30]; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; }
  oc.putImageData(im, 0, 0); const s = 296 / 128; mc.save(); mc.clearRect(0, 0, 296, 296); mc.beginPath(); mc.arc(148, 148, 148, 0, 7); mc.clip(); mc.translate(148, 148); mc.rotate(cam.yaw); mc.scale(s, s); mc.imageSmoothingEnabled = false;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mc.drawImage(off, wd(0, -cam.x) + i * 128 - 0.5, wd(0, -cam.z) + j * 128 - 0.5);
  const dot = (p, c, r) => { mc.fillStyle = c; mc.beginPath(); mc.arc(wd(cam.x, p.x), wd(cam.z, p.z), r, 0, 7); mc.fill(); };
  for (const b of g.buildings) dot(b, b.t ? '#c01f14' : '#1d4fc0', 2.6); if (g.totem && g.totem.left) dot(g.totem, '#ffb52e', 3);
  for (const u of g.units) if (!u.inB) dot(u, ['#9cc3ff', '#ff9d93', '#fff6d8'][u.t], u.k === 'shaman' ? 2.4 : 1.1);
  mc.restore(); mc.strokeStyle = '#fff3df'; mc.lineWidth = 3; mc.strokeRect(128, 132, 40, 30);
}
$('map').addEventListener('pointerdown', e => { const r = $('map').getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * 128, y = ((e.clientY - r.top) / r.height - 0.5) * 128, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); V.focus(wrap(cam.x + x * c + y * s), wrap(cam.z - x * s + y * c)); });
function pause() { paused = !paused; $('pause').textContent = paused ? 'Reprendre' : 'Pause'; }
$('pause').onclick = pause; $('spd').onclick = () => { speed = speed % 3 + 1; $('spd').textContent = 'x' + speed; }; $('snd').onclick = () => { mute = !mute; $('snd').textContent = mute ? 'Muet' : 'Son'; };
$('menu').onclick = () => { $('intro').hidden = false; running = false; $('go').textContent = 'Reprendre la partie'; $('lv').querySelectorAll('button').forEach(b => b.dataset.now = ''); fresh = false; };
let fresh = true;
$('lv').innerHTML = ['Paisible', 'Normal', 'Féroce'].map((n, i) => `<button data-l="${i}" aria-pressed="${i === 1}">${n}</button>`).join('');
$('lv').querySelectorAll('button').forEach(b => b.onclick = () => { level = +b.dataset.l; fresh = true; $('go').textContent = demo ? 'Commencer' : 'Nouvelle partie'; $('lv').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); });
$('go').onclick = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) {} if (fresh) start(false); $('intro').hidden = true; running = true; if (paused) pause(); bars(); $('go').blur(); };
$('again').onclick = () => { start(false); running = true; };
function finish() { over = true; const t = T(), w = g.winner === 0, m = Math.floor(g.time / 60); $('et').textContent = w ? 'Victoire' : 'Défaite'; $('ep').textContent = `${w ? 'Les Amanites ont disparu de la planète.' : 'La tribu des Lactaires s’est éteinte.'} Partie de ${m} min ${Math.floor(g.time % 60)} s : ${t.kills} ennemis vaincus, ${t.lost} pertes, ${t.converted} ralliés, ${t.casts} sorts lancés.`; setTimeout(() => { $('end').hidden = false; running = false; }, 2600); }

/* ---------- Boucle ---------- */
const QUIET = { hit: 0, dust: 0, burn: 0 };
function frame(dt) {
  if (running) { const s = cam.dist * dt * 0.95; if (keys.KeyW || keys.ArrowUp) pan(0, -s); if (keys.KeyS || keys.ArrowDown) pan(0, s); if (keys.KeyA || keys.ArrowLeft) pan(-s, 0); if (keys.KeyD || keys.ArrowRight) pan(s, 0); if (keys.KeyQ) cam.yaw += dt * 1.6; if (keys.KeyE) cam.yaw -= dt * 1.6; }
  else if (demo) { cam.yaw += dt * 0.06; cam.tx = null; cam.x = wrap(cam.x + dt * 0.7); cam.z = wrap(cam.z + dt * 0.35); }
  if (demo || running && !paused) { for (let i = 0; i < (demo ? 1 : speed); i++) Sim.step(g, dt); if (demo && g.winner != null) start(true); }
  for (const e of g.fx) { V.fx(e); if (!demo && (e.x == null || dist(e, cam) < 40)) snd({ quake: 'quake', dust: '', convert: 'convert' }[e.t] ?? e.t); if (!demo && e.t === 'shamandead') say(e.tribe ? 'La chamane ennemie est tombée !' : 'Ta chamane est tombée. Elle renaît dans le rond de sorcières.', 6); if (!demo && e.t === 'totem') say(e.tribe ? 'Les Amanites ont reçu la pluie de feu.' : 'Le totem t’offre deux pluies de feu (touche F).', 7); }
  g.fx.length = 0; for (const u of sel) if (u.hp <= 0 || u.t !== 0) sel.delete(u); if (selB && selB.hp <= 0) selB = null;
  view.cursor = view.range = view.ghost = null; view.selB = selB; msgT -= dt;
  if (pin) { pin.t -= dt; if (pin.t <= 0) pin = null; else view.cursor = { x: pin.x, z: pin.z, r: pin.r * (0.5 + pin.t), col: pin.col }; }
  if (mode && !demo) { const p = mouse.in && V.pick(mouse.x, mouse.y), sh = T().shaman; if (mode.spell) { if (!T().spells[mode.spell].n) setMode(null); else { if (sh) view.range = { x: sh.x, z: sh.z, r: Sim.castRange(g, sh, mode.spell) }; if (p) view.cursor = { x: p.x, z: p.z, r: SPELL[mode.spell].r, col: sh && dist(sh, p) <= view.range.r ? '#8ff0dc' : '#ffcb4d' }; } } else if (p) { const ok = Sim.canPlace(g, mode.build, p.x, p.z); view.ghost = { type: mode.build, x: p.x, z: p.z, ok }; view.cursor = { x: p.x, z: p.z, r: BUILD[mode.build].r + 0.4, col: ok ? '#8dffb0' : '#ff6a5e' }; } }
  V.draw(g, dt, view); if ((uiT -= dt) <= 0) { uiT = 0.15; if (!demo) { bars(); minimap(); } } if (!demo && g.winner != null && !over) finish();
}
window.SPOREE = { frame, start, get cam() { return cam; }, manual: false, sel };
let ok3d = true; try { V.init(cv); start(true); } catch (e) { ok3d = false; $('go').hidden = true; $('lv').textContent = 'Ce navigateur n’affiche pas la 3D (WebGL 2). Essaie avec un navigateur récent, accélération matérielle activée.'; console.error(e); } let prev = performance.now();
requestAnimationFrame(function loop(t) { const dt = Math.min(0.05, Math.max(0.001, (t - prev) / 1000)); prev = t; if (ok3d && !window.SPOREE.manual) frame(dt); requestAnimationFrame(loop); });
}
