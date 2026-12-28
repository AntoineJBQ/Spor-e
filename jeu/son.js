/* Sporée : bruitages synthétisés et musique (fichiers de musique/, rendus par outils/musique.py).
   Principe des bruitages : une mêlée de cinquante unités doit s'entendre comme une mêlée, pas comme cinquante sons.
   Chaque son a un délai minimal, et ceux du combat partagent un budget commun. */
(function () {
'use strict';
let AC = null, out = null, opt = { snd: 2, mus: 2 }, last = {}, budget = 3, budT = 0;
const LV = [0, 0.4, 0.75, 1.15], VOICE = { shaman: [620, 930, 'sine'], brave: [540, 760, 'triangle'], warrior: [210, 170, 'square'], fire: [330, 250, 'triangle'], preacher: [392, 494, 'sine'], spy: [470, 330, 'triangle'] };
/* Délai minimal en secondes entre deux sons du même genre. */
const GAP = { shot: 3, sear: 4, clash: 0.34, thud: 0.45, charge: 0.7, stab: 0.5, die: 0.5, die_warrior: 0.5, die_fire: 0.5, die_preacher: 0.6, splash: 0.6, convert: 0.5, chant: 6, charged: 4, built: 0.6, fall: 0.5, boom: 0.3, reap: 0.5, launch: 0.6, alert: 4, order: 0.12, sel: 0.08, no: 0.3, quake: 0.6, swarm: 1.5 };
const COMBAT = new Set(['shot', 'sear', 'clash', 'thud', 'charge', 'stab', 'die', 'die_warrior', 'die_fire', 'die_preacher', 'splash']);
function start() { // au premier clic : les navigateurs refusent le son avant
  try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const c = AC.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 5; out = AC.createGain(); out.connect(c).connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); } catch (e) { /* pas de son */ } open = true; for (const k in blocked) delete blocked[k];
}
function play(kind, vol = 1) {
  if (vol < 0.06 || !AC || !LV[opt.snd]) return false; const now = AC.currentTime, vk = /^(yes|hey)_(.+)/.exec(kind), gap = vk ? (vk[1] === 'yes' ? 1.4 : 0.6) : GAP[kind] || 0.1, key = vk ? vk[1] : kind; if (last[key] != null && now - last[key] < gap * (0.85 + Math.random() * 0.4)) return false;
  if (COMBAT.has(kind)) { budget = Math.min(3, budget + (now - budT) * 2.5); budT = now; if (budget < 1) return false; budget--; vol *= 0.7 + 0.1 * budget; } // deux ou trois bruits de combat par seconde, pas plus
  last[key] = now; const V = vol * LV[opt.snd], q = 0.93 + Math.random() * 0.14;
  const tone = (f, f2, d, type, v, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + at + d); a.gain.setValueAtTime(0.0001, now + at); a.gain.linearRampToValueAtTime(v * V, now + at + 0.006); a.gain.exponentialRampToValueAtTime(0.0004, now + at + d); o.connect(a).connect(out); o.start(now + at); o.stop(now + at + d); };
  const noise = (d, f, v, type, f2, soft) => { const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (soft ? Math.sin(Math.PI * i / n) : 1 - i / n); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; l.type = type || 'lowpass'; l.frequency.setValueAtTime(f, now); if (f2) l.frequency.exponentialRampToValueAtTime(f2, now + d); a.gain.value = v * V; s.connect(l).connect(a).connect(out); s.start(); };
  if (vk) { const [a, b, w] = VOICE[vk[2]] || VOICE.brave, l = w === 'square' ? 0.014 : 0.034; if (vk[1] === 'yes') { tone(a * q, b * q, 0.09, w, l); tone(b * q, a * q * 1.05, 0.12, w, l, 0.1); } else tone(a * q, b * q, 0.13, w, l); return true; }
  const f = FX[kind]; if (f) f(tone, noise, q); return !!f;
}
const notes = (t, l, d, w, v, pas) => l.forEach((f, i) => t(f, f, d, w, v, i * pas));
const FX = {
  talk1: t => [150, 118, 172, 104].forEach((f, i) => t(f, f * 0.9, 0.09, 'sawtooth', 0.025, i * 0.1)), talk2: t => [330, 294, 330, 262].forEach((f, i) => t(f, f * 0.97, 0.16, 'sine', 0.045, i * 0.15)), talk3: t => [520, 640, 480, 720].forEach((f, i) => t(f, f * 1.12, 0.07, 'triangle', 0.03, i * 0.09)),
  shot: (t, n, q) => n(0.3, 260 * q, 0.07, 'lowpass', 620, 1), sear: (t, n, q) => { n(0.26, 520, 0.06, 'lowpass', 160, 1); t(120 * q, 62, 0.16, 'sine', 0.04); }, // cracheurs : un souffle sourd, sans sifflement
  clash: (t, n, q) => { t(1250 * q, 1020 * q, 0.07, 'triangle', 0.03); n(0.05, 1500, 0.06, 'bandpass'); }, thud: (t, n, q) => { n(0.08, 380, 0.1); t(140 * q, 78, 0.08, 'sine', 0.06); }, charge: (t, n) => { n(0.15, 560, 0.15); t(115, 48, 0.17, 'sine', 0.14); }, stab: (t, n) => { n(0.1, 1800, 0.07, 'bandpass'); t(700, 240, 0.16, 'triangle', 0.05); },
  chant: t => [[196, 0], [294, 0], [247, 0.6], [330, 0.6]].forEach(([f, at]) => t(f, f * 0.995, 0.9, 'sine', 0.022, at)), die: (t, n, q) => t(430 * q, 150, 0.18, 'triangle', 0.03), die_warrior: (t, n, q) => t(270 * q, 85, 0.22, 'triangle', 0.045), die_fire: (t, n, q) => t(340 * q, 110, 0.22, 'triangle', 0.035), die_preacher: t => t(440, 196, 0.45, 'sine', 0.05), die_shaman: t => { t(880, 110, 0.9, 'triangle', 0.1); t(660, 82, 0.9, 'sine', 0.08, 0.06); },
  won: t => notes(t, [494, 740], 0.28, 'sine', 0.05, 0.09), order: t => t(420, 620, 0.09, 'triangle', 0.045), sel: t => t(560, 700, 0.07, 'sine', 0.045), no: t => t(190, 130, 0.16, 'triangle', 0.06),
  blast: (t, n) => { n(0.35, 900, 0.3); t(300, 60, 0.3, 'sine', 0.22); }, bolt: (t, n) => { n(0.7, 3000, 0.4); t(90, 30, 0.6, 'sawtooth', 0.15); }, quake: (t, n) => n(1.6, 180, 0.8), boom: (t, n) => n(0.5, 480, 0.32), fall: (t, n) => n(0.7, 380, 0.3), splash: (t, n) => n(0.25, 1100, 0.08), wind: (t, n) => n(1.6, 480, 0.24, 'lowpass', 240, 1),
  convert: t => notes(t, [523, 659, 784], 0.3, 'sine', 0.05, 0.08), built: t => notes(t, [392, 523], 0.2, 'triangle', 0.06, 0.1), charged: t => t(880, 1175, 0.16, 'sine', 0.022), omen: t => { t(220, 880, 0.5, 'sawtooth', 0.04); t(110, 440, 0.6, 'triangle', 0.09); }, surrender: t => notes(t, [392, 494, 587, 784], 0.5, 'triangle', 0.09, 0.14), alert: t => { t(330, 330, 0.18, 'triangle', 0.09); t(262, 262, 0.25, 'triangle', 0.09, 0.2); },
  swarm: t => t(170, 210, 0.9, 'sawtooth', 0.03), teleport: t => t(300, 1500, 0.45, 'sine', 0.08), hypno: t => notes(t, [440, 466, 440, 415], 0.3, 'sine', 0.07, 0.12), ghost: t => t(700, 180, 0.7, 'sine', 0.05), shield: t => t(260, 780, 0.4, 'triangle', 0.07), invis: t => t(900, 300, 0.5, 'sine', 0.05), rage: t => t(110, 220, 0.5, 'sawtooth', 0.07), angel: (t, n) => { t(80, 55, 1.6, 'sawtooth', 0.1); n(1.2, 300, 0.25); },
  arma: (t, n) => { n(2.2, 160, 0.8); [98, 131, 165].forEach((f, i) => t(f, f, 1.6, 'sawtooth', 0.06, i * 0.15)); }, reap: t => t(520, 90, 0.25, 'triangle', 0.07), launch: t => notes(t, [330, 494], 0.25, 'triangle', 0.07, 0.12), totem: t => notes(t, [330, 440, 554, 659], 0.5, 'triangle', 0.08, 0.12)
};
/* ---- Musique : un morceau d'ambiance selon la planète, un autre pendant les combats, en fondu. Durée musicale en secondes ; après une ambiance, un silence. */
const DUR = { menu: 73.33, clairiere: 120, dunes: 112.34, eaux: 117, combat: 60 }, PLANET = { prairie: 'clairiere', automne: 'clairiere', desert: 'dunes', volcan: 'dunes', neige: 'eaux', tropique: 'eaux', crepuscule: 'eaux' }, VOL = { menu: 0.5, combat: 0.5 };
let open = false, cur = null, live = [], heat = 0, fight = false, calmT = 0, wait = 0, again = false, turn = 0, lastT = 0, world = ''; const blocked = {}, seen = {};
function launch(k, at) { const e = new Audio('musique/' + k + '.mp3'); e.preload = 'auto'; e.volume = 0; const o = { k, e, v: again ? 1 : 0, on: true }; again = false; if (at) { try { e.currentTime = at; } catch (x) { /* reprise au début */ } } e.onerror = () => { blocked[k] = 1e9; drop(o); }; live.push(o); const p = e.play(); if (p) p.catch(x => { blocked[k] = performance.now() + (x && x.name === 'NotAllowedError' ? 1500 : 1e9); drop(o); }); return cur = o; }
function drop(o) { live = live.filter(q => q !== o); if (cur === o) cur = null; o.e.onerror = null; o.e.pause(); }
function tick(S) { // S : { bio, menu, paused }
  const now = performance.now(), dt = Math.min(0.5, (now - lastT) / 1000); lastT = now; const mute = !LV[opt.mus] || document.hidden; heat = Math.max(0, heat - dt * 1.2);
  if (!fight && heat > 7) { fight = true; calmT = 0; } else if (fight) { calmT = heat < 1.5 ? calmT + dt : 0; if (calmT > 9 || S.menu) { fight = false; heat = 0; } }
  if (S.world !== world) { world = S.world; turn = 0; wait = 0; heat = 0; fight = false; for (const k in seen) delete seen[k]; }
  if (open && !mute) {
    const home = PLANET[S.bio] || 'clairiere', other = home === 'eaux' ? 'clairiere' : 'eaux', want = S.menu ? 'menu' : fight ? 'combat' : turn % 3 === 2 ? other : home; if (wait > 0) wait -= dt;
    if (cur && cur.k === want && cur.e.currentTime >= DUR[want] - 0.02) { cur.on = false; cur.end = true; cur = null; delete seen[want]; again = want === 'combat';  if (want !== 'combat') { turn++; wait = S.menu ? 6 : 22; } } // la résonance finit seule
    else if (cur && cur.k !== want) { seen[cur.k] = cur.e.currentTime; cur.on = false; cur = null; if (want === 'combat') wait = 0; }
    if (!cur && (wait <= 0 || want === 'combat') && !(blocked[want] > now)) launch(want, want === 'combat' ? 0 : seen[want] || 0);
  }
  for (const o of [...live]) { const goal = mute ? 0 : (VOL[o.k] || 0.42) * LV[opt.mus] * (S.paused ? 0.45 : 1) * (o.on || o.end ? 1 : 0), sp = (o.k === 'combat' ? 0.9 : 0.35) * dt; o.v += Math.max(-sp, Math.min(sp, goal - o.v)); if (o.end && !o.on && o.v < goal) o.v = goal; o.e.volume = Math.max(0, Math.min(1, o.v)); if (mute && o.v <= 0.001) { if (!o.e.paused) o.e.pause(); } else if (!mute && o === cur && o.e.paused && !o.e.ended) { const p = o.e.play(); if (p) p.catch(() => {}); } if (o !== cur && (o.v <= 0.001 && !o.end || o.e.ended || o.end && o.e.paused)) drop(o); }
}
window.Son = { start, play, tick, use(o) { opt = o; }, fight(v) { heat = Math.min(16, heat + v); }, stop(k) { delete last[k]; }, FX, GAP, get state() { return { cur: cur && cur.k, heat, fight, wait, live: live.map(o => [o.k, +o.v.toFixed(2), +o.e.currentTime.toFixed(1)]) }; } };
})();
