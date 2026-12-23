/* Sporée : menus, commandes, interface, son. */
{
'use strict';
const $ = id => document.getElementById(id), { SPELL, BUILD, KIND, VEH, HUT, MAPS, PLAN, UNLOCK, ALLS, LEARN, RARE, ORDER, ALLB, WILD, dist, wd, wrap } = Sim, V = View, cam = V.cam;
const NAMES = ['Lactaires', 'Amanites', 'Girolles', 'Cortinaires', 'Bolets', 'Morilles', 'Coprins', 'Mycènes'], LK = V.LOOK, nameOf = w => NAMES[LK.sty[w]], tribe = i => nameOf(g.tribes[i].who), rn = t => NAMES.reduce((q, n, i) => q.replaceAll(n, '§' + i + '§'), t).replace(/§(\d)§/g, (_, i) => nameOf(+i)),
  HUES = [['Bleu', '#3f7de8'], ['Rouge', '#e23b2e'], ['Jaune', '#f2b632'], ['Violet', '#9a5be0'], ['Vert', '#3fae5a'], ['Rose', '#f26fae'], ['Turquoise', '#25b9b4'], ['Ivoire', '#f1e8d8'], ['Corail', '#ff8f6b'], ['Citron vert', '#b4d93a'], ['Olive', '#8a9440'], ['Chocolat', '#8a5236'], ['Nuit', '#33458f'], ['Ardoise', '#5e6b78']],
  FEET = [['Naturel', ''], ['Clair', '#fffaf0'], ['Doré', '#eeb94f'], ['Rosé', '#f2b3ad'], ['Vert d’eau', '#a9dcc8'], ['Bois', '#a5764b'], ['Sombre', '#4c3b45']],
  CROWN = [['Aucune', ''], ['Couronne', 'crownGold'], ['Feuillage', 'crownLeaf'], ['Cornes', 'crownHorn'], ['Lanterne', 'crownFire'], ['Plumes', 'crownFeather']],
  KINDS = ['Chapeau creux marqué de cercles, comme un lactaire', 'Chapeau rond à verrues, anneau et volve', 'Chapeau en entonnoir au bord ondulé', 'Chapeau pointu, voile clair dessous', 'Gros coussin à pores jaunes, pied trapu', 'Chapeau alvéolé en ruche', 'Haute cloche à mèches, bord noir d’encre', 'Fine cloche striée, gouttes luisantes'], BKEY = { hut: 'T', tower: 'Y', war: 'U', fire: 'I', temple: 'G', spy: 'J', port: 'K', hangar: 'L' }, GKEY = [['KeyZ', 'W'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V']],
  MOOD = ['', 'agressives, elles frappent tôt et souvent', 'nombreuses, elles convertissent tes troupes', 'magiciennes, elles envoient espions et ballons'], LEVELS = ['Paisible', 'Normal', 'Féroce'];
const S = d => `<svg viewBox="0 0 32 32" fill="none" stroke="#fff3df" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CAPS = [c => `<path d="M3 11c3-3 7-3 9-1 2 2 6 2 8 0 2-2 6-2 9 1 0 5-5 8-13 8S3 16 3 11z" fill="${c}" stroke="none"/><path d="M7 14c5 3 13 3 18 0" stroke="#fff" stroke-opacity=".6" stroke-width="1.600"/>`,
  c => `<path d="M4 18C4 9 10 5 16 5s12 4 12 13z" fill="${c}" stroke="none"/><g fill="#fff" stroke="none"><circle cx="11" cy="12" r="1.900"/><circle cx="19" cy="9" r="1.700"/><circle cx="22" cy="14.500" r="1.900"/><circle cx="15" cy="15" r="1.300"/></g><path d="M11.500 21h9" stroke="#fff" stroke-width="2"/>`,
  c => `<path d="M3 7c3-3 5 0 8-1s5-1 8 0 6-2 10 1c-3 7-8 9-9 14h-8C11 16 6 14 3 7z" fill="${c}" stroke="none"/><path d="M13 12l1 8M19 12l-1 8" stroke="#3b2620" stroke-opacity=".35" stroke-width="1.500"/>`,
  c => `<path d="M16 2c2 5 7 10 12 16H4C9 12 14 7 16 2z" fill="${c}" stroke="none"/><path d="M8 18l5 4M24 18l-5 4M16 18v4" stroke="#f3e9ff" stroke-width="1.300"/>`,
  c => `<path d="M3 16C3 8 9 5 16 5s13 3 13 11z" fill="${c}" stroke="none"/><path d="M5 16h22c-1 4-5 4-11 4S6 20 5 16z" fill="#e9c94f" stroke="none"/>`,
  c => `<path d="M16 2c6 0 9 6 9 11s-4 7-9 7-9-2-9-7 3-11 9-11z" fill="${c}" stroke="none"/><g fill="#3b2620" stroke="none"><circle cx="13" cy="7" r="1.700"/><circle cx="19" cy="8" r="1.700"/><circle cx="11" cy="12" r="1.800"/><circle cx="16" cy="12" r="1.900"/><circle cx="21" cy="13" r="1.700"/><circle cx="13.500" cy="16.500" r="1.600"/><circle cx="18.500" cy="17" r="1.600"/></g>`,
  c => `<path d="M16 1c5 0 8 7 9 18H7C8 8 11 1 16 1z" fill="${c}" stroke="none"/><path d="M7 19h18" stroke="#221a26" stroke-width="2.400"/><path d="M12 8l-1 3M19 7l1 3M11 13l-1 3M16 11v3M21 13l1 3" stroke="#fff" stroke-width="1.500"/>`,
  c => `<path d="M16 4c4 0 5 4 7 8s5 6 6 7H3c1-1 4-3 6-7s3-8 7-8z" fill="${c}" stroke="none"/><path d="M14 7l-5 11M16 6v12M18 7l5 11" stroke="#eafff8" stroke-width="1.200"/><g fill="#8ff0dc" stroke="none"><circle cx="6" cy="21.500" r="1.300"/><circle cx="26" cy="21.500" r="1.300"/></g>`];
const shroomOf = (st, col, x = '') => S(`<path d="M13 17v10h6V17" fill="#f3e3c3" stroke="none"/>${CAPS[st](col)}${x}`), shroom = (col, x) => shroomOf(LK.sty[0], col, x);
const ICON = {
  blast: S('<circle cx="16" cy="16" r="4"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3"/>'), convert: S('<path d="M16 27S4 20 4 12a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 15-12 15z" fill="#ff8fb4" stroke="none"/>'),
  lightning: S('<path d="M19 2L7 18h8l-3 12 13-17h-8z" fill="#ffe27a" stroke="none"/>'), bridge: S('<path d="M2 20c5-9 23-9 28 0"/><path d="M2 27h28" stroke="#5fc3c9"/><path d="M9 16v7M16 14v9M23 16v7"/>'),
  tornado: S('<path d="M4 6h24M7 12h18M11 18h11M13 24h6M16 29h1"/>'), swamp: S('<path d="M3 24c4-3 8 3 13 0s8 3 13 0" stroke="#a9c04a"/><circle cx="10" cy="14" r="3" stroke="#a9c04a"/><circle cx="20" cy="9" r="4" stroke="#c58ad6"/>'),
  flatten: S('<path d="M3 24h26M16 4v12M11 12l5 5 5-5"/>'), quake: S('<path d="M2 14h9l3 6 3-9 3 7 2-4h8"/><path d="M12 28l4-4 3 4"/>'), erosion: S('<path d="M3 12c5 0 7-5 13-5s8 5 13 5"/><path d="M8 17v6M16 15v11M24 17v6" stroke="#5fc3c9"/>'),
  volcano: S('<path d="M3 28l9-15h8l9 15z" fill="#8d6a60" stroke="none"/><path d="M12 13c0 6 2 8 4 8s4-2 4-8z" fill="#ff7a1a" stroke="none"/><path d="M16 9V3M10 8L7 4M22 8l3-4" stroke="#ffb52e"/>'), firestorm: S('<path d="M8 4l-3 9M17 2l-3 9M26 5l-3 9" stroke="#ffb52e"/><circle cx="5" cy="18" r="3" fill="#ff7a1a" stroke="none"/><circle cx="14" cy="17" r="4" fill="#ff7a1a" stroke="none"/><circle cx="22" cy="20" r="3" fill="#ff7a1a" stroke="none"/><path d="M3 28h26"/>'),
  war: S('<path d="M6 26L24 6M8 6l18 20"/><path d="M4 22l6 6M28 22l-6 6"/>'), fire: S('<path d="M16 3c2 7 9 9 9 16a9 9 0 0 1-18 0c0-4 3-5 4-9 3 2 5 0 5-7z" fill="#ff7a1a" stroke="none"/><path d="M16 27a4 4 0 0 0 4-4c0-3-3-4-4-7-1 3-4 4-4 7a4 4 0 0 0 4 4z" fill="#ffe27a" stroke="none"/>'), temple: S('<path d="M4 12L16 4l12 8z" fill="#3f7de8" stroke="none"/><path d="M8 14v11M16 14v11M24 14v11M4 27h24"/>'), tower: S('<path d="M9 5v5h14V5M12 10l-2 18h12l-2-18M16 5v5"/>'),
};
ICON.warrior = ICON.war; ICON.cracheur = ICON.fire; ICON.preacher = S('<circle cx="16" cy="9" r="5"/><path d="M8 28c0-9 4-12 8-12s8 3 8 12z" fill="#fff3df" stroke="none"/><ellipse cx="16" cy="3" rx="6" ry="1.500" stroke="#f2c84b"/>');
Object.assign(ICON, {
  swarm: S('<g fill="#ffcb4d" stroke="none"><circle cx="8" cy="10" r="2.500"/><circle cx="18" cy="6" r="2"/><circle cx="25" cy="13" r="2.500"/><circle cx="14" cy="16" r="3"/><circle cx="23" cy="23" r="2"/><circle cx="9" cy="24" r="2.500"/></g>'),
  invis: S('<path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16z" stroke-dasharray="4 4"/><circle cx="16" cy="16" r="3"/>'),
  shield: S('<path d="M16 3l11 4v8c0 8-6 12-11 14C11 27 5 23 5 15V7z" stroke="#8fdcff"/><path d="M11 15l4 4 7-8" stroke="#8fdcff"/>'),
  hypno: S('<path d="M16 16a2 2 0 0 1 2 2 4 4 0 0 1-7-1 6 6 0 0 1 11-3 9 9 0 0 1-9 12A11 11 0 0 1 5 13 13 13 0 0 1 28 12" stroke="#d58aff"/>'),
  ghost: S('<path d="M7 28V14a9 9 0 0 1 18 0v14l-4-3-5 3-5-3z" fill="#dfe6ff" stroke="none"/><circle cx="13" cy="14" r="1.500" fill="#231226" stroke="#231226"/><circle cx="20" cy="14" r="1.500" fill="#231226" stroke="#231226"/>'),
  teleport: S('<ellipse cx="16" cy="25" rx="11" ry="4" stroke="#8ff0dc"/><path d="M16 21V4M10 10l6-6 6 6"/>'),
  rage: S('<path d="M6 13l6 3M26 13l-6 3M10 25c3-4 9-4 12 0" stroke="#ff6a5e"/><circle cx="11" cy="19" r="1.500" stroke="#ff6a5e"/><circle cx="21" cy="19" r="1.500" stroke="#ff6a5e"/><path d="M8 5l3 4M24 5l-3 4M16 3v5" stroke="#ff9a3c"/>'),
  angel: S('<path d="M16 9c-6-6-12-4-13 3 4 0 8 2 11 8M16 9c6-6 12-4 13 3-4 0-8 2-11 8"/><path d="M16 9v19M12 28h8" stroke="#ff6a5e"/>'),
  arma: S('<circle cx="16" cy="16" r="12" stroke="#ff6a5e"/><path d="M9 23L23 9M9 9l14 14"/>'),
  spy: S('<path d="M4 14c4-3 8-3 12 0 4-3 8-3 12 0-1 6-3 8-6 8s-4-3-6-3-3 3-6 3-5-2-6-8z" fill="#9a5be0" stroke="none"/><circle cx="10" cy="16" r="1.800" fill="#fff3df" stroke="none"/><circle cx="22" cy="16" r="1.800" fill="#fff3df" stroke="none"/>'),
  port: S('<path d="M4 21h24l-4 7H8z" fill="#a9743f" stroke="none"/><path d="M15 18V4l10 12H15z" fill="#fff3df" stroke="none"/>'),
  hangar: S('<circle cx="16" cy="12" r="9" fill="#ff8a5e" stroke="none"/><path d="M11 20l2 5M21 20l-2 5M12 25h8v4h-8z"/>'),
  army: S('<path d="M8 28V4M8 5h16l-4 5 4 5H8" fill="#ff6a5e"/>')
});
function icons() { // icônes à l'image de la tribu choisie
  const c = LK.col[0]; ICON.brave = shroom(c); ICON.hut = shroom(c, '<path d="M14.500 27v-5h3v5" fill="#3b2620" stroke="none"/>'); ICON.shaman = shroom(c, '<path d="M24 27V10" stroke="#c89a63"/><circle cx="24" cy="9" r="2.600" fill="#8ff0dc" stroke="none"/>'); ICON.temple = S(`<path d="M4 12L16 4l12 8z" fill="${c}" stroke="none"/><path d="M8 14v11M16 14v11M24 14v11M4 27h24"/>`);
}
function wear() { // le joueur choisit son espèce et sa couleur ; la rivale qui les portait prend les nôtres
  const a = opt.sty || 0, mineC = (HUES[opt.hue] || HUES[0])[1], rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (x, y) => Math.hypot(...rgbOf(x).map((v, i) => v - rgbOf(y)[i]));
  for (let w = 0; w < 4; w++) { LK.sty[w] = w ? w === a ? 0 : w : a; LK.col[w] = w ? HUES[w][1] : mineC; } const spare = [HUES[0][1], HUES[4][1], HUES[7][1]];
  for (let w = 1; w < 4; w++) if (far(LK.col[w], mineC) < 78) LK.col[w] = spare.find(c => far(c, mineC) > 110 && !LK.col.includes(c)); // jamais deux tribus de couleurs voisines
  LK.stem = (FEET[opt.foot || 0] || FEET[0])[1] || null; LK.crown = (CROWN[opt.crown || 0] || CROWN[0])[1] || null; for (const k in thumbs) delete thumbs[k]; icons(); V.dress();
}
const TIP = { blast: 'projette les ennemis au loin', convert: 'rallie les sauvages à ta tribu', lightning: 'frappe un point et tue presque tout', swarm: 'un nuage d’insectes pique et disperse l’ennemi', invis: 'cache tes unités jusqu’à ce qu’elles attaquent', shield: 'protège tes unités, surtout contre la magie', bridge: 'fait surgir un passage depuis la chamane', tornado: 'emporte unités et bâtiments', swamp: 'piège mortel, même pour les tiens', flatten: 'nivelle le sol à la hauteur visée', quake: 'fend le sol, les bâtiments s’effondrent', hypno: 'retourne sept ennemis pendant 28 secondes', ghost: 'six leurres qui attirent les coups', teleport: 'emmène la chamane et ses voisins très loin', rage: 'double les dégâts de tes combattants', erosion: 'fait sombrer un pan de terre dans la mer', firestorm: 'fait tomber une pluie de météores', angel: 'une créature ailée fauche les ennemis un à un', volcano: 'dresse un cratère, la lave suit la pente', arma: 'convoque toutes les tribus pour un combat à mort' };
const BTIP = { hut: 'fait naître des fidèles et s’agrandit deux fois', war: 'forme des guerriers, solides au corps à corps', fire: 'forme des cracheurs de feu, qui tirent de loin', temple: 'forme des prêcheurs : ils arrêtent et convertissent guerriers et fidèles à distance', tower: 'un cracheur et la chamane y portent plus loin, et elle étend ton territoire', spy: 'forme des espions déguisés, qui sabotent les bâtiments', port: 'fabrique des barques de cinq places, près de l’eau', hangar: 'fabrique des ballons de trois places' };
const BSHORT = { hut: 'Hutte', war: 'Camp', fire: 'Fosse', temple: 'Temple', tower: 'Tour', spy: 'Repaire', port: 'Port', hangar: 'Ballons' };

/* ---------- Réglages et progression (dans ce navigateur) ---------- */
const store = { get(k, d) { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const opt = store.get('sporee-options', { snd: true, mus: true, hd: true, guide: true, tips: true, level: 1, sty: 0, hue: 0, foot: 0, crown: 0, skeys: {} }), prog = store.get('sporee-campagne', { won: {} }), LAST = MAPS.length - 1;
if (prog.v !== 2) { prog.won = Object.fromEntries(Object.entries(prog.won).map(([k, v]) => [ORDER.indexOf(+k), v])); prog.v = 2; store.set('sporee-campagne', prog); } // la campagne est passée de 8 à 14 planètes
const nextMap = () => { let m = 0; while (m < LAST && prog.won[m] != null) m++; return m; };
const unlocked = i => i === 0 || prog.won[i - 1] != null || prog.won[i] != null;

let g, setup = { camp: true, map: 0, who: [1] }, saveT = 20, saved = null, groups = [[], [], [], []], lastG = { t: 0 }, running = false, paused = false, speed = 1, sel = new Set(), selB = null, selV = null, mode = null, rot = 0, mouse = { x: 0, y: 0, in: false }, msgT = 0, over = false, demo = true, keys = {}, uiT = 0, hintN = 0, hintT = 0, ping = null, lastClick = { t: 0 };
const view = { sel, cursor: null, range: null, ghost: null, selB: null, selV: null, me: null };

/* ---------- Son et musique synthétisés ---------- */
let AC = null, last = {};
function snd(kind) {
  if (!AC || !opt.snd) return; const now = AC.currentTime; if (last[kind] && now - last[kind] < 0.07) return; last[kind] = now;
  const tone = (f, f2, d, type, vol, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + at + d); a.gain.setValueAtTime(vol, now + at); a.gain.exponentialRampToValueAtTime(0.0008, now + at + d); o.connect(a).connect(AC.destination); o.start(now + at); o.stop(now + at + d); };
  const noise = (d, f, vol) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; a.gain.value = vol; s.connect(l).connect(a).connect(AC.destination); s.start(); };
  ({ order: () => tone(420, 620, 0.09, 'triangle', 0.07), sel: () => tone(560, 700, 0.07, 'sine', 0.07), no: () => tone(190, 120, 0.18, 'square', 0.04), hit: () => noise(0.06, 1800, 0.05), blast: () => { noise(0.35, 900, 0.35); tone(300, 60, 0.3, 'sine', 0.25); }, bolt: () => { noise(0.7, 3500, 0.5); tone(90, 30, 0.6, 'sawtooth', 0.2); }, quake: () => { noise(1.6, 180, 0.9); }, boom: () => { noise(0.5, 500, 0.4); }, convert: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.09, i * 0.08)), built: () => [392, 523].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.1, i * 0.1)), charged: () => tone(880, 1320, 0.15, 'sine', 0.04), fall: () => noise(0.7, 400, 0.4), die: () => tone(500, 140, 0.2, 'triangle', 0.05), splash: () => noise(0.25, 1200, 0.12), wind: () => noise(1.5, 500, 0.3), omen: () => { tone(220, 880, 0.5, 'sawtooth', 0.05); tone(110, 440, 0.6, 'triangle', 0.09); }, surrender: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.1, i * 0.14)), alert: () => { tone(330, 330, 0.18, 'square', 0.05); tone(262, 262, 0.25, 'square', 0.05, 0.2); }, swarm: () => tone(170, 210, 0.9, 'sawtooth', 0.04), teleport: () => tone(300, 1500, 0.45, 'sine', 0.09), hypno: () => [440, 466, 440, 415].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.08, i * 0.12)), ghost: () => tone(700, 180, 0.7, 'sine', 0.06), shield: () => tone(260, 780, 0.4, 'triangle', 0.08), invis: () => tone(900, 300, 0.5, 'sine', 0.06), rage: () => tone(110, 220, 0.5, 'sawtooth', 0.09), angel: () => { tone(80, 55, 1.6, 'sawtooth', 0.12); noise(1.2, 300, 0.3); }, arma: () => { noise(2.2, 160, 0.9); [98, 131, 165].forEach((f, i) => tone(f, f, 1.6, 'sawtooth', 0.07, i * 0.15)); }, reap: () => tone(620, 90, 0.25, 'sawtooth', 0.08), launch: () => [330, 494].forEach((f, i) => tone(f, f, 0.25, 'triangle', 0.1, i * 0.12)), totem: () => [330, 440, 554, 659].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.1, i * 0.12)) }[kind] || (() => {}))();
}
let beat = 0, nextB = 0;
function music() { // petit motif de kalimba et de tambour, plus dense quand on se bat
  if (!AC || !opt.mus || document.hidden) { nextB = 0; return; } const now = AC.currentTime; if (nextB < now) nextB = now + 0.05;
  while (nextB < now + 0.25) {
    const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3], war = !demo && g && g.time - g.alertT < 12, at = nextB, pl = (f, d, v, type) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(v, at + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(a).connect(AC.destination); o.start(at); o.stop(at + d); if (type === 'sine' && f < 120) o.frequency.exponentialRampToValueAtTime(45, at + d); };
    if (beat % 8 === 0 || war && beat % 2 === 0) pl(95, 0.28, war ? 0.13 : 0.08, 'sine'); if (beat % 16 === 10) pl(110, 0.2, 0.05, 'sine');
    if (Math.random() < (beat % 2 ? 0.18 : 0.42)) pl(scale[(beat * 3 + Math.floor(Math.random() * 3)) % 7], 0.9, 0.028, 'triangle'); if (beat % 32 === 0) pl(110, 4.5, 0.03, 'triangle'); beat++; nextB += 0.25;
  }
}
setInterval(music, 90);
function say(t, s = 4) { $('msg').textContent = t; msgT = s; }

/* ---------- Partie ---------- */
function launch(isDemo) {
  demo = isDemo; const m = setup.map, camp = setup.camp;
  const who = camp || isDemo ? MAPS[m].foes : setup.who.slice(0, MAPS[m].starts.length - 1);
  g = Sim.newGame({ map: m, level: opt.level, who, demo: isDemo, spells: camp && !isDemo ? Sim.known(m, 's') : LEARN, builds: camp && !isDemo ? Sim.known(m, 'b') : ALLB, learn: camp && !isDemo ? m : -1, ease: camp ? [1, 0.6, 0.3][m] || 0 : 0, seed: camp || isDemo ? 0 : 1 + Math.floor(Math.random() * 1e6) });
  g.camp = camp; begin(isDemo);
}
function begin(isDemo) {
  sel.clear(); selB = selV = null; mode = null; over = false; hintN = 0; hintT = 0; ping = null; msgT = 0; saveT = 20; tuning = false; $('mana').hidden = true; groups = g.groups || (g.groups = [[], [], [], []]); $('msg').textContent = ''; paused = false; $('pause').textContent = 'Pause'; V.clear(); view.me = isDemo ? null : 0; V.offset = isDemo ? 0.2 : 0;
  const b = g.tribes[0].base; cam.x = b.x; cam.z = b.z + (isDemo ? 8 : 3); cam.yaw = 0; cam.want = 0; cam.dist = isDemo ? 66 : 34; cam.tx = null; $('hud').hidden = isDemo; window.SPOREE.g = g;
  if (!isDemo) { if (T().shaman) sel.add(T().shaman); makeBars(); running = true; $('ui').hidden = true; $('hud').classList.remove('back'); showHint(true); bars(); } else running = false;
}
/* Sauvegarde automatique : une partie, dans ce navigateur */
const SK = 'sporee-partie';
function saveGame() { if (demo || over || g.winner != null) return; try { localStorage.setItem(SK, JSON.stringify({ n2: 1, map: setup.map, camp: setup.camp, who: setup.who, level: g.level, time: Math.floor(g.time), g: Sim.save(g) })); saved = null; } catch (e) { console.warn('Sauvegarde impossible', e); } }
function peek() { if (saved) return saved; try { const d = JSON.parse(localStorage.getItem(SK)); if (d && d.g && !d.n2) d.map = ORDER.indexOf(d.map); return saved = d && d.g ? d : null; } catch (e) { return null; } }
function dropSave() { saved = null; try { localStorage.removeItem(SK); } catch (e) {} }
function resumeSave() { const d = peek(); if (!d) return; try { const q = Sim.load(d.g); q.map = setup.map = d.map; setup.camp = d.camp; setup.who = d.who; demo = false; g = q; begin(false); say('Partie reprise.'); } catch (e) { console.error(e); dropSave(); launch(true); show('home'); } }
const T = () => g.tribes[0], mine = k => g.units.filter(u => u.t === 0 && u.k === k && u.hp > 0 && !u.ghost);
const FIGHT = ['warrior', 'fire', 'preacher'];
const idle = k => g.units.filter(u => u.t === 0 && u.hp > 0 && !u.ghost && !u.inB && u.st === 'idle' && !u.tgt && (k === 'army' ? FIGHT.includes(u.k) : u.k === k)), housed = () => g.units.filter(u => u.t === 0 && u.st === 'in' && u.inB && u.inB.type === 'hut');
function pickList(l, what) { sel.clear(); l.forEach(u => sel.add(u)); selB = selV = null; if (l.length) { snd('sel'); say(`${l.length} ${what}`, 3); } else { snd('no'); say(`Aucun : ${what}.`, 3); } }
function selectIdle(k) { pickList(idle(k), k === 'army' ? 'combattants inactifs' : `${KIND[k].nom.toLowerCase()}s inactifs`); }
function takeOut(n) { // sort des habitants en laissant au moins une personne par hutte
  const l = [], h = g.buildings.filter(b => b.t === 0 && b.type === 'hut' && b.inside.length); while (l.length < n) { h.sort((a, b) => b.inside.length - a.inside.length || dist(a, cam) - dist(b, cam)); const b = h[0]; if (!b || b.inside.length < 2) break; const u = b.inside[b.inside.length - 1]; Sim.leave(u); u.st = 'idle'; u.o = null; u.idle = 0; u.stay = 40; l.push(u); }
  if (!l.length) { snd('no'); return say(h.length ? 'Il ne reste qu’un habitant par hutte.' : 'Les huttes sont vides.'); } pickList(l, 'habitants sortis, prêts à recevoir un ordre');
}
function group(i, assign) {
  if (assign) { groups[i] = g.groups[i] = [...sel]; snd('order'); say(sel.size ? `Groupe ${GKEY[i][1]} : ${sel.size} unités.` : `Groupe ${GKEY[i][1]} vidé.`); return bars(); }
  const l = groups[i].filter(u => u.hp > 0 && u.t === 0 && u.st !== 'ride'), now = performance.now(); if (!l.length) return say(`Groupe ${GKEY[i][1]} vide. Maj + ${GKEY[i][1]} y range ta sélection.`); if (lastG.i === i && now - lastG.t < 400) V.focus(l[0].x, l[0].z); lastG = { i, t: now }; pickList(l, `unités, groupe ${GKEY[i][1]}`);
}

/* ---------- Menus ---------- */
function openPlan() { if (demo || over) return; running = false; keys = {}; showHint(true); show('plan'); }
function drawPlan() { // la planète vue du ciel : relief ombré, chemins, noms et lieux
  const c = $('big'); if (!c) return; const x = c.getContext('2d'), N = g.N, p = palette(g.biome); let a = N, b = N, d = 0, e = 0; for (let i = 0; i < N * N; i++) if (g.H[i] > 0.05) { const X = i % N, Z = Math.floor(i / N); a = Math.min(a, X); d = Math.max(d, X); b = Math.min(b, Z); e = Math.max(e, Z); }
  const w = Math.max(d - a, e - b) + 14, ox = (a + d) / 2 - w / 2, oz = (b + e) / 2 - w / 2, k = 1240 / w, o = document.createElement('canvas'); o.width = o.height = N; const q = o.getContext('2d'), im = q.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const h = g.H[i], sh = (h - g.H[(i + N + 1) % (N * N)]) * 34; let v = h < -1 ? p[7] : h < 0.05 ? p[6] : h < 0.4 ? p[1] : h < 2.2 ? p[2] : h < 4 ? p[3] : p[4]; if (h > 0.05) { v = v.map(n => n + sh); if (!g.walk[i]) v = p[5].map(n => n * 0.5 + sh * 0.5); else if (g.road && g.road[i] > 110) v = [236, 208, 156]; } im.data.set([v[0], v[1], v[2], 255], i * 4); }
  q.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(o, -ox * k, -oz * k, N * k, N * k);
  const P = t => [(t.x - ox + 0.5) * k, (t.z - oz + 0.5) * k], taken = [], text = (s, X, Y, col = '#fff3df', size = 26) => { x.font = `700 ${size}px Figtree,system-ui,sans-serif`; x.textAlign = 'center'; const W = x.measureText(s).width / 2 + 6; X = Math.min(1240 - W, Math.max(W, X)); for (let n = 0; n < 7 && taken.some(t => Math.abs(t[0] - X) < t[2] + W && Math.abs(t[1] - Y) < size); n++) Y += size * 0.95; taken.push([X, Y, W]); x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#1c0f1ee0'; x.strokeText(s, X, Y); x.fillStyle = col; x.fillText(s, X, Y); };
  const dot = (t, r, col, ring = '#1c0f1e') => { const [X, Y] = P(t); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 5; x.strokeStyle = ring; x.stroke(); return [X, Y]; }, poly = (t, n, r, col, rot) => { const [X, Y] = P(t); x.beginPath(); for (let i = 0; i < n; i++) x.lineTo(X + Math.sin(rot + i / n * 6.2832) * r, Y - Math.cos(rot + i / n * 6.2832) * r); x.closePath(); x.fillStyle = col; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1c0f1e'; x.stroke(); return [X, Y]; };
  for (const t of g.tribes) if (!t.out) { const [X, Y] = dot(t.base, 26, LK.col[t.who], '#fff'); taken.push([X, Y, 30]); text(t.id ? tribe(t.id) : 'Ta base', X, Y + 58, '#fff', 30); }
  for (const t of g.totems) if (t.left) { const [X, Y] = t.statue ? poly(t, 4, 19, MINT, 0) : poly(t, 3, 21, '#ff9a3c', 0); text(t.statue ? gifts(t) : SPELL[t.gift].nom, X, Y + 44, t.statue ? MINT : '#ffb868', 23); }
  for (const s of g.springs) { const [X, Y] = dot(s, 12, '#25d0e0', s.by >= 0 ? LK.col[g.tribes[s.by].who] : '#0b3d3a'); text('Source', X, Y + 38, '#8fe9f5', 21); }
  for (const t of g.buildings) if (t.outpost) { const [X, Y] = P(t); x.fillStyle = LK.col[g.tribes[t.t].who]; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.rect(X - 14, Y - 14, 28, 28); x.fill(); x.stroke(); text('Avant-poste', X, Y - 24, '#fff', 21); }
  for (const t of g.sites) { const [X, Y] = P(t); text(t.nom.replace(/^l[ea] |^l’/, ''), X, Y - 18, '#ffe9a8', 22); }
  if (cur && cur.at) { const [X, Y] = P(cur.at); x.lineWidth = 8; x.strokeStyle = SUN; x.beginPath(); x.arc(X, Y, 42, 0, 7); x.stroke(); }
  c.onclick = v => { const m = c.getBoundingClientRect(); V.focus(wrap(ox + (v.clientX - m.left) / m.width * w), wrap(oz + (v.clientY - m.top) / m.height * w)); $('scr').querySelector('[data-go=resume]').click(); };
}
const thumbs = {}, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pals = {}, palette = b => pals[b] || (pals[b] = V.BIOME[b].p.map(hex));
function thumb(i) { if (thumbs[i]) return thumbs[i]; const { H, N } = Sim.terrain(i), p = palette(MAPS[i].biome), c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N), z = N / 128; for (let k = 0; k < N * N; k++) { const h = H[k], q = h < -1 ? p[7] : h < 0.05 ? p[6] : h < 0.4 ? p[1] : h < 2.2 ? p[2] : h < 4 ? p[3] : p[5]; d.data.set([q[0], q[1], q[2], 255], k * 4); } x.putImageData(d, 0, 0); Sim.mapOf(i).starts.forEach(([a, b], n) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 7 * z, 0, 7); x.fill(); x.fillStyle = LK.col[n ? MAPS[i].foes[n - 1] : 0]; x.beginPath(); x.arc(a, b, 5 * z, 0, 7); x.fill(); }); return thumbs[i] = c.toDataURL(); }
let screen = 'home';
const SIZE = k => !k ? 'Planète géante' : k === 1 ? 'Petite planète' : k < 1.45 ? 'Planète moyenne' : 'Grande planète';
const AIM = { rush: 'attaquer tôt', spring: 'tenir les sources', turtle: 'se fortifier puis frapper fort', expand: 's’étendre de tour en tour', raid: 'harceler tes huttes', hunt: 'traquer ta chamane', feud: 'régler ses comptes avec les autres rivales' };
const press = b => `aria-pressed="${!!b}"`;
const SCREENS = {
  home: () => `<h1>Sporée</h1><p>Une chamane, une tribu de champignons, et le pouvoir de remodeler le monde.</p><div class="m">${peek() ? `<button class="go" data-go="load">Reprendre<small>${MAPS[peek().map].nom}, ${Math.floor(peek().time / 60)} min</small></button>` : ''}<button ${peek() ? '' : 'class="go"'} data-go="camp">Campagne</button><button data-go="skir">Escarmouche</button><button data-go="look">Ma tribu</button><button data-go="book">Grimoire</button><button data-go="help">Comment jouer</button><button data-go="opts">Options</button></div>`,
  plan: () => { const F = GUIDE[setup.map], fresh = g.time < 1, st = route.map((q, n) => `<li class="${g.doneSteps[q.i] ? 'ok' : cur && q.i === cur.i ? 'now' : ''}">${q.title}${cur && q.i === cur.i ? `<small>${q.why}</small>` : ''}</li>`).join('');
    return `<div class="plan"><canvas id="big" width="1240" height="1240" aria-label="Carte stratégique"></canvas><div><h2>${MAPS[setup.map].nom}</h2><p>${rn(PLAN[setup.map].but)}</p><div class="r"><button class="go" data-go="resume">${fresh ? 'Commencer' : 'Reprendre'}</button></div><h3>Les rivales</h3>${g.tribes.slice(1).map(t => `<p class="${t.out ? 'out' : ''}"><i class="cap" style="--c:${LK.col[t.who]}"></i><b>${tribe(t.id)}</b>${t.out ? ', éliminées.' : `${fresh ? '' : `, ${t.pop} habitants`}. ${rn(F.rel[t.who] || '')}`}</p>`).join('')}<h3>Ton itinéraire</h3><ol>${st}</ol></div></div>`; },
  look: () => `<h2>Ma tribu</h2><p>Si une rivale portait déjà ton espèce ou ta couleur, elle en change.</p><div class="r"><button data-go="back">Retour</button><button data-dice="1">Au hasard</button></div><div id="sty">${NAMES.map((n, i) => `<button data-sty="${i}" ${press(opt.sty === i)}>${shroomOf(i, HUES[opt.hue][1])}<b>${n}</b></button>`).join('')}</div><p class="info">${KINDS[opt.sty]}.</p><h3>Chapeau</h3><div class="hue">${HUES.map(([n, c], i) => `<button data-hue="${i}" ${press(opt.hue === i)} aria-label="${n}" title="${n}" style="--c:${c}"></button>`).join('')}</div><h3>Pied</h3><div class="hue">${FEET.map(([n, c], i) => `<button data-foot="${i}" ${press((opt.foot || 0) === i)} aria-label="${n}" title="${n}" style="--c:${c || 'linear-gradient(135deg,#fffaf0 50%,#f7d794 50%)'}"></button>`).join('')}</div><h3>Parure</h3><div class="r">${CROWN.map(([n], i) => `<button data-crown="${i}" ${press((opt.crown || 0) === i)}>${n}</button>`).join('')}</div>`,
  camp: () => planets(true), skir: () => planets(false),
  book: () => `<h2>Grimoire</h2><p>${ALLS.length} sorts. Ils se rechargent avec le mana de ta tribu, et portent plus loin depuis les hauteurs.</p><div id="book">${ALLS.map(k => { const w = UNLOCK.findIndex(u => u.s.includes(k)); return `<div>${ICON[k]}<span><b>${SPELL[k].nom}</b>${TIP[k]}. ${RARE.includes(k) ? 'Seulement par un totem, une ou deux charges.' : `Mana ${SPELL[k].cost}, planète ${w + 1}.`}</span></div>`; }).join('')}</div>${backBtn()}`,
  help: () => `<h2>Comment jouer</h2><dl><dt>Sélectionner</dt><dd>Clic, cadre à la souris, ou double-clic pour toutes les unités du même type à l’écran.</dd><dt>Ordonner</dt><dd>Clic droit : aller, attaquer, construire, réparer, couper du bois, prier, embarquer. Maj + clic droit : ajouter l’ordre à la suite.</dd><dt>Construire</dt><dd>Uniquement près d’une de tes structures : la zone claire. Une tour se pose plus loin et étend ce territoire. Seuls les fidèles inactifs viennent bâtir. R tourne le bâtiment.</dd><dt>Enchaîner</dt><dd>Garde Maj enfoncée : chaque clic ajoute un bâtiment, un sort, un déplacement ou une attaque à la suite. Les fanions montrent la file.</dd><dt>Tours</dt><dd>Elles servent à tenir un point : col, gué, isthme. Un cracheur et la chamane y tirent plus loin. Abattues, elles sont détruites ; les rivales rebâtissent les leurs si tu laisses la place libre.</dd><dt>Prêcheurs</dt><dd>Ils arrêtent à distance jusqu’à cinq guerriers, fidèles ou espions, puis les convertissent. Les cracheurs les abattent de plus loin. Chamanes et prêcheurs sont immunisés.</dd><dt>Naissances</dt><dd>Chaque hutte donne des fidèles, d’autant plus vite qu’elle est grande et pleine, tant qu’il reste des places. Clique une hutte pour voir le temps restant.</dd><dt>Relief</dt><dd>Les falaises sombres sont infranchissables : tiens les cols. Le sort Aplanir en ouvre, le Volcan en ferme. Plus on est haut, plus on porte loin, et une tour allonge encore la portée des cracheurs et de la chamane.</dd><dt>Raccourcis</dt><dd>T hutte, Y tour, U camp, I fosse, G temple, J repaire, K port, L ballons.</dd><dt>Statues</dt><dd>En campagne, prie devant elles pour apprendre bâtiments et sorts. La chamane prie quatre fois plus vite. Elles ne parlent qu’à toi.</dd><dt>Totems</dt><dd>Les sorts les plus forts (Hypnose, Volcan, Ange, Pluie de feu…) ne viennent que d’eux, une ou deux charges, après un long rituel. Toutes les tribus l’entendent et viennent l’interrompre ; elles peuvent aussi en lancer un.</dd><dt>Sources</dt><dd>Les bassins à drapeau donnent du mana à la tribu qui les capte. Il suffit d’y rester seul six secondes, puis elle reste à toi jusqu’à ce qu’une rivale la prenne.</dd><dt>Inactifs</dt><dd>Petit chiffre à droite de chaque type, ou F pour les fidèles, Maj + F pour l’armée. B sort cinq habitants des huttes.</dd><dt>Groupes</dt><dd>Maj + W, X, C ou V pour ranger la sélection, puis la touche seule pour la rappeler.</dd><dt>Huttes</dt><dd>Plus une hutte est peuplée, plus elle donne de naissances. Ses habitants sortent chercher trois bûches pour l’agrandir, deux fois.</dd><dt>Sorts</dt><dd>Touches 1 à 0. Un second appui lance le sort là où pointe la souris. Survole un sort et presse un chiffre pour changer sa touche. Le mana vient des fidèles, surtout en hutte, et des sources. Clic droit sur un sort : recharge en priorité, coupée, puis normale. N ouvre le partage du mana. Les gros sorts ennemis s’annoncent par un cercle rouge.</dd><dt>Caméra</dt><dd>ZQSD ou flèches, molette, A et E pour tourner. Espace : chamane. H : base.</dd><dt>Jeu</dt><dd>P : pause. Échap : annuler, puis menu.</dd><dt>Plan</dt><dd>Tab ouvre la carte stratégique : chemins, cols, statues, totems, conseils sur chaque rivale. Clique un lieu pour y aller.</dd></dl>${backBtn()}`,
  opts: () => `<h2>Options</h2>${[['mus', 'Musique', ['Non', 'Oui']], ['snd', 'Effets', ['Non', 'Oui']], ['hd', 'Graphismes', ['Légers', 'Complets']], ['guide', 'Tracé guide', ['Non', 'Oui']], ['tips', 'Conseils', ['Non', 'Oui']]].map(([k, n, l]) => `<div class="r"><span>${n}</span>${l.map((t, i) => `<button data-opt="${k}" data-v="${i}" ${press(+opt[k] === i)}>${t}</button>`).join('')}</div>`).join('')}${backBtn()}`,
  pause: () => `<h2>Pause</h2><p>${MAPS[setup.map].nom}, ${clock()}.</p><div class="m"><button class="go" data-go="resume">Reprendre</button><button data-go="stats">Bilan</button><button data-go="restart">Recommencer</button><button data-go="book">Grimoire</button><button data-go="help">Comment jouer</button><button data-go="opts">Options</button><button data-go="quit">Quitter la partie</button></div>`,
  end: () => { const t = T(), w = g.winner === 0, nx = setup.camp && w && setup.map < LAST; return `<h1 style="font-size:clamp(48px,9vw,96px)">${w ? 'Victoire' : 'Défaite'}</h1><p>${w ? 'La planète est à toi.' : t.out ? 'Ta tribu s’est éteinte.' : 'Une autre tribu l’emporte.'} ${w && setup.camp && setup.map === LAST ? 'La campagne est terminée : tu as conquis les quatorze mondes.' : ''}</p><div class="m">${nx ? '<button class="go" data-go="next">Planète suivante</button>' : ''}<button ${nx ? '' : 'class="go"'} data-go="restart">Rejouer</button><button data-go="stats">Bilan de la partie</button><button data-go="quit">Menu principal</button></div>`; },
  stats: () => { const t = T(), H = g.hist; return `<div class="stats"><h2>Bilan</h2><p class="info">${MAPS[setup.map].nom}, ${LEVELS[g.level].toLowerCase()}, ${clock()}.</p><div class="tiles">${[['Vaincus', t.kills], ['Pertes', t.lost], ['Ralliés', t.converted], ['Bâtiments', t.built], ['Sorts', t.casts], ['Rituels', t.rites || 0]].map(([n, v]) => `<div><b>${v}</b><span>${n}</span></div>`).join('')}</div>${H && H.pop[0].length > 3 ? `<div class="key">${g.tribes.map(q => `<span><i class="cap" style="--c:${LK.col[q.who]}"></i>${q.id ? tribe(q.id) : 'Ta tribu'}</span>`).join('')}</div>${CURVES.map(([k, n]) => `<figure><figcaption>${n}</figcaption><canvas data-curve="${k}" width="1160" height="300" role="img" aria-label="Courbe : ${n}"></canvas></figure>`).join('')}<div class="two"><div><h3>Ce que la partie montre</h3><ul>${lessonsOf().map(x => `<li>${x}</li>`).join('')}</ul></div><div><h3>Moments clés</h3><table>${moments().map(([a, x]) => `<tr><td>${mmss(a)}</td><td>${x}</td></tr>`).join('') || '<tr><td>Rien de marquant pour l’instant.</td></tr>'}</table></div></div>` : '<p>Pas encore assez de recul : reviens après une minute de jeu.</p>'}<div class="r"><button class="go" data-go="back">Retour</button><button data-copy="1">Copier le bilan</button><span id="copied"></span></div></div>`; }
};
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, CURVES = [['pop', 'Population'], ['army', 'Combattants'], ['mana', 'Mana par seconde']], who2 = i => i === 0 ? 'Ta tribu' : `Les ${tribe(i)}`;
function moments() { // événements lisibles, du plus ancien au plus récent
  const me = i => i === 0, say2 = e => ({
    learn: () => `Appris : ${(e.gift || '').split('+').map(k => (SPELL[k] && !BUILD[k] ? SPELL[k] : BUILD[k] || SPELL[k] || {}).nom).join(', ')}`, outpost: () => me(e.tribe) ? `Tu abats la tour des ${tribe(e.old)}` : null, totem: () => `${who2(e.tribe)} ${me(e.tribe) ? 'obtient' : 'obtiennent'} ${SPELL[e.gift].nom} au totem`,
    shamandead: () => me(e.tribe) ? 'Ta chamane tombe' : me(e.by) ? `Tu abats la chamane des ${tribe(e.tribe)}` : null, last: () => `Dernier assaut des ${tribe(e.tribe)}`, surrender: () => me(e.to) ? `Les ${tribe(e.tribe)} rejoignent ta tribu` : `Les ${tribe(e.tribe)} se rendent aux ${e.to ? tribe(e.to) : ''}`, out: () => me(e.tribe) ? 'Ta tribu s’éteint' : `Fin des ${tribe(e.tribe)}`, spring: () => me(e.tribe) ? 'Tu captes une source' : me(e.old) ? `Les ${tribe(e.tribe)} te prennent une source` : null }[e.t] || (() => null))();
  const l = (g.hist ? g.hist.marks : []).map(e => [e.at, say2(e)]).filter(x => x[1]); return l.length > 16 ? l.filter(x => !/source/.test(x[1])).slice(-16) : l;
}
function lessonsOf() { // des constats chiffrés, seulement quand ils disent quelque chose
  const H = g.hist, t = T(), out = [], T0 = Math.max(1, g.time), part = x => Math.round(x / T0 * 100), hut = H.faith ? Math.round(H.inHut / H.faith * 100) : 0, idl = H.faith ? Math.round(H.idle / H.faith * 100) : 0, first = H.army[0].findIndex(v => v >= 6), rv = Math.max(...g.tribes.slice(1).map(q => Math.max(...H.pop[q.id]))), my = Math.max(...H.pop[0]);
  if (part(H.full) >= 12) out.push(`Tribu à l’étroit ${part(H.full)} % du temps (${mmss(H.full)}) : bâtir des huttes plus tôt aurait donné plus de naissances.`); if (part(H.waste) >= 10) out.push(`Mana perdu ${part(H.waste)} % du temps : tous tes sorts étaient pleins ou coupés. Lance-les plus souvent.`);
  if (idl >= 25) out.push(`${idl} % de tes fidèles étaient sans travail en moyenne.`); if (H.faith > 40 && hut < 45) out.push(`Seuls ${hut} % de tes fidèles vivaient en hutte. Remplies, elles donnent plus de naissances et de mana.`);
  if (first >= 0) out.push(`Première troupe de six combattants à ${mmss(first * H.every)}.`); else if (g.time > 240) out.push('Tu n’as jamais eu six combattants en même temps.');
  out.push(`Population maximale : ${my}, contre ${rv} pour la rivale la plus nombreuse.`); if (t.lost > 10) out.push(`${(t.kills / t.lost).toFixed(1).replace('.', ',')} ennemi vaincu par perte.`); return out;
}
function drawCurves(at) { // trois graphiques alignés sur le même temps, un par mesure
  const H = g.hist; $('scr').querySelectorAll('canvas[data-curve]').forEach(c => { const D = H[c.dataset.curve], x = c.getContext('2d'), W = 1160, B = 300, L = 62, R = 150, U = 16, V2 = 40, n = Math.max(...D.map(d => d.length)), top = Math.max(5, ...D.flat()), stp = [5, 10, 20, 25, 50, 100].find(v => top / v <= 4) || 100, max = Math.ceil(top / stp) * stp, X = i => L + i / Math.max(1, n - 1) * (W - L - R), Y = v => U + (1 - v / max) * (B - U - V2);
    x.clearRect(0, 0, W, B); x.font = '500 22px Figtree,system-ui,sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1.5; for (let v = 0; v <= max; v += stp) { x.strokeStyle = '#ffffff1c'; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(W - R, Y(v)); x.stroke(); x.fillStyle = '#d9bfc4'; x.textAlign = 'right'; x.fillText(v, L - 12, Y(v)); }
    const secs2 = (n - 1) * H.every, min = [1, 2, 5, 10].find(m => secs2 / 60 / m <= 8) || 15; x.textAlign = 'center'; for (let m = 0; m * 60 <= secs2; m += min) x.fillText(m + ' min', X(m * 60 / H.every), B - 16);
    const ends = []; D.map((d, i) => [d, i]).reverse().forEach(([d, i]) => { const q = g.tribes[i], dead = d.findIndex((v, k) => k > 6 && !v && !H.pop[i][k]), len = dead > 0 ? dead + 1 : d.length; x.strokeStyle = LK.col[q.who]; x.lineWidth = i ? 4 : 6; x.lineJoin = 'round'; x.beginPath(); for (let k = 0; k < len; k++) x.lineTo(X(k), Y(d[k])); x.stroke(); ends.push({ i, y: Y(d[len - 1]), x: X(len - 1), v: d[len - 1], live: len === d.length }); });
    const lab = ends.filter(e => e.live).sort((a, b) => a.y - b.y); lab.forEach((e, k) => { e.ly = k ? Math.max(e.y, lab[k - 1].ly + 25) : e.y; }); const over2 = lab.length ? lab[lab.length - 1].ly - (B - V2) : 0; if (over2 > 0) lab.forEach(e => { e.ly -= over2; }); x.textAlign = 'left'; for (const e of lab) { x.fillStyle = LK.col[g.tribes[e.i].who]; x.beginPath(); x.arc(e.x, e.y, 7, 0, 7); x.fill(); x.fillStyle = '#fff3df'; x.fillText(e.i ? tribe(e.i) : 'Toi', e.x + 16, e.ly); }
    if (at != null) { const k = Math.min(n - 1, Math.max(0, Math.round((at - L) / (W - L - R) * (n - 1)))); x.strokeStyle = '#fff3df88'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(k), U); x.lineTo(X(k), B - V2); x.stroke(); const rows = D.map((d, i) => [i, d[k] || 0]).filter(([i, v]) => v || !i), w = 210, bx = X(k) + 14 + w > W ? X(k) - w - 14 : X(k) + 14; x.fillStyle = '#1c0f1ef0'; x.beginPath(); x.roundRect(bx, U, w, 34 + rows.length * 27, 10); x.fill(); x.textAlign = 'left'; x.fillStyle = '#ffcb4d'; x.fillText(mmss(k * H.every), bx + 14, U + 20); rows.forEach(([i, v], j) => { const yy = U + 47 + j * 27; x.fillStyle = LK.col[g.tribes[i].who]; x.beginPath(); x.arc(bx + 20, yy, 6, 0, 7); x.fill(); x.fillStyle = '#fff3df'; x.fillText(i ? tribe(i) : 'Toi', bx + 34, yy); x.textAlign = 'right'; x.fillText(v, bx + w - 14, yy); x.textAlign = 'left'; }); }
    c.onpointermove = e => { const m = c.getBoundingClientRect(); drawCurves((e.clientX - m.left) / m.width * W); }; c.onpointerleave = () => drawCurves(); });
}
function copyStats() { // texte court à coller dans la conversation
  const H = g.hist, t = T(), pick = l => l.filter((_, i) => i % 12 === 0 || i === l.length - 1).join(','), s = [`Bilan Sporée : ${MAPS[setup.map].nom} (planète ${setup.map + 1}, ${setup.camp ? 'campagne' : 'escarmouche'}), ${LEVELS[g.level]}, ${clock()}, ${g.winner == null ? 'en cours' : g.winner === 0 ? 'victoire' : 'défaite'}`, `Vaincus ${t.kills}, pertes ${t.lost}, ralliés ${t.converted}, bâtiments ${t.built}, sorts ${t.casts}, rituels ${t.rites || 0}`, ...(H ? [...g.tribes.map(q => `${q.id ? tribe(q.id) : 'Toi'} | population par minute ${pick(H.pop[q.id])} | combattants ${pick(H.army[q.id])} | mana ${pick(H.mana[q.id])}`), ...lessonsOf().map(x => '- ' + x), ...moments().map(([a, x]) => `${mmss(a)} ${x}`)] : [])].join('\n');
  const done = ok => { const e = $('copied'); if (e) e.textContent = ok ? 'Copié. Colle-le dans la conversation.' : 'Copie impossible ici : sélectionne le texte ci-dessous.'; if (!ok && e) { const a = document.createElement('textarea'); a.value = s; a.rows = 6; a.style.width = '100%'; e.after(a); a.select(); } }; try { navigator.clipboard.writeText(s).then(() => done(true), () => done(false)); } catch (e) { done(false); } return s;
}
const clock = () => `${Math.floor(g.time / 60)} min ${String(Math.floor(g.time % 60)).padStart(2, '0')} s`;
const backBtn = () => '<div class="r"><button data-go="back">Retour</button></div>';
function planets(camp) {
  const m = setup.map, M = MAPS[m], P = PLAN[m], u = UNLOCK[m];
  return `<h2>${camp ? 'Campagne' : 'Escarmouche'}</h2><div id="pl">${MAPS.map((q, i) => { const open = !camp || unlocked(i), w = prog.won[i]; return `<button data-map="${i}" ${open ? '' : 'disabled'} ${press(i === m)}><canvas width="128" height="128" data-t="${i}"></canvas>${q.nom}${camp && w != null ? `<em>Conquise, ${LEVELS[w].toLowerCase()}</em>` : camp && !open ? '<em>Verrouillée</em>' : ''}</button>`; }).join('')}</div>
  <div class="r"><button class="go" data-go="play">Jouer</button><button data-go="back">Retour</button></div><div class="r"><span>Difficulté</span>${LEVELS.map((n, i) => `<button data-level="${i}" ${press(opt.level === i)}>${n}</button>`).join('')}</div>
  <p><b>${M.nom}.</b> ${rn(P.but)}</p><p class="info">${SIZE(P.k)}, partie de ${P.time}${P.springs.length ? `, ${P.springs.length} source${P.springs.length > 1 ? 's' : ''} de mana` : ''}${M.totems.length ? `, ${M.totems.length} totem${M.totems.length > 1 ? 's' : ''}` : ''}.</p>${camp ? `<div class="new">${[...u.b.map(k => [k, BUILD[k].nom]), ...u.s.map(k => [k, SPELL[k].nom])].map(([k, n]) => `<span>${ICON[k]}${n}</span>`).join('')}${M.totems.map(t => `<span class="rare">${ICON[t[2]]}Totem : ${SPELL[t[2]].nom}, ${t[4] || 1} charge${t[4] > 1 ? 's' : ''}</span>`).join('')}</div>` : `<div class="r"><span>Rivales</span>${[1, 2, 3].map(i => `<button data-who="${i}" ${press(setup.who.slice(0, M.starts.length - 1).includes(i))}><i class="cap" style="--c:${LK.col[i]}"></i>${nameOf(i)}</button>`).join('')}</div>`}<p>${(camp ? M.foes : setup.who.slice(0, M.starts.length - 1)).map((i, n) => { const a = P.aims[Math.min(P.aims.length - 1, M.foes.includes(i) ? M.foes.indexOf(i) : n)]; return `<b>${nameOf(i)}</b>, ${MOOD[i]}. But : ${a.map(x => AIM[x]).join(' et ')}.`; }).join('<br>')}</p>
  `;
}
function show(name, focus = true) {
  screen = name; $('ui').hidden = false; $('hud').classList.add('back'); $('ui').classList.toggle('in', !demo || over || name === 'book' || name === 'help'); $('scr').innerHTML = SCREENS[name](); $('scr').className = name === 'plan' ? 'wide' : name === 'stats' ? 'mid' : ''; $('ui').scrollTop = 0; if (name === 'plan') drawPlan(); if (name === 'stats' && g.hist) drawCurves();
  $('scr').querySelectorAll('canvas[data-t]').forEach(c => { const im = new Image(); im.onload = () => c.getContext('2d').drawImage(im, 0, 0, 128, 128); im.src = thumb(+c.dataset.t); });
  if (focus) { const f = $('scr').querySelector('.go,button'); if (f) f.focus({ preventScroll: true }); }
}
function menu() { if (over || demo) return; running = false; keys = {}; saveGame(); show('pause'); }
$('ui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; audio(); snd('sel'); const d = b.dataset; if (d.copy) return copyStats();
  if (d.map != null) { setup.map = +d.map; setup.who = [...MAPS[setup.map].foes]; const y = $('ui').scrollTop; launch(true); show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-map="${d.map}"]`).focus({ preventScroll: true }); return; }
  if (d.level != null) { opt.level = +d.level; store.set('sporee-options', opt); const y = $('ui').scrollTop; show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-level="${d.level}"]`).focus({ preventScroll: true }); return; }
  if (d.who != null) { const w = +d.who, max = MAPS[setup.map].starts.length - 1; let l = setup.who.slice(0, max); if (l.includes(w)) { if (l.length > 1) l = l.filter(x => x !== w); } else { l.push(w); if (l.length > max) l.shift(); } setup.who = l; const y = $('ui').scrollTop; show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-who="${d.who}"]`).focus({ preventScroll: true }); return; }
  { const key = ['sty', 'hue', 'foot', 'crown'].find(k => d[k] != null); if (key || d.dice) { if (key) opt[key] = +d[key]; else { const R = n => Math.floor(Math.random() * n); opt.sty = R(NAMES.length); opt.hue = R(HUES.length); opt.foot = R(FEET.length); opt.crown = R(CROWN.length); } store.set('sporee-options', opt); wear(); const y = $('ui').scrollTop; show('look', false); $('ui').scrollTop = y; const f = $('scr').querySelector(key ? `[data-${key}="${d[key]}"]` : '[data-dice]'); if (f) f.focus({ preventScroll: true }); return; } }
  if (d.opt) { opt[d.opt] = !!+d.v; store.set('sporee-options', opt); if (d.opt === 'hd') V.quality = +opt.hd; show('opts', false); $('scr').querySelector(`[data-opt="${d.opt}"][data-v="${d.v}"]`).focus(); return; }
  switch (d.go) {
    case 'camp': { setup.camp = true; const m = nextMap(); if (setup.map !== m) { setup.map = m; launch(true); } show('camp'); break; }
    case 'skir': setup.camp = false; setup.who = [...MAPS[setup.map].foes]; show('skir'); break;
    case 'load': resumeSave(); break;
    case 'play': dropSave(); launch(false); openPlan(); break;
    case 'restart': dropSave(); launch(false); break;
    case 'next': setup.map++; setup.who = [...MAPS[setup.map].foes]; launch(false); openPlan(); break;
    case 'resume': $('ui').hidden = true; $('hud').classList.remove('back'); running = true; if (paused) pause(); break;
    case 'quit': saveGame(); launch(true); show('home'); break;
    case 'back': show(demo ? 'home' : over ? 'end' : 'pause'); break;
    default: show(d.go);
  }
});
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }

/* ---------- Sélection et ordres ---------- */
function setMode(m) { mode = m; if (m) { selB = selV = null; if (m.build) rot = 0; } $('c').classList.toggle('aim', !!m); bars(); if (m) say(m.spell ? `${SPELL[m.spell].nom} : ${TIP[m.spell]}. Clique une cible.` : `${BUILD[m.build].nom} (${BUILD[m.build].wood} bûches) : ${BTIP[m.build]}. R pour tourner, clique pour poser.`, 9); else msgT = 0; }
let tuning = false; // panneau de partage du mana
const stateOf = s => !s.on ? 0 : s.pr ? 2 : 1, STATE = ['coupée, son mana va aux autres', 'normale', 'prioritaire, quatre fois plus de mana'];
function charge(k, v, quiet) { const s = T().spells[k]; if (!T().allow.has(k)) return; if (v == null) v = [1, 2, 0][stateOf(s)]; s.on = v > 0; s.pr = v === 2; if (!quiet) { snd('sel'); say(`${SPELL[k].nom} : recharge ${STATE[v]}.`, 3); bars(); } }
const PRE = { 'Équilibré': () => 1, 'Attaque': k => FAM[0][2].includes(k) || k === 'rage' || k === 'quake' || k === 'volcano' ? 2 : k === 'convert' ? 0 : 1, 'Défense': k => ['blast', 'lightning', 'shield', 'swamp', 'hypno', 'swarm'].includes(k) ? 2 : 1, 'Expansion': k => ['convert', 'bridge', 'flatten'].includes(k) ? 2 : FAM[0][2].includes(k) && k !== 'blast' ? 0 : 1, 'Tout couper': () => 0 };
function setTuning(v) { tuning = v; if (v) { setMode(null); manaPanel(); } $('mana').hidden = !v; bars(); }
function manaPanel() {
  $('mana').innerHTML = `<h2>Partage du mana</h2><div class="pre">${Object.keys(PRE).map(n => `<button data-p="${n}">${n}</button>`).join('')}</div><div class="rows">${slots().filter(k => T().allow.has(k)).map(k => `<div data-r="${k}">${ICON[k]}<b>${SPELL[k].nom}</b><i></i>${['Coupé', 'Normal', 'Priorité'].map((n, i) => `<button data-v="${i}">${n}</button>`).join('')}</div>`).join('')}</div><button data-x="1">Fermer</button>`;
}
function pickSpell(k) { if (!k) return; if (mode && mode.spell === k) return setMode(null); const s = T().spells[k]; if (!T().allow.has(k) && !s.n) return goLearn(k); if (!T().shaman) { snd('no'); return say('La chamane renaît bientôt.'); } if (!s.n) { snd('no'); return say(s.on ? `${SPELL[k].nom} : encore ${secs((SPELL[k].cost - s.m) / (s.r || 0.01))} de recharge.` : `${SPELL[k].nom} : recharge coupée. Clic droit sur le sort pour la relancer.`); } setMode({ spell: k }); }
const busy = u => u.st === 'build' || u.st === 'train' || u.st === 'fetch' || u.st === 'pray' ? 60 : u.st === 'in' ? 25 : 0;
function selectKind(k, all) {
  let l = k === 'army' ? g.units.filter(u => u.t === 0 && FIGHT.includes(u.k) && u.st !== 'man') : mine(k); l = l.filter(u => u.st !== 'ride');
  if (k === 'shaman') { const s = T().shaman; if (s) V.focus(s.x, s.z); } else { l.sort((a, b) => busy(a) + dist(a, cam) - busy(b) - dist(b, cam)); if (!all && k !== 'army') l = l.slice(0, 10); }
  sel.clear(); l.forEach(u => sel.add(u)); selB = selV = null; snd('sel'); if (l.length && k !== 'shaman') say(`${l.length} ${k === 'army' ? 'combattant' : KIND[k].nom.toLowerCase()}${l.length > 1 ? 's' : ''} : clic droit pour ordonner.`, 3);
}
const bAt = p => p && g.buildings.find(b => dist(b, p) < b.r + 0.5);
const alt = u => Sim.heightAt(g, u.x, u.z);
function uAt(px, py, r, test) { let best = null, bd = r; for (const u of g.units) if ((!u.inB || u.st === 'man') && u.hp > 0 && test(u)) { const s = V.toScreen(u.x, u.z, alt(u) + 0.6 + (u.inB ? 3 : 0)); if (s) { const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = u; } } } return best; }
function vAt(px, py, t) { let best = null, bd = 42; for (const v of g.vehicles) if ((v.t === 0) === t) for (const h of v.type === 'balloon' ? [0.4, 2.7] : [0.6]) { const s = V.toScreen(v.x, v.z, Math.max(0, alt(v)) + v.y + h); if (s) { const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = v; } } } return best; }
let pin = null; const mark = (p, col, r = 0.9) => { pin = { x: p.x, z: p.z, col, r, t: 0.45 }; };
/* Ce que ferait un clic droit ici : { t: étiquette, p: repère, c: couleur, r: rayon, go: action } */
const RED = '#ff6a5e', MINT = '#8ff0dc', SUN = '#ffcb4d';
function plan(px, py, q) {
  const p = V.pick(px, py), l = [...sel]; if (!p) return null; const ord = (list, type, o) => Sim.order(g, list, type, o, q);
  if (selV) return { t: 'Naviguer ici', p, c: MINT, go: () => { if (Sim.sendVehicle(g, selV, p.x, p.z)) say(selV.inside.length ? 'En route. Les passagers débarqueront à l’arrivée.' : selV.type === 'balloon' ? 'Il faut au moins un passager pour décoller.' : 'La barque part à vide.'); } };
  if (selB && BUILD[selB.type].trains && !l.length) return { t: 'Point de ralliement', p, c: SUN, go: () => { selB.rally = { x: p.x, z: p.z }; say('Les recrues iront ici.'); } };
  if (!l.length) return null;
  const foe = uAt(px, py, 24, u => u.t !== 0 && u.t !== WILD && !(u.inv > 0) && !(u.k === 'spy' && u.reveal <= 0)), b = bAt(p), veh = vAt(px, py, true), fv = vAt(px, py, false), br = l.filter(u => u.k === 'brave'), only = br.length === l.length;
  if (veh) { const n = VEH[veh.type].cap - veh.inside.length; return { t: n > 0 ? 'Embarquer' : 'Complet', p: veh, c: MINT, r: 1.5, go: () => { if (n > 0) { ord(l.sort((a, b) => dist(a, veh) - dist(b, veh)).slice(0, n), 'board', { v: veh }); say(`Embarquement : ${Math.min(n, l.length)} à bord.`); } } }; }
  if (foe) return { t: 'Attaquer', p: foe, c: RED, go: () => ord(l, 'attack', { target: foe }) };
  if (fv && l.some(u => u.k === 'fire')) return { t: 'Abattre', p: fv, c: RED, r: 1.5, go: () => ord(l.filter(u => u.k === 'fire'), 'attack', { target: fv }) };
  if (b && b.t !== 0 && b.type !== 'circle') return { t: b.outpost ? 'Abattre la tour de garde' : l.every(u => u.k === 'spy') ? 'Saboter' : 'Détruire', p: b, c: RED, r: b.r, go: () => ord(l, 'attack', { target: b }) };
  if (b && b.t === 0 && b.type !== 'circle') {
    const B = BUILD[b.type], at = { p: b, c: MINT, r: b.r }, f = l.filter(u => u.k === 'fire'), n = b.inside.length;
    if (b.type === 'tower' && b.done >= 1) { const up = l.filter(u => u.k === 'shaman' && !Sim.manned(b, u)).concat(f.filter(u => !Sim.manned(b, u)).slice(0, 1)); if (up.length) return { ...at, t: up.some(u => u.k === 'shaman') ? 'Monter dans la tour (portée +5)' : 'Monter la garde', go: () => { ord(up, 'man', { b }); if (up.some(u => u.k === 'shaman')) say('De là-haut, la chamane est à l’abri et ses sorts portent plus loin.', 6); } }; }
    if (!br.length) return { ...at, t: 'Aller ici', go: () => ord(l, 'move', { x: p.x, z: p.z }) };
    if (b.done < 1) return { ...at, t: 'Construire', go: () => ord(br, 'build', { b }) };
    if (b.hp < b.max * 0.75) return { ...at, t: 'Réparer', go: () => ord(br, 'repair', { b }) };
    if (B.trains) return { ...at, t: `Former ${br.length} ${KIND[B.trains].nom.toLowerCase()}${br.length > 1 ? 's' : ''}`, go: () => { ord(br, 'train', { b }); say(`${br.length} en formation. Chaque recrue coûte du mana.`); } };
    if (b.type === 'hut') { const k = HUT.cap[b.lvl] - n, w = Sim.pileNeed(g, b) > b.pile; return { ...at, t: k ? 'Habiter' : w ? 'Apporter du bois' : 'Hutte pleine', go: () => { br.forEach(u => { u.stay = 0; }); ord(br.slice(0, k), 'enter', { b }); if (w && br.length > k) ord(br.slice(k), 'harvest', { b }); } }; }
    if (B.makes) return { ...at, t: 'Y travailler', go: () => { ord(br.slice(0, 3 - n), 'enter', { b }); say('Les artisans iront chercher le bois eux-mêmes.'); } };
  }
  const t = g.totems.find(t => t.left && dist(t, p) < 2.6), tree = only && g.trees.find(q => q.size >= 1 && dist(q, p) < 0.9);
  const sp = g.springs.find(q => dist(q, p) < 2.4); if (sp) return { t: `${sp.by === 0 ? 'Garder' : 'Capter'} la source (+${Sim.SPRING} mana/s)`, p: sp, c: MINT, r: 4.5, go: () => { ord(l, 'move', { x: sp.x, z: sp.z }); if (sp.by !== 0) say('Reste seul autour pendant six secondes pour la capter.', 5); } };
  if (t) return { t: t.statue ? 'Prier : ' + gifts(t) : `Rituel : ${SPELL[t.gift].nom} en renfort`, p: t, c: SUN, r: 2.6, go: () => { ord(l, 'pray', { t }); say(t.statue ? `Ils prient pour apprendre : ${gifts(t)}. La chamane va quatre fois plus vite.` : `Long rituel pour ${SPELL[t.gift].nom}. Toutes les tribus vont l’entendre : protège tes fidèles.`, 7); } };
  if (tree) return { t: 'Couper du bois', p: tree, c: '#c89a63', go: () => { ord(l, 'harvest', {}); say('Ils apportent le bois là où il en manque.'); } };
  return { t: Sim.heightAt(g, p.x, p.z) > 0.4 && !g.walk[(Math.round(p.z) & (g.N - 1)) * g.N + (Math.round(p.x) & (g.N - 1))] ? 'Falaise : contourne par un col' : '', p, c: '#fff3df', go: () => ord(l, 'move', { x: p.x, z: p.z, calm: l.every(u => u.k === 'brave' || u.k === 'shaman' || u.k === 'spy') }) };
}
function about(px, py) { // sans sélection, on explique ce que l'on survole
  const p = V.pick(px, py); if (!p) return null; const b = bAt(p), t = g.totems.find(t => t.left && dist(t, p) < 2.4), q = g.springs.find(q => dist(q, p) < 2.4);
  if (q) return { t: `Source${q.by < 0 ? ' libre' : q.by ? ` des ${tribe(q.by)}` : ' à toi'} : +${Sim.SPRING} mana par seconde pour qui la tient`, c: MINT };
  if (t) return { t: t.statue ? `Statue, pour toi seul : enseigne ${gifts(t)}` : `Totem : ${t.n || 1} charge${t.n > 1 ? 's' : ''} de ${SPELL[t.gift].nom}, après un long rituel que tous entendent`, c: SUN };
  if (b && b.outpost) return { t: `Avant-poste des ${tribe(b.t)} : ils le rebâtiront si tu laisses la place libre`, c: RED }; return null;
}
const gifts = t => t.gifts.map(x => (x.b ? BUILD[x.id] : SPELL[x.id]).nom).join(' et ');
function command(px, py, q) { const a = plan(px, py, q); if (!a) return; snd('order'); mark(a.p, a.c, a.r); if (q) say('Ordre ajouté à la suite.', 2); a.go(); for (const u of sel) if (u.st === 'move' || u.st === 'idle') u.stay = 40; }
function click(px, py, shift, touch) {
  const p = V.pick(px, py);
  if (mode && p) {
    if (mode.spell) { const k = mode.spell; if (Sim.castOrder(g, 0, k, p.x, p.z, shift)) { snd('order'); mark(p, MINT, SPELL[k].r); const left = T().spells[k].n - Sim.pending(T().shaman, k); if (shift && left > 0) { mode.chain = true; say(`${SPELL[k].nom} : encore ${left}. Relâche Maj pour arrêter.`, 5); } else setMode(null); } else { snd('no'); say(k === 'teleport' ? 'Il faut viser un sol praticable.' : T().shaman && T().shaman.st === 'man' ? 'Hors de portée depuis la tour. Clic droit au sol pour en faire descendre la chamane.' : T().shaman && T().shaman.st === 'ride' ? 'Hors de portée d’ici.' : 'La chamane est indisponible.'); } }
    else { let br = shift && mode.crew ? mode.crew.filter(u => u.hp > 0 && u.t === 0) : [...sel].filter(u => u.k === 'brave'); if (!br.length) br = idle('brave').sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 5); const b = Sim.place(g, 0, mode.build, p.x, p.z, br, rot, shift); if (b) { snd('order'); if (!shift) setMode(null); else { mode.chain = true; mode.crew = br; say('Chantier ajouté à la suite. Relâche Maj pour arrêter.', 5); } if (!br.length) say('Chantier posé, mais personne n’est inactif. Sors des habitants avec « En hutte ».', 7); } else { snd('no'); say(!Sim.inLand(g, 0, p.x, p.z, mode.build === 'tower') ? mode.build === 'tower' ? 'Trop loin, même pour une tour.' : 'Trop loin de tes bâtiments. Pose d’abord une tour pour étendre ton territoire.' : mode.build === 'port' ? 'Le chantier naval se pose sur un terrain plat, près de l’eau.' : mode.build === 'tower' && Sim.crowded(g, 0, p.x, p.z) ? 'Trop près d’une autre de tes tours : espace-les.' : 'Terrain trop pentu, trop bas ou occupé.'); } }
    return;
  }
  const u = uAt(px, py, touch ? 30 : 22, u => u.t === 0 && !u.ghost), now = performance.now();
  if (u) {
    const dbl = lastClick.k === u.k && now - lastClick.t < 380; lastClick = { t: now, k: u.k };
    if (dbl) { const W = $('c').clientWidth, H = $('c').clientHeight; for (const q of mine(u.k)) if (!q.inB) { const s = V.toScreen(q.x, q.z, alt(q)); if (s && s.x > 0 && s.x < W && s.y > 0 && s.y < H) sel.add(q); } }
    else if (shift) sel.has(u) ? sel.delete(u) : sel.add(u); else { sel.clear(); sel.add(u); } selB = selV = null; snd('sel'); return;
  }
  if (touch && (sel.size || selV)) { command(px, py); return; }
  const v = vAt(px, py, true), b = bAt(p); if (!shift) sel.clear(); selV = v || null; selB = !v && b && b.t === 0 ? b : null; if (selV || selB) { snd('sel'); msgT = 0; } bars();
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
  ptr.delete(e.pointerId); if (pinch) { if (!ptr.size) pinch = null; return; } if (!drag) return; const d = drag; drag = null; $('box').hidden = true; if (e.type === 'pointercancel' || !running) return;
  if (d.moved && !d.touch && d.b === 0 && !mode) { if (!e.shiftKey) sel.clear(); selB = selV = null; const x0 = Math.min(d.x, e.clientX), x1 = Math.max(d.x, e.clientX), y0 = Math.min(d.y, e.clientY), y1 = Math.max(d.y, e.clientY); for (const u of g.units) if (u.t === 0 && !u.inB && !u.ghost) { const s = V.toScreen(u.x, u.z, alt(u) + 0.4); if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) sel.add(u); } if (sel.size) snd('sel'); }
  else if (!d.moved || mode && d.b === 0 && !d.touch) { if (d.b === 2) mode ? setMode(null) : command(e.clientX, e.clientY, e.shiftKey); else if (d.b === 0) click(e.clientX, e.clientY, e.shiftKey, d.touch); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mouse.in = false; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (running) cam.want = Sim.clamp((cam.want || cam.dist) * Math.exp(Sim.clamp(e.deltaY, -120, 120) * 0.0019), 12, 105); }, { passive: false });
function pan(r, f) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.tx = null; cam.x = wrap(cam.x + r * c + f * s); cam.z = wrap(cam.z - r * s + f * c); }
/* Barre de sorts : quatre familles, ordre fixe pendant toute la planète, sorts à apprendre verrouillés */
const FAM = [['Attaque', '#ff7a5e', ['blast', 'lightning', 'swarm', 'tornado', 'firestorm', 'angel']], ['Terrain', '#e0a64f', ['bridge', 'flatten', 'swamp', 'quake', 'erosion', 'volcano']], ['Tribu', '#7fb2ff', ['convert', 'shield', 'invis', 'rage', 'teleport']], ['Ruse', '#c79bff', ['hypno', 'ghost', 'arma']]];
const shown = k => T().allow.has(k) || T().spells[k].n || T().gifted && T().gifted.has(k) || g.camp && Sim.known(g.map, 's').includes(k);
const slots = () => FAM.flatMap(f => f[2]).filter(shown);
const SNAME = { blast: 'Souffle', convert: 'Rallier', lightning: 'Éclair', swarm: 'Essaim', invis: 'Invisible', shield: 'Bouclier', bridge: 'Pont', tornado: 'Tornade', swamp: 'Marais', flatten: 'Aplanir', quake: 'Séisme', hypno: 'Hypnose', ghost: 'Fantômes', teleport: 'Téléport', rage: 'Rage', erosion: 'Érosion', firestorm: 'Feu', angel: 'Ange', volcano: 'Volcan', arma: 'Arma' }, FIRST = ['blast', 'convert', 'lightning', 'bridge', 'swarm', 'shield', 'tornado', 'hypno', 'quake', 'firestorm', 'volcano', 'flatten'], DIG = '1234567890';
function sKeys() { // chaque sort garde sa touche ; un nouveau sort prend la première libre
  const l = slots(), m = {}, used = new Set(); for (const k of l) { const d = opt.skeys[k]; if (d && !used.has(d)) { m[k] = d; used.add(d); } }
  for (const k of [...FIRST.filter(k => l.includes(k)), ...l.filter(k => !FIRST.includes(k))]) if (!m[k]) { const d = [...DIG].find(d => !used.has(d)); if (!d) break; m[k] = d; used.add(d); } return m;
}
let sMap = {}, hoverS = null;
function bindKey(k, d) { const was = sMap[k], o = Object.keys(sMap).find(q => sMap[q] === d); if (o === k) return; opt.skeys = { ...opt.skeys, ...sMap, [k]: d }; if (o) { if (was) opt.skeys[o] = was; else delete opt.skeys[o]; } store.set('sporee-options', opt); barKey = ''; snd('order'); say(`${SPELL[k].nom} : touche ${d}.`, 4); bars(); }
const teacher = (id, b) => g.totems.find(t => t.statue && t.left && t.gifts.some(x => x.id === id && !!x.b === !!b));
function goLearn(id, b) { const t = teacher(id, b), n = (b ? BUILD[id] : SPELL[id]).nom; snd('no'); if (t) { V.focus(t.x, t.z); ping = { x: t.x, z: t.z, t: 5 }; mark(t, SUN, 2.8); say(`${n} s’apprend ici : envoie la chamane prier.`, 7); } else say(`${n} n’est pas encore connu.`); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!running && e.code === 'Tab' && screen === 'plan' && !$('ui').hidden) { e.preventDefault(); return $('scr').querySelector('[data-go=resume]').click(); }
  if (!running) { if (e.code === 'Escape' && !$('ui').hidden && screen !== 'home' && screen !== 'end') { screen === 'pause' || screen === 'plan' ? $('scr').querySelector('[data-go=resume]').click() : $('scr').querySelector('[data-go=back]').click(); } return; }
  if (e.code === 'Tab') { e.preventDefault(); return openPlan(); } keys[e.code] = 1; const d = /^Digit(\d)$/.exec(e.code); if (/^(Arrow|Space|Digit)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  const gk = GKEY.findIndex(k => k[0] === e.code), bk = ALLB.find(k => 'Key' + BKEY[k] === e.code);
  if (gk >= 0) return group(gk, e.shiftKey); if (bk) { if (T().builds.includes(bk)) setMode(mode && mode.build === bk ? null : { build: bk }); else if (teacher(bk, 1)) goLearn(bk, 1); return; } if (e.code === 'KeyF') return selectIdle(e.shiftKey ? 'army' : 'brave'); if (e.code === 'KeyB') return takeOut(5); if (e.code === 'KeyN') return setTuning(!tuning);
  if (d) { if (hoverS) return bindKey(hoverS, d[1]); const k = Object.keys(sMap).find(k => sMap[k] === d[1]); if (k && mode && mode.spell === k && mouse.in) click(mouse.x, mouse.y, e.shiftKey); else pickSpell(k); } else if (e.code === 'Escape') { if (tuning) setTuning(false); else if (mode) setMode(null); else if (sel.size || selB || selV) { sel.clear(); selB = selV = null; } else menu(); } else if (e.code === 'Space') selectKind('shaman');
  else { const k = e.key.toLowerCase(); if (k === 'p') pause(); else if (k === 'r') rot = (rot + Math.PI / 4) % (Math.PI * 2); else if (k === 'h') V.focus(T().base.x, T().base.z); }
});
addEventListener('keyup', e => { keys[e.code] = 0; if (e.key === 'Shift' && mode && mode.chain) setMode(null); }); addEventListener('blur', () => { keys = {}; }); addEventListener('resize', () => V.resize()); addEventListener('pagehide', saveGame); document.addEventListener('visibilitychange', () => { if (document.hidden && running) menu(); });

/* ---------- Interface ---------- */
function makeBars() {
  const f = [['shaman', 'Chamane'], ['brave', 'Fidèles'], ['warrior', 'Guerriers'], ['fire', 'Cracheurs'], ['preacher', 'Prêcheurs'], ['spy', 'Espions'], ['army', 'Armée']].filter(([k]) => k === 'shaman' || k === 'brave' || k === 'army' || g.builds.some(b => BUILD[b].trains === k));
  $('folk').innerHTML = f.map(([k, n]) => `<div><button data-k="${k}" title="${k === 'shaman' ? 'Santé en %. Clic : la rejoindre (Espace)' : k === 'army' ? 'Tous les combattants' : 'Clic : les 10 plus disponibles. Double-clic : tous'}">${ICON[k === 'fire' ? 'cracheur' : k]}<span>${n}</span><b>0</b></button>${k === 'shaman' ? '' : `<button data-i="${k}" title="Sélectionner les inactifs${k === 'brave' ? ' (F)' : k === 'army' ? ' (Maj + F)' : ''}" aria-label="${n} inactifs">0</button>`}</div>${k === 'brave' ? `<div><button data-h="1" title="Sortir 5 habitants, en laissant une personne par hutte (B)">${ICON.hut}<span>En hutte</span><b>0</b></button></div>` : ''}`).join('') + `<div id="grp">${GKEY.map((k, i) => `<button data-g="${i}" title="Groupe ${k[1]}. ${k[1]} : sélectionner. Maj + ${k[1]} ou clic droit : y ranger la sélection">${k[1]}</button>`).join('')}</div>`;
  $('folk').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => selectKind(b.dataset.k); b.ondblclick = () => selectKind(b.dataset.k, true); }); $('folk').querySelectorAll('[data-i]').forEach(b => { b.onclick = () => selectIdle(b.dataset.i); }); $('folk').querySelector('[data-h]').onclick = () => takeOut(5);
  $('folk').querySelectorAll('[data-g]').forEach(b => { b.onclick = e => group(+b.dataset.g, e.shiftKey || sel.size && !groups[b.dataset.g].some(u => u.hp > 0)); b.oncontextmenu = e => { e.preventDefault(); group(+b.dataset.g, true); }; });
  $('build').innerHTML = ALLB.filter(k => T().builds.includes(k) || g.camp && Sim.known(g.map, 'b').includes(k)).map(k => `<button class="${T().builds.includes(k) ? '' : 'locked'}" data-b="${k}" aria-label="${BUILD[k].nom}" title="${BUILD[k].nom} : ${BTIP[k]} (${BUILD[k].wood} bûches). Touche ${BKEY[k]}"><span class="k desk">${BKEY[k]}</span>${ICON[k]}<span class="n">${BSHORT[k]}</span><u>${T().builds.includes(k) ? '' : LOCK}</u></button>`).join('');
  $('build').querySelectorAll('button').forEach(b => b.onclick = () => !T().builds.includes(b.dataset.b) ? goLearn(b.dataset.b, 1) : setMode(mode && mode.build === b.dataset.b ? null : { build: b.dataset.b })); spellBar();
}
let barKey = '';
function spellBar() {
  const l = slots(); barKey = l.join(); sMap = sKeys(); for (const k in sMap) if (!opt.skeys[k] && !Object.values(opt.skeys).includes(sMap[k])) opt.skeys[k] = sMap[k]; hoverS = null; $('sinfo').hidden = true;
  $('spells').innerHTML = FAM.map(([n, c, ks]) => { const q = ks.filter(k => l.includes(k)); if (!q.length) return ''; const cols = l.length > 9 ? Math.ceil(q.length / 2) : q.length; return `<section style="--f:${c};--n:${cols}"><h3>${n}</h3><div>${q.map(k => `<button data-s="${k}" aria-label="${SPELL[k].nom}"><i class="f"></i><span class="k desk">${sMap[k] || ''}</span>${ICON[k]}<span class="t"></span><span class="n">${SNAME[k]}</span><u></u><em></em></button>`).join('')}</div></section>`; }).join('') + `<section style="--f:#ffcb4d;--n:1"><h3>Mana</h3><div><button id="manab" title="Partager le mana entre les sorts (N)"><span class="k desk">N</span>${S('<path d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z" fill="#8ff0dc" stroke="none"/><path d="M12 19h8M16 15v8" stroke="#1f4a45"/>')}<span class="n">Partage</span></button></div></section>`;
  $('manab').onclick = () => setTuning(!tuning);
  $('spells').querySelectorAll('[data-s]').forEach(b => { const k = b.dataset.s; b.onclick = () => pickSpell(k); b.oncontextmenu = e => { e.preventDefault(); T().allow.has(k) ? charge(k) : goLearn(k); }; b.onpointerenter = e => { if (e.pointerType !== 'touch') { hoverS = k; sinfo(); } }; b.onpointerleave = () => { hoverS = null; $('sinfo').hidden = true; }; });
}
function sinfo() { // fiche du sort survolé
  const k = hoverS, e = $('sinfo'); if (!k) return; const s = T().spells[k], D = SPELL[k], ok = T().allow.has(k), t = teacher(k), left = (D.cost - s.m) / (s.r || 1e-9);
  const h = `<b>${D.nom}</b><span>${ok || s.n ? `${s.n}/${D.max} prêt${s.n > 1 ? 's' : ''}${!ok ? '' : !s.on ? ', recharge coupée' : s.n < D.max ? `, suivant dans ${s.r ? secs(left) : '…'}${s.pr ? ' (priorité)' : ''}` : ''}` : t ? 'À apprendre devant une statue' : RARE.includes(k) ? 'Seulement par un totem' : 'Pas encore connu'}</span><p>${TIP[k][0].toUpperCase() + TIP[k].slice(1)}. ${D.cost} mana, portée ${D.range}.</p><small>${ok ? 'Clic droit : priorité, coupé, normal. ' : ''}Presse un chiffre pour choisir sa touche.</small>`; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } e.hidden = false;
}
$('mana').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return setTuning(false); if (b.dataset.p) { for (const k of T().allow) charge(k, PRE[b.dataset.p](k), true); snd('order'); say(`Partage du mana : ${b.dataset.p.toLowerCase()}.`, 3); } else charge(b.parentNode.dataset.r, +b.dataset.v); bars(); });
const LOCK = '<svg class="lock" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="#fff3df" stroke-width="1.800"/><rect x="3" y="7" width="10" height="7" rx="1.500" fill="#fff3df"/></svg>';
const short = s => s < 100 ? Math.ceil(s) : s < 600 ? Math.ceil(s / 60) + '′' : '···';
const secs = s => s >= 600 ? 'long' : s >= 100 ? Math.ceil(s / 60) + ' min' : Math.ceil(s) + ' s';
const txt = (e, v) => { v = '' + v; if (e.textContent !== v) e.textContent = v; };
function bars() {
  if (demo) return; const t = T(); if (slots().join() !== barKey) spellBar();
  $('spells').querySelectorAll('[data-s]').forEach(b => { const k = b.dataset.s, s = t.spells[k], m = SPELL[k].max, ok = t.allow.has(k), locked = !ok && !s.n, c = b.classList;
    c.toggle('ready', s.n > 0); c.toggle('locked', locked); c.toggle('off', ok && !s.on); c.toggle('pr', ok && s.on && !!s.pr); c.toggle('on', !!mode && mode.spell === k); b.querySelector('.f').style.transform = `scaleY(${locked || s.n >= m ? 0 : s.m / SPELL[k].cost})`;
    txt(b.querySelector('.t'), locked || s.n || !ok ? '' : !s.on ? '' : s.r ? short((SPELL[k].cost - s.m) / s.r) : '…'); txt(b.querySelector('em'), !ok ? '' : !s.on ? '❚❚' : s.pr ? '▲' : ''); const d = locked ? LOCK : ok ? Array.from({ length: m }, (_, i) => `<i${i < s.n ? ' class="x"' : ''}></i>`).join('') : `<i class="x"></i>`.repeat(Math.min(5, s.n)); if (b.dataset.d !== d) { b.dataset.d = d; b.querySelector('u').innerHTML = d; } });
  $('manab').classList.toggle('on', tuning); $('manab').classList.toggle('warn', !!t.idleMana && t.allow.size > 0); if (hoverS) sinfo();
  if (tuning) { const l = slots().filter(k => t.allow.has(k)).join(); if ($('mana').dataset.l !== l) { $('mana').dataset.l = l; manaPanel(); } $('mana').querySelectorAll('[data-r]').forEach(e => { const k = e.dataset.r, s = t.spells[k]; txt(e.querySelector('i'), s.n >= SPELL[k].max ? 'Plein' : !s.on ? `${s.n} prêt${s.n > 1 ? 's' : ''}` : `${s.n} prêt${s.n > 1 ? 's' : ''}, ${s.r ? secs((SPELL[k].cost - s.m) / s.r) : '…'}`); e.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', stateOf(s) === +b.dataset.v)); }); }
  $('build').querySelectorAll('button').forEach(b => b.classList.toggle('on', !!mode && mode.build === b.dataset.b));
  const n = {}; for (const u of g.units) if (u.t === 0 && !u.ghost) n[u.k] = (n[u.k] || 0) + 1; n.army = FIGHT.reduce((a, k) => a + (n[k] || 0), 0);
  const idl = { army: 0 }; for (const u of g.units) if (u.t === 0 && !u.ghost && u.st === 'idle' && !u.inB && !u.tgt) { idl[u.k] = (idl[u.k] || 0) + 1; if (FIGHT.includes(u.k)) idl.army++; }
  $('folk').querySelectorAll('[data-i]').forEach(b => { const v = idl[b.dataset.i] || 0; txt(b, v); b.classList.toggle('hot', v > 0); }); txt($('folk').querySelector('[data-h] b'), housed().length);
  $('folk').querySelectorAll('[data-g]').forEach(b => { const v = groups[b.dataset.g].filter(u => u.hp > 0 && u.t === 0).length, k = GKEY[b.dataset.g][1]; txt(b, v ? `${k} ${v}` : k); b.classList.toggle('hot', v > 0); });
  $('folk').querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k; txt(b.querySelector('b'), k === 'shaman' ? (t.shaman ? Math.ceil(t.shaman.hp / KIND.shaman.hp * 100) : Math.max(0, Math.ceil(t.respawn)) + ' s') : n[k] || 0); b.dataset.zero = n[k] ? 0 : 1; });
  { const cap = Math.min(t.room, g.popmax), full = t.pop >= cap, top = t.room >= g.popmax, huts = g.buildings.filter(b => b.t === 0 && b.type === 'hut' && b.done >= 1), rate = full ? 0 : huts.reduce((a, b) => a + Sim.birthRate(g, b), 0) * 60;
    txt($('sp'), `${t.pop}/${cap}`); txt($('sx'), top ? 'maximum' : `max ${g.popmax}`); $('sp').style.color = full ? (top ? 'var(--mint)' : 'var(--red)') : '';
    $('sp').parentNode.title = `${t.pop} habitants : ${t.faith || 0} fidèles et ${t.pop - (t.faith || 0)} combattant${t.pop - (t.faith || 0) > 1 ? 's' : ''} ou espions. La chamane ne compte pas.\n${cap} places aujourd’hui : 10 de base et ${t.room - 10} dans ${huts.length} hutte${huts.length > 1 ? 's' : ''}${t.room > g.popmax ? ', plafonnées' : ''}. Maximum sur cette planète : ${g.popmax}.\n${full ? (top ? 'Naissances arrêtées : seules les conversions des prêcheurs peuvent encore dépasser cette limite.' : 'Plus de place, les naissances sont arrêtées : bâtis ou agrandis des huttes.') : !huts.length ? 'Aucune naissance sans hutte.' : `Environ ${rate.toFixed(1).replace('.', ',')} naissance${rate >= 2 ? 's' : ''} par minute.`}`; } txt($('sm'), '+' + t.income.toFixed(1)); $('sm').parentNode.title = `Mana par seconde, produit par tes ${t.faith || 0} fidèles : 1 chacun en hutte, 0,75 au travail, 0,55 sans rien faire. Les combattants n’en donnent presque pas. Chaque source tenue ajoute ${Sim.SPRING} : tu en tiens ${g.springs.filter(q => q.by === 0).length} sur ${g.springs.length}.`; $('sm').style.color = t.idleMana && t.allow.size ? 'var(--red)' : ''; const fo = g.tribes.slice(1).map(q => `<i class="${q.out ? 'out' : ''}" style="--c:${V.COL[q.id]}" title="${tribe(q.id)}">${q.pop}</i>`).join(''); if ($('foes').innerHTML !== fo) $('foes').innerHTML = fo;
  showHint(); card(); if (msgT <= 0) { const c = {}; for (const u of sel) c[u.k] = (c[u.k] || 0) + 1; txt($('msg'), sel.size > 1 ? Object.keys(c).map(k => `${c[k]} ${KIND[k].nom.toLowerCase()}${c[k] > 1 ? 's' : ''}`).join(', ') : ''); }
}
/* Fiche du bâtiment ou de l'engin sélectionné */
let cardKey = '';
function card() {
  const b = selB, v = selV; $('card').hidden = !(b && b.type !== 'circle' || v); if ($('card').hidden) { cardKey = ''; return; }
  let title, text, g1 = [], act = [];
  if (v) { title = VEH[v.type].nom; text = `${v.inside.length}/${VEH[v.type].cap} à bord. Clic droit pour choisir la destination.`; if (v.inside.length) act = [['off', 'Débarquer ici']]; }
  else { const B = BUILD[b.type], n = b.inside.length; title = b.type === 'hut' && b.done >= 1 ? HUT.nom[b.lvl] : B.nom; act = [['raze', 'Démolir']];
    if (b.done < 1) { text = b.prep < 1 ? 'Les fidèles tassent le sol.' : b.wood < b.need ? `Bûches livrées : ${b.wood}/${b.need}.` : 'Les murs montent.'; g1 = [['Sol', b.prep], ['Bois', b.wood / b.need], ['Murs', b.done]]; act.unshift(['help', 'Envoyer 3 fidèles']); }
    else if (b.type === 'hut') { text = b.work ? 'Agrandissement en cours.' : b.lvl < 3 ? b.up >= 1 ? `Prête à s’agrandir : bûches ${b.pile}/3.` : `${n}/${HUT.cap[b.lvl]} habitants. Elle s’agrandira avec le temps.` : `${n}/${HUT.cap[3]} habitants. Taille maximale.`; text += T().pop >= Math.min(T().room, g.popmax) ? ' Tribu au complet : bâtis d’autres huttes.' : ` Prochaine naissance dans ${secs((1 - b.breed) / Sim.birthRate(g, b))}${n < HUT.cap[b.lvl] ? ', plus vite si tu la remplis' : ''}.`; g1 = [['Naissance', b.breed]]; if (b.lvl < 3) g1.push(['Agrandir', b.work || b.up]); if (Sim.pileNeed(g, b) > b.pile) act.unshift(['wood', 'Apporter du bois']); act.unshift(n < HUT.cap[b.lvl] ? ['fill', 'Peupler'] : ['empty', 'Vider']); }
    else if (B.trains) { text = `${n} en file. Clic droit au sol : point de ralliement.`; g1 = [['Formation', b.train / B.mana]]; act.unshift(['t1', 'Former 1'], ['t5', 'Former 5']); if (n) act.splice(2, 0, ['empty', 'Vider la file']); }
    else if (B.makes) { const c = Sim.vehiclesOf(g, b); text = `${n}/3 artisans, ${c}/3 ${B.makes === 'boat' ? 'barques' : 'ballons'}. Bûches ${b.pile}/${B.vwood}.`; g1 = [['Fabrication', b.craft]]; act.unshift(n < 3 ? ['fill', 'Affecter 2 fidèles'] : ['empty', 'Vider']); }
    else { const w = b.inside.some(u => u.k === 'shaman'), f = b.inside.some(u => u.k === 'fire'); text = `${w && f ? 'La chamane et un cracheur sont en haut.' : w ? 'La chamane est en haut, un cracheur peut la rejoindre.' : f ? 'Un cracheur monte la garde, la chamane peut le rejoindre.' : 'Place pour un cracheur et la chamane : sélectionne-les, puis clic droit ici.'}`; if (w) act.unshift(['down', 'Faire descendre la chamane']); if (T().shaman && !w) act.unshift(['up', 'Faire monter la chamane']); }
    if (b.hp < b.max * 0.97) g1.push(['Solidité', b.hp / b.max]); if (b.done >= 1 && b.hp < b.max * 0.95) act.unshift(['fix', 'Réparer']); }
  const key = title + act.map(a => a[0]) + g1.map(a => a[0]); if (key !== cardKey) { cardKey = key; $('card').innerHTML = `<h2>${title}</h2><p></p>${g1.map(a => `<label>${a[0]}<span class="g"><i></i></span><b></b></label>`).join('')}<div class="act">${act.map(a => `<button data-a="${a[0]}">${a[1]}</button>`).join('')}</div>`; }
  txt($('card').querySelector('p'), text); $('card').querySelectorAll('label').forEach((e, i) => { e.querySelector('i').style.width = g1[i][1] * 100 + '%'; txt(e.querySelector('b'), Math.floor(g1[i][1] * 100) + ' %'); });
}
const free = (p, n) => idle('brave').sort((a, b) => dist(a, p) - dist(b, p)).slice(0, n);
$('card').addEventListener('click', e => {
  const a = e.target.dataset.a, b = selB; if (!a) return; snd('order'); const send = (n, st) => { const l = free(b, n); if (!Sim.order(g, l, st, { b })) say('Aucun fidèle inactif. Sors des habitants avec « En hutte ».', 6); };
  if (a === 'off') { if (selV.y > 1) { selV.goal = null; selV.land = true; say('Le ballon descend.'); } else if (!Sim.unload(g, selV)) say('Aucune terre assez proche.'); }
  else if (a === 'up') Sim.order(g, [T().shaman], 'man', { b }); else if (a === 'down') { const q = Sim.door(b, 1.5); Sim.order(g, [T().shaman], 'move', { x: q.x, z: q.z, calm: 1 }); }
  else if (a === 'raze') b.razed = true; else if (a === 'help') send(3, 'build'); else if (a === 'fix') send(2, 'repair'); else if (a === 'wood') send(3, 'harvest'); else if (a === 't1') send(1, 'train'); else if (a === 't5') send(5, 'train');
  else if (a === 'fill') send(b.type === 'hut' ? HUT.cap[b.lvl] - b.inside.length : 2, 'enter'); else if (a === 'empty') { const l = [...b.inside]; Sim.order(g, l, 'move', { x: b.x + Math.sin(b.rot) * (b.r + 3), z: b.z + Math.cos(b.rot) * (b.r + 3), calm: 1 }); sel.clear(); l.forEach(u => sel.add(u)); if (b.type === 'hut') { b.closed = true; setTimeout(() => { b.closed = false; }, 20000); } }
});
/* ---------- Itinéraire ----------
   L'étape en cours vient de guide.js. Chaque étape donne un lieu (balise et points lumineux) et une condition de réussite, retenue une fois atteinte. */
const fighters = () => FIGHT.reduce((a, k) => a + mine(k).length, 0), atMap = ([x, z]) => { const K = PLAN[setup.map].k; return !K || K === 1 ? { x, z } : { x: 128 + (x - 64) * K, z: 128 + (z - 64) * K }; };
const byDist = l => l.sort((a, b) => dist(a, T().base) - dist(b, T().base))[0], cellOf = p => (Math.round(p.z) & (g.N - 1)) * g.N + (Math.round(p.x) & (g.N - 1));
const WHOT = w => g.tribes.find(q => q.id && q.who === w);
const STEP = { // type : [réussite, lieu, compteur]
  wild: n => [T().converted >= n, byDist(g.units.filter(u => u.t === WILD && g.comp[cellOf(u)] === g.comp[cellOf(T().base)])), [T().converted, n]],
  huts: n => { const c = g.buildings.filter(b => b.t === 0 && b.type === 'hut' && b.done >= 1).length; return [c >= n, null, [c, n]]; },
  learn: k => { const t = g.totems.find(t => t.statue && t.k === k); return [!t || !t.left, t, null]; },
  build: k => [g.buildings.some(b => b.t === 0 && b.type === k && b.done >= 1) || !T().builds.includes(k) && !teacher(k, 1), null, null],
  army: n => [(T().topArmy || 0) >= n, null, [fighters(), n]],
  pop: n => [(T().topPop || 0) >= n, null, [T().pop, n]],
  outpost: w => { const l = g.buildings.filter(b => b.outpost && b.t !== 0 && (!w || b.home === (WHOT(w) || {}).id)), any = g.buildings.some(b => b.outpost && b.t === 0 && (!w || b.home === (WHOT(w) || {}).id)); return [any || !l.length, byDist(l), null]; },
  spring: k => { const p = g.springs.find(p => p.k === k); return [!p || p.by === 0, p, null]; },
  hold: k => { const p = g.sites[k]; return [!p || g.buildings.some(b => b.t === 0 && b.type === 'tower' && b.done >= 1 && dist(b, p) < 11), p, null]; },
  reach: q => { const p = Sim.reachable(g, { x: atMap(q).x, z: atMap(q).z }, atMap(q).x, atMap(q).z); return [g.comp[cellOf(p)] === g.comp[cellOf(T().base)] || g.units.some(u => u.t === 0 && !u.inB && dist(u, p) < 9), p, null]; },
  rite: k => { const t = g.totems.find(t => !t.statue && t.k === k); return [!t || !t.left || (T().rites || 0) > 0, t, null]; },
  beat: w => { const t = WHOT(w); return [!t || t.out, t && byDist(g.buildings.filter(b => b.t === t.id)) || t && t.base, null]; },
  win: () => { const t = g.tribes.filter(q => q.id && !q.out).sort((a, b) => a.pop - b.pop)[0]; return [false, t && t.base, null]; }
};
let route = [], cur = null, trailT = 0, more = false;
function plotRoute() { const F = GUIDE[setup.map], here = setup.who; route = F.steps.map((q, i) => ({ i, type: q[0], arg: q[1], title: rn(q[2]), why: rn(q[3]) })).filter(q => !(q.type === 'learn' && !g.camp) && !(q.type === 'beat' && !here.includes(q.arg)) && !(q.type === 'outpost' && q.arg && !here.includes(q.arg))); if (!route.some(q => q.type === 'win' || q.type === 'beat')) route.push({ i: 99, type: 'win', arg: 0, title: 'Élimine les tribus rivales', why: 'La plus affaiblie d’abord.' }); g.doneSteps = g.doneSteps || {}; }
function showHint(reset) {
  if (reset) { plotRoute(); $('hint').dataset.n = ''; } cur = null;
  for (const q of route) { if (g.doneSteps[q.i]) continue; const [ok, at, n] = STEP[q.type](q.arg); if (ok) { g.doneSteps[q.i] = 1; if (g.time > 3) { snd('built'); $('hint').dataset.n = ''; } continue; } cur = { ...q, at, n }; break; }
  const h = $('hint'); if (h.classList.contains('alarm') && hintT > 0) return; if (!cur) { h.hidden = true; return; }
  const no = route.findIndex(q => q.i === cur.i) + 1, key = [no, cur.n, !!cur.at, more].join(); h.hidden = false; h.classList.remove('alarm'); hintT = 1e9; if (h.dataset.n === key) return; h.dataset.n = key;
  h.innerHTML = `<b>${no}/${route.length} · ${cur.title}${cur.n ? ` (${Math.min(cur.n[0], cur.n[1])}/${cur.n[1]})` : ''}</b><small>${cur.why}</small><span class="go2">${cur.at ? '<button data-h="see">Voir</button>' : ''}<button data-h="plan">Plan (Tab)</button><button data-h="skip">Passer</button></span>`;
}
function guideStep(dt) { // balise et points lumineux de la chamane jusqu'à l'objectif
  view.goal = opt.guide && !demo && cur && cur.at ? { x: cur.at.x, z: cur.at.z, up: { learn: 5, rite: 5.6, outpost: 5.6, beat: 5 }[cur.type] } : null; if (!view.goal) { view.trail = null; return; }
  if ((trailT -= dt) > 0) return; trailT = 1; const s = T().shaman && !T().shaman.inB ? T().shaman : T().base, q = Sim.reachable(g, s, cur.at.x, cur.at.z); if (g.comp[cellOf(cur.at)] && g.comp[cellOf(cur.at)] !== g.comp[cellOf(s)]) { view.trail = null; return; }
  g.fieldN = Math.max(1, g.fieldN || 0); const f = Sim.field(g, q.x, q.z), l = []; let x = Math.round(s.x), z = Math.round(s.z);
  for (let n = 0; n < 400; n++) { if (n % 2 === 0) l.push({ x, z }); let b = f[cellOf({ x, z })], bx = 0, bz = 0; if (!b || b > 65000) break; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = f[cellOf({ x: x + i, z: z + j })]; if (v < b) { b = v; bx = i; bz = j; } } if (!bx && !bz) break; x += bx; z += bz; }
  view.trail = l;
}
/* Conseils de la chamane : un seul à la fois, jamais deux fois de suite le même */
const told = {}, seen = {}; let tipT = 12;
function advise(dt) {
  if (!opt.tips || (tipT -= dt) > 0 || msgT > 0) return; tipT = 2; const t = T(), army = fighters(), tell = (k, s, p, wait = 150) => { if (told[k] && g.time - told[k] < wait && g.time >= told[k]) return false; told[k] = g.time; say(s, 8); if (p) ping = { x: p.x, z: p.z, t: 8 }; tipT = 16; return true; };
  const siteOf = p => { const q = g.sites.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]; return q && dist(q, t.base) < 60 ? q : null; };
  for (const q of g.tribes) if (q.id && !q.out) { const B = q.brain, l = g.units.filter(u => u.t === q.id && FIGHT.includes(u.k) && u.st !== 'man' && !u.post), n = l.length, goal = B.attacking && B.phase === 1 ? B.goal : null; seen[q.id] = Math.max(n, (seen[q.id] || 0) * 0.995);
    if (goal && goal.t === 0 && n > 2) { const m = l[Math.floor(n / 2)], w = siteOf(goal); if (tell('wave' + q.id + B.wave, `Les ${tribe(q.id)} marchent sur toi, ${n} combattants environ. ${w ? `Attends-les vers ${w.nom}.` : 'Rassemble ton armée près de tes huttes.'}`, m, 60)) return; }
    if (goal && goal.t > 0 && army >= 6 && tell('duel' + q.id, `Les ${tribe(q.id)} attaquent les ${tribe(goal.t)}. Leur base est mal gardée : c’est le moment.`, q.base, 240)) return;
    if (n < 5 && seen[q.id] > 10 && army >= 10 && tell('weak' + q.id, `Les ${tribe(q.id)} n’ont presque plus d’armée. Attaque avant qu’elles ne se relèvent.`, q.base, 240)) { seen[q.id] = n; return; } }
  if (t.pop >= t.room - 1 && t.room < g.popmax && g.time > 60 && !g.buildings.some(b => b.t === 0 && b.type === 'hut' && b.done < 1) && tell('room', 'Plus de place : bâtis des huttes, ta tribu ne grandit plus.', null, 120)) return;
  const idl = idle('brave').filter(u => u.idle > 14); if (idl.length >= 5 && tell('idle', `${idl.length} fidèles n’ont rien à faire. Touche F pour les prendre, puis une hutte, un camp ou une prière.`, idl[0], 160)) return;
  const tw = g.buildings.find(b => b.t === 0 && b.type === 'tower' && b.done >= 1 && !b.inside.length); if (tw && idle('fire').length && tell('tower', 'Une de tes tours est vide. Envoie-lui un cracheur : clic droit sur la tour.', tw, 200)) return;
  const sp = g.springs.filter(p => p.by < 0 && g.comp[cellOf(p)] === g.comp[cellOf(t.base)] && dist(p, t.base) < 50)[0]; if (sp && army >= 4 && g.time > 150 && tell('spring', 'Une source libre près de chez toi : +5 mana par seconde pour qui la tient.', sp, 300)) return;
  if (t.idleMana && t.allow.size > 2 && tell('mana', 'Ton mana se perd : tous les sorts sont pleins ou coupés. Lance-en, ou touche N pour le répartir.', null, 240)) return;
}
function alarm(e) { ping = { x: e.x, z: e.z, t: 8 }; snd('alert'); const h = $('hint'); h.hidden = false; h.classList.add('alarm'); h.innerHTML = 'On t’attaque<small>Clique ici pour y aller</small>'; h.dataset.n = 'x'; hintT = 6; }
$('hint').onclick = e => { const a = e.target.dataset.h; if ($('hint').classList.contains('alarm')) { if (ping) V.focus(ping.x, ping.z); } else if (a === 'plan') openPlan(); else if (a === 'skip' && cur) { g.doneSteps[cur.i] = 1; $('hint').dataset.n = ''; snd('sel'); showHint(); } else if (cur && cur.at) V.focus(cur.at.x, cur.at.z); };
const mc = $('map').getContext('2d'), off = document.createElement('canvas'); off.width = off.height = 128; const oc = off.getContext('2d'); let im = oc.createImageData(128, 128);
const shades = {}, shade = (c, k, a) => shades[c + k] || (shades[c + k] = `rgb(${hex(c).map(v => Math.round(v * k + a))})`);
function minimap() {
  const pal = palette(g.biome);
  const N = g.N; if (off.width !== N) { off.width = off.height = N; im = oc.createImageData(N, N); }
  for (let i = 0; i < N * N; i++) { const h = g.H[i], k = i * 4; let c = h < -1 ? pal[7] : h < 0.05 ? pal[6] : h < 0.4 ? pal[1] : h < 2.2 ? pal[2] : h < 4 ? pal[3] : pal[5]; if (g.road && g.road[i] > 110 && h > 0.1) c = [232, 204, 152]; if (h > 0.4 && !g.walk[i]) c = [c[0] * 0.35, c[1] * 0.3, c[2] * 0.35]; if (g.S[i] > 0.4) c = [70, 50, 52]; if (g.L[i] > 0.1) c = [255, 110, 30]; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; }
  oc.putImageData(im, 0, 0); const s = 296 / N; mc.save(); mc.clearRect(0, 0, 296, 296); mc.beginPath(); mc.arc(148, 148, 148, 0, 7); mc.clip(); mc.translate(148, 148); mc.rotate(cam.yaw); mc.scale(s, s); mc.imageSmoothingEnabled = false;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mc.drawImage(off, wd(0, -cam.x) + i * N - 0.5, wd(0, -cam.z) + j * N - 0.5);
  const dot = (p, c, r) => { mc.fillStyle = c; mc.beginPath(); mc.arc(wd(cam.x, p.x), wd(cam.z, p.z), r * (N > 128 ? 1.6 : 1), 0, 7); mc.fill(); };
  for (const b of g.buildings) { if (b.outpost) dot(b, '#fff', 4.6); dot(b, shade(V.COL[b.t], 0.72, 0), b.outpost ? 3.4 : 2.6); } for (const t of g.totems) if (t.left) dot(t, t.statue ? '#8ff0dc' : '#ff9a3c', 3); if (cur && cur.at) { mc.strokeStyle = '#ffcb4d'; mc.lineWidth = 2; mc.beginPath(); mc.arc(wd(cam.x, cur.at.x), wd(cam.z, cur.at.z), (5 + Math.sin(g.time * 4)) * (N > 128 ? 1.6 : 1), 0, 7); mc.stroke(); } for (const p of g.springs) { dot(p, '#0b3d3a', 4); dot(p, p.by < 0 ? '#8ff0dc' : V.COL[p.by], 2.8); } for (const v of g.vehicles) dot(v, V.COL[v.t], 2);
  for (const u of g.units) if (!u.inB && !(u.t && u.inv > 0)) dot(u, u.t === Sim.WILD ? '#fff6d8' : shade(V.COL[u.t], 0.5, 128), u.k === 'shaman' ? 2.4 : 1.1);
  if (ping && ping.t > 0) { mc.strokeStyle = '#ff6a5e'; mc.lineWidth = 2; mc.beginPath(); mc.arc(wd(cam.x, ping.x), wd(cam.z, ping.z), 3 + (ping.t * 6) % 9, 0, 7); mc.stroke(); }
  mc.restore(); mc.strokeStyle = '#fff3df'; mc.lineWidth = 3; { const q = 128 / N; mc.strokeRect(148 - 20 * q, 148 - 16 * q, 40 * q, 30 * q); }
}
$('map').addEventListener('pointerdown', e => { const r = $('map').getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * g.N, y = ((e.clientY - r.top) / r.height - 0.5) * g.N, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); V.focus(wrap(cam.x + x * c + y * s), wrap(cam.z - x * s + y * c)); });
function pause() { paused = !paused; $('pause').textContent = paused ? 'Reprendre' : 'Pause'; }
$('pause').onclick = pause; $('spd').onclick = () => { speed = speed % 3 + 1; $('spd').textContent = 'x' + speed; }; $('menub').onclick = menu; $('planb').onclick = openPlan;
function finish() { over = true; dropSave(); if (g.winner === 0 && setup.camp) { prog.won[setup.map] = Math.max(prog.won[setup.map] ?? 0, opt.level); store.set('sporee-campagne', prog); } const cur = g; setTimeout(() => { if (g !== cur) return; running = false; show('end'); }, 2600); }

/* ---------- Événements du moteur ---------- */
function event(e) {
  if (!e.ui) V.fx(e); if (demo) return;
  if (e.x == null || dist(e, cam) < 40) snd({ dust: '', drop: '', alert: '', cast: '' }[e.t] ?? e.t);
  if (e.t === 'learn' && e.tribe === 0) { makeBars(); snd('totem'); $('hint').dataset.n = ''; say(`Savoir acquis : ${gifts(e)}.`, 8); }
  if (e.t === 'omen') { snd('omen'); if (g.buildings.some(b => b.t === 0 && dist(b, e) < 9) || g.units.some(u => u.t === 0 && dist(u, e) < 7)) { ping = { x: e.x, z: e.z, t: 4 }; say(`${SPELL[e.spell].nom} des ${tribe(e.tribe)} ! Écarte-toi du cercle rouge.`, 3); } }
  if (e.t === 'last') { ping = { x: e.x, z: e.z, t: 10 }; snd('omen'); say(`Les ${tribe(e.tribe)} sont condamnées et lancent leur dernier assaut !`, 8); }
  if (e.t === 'surrender') say(e.to === 0 ? `Les ${tribe(e.tribe)} se rendent et rejoignent ta tribu !` : `Les ${tribe(e.tribe)} se rendent aux ${tribe(e.to)}.`, 8);
  if (e.t === 'spring') { if (e.tribe === 0) { snd('totem'); say(`Source captée : +${Sim.SPRING} mana par seconde.`, 5); } else if (e.old === 0) { ping = { x: e.x, z: e.z, t: 8 }; snd('alert'); say(`Les ${tribe(e.tribe)} t’ont pris une source !`, 6); } }
  if (e.t === 'outpost' && e.old) { snd('totem'); say(e.tribe === 0 ? `Avant-poste des ${tribe(e.old)} détruit. Pose ta tour à sa place avant qu’elles ne reviennent.` : `Un avant-poste des ${tribe(e.old)} est tombé.`, 8); $('hint').dataset.n = ''; }
  if (e.t === 'rite') { ping = { x: e.x, z: e.z, t: 12 }; snd('omen'); say(e.tribe ? `Les ${tribe(e.tribe)} commencent un rituel au totem (${SPELL[e.gift].nom}). Va les interrompre !` : `Ton rituel résonne sur toute la planète : les autres tribus arrivent !`, 9); }
  if (e.t === 'alert') alarm(e); else if (e.t === 'toofar') say('La chamane ne peut pas s’approcher assez.');
  else if (e.t === 'shamandead') { const q = e.by != null && e.by !== e.tribe && T().spells; if (e.tribe === 0) say('Ta chamane est tombée. Elle renaît dans le rond de sorcières.', 6); else if (e.by === 0) say(`La chamane des ${tribe(e.tribe)} est tombée !`, 6); }
  else if (e.t === 'totem') { if (e.tribe === 0) { (T().gifted = T().gifted || new Set()).add(e.gift); say(`Le totem t’offre : ${SPELL[e.gift].nom}, à garder pour le bon moment.`, 7); } else say(`Les ${tribe(e.tribe)} ont reçu un don du totem : ${SPELL[e.gift].nom.toLowerCase()}.`, 6); }
  else if (e.t === 'out' && e.tribe) say(`Les ${tribe(e.tribe)} ont disparu.`, 7); else if (e.t === 'built' && e.tribe === 0 && e.lvl) say(`Agrandissement terminé : ${HUT.nom[e.lvl].toLowerCase()}.`, 3); else if (e.t === 'launch' && e.tribe === 0) say(`${VEH[e.type].nom} prête à l’embarquement.`.replace('Ballon prête', 'Ballon prêt'), 5);
}

/* ---------- Boucle ---------- */
function frame(dt) {
  if (running) { const s = cam.dist * dt * 0.95; if (keys.KeyW || keys.ArrowUp) pan(0, -s); if (keys.KeyS || keys.ArrowDown) pan(0, s); if (keys.KeyA || keys.ArrowLeft) pan(-s, 0); if (keys.KeyD || keys.ArrowRight) pan(s, 0); if (keys.KeyQ) cam.yaw += dt * 1.6; if (keys.KeyE) cam.yaw -= dt * 1.6; }
  else if (demo) { cam.yaw += dt * 0.07; if (screen === 'look') { const b = T().base; V.focus(b.x, b.z); cam.want = 27; } else { cam.tx = null; cam.x = wrap(cam.x + dt * 0.6); cam.z = wrap(cam.z + dt * 0.3); if (cam.dist < 60 && !cam.want) cam.want = 66; } }
  if (demo || running && !paused) { for (let i = 0; i < (demo ? 1 : speed); i++) Sim.step(g, dt); if (demo && g.winner != null) launch(true); }
  for (const e of g.fx) event(e); g.fx.length = 0; for (const u of sel) if (u.hp <= 0 || u.t !== 0 || u.st === 'ride') sel.delete(u); if (selB && (selB.hp <= 0 || selB.t !== 0)) selB = null; if (selV && selV.hp <= 0) selV = null;
  view.land = mode && mode.build && !demo ? mode.build === 'tower' ? 'tower' : 'all' : null; view.path = null; if (!demo) { const w = []; for (const u of sel) if (u.q && u.q.length) for (const o of u.q) { const p = o.o.b || o.o.t || o.o.target || o.o; if (p.x != null && w.length < 40 && !w.some(q => dist(p, q) < 1.6)) w.push(p); } if (w.length) view.path = w; }
  if (!demo && running && (saveT -= dt) <= 0) { saveT = g.N > 128 ? 40 : 20; if (!g.jobs.length) saveGame(); }
  view.cursor = view.range = view.ghost = null; { const p = [...sel].find(u => u.k === 'preacher'); if (p && !demo) view.range = { x: p.x, z: p.z, r: Sim.PREACH }; } if (selB && selB.type === 'tower' && selB.done >= 1) view.range = { x: selB.x, z: selB.z, r: Sim.TOWER }; view.selB = selB; view.selV = selV; msgT -= dt; if (ping) ping.t -= dt; if (!demo && running && (hintT -= dt) <= 0) { if ($('hint').classList.contains('alarm')) { $('hint').classList.remove('alarm'); $('hint').dataset.n = ''; } else $('hint').hidden = true; }
  $('tip').style.transform = `translate(${mouse.x + 16}px,${mouse.y + 18}px)`;
  if (pin) { pin.t -= dt; if (pin.t <= 0) pin = null; else view.cursor = { x: pin.x, z: pin.z, r: pin.r * (0.5 + pin.t), col: pin.col }; }
  if (mode && !demo) { const p = mouse.in && V.pick(mouse.x, mouse.y), sh = T().shaman; if (mode.spell) { if (!T().spells[mode.spell].n) setMode(null); else { const rr = sh ? Sim.castRange(g, sh, mode.spell) : 0; if (sh) view.range = { x: sh.x, z: sh.z, r: rr }; if (p) view.cursor = { x: p.x, z: p.z, r: SPELL[mode.spell].r, col: sh && dist(sh, p) <= rr ? '#8ff0dc' : '#ffcb4d' }; } } else if (p) { const ok = Sim.canPlace(g, mode.build, p.x, p.z, 0); view.ghost = { type: mode.build, x: p.x, z: p.z, ok, rot }; view.cursor = { x: p.x, z: p.z, r: BUILD[mode.build].r + 0.4, col: ok ? '#8dffb0' : '#ff6a5e' }; } }
  if (!demo && running) { guideStep(dt); advise(dt); } else view.goal = view.trail = null;
  V.draw(g, dt, view); if ((uiT -= dt) <= 0) { uiT = 0.15; if (!demo) { bars(); minimap(); const hv = running && mouse.in && !mode && !drag && matchMedia('(hover:hover)').matches, a = !hv ? null : sel.size || selV || selB ? plan(mouse.x, mouse.y) : about(mouse.x, mouse.y), e = $('tip'); e.hidden = !(a && a.t); if (a && a.t) { txt(e, a.t); e.style.background = a.c; } } } if (!demo && g.winner != null && !over) finish();
}
window.SPOREE = { frame, launch, setup, opt, manual: false, sel, show, get g2() { return g; } };
let ok3d = true; setup.map = nextMap();
wear(); try { V.init(cv); if (!opt.hd) V.quality = 0; launch(true); show('home', false); } catch (e) { ok3d = false; $('scr').innerHTML = '<h1>Sporée</h1><p>Ce navigateur n’affiche pas la 3D (WebGL 2). Essaie avec un navigateur récent, accélération matérielle activée.</p>'; console.error(e); }
let prev = performance.now(), broken = 0;
requestAnimationFrame(function loop(t) { const dt = Math.min(0.05, Math.max(0.001, (t - prev) / 1000)); prev = t; requestAnimationFrame(loop);
  if (ok3d && !window.SPOREE.manual) try { frame(dt); broken = 0; } catch (e) { if (!broken++) { console.error(e); saveGame(); say('Petit accroc corrigé, la partie continue.', 4); } } // une erreur isolée ne fige plus le jeu
});
}
