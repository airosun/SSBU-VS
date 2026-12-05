// Smash RPS Battler v2 — core engine. Shared by the simulator and the real game server.
// Actions: basic Attack / Shield / Grab, a Special (8 types), or a Final Smash. No Dodge.
'use strict';

function KM_SPEED() { return require('../v3/kits-v3').CONFIG.SPEED; }
const RULES = {
  HP: 100, BASE: 10, CLASH: 5, FS_COST: 8, METER_MAX: 8, TURN_LIMIT: 40, HIT_METER: 1,
  SHIELD_MAX: 5, PROJ_OVERPOWER: 5, PARRY: 1 / 8, FORESIGHT: 1 / 6, FS_SHIELD: 4,
  CLASH_SPEED_PER: KM_SPEED().clashReducePerPoint, CLASH_SPEED_CAP: KM_SPEED().clashReduceCap, SPEED_METER: KM_SPEED().meterEvery,
  POKE_MAX_SHIELD: 2, POKE: 1 / 8,   // Shield Poke: at 2 shield or lower an Attack/Projectile has a 1/8 chance to go through
  SKILL_TURN_HIT_METER: false,
  ENDLAG: 0,
};
// Types: A Attack, S Shield, G Grab, TG Tether Grab (also beats Projectiles), P Projectile, CG Command Grab, C Counter, R Reflector, B Buff, N stunned
const BEATS = {
  A: ['G', 'CG', 'TG', 'R', 'B'], P: ['A', 'CG', 'G', 'C', 'B'], C: ['A'], S: ['A', 'P'], R: ['P'],
  G: ['C', 'R', 'B', 'S'], CG: ['C', 'R', 'B', 'S'], TG: ['P', 'C', 'R', 'B', 'S'], B: [], N: [],
};
const NAME = { A: 'Attack', S: 'Shield', G: 'Grab', TG: 'Tether Grab', P: 'Projectile', CG: 'Command Grab', C: 'Counter', R: 'Reflector', B: 'Buff', FS: 'Final Smash', N: 'Stunned' };
// the separate hits of a Projectile (a single hit is just [dmg])
const hitsOf = pl => pl.parts || (pl.hits > 1 ? (() => { const n = pl.hits, e = Math.round(pl.dmg / n), a = []; for (let k = 0; k < n; k++) a.push(k === 0 ? pl.dmg - e * (n - 1) : e); return a; })() : [pl.dmg]);
// Projectile vs Projectile: hits clash one-to-one; a hit 5+ stronger overpowers the other and goes through at full damage;
// otherwise both cancel. Hits with nothing to clash against (a multi-hit vs a single hit) land unimpeded.
function projClash(g, P, acts) {
  const h = [hitsOf(acts[0].plan), hitsOf(acts[1].plan)], land = [[], []], n = Math.min(h[0].length, h[1].length), msgs = [];
  for (let k = 0; k < n; k++) for (const i of [0, 1]) if (h[i][k] - h[1 - i][k] >= RULES.PROJ_OVERPOWER) { land[i].push(k); msgs.push(`${nameOf(P[i])}'s ${skillName(P[i])} (${h[i][k]}) overpowers ${nameOf(P[1 - i])}'s ${skillName(P[1 - i])} (${h[1 - i][k]}) and goes through!`); }
  for (const i of [0, 1]) for (let k = n; k < h[i].length; k++) land[i].push(k);
  if (!msgs.length && !land[0].length && !land[1].length) msgs.push('Projectile vs Projectile: they cancel out.');
  else if (!msgs.length) msgs.push('Projectile vs Projectile: the first hits cancel, the rest get through.');
  return { land, msgs, any: land[0].length + land[1].length > 0 };
}
const isGrabT = t => t === 'G' || t === 'CG' || t === 'TG';

function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function emit(g, text) { if (g.events) g.events.push(text); }
function fxEv(g, kind, p) { if (g.events) (g.fx = g.fx || []).push({ kind, side: g.p.indexOf(p) }); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
function who(g, p) { return nameOf(p); }
const STATUS_TXT = { stagger: 'Staggered', paralyze: 'Paralyzed', lock: 'Locked', armor: 'Armor', egg: 'Turned into an Egg' };

function setStatus(g, p, name, turns = 1, v = true) {
  if ((name === 'stagger' || name === 'lock') && (p.mem.unshakable || 0) > g.T) { emit(g, `${who(g, p)} shrugs it off.`); return; }
  if ((name === 'stagger' || name === 'paralyze') && p.f.immune) { emit(g, `${who(g, p)} is immune to ${STATUS_TXT[name]} (${p.f.passiveName}).`); return; }
  if (g.events) {
    const dur = turns > 1 ? ` for ${turns} turns` : ' next turn';
    const what = name === 'lock' ? `Locked out of ${NAME[v]}` : name === 'armor' ? `gains Armor ${v}` : STATUS_TXT[name];
    emit(g, `${who(g, p)} ${name === 'armor' ? what : 'is ' + what}${dur}${g.src ? ` (${g.src})` : ''}.`);
  }
  const from = g.T + 1, until = g.T + turns;
  const cur = p.st[name];
  if (cur && cur.until >= from && name !== 'lock' && name !== 'armor') { cur.until = Math.max(cur.until, until); return; }
  if (name === 'armor' && cur && cur.until >= from) { cur.v = Math.max(cur.v, v); cur.until = Math.max(cur.until, until); return; }
  p.st[name] = { from, until, v };
}
function active(p, name, T) { const s = p.st[name]; return s && s.from <= T && s.until >= T ? s : null; }

function gain(g, p, n, quiet) {
  if (n <= 0) return;
  if (active(p, 'paralyze', g.T)) { if (!quiet) emit(g, `${who(g, p)} is Paralyzed and gains no meter.`); return; }
  const before = p.meter;
  p.meter = Math.min(RULES.METER_MAX, p.meter + n);
  if (!quiet && g.src && p.meter > before) { emit(g, `${who(g, p)} gains ${p.meter - before} meter (${g.src}).`); if (!g.srcP || g.srcP === p) ustat(g, p, `Meter from ${g.src}`, p.meter - before); }
}
function drain(p, n, g) {
  const t = Math.min(n, p.meter); p.meter -= t;
  if (g && t) emit(g, `${who(g, p)} loses ${t} meter${g.src ? ` (${g.src})` : ''}.`);
}
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }
function heal(p, n, g) {
  if (p.hp <= 0) return; const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + n);
  const st = stat(g, p); if (st) { st.healed += p.hp - b; if (g.src) ustat(g, p, `HP healed by ${g.src}`, p.hp - b); }
  if (g && p.hp > b) emit(g, `${who(g, p)} heals ${p.hp - b} HP${g.src ? ` (${g.src})` : ''}.`);
}
// recoil / burn / trap damage (not a "hit": ignores shield and armor)
function selfDmg(p, n, g, why, owner) { p.hp -= n; p.dmgTurn += n; const st = stat(g, p); if (st) st.otherTaken += n;
  const by = owner || (g && g.srcP); if (g && by && by !== p) ustat(g, by, ['Burn', 'Poison', 'Frostbite'].includes(why) ? `${why} damage dealt` : `Damage from ${why || g.src}`, n); else if (g && g.src && !['Burn', 'Poison', 'Frostbite'].includes(why)) ustat(g, p, `Recoil taken (${g.src})`, n); if (g) emit(g, `${who(g, p)} takes ${n} damage (${why || g.src || 'effect'}).`); }
const DOT = { burn: ['Burned', 'Burn'], poison: ['Poisoned', 'Poison'], freeze: ['Frozen', 'Frostbite'] };
function burn(g, p, x, turns, kind = 'burn') { p.burns.push({ x, left: turns, start: g.T + 1, by: g.srcP ? g.p.indexOf(g.srcP) : -1, kind }); emit(g, `${who(g, p)} is ${DOT[kind][0]}: ${x} damage at the end of the next ${turns > 1 ? turns + ' turns' : 'turn'}${g.src ? ` (${g.src})` : ''}.`); }
function charge(p, n, g) { if (n > p.charge) { p.charge = n; if (g) emit(g, `${who(g, p)} gains Charge ${n}: next win deals +${n}${g.src ? ` (${g.src})` : ''}.`); } }
function weaken(p, n, g) { if (n > p.weaken) { p.weaken = n; if (g) emit(g, `${who(g, p)} is Weakened ${n}: next win deals ${n} less${g.src ? ` (${g.src})` : ''}.`); } }

function makePlayer(f, skin) {
  const form = f.forms ? Object.keys(f.forms)[0] : null;
  const hp = form ? f.forms[form].hp : (typeof f.maxHp === 'function' ? f.maxHp() : (f.maxHp || RULES.HP));
  return { f, skin: skin || null, form, cur: 1, hp, maxHp: hp, meter: 0, st: {}, burns: [], charge: 0, weaken: 0,
    mem: f.initMem ? f.initMem() : {}, hist: [], dmgTurn: 0, copy: null, copyLoss: 0,
    shield: RULES.SHIELD_MAX, broken: false, stunT: 0, attach: null, shStreak: 0, parryT: -1 };
}
function clonePlayer(p) {
  const st = {};
  for (const k in p.st) st[k] = { ...p.st[k] };
  return { f: p.f, skin: p.skin, form: p.form, cur: p.cur || 1, hp: p.hp, maxHp: p.maxHp, meter: p.meter, st, burns: p.burns.map(b => ({ ...b })), charge: p.charge,
    weaken: p.weaken, mem: { ...p.mem, pc: p.mem.pc ? p.mem.pc.slice() : undefined, used: p.mem.used ? { ...p.mem.used } : undefined }, hist: p.hist.slice(-4), dmgTurn: 0, copy: p.copy, copyLoss: p.copyLoss,
    shield: p.shield, broken: p.broken, stunT: p.stunT, attach: p.attach ? { ...p.attach } : null, shStreak: p.shStreak || 0, parryT: p.parryT };
}
function newGame(fA, fB, seed, skins = []) {
  const rng = makeRng(seed); for (let i = 0; i < 8; i++) rng();   // warm up: xorshift's first outputs are tiny for small seeds
  return { T: 1, p: [makePlayer(fA, skins[0]), makePlayer(fB, skins[1])], rng, over: false, winner: null, sched: [] };
}
function cloneGame(g) {
  return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sim: true, sched: g.sched.map(s => ({ ...s })) };
}

// Every fighter has two Specials. `slot` is 1 or 2; it defaults to the Special being used this turn (p.cur, set at the top of resolve).
const skillsOf = p => typeof p.f.skills === 'function' ? p.f.skills(p) : p.f.skills;
function skillOf(p, slot = p.cur || 1) { if (p.copy && slot === 1) return p.copy; return skillsOf(p)[slot - 1]; }
function skillTypes(p, g, slot) { const s = skillOf(p, slot); return typeof s.types === 'function' ? s.types(p, g) : s.types; }
function skillType(p, g, slot) { return skillTypes(p, g, slot)[0]; }
function skillName(p, slot) { const s = skillOf(p, slot); return typeof s.name === 'function' ? s.name(p) : s.name; }
// the form (Pokémon / Aegis) a multi-form fighter is currently in
const speedOf = p => (p.f.forms ? p.f.forms[p.form] : p.f).speed ?? 3;
const formOf = p => p.f.forms ? p.f.forms[p.form] : p.f;
const grabTypeOf = p => formOf(p).grab === 'Tether' ? 'TG' : 'G';
// HP percentage carries over when swapping forms; each form has its own max HP
function swapForm(g, p, key) {
  if (!p.f.forms || !p.f.forms[key] || p.form === key) return;
  const pct = p.hp > 0 ? p.hp / p.maxHp : 0, nf = p.f.forms[key];
  p.form = key; p.maxHp = nf.hp; p.hp = p.hp > 0 ? Math.min(nf.hp, Math.max(1, Math.round(pct * nf.hp))) : 0;
}
// Pokémon Trainer / Pyra-Mythra: choose the starting form before turn 1 (full HP)
function setStartForm(p, key) {
  const nf = p.f.forms && p.f.forms[key]; if (!nf) return;
  p.form = key; p.maxHp = nf.hp; p.hp = nf.hp;
}
function skillCost(g, p, o, slot) {
  const s = skillOf(p, slot);
  let c = typeof s.cost === 'function' ? s.cost(p, o, g) : s.cost;
  if (p.f.costMod) c += p.f.costMod(p, o, g);
  if (o.f.taxOpp) c += o.f.taxOpp;
  return Math.max(s.minCost ?? 0, c);
}
function last(p, k = 1) { return p.hist[p.hist.length - k]; }
function wonLast(p) { const h = last(p); return !!(h && h.res === 'win'); }
function lostLast(p) { const h = last(p); return !!(h && h.res === 'lose'); }
const lockBlocks = (lock, type) => lock && (lock.v === type || (lock.v === 'G' && (type === 'CG' || type === 'TG')));
// Bayonetta's Witch Time covers a window of turns: the opponent locks in first and she sees their pick
function wtActive(p, T) { const w = p.mem.wt; return !!w && T >= w && T <= (p.mem.wtEnd ?? w); }
function stunned(p, T) { return p.stunT === T; }

function prepTurn(g) { for (const p of g.p) if (p.f.prepTurn) p.f.prepTurn(p, g); }
function legalActions(g, i) {
  const p = g.p[i], o = g.p[1 - i], T = g.T;
  if (stunned(p, T)) return [{ kind: 'stun', type: 'N' }];
  const lock = active(p, 'lock', T);
  const acts = [];
  for (const t of ['A', 'S', grabTypeOf(p)]) {
    if (lockBlocks(lock, t) || (lock && lock.v === t)) continue;
    if (t === 'S' && p.shield <= 0) continue;
    acts.push({ kind: 'basic', type: t });
  }
  if (p.f.taunt && !lockBlocks(lock, 'B')) acts.push({ kind: 'basic', type: 'B', taunt: true });     // Kirby's Taunt
  for (let slot = 1; slot <= skillsOf(p).length; slot++) {
    const s = skillOf(p, slot), st = skillType(p, g, slot);
    if (!active(p, 'stagger', T) && !lockBlocks(lock, st) && p.meter >= skillCost(g, p, o, slot) && (!s.can || s.can(p, o, g)))
      acts.push({ kind: 'skill', slot, type: st });
  }
  if (p.meter >= RULES.FS_COST) acts.push({ kind: 'fs', type: 'FS' });
  return acts;
}

function hook(p, name, ...a) { const fn = p.f[name]; return fn ? (fn(...a) || 0) : 0; }
function withSrc(g, src, fn, owner) { const prev = g.src, prevP = g.srcP; g.src = src; if (owner) g.srcP = owner; try { return fn(); } finally { g.src = prev; g.srcP = prevP; } }
function part(parts, label, v, owner) { if (parts && v) parts.push({ label, v, owner }); }
const fmtPart = x => x.text || `${x.v > 0 ? '+' : '−'}${Math.abs(x.v)} ${x.label}`;

// o: {base, win, clash, fs, raw, aAct, dAct, ignoreArmor, armorMult, what}
function hit(g, att, def, o) {
  const c = { g, me: att, opp: def, act: o.aAct, oppAct: o.dAct, T: g.T };
  const dc = { g, me: def, opp: att, act: o.dAct, oppAct: o.aAct, T: g.T, win: o.win, clash: o.clash };
  const parts = (g.events || g.stats) ? [] : null;
  const AP = att.f.passiveName, DP = def.f.passiveName;
  let d = o.base, v;
  if (!o.raw) {
    if (o.win) {
      if (o.aAct && o.aAct.kind === 'skill') {
        const s = skillOf(att);
        if (s.bonus) { const sn = skillName(att); v = withSrc(g, sn, () => s.bonus(c), att); d += v; part(parts, sn, v, 'a'); }
        if (s.ignoreArmor) o.ignoreArmor = true;
      }
      v = withSrc(g, AP, () => hook(att, 'winBonus', c), att); d += v; part(parts, AP, v, 'a');
      if (att.charge) { d += att.charge; part(parts, 'Charge', att.charge, 'a'); att.charge = 0; }
      if (att.weaken) { if (!o.ignoreArmor) { d -= att.weaken; part(parts, 'Weaken', -att.weaken); } att.weaken = 0; }
      if (o.dAct && o.dAct.kind === 'skill') { v = hook(att, 'punishBonus', c); d += v; part(parts, AP, v, 'a'); }
      v = hook(def, 'vuln', dc); d += v; part(parts, DP, v, 'd');
      if (att.mem.double > 0) { const b0 = d; d *= 2; att.mem.double--; if (parts) parts.push({ text: `×2 ${AP}`, label: AP, v: b0, owner: 'a' }); }
    }
    if (o.clash) {
      v = hook(att, 'clashDealt', c); d += v; part(parts, AP, v, 'a');
      v = hook(def, 'clashTaken', dc); if (v < -50) { if (parts) parts.push({ text: `blocked by ${DP}`, label: DP, v: -Math.max(0, d), owner: 'd' }); } else part(parts, DP, v, 'd'); d += v;
    }
    v = hook(att, 'hitBonus', c); d += v; part(parts, AP, v, 'a');
  }
  if (!o.fs || !o.ignoreArmor) {
    if (!o.ignoreArmor) { const ar = active(def, 'armor', g.T); if (ar) { const m = o.armorMult || 1, cut = Math.max(0, Math.min(d, ar.v * m)); d -= ar.v * m; part(parts, 'Armor', -ar.v * m); if (cut > 0 && def.f.onArmor) withSrc(g, DP, () => def.f.onArmor(dc, cut), def); } }
    if (def.f.reduce) { const b = d; d = def.f.reduce(dc, d); if (parts && d !== b) parts.push({ label: DP, v: d - b, owner: 'd', absorb: def.f.id === 'krool' }); }
    v = hook(def, 'takeMod', dc); d += v; part(parts, DP, v, 'd');
  }
  if (def.mem.mf && def.mem.mf <= g.T && def.mem.mt >= g.T) d = 0;        // Hero's Kaclang: metal, takes no damage
  d = Math.max(0, Math.round(d));
  if (def.f.absorb) { const b = d; d = withSrc(g, DP, () => def.f.absorb(dc, d)); if (b !== d && parts) parts.push({ text: `${DP} absorbs ${b - d}`, label: DP, v: -(b - d), owner: 'd', absorb: true }); }
  def.hp -= d; def.dmgTurn += d;
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def);
    a.dealt += d; b.hitTaken += d;
    if (att.f.id === 'pt') ustat(g, att, `Damage dealt by ${nameOf(att)}`, d);
    if (d > a.biggest) { a.biggest = d; a.biggestWith = o.fs ? fsNameOf(att) : o.what || (o.aAct && o.aAct.kind === 'skill' ? skillName(att) : o.clash ? 'Clash' : NAME[o.aAct ? o.aAct.type : 'A']); a.biggestTurn = g.T; }
    if (o.fs) a.fsDamage += d;
    for (const x of parts) {
      if (x.owner === 'a' && x.v > 0 && x.label !== 'Charge') ustat(g, att, `${x.label} bonus damage`, x.v);
      if (x.owner === 'a' && x.label === 'Charge') ustat(g, att, 'Charge bonus damage', x.v);
      if (x.owner === 'd' && x.v < 0) ustat(g, def, x.absorb ? `Damage absorbed by ${x.label}` : `Damage blocked by ${x.label}`, -x.v);
      if (x.owner === 'd' && x.v > 0) ustat(g, def, `Extra damage taken (${x.label})`, x.v);
    }
  }
  if (g.events) {
    const label = o.fs ? 'FINAL SMASH' : o.clash ? 'clash' : o.what || 'hit';
    emit(g, `${nameOf(att)}'s ${o.fs ? fsNameOf(att) : label} deals ${d} to ${nameOf(def)}${parts.length ? ` (${o.base} base ${parts.map(fmtPart).join(' ')})` : ''}.`);
  }
  if (d > 0) { if (RULES.SKILL_TURN_HIT_METER || !o.dAct || o.dAct.kind !== 'skill') gain(g, def, RULES.HIT_METER, true); if (def.f.onHit) withSrc(g, DP, () => def.f.onHit(dc, d)); }
  return d;
}

// An Attack-type hit meets a raised Shield. sh = shield levels it costs ('B' = instant break).
function blockHit(g, sp, att, sh, what, act) {
  const shBefore = sp.shield;
  const st = stat(g, sp), sa = stat(g, att);
  const lv = sh === 'B' ? RULES.SHIELD_MAX : Math.max(0, (typeof sh === 'number' ? sh : 0) - (sp.f.shieldRes ? sp.f.shieldRes(sp, g) : 0));
  if (st) { st.shieldBlocks = (st.shieldBlocks || 0) + 1; st.shieldTaken = (st.shieldTaken || 0) + Math.min(lv, sp.shield); }
  if (sa) sa.shieldDealt = (sa.shieldDealt || 0) + Math.min(lv, sp.shield);
  ustat(g, sp, 'Attacks shielded');
  // Parry is rolled first, so even a shield-breaking Attack can be parried (only vs a Close Range Attack: never a Projectile, Final Smash or returning projectile)
  // Foresight (Mythra) is rolled before Parry: if it activates the opponent is Locked out of Shield and Parry cannot happen
  let foresight = false;
  if (sp.f.foresight && sp.f.foresight(sp) && g.rng() < RULES.FORESIGHT) {
    foresight = true;
    setStatus(g, att, 'lock', 1, 'S');
    announce(g, sp, `FORESIGHT! ${nameOf(sp)} sees it coming: ${nameOf(att)} can't Shield next turn.`);
    ustat(g, sp, 'Foresights');
  }
  if (!foresight && act && act.types && act.types[0] === 'A' && g.rng() < RULES.PARRY) {
    sp.shield = RULES.SHIELD_MAX; sp.parryT = g.T; att.stunT = g.T + 1;
    fxEv(g, 'parry', sp);
    announce(g, sp, `PARRY! ${nameOf(sp)} refills their shield and gets a free attack.`);
    if (st) st.parries = (st.parries || 0) + 1; ustat(g, sp, 'Parries');
    return 'parry';
  }
  if (lv >= sp.shield) {
    sp.shield = 0; sp.broken = true; sp.stunT = g.T + 1;
    fxEv(g, 'break', sp);
    announce(g, sp, `${nameOf(sp)}'s SHIELD BREAKS! ${nameOf(att)} gets a free attack.`);
    if (st) st.shieldBreaks = (st.shieldBreaks || 0) + 1; ustat(g, att, 'Shields broken');
    return 'break';
  }
  sp.shield -= lv;
  emit(g, `${nameOf(sp)} shields ${what || nameOf(att) + '\'s attack'}: Shield ${sp.shield}/${RULES.SHIELD_MAX}${lv ? ` (−${lv})` : ''}.`);
  // Shield Poke: at 2 shield or lower, an Attack/Projectile has a 1/8 chance to slip through and still do damage
  if (act && shBefore <= RULES.POKE_MAX_SHIELD && act.types && ['A', 'P'].includes(act.types[0]) && !(act.sk && act.sk.noPoke) && !sp.f.noPoke && g.rng() < RULES.POKE) {
    fxEv(g, 'poke', sp);
    announce(g, att, `SHIELD POKE! ${nameOf(att)}'s attack slips through ${nameOf(sp)}'s shield.`);
    ustat(g, att, 'Shield Pokes');
    return 'poke';
  }
  return 'block';
}

// f.fs = { dmg, sh (shield levels, 'B' breaks), ignoreArmor, armorMult, rider(c) }. A Shield can block it, but it does heavy shield damage.
function finalSmash(g, att, def, aAct, dAct) {
  const fs = att.f.fs || { dmg: 14 };
  const c = { g, me: att, opp: def, act: aAct, oppAct: dAct, T: g.T };
  if (dAct.kind !== 'stun' && dAct.types && dAct.types.includes('S') && def.shield > 0 && dAct.kind !== 'fs') {
    const sh = fs.sh ?? RULES.FS_SHIELD;
    const r = blockHit(g, def, att, sh, `${fsNameOf(att)}`);
    if (r !== 'break') { fxEv(g, 'fsblock', def); announce(g, def, `${nameOf(def)} blocked ${fsNameOf(att)}!`); const st = stat(g, def); if (st) st.fsBlocked = (st.fsBlocked || 0) + 1; ustat(g, def, 'Final Smashes blocked'); }
    return;
  }
  const base = typeof fs.dmg === 'function' ? fs.dmg(c) : fs.dmg;
  if (fs.hits > 1) { const e = Math.round(base / fs.hits); for (let k = 0; k < fs.hits; k++) if (def.hp > 0) hit(g, att, def, { base: k === 0 ? base - e * (fs.hits - 1) : e, fs: true, aAct, dAct, ignoreArmor: !!fs.ignoreArmor, armorMult: 1 }); }
  else hit(g, att, def, { base, fs: true, aAct, dAct, ignoreArmor: !!fs.ignoreArmor, armorMult: fs.armorMult || 1 });
  if (fs.rider && def.hp > -999) withSrc(g, fsNameOf(att), () => fs.rider(c), att);
}

function nameOf(p) {
  if (p.f.forms) return p.f.forms[p.form].name;
  return (p.skin && p.skin.display) || p.f.name;
}
function fsNameOf(p) { const n = p.f.fsName; return typeof n === 'function' ? n(p) : n || 'Final Smash'; }

// ---------- affinity ----------
// my type mt vs their type ot: 2 win, 1 clash/whiff, 0 lose. A Special's plan can negate/absorb a type, or carry beats/loses.
// what a Special's plan negates: a list of types, or a function of the opposing act (G&W's Oil Panic only absorbs energy-based Projectiles)
const negOf = (x, y) => { const n = x.plan && x.plan.negates; return typeof n === 'function' ? n(y) : n; };
function sc(a, mt, b, ot) {
  if (mt === 'N') return ot === 'N' ? 1 : 0;
  if (ot === 'N') return 2;
  const sa = a.sk, sb = b.sk, na = negOf(a, b), nb = negOf(b, a);
  if (na && na.includes(ot)) return 2;
  if (nb && nb.includes(mt)) return 0;
  const L = (s, k, act) => { const v = s && s[k]; return typeof v === 'function' ? v(act) : v; };
  const ba = L(sa, 'beats', a), bb = L(sb, 'beats', b), la = L(sa, 'loses', a), lb = L(sb, 'loses', b);
  if (ba && ba.includes(ot)) return 2;
  if (bb && bb.includes(mt)) return 0;
  if (la && la.includes(ot)) return 0;
  if (lb && lb.includes(mt)) return 2;
  if (BEATS[mt].includes(ot)) return 2;
  if (BEATS[ot].includes(mt)) return 0;
  return 1;
}
// hybrid types resolve as the better result
function score(a, b) {
  if (a.pocketing) return { s: 2, mode: 'absorb' };
  if (b.pocketing) return { s: 0, mode: b.types[0] };
  let best = -1, mode = a.types[0];
  for (const mt of a.types) { let worst = 3; for (const ot of b.types) worst = Math.min(worst, sc(a, mt, b, ot)); if (worst > best) { best = worst; mode = mt; } }
  const na = negOf(a, b);
  if (best === 2 && na && na.includes(b.types[0]) && (a.plan.absorb || a.plan.consume || !BEATS[mode].includes(b.types[0]))) mode = a.plan.absorb ? 'absorb' : 'negate';
  return { s: best, mode };
}

function makePlan(g, p, o, a, i) {
  const c = { g, me: p, opp: o, act: a, oppAct: null, T: g.T };
  if (a.kind === 'basic') { a.sk = null; a.types = [a.type]; a.plan = { dmg: a.type === 'A' ? (formOf(p).attack ?? RULES.BASE) : isGrabT(a.type) ? (formOf(p).grabDmg ?? RULES.BASE) : 0, sh: a.type === 'A' ? 1 : 0 }; return; }
  if (a.kind === 'fs') { a.sk = null; a.types = ['FS']; a.plan = { dmg: 0, sh: 0 }; return; }
  if (a.kind === 'stun') { a.sk = null; a.types = ['N']; a.plan = { dmg: 0, sh: 0 }; return; }
  const s = skillOf(p, a.slot || 1); a.sk = s;
  const pl = s.plan ? withSrc(g, skillName(p), () => s.plan(c), p) : { dmg: typeof s.dmg === 'function' ? s.dmg(c) : s.dmg, sh: typeof s.sh === 'function' ? s.sh(c) : (s.sh ?? 0) };
  a.plan = { dmg: 0, sh: 0, ...pl };
  a.types = a.plan.types || skillTypes(p, g, a.slot || 1);
  a.type = a.types[0];
}

// ---------- resolve one turn ----------
function resolve(g, acts) {
  const T = g.T, P = g.p;
  const res = ['tie', 'tie'];
  const S = (p, fn) => withSrc(g, p.f.passiveName, fn, p);
  acts = acts.map(a => ({ ...a }));
  for (let i = 0; i < 2; i++) if (stunned(P[i], T)) acts[i] = { kind: 'stun', type: 'N' };
  for (let i = 0; i < 2; i++) P[i].cur = acts[i].kind === 'skill' ? (acts[i].slot || 1) : 1;
  const eggd = [0, 1].map(i => !!(P[1 - i].f.id === 'yoshi' && active(P[i], 'egg', T)));   // Yoshi's guaranteed action
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i], a = acts[i];
    p.dmgTurn = 0; p.usedShield = false;
    if (a.kind === 'skill') {
      const cost = skillCost(g, p, o); p.meter -= cost; const s = skillOf(p);
      emit(g, `${nameOf(p)} spends ${cost} meter on ${skillName(p)}.`); if (o.f.taxOpp) ustat(g, o, `Extra meter paid by opponent (${o.f.passiveName})`, o.f.taxOpp);
      makePlan(g, p, o, a, i);
      if (s.onUse) withSrc(g, skillName(p), () => s.onUse({ g, me: p, opp: o, act: a, oppAct: acts[1 - i], T, plan: a.plan }), p);
      if (a.plan.onUse) withSrc(g, skillName(p), () => a.plan.onUse({ g, me: p, opp: o, act: a, T }), p);
    } else if (a.kind === 'fs') { emit(g, `${nameOf(p)} unleashes a FINAL SMASH: ${fsNameOf(p)}!`); p.meter = 0; makePlan(g, p, o, a, i); }
    else makePlan(g, p, o, a, i);
    if (a.types.includes('S') && !(a.sk && a.sk.noShield)) p.usedShield = true;
    if (a.taunt) { p.copy = null; p.copyLoss = 0; }
    if (p.f.onPlanned) p.f.onPlanned({ g, me: p, opp: o, act: a, T });
    // traps left on this fighter: Dark Samus's mine (Attack-type) and Diddy's Banana Peel (Attack- or Grab-type)
    if (p.mem.mine && a.types.includes('A')) { p.mem.mine = 0; selfDmg(p, 4, g, 'Mine'); }
    if (p.mem.peel && (a.types.includes('A') || a.types.some(t => isGrabT(t)))) { p.mem.peel = 0; announce(g, o, `${nameOf(p)} slips on the Banana Peel!`); selfDmg(p, 8, g, 'Banana Peel'); setStatus(g, p, 'stagger', 1); }
  }
  // Isabelle / Villager: a basic Grab beats a Projectile and pockets it
  for (let i = 0; i < 2; i++) if (P[i].f.grabPocket && acts[i].kind === 'basic' && isGrabT(acts[i].type) && acts[1 - i].types[0] === 'P' && acts[1 - i].kind !== 'fs') acts[i].pocketing = true;
  for (let i = 0; i < 2; i++) {
    const p = P[i], o = P[1 - i];
    if (acts[i].kind === 'basic' && !acts[i].taunt) gain(g, p, 1, true);
    { const ev = RULES.SPEED_METER[speedOf(p)]; if (ev && T % ev === 0 && acts[i].kind !== 'stun') { withSrc(g, 'Speed', () => gain(g, p, 1)); } }
    if (p.f.turnMeter) S(p, () => gain(g, p, p.f.turnMeter({ g, me: p, opp: o, T, act: acts[i] })));
    if (acts[1 - i].kind === 'skill' && p.f.onOppSkill) S(p, () => p.f.onOppSkill({ g, me: p, opp: o, T }));
  }
  runScheduled(g, acts);   // boomerangs coming back land before the exchange
  const [a0, a1] = acts;
  let winner = -1, kind = 'none', priority = false, outright = false, modes = [null, null], pc = null;
  if (a0.kind === 'fs' || a1.kind === 'fs') {
    kind = 'fs';
    for (const i of [0, 1]) if (acts[i].kind === 'fs') finalSmash(g, P[i], P[1 - i], acts[i], acts[1 - i]);
  } else if (a0.kind === 'stun' && a1.kind === 'stun') kind = 'whiff';
  else {
    const r0 = score(a0, a1), r1 = score(a1, a0);
    modes = [r0.mode, r1.mode];
    if (r0.s === r1.s) {
      if (a0.kind !== a1.kind && a0.type === a1.type && a0.type !== 'N') { winner = a0.kind === 'skill' ? 0 : 1; priority = true; }
      else if (r0.mode === 'A' && r1.mode === 'A') {
        const w0 = (a0.kind === 'skill' && a0.sk.clashWin) || (P[0].f.clashWinNow && P[0].f.clashWinNow(P[0])), w1 = (a1.kind === 'skill' && a1.sk.clashWin) || (P[1].f.clashWinNow && P[1].f.clashWinNow(P[1]));
        if (w0 && !w1) { winner = 0; outright = true; } else if (w1 && !w0) { winner = 1; outright = true; } else kind = 'clash';
      } else if (r0.mode === 'P' && r1.mode === 'P' && ((a0.sk && a0.sk.projWin && a0.sk.projWin(a1.plan)) || (a1.sk && a1.sk.projWin && a1.sk.projWin(a0.plan)))) {
        winner = a0.sk && a0.sk.projWin && a0.sk.projWin(a1.plan) ? 0 : 1; outright = true;
      } else if (r0.mode === 'P' && r1.mode === 'P' && a0.plan && a1.plan && (pc = projClash(g, P, acts)).any) { kind = 'pclash';
      } else if (isGrabT(r0.mode) && isGrabT(r1.mode) && speedOf(P[0]) !== speedOf(P[1])) {
        // Grab clash: the faster fighter (higher Speed rating) wins outright; same Speed rating whiffs
        winner = speedOf(P[0]) > speedOf(P[1]) ? 0 : 1; outright = true;
      } else kind = 'whiff';
    } else winner = r0.s > r1.s ? 0 : 1;
    // Bowser's Tough Guy: his Attacks clash with weak Projectiles instead of losing to them
    if (winner >= 0 && [0, 1].some(i => P[i].f.toughProj && acts[i].types[0] === 'A' && acts[1 - i].types[0] === 'P' && acts[1 - i].plan.dmg < P[i].f.toughProj)) { winner = -1; kind = 'clash'; outright = false; }
  }

  if (winner >= 0) {
    kind = 'win';
    const W = P[winner], L = P[1 - winner], wa = acts[winner], la = acts[1 - winner], wm = modes[winner];
    res[winner] = 'win'; res[1 - winner] = 'lose';
    if (la.kind === 'stun') emit(g, `${nameOf(L)} can't act: ${nameOf(W)} gets a free attack.`);
    else if (priority) emit(g, `Priority: ${nameOf(W)}'s special beats a basic ${NAME[wa.type]}.`);
    else if (outright) emit(g, `${nameOf(W)}'s ${skillName(W)} wins the clash outright.`);
    else emit(g, `${NAME[wm === 'negate' || wm === 'absorb' ? wa.type : wm]} beats ${NAME[la.type]}: ${nameOf(W)} wins the exchange.`);
    const cW = { g, me: W, opp: L, act: wa, oppAct: la, T };
    const cL = { g, me: L, opp: W, act: la, oppAct: wa, T };
    landWin(g, W, L, wa, la, wm, cW, cL);
    if (W.f.onWin) S(W, () => W.f.onWin(cW));
    if (L.f.onLose) S(L, () => L.f.onLose(cL));
    if (la.kind === 'skill') { const s = skillOf(L); emit(g, `${nameOf(L)}'s ${skillName(L)} was read.`); if (s.onSkillLose) s.onSkillLose(cL); if (L.f.onSkillLose) S(L, () => L.f.onSkillLose(cL)); }
  } else if (kind === 'clash') {
    emit(g, 'Attack vs Attack: CLASH!');
    for (const i of [0, 1]) {
      const a = acts[i], d0 = acts[1 - i], full = (d0.kind === 'skill' && d0.sk.fullClash) || !!P[i].f.clashFull;
      let base = full ? a.plan.dmg : Math.max(1, Math.round(a.plan.dmg / 2));
      // Speed: the faster fighter takes less from a clash
      const slow = Math.min(RULES.CLASH_SPEED_CAP, Math.max(0, speedOf(P[1 - i]) - speedOf(P[i]))) * RULES.CLASH_SPEED_PER;
      if (slow) base = Math.max(1, base - slow);
      hit(g, P[i], P[1 - i], { base, clash: true, aAct: a, dAct: d0 });
    }
  } else if (kind === 'pclash') {
    for (const m of pc.msgs) emit(g, m);
    for (const i of [0, 1]) if (pc.land[i].length) { res[i] = 'win'; landStrike(g, P[i], P[1 - i], acts[i], acts[1 - i], { g, me: P[i], opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T }, false, pc.land[i]); }
    for (const i of [0, 1]) if (!pc.land[i].length && pc.land[1 - i].length) res[i] = 'lose';
  } else if (kind === 'whiff') emit(g, `${NAME[a0.type] || 'Nothing'} vs ${NAME[a1.type] || 'Nothing'}: whiff, nothing happens.`);
  if (kind === 'clash' || kind === 'whiff') for (let i = 0; i < 2; i++) {
    const p = P[i]; if (p.f.onTie) S(p, () => p.f.onTie({ g, me: p, opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T, kind }));
  }
  // Yoshi's Egg: his action lands even if it loses
  for (let i = 0; i < 2; i++) if (eggd[1 - i] && res[1 - i] !== 'win') {
    const Y = P[1 - i], O = P[i], ya = acts[1 - i];
    if (['A', 'P', 'G', 'CG'].includes(ya.type) && O.hp > 0) { emit(g, `The Egg can't dodge: ${nameOf(Y)}'s action lands anyway.`); landStrike(g, Y, O, ya, acts[i], { g, me: Y, opp: O, act: ya, oppAct: acts[i], T }, true); }
  }
  // attachments (C4 / Mechakoopa) pass back on a win, then tick down
  for (let i = 0; i < 2; i++) {
    const p = P[i], at = p.attach;
    if (at && res[i] === 'win' && !at.fresh && !at.noPass) { const q = P[1 - i]; if (!q.attach) { q.attach = { ...at, by: i }; p.attach = null; announce(g, p, `${nameOf(p)} passes the ${at.name} back!`); } }
  }
  for (let i = 0; i < 2; i++) { const at = P[i].attach; if (at) { if (at.fresh) at.fresh = false; else at.left--; } }
  for (let i = 0; i < 2; i++) {
    const p = P[i], at = p.attach;
    if (at && at.left <= 0) { p.attach = null; withSrc(g, at.name, () => { announce(g, p, `${at.name} explodes on ${nameOf(p)}!`); selfDmg(p, at.dmg, g, `${at.name} explosion`, P[at.by]); gain(g, p, RULES.HIT_METER, true); }); }
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    for (const b of p.burns) if (b.start <= T && b.left > 0 && p.hp > 0) { selfDmg(p, b.x, g, DOT[b.kind || 'burn'][1], b.by >= 0 ? g.p[b.by] : null); b.left--; }
    p.burns = p.burns.filter(b => b.left > 0);
  }
  for (let i = 0; i < 2; i++) {
    const p = P[i];
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, types: acts[i].types, res: res[i], T, oppSkill: acts[1 - i].kind === 'skill', fsk: kind });
    if (p.hist.length > 6) p.hist.shift();
    // end lag only hits a Special that did not land (a successful big hit has no recovery)
    if (acts[i].kind === 'skill' && acts[i].plan && acts[i].plan.endlag && res[i] !== 'win' && p.hp > 0) { p.stunT = T + 1; emit(g, `${nameOf(p)} is left open: end lag from ${skillName(p)}.`); }
    // a Shield that whiffs (vs Shield, Counter, Reflector or Buff) costs levels: 1, then 2, then 3 on consecutive whiffs. Too much and it breaks itself.
    if (p.usedShield) {
      const whiffed = kind === 'whiff' && ['S', 'C', 'R', 'B'].includes(acts[1 - i].type);   // only a shield that met nothing to block pays
      if (whiffed && !p.broken && p.parryT !== T && p.hp > 0) {
        const c = p.shStreak = (p.shStreak || 0) + 1;
        if (c >= p.shield) {
          p.shield = 0; p.broken = true; p.stunT = T + 1; fxEv(g, 'break', p);
          announce(g, p, `${nameOf(p)} holds their shield too long: it BREAKS!`);
          const st = stat(g, p); if (st) st.shieldBreaks = (st.shieldBreaks || 0) + 1;
        } else { p.shield -= c; emit(g, `${nameOf(p)}'s shield strains: −${c} (Shield ${p.shield}/${RULES.SHIELD_MAX}).`); }
      } else if (!whiffed || p.parryT === T) p.shStreak = 0;
    } else p.shStreak = 0;
    // a shield recharges one level every turn the fighter takes a different action (not while stunned or shielding); a broken shield refills fully once the stun is over
    if (p.broken && p.stunT === T + 1) { /* still stunned next turn */ }
    else if (p.broken) { p.broken = false; p.shield = RULES.SHIELD_MAX; emit(g, `${nameOf(p)}'s shield fully refills.`); }
    else if (!p.usedShield && acts[i].kind !== 'stun' && p.shield < RULES.SHIELD_MAX) p.shield++;   // only by taking a different action: no recovery while stunned
    if (p.f.onTurnEnd) S(p, () => p.f.onTurnEnd({ g, me: p, opp: P[1 - i], act: acts[i], oppAct: acts[1 - i], T, res: res[i] }));
    if (p.hp <= 0 && p.f.onLethal) S(p, () => p.f.onLethal({ g, me: p, T }));
  }
  const ko0 = P[0].hp <= 0, ko1 = P[1].hp <= 0;
  if (ko0 || ko1) { g.over = true; g.winner = ko0 && ko1 ? -1 : ko0 ? 1 : 0; }
  g.T++;
  if (!g.over && g.T > RULES.TURN_LIMIT) { g.over = true; g.winner = -1; emit(g, 'Turn limit reached: draw.'); }
  return { winner, kind, acts };
}

// The winner's action lands, by the type it won with
function landWin(g, W, L, wa, la, wm, cW, cL) {
  const T = g.T;
  if (wa.kind === 'stun') return;
  if (la.kind === 'stun' && !['A', 'P', 'G', 'CG'].includes(wm)) return;   // a stunned opponent has nothing to block or reflect
  if (wm === 'S' && wa.kind === 'skill' && wa.sk.noShield) {   // Kirby's Stone / Steve's Block: blocks without spending shield levels
    emit(g, `${nameOf(W)}'s ${skillName(W)} blocks ${nameOf(L)}'s ${la.kind === 'skill' ? skillName(L) : 'attack'}.`);
    if (wa.sk.blockDmg && la.types[0] === 'A') withSrc(g, skillName(W), () => hit(g, W, L, { base: wa.sk.blockDmg, aAct: wa, dAct: la, what: skillName(W) }), W);
    return;
  }
  if (wm === 'S') {
    const r = blockHit(g, W, L, la.plan.sh, `${nameOf(L)}'s ${la.kind === 'skill' ? skillName(L) : 'attack'}`, la);
    if (r === 'poke') { landStrike(g, L, W, la, wa, cL, true); return; }
    if (r !== 'break' && L.f.onBlocked) withSrc(g, L.f.passiveName, () => L.f.onBlocked(cL), L);
    if (r === 'parry' || r === 'block') { if (W.f.onBlock) withSrc(g, W.f.passiveName, () => W.f.onBlock(cW), W); }
    if (wa.kind === 'skill' && wa.sk.reflect && la.types[0] === 'P' && la.plan.dmg > 0 && r !== 'break') reflectIn(g, W, L, la);
    return;
  }
  if (wm === 'R') { reflectIn(g, W, L, la); if (wa.kind === 'skill' && wa.plan.rfx) withSrc(g, skillName(W), () => wa.plan.rfx({ g, me: W, opp: L, act: wa, oppAct: la, T }), W); return; }
  if (wm === 'negate') { if (wa.plan.onNeg) withSrc(g, skillName(W), () => wa.plan.onNeg(cW), W);
    emit(g, `${nameOf(W)}'s ${skillName(W)} stops ${nameOf(L)}'s ${la.kind === 'skill' ? skillName(L) : 'attack'} (no damage).`); return; }
  if (wm === 'absorb') { W.mem.pocket = { dmg: la.plan.dmg, sh: la.plan.sh, fx: la.plan.fx }; W.mem.pocketFrom = `${nameOf(L)}'s ${skillName(L)}`; announce(g, W, `${nameOf(W)} pockets ${nameOf(L)}'s ${skillName(L)}!`); ustat(g, W, 'Projectiles pocketed'); return; }
  if (wm === 'B' || (wa.kind === 'basic' && wa.type === 'S')) return;
  landStrike(g, W, L, wa, la, cW, false);
}
function landStrike(g, W, L, wa, la, cW, forced, only) {
  const s = wa.sk, pl = wa.plan, lands = k => !only || only.includes(k);   // `only`: which hits of a multi-hit Projectile get through a clash
  const base = pl.dmg;
  if (wa.kind === 'basic' && wa.type === 'S') return;
  let d = 0;
  const o = { base, win: true, aAct: wa, dAct: la, ignoreArmor: !!(s && s.ignoreArmor) };
  if (pl.ko20 && L.hp - base < 20 && L.hp > 0) { announce(g, W, `${skillName(W)} is a KO blow!`); L.hp = 0; }
  else if (pl.parts || pl.hits > 1) {   // several separate hits (Armor reduces each one)
    const parts = pl.parts || (() => { const n = pl.hits, e = Math.round(base / n), a = []; for (let k = 0; k < n; k++) a.push(k === 0 ? base - e * (n - 1) : e); return a; })();
    parts.forEach((b, k) => { if (L.hp > 0 && lands(k)) d += hit(g, W, L, { ...o, base: b, win: o.win && k === 0, what: k === 0 ? undefined : 'extra hit' }); });
  }
  else if ((base > 0 || pl.forceHit) && lands(0)) d = hit(g, W, L, o);
  if (wa.kind === 'skill' && (!only || only.length)) {
    if (pl.fx) withSrc(g, skillName(W), () => pl.fx(cW, d), W);
    if (pl.own) withSrc(g, skillName(W), () => pl.own(cW, d), W);
    if (pl.attach && L.hp > 0) attachTo(g, W, L, pl.attach);
  }
  if (la.kind === 'skill' && la.sk.gordo && wa.type === 'A') selfDmg(L, la.sk.gordoDmg ?? la.plan.dmg, g, `${skillName(L)} sent back`, W);   // Dedede's Gordo
  if (la.kind === 'skill' && la.sk.trade && wa.types[0] === 'A' && W.hp > 0) {                                           // reflectors/counters trade with an Attacker
    withSrc(g, skillName(L), () => { hit(g, L, W, { base: la.plan.dmg, aAct: la, dAct: wa, what: skillName(L) }); if (la.plan.rfx) la.plan.rfx({ g, me: L, opp: W, act: la, oppAct: wa, T: g.T }); }, L);
  }
}
// a Projectile is reflected back at its owner with the same damage and effects
function reflectIn(g, R, owner, pa) {
  const pl = pa.plan;
  if (!(pl.dmg > 0 || pl.fx || pl.attach)) { emit(g, `${nameOf(R)} reflects nothing.`); return; }
  fxEv(g, 'reflect', R);
  announce(g, R, `${nameOf(R)} reflects ${nameOf(owner)}'s ${pa.kind === 'skill' ? skillName(owner) : 'shot'} back!`); ustat(g, R, 'Projectiles reflected');
  const d = pl.dmg > 0 ? hit(g, R, owner, { base: pl.dmg, raw: true, aAct: { kind: 'skill', type: 'R' }, dAct: pa, what: 'reflected ' + (pa.kind === 'skill' ? skillName(owner) : 'shot') }) : 0;
  if (pl.fx) withSrc(g, pa.kind === 'skill' ? skillName(owner) : 'reflected', () => pl.fx({ g, me: R, opp: owner, act: pa, oppAct: null, T: g.T }, d), R);
  if (pl.attach && owner.hp > 0) attachTo(g, R, owner, pl.attach);   // a stuck-on Projectile (bomb, C4, Mechakoopa) sticks to its owner instead
}
function attachTo(g, W, L, at) {
  if (at.name === 'C4' && L.attach && L.attach.name === 'C4') { const x = L.attach; L.attach = null; announce(g, W, 'C4 detonates early!'); withSrc(g, 'C4', () => selfDmg(L, x.dmg, g, 'C4 explosion', W)); return; }
  L.attach = { ...at, by: g.p.indexOf(W), fresh: true };
  announce(g, W, `${at.name} sticks to ${nameOf(L)}!`);
}
function runScheduled(g, acts) {
  const keep = [];
  for (const s of g.sched) {
    if (s.T !== g.T) { keep.push(s); continue; }
    const O = g.p[s.owner], V = g.p[1 - s.owner], va = acts[1 - s.owner];
    if (O.hp <= 0 || V.hp <= 0) continue;
    if (va.types && va.types.includes('S') && V.shield > 0) { blockHit(g, V, O, s.sh, `the returning ${s.name}`); continue; }
    if (va.types && va.types.includes('R') && va.kind === 'skill') { fxEv(g, 'reflect', V); withSrc(g, s.name, () => hit(g, V, O, { base: s.dmg, raw: true, aAct: va, dAct: { kind: 'skill' }, what: `reflected ${s.name}` })); continue; }
    withSrc(g, s.name, () => hit(g, O, V, { base: s.dmg, win: false, aAct: { kind: 'skill', type: 'P' }, dAct: va, what: `returning ${s.name}` }), O);
  }
  g.sched = keep;
}

module.exports = { wtActive, RULES, BEATS, NAME, makeRng, setStatus, active, gain, drain, heal, selfDmg, burn, charge, weaken,
  newGame, cloneGame, fxEv, emit, announce, withSrc, finalSmash, fsNameOf, nameOf, skillName, ustat, legalActions, resolve, prepTurn, speedOf, skillOf, skillsOf, formOf, grabTypeOf, swapForm, setStartForm, skillType, skillTypes, skillCost, last, wonLast, lostLast, isGrabT, hit, stunned, lockBlocks };
