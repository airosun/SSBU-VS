// SSBU VS! v3 fighters. Every kit is read from the editable module (v3/kits-v3): numbers, names, types and text.
// This file only holds the CODE for effects: a shared builder handles the common ones (Burn / Freeze / Poison,
// 1/8 Paralyze, Counters, Reflectors, KO-under-20, end lag) and `OV` below has the one-off Specials and passives.
'use strict';
const E = require('./engine');
const KM = require('../v3/kits-v3');
const { setStatus, active, gain, drain, heal, selfDmg, burn, charge, weaken, last, wonLast, lostLast } = E;

const isA = a => a && a.type === 'A', isC = a => a && a.type === 'C', isGr = a => a && E.isGrabT(a.type);
const basic = a => a && a.kind === 'basic', skillAct = a => a && a.kind === 'skill';
const slotOf = a => skillAct(a) ? a.slot || 1 : 0;
const opSkill = c => skillAct(c.oppAct);
const rnd = (c, n) => Math.floor(c.g.rng() * n);
const st1 = (c, name, turns = 1, v) => setStatus(c.g, c.opp, name, turns, v);
const dot = (x, n, kind) => c => burn(c.g, c.opp, x, n, kind);
const para8 = c => { if (c.g.rng() < 1 / 8) setStatus(c.g, c.opp, 'paralyze', 1); };
const armorNow = (p, T, v) => { p.st.armor = { from: T, until: T, v }; };      // Armor that applies to the hit taken THIS turn
// level up on a win: a basic win always counts; with notSlot, wins with the OTHER Special count too
const lvlUp = (k, max, notSlot) => c => { if (basic(c.act) || (notSlot && skillAct(c.act) && slotOf(c.act) !== notSlot)) c.me.mem[k] = Math.min(max, (c.me.mem[k] || 0) + 1); };
const sched = (name, dmg, sh, gap) => c => { c.g.sched.push({ T: c.g.T + gap, owner: c.g.p.indexOf(c.me), dmg, sh, name }); };
const shv = v => v === 'BREAK' ? 'B' : v;
const killBelow = (c, below, why) => { if (c.opp.hp > 0 && c.opp.hp < below) { E.announce(c.g, c.me, `${why || 'Critical Hit'}! ${E.nameOf(c.opp)} is KO'd.`); c.opp.hp = 0; } };

// ---------- generic effect riders, read from the kit text ----------
function textFx(t) {
  const fx = []; let m;
  const re = /(burn|freeze|poison)s?(?: the opponent for|:)?\s*(\d+) per turn for (\d+) turns?/ig;
  while ((m = re.exec(t))) fx.push(dot(+m[2], +m[3], m[1].toLowerCase()));
  if (/1\/8 chance to Paralyze/i.test(t)) fx.push(para8);
  return fx.length ? c => fx.forEach(f => f(c)) : null;
}
const textOwn = t => { const m = t.match(/(?:takes Recoil|recoil) (\d+)/i); return m ? (c => selfDmg(c.me, +m[1], c.g, 'recoil')) : null; };

// Build one Special from its module data. o: { plan(c, base) | x(c, base) -> extra plan fields, ...skill props (trade, can, onUse, clashWin, ...) }
function mkSkill(d, o = {}) {
  const { plan, x, types, name, energy, ...rest } = o;
  const dmg = typeof d.dmg === 'number' ? d.dmg : 0, sh = typeof d.sh === 'number' ? d.sh : (x => x === 'BREAK' ? 'B' : Number(x) || 0)(String(d.sh).split(',')[0]);
  const fx = textFx(d.text), own = textOwn(d.text), ko = /Instant KO if the hit would leave them under 20/i.test(d.text), lag = /End lag only if it misses/i.test(d.text);
  const base = { dmg, sh, ...(fx ? { fx } : {}), ...(own ? { own } : {}), ...(ko ? { ko20: true } : {}), ...(lag ? { endlag: true } : {}) };
  const s = { name: name || d.name, types: types || String(d.type).split('+'), cost: d.cost, data: d, ...rest };
  const mark = (c, pl) => { if (energy) pl.energy = typeof energy === 'function' ? !!energy(c, pl) : true; return pl; };   // energy-based Projectile (G&W's Oil Panic absorbs these)
  s.plan = plan ? c => mark(c, { ...plan(c, base) }) : c => mark(c, { ...base, ...(x ? x(c, base) : {}) });
  return s;
}
// Generic Final Smash riders, read from the kit text; `extra` runs afterwards.
function fsRider(t, extra) {
  const fx = []; let m;
  const re = /Burn (\d+) \((\d+) turns?\)/ig; while ((m = re.exec(t))) { const x = +m[1], n = +m[2]; fx.push(c => burn(c.g, c.opp, x, n)); }
  const hit = (rx, f) => { const r = t.match(rx); if (r) { const a = r[1], b = r[2]; fx.push(c => f(c, a, b)); } };
  hit(/Frozen (\d+) \((\d+) turns?\)/i, (c, x, n) => burn(c.g, c.opp, +x, +n, 'freeze'));
  hit(/(?:^|[ .])Heals? (\d+)/, (c, x) => heal(c.me, +x, c.g));
  hit(/Weaken (\d+)/, (c, x) => weaken(c.opp, +x, c.g));
  hit(/Drain (\d+)/, (c, x) => drain(c.opp, +x, c.g));
  hit(/Stagger(?: \((\d+) turns?\))?/, (c, x) => st1(c, 'stagger', +(x || 1)));
  hit(/Paralyze(?: \((\d+) turns?\))?/, (c, x) => st1(c, 'paralyze', +(x || 1)));
  hit(/Lock (Attack|Shield|Grab)/, (c, x) => st1(c, 'lock', 1, { Attack: 'A', Shield: 'S', Grab: 'G' }[x]));
  hit(/gains? (\d+) meter/i, (c, x) => gain(c.g, c.me, +x));
  hit(/Charge (\d+)/, (c, x) => charge(c.me, +x, c.g));
  hit(/takes Recoil (\d+)/i, (c, x) => selfDmg(c.me, +x, c.g, 'recoil'));
  hit(/Armor (\d+) (?:for (\d+) turns|next turn)/, (c, x, n) => setStatus(c.g, c.me, 'armor', +(n || 1), +x));
  return c => { fx.forEach(f => f(c)); if (extra) extra(c); };
}

const OV = {};      // per-fighter code, keyed by id: { s1, s2, forms: {key: {s1, s2}}, fs: {dmg, rider, ignoreArmor}, ...passive hooks }
const T_ = (id, o) => { OV[id] = o; };

// ===== A: Banjo – Falco =====
T_('banjo', {
  initMem: () => ({ ww: 5 }),
  s1: { can: p => (p.mem.ww ?? 5) > 0, onUse: c => { c.me.mem.ww = (c.me.mem.ww ?? 5) - 1; armorNow(c.me, c.T, 2); } },
  s2: { onSkillLose: c => { if (isA(c.oppAct) || isGr(c.oppAct)) { E.announce(c.g, c.me, 'Kazooie\'s egg flies out the back!'); E.hit(c.g, c.me, c.opp, { base: 6, aAct: c.act, dAct: c.oppAct, what: 'Rear Egg' }); } } },
  fs: { extra: c => { c.me.mem.ww = Math.min(5, (c.me.mem.ww ?? 5) + 1); } },
  res: p => [{ k: 'Wonderwing', v: p.mem.ww ?? 5, max: 5 }],
});
T_('bayo', {
  winBonus: c => (basic(c.act) && isA(c.act)) || slotOf(c.act) === 1 ? 2 : 0,                      // Bullet Arts
  onBlocked: c => { if (basic(c.act) ? isA(c.act) : slotOf(c.act) === 1) { E.announce(c.g, c.me, 'Bullet Arts: the bullets slip through the shield!'); E.hit(c.g, c.me, c.opp, { base: 2, raw: true, aAct: c.act, dAct: c.oppAct, what: 'Bullet Arts' }); } },
  s1: { x: () => ({ dmg: 18, hits: 2 }) },
  s2: { x: () => ({ onUse: c => { selfDmg(c.me, 2, c.g, 'Witch Time'); charge(c.me, 9, c.g); }, own: c => { c.me.mem.wt = c.T + 1; c.me.mem.wtEnd = c.T + 1; E.announce(c.g, c.me, 'Witch Time! Bayonetta sees the next move first.'); } }) },
  fs: { extra: c => { c.me.mem.wt = c.T + 1; c.me.mem.wtEnd = c.T + 1; } },
});
T_('bowser', {
  clashTaken: () => -99, clashFull: true, toughProj: 8,                                        // Tough Guy
  s2: { x: () => ({ fx: c => { if (isGr(c.oppAct)) selfDmg(c.opp, 4, c.g, 'Bowser Bomb'); } }) },
});
T_('bjr', {
  initMem: () => ({ car: 1, wreck: 0 }),
  reduce: (c, d) => { const m = c.me.mem; if (!m.car || m.wreck > c.T) return d; if (d >= 15) { m.car = 0; m.wreck = c.T + 4; E.announce(c.g, c.me, 'The Clown Car is wrecked!'); return d; } return Math.max(0, d - 2); },
  onTurnEnd: c => { const m = c.me.mem; if (!m.car && m.wreck <= c.T) { m.car = 1; E.announce(c.g, c.me, 'The Clown Car is rebuilt.'); } },
  s1: { beats: ['P'] },
  s2: { x: () => ({ attach: { name: 'Mechakoopa', dmg: 16, left: 2 } }) },
  fs: { rider: c => { weaken(c.opp, 4, c.g); c.opp.mem.blind = c.T + 1; E.announce(c.g, c.me, `${E.nameOf(c.opp)} is blinded: their actions are shuffled!`); } },
  res: p => [{ k: 'Clown Car', v: p.mem.car ? 1 : 0, max: 1 }],
});
T_('byleth', {
  s1: { projWin: pl => pl.dmg < 20, x: c => { if (c.g.rng() < 1 / 6) { E.announce(c.g, c.me, 'Critical hit!'); return { dmg: 20 }; } return {}; } },
  s2: { x: c => { if (c.g.rng() < 1 / 6) { E.announce(c.g, c.me, 'Areadbhar strikes true! Critical hit!'); return { dmg: 24 }; } return {}; } },
  fs: { ignoreArmor: true },
});
T_('chrom', {
  onWin: c => lvlUp('fb', 3)(c),
  s1: { plan: c => { const l = c.me.mem.fb || 0; return { dmg: [11, 15, 19, 24][l], sh: [1, 1, 2, 'B'][l] }; }, onUse: c => { c.me.mem.fb = 0; } },
  fs: { extra: c => { c.me.mem.fb = 3; } },
  res: p => [{ k: 'Flare Blade', v: p.mem.fb || 0, max: 3 }],
});
T_('cloud', {
  initMem: () => ({ lim: 0 }),
  onHit: (c, d) => { if (d > 0) c.me.mem.lim = Math.min(6, (c.me.mem.lim || 0) + 1); },
  onTurnEnd: c => { if (c.act.type === 'A' || (c.act.types && c.act.types[0] === 'A')) c.me.mem.lim = Math.min(6, (c.me.mem.lim || 0) + 1); },
  s1: { plan: c => (c.me.mem.lim || 0) >= 6 ? { dmg: 26, sh: 2 } : { dmg: 13, sh: 1 }, name: p => (p.mem.lim || 0) >= 6 ? 'Limit Cross Slash' : 'Cross Slash',
    cost: (p) => (p.mem.lim || 0) >= 6 ? 0 : 2, onUse: c => { if ((c.me.mem.lim || 0) >= 6) { c.me.mem.lim = 0; E.ustat(c.g, c.me, 'Limit Breaks'); } } },
  s2: { plan: c => (c.me.mem.lim || 0) >= 6 ? { types: ['A'], dmg: 30, sh: 3 } : { dmg: 0, sh: 0 },
    types: p => (p.mem.lim || 0) >= 6 ? ['A'] : ['B'], name: p => (p.mem.lim || 0) >= 6 ? 'Finishing Touch' : 'Limit Charge',
    cost: p => (p.mem.lim || 0) >= 6 ? 2 : 1,
    onUse: c => { if ((c.me.mem.lim || 0) >= 6) c.me.mem.lim = 0; else c.me.mem.lim = Math.min(6, (c.me.mem.lim || 0) + 3); } },
  fs: { extra: c => { c.me.mem.lim = 6; } },
  res: p => [{ k: 'Limit', v: p.mem.lim || 0, max: 6 }],
});
T_('corrin', {
  s1: { x: () => ({ fx: c => weaken(c.opp, 2, c.g) }) },
  s2: { x: () => ({ fx: c => charge(c.me, 3, c.g) }) },
});
T_('daisy', { s2: { x: c => c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'Spike!'), { dmg: 20 }) : {} } });
T_('dpit', { fs: { ignoreArmor: true, rider: c => weaken(c.opp, 3, c.g) } });
T_('dsamus', {
  onWin: c => lvlUp('cs', 3)(c),
  s1: { plan: c => { const l = c.me.mem.cs || 0; return { dmg: [9, 13, 17, 22][l], sh: [1, 1, 2, 2][l] }; }, onUse: c => { c.me.mem.cs = 0; } },
  s2: { x: () => ({ fx: c => { c.opp.mem.mine = 1; E.announce(c.g, c.me, 'Dark Samus leaves a mine.'); } }) },
  fs: { extra: c => { c.me.mem.cs = 3; } },
  res: p => [{ k: 'Charge Shot', v: p.mem.cs || 0, max: 3 }],
});
T_('diddy', {
  s1: { x: () => ({ fx: c => st1(c, 'stagger') }) },
  s2: { x: () => ({ onUse: c => { c.opp.mem.peel = 1; E.announce(c.g, c.me, 'Diddy drops a Banana Peel.'); } }), can: (p, o) => !o.mem.peel },
});
T_('dk', {
  onWin: c => lvlUp('gp', 3, 1)(c),
  winBonus: c => isGr(c.act) ? 5 : 0,        // Cargo Throws
  s1: { plan: c => { const l = c.me.mem.gp || 0; return { dmg: [12, 16, 20, 25][l], sh: [1, 1, 2, 3][l] }; }, onUse: c => { c.me.mem.gp = 0; } },
  s2: { x: () => ({ fx: c => st1(c, 'lock', 1, 'S') }) },
  fs: { extra: c => { c.me.mem.gp = 3; } },
  res: p => [{ k: 'Giant Punch', v: p.mem.gp || 0, max: 3 }],
});
T_('doc', {
  s1: { trade: true },
  s2: { x: () => ({ hits: 3 }) },
});
T_('duckhunt', {
  s1: { x: c => c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'The can detonates!'), { dmg: 18, sh: 2 }) : {} },
  s2: { plan: c => { const r = rnd(c, 3);
      if (r === 0) { E.announce(c.g, c.me, 'Red Scarf draws!'); return { dmg: 11, sh: 1, fx: dot(2, 2) }; }
      if (r === 1) { E.announce(c.g, c.me, 'Lanky Gunman draws!'); return { dmg: 20, sh: 2 }; }
      const n = 2 + rnd(c, 2); E.announce(c.g, c.me, `Black Coat fires ${n} shots!`); return { dmg: 7 * n, sh: 1, hits: n }; } },
  fs: { hits: 3 },
});
T_('falco', { s1: { x: () => ({ fx: c => st1(c, 'stagger') }) }, s2: { trade: true } });
T_('fox', { s2: { trade: true } });

// ===== G – M =====
T_('ganon', { s1: { fullClash: true }, fs: { extra: c => { c.me.mem.unshakable = c.T + 2; } } });
T_('greninja', {
  initMem: () => ({ ws: 0 }),
  onWin: c => { if (!(skillAct(c.act) && slotOf(c.act) === 1)) c.me.mem.ws = Math.min(3, (c.me.mem.ws || 0) + 1); },
  s1: { x: c => ({ dmg: 12 + 2 * (c.me.mem.ws || 0) }), onUse: c => { c.me.mem.ws = 0; } },
  res: p => [{ k: 'Shuriken', v: p.mem.ws || 0, max: 3 }],
});
T_('ics', {
  initMem: () => ({ nana: 1 }),
  winBonus: c => c.me.mem.nana ? 3 : 0,
  onTurnEnd: c => { const m = c.me.mem; if (m.nana && c.me.maxHp - c.me.hp >= 52) { m.nana = 0; E.announce(c.g, c.me, 'Nana is KO\'d! The Ice Climbers lose their partner bonus.'); } },
  s1: { x: () => ({ own: c => setStatus(c.g, c.me, 'armor', 1, 2) }) },
  s2: { x: c => ({ fx: c2 => burn(c2.g, c2.opp, 2, c2.me.mem.nana ? 2 : 1, 'freeze') }) },
  res: p => [{ k: 'Nana', v: p.mem.nana ? 1 : 0, max: 1 }],
});
T_('ike', { s1: { beats: ['P'], x: () => ({ fx: c => { if (c.g.rng() < 1 / 6) heal(c.me, 4, c.g); } }) } });
T_('incin', {
  s1: { x: () => ({ fx: c => charge(c.me, 3, c.g) }) },
  s2: { x: () => ({ fx: c => { charge(c.me, 8, c.g); c.me.mem.rev = 1; } }) },
  onLose: c => { if (isGr(c.oppAct) && c.me.mem.rev && c.me.charge > 0) { c.me.charge = 0; c.me.mem.rev = 0; E.emit(c.g, 'The Grab cancels Incineroar\'s power-up.'); } },
  fs: { dmg: c => c.me.hp < c.opp.hp ? 23 : 17 },
});
T_('inkling', {
  hitBonus: c => c.opp.mem.ink || 0,
  onWin: c => { const o = c.opp, b = o.mem.ink || 0, add = skillAct(c.act) ? (slotOf(c.act) === 1 ? 2 : 3) : 1; o.mem.ink = Math.min(5, b + add); E.ustat(c.g, c.me, 'Ink applied', o.mem.ink - b); },
  onTurnEnd: c => { if (c.res !== 'win') c.opp.mem.ink = Math.max(0, (c.opp.mem.ink || 0) - 1); },
  s1: { x: () => ({}) }, s2: { x: () => ({}) },
  fs: { extra: c => { c.opp.mem.ink = Math.min(5, (c.opp.mem.ink || 0) + 3); } },
});
const pocketSkill = (d, extra = {}) => mkSkill(d, { plan: c => { const pk = c.me.mem.pocket;
  if (pk) return { types: ['P'], dmg: pk.dmg, sh: pk.sh, fx: pk.fx, onUse: () => { c.me.mem.pocket = null; } };
  return { types: ['R'], dmg: 0, sh: 0, negates: ['P'], absorb: true }; }, ...extra });
T_('isabelle', { grabPocket: true, s1: { pocket: true } });
T_('jiggly', { s1: { x: () => ({ fx: c => { c.opp.stunT = c.g.T + 1; E.announce(c.g, c.me, `${E.nameOf(c.opp)} falls asleep and can't act next turn.`); } }) } });
// Joker: Rebellion gauge, Arsene
const arsene = (p, T) => (p.mem.ars || 0) >= T;
const jGauge = (g, p, d) => { const m = p.mem; if (arsene(p, g.T + 1) || d <= 0) return; m.acc = Math.min(30, (m.acc || 0) + d); if (m.acc >= 30) { m.acc = 0; m.ars = g.T + 3; E.announce(g, p, 'Joker summons Arsene for 3 turns!'); E.ustat(g, p, 'Arsene summons'); } };
T_('joker', {
  // Gauge: +1 every turn. A lost exchange adds half the damage taken. Rebel's Guard adds all the damage it absorbed when it wins, half when it loses.
  onHit: (c, d) => { c.me.mem.tk = (c.me.mem.tk || 0) + d; },
  absorb: (c, d) => { if (c.me.mem.rg === c.T && d > 0) { E.emit(c.g, `Rebel's Guard absorbs ${d} damage.`); c.me.mem.ab = (c.me.mem.ab || 0) + d; return 0; } return d; },
  onTurnEnd: c => { const m = c.me.mem, lost = c.res === 'lose'; let gain = 1;
    if (arsene(c.me, c.T) || arsene(c.me, c.T + 1)) { m.ab = 0; m.tk = 0; return; }      // no gauge while Arsene is out
    if (!m.ab && c.res === 'win' && m.rg === c.T) {             // Guard won: the hit never lands, so charge what it would have dealt
      const oa = c.oppAct, of = E.formOf(c.opp); m.ab = oa.kind === 'skill' ? (oa.plan ? oa.plan.dmg || 0 : 0) : oa.type === 'A' ? of.attack : isGr(oa) ? of.grabDmg : 0; }
    if (m.ab) { const v = lost ? Math.floor(m.ab / 2) : m.ab; gain += v; E.announce(c.g, c.me, `Rebel's Guard: +${v} Rebellion`); }
    else if (lost && m.tk) { const v = Math.floor(m.tk / 2); if (v) { gain += v; E.announce(c.g, c.me, `Joker's resolve: +${v} Rebellion`); } }
    m.ab = 0; m.tk = 0; jGauge(c.g, c.me, gain); },
  winBonus: c => arsene(c.me, c.T) ? 4 : 0,
  prepTurn: (p, g) => { p.mem.nowT = g.T; },
  s1: { name: p => arsene(p, p.mem.nowT || 1) ? 'Eigaon' : 'Eiha', plan: c => arsene(c.me, c.T) ? { dmg: 20, sh: 2 } : { dmg: 12, sh: 1, fx: c2 => { if (c2.g.rng() < 1 / 8) { weaken(c2.opp, 3, c2.g); E.announce(c2.g, c2.me, 'Curse!'); } } } },
  s2: { name: p => arsene(p, p.mem.nowT || 1) ? 'Tetrakarn / Makarakarn' : "Rebel's Guard", types: (p, g) => arsene(p, g.T) ? ['C', 'R'] : ['C'], plan: c => arsene(c.me, c.T) ? { dmg: 20, sh: 0 } : { dmg: 0, sh: 0 }, onUse: c => { c.me.mem.rg = c.T; } },
  fs: { dmg: c => arsene(c.me, c.T) ? 22 : 16, extra: c => { if (arsene(c.me, c.T)) c.me.mem.ars += 2; } },
  res: p => [{ k: 'Rebellion', v: p.mem.acc || 0, max: 30 }, { k: 'Arsene', v: arsene(p, 99) ? 1 : 0, max: 1 }],
});
// Kazuya: Rage Drive
const rage = (p, T) => p.mem.rd && (p.mem.rdOn || 0) >= 1;
const enterRage = (c) => { const m = c.me.mem; if (m.rdOn) return; m.rdOn = 1; m.rdHp = c.me.hp; m.rdMiss = 0; m.rdDoors = 0; E.announce(c.g, c.me, 'RAGE DRIVE!'); E.ustat(c.g, c.me, 'Rage Drives'); };
T_('kazuya', {
  hitBonus: c => c.me.mem.rdOn ? 2 : 0,
  onTurnEnd: c => { const m = c.me.mem;
    if (!m.rdOn && !m.rdDone && c.me.hp > 0 && c.me.hp <= 45) enterRage(c);
    else if (m.rdOn) { const isAtk = (c.act.types || [c.act.type]).some(t => ['A', 'P', 'G', 'CG', 'TG'].includes(t)); if (isAtk && c.res !== 'win') m.rdMiss = (m.rdMiss || 0) + 1;
      if (m.rdMiss >= 3 || m.rdHp - c.me.hp >= 25) { m.rdOn = 0; m.rdDone = 1; E.announce(c.g, c.me, 'Rage Drive ends.'); } } },
  s1: { x: c => c.me.mem.rdOn ? { dmg: 20, parts: [14, 6] } : {} },
  s2: { plan: c => { if (c.me.mem.rdOn && !c.me.mem.rdDoors) { c.me.mem.rdDoors = 1; E.announce(c.g, c.me, 'Rage Drive Heaven\'s Door!'); return { dmg: 30, sh: 0 }; } return { dmg: 20, sh: 0 }; } },
  fs: { extra: c => enterRage(c) },
  res: p => [{ k: 'Rage Drive', v: p.mem.rdOn ? 1 : 0, max: 1 }],
});
T_('ken', { s2: { onUse: c => armorNow(c.me, c.T, 6), x: () => ({ fx: c => st1(c, 'stagger') }) } });
T_('dedede', { s1: { gordo: true, gordoDmg: 12, loses: ['A'] } });
const BELLY_MAX = 24;      // damage the belly can absorb before the armor breaks
T_('krool', {
  initMem: () => ({ belly: 0, bb: false }),
  onPlanned: c => { if (!c.me.mem.bb && (c.act.types || []).includes('A')) armorNow(c.me, c.T, 3); },
  // every point of damage the armor soaks fills the gauge; at the cap the belly breaks and K. Rool is left Shield Broken
  onArmor: (c, cut) => {
    const m = c.me.mem; if (m.bb) return;
    m.belly = Math.min(BELLY_MAX, (m.belly || 0) + cut);
    if (m.belly >= BELLY_MAX) {
      m.bb = true; c.me.st.armor = null;
      c.me.shield = 0; c.me.broken = true; c.me.stunT = c.T + 1; E.fxEv(c.g, 'break', c.me);
      E.announce(c.g, c.me, `K. Rool's BELLY ARMOR BREAKS! His shield is broken and ${E.nameOf(c.opp)} gets a free attack.`);
      E.ustat(c.g, c.me, 'Belly Armor breaks');
    }
  },
  onTurnEnd: c => { const m = c.me.mem; if (m.bb && !c.me.broken) { m.bb = false; m.belly = 0; E.announce(c.g, c.me, 'K. Rool\'s Belly Armor reforms.'); } },
  res: p => [{ k: 'Belly Armor', v: p.mem.bb ? 0 : BELLY_MAX - (p.mem.belly || 0), max: BELLY_MAX }],
});
T_('kirby', {
  taunt: true,
  s1: { x: () => ({ fx: c => { const os = E.skillOf(c.opp, 1); if (os && os.name !== 'Inhale') { c.me.copy = os; c.me.copyLoss = 0; E.announce(c.g, c.me, `Kirby copies ${typeof os.name === 'function' ? os.name(c.opp) : os.name}!`); E.ustat(c.g, c.me, 'Skills copied'); } } }) },
  s2: { noShield: true, noPoke: true, blockDmg: 10 },
  onSkillLose: c => { if (c.me.copy && slotOf(c.act) === 1 && ++c.me.copyLoss >= 2) { E.emit(c.g, 'Kirby loses the copied ability.'); c.me.copy = null; c.me.copyLoss = 0; } },
});
T_('link', {
  initMem: () => ({ arr: 0 }),
  s1: { x: c => ({ dmg: 13 + 3 * (c.me.mem.arr || 0), fx: c2 => { c2.me.mem.arr = Math.min(3, (c2.me.mem.arr || 0) + 1); } }), onSkillLose: c => { if (slotOf(c.act) === 1) c.me.mem.arr = 0; } },
  s2: { x: () => ({ attach: { name: 'Remote Bomb', dmg: 14, left: 1, noPass: true } }) },
  res: p => [{ k: 'Arrow streak', v: p.mem.arr || 0, max: 3 }],
});
T_('mac', {
  initMem: () => ({ g: 0 }),
  onHit: (c, d) => { if (d > 0) c.me.mem.g = Math.min(4, (c.me.mem.g || 0) + 1); },
  onWin: c => { if (c.me.mem.gHit) return; c.me.mem.g = Math.min(4, (c.me.mem.g || 0) + 1); },
  onLose: c => { if (isGr(c.oppAct)) c.me.mem.g = 0; },
  s1: { name: p => (p.mem.g || 0) >= 4 ? 'KO Uppercut' : 'Straight Lunge', plan: c => (c.me.mem.g || 0) >= 4 ? { dmg: 28, sh: 3, ko20: true, endlag: true } : { dmg: 14, sh: 1 },
    beats: act => (act.plan && act.plan.dmg >= 28) ? ['S'] : [], loses: act => (act.plan && act.plan.dmg >= 28) ? ['G', 'TG', 'CG'] : [],
    onUse: c => { if ((c.me.mem.g || 0) >= 4) c.me.mem.g = 0; } },
  fs: { extra: c => { c.me.mem.g = Math.min(4, (c.me.mem.g || 0) + 1); } },
  res: p => [{ k: 'KO gauge', v: p.mem.g || 0, max: 4 }],
});
T_('lucario', {
  winBonus: c => Math.min(5, Math.floor((c.me.maxHp - c.me.hp) / 20)),
  fs: { dmg: c => 16 + Math.min(10, Math.floor((c.me.maxHp - c.me.hp) / 10)) },
});
T_('lucas', { s2: { x: () => ({ negates: ['P'], consume: true, onNeg: c => heal(c.me, 6, c.g) }) } });
const SBLV = [1, 2, 3, 'B'];
const sbSkill = crit => ({ plan: c => { const l = c.me.mem.sb || 0; let d = 16; if (crit && c.g.rng() < 1 / 8) { E.announce(c.g, c.me, 'Tipper! A critical hit!'); d = 24; } return { dmg: d, sh: SBLV[l] }; }, onUse: c => { c.me.mem.sb = 0; } });
T_('lucina', { onWin: lvlUp('sb', 3), s1: sbSkill(false), fs: { extra: c => { killBelow(c, 15); c.me.mem.sb = 3; } }, res: p => [{ k: 'Shield Breaker', v: p.mem.sb || 0, max: 3 }] });
T_('marth', {
  onWin: lvlUp('sb', 3),
  winBonus: c => basic(c.act) && isA(c.act) && c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'Tipper! +3'), E.ustat(c.g, c.me, 'Tippers'), 3) : 0,
  s1: sbSkill(true), fs: { extra: c => { killBelow(c, 20); c.me.mem.sb = 3; } }, res: p => [{ k: 'Shield Breaker', v: p.mem.sb || 0, max: 3 }],
});
T_('luigi', {
  s2: { plan: c => { if (c.g.rng() < 1 / 8) { E.announce(c.g, c.me, 'MISFIRE! The missile rockets!'); E.ustat(c.g, c.me, 'Misfires'); return { dmg: 22, sh: 2 }; } return { dmg: 13, sh: 1 }; } },
  fs: { extra: c => { const t = Math.min(2, c.opp.meter); drain(c.opp, 2, c.g); gain(c.g, c.me, t); } },
});
T_('mario', { s2: { trade: true, x: () => ({ rfx: c => weaken(c.opp, 3, c.g) }) } });
T_('megaman', {
  winBonus: c => c.me.mem.leaves || 0,
  takeMod: c => -(c.me.mem.leaves || 0),
  onLose: c => { if (c.me.mem.leaves > 0) c.me.mem.leaves--; },
  s1: { onSkillLose: c => { if (slotOf(c.act) === 1 && isA(c.oppAct)) selfDmg(c.opp, 5, c.g, 'Metal Blade'); } },
  s2: { x: () => ({ onUse: c => { c.me.mem.leaves = 4; E.emit(c.g, 'Mega Man surrounds himself with 4 leaves.'); } }) },
  res: p => [{ k: 'Leaves', v: p.mem.leaves || 0, max: 4 }],
});
T_('mk', { s2: { clashWin: true }, fs: { ignoreArmor: true } });
T_('mewtwo', {
  onWin: lvlUp('sbl', 3),
  s1: { plan: c => { const l = c.me.mem.sbl || 0; return { dmg: [10, 14, 18, 22][l], sh: [1, 1, 2, 2][l] }; }, onUse: c => { c.me.mem.sbl = 0; } },
  s2: { trade: true, x: () => ({ rfx: c => st1(c, 'stagger') }) },
  res: p => [{ k: 'Shadow Ball', v: p.mem.sbl || 0, max: 3 }],
});

// ===== M – Z =====
const ARMS = ['Dragon', 'Ram-Ram', 'Megawatt'];
T_('minmin', {
  onWin: c => { const m = c.me.mem; if (basic(c.act) && isGr(c.act) && (m.arm || 0) === 0 && !m.pow) { m.pow = 2; E.announce(c.g, c.me, 'The Dragon Arm is Powered Up!'); } else if (m.pow && skillAct(c.act) && slotOf(c.act) === 1 && (m.arm || 0) === 0) { if (--m.pow <= 0) E.emit(c.g, 'The Dragon Arm returns to normal.'); } },
  onLose: c => { if (isGr(c.oppAct) && c.me.mem.pow) { c.me.mem.pow = 0; E.emit(c.g, 'Grabbed! The Dragon Arm reverts.'); } },
  s1: { name: p => ARMS[p.mem.arm || 0] + ' Punch',
    plan: c => { const a = c.me.mem.arm || 0;
      if (a === 0) return c.me.mem.pow ? { types: ['A', 'P'], dmg: 24, sh: 1, fx: dot(2, 1) } : { dmg: 16, sh: 1 };
      if (a === 1) return { dmg: 22, parts: [11, 11], sh: 1 };
      return { dmg: 28, sh: 3, own: c2 => selfDmg(c2.me, 8, c2.g, 'Megawatt recoil') }; } },
  s2: { name: p => `ARMS Change (→ ${ARMS[((p.mem.arm || 0) + 1) % 3]})`, x: () => ({ onUse: c => { c.me.mem.arm = ((c.me.mem.arm || 0) + 1) % 3; E.announce(c.g, c.me, `Min Min switches to the ${ARMS[c.me.mem.arm]} Arm.`); } }) },
  res: p => [{ k: 'Arm', text: ARMS[p.mem.arm || 0] + (p.mem.pow ? ' (Powered Up)' : '') }],
});
const JD = [3, 6, 9, 11, 16, 16, 16, 16, 28];
T_('gnw', {
  s1: { plan: c => { const r = 1 + rnd(c, 9); E.ustat(c.g, c.me, 'Judge rolls'); if (r === 9) E.ustat(c.g, c.me, 'Judge 9s');
      E.announce(c.g, c.me, `Judge: ${r}!` + (r === 9 ? ' Critical hit!' : r === 1 ? ' It backfires!' : ''));
      const fx = c2 => { if (r === 5 && c2.g.rng() < 0.25) setStatus(c2.g, c2.opp, 'paralyze', 1); if (r === 6) burn(c2.g, c2.opp, 2, 2); if (r === 7) heal(c2.me, 6, c2.g); if (r === 8) burn(c2.g, c2.opp, 2, 2, 'freeze'); };
      return { dmg: JD[r - 1], sh: r === 9 ? 3 : 1, ko20: r === 9, fx, own: r === 1 ? c2 => selfDmg(c2.me, 4, c2.g, 'Judge backfire') : undefined }; } },
  s2: { name: p => p.mem.oil ? 'Oil Panic (release)' : 'Oil Panic', types: p => p.mem.oil ? ['A'] : ['R'],
    plan: c => { const m = c.me.mem; if (m.oil) { const d = Math.min(24, Math.round(m.oil * 1.5)); return { types: ['A'], dmg: d, sh: d >= 17 ? 2 : 1, onUse: () => { m.oil = 0; } }; }
      return { types: ['R'], dmg: 0, sh: 0, negates: o => (o.plan && o.plan.energy ? ['P'] : []), consume: true, onNeg: c2 => { m.oil = Math.max(1, c2.oppAct.plan.dmg); E.announce(c2.g, c2.me, `Oil Panic soaks up ${m.oil} damage of oil.`); } }; } },
  res: p => [{ k: 'Oil', v: p.mem.oil || 0, max: 16 }],
});
T_('ness', { s2: { x: () => ({ negates: ['P'], consume: true, onNeg: c => heal(c.me, 6, c.g) }) } });
const PIK = ['red', 'blue', 'yellow', 'white', 'purple'];
const rpik = () => PIK[(Math.random() * 5) | 0];
T_('olimar', {
  initMem: () => ({ pc: [rpik()] }),
  winBonus: c => { const pc = c.me.mem.pc || []; let n = Math.min(3, pc.length) + (pc.includes('purple') ? 3 : 0); if (pc.includes('blue') && isGr(c.act) && basic(c.act)) n += 4; return n; },
  s1: { x: () => ({ onUse: c => { const m = c.me.mem; m.pc = m.pc || []; if (m.pc.length < 3) { const k = rpik(); m.pc.push(k); E.announce(c.g, c.me, `Olimar plucks a ${k} Pikmin.`); } } }), can: p => (p.mem.pc || []).length < 3 },
  s2: { can: p => (p.mem.pc || []).length > 0,
    plan: c => { const k = (c.me.mem.pc || [])[0]; const fx = c2 => { if (k === 'red') burn(c2.g, c2.opp, 2, 2); if (k === 'white') burn(c2.g, c2.opp, 2, 2, 'poison'); if (k === 'yellow' && c2.g.rng() < 1 / 8) setStatus(c2.g, c2.opp, 'paralyze', 1); if (k === 'blue') burn(c2.g, c2.opp, 1, 1, 'freeze'); };
      return { dmg: k === 'purple' ? 22 : k === 'blue' ? 15 : 11, sh: k === 'purple' ? 2 : 1, fx }; },
    onUse: c => { const k = c.me.mem.pc.shift(); E.emit(c.g, `Olimar throws a ${k} Pikmin.`); } },
  fs: { extra: c => { c.me.mem.pc = [rpik(), rpik(), rpik()]; } },
  res: p => [{ k: 'Pikmin', text: (p.mem.pc || []).join(', ') || 'none' }],
});
const FRUIT = [8, 10, 12, 14, 16, 18, 20, 24], FRUITSH = [1, 1, 1, 1, 1, 1, 2, 2];
T_('pacman', {
  hitBonus: c => (c.me.mem.pp || 0) >= c.T && (c.me.mem.ppFrom || 99) <= c.T ? 5 : 0,
  s1: { plan: c => { const i = Math.min(7, Math.max(0, c.T - (c.me.mem.lt || 0) - 1)); return { dmg: FRUIT[i], sh: FRUITSH[i] }; }, onUse: c => { c.me.mem.lt = c.T; } },
  s2: { x: () => ({ onUse: c => { c.me.mem.ppFrom = c.T + 1; c.me.mem.pp = c.T + 2; c.me.mem.unshakable = c.T + 2; E.announce(c.g, c.me, 'Power Pellet! +5 damage and no Stagger for 2 turns.'); } }) },
  fs: { extra: c => { c.me.mem.lt = c.T - 8; } },
});
const VEG = [[0.5, 11, 1, 'Turnip'], [0.7, 13, 1, 'Winky Face'], [0.8, 17, 2, 'Dot Eyes'], [0.9, 22, 2, 'Stitch Face'], [0.95, 5, 'B', 'Mr. Saturn'], [1, 28, 'B', 'Bob-omb']];
T_('peach', { s2: { plan: c => { const r = c.g.rng(); const v = VEG.find(x => r < x[0]) || VEG[5]; E.announce(c.g, c.me, `Peach pulls a ${v[3]}!`); return { dmg: v[1], sh: v[2] }; } } });
T_('pichu', { onWin: c => { if (basic(c.act) && isA(c.act)) selfDmg(c.me, 1, c.g, 'Recoil'); } });
T_('pit', { s1: { x: () => ({ hits: 2 }) } });
// Pokémon Trainer: each Pokémon has its own HP; Pokémon Change swaps at the end of the turn (HP percentage carries over)
const PT_ORDER = ['squirtle', 'ivysaur', 'charizard'];
const changeSkill = (key) => ({ name: p => `Pokémon Change (→ ${p.f.forms[PT_ORDER[(PT_ORDER.indexOf(p.form) + 1) % 3]].name})`, x: () => ({ onUse: c => { c.me.mem.swapTo = PT_ORDER[(PT_ORDER.indexOf(c.me.form) + 1) % 3]; } }) });
T_('pt', {
  onTurnEnd: c => { const k = c.me.mem.swapTo; if (k && c.act.kind === 'skill') { E.swapForm(c.g, c.me, k); E.announce(c.g, c.me, `Pokémon Trainer switches to ${E.nameOf(c.me)}!`); E.ustat(c.g, c.me, 'Pokémon switches'); } c.me.mem.swapTo = null; },
  forms: {
    squirtle: { s1: { beats: ['P'] }, s2: changeSkill() },
    ivysaur: { s1: { x: () => ({ hits: 3 }) }, s2: changeSkill() },
    charizard: { s1: {}, s2: changeSkill() },
  },
});
T_('pyra', {
  foresight: p => p.form === 'mythra',      // Mythra only: Foresight is rolled in blockHit before Parry
  fsName: p => p.form === 'pyra' ? 'Burning Sword' : 'Sacred Arrow',
  onTurnEnd: c => { const k = c.me.mem.swapTo; if (k && c.act.kind === 'skill') { E.swapForm(c.g, c.me, k); E.announce(c.g, c.me, `Aegis Swap: ${E.nameOf(c.me)} takes over.`); E.ustat(c.g, c.me, 'Aegis Swaps'); } c.me.mem.swapTo = null; },
  forms: {
    pyra: { s1: {}, s2: { name: () => 'Swap to Mythra', x: () => ({ onUse: c => { c.me.mem.swapTo = 'mythra'; } }) } },
    mythra: { s1: { x: () => ({ hits: 3 }) }, s2: { name: () => 'Swap to Pyra', x: () => ({ onUse: c => { c.me.mem.swapTo = 'pyra'; } }) } },
  },
  fs: { dmg: c => c.me.form === 'pyra' ? 14 : 12, rider: c => { if (c.me.form === 'pyra') burn(c.g, c.opp, 3, 2); else { st1(c, 'stagger'); gain(c.g, c.me, 2); } } },
});
const RB = [0, 11, 16, 22], RBS = [0, 1, 1, 2];
const rcOf = m => m.rc == null ? 3 : m.rc;
T_('rob', {
  onTurnEnd: c => { if (!(skillAct(c.act) && slotOf(c.act) === 1)) c.me.mem.rc = Math.min(3, rcOf(c.me.mem) + 1); },
  s1: { can: p => rcOf(p.mem) > 0, plan: c => { const i = Math.max(1, Math.min(3, rcOf(c.me.mem))); return { dmg: RB[i], sh: RBS[i] }; }, onUse: c => { c.me.mem.rc = 0; } },
  s2: { x: () => ({ dmg: 15, parts: [8, 7] }) },
  fs: { ignoreArmor: true, extra: c => { c.me.mem.rc = 3; } },
  res: p => [{ k: 'Robo Beam', v: rcOf(p.mem), max: 3 }],
});
T_('ridley', { s2: { x: () => ({ fx: c => { if (c.g.rng() < 1 / 6) st1(c, 'stagger'); } }) }, fs: { extra: c => drain(c.opp, 2, c.g) } });
T_('robin', {
  winBonus: c => (c.me.mem.pair || 0) > 0 ? 3 : 0,
  onWin: c => { if ((c.me.mem.pair || 0) > 0) c.me.mem.pair--; },
  s2: { x: () => ({ fx: c => drain(c.opp, 1, c.g), own: c => heal(c.me, 5, c.g) }) },
  fs: { extra: c => { c.me.mem.pair = 2; } },
});
T_('rosa', {
  initMem: () => ({ luma: 18, down: 0 }),
  absorb: (c, d) => { const m = c.me.mem; if (m.luma > 0 && d > 0) { const t = Math.min(m.luma, Math.ceil(d / 3)); m.luma -= t; d -= t; if (m.luma === 0) { m.down = c.T; E.announce(c.g, c.me, 'Luma is knocked out! It returns in 3 turns.'); E.ustat(c.g, c.me, 'Luma knockouts'); } } return d; },
  onTurnEnd: c => { const m = c.me.mem; if (m.luma === 0 && c.T - m.down >= 3) { m.luma = 18; E.announce(c.g, c.me, 'Luma returns!'); } },
  s1: { can: p => p.mem.luma > 0, plan: c => { const d = 8 + c.me.mem.luma; return { dmg: d, sh: d >= 17 ? 2 : 1 }; } },
  s2: { x: () => ({ negates: ['P'], consume: true, onNeg: c => weaken(c.opp, 2, c.g) }) },
  fs: { extra: c => { if (c.me.mem.luma < 18) { c.me.mem.luma = 18; E.announce(c.g, c.me, 'Luma is fully restored!'); } } },
  res: p => [{ k: 'Luma', v: p.mem.luma || 0, max: 18 }],
});
T_('roy', { s1: { x: () => ({ dmg: 18, parts: [6, 6, 6] }) }, s2: { x: () => ({ fx: dot(1, 2) }) } });
T_('ryu', { s1: { x: c => wonLast(c.me) ? { dmg: 16 } : {} }, s2: { clashWin: true } });
T_('samus', {
  onWin: lvlUp('cs', 3),
  s1: { plan: c => { const l = c.me.mem.cs || 0; return { dmg: [9, 13, 17, 22][l], sh: [1, 1, 2, 2][l] }; }, onUse: c => { c.me.mem.cs = 0; } },
  s2: { plan: c => c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'Super Missile!'), { dmg: 20, sh: 2 }) : { dmg: 12, sh: 1 } },
  fs: { extra: c => { c.me.mem.cs = 3; } },
  res: p => [{ k: 'Charge Shot', v: p.mem.cs || 0, max: 3 }],
});
T_('seph', {
  onWin: lvlUp('fl', 2),
  hitBonus: c => c.me.hp <= 30 ? 4 : 0,
  clashWinNow: p => p.hp <= 30,
  s1: { name: p => ['Flare', 'Megaflare', 'Gigaflare'][p.mem.fl || 0], plan: c => { const l = c.me.mem.fl || 0; return { dmg: [11, 16, 22][l], sh: [1, 1, 2][l] }; }, onUse: c => { c.me.mem.fl = 0; } },
  s2: { x: () => ({ negates: ['P'] }) },
  fs: { extra: c => {
    const opts = ['stagger', 'paralyze', 'lock', 'weaken'], LBL = { stagger: 'Stagger', paralyze: 'Paralyze', weaken: 'Weaken 5' }, TY = { A: 'Attack', S: 'Shield', G: 'Grab' }, got = [];
    for (let k = 0; k < 2; k++) { const e = opts.splice(Math.floor(c.g.rng() * opts.length), 1)[0];
      if (e === 'lock') { const t = ['A', 'S', 'G'][Math.floor(c.g.rng() * 3)]; got.push(`Lock ${TY[t]}`); st1(c, 'lock', 1, t); }
      else { got.push(LBL[e]); if (e === 'weaken') weaken(c.opp, 5, c.g); else st1(c, e); } }
    E.announce(c.g, c.me, `Supernova: ${got.join(' + ')}!`); } },
  res: p => [{ k: 'Flare', v: p.mem.fl || 0, max: 2 }],
});
T_('sheik', { s1: { x: () => ({ hits: 3 }) } });
// Shulk: Monado Arts
const ART = ['speed', 'shield', 'buster'], ARTN = { speed: 'Speed', shield: 'Shield', buster: 'Buster' };
const artOn = (p, T) => p.mem.art && (p.mem.artEnd || 0) >= T && (p.mem.artFrom || 0) <= T ? p.mem.art : null;
const artFree = (p, g, a) => (p.mem.used && p.mem.used[a] != null ? p.mem.used[a] : 0) < g.T;
const artAuto = (p, o, g) => { const free = ART.filter(a => artFree(p, g, a)); const pick = p.hp < 35 ? 'shield' : p.meter < 2 ? 'speed' : p.hp >= o.hp ? 'buster' : 'speed'; return free.includes(pick) ? pick : free[0]; };
T_('shulk', {
  initMem: () => ({ used: {} }),
  turnMeter: c => artOn(c.me, c.T) === 'speed' ? 1 : 0,
  winBonus: c => ({ buster: 4, shield: -2, speed: -2 })[artOn(c.me, c.T)] || 0,
  takeMod: c => ({ buster: 3, shield: -3, speed: 0 })[artOn(c.me, c.T)] || 0,
  s1: { can: (p, o, g) => ART.some(a => artFree(p, g, a)),
    onUse: c => { const m = c.me.mem; const want = m.artPick; const a = want && artFree(c.me, c.g, want) ? want : artAuto(c.me, c.opp, c.g);
      m.art = a; m.artFrom = c.T + 1; m.artEnd = c.T + 3; m.used = { ...(m.used || {}), [a]: c.T + 3 }; m.artPick = null; E.announce(c.g, c.me, `Shulk activates Monado ${ARTN[a]}!`); E.ustat(c.g, c.me, `Monado ${ARTN[a]} used`); } },
  res: p => [{ k: 'Monado', text: p.mem.art && (p.mem.artEnd || 0) >= 1 ? ARTN[p.mem.art] : 'none' }],
});
T_('simon', { s1: { x: () => ({ dmg: 11, own: sched('Cross', 11, 1, 2) }) } });
T_('ylink', { s2: { x: () => ({ dmg: 11, own: sched('Boomerang', 11, 1, 2) }) } });
T_('snake', {
  s1: { plan: c => c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'Nikita boost!'), { dmg: 18, sh: 1 }) : { dmg: 12, sh: 1 } },
  s2: { x: () => ({ attach: { name: 'C4', dmg: 24, left: 3 } }) },
  fs: { extra: c => { if (c.opp.hp > 0 && !c.opp.attach) { c.opp.attach = { name: 'C4', dmg: 20, left: 4, by: c.g.p.indexOf(c.me), fresh: true }; E.announce(c.g, c.me, 'C4 sticks to ' + E.nameOf(c.opp) + '!'); } } },
});
T_('sonic', {
  s1: { onBlockedSelf: true },
  onBlocked: c => { if (slotOf(c.act) === 1) { E.announce(c.g, c.me, 'Sonic bounces off the shield!'); setStatus(c.g, c.me, 'armor', 1, 3); } },
  s2: { clashWin: true, beats: ['P'] },
});
T_('sora', {
  s1: { name: p => 'Magic', plan: c => { const s = c.me.mem.spn || 0; E.ustat(c.g, c.me, `${['Firaga', 'Thundaga', 'Blizzaga'][s]} cast`);
      return { dmg: 13, sh: 1, fx: s === 0 ? dot(2, 2) : s === 1 ? (c2 => setStatus(c2.g, c2.opp, 'paralyze', 1)) : dot(2, 2, 'freeze') }; },
    onUse: c => { c.me.mem.spn = ((c.me.mem.spn || 0) + 1) % 3; } },
  res: p => [{ k: 'Next Magic', text: ['Firaga', 'Thundaga', 'Blizzaga'][p.mem.spn || 0] }],
});
// Steve: Crafting tools (Fists / Wood / Stone / Iron / Diamond)
const TOOLS = [['Fists', -3, 0], ['Wood', 0, 4], ['Stone', 2, 4], ['Iron', 4, 3], ['Diamond', 6, 3]];
T_('steve', {
  winBonus: c => TOOLS[c.me.mem.t || 0][1],
  onWin: c => { const m = c.me.mem; if ((m.t || 0) > 0 && --m.d <= 0) { E.announce(c.g, c.me, `Steve's ${TOOLS[m.t][0]} tool breaks.`); m.t = 0; m.d = 0; } },
  s1: { name: p => (p.mem.t || 0) >= 4 && !p.mem.blk ? 'Block' : 'Mine', types: p => (p.mem.t || 0) >= 4 && !p.mem.blk ? ['S'] : ['B'],
    can: p => !((p.mem.t || 0) >= 4 && p.mem.blk),
    plan: c => (c.me.mem.t || 0) >= 4 ? { types: ['S'], dmg: 0, sh: 0, onUse: () => { c.me.mem.blk = 1; } } : { dmg: 0, sh: 0, onUse: () => { const m = c.me.mem; m.t = Math.min(4, (m.t || 0) + 1); m.d = TOOLS[m.t][2]; E.announce(c.g, c.me, `Steve crafts a ${TOOLS[m.t][0]} tool.`); } },
    noShield: true, noPoke: true, noDmgBlock: true },
  s2: { beats: ['P'] },
  fs: { extra: c => { const m = c.me.mem; m.t = Math.min(4, (m.t || 0) + 1); m.d = TOOLS[m.t][2]; } },
  res: p => [{ k: 'Tool', text: TOOLS[p.mem.t || 0][0] + (p.mem.t ? ` (${p.mem.d})` : '') }],
});
T_('terry', {
  extraSkills: true,
  s1: {}, s2: {},
  fs: { dmg: c => c.me.hp <= 35 ? 24 : 18 },
});
T_('tlink', { s2: { x: () => ({ fx: c => { if (c.g.rng() < 1 / 8 && c.opp.hp > 0) { E.announce(c.g, c.me, 'The bomb detonates a second time!'); E.hit(c.g, c.me, c.opp, { base: 6, raw: true, aAct: c.act, dAct: c.oppAct, what: 'Bomb' }); } } }) } });
T_('villager', {
  grabPocket: true, s1: { pocket: true },
  onTurnEnd: c => { if (c.me.dmgTurn >= 15 && c.me.mem.tim) { c.me.mem.tim = 0; E.announce(c.g, c.me, 'Villager\'s tree is knocked down!'); } },
  s2: { name: p => ['Plant sapling', 'Chop', 'Timber!'][p.mem.tim || 0], types: p => (p.mem.tim || 0) === 0 ? ['B'] : ['A'],
    plan: c => { const t = c.me.mem.tim || 0; return t === 0 ? { dmg: 0, sh: 0, onUse: () => { c.me.mem.tim = 1; } } : t === 1 ? { types: ['A'], dmg: 8, sh: 1, onUse: () => { c.me.mem.tim = 2; } } : { types: ['A'], dmg: 22, sh: 2, onUse: () => { c.me.mem.tim = 0; } }; } },
  res: p => [{ k: 'Timber', v: p.mem.tim || 0, max: 2 }],
});
const WAFT = [4, 10, 16, 24], WAFTS = [0, 1, 1, 2];
T_('wario', {
  winBonus: c => (c.me.mem.wman || 0) >= c.T ? 3 : 0,
  onTurnEnd: c => { if (c.act.kind === 'skill' && slotOf(c.act) === 2) c.me.mem.wg = 0; else c.me.mem.wg = Math.min(3, (c.me.mem.wg || 0) + 1); },
  s1: { x: () => ({ own: c => heal(c.me, 5, c.g) }) },
  s2: { plan: c => { const l = c.me.mem.wg || 0; return { dmg: WAFT[l], sh: WAFTS[l] }; } },
  fs: { extra: c => { c.me.mem.wman = c.T + 2; E.announce(c.g, c.me, 'Wario transforms into Wario-Man!'); } },
  res: p => [{ k: 'Waft', v: p.mem.wg || 0, max: 3 }],
});
T_('wft', {
  onWin: lvlUp('ss', 2),
  winBonus: c => (c.me.mem.dbS || 99) <= c.T && c.T <= (c.me.mem.dbE || 0) ? 3 : 0,
  s1: { plan: c => { const l = c.me.mem.ss || 0; return { dmg: [12, 18, 24][l], sh: 1 }; }, onUse: c => { c.me.mem.ss = 0; } },
  s2: { x: () => ({ onUse: c => { heal(c.me, 5, c.g); c.me.mem.dbS = c.T + 1; c.me.mem.dbE = c.T + 2; } }) },
  res: p => [{ k: 'Sun Salutation', v: (p.mem.ss || 0) + 1, max: 3 }],
});
T_('wolf', { s1: { x: () => ({ fx: c => st1(c, 'stagger') }) }, s2: { trade: true } });
T_('yoshi', { noPoke: true, s2: { onUse: c => armorNow(c.me, c.T, 3) }, s1: { x: () => ({ fx: c => setStatus(c.g, c.opp, 'egg', 1) }) } });
T_('zelda', { s1: { trade: true }, fs: { dmg: c => c.opp.hp < 40 ? 23 : 15 } });
T_('zss', { s1: { x: () => ({ fx: c => st1(c, 'paralyze') }) } });

// ===== Hero: Frizz line + Command Selection (offer of 3 random commands + Hocus Pocus) =====
const SPELLS = {   // name: [type, dmg, shield, builder]
  'Sizz': ['P', 11, 1, () => ({})], 'Sizzle': ['P', 11, 1, () => ({ fx: dot(2, 2) })], 'Bang': ['P', 13, 1, () => ({})], 'Kaboom': ['P', 13, 1, () => ({ fx: dot(1, 2) })],
  'Snooze': ['P', 0, 0, () => ({ fx: c => st1(c, 'stagger') })],
  'Whack': ['P', 3, 1, () => ({ fx: c => { if (c.opp.hp > 0 && c.opp.hp < 20 && c.g.rng() < 1 / 6) { c.opp.hp = 0; E.announce(c.g, c.me, 'Whack! Instant KO!'); } } })],
  'Magic Burst': ['P', 0, 1, c => { const mp = c.me.mem.mp ?? 10; return { dmg: mp * 2, sh: mp >= 6 ? 2 : 1, onUse: c2 => { c2.me.mem.mp = 0; } }; }],
  'Flame Slash': ['A', 16, 1, () => ({ fx: dot(2, 2) })], 'Kacrackle Slash': ['A', 16, 1, () => ({ fx: dot(2, 2, 'freeze') })],
  'Metal Slash': ['A', 3, 1, () => ({ fx: c => { const o = c.opp; if (o.f.id === 'hero' && o.mem.mf && o.mem.mf <= c.g.T && o.mem.mt >= c.g.T) { o.hp = 0; E.announce(c.g, c.me, 'Metal Slash! A critical hit on the metal Hero!'); } } })],
  'Hatchet Man': ['A', 28, 'B', () => ({ endlag: true })],
  'Thwack': ['A', 3, 1, () => ({ fx: c => { if (c.opp.hp > 0 && c.opp.hp < 20 && c.g.rng() < 1 / 12) { c.opp.hp = 0; E.announce(c.g, c.me, 'Thwack! Instant KO!'); } } })],
  'Kamikaze': ['A', 40, 3, () => ({ own: c => { E.announce(c.g, c.me, 'Kamikaze! Hero is KO\'d too.'); c.me.hp = 0; } })],
  'Psyche Up': ['B', 0, 0, () => ({ onUse: c => charge(c.me, 10, c.g) })], 'Oomph': ['B', 0, 0, () => ({ onUse: c => { c.me.mem.oomph = c.T + 3; } })],
  'Accelerate': ['B', 0, 0, () => ({ onUse: c => { c.me.mem.accel = c.T + 3; } })],
  'Kaclang': ['B', 0, 0, () => ({ onUse: c => { c.me.mem.mf = c.T + 1; c.me.mem.mt = c.T + 1; c.me.stunT = c.T + 1; } })],
  'Heal': ['B', 0, 0, () => ({ onUse: c => heal(c.me, 14, c.g) })], 'Bounce': ['R', 2, 0, () => ({})],
};
const SPELL_NAMES = Object.keys(SPELLS);
// what the Command Selection dialog shows for each choice: type, effect, cost
const SPELL_TXT = { 'Sizz': '11 damage', 'Sizzle': '11 damage + Burn', 'Bang': '13 damage', 'Kaboom': '13 damage + small Burn', 'Snooze': 'Staggers the opponent', 'Whack': '3 damage, 1/6 KO under 20 HP',
  'Flame Slash': '16 damage + Burn', 'Kacrackle Slash': '16 damage + Freeze', 'Metal Slash': '3 damage, KOs a Metal Hero', 'Hatchet Man': '28 damage, instantly breaks a shield, end lag if it misses', 'Thwack': '3 damage, 1/12 KO under 20 HP', 'Kamikaze': '40 damage, KOs Hero too',
  'Psyche Up': 'Next win +10', 'Oomph': '+3 damage on wins for 3 turns', 'Accelerate': '+1 meter each turn for 3 turns', 'Kaclang': 'Metal: no damage next turn, but you can\'t act', 'Heal': '+14 HP', 'Bounce': 'Reflects Projectiles',
  'Hocus Pocus': 'A random spell from the whole list' };
const HERO_INFO = (name, p) => name === 'Hocus Pocus' ? { name, type: '?', text: SPELL_TXT[name], cost: 'Random' }
  : { name, type: SPELLS[name][0], text: name === 'Magic Burst' ? `${(p.mem.mp ?? 10) * 2} damage (MP x 2)` : SPELL_TXT[name], cost: name === 'Magic Burst' ? `All MP (${p.mem.mp ?? 10})` : 'Free' };
const heroOffer = (g) => { const pool = SPELL_NAMES.slice(); const o = []; for (let i = 0; i < 3; i++) o.push(pool.splice(Math.floor(g.rng() * pool.length), 1)[0]); o.push('Hocus Pocus'); return o; };
const FRIZZ = [['Kafrizz', 8, 22, 2, true], ['Frizzle', 4, 15, 1, true], ['Frizz', 2, 10, 1, false]];
const frizzOf = mp => FRIZZ.find(f => mp >= f[1]);
T_('hero', {
  initMem: () => ({ mp: 10 }),
  prepTurn: (p, g) => { if (p.mem.offerT !== g.T) { p.mem.offer = heroOffer(g); p.mem.offerT = g.T; } },
  winBonus: c => (c.me.mem.oomph || 0) >= c.T ? 3 : 0,
  // 1/8 chance for any basic Attack that hits to be a critical hit (+50% of his Attack)
  hitBonus: c => { if (c.act && c.act.kind === 'basic' && c.act.type === 'A' && c.g.rng() < 1 / 8) { E.announce(c.g, c.me, 'Critical hit!'); return Math.round(E.formOf(c.me).attack / 2); } return 0; },
  offerInfo: (name, p) => HERO_INFO(name, p),
  turnMeter: c => (c.me.mem.accel || 0) >= c.T ? 1 : 0,
  onTurnEnd: c => { const m = c.me.mem; m.mp = Math.min(10, (m.mp ?? 10) + 1 + ((c.act.types || [c.act.type]).includes('A') ? 2 : 0)); },
  s1: { can: p => (p.mem.mp ?? 10) >= 2, name: p => (frizzOf(p.mem.mp ?? 10) || FRIZZ[2])[0],
    plan: c => { const f = frizzOf(c.me.mem.mp ?? 10) || FRIZZ[2]; return { dmg: f[2], sh: f[3], fx: f[4] ? dot(2, 2) : undefined, onUse: c2 => { c2.me.mem.mp -= f[1]; } }; } },
  s2: { plan: c => {
      const m = c.me.mem; const offer = m.offer || heroOffer(c.g);
      let name = offer[Math.max(0, Math.min(3, c.act.pick ?? 0))];
      if (name === 'Hocus Pocus') name = SPELL_NAMES[rnd(c, SPELL_NAMES.length)];
      const [ty, dmg, sh, mk] = SPELLS[name]; const x = mk(c);
      E.announce(c.g, c.me, `Command Selection: ${name}!`); E.ustat(c.g, c.me, `${name} cast`);
      return { types: [ty], dmg, sh, rolled: name, ...x }; },
    types: () => ['B'] },
  res: p => [{ k: 'MP', v: p.mem.mp ?? 10, max: 10 }],
});

// Energy-based Projectiles: Mr. Game & Watch's Oil Panic absorbs these; every other Projectile is reflected back at full damage.
// value: true (always) | string (note shown in the kit text) | function(c, plan) -> boolean (varies per shot)
const ENERGY = {
  corrin: { s1: true }, dsamus: { s1: true }, falco: { s1: true }, fox: { s1: true }, wolf: { s1: true },
  hero: { s1: true, s2: (c, pl) => pl.rolled !== 'Snooze' }, ics: { s2: true }, joker: { s1: true }, kazuya: { s1: true }, lucario: { s1: true },
  lucas: { s1: true }, luigi: { s1: true }, mario: { s1: true }, mewtwo: { s1: true }, ness: { s1: true }, palutena: { s1: true },
  pichu: { s1: true }, pikachu: { s1: true }, rob: { s1: true }, robin: { s1: true }, ryu: { s1: true }, samus: { s1: true },
  seph: { s1: (c) => (c.me.mem.fl || 0) < 2 }, sora: { s1: true }, wft: { s1: true }, zss: { s1: true },
};
const ENERGY_NOTE = { seph: { s1: 'Flare and Megaflare are energy-based; Gigaflare is not.' }, hero: { s2: 'Every spell is energy-based except Snooze.' } };
for (const id in ENERGY) { OV[id] = OV[id] || {}; for (const k in ENERGY[id]) OV[id][k] = { ...(OV[id][k] || {}), energy: ENERGY[id][k] }; }

// ===== assemble: module data + code =====
const IGN = new Set(['s1', 's2', 'forms', 'fs', 'res']);
function buildSkills(d, ov) {
  const mk = (data, o) => {
    if (o.pocket) { const { pocket, ...r } = o; return mkSkill(data, { plan: c => { const pk = c.me.mem.pocket;
      if (pk) return { types: ['P'], dmg: pk.dmg, sh: pk.sh, fx: pk.fx, onUse: () => { c.me.mem.pocket = null; } };
      return { types: ['R'], dmg: 0, sh: 0, negates: ['P'], absorb: true }; }, ...r }); }
    return mkSkill(data, o);
  };
  return [mk(d.s1, ov.s1 || {}), mk(d.s2, ov.s2 || {})];
}
function buildFs(d, ovfs = {}) {
  const t = d.fs.text || '';
  const rider = ovfs.rider ? (c => { ovfs.rider(c); if (ovfs.extra) ovfs.extra(c); }) : (ovfs.generic === false ? ovfs.extra : fsRider(t, ovfs.extra));
  return { dmg: ovfs.dmg || d.fs.dmg, sh: d.fs.br ? 'B' : 4, ignoreArmor: ovfs.ignoreArmor || /Ignores Armor/i.test(t), hits: ovfs.hits, rider };
}
const F = [];
for (const d of KM.FIGHTERS) {
  const ov = OV[d.id] || {}, der = KM.derive(d);
  const f = { id: d.id, name: d.name, num: d.num, passiveName: d.passive ? d.passive.name : null, passiveText: d.passive ? d.passive.text : null, fsName: d.fs.name, fsText: d.fs.text };
  for (const k in ov) if (!IGN.has(k)) f[k] = ov[k];
  f.fs = buildFs(d, ov.fs);
  if (ov.fsName) f.fsName = ov.fsName; else f.fsName = d.fs.name;
  if (ov.res) f.res = ov.res;
  if (d.forms) {
    f.forms = {};
    for (const k in d.forms) { const fd = d.forms[k], st = der.forms[k]; const fo = (ov.forms && ov.forms[k]) || {};
      f.forms[k] = { name: fd.name, passive: fd.passive || null, hp: st.hp, speed: st.speed, attack: st.attack, grabDmg: st.grabDmg, grab: fd.grab, skills: buildSkills(fd, fo) }; }
    f.skills = p => p.f.forms[p.form].skills;
  } else {
    f.hp = der.hp; f.speed = der.speed; f.attack = der.attack; f.grabDmg = der.grabDmg; f.grab = d.grab;
    f.maxHp = () => der.hp;
    f.skills = buildSkills(d, ov);
    if (ov.extraSkills && d.id === 'terry') {
      const go = p => p.hp <= 35;
      const geyser = mkSkill({ name: 'Power Geyser', type: 'P', cost: 4, dmg: 24, sh: 2, text: '' }, { can: go });
      const wolf = mkSkill({ name: 'Buster Wolf', type: 'A', cost: 5, dmg: 30, sh: 3, text: '' }, { can: go });
      f.skills = [...f.skills, geyser, wolf];
      f.skills[0].name = 'Power Wave'; f.skills[1].name = 'Power Dunk';
      const all = f.skills; f.skills = p => go(p) ? all : all.slice(0, 2);   // Geyser / Buster Wolf only show (and work) in GO!
    }
  }
  F.push(f);
}
// Terry's base specials use the module's first number
{ const t = F.find(f => f.id === 'terry'), a = t.skills({ hp: 99 }); a[0].plan = () => ({ dmg: 12, sh: 1 }); a[1].plan = () => ({ dmg: 20, sh: 2 }); }
const BY_ID = Object.fromEntries(F.map(f => [f.id, f]));
module.exports = { FIGHTERS: F, BY_ID, ENERGY, ENERGY_NOTE };
