/* Sporée : menus, commandes, interface, son. */
{
'use strict';
const $ = id => document.getElementById(id), { SPELL, BUILD, KIND, VEH, HUT, MAPS, UNLOCK, ALLS, ALLB, WILD, dist, wd, wrap } = Sim, V = View, cam = V.cam;
const TRIBE = ['Lactaires', 'Amanites', 'Girolles', 'Cortinaires'], LEVELS = ['Paisible', 'Normal', 'Féroce'];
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
const TIP = { blast: 'projette les ennemis au loin', convert: 'rallie les sauvages à ta tribu', lightning: 'frappe un point et tue presque tout', swarm: 'un nuage d’insectes pique et disperse l’ennemi', invis: 'cache tes unités jusqu’à ce qu’elles attaquent', shield: 'protège tes unités, surtout contre la magie', bridge: 'fait surgir un passage depuis la chamane', tornado: 'emporte unités et bâtiments', swamp: 'piège mortel, même pour les tiens', flatten: 'nivelle le sol à la hauteur visée', quake: 'fend le sol, les bâtiments s’effondrent', hypno: 'retourne sept ennemis pendant 28 secondes', ghost: 'six leurres qui attirent les coups', teleport: 'emmène la chamane et ses voisins très loin', rage: 'double les dégâts de tes combattants', erosion: 'fait sombrer un pan de terre dans la mer', firestorm: 'fait tomber une pluie de météores', angel: 'une créature ailée fauche les ennemis un à un', volcano: 'dresse un cratère, la lave suit la pente', arma: 'convoque toutes les tribus pour un combat à mort' };
const BTIP = { hut: 'fait naître des fidèles et s’agrandit deux fois', war: 'forme des guerriers, solides au corps à corps', fire: 'forme des cracheurs de feu, qui tirent de loin', temple: 'forme des prêcheurs, qui convertissent l’ennemi', tower: 'poste un cracheur en hauteur', spy: 'forme des espions déguisés, qui sabotent les bâtiments', port: 'fabrique des barques de cinq places, près de l’eau', hangar: 'fabrique des ballons de trois places' };
const BSHORT = { hut: 'Hutte', war: 'Camp', fire: 'Fosse', temple: 'Temple', tower: 'Tour', spy: 'Repaire', port: 'Port', hangar: 'Ballons' };

/* ---------- Réglages et progression (dans ce navigateur) ---------- */
const store = { get(k, d) { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const opt = store.get('sporee-options', { snd: true, mus: true, hd: true, level: 1 }), prog = store.get('sporee-campagne', { won: {} });
const unlocked = i => i === 0 || prog.won[i - 1] != null;

let g, setup = { camp: true, map: 0, foes: 1 }, running = false, paused = false, speed = 1, sel = new Set(), selB = null, selV = null, mode = null, rot = 0, mouse = { x: 0, y: 0, in: false }, msgT = 0, over = false, demo = true, keys = {}, uiT = 0, hintN = 0, hintT = 0, ping = null, lastClick = { t: 0 };
const view = { sel, cursor: null, range: null, ghost: null, selB: null, selV: null, me: null };

/* ---------- Son et musique synthétisés ---------- */
let AC = null, last = {};
function snd(kind) {
  if (!AC || !opt.snd) return; const now = AC.currentTime; if (last[kind] && now - last[kind] < 0.07) return; last[kind] = now;
  const tone = (f, f2, d, type, vol, at = 0) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + at + d); a.gain.setValueAtTime(vol, now + at); a.gain.exponentialRampToValueAtTime(0.0008, now + at + d); o.connect(a).connect(AC.destination); o.start(now + at); o.stop(now + at + d); };
  const noise = (d, f, vol) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length); const s = AC.createBufferSource(), l = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.value = f; a.gain.value = vol; s.connect(l).connect(a).connect(AC.destination); s.start(); };
  ({ order: () => tone(420, 620, 0.09, 'triangle', 0.07), sel: () => tone(560, 700, 0.07, 'sine', 0.07), no: () => tone(190, 120, 0.18, 'square', 0.04), hit: () => noise(0.06, 1800, 0.05), blast: () => { noise(0.35, 900, 0.35); tone(300, 60, 0.3, 'sine', 0.25); }, bolt: () => { noise(0.7, 3500, 0.5); tone(90, 30, 0.6, 'sawtooth', 0.2); }, quake: () => { noise(1.6, 180, 0.9); }, boom: () => { noise(0.5, 500, 0.4); }, convert: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.09, i * 0.08)), built: () => [392, 523].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.1, i * 0.1)), charged: () => tone(880, 1320, 0.15, 'sine', 0.04), fall: () => noise(0.7, 400, 0.4), die: () => tone(500, 140, 0.2, 'triangle', 0.05), splash: () => noise(0.25, 1200, 0.12), wind: () => noise(1.5, 500, 0.3), alert: () => { tone(330, 330, 0.18, 'square', 0.05); tone(262, 262, 0.25, 'square', 0.05, 0.2); }, swarm: () => tone(170, 210, 0.9, 'sawtooth', 0.04), teleport: () => tone(300, 1500, 0.45, 'sine', 0.09), hypno: () => [440, 466, 440, 415].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.08, i * 0.12)), ghost: () => tone(700, 180, 0.7, 'sine', 0.06), shield: () => tone(260, 780, 0.4, 'triangle', 0.08), invis: () => tone(900, 300, 0.5, 'sine', 0.06), rage: () => tone(110, 220, 0.5, 'sawtooth', 0.09), angel: () => { tone(80, 55, 1.6, 'sawtooth', 0.12); noise(1.2, 300, 0.3); }, arma: () => { noise(2.2, 160, 0.9); [98, 131, 165].forEach((f, i) => tone(f, f, 1.6, 'sawtooth', 0.07, i * 0.15)); }, reap: () => tone(620, 90, 0.25, 'sawtooth', 0.08), launch: () => [330, 494].forEach((f, i) => tone(f, f, 0.25, 'triangle', 0.1, i * 0.12)), totem: () => [330, 440, 554, 659].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.1, i * 0.12)) }[kind] || (() => {}))();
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
  g = Sim.newGame({ map: m, level: opt.level, foes: camp || isDemo ? 9 : setup.foes, demo: isDemo, spells: camp && !isDemo ? Sim.known(m, 's') : ALLS, builds: camp && !isDemo ? Sim.known(m, 'b') : ALLB, ease: camp && m === 0 ? 1 : 0, seed: camp || isDemo ? 0 : 1 + Math.floor(Math.random() * 1e6) });
  sel.clear(); selB = selV = null; mode = null; over = false; hintN = 0; hintT = 0; ping = null; msgT = 0; $('msg').textContent = ''; paused = false; $('pause').textContent = 'Pause'; V.clear(); view.me = isDemo ? null : 0; V.offset = isDemo ? 0.2 : 0;
  const b = g.tribes[0].base; cam.x = b.x; cam.z = b.z + (isDemo ? 8 : 3); cam.yaw = 0; cam.dist = isDemo ? 66 : 34; cam.tx = null; $('hud').hidden = isDemo; window.SPOREE.g = g;
  if (!isDemo) { sel.add(g.tribes[0].shaman); makeBars(); running = true; $('ui').hidden = true; $('hud').classList.remove('back'); showHint(true); bars(); } else running = false;
}
const T = () => g.tribes[0], mine = k => g.units.filter(u => u.t === 0 && u.k === k && u.hp > 0 && !u.ghost);
const FIGHT = ['warrior', 'fire', 'preacher'];

/* ---------- Menus ---------- */
const thumbs = {}, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pals = {}, palette = b => pals[b] || (pals[b] = V.BIOME[b].p.map(hex));
function thumb(i) { if (thumbs[i]) return thumbs[i]; const { H } = Sim.terrain(i), p = palette(MAPS[i].biome), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); for (let k = 0; k < 16384; k++) { const h = H[k], q = h < -1 ? p[7] : h < 0.05 ? p[6] : h < 0.4 ? p[1] : h < 2.2 ? p[2] : h < 4 ? p[3] : p[5]; d.data.set([q[0], q[1], q[2], 255], k * 4); } x.putImageData(d, 0, 0); MAPS[i].starts.forEach(([a, b], n) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); x.fillStyle = V.COL[n]; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }); return thumbs[i] = c.toDataURL(); }
let screen = 'home';
const press = b => `aria-pressed="${!!b}"`;
const SCREENS = {
  home: () => `<h1>Sporée</h1><p>Une chamane, une tribu de champignons, et le pouvoir de remodeler le monde.</p><div class="m"><button class="go" data-go="camp">Campagne</button><button data-go="skir">Escarmouche</button><button data-go="book">Grimoire</button><button data-go="help">Comment jouer</button><button data-go="opts">Options</button></div>`,
  camp: () => planets(true), skir: () => planets(false),
  book: () => `<h2>Grimoire</h2><p>${ALLS.length} sorts. Ils se rechargent avec le mana de ta tribu, et portent plus loin depuis les hauteurs.</p><div id="book">${ALLS.map(k => { const w = UNLOCK.findIndex(u => u.s.includes(k)); return `<div>${ICON[k]}<span><b>${SPELL[k].nom}</b>${TIP[k]}. Mana ${SPELL[k].cost}, planète ${w + 1}.</span></div>`; }).join('')}</div>${backBtn()}`,
  help: () => `<h2>Comment jouer</h2><dl><dt>Sélectionner</dt><dd>Clic, cadre à la souris, ou double-clic pour toutes les unités du même type à l’écran.</dd><dt>Ordonner</dt><dd>Clic droit : aller, attaquer, construire, réparer, couper du bois, prier au totem, embarquer.</dd><dt>Construire</dt><dd>Choisis un bâtiment, tourne-le avec R, pose-le. Les fidèles tassent le sol, apportent les bûches, puis montent les murs.</dd><dt>Huttes</dt><dd>Plus une hutte est peuplée, plus elle donne de naissances. Ses habitants sortent chercher trois bûches pour l’agrandir, deux fois.</dd><dt>Sorts</dt><dd>Touches 1 à 0, puis Maj + 1 à 0. Clic droit sur un sort pour arrêter sa recharge et accélérer les autres.</dd><dt>Caméra</dt><dd>ZQSD ou flèches, molette, A et E pour tourner. Espace : chamane. H : base.</dd><dt>Jeu</dt><dd>P : pause. Échap : annuler, puis menu.</dd><dt>Sur mobile</dt><dd>Touche pour choisir puis pour ordonner. Glisse pour te déplacer, pince pour zoomer.</dd></dl>${backBtn()}`,
  opts: () => `<h2>Options</h2>${[['mus', 'Musique', ['Non', 'Oui']], ['snd', 'Effets', ['Non', 'Oui']], ['hd', 'Graphismes', ['Légers', 'Complets']]].map(([k, n, l]) => `<div class="r"><span>${n}</span>${l.map((t, i) => `<button data-opt="${k}" data-v="${i}" ${press(+opt[k] === i)}>${t}</button>`).join('')}</div>`).join('')}${backBtn()}`,
  pause: () => `<h2>Pause</h2><p>${MAPS[setup.map].nom}, ${clock()}.</p><div class="m"><button class="go" data-go="resume">Reprendre</button><button data-go="restart">Recommencer</button><button data-go="book">Grimoire</button><button data-go="help">Comment jouer</button><button data-go="opts">Options</button><button data-go="quit">Quitter la partie</button></div>`,
  end: () => { const t = T(), w = g.winner === 0, nx = setup.camp && w && setup.map < 7; return `<h1 style="font-size:clamp(48px,9vw,96px)">${w ? 'Victoire' : 'Défaite'}</h1><p>${w ? 'La planète est à toi.' : t.out ? 'Ta tribu s’est éteinte.' : 'Une autre tribu l’emporte.'} ${w && setup.camp && setup.map === 7 ? 'La campagne est terminée : tu as conquis les huit mondes.' : ''}</p><dl><dt>Durée</dt><dd>${clock()}</dd><dt>Ennemis vaincus</dt><dd>${t.kills}</dd><dt>Ralliés</dt><dd>${t.converted}</dd><dt>Pertes</dt><dd>${t.lost}</dd><dt>Bâtiments</dt><dd>${t.built}</dd><dt>Sorts lancés</dt><dd>${t.casts}</dd></dl><div class="m">${nx ? '<button class="go" data-go="next">Planète suivante</button>' : ''}<button ${nx ? '' : 'class="go"'} data-go="restart">Rejouer</button><button data-go="quit">Menu principal</button></div>`; }
};
const clock = () => `${Math.floor(g.time / 60)} min ${String(Math.floor(g.time % 60)).padStart(2, '0')} s`;
const backBtn = () => '<div class="r"><button data-go="back">Retour</button></div>';
function planets(camp) {
  const m = setup.map, M = MAPS[m], u = UNLOCK[m];
  return `<h2>${camp ? 'Campagne' : 'Escarmouche'}</h2><div id="pl">${MAPS.map((q, i) => { const open = !camp || unlocked(i), w = prog.won[i]; return `<button data-map="${i}" ${open ? '' : 'disabled'} ${press(i === m)}><canvas width="128" height="128" data-t="${i}"></canvas>${q.nom}${camp && w != null ? `<em>Conquise, ${LEVELS[w].toLowerCase()}</em>` : camp && !open ? '<em>Verrouillée</em>' : ''}</button>`; }).join('')}</div>
  <p><b>${M.nom}.</b> ${M.txt}</p>${camp ? `<div class="new">${[...u.s, ...u.b].map(k => `<span>${ICON[k]}${(SPELL[k] && u.s.includes(k) ? SPELL[k] : BUILD[k]).nom}</span>`).join('')}</div>` : M.starts.length > 2 ? `<div class="r"><span>Rivales</span>${M.starts.slice(1).map((_, i) => `<button data-foes="${i + 1}" ${press(Math.min(setup.foes, M.starts.length - 1) === i + 1)}>${i + 1}</button>`).join('')}</div>` : ''}
  <div class="r"><span>Difficulté</span>${LEVELS.map((n, i) => `<button data-level="${i}" ${press(opt.level === i)}>${n}</button>`).join('')}</div><div class="r"><button class="go" data-go="play">Jouer</button><button data-go="back">Retour</button></div>`;
}
function show(name, focus = true) {
  screen = name; $('ui').hidden = false; $('hud').classList.add('back'); $('ui').classList.toggle('in', !demo || name === 'book' || name === 'help'); $('scr').innerHTML = SCREENS[name](); $('ui').scrollTop = 0;
  $('scr').querySelectorAll('canvas[data-t]').forEach(c => { const im = new Image(); im.onload = () => c.getContext('2d').drawImage(im, 0, 0); im.src = thumb(+c.dataset.t); });
  if (focus) { const f = $('scr').querySelector('.go,button'); if (f) f.focus({ preventScroll: true }); }
}
function menu() { if (over || demo) return; running = false; keys = {}; show('pause'); }
$('ui').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; audio(); snd('sel'); const d = b.dataset;
  if (d.map != null) { setup.map = +d.map; const y = $('ui').scrollTop; launch(true); show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-map="${d.map}"]`).focus({ preventScroll: true }); return; }
  if (d.level != null) { opt.level = +d.level; store.set('sporee-options', opt); const y = $('ui').scrollTop; show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-level="${d.level}"]`).focus({ preventScroll: true }); return; }
  if (d.foes != null) { setup.foes = +d.foes; const y = $('ui').scrollTop; show(screen, false); $('ui').scrollTop = y; $('scr').querySelector(`[data-foes="${d.foes}"]`).focus({ preventScroll: true }); return; }
  if (d.opt) { opt[d.opt] = !!+d.v; store.set('sporee-options', opt); if (d.opt === 'hd') V.quality = +opt.hd; show('opts', false); $('scr').querySelector(`[data-opt="${d.opt}"][data-v="${d.v}"]`).focus(); return; }
  switch (d.go) {
    case 'camp': { setup.camp = true; let m = 0; while (m < 7 && prog.won[m] != null) m++; if (setup.map !== m) { setup.map = m; launch(true); } show('camp'); break; }
    case 'skir': setup.camp = false; show('skir'); break;
    case 'play': case 'restart': launch(false); break;
    case 'next': setup.map++; launch(false); break;
    case 'resume': $('ui').hidden = true; $('hud').classList.remove('back'); running = true; if (paused) pause(); break;
    case 'quit': launch(true); show('home'); break;
    case 'back': show(demo ? 'home' : 'pause'); break;
    default: show(d.go);
  }
});
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }

/* ---------- Sélection et ordres ---------- */
function setMode(m) { mode = m; if (m) { selB = selV = null; if (m.build) rot = 0; } $('c').classList.toggle('aim', !!m); bars(); if (m) say(m.spell ? `${SPELL[m.spell].nom} : ${TIP[m.spell]}. Clique une cible.` : `${BUILD[m.build].nom} (${BUILD[m.build].wood} bûches) : ${BTIP[m.build]}. R pour tourner, clique pour poser.`, 9); else msgT = 0; }
function pickSpell(k) { if (!k) return; if (mode && mode.spell === k) return setMode(null); const s = T().spells[k]; if (!T().allow.has(k) && !s.n) return; if (!T().shaman) { snd('no'); return say('La chamane renaît bientôt.'); } if (!s.n) { snd('no'); return say(`${SPELL[k].nom} se recharge : ${TIP[k]}.`); } setMode({ spell: k }); }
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
function command(px, py) {
  const p = V.pick(px, py), l = [...sel]; if (!p) return;
  if (selV) { if (Sim.sendVehicle(g, selV, p.x, p.z)) { mark(p, '#8ff0dc'); snd('order'); say(selV.inside.length ? 'En route. Les passagers débarqueront à l’arrivée.' : selV.type === 'balloon' ? 'Il faut au moins un passager pour décoller.' : 'La barque part à vide.'); } return; }
  if (selB && BUILD[selB.type].trains && !l.length) { selB.rally = { x: p.x, z: p.z }; mark(p, '#ffcb4d'); say('Point de ralliement fixé pour les recrues.'); return; }
  if (!l.length) return; const foe = uAt(px, py, 24, u => u.t !== 0 && u.t !== WILD && !(u.inv > 0)), b = bAt(p), veh = vAt(px, py, true), fv = vAt(px, py, false), br = l.filter(u => u.k === 'brave'), only = br.length === l.length; snd('order');
  if (veh) { const n = VEH[veh.type].cap - veh.inside.length; if (n <= 0) return say('Il n’y a plus de place à bord.'); Sim.order(g, l.sort((a, b) => dist(a, veh) - dist(b, veh)).slice(0, n), 'board', { v: veh }); mark(veh, '#8ff0dc', 1.5); say(`Embarquement : ${Math.min(n, l.length)} à bord.`); }
  else if (foe) { Sim.order(g, l, 'attack', { target: foe }); mark(foe, '#ff6a5e'); }
  else if (fv) { Sim.order(g, l.filter(u => u.k === 'fire'), 'attack', { target: fv }); mark(fv, '#ff6a5e', 1.5); }
  else if (b && b.t !== 0 && b.type !== 'circle') { Sim.order(g, l, 'attack', { target: b }); mark(b, '#ff6a5e', b.r); }
  else if (b && b.t === 0 && b.type !== 'circle') {
    const B = BUILD[b.type]; mark(b, '#8ff0dc', b.r);
    if (b.type === 'tower' && b.done >= 1) { const f = l.filter(u => u.k === 'fire'); if (f.length) return Sim.order(g, f.slice(0, 1), 'man', { b }); }
    if (!br.length) return say('Seuls les fidèles peuvent s’en occuper.');
    if (b.done < 1) Sim.order(g, br, 'build', { b });
    else if (b.hp < b.max * 0.75) { Sim.order(g, br, 'repair', { b }); say('Réparation : une bûche à la fois.'); }
    else if (B.trains) { Sim.order(g, br, 'train', { b }); say(`${br.length} en formation : ${KIND[B.trains].nom.toLowerCase()}. Chaque recrue coûte du mana.`); }
    else if (b.type === 'hut') { const free = HUT.cap[b.lvl] - b.inside.length; Sim.order(g, br.slice(0, free), 'enter', { b }); if (free < br.length && Sim.pileNeed(g, b)) Sim.order(g, br.slice(free), 'harvest', { b }); else if (!free) say('La hutte est pleine.'); }
    else if (B.makes) { Sim.order(g, br.slice(0, 3 - b.inside.length), 'enter', { b }); say('Les artisans iront chercher le bois eux-mêmes.'); }
    else say('Une tour accueille un cracheur de feu.');
  } else { const t = g.totems.find(t => t.left && dist(t, p) < 2.6), tree = only && g.trees.find(q => q.size >= 1 && dist(q, p) < 0.9);
    if (t) { Sim.order(g, l.filter(u => u.k !== 'shaman'), 'pray', { t }); mark(t, '#ffcb4d', 2.6); say(`Ils prient. Le totem offrira : ${SPELL[t.gift].nom.toLowerCase()}.`); }
    else if (tree) { Sim.order(g, l, 'harvest', {}); mark(tree, '#c89a63'); say('Ils coupent du bois et l’apportent où il en manque.'); }
    else { Sim.order(g, l, 'move', { x: p.x, z: p.z, calm: l.every(u => u.k === 'brave' || u.k === 'shaman' || u.k === 'spy') }); mark(p, '#fff3df'); } }
}
function click(px, py, shift, touch) {
  const p = V.pick(px, py);
  if (mode && p) {
    if (mode.spell) { const k = mode.spell; if (Sim.castOrder(g, 0, k, p.x, p.z)) { snd('order'); setMode(null); } else { snd('no'); say(k === 'teleport' ? 'Il faut viser un sol praticable.' : 'Trop loin d’ici, ou la chamane est indisponible.'); } }
    else { let br = [...sel].filter(u => u.k === 'brave'); if (!br.length) br = mine('brave').filter(u => u.st === 'idle' || u.st === 'in' && !u.train || u.st === 'move').sort((a, b) => busy(a) + dist(a, p) - busy(b) - dist(b, p)).slice(0, 4); const b = Sim.place(g, 0, mode.build, p.x, p.z, br, rot); if (b) { snd('order'); if (!shift) setMode(null); if (!br.length) say('Chantier posé : il attend des fidèles.'); } else { snd('no'); say(mode.build === 'port' ? 'Le chantier naval se pose sur un terrain plat, près de l’eau.' : 'Terrain trop pentu, trop bas ou occupé.'); } }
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
  else if (!d.moved || mode && d.b === 0 && !d.touch) { if (d.b === 2) mode ? setMode(null) : command(e.clientX, e.clientY); else if (d.b === 0) click(e.clientX, e.clientY, e.shiftKey, d.touch); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mouse.in = false; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (running) cam.dist = Sim.clamp(cam.dist * Math.exp(Sim.clamp(e.deltaY, -120, 120) * 0.0014), 12, 105); }, { passive: false });
function pan(r, f) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.tx = null; cam.x = wrap(cam.x + r * c + f * s); cam.z = wrap(cam.z - r * s + f * c); }
const slots = () => ALLS.filter(k => T().allow.has(k) || T().spells[k].n || T().gifted && T().gifted.has(k));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!running) { if (e.code === 'Escape' && !$('ui').hidden && screen !== 'home' && screen !== 'end') { screen === 'pause' ? $('scr').querySelector('[data-go=resume]').click() : $('scr').querySelector('[data-go=back]').click(); } return; }
  keys[e.code] = 1; const d = /^Digit(\d)$/.exec(e.code); if (/^(Arrow|Space|Digit)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  if (d) pickSpell(slots()[(+d[1] + 9) % 10 + (e.shiftKey ? 10 : 0)]); else if (e.code === 'Escape') { if (mode) setMode(null); else if (sel.size || selB || selV) { sel.clear(); selB = selV = null; } else menu(); } else if (e.code === 'Space') selectKind('shaman');
  else { const k = e.key.toLowerCase(); if (k === 'p') pause(); else if (k === 'r') rot = (rot + Math.PI / 4) % (Math.PI * 2); else if (k === 'h') V.focus(T().base.x, T().base.z); }
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { keys = {}; }); addEventListener('resize', () => V.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden && running) menu(); });

/* ---------- Interface ---------- */
function makeBars() {
  const f = [['shaman', 'Chamane'], ['brave', 'Fidèles'], ['warrior', 'Guerriers'], ['fire', 'Cracheurs'], ['preacher', 'Prêcheurs'], ['spy', 'Espions'], ['army', 'Armée']].filter(([k]) => k === 'shaman' || k === 'brave' || k === 'army' || g.builds.some(b => BUILD[b].trains === k));
  $('folk').innerHTML = f.map(([k, n]) => `<button data-k="${k}" title="${k === 'shaman' ? 'Santé en %. Clic : la rejoindre (Espace)' : k === 'army' ? 'Tous les combattants' : 'Clic : les 10 plus disponibles. Double-clic : tous'}">${ICON[k === 'fire' ? 'cracheur' : k]}<span>${n}</span><b>0</b></button>`).join('');
  $('folk').querySelectorAll('button').forEach(b => { b.onclick = () => selectKind(b.dataset.k); b.ondblclick = () => selectKind(b.dataset.k, true); });
  $('build').innerHTML = ALLB.filter(k => g.builds.includes(k)).map(k => `<button data-b="${k}" aria-label="${BUILD[k].nom}" title="${BUILD[k].nom} : ${BTIP[k]} (${BUILD[k].wood} bûches)">${ICON[k]}<span class="n">${BSHORT[k]}</span></button>`).join('');
  $('build').querySelectorAll('button').forEach(b => b.onclick = () => setMode(mode && mode.build === b.dataset.b ? null : { build: b.dataset.b })); spellBar();
}
let barKey = '';
function spellBar() {
  const l = slots(); barKey = l.join(); $('spells').innerHTML = l.map((k, i) => `<button data-s="${k}" aria-label="${SPELL[k].nom}" title="${SPELL[k].nom} : ${TIP[k]} (${SPELL[k].cost} mana)"><i class="f"></i><span class="k desk">${i < 10 ? (i + 1) % 10 : '⇧' + (i - 9) % 10}</span>${ICON[k]}<span class="n"></span></button>`).join('');
  $('spells').querySelectorAll('button').forEach(b => { b.onclick = () => pickSpell(b.dataset.s); b.oncontextmenu = e => { e.preventDefault(); const k = b.dataset.s, s = T().spells[k]; if (!T().allow.has(k)) return; s.on = !s.on; say(`${SPELL[k].nom} : recharge ${s.on ? 'activée' : 'arrêtée, le mana va aux autres sorts'}.`); bars(); }; });
}
const txt = (e, v) => { v = '' + v; if (e.textContent !== v) e.textContent = v; };
function bars() {
  if (demo) return; const t = T(); if (slots().join() !== barKey) spellBar();
  $('spells').querySelectorAll('button').forEach(b => { const k = b.dataset.s, s = t.spells[k], m = SPELL[k].max; b.classList.toggle('no', !s.n); b.classList.toggle('off', !s.on); b.classList.toggle('on', !!mode && mode.spell === k); b.querySelector('.f').style.transform = `scaleY(${s.n >= m ? 1 : s.m / SPELL[k].cost})`; txt(b.querySelector('.n'), t.allow.has(k) ? `${s.n}/${m}` : s.n); });
  $('build').querySelectorAll('button').forEach(b => b.classList.toggle('on', !!mode && mode.build === b.dataset.b));
  const n = {}; for (const u of g.units) if (u.t === 0 && !u.ghost) n[u.k] = (n[u.k] || 0) + 1; n.army = FIGHT.reduce((a, k) => a + (n[k] || 0), 0);
  $('folk').querySelectorAll('button').forEach(b => { const k = b.dataset.k; txt(b.querySelector('b'), k === 'shaman' ? (t.shaman ? Math.ceil(t.shaman.hp / KIND.shaman.hp * 100) : Math.max(0, Math.ceil(t.respawn)) + ' s') : n[k] || 0); b.dataset.zero = n[k] ? 0 : 1; });
  txt($('sp'), `${t.pop}/${t.room}`); txt($('sm'), '+' + t.income.toFixed(1)); const fo = g.tribes.slice(1).map(q => `<i class="${q.out ? 'out' : ''}" style="--c:${V.COL[q.id]}" title="${TRIBE[q.id]}">${q.pop}</i>`).join(''); if ($('foes').innerHTML !== fo) $('foes').innerHTML = fo;
  showHint(); card(); if (msgT <= 0) txt($('msg'), sel.size > 1 ? `${sel.size} unités sélectionnées` : '');
}
/* Fiche du bâtiment ou de l'engin sélectionné */
let cardKey = '';
function card() {
  const b = selB, v = selV; $('card').hidden = !(b && b.type !== 'circle' || v); if ($('card').hidden) { cardKey = ''; return; }
  let title, text, g1 = [], act = [];
  if (v) { title = VEH[v.type].nom; text = `${v.inside.length}/${VEH[v.type].cap} à bord. Clic droit pour choisir la destination.`; if (v.inside.length) act = [['off', 'Débarquer ici']]; }
  else { const B = BUILD[b.type], n = b.inside.length; title = b.type === 'hut' && b.done >= 1 ? HUT.nom[b.lvl] : B.nom; act = [['raze', 'Démolir']];
    if (b.done < 1) { text = b.prep < 1 ? 'Les fidèles tassent le sol.' : b.wood < b.need ? `Bûches livrées : ${b.wood}/${b.need}.` : 'Les murs montent.'; g1 = [['Sol', b.prep], ['Bois', b.wood / b.need], ['Murs', b.done]]; act.unshift(['help', 'Envoyer 3 fidèles']); }
    else if (b.type === 'hut') { text = b.work ? 'Agrandissement en cours.' : b.lvl < 3 ? b.up >= 1 ? `Prête à s’agrandir : bûches ${b.pile}/3.` : `${n}/${HUT.cap[b.lvl]} habitants. Elle s’agrandira avec le temps.` : `${n}/${HUT.cap[3]} habitants. Taille maximale.`; if (T().pop >= T().room) text += ' Tribu au complet : bâtis d’autres huttes.'; g1 = [['Naissance', b.breed]]; if (b.lvl < 3) g1.push(['Agrandir', b.work || b.up]); if (Sim.pileNeed(g, b) > b.pile) act.unshift(['wood', 'Apporter du bois']); act.unshift(n < HUT.cap[b.lvl] ? ['fill', 'Peupler'] : ['empty', 'Vider']); }
    else if (B.trains) { text = `${n} en file. Clic droit au sol : point de ralliement.`; g1 = [['Formation', b.train / B.mana]]; act.unshift(['t1', 'Former 1'], ['t5', 'Former 5']); if (n) act.splice(2, 0, ['empty', 'Vider la file']); }
    else if (B.makes) { const c = Sim.vehiclesOf(g, b); text = `${n}/3 artisans, ${c}/3 ${B.makes === 'boat' ? 'barques' : 'ballons'}. Bûches ${b.pile}/${B.vwood}.`; g1 = [['Fabrication', b.craft]]; act.unshift(n < 3 ? ['fill', 'Affecter 2 fidèles'] : ['empty', 'Vider']); }
    else text = n ? 'Un cracheur monte la garde.' : 'Sélectionne un cracheur, puis clic droit ici.';
    if (b.hp < b.max * 0.97) g1.push(['Solidité', b.hp / b.max]); if (b.done >= 1 && b.hp < b.max * 0.95) act.unshift(['fix', 'Réparer']); }
  const key = title + act.map(a => a[0]) + g1.map(a => a[0]); if (key !== cardKey) { cardKey = key; $('card').innerHTML = `<h2>${title}</h2><p></p>${g1.map(a => `<label>${a[0]}<span class="g"><i></i></span><b></b></label>`).join('')}<div class="act">${act.map(a => `<button data-a="${a[0]}">${a[1]}</button>`).join('')}</div>`; }
  txt($('card').querySelector('p'), text); $('card').querySelectorAll('label').forEach((e, i) => { e.querySelector('i').style.width = g1[i][1] * 100 + '%'; txt(e.querySelector('b'), Math.floor(g1[i][1] * 100) + ' %'); });
}
const free = (p, n) => mine('brave').filter(u => u.st === 'idle' || u.st === 'in' && u.inB !== p && u.inB.type === 'hut' || u.st === 'move').sort((a, b) => busy(a) + dist(a, p) - busy(b) - dist(b, p)).slice(0, n);
$('card').addEventListener('click', e => {
  const a = e.target.dataset.a, b = selB; if (!a) return; snd('order'); const send = (n, st) => { const l = free(b, n); if (!Sim.order(g, l, st, { b })) say('Aucun fidèle disponible.'); };
  if (a === 'off') { if (selV.y > 1) { selV.goal = null; selV.land = true; say('Le ballon descend.'); } else if (!Sim.unload(g, selV)) say('Aucune terre assez proche.'); }
  else if (a === 'raze') b.razed = true; else if (a === 'help') send(3, 'build'); else if (a === 'fix') send(2, 'repair'); else if (a === 'wood') send(3, 'harvest'); else if (a === 't1') send(1, 'train'); else if (a === 't5') send(5, 'train');
  else if (a === 'fill') send(b.type === 'hut' ? HUT.cap[b.lvl] - b.inside.length : 2, 'enter'); else if (a === 'empty') { const l = [...b.inside]; Sim.order(g, l, 'move', { x: b.x + Math.sin(b.rot) * (b.r + 3), z: b.z + Math.cos(b.rot) * (b.r + 3), calm: 1 }); sel.clear(); l.forEach(u => sel.add(u)); if (b.type === 'hut') { b.closed = true; setTimeout(() => { b.closed = false; }, 20000); } }
});
function showHint(reset) {
  if (reset) { $('hint').dataset.n = ''; } const t = T(), cnt = (k, l = 1) => g.buildings.filter(b => b.t === 0 && b.type === k && b.done >= 1 && b.lvl >= l).length;
  let H; if (setup.camp && setup.map === 0) H = [['Rallie des sauvages : sort Conversion, puis clique un groupe', 'Ce sont les petits champignons bruns près de ta base.', t.converted >= 3], ['Bâtis deux huttes', 'Les fidèles tassent le sol, coupent le bois et construisent seuls.', cnt('hut') >= 2], ['Laisse une hutte s’agrandir', 'Peuplée, elle envoie ses habitants chercher trois bûches. Clique dessus pour la suivre.', cnt('hut', 2) >= 1 || cnt('war') >= 1], ['Bâtis un camp guerrier', 'Clique ensuite dessus et choisis « Former 5 ».', cnt('war') >= 1], ['Forme 5 combattants', 'Chaque recrue coûte du mana.', FIGHT.reduce((a, k) => a + mine(k).length, 0) >= 5], ['Anéantis les Amanites', 'Bouton « Armée », puis clic droit sur leur base, au point rouge de la carte.', false]];
  else { const u = UNLOCK[setup.map], nv = setup.camp ? [...u.s.map(k => SPELL[k].nom), ...u.b.map(k => BUILD[k].nom)].join(', ') : ''; H = [[g.tribes.length > 2 ? `Élimine les ${g.tribes.length - 1} tribus rivales` : 'Élimine la tribu rivale', nv ? 'Nouveau : ' + nv + '.' : MAPS[setup.map].txt, false]]; }
  while (hintN < H.length - 1 && H[hintN][2]) hintN++; const h = $('hint'); if (h.classList.contains('alarm') && hintT > 0) return;
  if (h.dataset.n !== '' + hintN) { h.classList.remove('alarm'); h.innerHTML = `${H[hintN][0]}<small>${H[hintN][1]}</small>`; h.dataset.n = hintN; h.hidden = false; hintT = hintN === H.length - 1 ? 16 : 1e9; }
}
function alarm(e) { ping = { x: e.x, z: e.z, t: 8 }; snd('alert'); const h = $('hint'); h.hidden = false; h.classList.add('alarm'); h.innerHTML = 'On t’attaque<small>Clique ici pour y aller</small>'; h.dataset.n = 'x'; hintT = 6; }
$('hint').onclick = () => { if (ping && $('hint').classList.contains('alarm')) V.focus(ping.x, ping.z); else $('hint').hidden = true; };
const mc = $('map').getContext('2d'), off = document.createElement('canvas'); off.width = off.height = 128; const oc = off.getContext('2d'), im = oc.createImageData(128, 128);
function minimap() {
  const pal = palette(g.biome);
  for (let i = 0; i < 16384; i++) { const h = g.H[i], k = i * 4; let c = h < -1 ? pal[7] : h < 0.05 ? pal[6] : h < 0.4 ? pal[1] : h < 2.2 ? pal[2] : h < 4 ? pal[3] : pal[5]; if (g.S[i] > 0.4) c = [70, 50, 52]; if (g.L[i] > 0.1) c = [255, 110, 30]; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; }
  oc.putImageData(im, 0, 0); const s = 296 / 128; mc.save(); mc.clearRect(0, 0, 296, 296); mc.beginPath(); mc.arc(148, 148, 148, 0, 7); mc.clip(); mc.translate(148, 148); mc.rotate(cam.yaw); mc.scale(s, s); mc.imageSmoothingEnabled = false;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mc.drawImage(off, wd(0, -cam.x) + i * 128 - 0.5, wd(0, -cam.z) + j * 128 - 0.5);
  const dot = (p, c, r) => { mc.fillStyle = c; mc.beginPath(); mc.arc(wd(cam.x, p.x), wd(cam.z, p.z), r, 0, 7); mc.fill(); };
  for (const b of g.buildings) dot(b, ['#1d4fc0', '#c01f14', '#c98a00', '#6a2fb5'][b.t], 2.6); for (const t of g.totems) if (t.left) dot(t, '#ffb52e', 3); for (const v of g.vehicles) dot(v, V.COL[v.t], 2);
  for (const u of g.units) if (!u.inB && !(u.t && u.inv > 0)) dot(u, u.t === Sim.WILD ? '#fff6d8' : ['#9cc3ff', '#ff9d93', '#ffe39a', '#cfa9ff'][u.t], u.k === 'shaman' ? 2.4 : 1.1);
  if (ping && ping.t > 0) { mc.strokeStyle = '#ff6a5e'; mc.lineWidth = 2; mc.beginPath(); mc.arc(wd(cam.x, ping.x), wd(cam.z, ping.z), 3 + (ping.t * 6) % 9, 0, 7); mc.stroke(); }
  mc.restore(); mc.strokeStyle = '#fff3df'; mc.lineWidth = 3; mc.strokeRect(128, 132, 40, 30);
}
$('map').addEventListener('pointerdown', e => { const r = $('map').getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * 128, y = ((e.clientY - r.top) / r.height - 0.5) * 128, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); V.focus(wrap(cam.x + x * c + y * s), wrap(cam.z - x * s + y * c)); });
function pause() { paused = !paused; $('pause').textContent = paused ? 'Reprendre' : 'Pause'; }
$('pause').onclick = pause; $('spd').onclick = () => { speed = speed % 3 + 1; $('spd').textContent = 'x' + speed; }; $('menub').onclick = menu;
function finish() { over = true; if (g.winner === 0 && setup.camp) { prog.won[setup.map] = Math.max(prog.won[setup.map] ?? 0, opt.level); store.set('sporee-campagne', prog); } const cur = g; setTimeout(() => { if (g !== cur) return; running = false; show('end'); }, 2600); }

/* ---------- Événements du moteur ---------- */
function event(e) {
  if (!e.ui) V.fx(e); if (demo) return;
  if (e.x == null || dist(e, cam) < 40) snd({ dust: '', drop: '', alert: '', cast: '' }[e.t] ?? e.t);
  if (e.t === 'alert') alarm(e); else if (e.t === 'toofar') say('La chamane ne peut pas s’approcher assez.');
  else if (e.t === 'shamandead') { const q = e.by != null && e.by !== e.tribe && T().spells; if (e.tribe === 0) say('Ta chamane est tombée. Elle renaît dans le rond de sorcières.', 6); else if (e.by === 0) say(`La chamane des ${TRIBE[e.tribe]} est tombée !`, 6); }
  else if (e.t === 'totem') { if (e.tribe === 0) { (T().gifted = T().gifted || new Set()).add(e.gift); say(`Le totem t’offre : ${SPELL[e.gift].nom}.`, 7); } else say(`Les ${TRIBE[e.tribe]} ont reçu un don du totem : ${SPELL[e.gift].nom.toLowerCase()}.`, 6); }
  else if (e.t === 'out' && e.tribe) say(`Les ${TRIBE[e.tribe]} ont disparu.`, 7); else if (e.t === 'built' && e.tribe === 0 && e.lvl) say(`Agrandissement terminé : ${HUT.nom[e.lvl].toLowerCase()}.`, 3); else if (e.t === 'launch' && e.tribe === 0) say(`${VEH[e.type].nom} prête à l’embarquement.`.replace('Ballon prête', 'Ballon prêt'), 5);
}

/* ---------- Boucle ---------- */
function frame(dt) {
  if (running) { const s = cam.dist * dt * 0.95; if (keys.KeyW || keys.ArrowUp) pan(0, -s); if (keys.KeyS || keys.ArrowDown) pan(0, s); if (keys.KeyA || keys.ArrowLeft) pan(-s, 0); if (keys.KeyD || keys.ArrowRight) pan(s, 0); if (keys.KeyQ) cam.yaw += dt * 1.6; if (keys.KeyE) cam.yaw -= dt * 1.6; }
  else if (demo) { cam.yaw += dt * 0.07; cam.tx = null; cam.x = wrap(cam.x + dt * 0.6); cam.z = wrap(cam.z + dt * 0.3); }
  if (demo || running && !paused) { for (let i = 0; i < (demo ? 1 : speed); i++) Sim.step(g, dt); if (demo && g.winner != null) launch(true); }
  for (const e of g.fx) event(e); g.fx.length = 0; for (const u of sel) if (u.hp <= 0 || u.t !== 0 || u.st === 'ride') sel.delete(u); if (selB && (selB.hp <= 0 || selB.t !== 0)) selB = null; if (selV && selV.hp <= 0) selV = null;
  view.cursor = view.range = view.ghost = null; view.selB = selB; view.selV = selV; msgT -= dt; if (ping) ping.t -= dt; if (!demo && running && (hintT -= dt) <= 0) { if ($('hint').classList.contains('alarm')) { $('hint').classList.remove('alarm'); $('hint').dataset.n = ''; } else $('hint').hidden = true; }
  if (pin) { pin.t -= dt; if (pin.t <= 0) pin = null; else view.cursor = { x: pin.x, z: pin.z, r: pin.r * (0.5 + pin.t), col: pin.col }; }
  if (mode && !demo) { const p = mouse.in && V.pick(mouse.x, mouse.y), sh = T().shaman; if (mode.spell) { if (!T().spells[mode.spell].n) setMode(null); else { const rr = sh ? Sim.castRange(g, sh, mode.spell) : 0; if (sh) view.range = { x: sh.x, z: sh.z, r: rr }; if (p) view.cursor = { x: p.x, z: p.z, r: SPELL[mode.spell].r, col: sh && dist(sh, p) <= rr ? '#8ff0dc' : '#ffcb4d' }; } } else if (p) { const ok = Sim.canPlace(g, mode.build, p.x, p.z); view.ghost = { type: mode.build, x: p.x, z: p.z, ok, rot }; view.cursor = { x: p.x, z: p.z, r: BUILD[mode.build].r + 0.4, col: ok ? '#8dffb0' : '#ff6a5e' }; } }
  V.draw(g, dt, view); if ((uiT -= dt) <= 0) { uiT = 0.15; if (!demo) { bars(); minimap(); } } if (!demo && g.winner != null && !over) finish();
}
window.SPOREE = { frame, launch, setup, opt, manual: false, sel, show, get g2() { return g; } };
let ok3d = true; { let m = 0; while (m < 7 && prog.won[m] != null) m++; setup.map = m; }
try { V.init(cv); if (!opt.hd) V.quality = 0; launch(true); show('home', false); } catch (e) { ok3d = false; $('scr').innerHTML = '<h1>Sporée</h1><p>Ce navigateur n’affiche pas la 3D (WebGL 2). Essaie avec un navigateur récent, accélération matérielle activée.</p>'; console.error(e); }
let prev = performance.now();
requestAnimationFrame(function loop(t) { const dt = Math.min(0.05, Math.max(0.001, (t - prev) / 1000)); prev = t; if (ok3d && !window.SPOREE.manual) frame(dt); requestAnimationFrame(loop); });
}
