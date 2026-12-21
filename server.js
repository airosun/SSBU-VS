// SSBU VS! server: serves the client and runs every battle on the shared engine.
'use strict';
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const E = require('./src/engine');
const AI = require('./src/ai');
const { ROSTER, BY_ID, PUBLIC: KITS } = require('./src/kits');
const ART = require('./data/art.json');
const { view, actLabel, art } = require('./src/view');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
// always re-check pages, scripts, styles and icons so updates show up without a hard refresh
app.use(express.static(path.join(__dirname, 'public'), { setHeaders: res => res.setHeader('Cache-Control', 'no-cache') }));
app.get('/api/kits', (_, res) => res.json({ kits: KITS, art: ART, rules: E.RULES }));
// Portrait Studio: /studio (page) and /api/portraits (saved framing). Saving needs STUDIO_KEY.
const studioStore = require('./src/studio').mountStudio(app, new Set(Object.keys(ART)));
if (studioStore.kind === 'memory' && process.env.NODE_ENV === 'production') console.warn('DATABASE_URL is not set: portrait framing is kept in memory and lost on restart.');
app.get('/studio', (_, res) => res.sendFile(path.join(__dirname, 'public', 'studio.html')));
app.get('/api/glossary', (_, res) => res.json(require('./data/glossary.json').slice().sort((a, b) => a.term.localeCompare(b.term))));
app.get('/glossary', (_, res) => res.sendFile(path.join(__dirname, 'public', 'glossary.html')));
app.get('/dex', (_, res) => res.sendFile(path.join(__dirname, 'public', 'dex.html')));

const rooms = new Map();
const newStats = () => ({ dealt: 0, hitTaken: 0, otherTaken: 0, healed: 0, biggest: 0, biggestWith: '', biggestTurn: 0,
  wins: 0, losses: 0, clashes: 0, whiffs: 0, acts: { S: 0, T: 0, U: 0 }, spUses: 0, spWins: 0, breaks: 0, parries: 0, pokes: 0,
  shieldSpent: 0, streak: 0, bestStreak: 0 });
const code = () => { let c; do c = Math.random().toString(36).slice(2, 6).toUpperCase(); while (rooms.has(c)); return c; };
const allowed = (r, id) => !!BY_ID[id];
const randomPick = () => ROSTER[(Math.random() * ROSTER.length) | 0].id;
// Random (and the CPU) also roll which Pokémon / which of Pyra and Mythra starts
const randomStart = id => BY_ID[id] && BY_ID[id].forms ? (Math.random() * BY_ID[id].forms.length) | 0 : 0;

// A PvP room starts in a lobby: everyone joins the line, the host begins, and the first two in line play.
// Everyone else in the room spectates. A CPU room skips the lobby.
const MAX_MEMBERS = 8;
function newRoom(cpu, m) {
  const r = { code: code(), cpu, members: [m], hostPid: m.pid, phase: cpu ? 'select' : 'lobby', seats: cpu ? [m, { cpu: true, name: 'CPU' }] : [null, null],
    picks: [null, null], skins: [null, null], starts: [0, 0], random: [false, false], game: null, pending: [null, null], log: [], rematch: [false, false], reveal: null };
  rooms.set(r.code, r);
  return r;
}
const sockOf = m => m && !m.cpu && m.id && io.sockets.sockets.get(m.id);
function resetPicks(r) { r.game = null; r.picks = [null, null]; r.skins = [null, null]; r.starts = [0, 0]; r.random = [false, false]; r.log = []; r.reveal = null; r.pending = [null, null]; r.rematch = [false, false]; }
function roomMsg(r, me) {
  return { code: r.code, phase: r.phase, host: me.pid === r.hostPid,
    members: r.members.map(m => ({ name: m.name, away: !!m.away, host: m.pid === r.hostPid, me: m === me, seat: r.seats.indexOf(m) })),
    players: r.seats.map((s, k) => s && { name: s.name, picked: !!r.picks[k] }) };
}
function selectMsg(r, i) {
  return { code: r.code, cpu: r.cpu, watching: Math.max(0, r.members.length - 2), players: r.seats.map((s, k) => s && { name: s.name, picked: !!r.picks[k], away: !!s.away }),
    myPick: r.random[i] ? 'random' : r.picks[i], mySkin: r.skins[i] || null, myStart: r.starts[i] || 0 };
}
function push(r) {
  for (const m of r.members) {
    const sock = sockOf(m); if (!sock) continue;
    const i = r.seats.indexOf(m);
    if (r.phase === 'lobby' || (r.phase === 'select' && i < 0)) { sock.emit('room', roomMsg(r, m)); continue; }
    if (r.phase === 'select') { sock.emit('lobby', selectMsg(r, i)); continue; }
    const spec = i < 0, v = view(r.game, spec ? 0 : i, r.pending, r.reveal);
    if (spec) v.actions = [];
    sock.emit('state', { ...v, spectating: spec, log: r.log.slice(-300), names: r.seats.map(x => x && x.name), code: r.code, cpu: r.cpu,
      watching: Math.max(0, r.members.length - 2),
      away: r.seats.map(x => !!(x && x.away)), rematch: r.rematch, stats: r.game.over ? { players: r.game.stats, timeline: r.timeline, turns: r.game.T - 1 } : null });
  }
}
function notifyAll(r, text, except) { for (const m of r.members) { const s = m !== except && sockOf(m); if (s) s.emit('notice', text); } }
// back to the lobby; the loser of the last match (or player 2 on a draw) goes to the back of the line
function toLobby(r) {
  if (r.game && r.game.over && !r.cpu) {
    const loser = r.seats[r.game.winner === 0 ? 1 : r.game.winner === 1 ? 0 : 1];
    const k = r.members.indexOf(loser); if (k >= 0) { r.members.splice(k, 1); r.members.push(loser); }
  }
  r.phase = 'lobby'; r.seats = [null, null]; resetPicks(r);
}
const who = (g, names, i) => E.nameOf(g.p[0]) === E.nameOf(g.p[1]) ? `${names[i]}'s ${E.nameOf(g.p[i])}` : E.nameOf(g.p[i]);
function start(r) {
  r.random.forEach((rnd, i) => { if (rnd && r.game) { r.picks[i] = randomPick(r); r.skins[i] = null; r.starts[i] = randomStart(r.picks[i]); } });   // a rematch re-rolls Random
  r.game = E.newGame(BY_ID[r.picks[0]], BY_ID[r.picks[1]], (Math.random() * 2 ** 31) | 0, r.skins, r.starts);
  r.pending = [null, null]; r.rematch = [false, false]; r.reveal = null;
  r.game.stats = [newStats(), newStats()];
  r.timeline = [{ turn: 0, hp: r.game.p.map(p => p.hp) }];
  const names = r.seats.map(x => x.name);
  r.log = [{ turn: 0, lines: [`3… 2… 1… GO! ${who(r.game, names, 0)} vs ${who(r.game, names, 1)}`] }];
  r.phase = 'battle';
  push(r);
}
function tryResolve(r) {
  const g = r.game;
  if (r.cpu && !r.pending[1]) { AI.craft(g, 1); r.pending[1] = AI.chooseActions(g)[1]; }
  if (!r.pending[0] || !r.pending[1]) return push(r);
  const acts = E.invisActs(g, r.pending.map(a => ({ kind: a.kind, type: a.type, det: !!a.det, plant: !!a.plant, swap: !!a.swap, v: a.v | 0, art: a.art || null })));   // Invisible: random actions, rolled before the reveal
  const turn = g.T, names = r.seats.map(s => s.name);
  const before = { hp: g.p.map(p => Math.max(0, p.hp)), shield: g.p.map(p => p.shield), art: g.p.map(p => art(p)) };
  const labels = acts.map((a, i) => actLabel(g, i, a));
  g.events = []; g.announce = [];
  labels.forEach((l, i) => g.events.push(`${who(g, names, i)} chose ${l.title} (${l.sub}).`));
  const spent = acts.map((a, i) => a.kind === 'basic' && a.type === 'U' ? E.shieldCost(g.p[i]) : 0), stunBefore = g.p.map(p => p.stunT);
  const out = E.resolve(g, acts);
  // a Vegetable's pull is only known once it's plucked: put it on the reveal card, win or lose
  acts.forEach((a, i) => { const r = g.p[i].lastRoll; if (a.kind === 'sp' && r && r.sp.id === 'vegetable') { labels[i] = { ...labels[i], title: r.name, sub: `Vegetable · ${r.dmg} DMG${r.breaks ? ' · breaks Shields' : ''}` }; } });
  // Palutena's barrier: its card shows the role it took
  acts.forEach((a, i) => { const role = g.p[i].mem.role, rn = g.p[i].mem.roleName; if (a.kind === 'sp' && role) { labels[i] = { ...labels[i], title: rn || `Barrier: ${role}`, sub: `Special · ${role}`, type: role === 'Reflector' ? 'R' : 'C' }; } g.p[i].mem.role = null; g.p[i].mem.roleName = null; });
  // Invisible: the card says it was random
  acts.forEach((a, i) => { if (a.rand) labels[i] = { ...labels[i], title: `Invisible: ${labels[i].title}`, sub: `Random · ${labels[i].sub}` }; });
  // Hero's Hocus Pocus: the card shows what it rolled
  acts.forEach((a, i) => { const r = g.p[i].lastRoll; if (a.kind === 'sp' && r && r.hocus) { const sp = r.spell; labels[i] = { ...labels[i], title: `Hocus Pocus: ${r.name}`, sub: sp ? `Became ${sp.name} · ${E.TYPE[sp.type]}${sp.dmg ? ` · ${sp.mpBurst ? '' : sp.dmg}` : ''}`.replace(/ · $/, '') : 'Hocus Pocus effect', type: sp ? sp.type : 'U' }; } });
  // Duck Hunt's Wild Gunman: the Gunman summoned shows on the card
  acts.forEach((a, i) => { const r = g.p[i].lastRoll; if (a.kind === 'sp' && r && r.gun) { labels[i] = { ...labels[i], title: `Gunman: ${r.name}`, sub: `Wild Gunman · ${r.hits ? `${r.hits} shots, ` : ''}${r.dmg} DMG` }; } });
  // Mr. Game & Watch's Judge: the number rolled shows on his card
  acts.forEach((a, i) => { const r = g.p[i].lastRoll; if (a.kind === 'sp' && r && r.judge) { labels[i] = { ...labels[i], title: `Judge ${r.judge}!`, sub: `Special · Strike · ${r.dmg} DMG` }; } });
  // Luigi's Green Missile: a Misfire shows on his card too
  acts.forEach((a, i) => { const r = g.p[i].lastRoll; if (a.kind === 'sp' && r && r.sp.id === 'greenmissile' && r.name === 'Misfire') { labels[i] = { ...labels[i], title: 'Green Missile: MISFIRE!', sub: `Special · Strike · ${r.dmg} DMG (double)` }; } });
  acts.forEach((a, i) => {
    const st = g.stats[i];
    if (a.kind === 'basic') st.acts[a.type]++;
    if (a.kind === 'sp') { st.spUses++; if (out.winner === i) st.spWins++; }
    if (out.parried && out.winner === i) st.parries++;
    if (out.poked && out.winner === i) st.pokes++;
    if (g.p[i].stunT > stunBefore[i] && g.p[i].stunWhy === 'Shield break') st.breaks++;
    if (out.winner >= 0) { if (out.winner === i) { st.wins++; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); } else { st.losses++; st.streak = 0; } }
    else { st.streak = 0; if (out.kind === 'clash') st.clashes++; if (out.kind === 'whiff') st.whiffs++; }
    st.shieldSpent += spent[i];
  });
  r.timeline.push({ turn, hp: g.p.map(p => Math.max(0, p.hp)), acts: labels.map((l, i) => ({ t: l.type, sp: acts[i].kind === 'sp', det: !!acts[i].det || !!acts[i].plant, bomb: acts[i].det || acts[i].plant ? (E.specOf(g.p[i]).bombName || g.p[i].f.sp.bombName || '') : '', title: l.title })), win: out.winner });
  for (let i = 0; i < 2; i++) {
    const p = g.p[i], dh = Math.max(0, p.hp) - before.hp[i];
    g.events.push(`${E.nameOf(p)}: ${Math.max(0, p.hp)}/${p.maxHp} HP (${dh >= 0 ? '+' : ''}${dh}), Shield ${p.shield}/${p.maxShield}.`);
  }
  if (g.over) g.events.push(g.winner === -1 ? 'No contest.' : `GAME! ${who(g, names, g.winner)} wins!`);
  r.reveal = { turn, kind: out.kind, tie: !!out.tie, winner: out.winner, acts: labels, before, events: g.events, announce: g.announce };
  r.log.push({ turn, lines: g.events });
  g.events = null; g.announce = null;
  r.pending = [null, null];
  push(r);
}

// Players are identified by a per-browser id (pid), so a reload or a sleeping phone drops you back into your room.
const GRACE_CPU = 30 * 60e3, GRACE_PVP = 5 * 60e3;
function roomOfPid(pid) { if (!pid) return null; for (const r of rooms.values()) if (r.members.some(m => m.pid === pid)) return r; return null; }
function dropMember(r, m) {
  if (m.timer) clearTimeout(m.timer);
  const k = r.members.indexOf(m); if (k < 0) return;
  r.members.splice(k, 1);
  if (!r.members.length || r.cpu) { rooms.delete(r.code); return; }
  if (r.hostPid === m.pid) r.hostPid = r.members[0].pid;
  const seat = r.seats.indexOf(m);
  if (seat >= 0) {
    const live = r.phase === 'battle' && r.game && !r.game.over;
    r.phase = 'lobby'; r.seats = [null, null]; resetPicks(r);
    notifyAll(r, live ? `${m.name} left the match. Back to the lobby.` : `${m.name} left the room. Back to the lobby.`);
  } else notifyAll(r, `${m.name} left the room.`);
  push(r);
}

io.on('connection', sock => {
  const pid = String((sock.handshake.auth && sock.handshake.auth.pid) || '').slice(0, 64) || null;
  let room = roomOfPid(pid);
  if (room) { const m = room.members.find(x => x.pid === pid); if (m.timer) { clearTimeout(m.timer); m.timer = null; } m.id = sock.id; m.away = false; push(room); }
  else sock.emit('noRoom');
  const me = () => room && room.members.find(x => x.id === sock.id);
  const seat = () => { const m = me(); return m ? room.seats.indexOf(m) : -1; };
  const leave = () => { if (!room) return; const r = room, m = me(); room = null; if (m) dropMember(r, m); };
  const away = () => {
    const m = me(); if (!m) return;
    const r = room; m.away = true; m.id = null;
    m.timer = setTimeout(() => { if (m.away && r.members.includes(m)) dropMember(r, m); }, r.cpu ? GRACE_CPU : GRACE_PVP);
    push(r);
  };
  const nm = (n, d) => String(n || '').trim().slice(0, 16) || d;
  sock.on('cpu', ({ name }) => { leave(); room = newRoom(true, { id: sock.id, pid, name: nm(name, 'Player') }); push(room); });
  sock.on('create', ({ name }) => { leave(); room = newRoom(false, { id: sock.id, pid, name: nm(name, 'Player 1') }); push(room); });
  sock.on('join', ({ name, code: c }) => {
    const r = rooms.get(String(c || '').toUpperCase().trim());
    if (!r || r.cpu) return sock.emit('err', 'Room not found.');
    if (r === room) return push(r);
    if (r.members.length >= MAX_MEMBERS) return sock.emit('err', 'That room is full.');
    leave(); room = r;
    const m = { id: sock.id, pid, name: nm(name, `Player ${r.members.length + 1}`) };
    r.members.push(m);
    notifyAll(r, `${m.name} joined the room.`, m);
    push(r);
  });
  sock.on('begin', () => {
    const m = me(); if (!m || room.cpu || room.phase !== 'lobby' || m.pid !== room.hostPid) return;
    if (room.members.length < 2) return sock.emit('err', 'You need at least 2 people in the room.');
    room.seats = [room.members[0], room.members[1]]; resetPicks(room); room.phase = 'select';
    push(room);
  });
  sock.on('pick', ({ id, random, skin, start: startForm, opp }) => {
    if (!room || room.phase !== 'select') return;
    const i = seat(); if (i < 0) return;
    if (!random && !allowed(room, id)) return sock.emit('err', 'Unknown fighter.');
    if (random) id = randomPick(room);
    room.picks[i] = id; room.random[i] = !!random;
    room.skins[i] = !random && skin && BY_ID[id].skins.some(x => x.id === skin) ? skin : null;
    room.starts[i] = random ? randomStart(id) : (Number.isInteger(startForm) ? startForm : 0);
    // VS CPU: the player chooses the CPU's fighter (costume and starting form too), or leaves it to random
    if (room.cpu) {
      const o = opp && !opp.random && allowed(room, opp.id) ? opp : null;
      if (o) { room.picks[1] = o.id; room.random[1] = false; room.skins[1] = o.skin && BY_ID[o.id].skins.some(x => x.id === o.skin) ? o.skin : null; room.starts[1] = Number.isInteger(o.start) ? o.start : 0; }
      else { room.picks[1] = randomPick(room); room.random[1] = true; const sk = BY_ID[room.picks[1]].skins; room.skins[1] = sk.length && Math.random() < 0.3 ? sk[(Math.random() * sk.length) | 0].id : null; room.starts[1] = randomStart(room.picks[1]); }
    }
    if (room.picks.every(Boolean)) start(room); else push(room);
  });
  sock.on('act', a => {
    if (!room || !room.game || room.game.over || !a) return;
    const i = seat(); if (i < 0 || room.pending[i]) return;
    if (a.turn !== room.game.T) return;
    const want = { kind: a.kind, type: a.type, det: !!a.det, plant: !!a.plant, swap: !!a.swap, v: Number.isInteger(a.v) ? a.v : 0, art: ['buster', 'shield', 'speed'].includes(a.art) ? a.art : null };
    const legal = E.legalActions(room.game, i).find(l => E.sameAct(l, want));
    if (!legal) return sock.emit('err', 'You can’t do that this turn.');
    room.pending[i] = legal;
    tryResolve(room);
  });
  // Steve: Mine / Build happen right away while he's choosing; only he sees what came up
  sock.on('craft', op => {
    if (!room || !room.game || room.game.over || !['mine', 'build'].includes(op)) return;
    const i = seat(); if (i < 0 || room.pending[i]) return;
    const r = op === 'mine' ? E.mine(room.game, i) : E.build(room.game, i);
    if (r.err) return sock.emit('err', r.err);
    sock.emit('crafted', { op, msg: r.msg, item: r.item });
    push(room);
  });
  sock.on('rematch', () => {
    if (!room || !room.game || !room.game.over) return;
    const i = seat(); if (i < 0) return;
    room.rematch[i] = true; if (room.cpu) room.rematch[1] = true;
    if (room.rematch.every(Boolean)) start(room); else push(room);
  });
  sock.on('newFighter', () => { if (!room || seat() < 0) return; resetPicks(room); room.phase = 'select'; push(room); });
  sock.on('toLobby', () => { if (!room || room.cpu || seat() < 0 || (room.game && !room.game.over)) return; toLobby(room); push(room); });
  sock.on('leave', leave);
  sock.on('disconnect', away);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`SSBU VS! listening on ${PORT}`));
