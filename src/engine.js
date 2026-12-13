// SSBU VS! core engine: Smash / Grab / Shield, a unique resource and Signature per fighter,
// a Passive that boosts one basic action, a Shield meter, 3 Dodges and a Final Smash gauge that charges from losing.
'use strict';

const RULES = {
  SHIELD_MAX: 6,          // everyone's Shield meter
  SHIELD_MULT: 1.2,       // a winning Shield punishes the end lag for 1.2x ATK
  SHIELD_REGEN: 1,        // Shield back per turn you don't Shield
  DODGES: 3,              // per match, never refilled, never two turns in a row
  FS_PER_LOSS: 1,         // Final Smash charge for each exchange you lose
  FS_PER_BREAK: 1,        // ...and when your shield breaks
  TURN_LIMIT: 60,         // then more HP wins; equal HP goes to Sudden Death
  SD_LIMIT: 300,          // safety stop for Sudden Death
};
// Smash beats Grab, Grab beats Shield, Shield beats Smash. 'X' = can't act (shield break / sleep).
const S = 'S', T = 'T', U = 'U', X = 'X';
const BEATS = { S: T, T: U, U: S };
const TYPE = { S: 'Smash', T: 'Grab', U: 'Shield', FS: 'Final Smash', D: 'Dodge', X: 'Stunned' };

// ---------- RNG ----------
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- log ----------
function emit(g, text) { if (g.events) g.events.push(text); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
const nameOf = p => p.name || p.f.name;
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
function resFlow(g, p, d) { if (p.resSeen === undefined) p.resSeen = p.res; p.resSeen += d; const st = stat(g, p); if (!st || !d) return; if (d > 0) st.resGained = (st.resGained || 0) + d; else st.resSpent = (st.resSpent || 0) - d; }
function resSync(g, p) { if (p.resSeen === undefined) p.resSeen = p.res; const d = p.res - p.resSeen; if (d) resFlow(g, p, d); }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }

// ---------- players ----------
// start: which form a multi-form fighter begins in (Pokémon Trainer: 0 Squirtle, 1 Ivysaur, 2 Charizard; Pyra/Mythra: 0 Pyra, 1 Mythra)
function startMem(f, start) {
  const n = f.id === 'pt' ? 3 : f.id === 'pyra' ? 2 : 0, k = n && Number.isInteger(start) && start >= 0 && start < n ? start : 0;
  return f.id === 'pt' ? { poke: k } : f.id === 'pyra' ? { form: k } : {};
}
// each resource pip for this match: { c: color, c2?: second color (Dr. Mario's pills), i?: icon }.
// A shuffled palette, and Dr. Mario's pill colors, are dealt fresh every game; a costume can recolor the bar (Inkling Boy).
function pipColors(f, skin) {
  const L = f.res.look || {}, n = f.res.max, rnd = k => (Math.random() * k) | 0;
  if (L.pills) return Array.from({ length: n }, () => { const a = rnd(3); let b = rnd(3); while (b === a) b = rnd(3); return { c: L.pills[a], c2: L.pills[b] }; });
  if (L.colors) {
    const idx = L.colors.map((_, i) => i);
    if (L.shuffle) for (let i = idx.length - 1; i > 0; i--) { const j = rnd(i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return Array.from({ length: n }, (_, i) => { const k = idx[i % idx.length]; return { c: L.colors[k], i: L.icons ? L.icons[k] : L.icon || null }; });
  }
  const c = (L.skin && skin && L.skin[skin]) || L.color || '#f7c548';
  return Array.from({ length: n }, (_, i) => ({ c, i: L.icons ? L.icons[i % L.icons.length] : L.icon || null }));
}
function makePlayer(f, skin, start) {
  const r = f.res, sk = skin && (f.skins || []).find(x => x.id === skin) || null;
  return { pips: pipColors(f, sk ? sk.id : null), f, skin: sk ? sk.id : null, name: sk && sk.display ? sk.display : f.name, hp: f.hp, maxHp: f.hp, fs: 0, maxFs: f.fs.gauge, shield: RULES.SHIELD_MAX, maxShield: RULES.SHIELD_MAX, shieldStreak: 0,
    dodges: RULES.DODGES, lastDodge: -9, stunT: 0, stunWhy: '', res: r.start || 0, maxRes: r.max,
    sigLock: 0, locks: {}, forced: null, burns: [], pend: [], buff: null, mem: startMem(f, start), hist: [], dmgTurn: 0, healTurn: 0, hitTurn: false };
}
function clonePlayer(p) {
  return { ...p, locks: { ...p.locks }, forced: p.forced && { ...p.forced }, burns: p.burns.map(b => ({ ...b })), pend: p.pend.map(b => ({ ...b })),
    buff: p.buff && { ...p.buff }, mem: { ...p.mem }, hist: p.hist.slice(-4), dmgTurn: 0, healTurn: 0, hitTurn: false };
}
function newGame(fA, fB, seed, skins = [], starts = []) {
  const g = { T: 1, p: [makePlayer(fA, skins[0], starts[0]), makePlayer(fB, skins[1], starts[1])], rng: makeRng(seed), over: false, winner: null, sd: false };
  for (const p of g.p) if (p.f.sig.init) p.f.sig.init(p, g);   // e.g. Hero's first Command Selection menu
  return g;
}
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sd: g.sd, sim: true }; }

// ---------- resources & statuses ----------
function gainFs(g, p, n, why) {
  if (n <= 0 || p.hp <= 0 || g.sd) return;
  const b = p.fs; p.fs = Math.min(p.maxFs, p.fs + n);
  if (p.fs > b) emit(g, `${nameOf(p)} charges ${p.fs - b} Final Smash (${p.fs}/${p.maxFs})${why ? ` (${why})` : ''}.`);
  if (p.fs >= p.maxFs && b < p.maxFs) announce(g, p, `${nameOf(p)}'s Final Smash is ready!`);
}
function drainFs(g, p, n, why) {
  const t = Math.min(n, p.fs); if (!t) return 0; p.fs -= t;
  emit(g, `${nameOf(p)} loses ${t} Final Smash charge${why ? ` (${why})` : ''}.`); return t;
}
function addRes(g, p, n, why) {
  if (!n || p.hp <= 0) return;
  resSync(g, p); const b = p.res; p.res = Math.max(0, Math.min(p.maxRes, p.res + n)); resFlow(g, p, p.res - b);
  if (p.res !== b) emit(g, `${nameOf(p)} ${p.res > b ? 'gains' : 'loses'} ${Math.abs(p.res - b)} ${p.f.res.name}${why ? ` (${why})` : ''}: ${p.res}/${p.maxRes}.`);
}
function heal(g, p, n, why) {
  if (p.hp <= 0 || n <= 0 || g.sd) return; const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); p.healTurn = (p.healTurn || 0) + p.hp - b;
  const st = stat(g, p); if (st) st.healed += p.hp - b;
  if (p.hp > b) { emit(g, `${nameOf(p)} heals ${p.hp - b} HP${why ? ` (${why})` : ''}.`); if (why) ustat(g, p, `HP healed (${why})`, p.hp - b); }
}
// damage that isn't an exchange hit: Burn ticks, recoil, bombs. A Dodge turn takes none of it.
function selfDmg(g, p, n, why, owner) {
  if (n <= 0 || p.hp <= 0) return 0;
  if (p.dodging) { emit(g, `${nameOf(p)} dodges the ${why} damage.`); return 0; }
  p.hp -= n; p.dmgTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  if (owner && owner !== p) { ustat(g, owner, `${why} damage dealt`, n); const so = stat(g, owner); if (so) so.dealt += n; } else ustat(g, p, `${why} taken`, n);
  emit(g, `${nameOf(p)} takes ${n} damage (${why}).`);
  return n;
}
const DOT = { burn: ['Burned', 'Burn'], poison: ['Poisoned', 'Poison'], frozen: ['Frozen', 'Frozen'] };
function burn(g, p, x, turns, owner, why, kind = 'burn') {
  if (g.sd) return;
  p.burns.push({ x, left: turns, start: g.T + 1, by: g.p.indexOf(owner), kind });
  emit(g, `${nameOf(p)} is ${DOT[kind][0]}: ${x} damage at the end of the next ${turns > 1 ? turns + ' turns' : 'turn'}${why ? ` (${why})` : ''}.`);
}
// a delayed hit (bombs, Mechakoopa, Lloid): lands at the end of turn `at` unless a Dodge (or a listed action) stops it
function delayed(g, p, x, at, owner, why, avoid = []) { if (!g.sd) p.pend.push({ x, at, by: g.p.indexOf(owner), why, avoid }); }
function sealSig(g, p, turns, why) {
  p.sigLock = Math.max(p.sigLock || 0, g.T + turns);
  emit(g, `${nameOf(p)} can't use ${p.f.sig.name} for ${turns > 1 ? turns + ' turns' : 'next turn'}${why ? ` (${why})` : ''}.`);
}
// lock: can't pick any action of that type (basic or Signature) for N turns, starting next turn
function lock(g, p, type, turns, why) {
  if (g.sd) return;
  const until = g.T + turns; p.locks[type] = Math.max(p.locks[type] || 0, until);
  emit(g, `${nameOf(p)} can't ${type === U ? 'Shield' : type === S ? 'Smash' : 'Grab'} for ${turns > 1 ? turns + ' turns' : 'next turn'}${why ? ` (${why})` : ''}.`);
}
function force(g, p, type, why) {
  if (g.sd) return;
  p.forced = { type, T: g.T + 1 };
  emit(g, `${nameOf(p)} must use ${TYPE[type]} again next turn${why ? ` (${why})` : ''}.`);
}
// can't act next turn (sleep, trapped, Shield Breaker); a shield break does this too
// already can't act this turn or next (shield broken, asleep): more stuns or shield hits do nothing,
// so one shield break / sleep never turns into two lost turns in a row
const dizzy = (g, p) => p.stunT >= g.T;
function stun(g, p, why) {
  if (g.sd && why !== 'Shield break') return false;
  if (dizzy(g, p)) { emit(g, `${nameOf(p)} is already ${p.stunWhy === 'Asleep' ? 'asleep' : 'dizzy'}: ${why} has no extra effect.`); return false; }
  p.stunT = g.T + 1; p.stunWhy = why;
  emit(g, `${nameOf(p)} can't act next turn (${why}).`);
  return true;
}
function shieldDmg(g, p, n, why) {
  if (n <= 0) return;
  if (dizzy(g, p)) { emit(g, `${nameOf(p)} is already shield broken: ${why || 'the hit'} does nothing to the Shield.`); return; }
  const b = p.shield; p.shield = Math.max(0, p.shield - n);
  emit(g, `${nameOf(p)}'s Shield takes ${b - p.shield} damage${why ? ` (${why})` : ''}: ${p.shield}/${p.maxShield}.`);
  if (p.shield <= 0) breakShield(g, p);
}
function breakShield(g, p) {
  if (dizzy(g, p)) return;
  p.shield = 0; p.broken = true;
  announce(g, p, `SHIELD BREAK! ${nameOf(p)} is dizzy!`);
  stun(g, p, 'Shield break'); ustat(g, p, 'Shield breaks');
  gainFs(g, p, RULES.FS_PER_BREAK, 'shield break');
}
const locked = (p, type, T_) => (p.locks[type] || 0) >= T_;
function shieldCost(p) {
  let c = 1 + p.shieldStreak;
  const pa = p.f.passive;
  if (pa.shieldCost) c = pa.shieldCost(p, c);
  if (p.mem.freeShield) c = 0;
  return Math.max(0, c);
}

// ---------- actions ----------
// { kind: 'basic', type: S|T|U } · { kind: 'sig', type } · { kind: 'fs', type: 'FS' } · { kind: 'dodge', type: 'D' } · { kind: 'stun', type: 'X' }
function sigOf(p, o) {
  const s = p.f.sig;
  if (s.copy) return p.mem.copied ? p.mem.copied : null;
  return s;
}
function copyOf(s) {
  return { name: s.name, type: s.type, beats: s.beats, losesTo: s.losesTo, safeFrom: s.safeFrom, sigSafeFrom: s.sigSafeFrom, loseReduce: s.loseReduce, text: s.text, copied: true,
    bonus: s.copyBonus !== undefined ? s.copyBonus : s.bonus, onUse: s.copyOnUse || null, onWin: s.copyOnWin || s.onWin, onLose: s.onLose, clashImmune: s.clashImmune };
}
function sigReady(g, p, o) {
  const s = p.f.sig;
  if (p.res < s.cost) return `Needs ${s.cost} ${p.f.res.name}`;
  if (s.needs) { const r = s.needs(p, g); if (r) return r; }
  if ((p.sigLock || 0) >= g.T) return 'Sealed';
  if (s.copy && !p.mem.copied) return 'Nothing copied';
  return null;
}
function sigType(p, o) { const s = sigOf(p, o); return s ? s.type : p.f.sig.type; }
function dodgeReady(g, p) {
  if (g.sd) return 'Sudden Death';
  if (p.dodges <= 0) return 'No Dodges left';
  if (p.lastDodge === g.T - 1) return 'Not twice in a row';
  return null;
}
function legalActions(g, i) {
  const p = g.p[i], o = g.p[1 - i], Tn = g.T, acts = [];
  if (p.stunT === Tn) return [{ kind: 'stun', type: X }];
  if (g.sd) return [S, T, U].map(t => ({ kind: 'basic', type: t }));
  const canDodge = !dodgeReady(g, p);
  if (p.forced && p.forced.T === Tn) {
    acts.push({ kind: 'basic', type: p.forced.type });
    if (canDodge) acts.push({ kind: 'dodge', type: 'D' });
    return acts;
  }
  const all = [S, T, U].every(t => locked(p, t, Tn));
  const ok = t => all || !locked(p, t, Tn);
  for (const t of [S, T, U]) if (ok(t)) acts.push({ kind: 'basic', type: t });
  const st = sigType(p, o);
  if (!sigReady(g, p, o) && ok(st)) {
    const opts = !p.f.sig.copy && sigOptions(p, g);
    if (opts) opts.forEach((_, k) => { if (!(p.f.sig.optBlock && p.f.sig.optBlock(p, g, k))) acts.push({ kind: 'sig', type: st, opt: k }); });   // Shulk picks his Monado Art; Hero picks his menu spell or Hocus Pocus
    else acts.push({ kind: 'sig', type: st });
  }
  if (p.fs >= p.maxFs) acts.push({ kind: 'fs', type: 'FS' });
  if (canDodge) acts.push({ kind: 'dodge', type: 'D' });
  if (!acts.length) acts.push({ kind: 'basic', type: S });
  return acts;
}
// a Signature with choices: a fixed list of names (Shulk) or a function of the fighter's state (Hero's menu)
function sigOptions(p, g) { const o = p.f.sig.options; return !o ? null : typeof o === 'function' ? o(p, g) : o; }
function sameAct(a, b) { return a.kind === b.kind && a.type === b.type && (a.opt ?? null) === (b.opt ?? null); }

// does action x beat action y? Signatures beat a basic action of their own type and can rewrite who they beat.
function beats(x, xs, y, ys) {
  // a fighter who can't act (shield broken, asleep...) loses to any action: Smash, Grab, Shield or a Signature
  if (y.type === X) return x.type === S || x.type === T || x.type === U;
  if (x.type === X) return false;
  // "doesn't lose to": the matchup whiffs (or clashes) instead, so neither side deals damage
  if (ys && ys.sigSafeFrom && x.kind === 'sig' && ys.sigSafeFrom.includes(x.type)) return false;
  if (xs && xs.sigSafeFrom && y.kind === 'sig' && xs.sigSafeFrom.includes(y.type)) return false;
  if (xs && xs.safeFrom && xs.safeFrom.includes(y.type)) return false;
  if (ys && ys.losesTo && ys.losesTo.includes(x.type)) return true;
  if (xs && xs.losesTo && xs.losesTo.includes(y.type)) return false;
  if (ys && ys.beats && ys.beats.includes(x.type) && !(xs && xs.beats && xs.beats.includes(y.type))) return false;
  if (ys && ys.safeFrom && ys.safeFrom.includes(x.type)) return false;
  if (x.type === y.type) return x.kind === 'sig' && y.kind !== 'sig';
  const list = xs && xs.beats ? xs.beats : [BEATS[x.type]];
  return list.includes(y.type);
}

// ---------- hits ----------
function hit(g, att, def, o) {
  // o: { base, win, clash, fs, aAct, dAct, label, sig, dSig }
  const c = { g, me: att, opp: def, act: o.aAct, oppAct: o.dAct, T: g.T, win: o.win, fs: o.fs };
  const parts = [];
  let d = o.base;
  const add = (label, v) => { if (v) { d += v; parts.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${label}`); } };
  const fn = (v, ctx) => typeof v === 'function' ? v(ctx) || 0 : v || 0;
  if (o.win) {
    if (o.aAct.kind === 'sig' && o.sig) add(o.sig.name, fn(o.sig.bonus, c));
    const pa = att.f.passive, rs = att.f.res;
    if (pa.winBonus) add(pa.name, fn(pa.winBonus, c));
    if (rs.winBonus) add(rs.name, fn(rs.winBonus, c));
    if (att.buff && att.buff.until >= g.T) { add(att.buff.name, att.buff.bonus); if (att.buff.uses && --att.buff.uses <= 0) att.buff = null; }
    if (att.mem.weaken) { add('Weakened', -att.mem.weaken); att.mem.weaken = 0; }
    // crits (Hero) only on a regular basic attack of the listed type, never on a Signature
    if (att.mem.crit && pa.crit && o.aAct.kind === 'basic' && (!pa.critType || o.aAct.type === pa.critType)) { const b = d; d = Math.ceil(d * pa.crit); parts.push(`×${pa.crit} critical (+${d - b})`); }
  }
  if (o.clash) {
    const pa = att.f.passive;
    if (pa.clashFull) add(pa.name, att.f.atk - d);
  }
  if (o.clash) {
    const dp = def.f.passive, ds = o.dSig;
    const imm = (dp.clashImmune && (typeof dp.clashImmune !== 'function' || dp.clashImmune(def))) || (ds && ds.clashImmune);
    if (imm) { parts.push(`blocked by ${ds && ds.clashImmune ? ds.name : dp.name}`); d = 0; }
    else if (dp.clashReduce) { const v = Math.min(d, dp.clashReduce); d -= v; parts.push(`−${v} ${dp.name}`); }
  }
  if (o.win && o.dSig && o.dSig.loseReduce) { const v = Math.min(Math.max(0, d), o.dSig.loseReduce); if (v) { d -= v; parts.push(`−${v} ${o.dSig.name}`); } }
  if (!o.fs || true) {
    const dp = def.f.passive, dr = def.f.res, ctx = { g, me: def, opp: att, act: o.dAct, oppAct: o.aAct, fs: o.fs, clash: o.clash, win: o.win };
    for (const h of [dp, dr]) if (h.takeMod && d > 0) { const b = d; d = h.takeMod(ctx, d); if (d !== b) parts.push(`${d < b ? '−' : '+'}${Math.abs(b - d)} ${h.name}`); }
    if ((def.mem.armorT || 0) === g.T && def.mem.armor && d > 0) { const v = Math.min(d, def.mem.armor); d -= v; parts.push(`−${v} armor`); }
    if ((def.mem.guardT || 0) === g.T && def.mem.guard && d > 0) { const v = Math.min(d, def.mem.guard); d -= v; parts.push(`−${v} ${def.mem.guardName || 'guard'}`); }
    if ((def.mem.inkUntil || 0) >= g.T && d > 0) { d += def.mem.ink; parts.push(`+${def.mem.ink} ink`); }
  }
  d = Math.max(0, Math.round(d));
  if (def.dodging) { emit(g, `${nameOf(def)} dodges ${o.label}!`); return 0; }
  def.hp -= d; def.dmgTurn += d; if (d > 0) def.hitTurn = true;
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def); a.dealt += d; b.hitTaken += d;
    if (d > a.biggest) { a.biggest = d; a.biggestWith = o.label; a.biggestTurn = g.T; }
    if (o.fs) a.fsDamage += d;
  }
  emit(g, `${nameOf(att)}'s ${o.label} deals ${d} to ${nameOf(def)}${parts.length ? ` (${o.base} base ${parts.join(' ')})` : ''}.`);
  if (d > 0 && def.f.res.onHitTaken) def.f.res.onHitTaken({ g, me: def, opp: att, dmg: d });
  if (d > 0 && def.f.passive.onHitTaken) def.f.passive.onHitTaken({ g, me: def, opp: att, dmg: d });
  return d;
}
// Jigglypuff's Smash becomes Rest while the opponent can't act (asleep or dizzy): that's when Rest's +20 applies
const restUp = (g, p, o) => p.f.id === 'jiggly' && o && o.stunT === g.T;
function smashName(g, p, o) { return g && restUp(g, p, o) ? 'Rest' : p.f.smash; }
const actName = (p, a, o, g) => a.kind === 'fs' ? p.f.fs.name : a.kind === 'dodge' ? 'Dodge' : a.kind === 'stun' ? (p.stunWhy || 'Stunned')
  : a.kind === 'sig' ? (sigOf(p, o) || p.f.sig).name : a.type === S ? smashName(g, p, o) : a.type === T ? 'Grab' : 'Shield';

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const Tn = g.T, P = g.p, res = ['tie', 'tie'], lost = [false, false];
  acts = acts.map(a => ({ ...a }));
  for (let i = 0; i < 2; i++) { P[i].dmgTurn = 0; P[i].healTurn = 0; P[i].hitTurn = false; P[i].dodging = false; P[i].shielding = false; P[i].broken = false; P[i].mem.crit = false; }
  const sigs = [0, 1].map(i => acts[i].kind === 'sig' ? sigOf(P[i], P[1 - i]) : null);
  // ---- pay costs ----
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], a = acts[i];
    if (a.kind === 'basic' && a.type === U) {
      const c = shieldCost(p); p.mem.freeShield = false; p.shieldStreak++; p.shielding = true;
      p.shield -= c; emit(g, `${nameOf(p)} Shields (${c} Shield, ${Math.max(0, p.shield)}/${p.maxShield} left).`);
      if (p.shield <= 0) { p.shield = 0; p.mem.breakAfter = true; }
    } else p.shieldStreak = 0;
    if (a.kind === 'sig') {
      const own = p.f.sig, s = sigs[i], spent = own.spendAll ? p.res : own.cost;
      resSync(g, p); p.res -= spent; resFlow(g, p, -spent); p.mem.sigSpent = spent;
      emit(g, `${nameOf(p)} spends ${spent} ${p.f.res.name} on ${own.copy ? `${own.name}: ${s.name}` : s.name}.`);
      if (own.copy) { ustat(g, p, 'Copied Signatures used'); p.mem.copied = null; }
      if (s.onUse) s.onUse({ g, me: p, opp: o, act: a, oppAct: acts[1 - i], T: Tn });
    }
    if (a.kind === 'fs') { p.fs = 0; announce(g, p, `FINAL SMASH! ${p.f.fs.name}!`); }
    if (a.kind === 'dodge') { p.dodges--; p.lastDodge = Tn; p.dodging = true; emit(g, `${nameOf(p)} Dodges (${p.dodges} left).`); ustat(g, p, 'Dodges used'); }
  }
  // Hero's Critical Chance and similar per-turn rolls
  for (const p of P) if (p.f.passive.crit && g.rng() < 1 / 8) p.mem.crit = true;
  const [a0, a1] = acts;
  let winner = -1, kind = 'none';
  const dodge = [0, 1].filter(i => acts[i].kind === 'dodge');
  if (dodge.length) {
    kind = 'dodge';
    for (const i of dodge) announce(g, P[i], `${nameOf(P[i])} dodges!`);
    for (let i = 0; i < 2; i++) if (acts[i].kind === 'fs' && acts[1 - i].kind === 'dodge') emit(g, `${P[i].f.fs.name} misses: ${nameOf(P[1 - i])} dodged it.`);
    for (let i = 0; i < 2; i++) if (acts[i].kind === 'fs' && acts[1 - i].kind !== 'dodge') fsHit(g, i, acts, lost);
  } else if (a0.kind === 'fs' || a1.kind === 'fs') {
    kind = 'fs';
    for (const i of [0, 1]) if (acts[i].kind === 'fs') fsHit(g, i, acts, lost);
  } else {
    const w0 = beats(a0, sigs[0], a1, sigs[1]), w1 = beats(a1, sigs[1], a0, sigs[0]);
    if (w0 && !w1) winner = 0; else if (w1 && !w0) winner = 1;
    else kind = a0.type === S && a1.type === S ? 'clash' : 'whiff';
  }
  if (winner >= 0) {
    kind = 'win';
    const W = P[winner], L = P[1 - winner], wa = acts[winner], la = acts[1 - winner], ws = sigs[winner], ls = sigs[1 - winner];
    res[winner] = 'win'; res[1 - winner] = 'lose'; lost[1 - winner] = true;
    emit(g, `${actName(W, wa, L, g)} beats ${actName(L, la, W, g)}: ${nameOf(W)} wins the exchange.`);
    const cW = { g, me: W, opp: L, act: wa, oppAct: la, T: Tn, win: true }, cL = { g, me: L, opp: W, act: la, oppAct: wa, T: Tn };
    const mult = wa.type === U ? (W.f.passive.shieldMult || RULES.SHIELD_MULT) : 1;
    const base = Math.ceil(W.f.atk * mult) - (wa.type === T && W.f.passive.grabPenalty ? W.f.passive.grabPenalty : 0);
    const label = actName(W, wa, L, g) + (wa.type === U && wa.kind === 'basic' ? ' punish' : '');
    hit(g, W, L, { base, win: true, aAct: wa, dAct: la, sig: ws, dSig: ls, label });
    if (ws && ws.onWin) ws.onWin(cW);
    if (ls && ls.onLose) ls.onLose(cL);
    if (W.f.passive.onWin) W.f.passive.onWin(cW);
    if (W.f.res.onWin) W.f.res.onWin(cW);
    if (L.f.passive.onLose) L.f.passive.onLose(cL);
    if (la.type === U && la.kind === 'basic') ustat(g, L, 'Shields grabbed');
    if (wa.type === U && wa.kind === 'basic') ustat(g, W, 'Shield punishes');
  } else if (kind === 'clash') {
    emit(g, 'Smash vs Smash: CLASH!');
    hit(g, P[0], P[1], { base: Math.floor(P[0].f.atk / 2), clash: true, aAct: a0, dAct: a1, dSig: sigs[1], label: 'clash' });
    hit(g, P[1], P[0], { base: Math.floor(P[1].f.atk / 2), clash: true, aAct: a1, dAct: a0, dSig: sigs[0], label: 'clash' });
  } else if (kind === 'whiff') emit(g, `${actName(P[0], a0, P[1])} vs ${actName(P[1], a1, P[0])}: nothing lands.`);
  if (kind === 'clash' || kind === 'whiff') for (let i = 0; i < 2; i++) {
    const p = P[i], c = { g, me: p, opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T: Tn, kind };
    if (p.f.passive.onTie) p.f.passive.onTie(c);
    if (sigs[i] && sigs[i].onTie) sigs[i].onTie(c);
  }
  for (let i = 0; i < 2; i++) {
    const s = sigs[i], c = { g, me: P[i], opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T: Tn, res: res[i], kind };
    if (s && s.after) s.after(c);
  }
  // ---- end of turn ----
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    for (const b of p.burns) if (b.start <= Tn && b.left > 0 && p.hp > 0) { selfDmg(g, p, b.x, DOT[b.kind || 'burn'][1], b.by >= 0 ? P[b.by] : null); b.left--; }
    p.burns = p.burns.filter(b => b.left > 0);
    for (const b of p.pend) if (b.at === Tn && p.hp > 0) {
      if (b.avoid.includes(acts[i].type) && acts[i].kind !== 'fs') emit(g, `${nameOf(p)} avoids the ${b.why}.`);
      else selfDmg(g, p, b.x, b.why, b.by >= 0 ? P[b.by] : null);
    }
    p.pend = p.pend.filter(b => b.at > Tn);
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], c = { g, me: p, opp: o, act: acts[i], oppAct: acts[1 - i], T: Tn, res: res[i], hit: p.hitTurn, kind };
    // a resource that fills on a timer doesn't charge on the turn its Signature spends it
    const skipTimed = p.f.res.gain && p.f.res.gain.timed && acts[i].kind === 'sig';
    if (p.hp > 0 && p.f.res.gain && !skipTimed) { const n = p.f.res.gain(c); if (n) addRes(g, p, n); }
    if (p.hp > 0 && p.f.passive.onTurnEnd) p.f.passive.onTurnEnd(c);
    if (p.hp > 0 && p.f.res.onTurnEnd) p.f.res.onTurnEnd(c);
    if (p.buff && p.buff.until <= Tn) { emit(g, `${nameOf(p)}'s ${p.buff.name} ends.`); p.buff = null; }
    // Shield meter: breaks if it ran dry, refills after the dizzy turn, otherwise +1 a turn without Shield
    if (p.mem.breakAfter) { p.mem.breakAfter = false; breakShield(g, p); }
    else if (p.stunT === Tn && acts[i].kind === 'stun') { p.shield = p.maxShield; emit(g, `${nameOf(p)} recovers: Shield refilled.`); }
    else if (!p.shielding && p.stunT <= Tn && p.shield < p.maxShield) p.shield = Math.min(p.maxShield, p.shield + RULES.SHIELD_REGEN);
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: res[i], T: Tn });
    if (p.hist.length > 6) p.hist.shift();
  }
  // comeback meter: losing an exchange (or eating a Final Smash) charges the Final Smash gauge
  for (let i = 0; i < 2; i++) if (lost[i]) gainFs(g, P[i], RULES.FS_PER_LOSS);
  for (let i = 0; i < 2; i++) { const p = P[i]; if (p.hp <= 0 && !g.sd && p.f.passive.onLethal) p.f.passive.onLethal({ g, me: p, opp: P[1 - i], T: Tn }); }
  for (const p of P) resSync(g, p);
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  let tie = false;
  if (ko0 || ko1) { if (ko0 && ko1) tie = true; else { g.over = true; g.winner = ko0 ? 1 : 0; } }
  g.T++;
  if (!g.over && !tie && !g.sd && g.T > RULES.TURN_LIMIT) {
    emit(g, 'Time! The fighter with more HP wins.');
    if (P[0].hp === P[1].hp) tie = true; else { g.over = true; g.winner = P[0].hp > P[1].hp ? 0 : 1; }
  }
  if (tie) {
    if (g.sd && g.T > RULES.SD_LIMIT) { g.over = true; g.winner = -1; }
    else suddenDeath(g);
  }
  return { winner, kind, tie };
}
function fsHit(g, i, acts, lost) {
  const P = g.p, att = P[i], def = P[1 - i], da = acts[1 - i], fs = att.f.fs;
  const c = { g, me: att, opp: def, act: acts[i], oppAct: da, T: g.T };
  const base = typeof fs.dmg === 'function' ? fs.dmg(c) : fs.dmg;
  if (da.kind === 'basic' && da.type === U) {
    announce(g, def, `${nameOf(def)} shields ${fs.name}!`);
    emit(g, `${fs.name} is blocked: no damage.`);
    ustat(g, def, 'Final Smashes shielded');
    if (fs.noBreak) emit(g, `${fs.name} doesn't break shields.`);
    else if (def.f.passive.fsShieldProof) emit(g, `${def.f.passive.name}: the shield holds!`);
    else { def.mem.breakAfter = false; breakShield(g, def); }
    return;
  }
  hit(g, att, def, { base, fs: true, aAct: acts[i], dAct: da, label: fs.name });
  lost[1 - i] = true;
  if (fs.rider) fs.rider(c);
}
// TIE! Both fighters go to 1 HP and only Smash, Grab and Shield are allowed until someone wins outright.
function suddenDeath(g) {
  g.sd = true; g.sdStart = g.T;
  emit(g, 'TIE! SUDDEN DEATH: both fighters at 1 HP. Only Smash, Grab and Shield.');
  for (const p of g.p) {
    p.hp = 1; p.burns = []; p.pend = []; p.locks = {}; p.forced = null; p.buff = null; p.stunT = 0;
    p.shield = p.maxShield; p.shieldStreak = 0; p.mem.breakAfter = false; p.mem.weaken = 0;
  }
}

module.exports = { sigOptions, smashName, copyOf, sealSig, DOT, RULES, S, T, U, X, BEATS, TYPE, makeRng, emit, announce, nameOf, ustat, gainFs, drainFs, addRes, heal, selfDmg, burn, delayed,
  lock, force, stun, dizzy, shieldDmg, breakShield, locked, shieldCost, sigOf, sigReady, sigType, dodgeReady, newGame, cloneGame, legalActions, sameAct, beats, hit, actName, resolve };
