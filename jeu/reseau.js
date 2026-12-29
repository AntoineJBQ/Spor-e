/* Sporée à plusieurs.
   Chaque ordinateur calcule toute la partie ; seules les actions circulent (Sim.act). Le temps est découpé en tours : une action donnée au tour t s'exécute
   partout au tour t + retard, et personne n'avance tant qu'il lui manque les actions des autres. Une empreinte régulière vérifie que tout le monde voit la même chose ;
   sinon l'hôte envoie sa partie entière et chacun repart de là. Les messages peuvent se perdre : on répète tout ce qui n'a pas été confirmé. */
(function (root) {
'use strict';
const VER = 1, TICK = 0.05, MARK = 40, FULL = 3000; // MARK : tours entre deux empreintes ; FULL : taille utile d'un message (le salon de Claude refuse plus de 4 Ko)

/* ---------- Tours synchronisés (sans navigateur, donc testable) ---------- */
function Lock(o) { // o : { sim, g, me, host, players: [{ id, slot }], ticks, delay, send, swap(g), pack, unpack }
  const { sim, me, players, ticks, delay } = o; let g = o.g, cur = 0, tick = 0, acc = 0, pend = [], sync = -1, syncAt = -1e9, want = false, inbox = null, out = null, now = 0, last = -1e9, stall = 0;
  const box = {}, got = {}, ack = {}, seen = {}, gone = {}, prints = new Map(), theirs = {}; for (const p of players) { box[p.id] = new Map(); got[p.id] = delay - 1; ack[p.id] = delay - 1; seen[p.id] = 0; for (let t = 0; t < delay; t++) box[p.id].set(t, []); }
  const others = () => players.filter(p => p.id !== me && gone[p.id] == null), ready = t => players.every(p => got[p.id] >= t || gone[p.id] != null && t > gone[p.id]);
  function flush() { // tout ce que l'un des autres n'a pas encore confirmé
    last = now; const l = others(); if (!l.length) return; const from = Math.min(...l.map(p => ack[p.id])) + 1, c = []; let n = 0; for (let t = from; t <= got[me]; t++) { const x = [t, box[me].get(t)]; n += JSON.stringify(x).length + 1; if (n > FULL && c.length) break; c.push(x); }
    const a = {}; for (const p of l) a[p.id] = got[p.id]; const h = [...prints].pop(); o.send({ k: 't', p: me, c, a, h: h || null, s: sync });
  }
  function begin(t) {
    for (const p of players) { const l = gone[p.id] != null && t > gone[p.id] ? t === gone[p.id] + 1 ? [{ k: 'bot' }] : [] : box[p.id].get(t); for (const a of l || []) try { sim.act(g, p.slot, a); } catch (e) { /* action abîmée : la même partout, donc sans effet sur l'accord */ } }
    if (t + delay > got[me]) { const l = []; let n = 0; while (pend.length && l.length < 40) { n += JSON.stringify(pend[0]).length; if (n > FULL * 0.8 && l.length) break; l.push(pend.shift()); } box[me].set(t + delay, l); got[me] = t + delay; flush(); }
  }
  function swap(text, seed) { g = sim.load(text, seed); prints.clear(); for (const k in theirs) delete theirs[k]; o.swap(g); }
  function judge() { if (!o.host || want || out && now - syncAt < 6) return; for (const id in theirs) { const [t, h] = theirs[id]; if (prints.has(t) && prints.get(t) !== h) { want = true; L.drift++; return; } } }
  const L = {
    drift: 0, get g() { return g; }, get turn() { return cur; }, get at() { return cur * ticks + tick; }, get wait() { return stall; }, get late() { return others().filter(p => got[p.id] < cur).map(p => p.id); }, silent: id => now - seen[id], get alpha() { return Math.min(1, acc / TICK); },
    cmd(a) { pend.push(a); },
    step(t, dt, fx) { // t : horloge en secondes ; rend le nombre de pas joués
      now = t; if (!seen.ok) { seen.ok = 1; for (const p of players) seen[p.id] = t; } const l = others(), lead = l.length ? Math.min(...l.map(p => got[p.id] - delay)) - cur : 0; acc += dt * (lead > 1 ? 1 + Math.min(2.5, lead * 0.3) : 1); let n = 0;
      if (lead > 12) acc = Math.max(acc, TICK * 12); acc = Math.min(acc, 0.8);
      while (acc >= TICK) {
        if (!tick) { if (inbox) { const q = inbox; inbox = null; sync = q.r; cur = q.r; swap(q.text, q.seed); }
          if (!ready(cur)) { acc = Math.min(acc, TICK); stall += dt; if (now - last > 0.25) flush(); break; }
          if (want) { want = false; const text = sim.save(g), seed = cur * 7919 + 17; sync = cur; syncAt = now; swap(text, seed); const r = cur; o.pack(text).then(z => { const q = []; for (let i = 0; i < z.length; i += FULL) q.push(z.slice(i, i + FULL)); out = { r, seed, q, need: null, at: 0 }; }); }
          stall = 0; begin(cur); }
        sim.step(g, TICK); if (fx) fx(g); else g.fx.length = 0; acc -= TICK; n++; if (++tick >= ticks) { tick = 0; cur++; if (cur % MARK === 0) { prints.set(cur, sim.print(g)); if (prints.size > 6) prints.delete(prints.keys().next().value); judge(); } }
      }
      if (now - last > 0.5) flush();
      if (out && now - out.at > 0.12 && l.some(p => out.done !== true && !(out.ok || {})[p.id])) { out.at = now; out.i = out.i == null || out.i >= out.q.length ? 0 : out.i; for (let k = 0; k < 2 && out.i < out.q.length; k++, out.i++) o.send({ k: 's', p: me, r: out.r, d: out.seed, i: out.i, n: out.q.length, x: out.q[out.i] }); }
      return n;
    },
    hear(m) {
      if (!m || !box[m.p] || m.p === me || gone[m.p] != null) return; seen[m.p] = now;
      if (m.k === 't') { for (const x of Array.isArray(m.c) ? m.c : []) if (Array.isArray(x) && Number.isInteger(x[0]) && Array.isArray(x[1]) && x[0] > got[m.p] && x[0] < cur + 400 && !box[m.p].has(x[0])) box[m.p].set(x[0], x[1].slice(0, 60)); while (box[m.p].has(got[m.p] + 1)) got[m.p]++;
        if (m.a && Number.isInteger(m.a[me])) ack[m.p] = Math.max(ack[m.p], Math.min(m.a[me], got[me])); if (m.s === sync && Array.isArray(m.h)) { theirs[m.p] = m.h; judge(); } if (out && m.s === out.r) { (out.ok = out.ok || {})[m.p] = 1; if (others().every(p => out.ok[p.id])) out = null; } }
      else if (m.k === 's' && !o.host && m.r > sync && Number.isInteger(m.n) && m.n < 400 && typeof m.x === 'string') { if (!L.part || L.part.r !== m.r) L.part = { r: m.r, seed: m.d, n: m.n, q: [], c: 0 }; const q = L.part; if (q.q[m.i] == null) { q.q[m.i] = m.x; if (++q.c === q.n) o.unpack(q.q.join('')).then(text => { if (q.r > sync) { inbox = { r: q.r, seed: q.seed, text }; L.drift++; } }); } }
    },
    drop(id, at, c) { if (gone[id] == null && box[id]) { for (const x of Array.isArray(c) ? c : []) if (Array.isArray(x) && Number.isInteger(x[0]) && Array.isArray(x[1]) && !box[id].has(x[0])) box[id].set(x[0], x[1]); while (box[id].has(got[id] + 1)) got[id]++; gone[id] = at == null ? got[id] : at; } return gone[id]; }, tail(id) { return [...box[id]].slice(-14); }, get alive() { return others().map(p => p.id); }
  }; return L;
}

/* ---------- Trois façons de se relier : salon de Claude, navigateur à navigateur, ou onglets d'un même navigateur (essais) ---------- */
const PEER = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', PRE = 'sporee-champi-';
async function claudeRoom() { try { return root.claude && root.claude.use ? await Promise.race([root.claude.use('room'), new Promise(r => setTimeout(() => r(null), 6000))]) : null; } catch (e) { return null; } }
const LINKS = {
  async room(code, host, hear, fail) { const room = await claudeRoom(); if (!room) throw Error('room'); const r = await room.join('partie-' + code.toLowerCase()); r.on('m', m => { if (!m.sameTab) hear(m.data); }, e => fail(e.code)); let bad = 0; return { ticks: 4, send: m => { r.emit('m', m).catch(e => { if (e.code === 'not_permitted' && !bad++) fail('droit'); }); }, close: () => r.leave().catch(() => {}) }; },
  async tab(code, host, hear) { const c = new BroadcastChannel(PRE + code); c.onmessage = e => hear(e.data); return { ticks: 2, send: m => c.postMessage(m), close: () => c.close() }; },
  async peer(code, host, hear, fail) {
    if (!root.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEER; s.onload = ok; s.onerror = () => no(Error('peer')); document.head.append(s); }); const L = new Set(); let shut = false;
    const p = await new Promise((ok, no) => { const at = Net.broker || {}, q = host ? new root.Peer(PRE + code, at) : new root.Peer(at), t = setTimeout(() => no(Error('delai')), 15000); q.on('open', () => { clearTimeout(t); ok(q); }); q.on('error', e => { clearTimeout(t); if (e.type === 'peer-unavailable') fail('code'); no(e); }); q.on('disconnected', () => { if (!shut && !q.destroyed) setTimeout(() => { if (!shut && !q.destroyed) q.reconnect(); }, 1500); }); });
    const take = c => { c.on('open', () => L.add(c)); c.on('data', m => { hear(m); if (host) for (const q of L) if (q !== c && q.open) q.send(m); }); c.on('close', () => L.delete(c)); c.on('error', () => L.delete(c)); }; // l'hôte relaie pour les autres
    if (host) p.on('connection', c => { if (L.size < 6) take(c); else c.close(); }); else take(p.connect(PRE + code, { reliable: true, serialization: 'json' }));
    return { ticks: 2, send: m => { for (const c of L) if (c.open) c.send(m); }, close: () => { shut = true; p.destroy(); } };
  }
};
const B64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const pack = async t => typeof CompressionStream === 'undefined' ? 'T' + btoa(unescape(encodeURIComponent(t))) : 'Z' + B64(new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()));
const unpack = async z => { const b = Uint8Array.from(atob(z.slice(1)), c => c.charCodeAt(0)); return new Response(z[0] === 'Z' ? new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')) : b).text(); };

/* ---------- Salon : qui est là, quels réglages, puis départ ---------- */
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % 32]).join(''), clean = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, 16);
let link = null, timer = 0, H = {}, lock = null, sent = 0, prev = 0, worker = null, epoch = 0; const T0 = () => performance.now() / 1000;
const Net = root.Net = {
  live: false, lobby: null, id: '', host: false, state: 'off', kind: '', rtt: 0, on(h) { H = h; }, Lock, pack, unpack, get lock() { return lock; },
  async pick() { if (Net.force) return Net.force; if (Net.kind) return Net.kind; return Net.kind = root.claude && root.claude.use ? 'room' : 'peer'; },
  async open(code, name, set) { // set : réglages si l'on crée la partie
    Net.leave(true); const mine = ++epoch; Net.id = rnd(8); Net.host = !!set; Net.name = clean(name) || '?'; code = code ? code.toUpperCase().replace(/[^A-Z0-9]/g, '') : rnd(5); Net.code = code; Net.state = 'link'; H.change(); sent = T0();
    try { const l = await LINKS[await Net.pick()](code, Net.host, hear, why => { if (mine === epoch) quit(why); }); if (mine !== epoch) return l.close(); link = l; } catch (e) { if (mine === epoch) quit(e.message === 'room' ? 'salon' : e.type === 'unavailable-id' ? 'pris' : 'lien'); return; }
    Net.state = Net.host ? 'salon' : 'knock'; if (Net.host) Net.lobby = { code, host: Net.id, set, players: [{ id: Net.id, name: Net.name, slot: 0 }] }; const loud = {}; Net.loud = loud; timer = setInterval(beat, 600); beat(); H.change();
  },
  change(set) { if (Net.host && Net.lobby) { Object.assign(Net.lobby.set, set); beat(); H.change(); } },
  start() { // l'hôte lance
    const L = Net.lobby, set = L.set; const mix = L.players.map((_, i) => i); for (let i = mix.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]]; } L.players.forEach((p, i) => { p.slot = mix[i]; }); /* places tirées au sort */ const slow = Math.max(0, ...L.players.map(p => p.rtt || 0)), tl = link.ticks * TICK; L.go = { gid: rnd(6), map: set.map, level: set.level, coop: !!set.coop, bots: !!set.bots || !!set.coop, seed: 1 + Math.floor(Math.random() * 1e6), ticks: link.ticks, delay: Math.max(link.ticks > 2 ? 3 : 2, Math.min(10, Math.ceil((slow * 0.6 + 0.07) / tl) + 1)), players: L.players.map(p => ({ id: p.id, name: p.name, slot: p.slot })) }; beat(); launch(L.go);
  },
  cmd(a) { if (lock) lock.cmd(a); },
  pump(fx) { if (!lock) return 0; const t = T0(), dt = Math.min(3, Math.max(0, t - prev)); prev = t; return lock.step(t, dt, fx); },
  drop(id) { const at = lock.drop(id), m = { k: 'drop', p: Net.id, id, at, c: lock.tail(id) }; if (JSON.stringify(m).length > 3800) m.c = m.c.slice(-4); for (let i = 0; i < 4; i++) setTimeout(() => link && link.send(m), i * 400); },
  back() { lock = null; Net.live = false; if (Net.lobby) delete Net.lobby.go; Net.state = Net.lobby ? 'salon' : 'off'; stopWorker(); }, // retour au salon, la liaison reste ouverte
  leave(quiet) { epoch++; if (link) { try { link.send({ k: 'bye', p: Net.id }); } catch (e) { /* déjà fermé */ } const l = link; setTimeout(() => l.close(), 150); } link = null; clearInterval(timer); lock = null; Net.live = false; Net.lobby = null; Net.state = 'off'; stopWorker(); if (!quiet) H.change(); }
};
function quit(why) { const was = Net.live; Net.leave(true); Net.why = why; H.fail(why, was); }
function beat() { // une voix régulière tant qu'on est au salon
  if (!link) return; const t = T0(), L = Net.lobby;
  if (Net.host) { if (!lock) { const n = L.players.length; L.players = L.players.filter(p => p.id === Net.id || t - (Net.loud[p.id] || t) < 7); if (L.players.length !== n) H.change(); } link.send({ k: 'salon', p: Net.id, v: VER, l: { code: L.code, host: L.host, set: L.set, players: L.players.map(({ id, name, slot }) => ({ id, name, slot })), go: L.go || null } }); }
  else { if (!lock || Net.state === 'salon') link.send({ k: 'hi', p: Net.id, name: Net.name, v: VER, t, rtt: Net.rtt }); if (Net.state === 'knock' && t - sent > 14) quit('code'); else if (Net.state === 'salon' && !lock && t - Net.loud.host > 9) quit('parti'); }
}
function hear(m) {
  if (!m || typeof m !== 'object' || m.p === Net.id || typeof m.p !== 'string') return; const t = T0(), L = Net.lobby;
  if (m.k === 'hi' && Net.host) { if (m.v !== VER) return link.send({ k: 'no', p: Net.id, id: m.p, why: 'version' }); let p = L.players.find(q => q.id === m.p); if (!p) { if (lock || L.go) return link.send({ k: 'no', p: Net.id, id: m.p, why: 'commence' }); if (L.players.length >= 4) return link.send({ k: 'no', p: Net.id, id: m.p, why: 'plein' }); p = { id: m.p, name: clean(m.name) || '?', slot: L.players.length }; L.players.push(p); H.change(); H.came(p.name); } Net.loud[m.p] = t; p.rtt = Math.min(2, Math.max(0, +m.rtt || 0)); link.send({ k: 'pong', p: Net.id, id: m.p, t: m.t }); return; }
  if (m.k === 'pong') { if (m.id === Net.id) { const r = t - m.t; if (r >= 0 && r < 5) Net.rtt = Net.rtt ? Net.rtt * 0.7 + r * 0.3 : r; } return; }
  if (m.k === 'no' && m.id === Net.id) return quit(['version', 'commence', 'plein'].includes(m.why) ? m.why : 'code');
  if (m.k === 'salon' && !Net.host && (!L || L.host === m.p) && m.l && Array.isArray(m.l.players)) {
    if (m.v !== VER) return quit('version'); Net.loud = Net.loud || {}; Net.loud.host = t; const l = m.l, s = l.set || {};
    const players = l.players.slice(0, 4).map((p, i) => ({ id: String(p.id), name: clean(p.name) || '?', slot: i })); if (!players.some(p => p.id === Net.id)) { if (Net.state === 'salon' && !lock) quit('parti'); return; }
    const was = JSON.stringify(L); Net.lobby = { code: Net.code, host: m.p, set: { map: s.map | 0, level: s.level | 0, coop: !!s.coop, bots: !!s.bots }, players }; if (Net.state === 'knock') Net.state = 'salon'; if (l.go && !lock && Net.last !== l.go.gid) return launch(l.go); if (was !== JSON.stringify(Net.lobby)) H.change(); return;
  }
  if (m.k === 'bye') { if (lock) { const p = Net.go.players.find(q => q.id === m.p); if (p && decider(m.p)) Net.drop(m.p); if (p) H.gone(p.name); } else if (Net.host) { L.players = L.players.filter(p => p.id !== m.p); H.change(); } else if (L && L.host === m.p) quit('parti'); return; }
  if (m.k === 'drop' && lock && m.id !== Net.id && Number.isInteger(m.at)) { lock.drop(m.id, m.at, m.c); return; }
  if (lock) lock.hear(m);
}
const decider = out => { const l = [Net.id, ...lock.alive.filter(id => id !== out)]; return l.sort()[0] === Net.id; }; // un seul décide du tour de départ d'un absent
function launch(q) { Net.last = q.gid; Net.go = q; const mine = q.players.find(p => p.id === Net.id); if (!mine) return; const g = H.start(q, mine.slot); lock = Lock({ sim: root.Sim, g, me: Net.id, host: Net.host, players: q.players, ticks: q.ticks, delay: q.delay, send: m => link && link.send(m), swap: H.swap, pack, unpack }); Net.live = true; Net.state = 'jeu'; prev = T0(); startWorker(); }
/* Un onglet caché ralentit ses minuteries à une par seconde : un petit ouvrier garde la cadence, sinon l'autre joueur attendrait. */
function startWorker() { stopWorker(); try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))); worker.onmessage = () => { if (lock && document.hidden) H.hidden(); }; } catch (e) { worker = null; } }
function stopWorker() { if (worker) worker.terminate(); worker = null; }
Net.decider = id => decider(id);
if (typeof addEventListener === 'function' && typeof document !== 'undefined') addEventListener('pagehide', () => { if (link) try { link.send({ k: 'bye', p: Net.id }); } catch (e) { /* fermeture */ } });
})(typeof window === 'undefined' ? globalThis : window);
