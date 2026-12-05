// What each player is allowed to see: sides, resources, and the turn reveal.
'use strict';
const E = require('./engine');
const { FIGHTERS } = require('./fighters');

const TYPE = { A: 'Attack', S: 'Shield', G: 'Grab', TG: 'Tether Grab', P: 'Projectile', CG: 'Command Grab', C: 'Counter', R: 'Reflector', B: 'Buff', FS: 'Final Smash', N: 'Stunned' };
const POKE = ['Squirtle', 'Ivysaur', 'Charizard'];

// Resource widgets, one spec per fighter resource. The client draws each `kind` (public/widgets.js).
const nextMultiple = (T, n) => Math.ceil(T / n) * n;
const FRUITS = ['Cherry', 'Strawberry', 'Orange', 'Apple', 'Melon', 'Galaxian', 'Bell', 'Key'];

function resources(p, o, g) {
  const m = p.mem, T = g.T, R = [];
  const f = p.f.res ? p.f.res(p, o, g) : [];
  for (const r of f) {
    if (r.text !== undefined) R.push({ kind: 'cond', label: r.k, icon: 'dot', on: false, hint: r.text });
    else if (r.max > 10) R.push({ kind: 'bar', style: p.f.id === 'joker' ? 'rebellion' : 'limit', label: r.k, value: r.v, max: r.max });
    else R.push({ kind: 'segbar', style: p.f.id === 'rob' ? 'robo' : p.f.id === 'samus' || p.f.id === 'dsamus' || p.f.id === 'mewtwo' ? 'samus' : p.f.id === 'inkling' ? 'ink' : 'waft', label: r.k, value: r.v, max: r.max });
  }
  switch (p.f.id) {
    case 'villager': case 'isabelle': R.push({ kind: 'villager', saplings: 0, max: 0, pocket: m.pocket ? m.pocket.dmg : 0, from: m.pocketFrom || '' }); break;
    case 'bayo': R.push({ kind: 'cond', label: 'Witch Time', icon: 'img:witchtime', on: E.wtActive(p, T), hint: 'Counter lands: see their next pick' }); break;
    case 'inkling': if (o.mem.ink) R.push({ kind: 'segbar', style: 'ink', label: 'Ink on opponent', value: o.mem.ink, max: 5 }); break;
    case 'seph': R.push({ kind: 'cond', label: 'One-Winged Angel', icon: 'wing', on: p.hp <= 30, hint: 'Active at 30 HP or less' }); break;
    case 'terry': R.push({ kind: 'cond', label: 'GO!', icon: 'go', on: p.hp <= 35, hint: 'Active at 35 HP or less' }); break;
    case 'lucario': R.push({ kind: 'icons', label: 'Aura', icon: 'flame', value: Math.min(5, Math.floor((p.maxHp - p.hp) / 20)), max: 5, color: '#3d8bfd' }); break;
    case 'olimar': R.length = 0; R.push({ kind: 'pikmin', label: 'Pikmin', colors: (m.pc || []).slice(0, 3), max: 3 }); break;
    case 'ics': R.length = 0; R.push({ kind: 'cond', label: 'Nana', icon: 'img:ice-climbers-icon', on: !!m.nana, hint: 'Lost (partner bonus gone)' }); break;
    case 'minmin': case 'steve': case 'gnw': case 'kazuya': case 'pacman': case 'cloud': break;
  }
  return R;
}

// Effects drawn on the HP bar or portrait rather than in the resource area
function effects(p, o, g, viewerIsP, viewerIsO) {
  const fx = { hp: null, marks: [] };
  if (p.f.id === 'kazuya' && p.mem.rdOn) fx.hp = 'rage';
  if (p.f.id === 'daisy' && p.hp < 50) fx.hp = 'glow';
  return fx;
}

// Structured effects for the portrait indicators (debuffs first)
function effectList(p, g) {
  const T = g.T, out = [];
  // damage over time, split by look: Burn (orange), Poison (purple), Frozen (light blue)
  for (const [kind, name] of [['burn', 'Burn'], ['poison', 'Poison'], ['freeze', 'Frozen']]) {
    const bs = p.burns.filter(b => (b.kind || 'burn') === kind); if (!bs.length) continue;
    const total = bs.reduce((a, b) => a + b.x * b.left, 0), per = bs.reduce((a, b) => a + b.x, 0);
    out.push({ id: kind, debuff: true, n: per, tip: `${name}: ${bs.map(b => `${b.x} × ${b.left} turn${b.left > 1 ? 's' : ''}`).join(', ')} (${total} total)` });
  }
  if (p.weaken) out.push({ id: 'weaken', debuff: true, n: p.weaken, tip: `Weakened: next win deals ${p.weaken} less` });
  if (E.active(p, 'stagger', T)) out.push({ id: 'stagger', debuff: true, tip: "Staggered: can't use their Special this turn" });
  if (E.active(p, 'egg', T)) out.push({ id: 'egg', img: 'egg', debuff: true, tip: "Egg: Yoshi's action is guaranteed to land this turn" });
  if (p.stunT === T) out.push({ id: 'stun', debuff: true, tip: "Stunned: can't act this turn" });
  if (p.attach) out.push({ id: 'attach', img: p.attach.name === 'C4' ? 'c4' : 'mechakoopa', debuff: true, n: p.attach.left, tip: `${p.attach.name} stuck on: explodes for ${p.attach.dmg} in ${p.attach.left} turn${p.attach.left === 1 ? '' : 's'} (passes back if the carrier wins)` });
  if (E.active(p, 'paralyze', T)) out.push({ id: 'paralyze', debuff: true, tip: 'Paralyzed: gains no meter this turn' });
  const l = E.active(p, 'lock', T); if (l) out.push({ id: 'lock', debuff: true, n: l.v, tip: `Locked: can't choose ${TYPE[l.v]} this turn` });
  if ((p.mem.wman || 0) >= T) out.push({ id: 'warioman', debuff: false, n: p.mem.wman - T + 1, tip: `Wario-Man: wins deal +3 (${p.mem.wman - T + 1} turn${p.mem.wman - T ? 's' : ''} left)` });
  if (p.charge) out.push({ id: 'charge', debuff: false, n: p.charge, tip: `Charge: next win deals +${p.charge}` });
  const a = E.active(p, 'armor', T); if (a) out.push({ id: 'armor', debuff: false, n: a.v, tip: `Armor: takes ${a.v} less damage from hits (until turn ${a.until})` });
  return out;
}

function statuses(p, g) {
  const T = g.T, s = [];
  if (p.stunT === T) s.push('Stunned');
  if (E.active(p, 'egg', T)) s.push('Egg');
  if (p.attach) s.push(`${p.attach.name} ${p.attach.left}`);
  if (E.active(p, 'stagger', T)) s.push('Staggered');
  if (E.active(p, 'paralyze', T)) s.push('Paralyzed');
  const l = E.active(p, 'lock', T); if (l) s.push(`Locked: ${TYPE[l.v]}`);
  const a = E.active(p, 'armor', T); if (a) s.push(`Armor ${a.v}`);
  if (p.charge) s.push(`Charge +${p.charge}`);
  if (p.weaken) s.push(`Weakened −${p.weaken}`);
  for (const b of p.burns) s.push(`Burn ${b.x} ×${b.left}`);
  return s;
}

function art(p, g) {
  // Joker with Arsene summoned: swap to the art of the two of them together (per costume)
  if (p.f.id === 'joker' && g && (p.mem.ars || 0) >= g.T) return p.skin ? `${p.skin.art}-arsene` : 'joker-arsene';
  if (p.f.id === 'pt') return `pt-${p.form}`;
  if (p.f.id === 'pyra') return `pyra-${p.form}`;
  return (p.skin && p.skin.art) || p.f.id;
}

const slotsOf = p => E.skillsOf(p).map((_, k) => k + 1);
function skillInfo(g, p, o, slot, hidden) {
  const sk = E.skillOf(p, slot), types = E.skillTypes(p, g, slot);
  const hero = p.f.id === 'hero' && slot === 2;
  return { slot, name: E.skillName(p, slot), type: types[0], types, roll: hero, cost: hidden ? null : E.skillCost(g, p, o, slot), copied: !!(p.copy && slot === 1), copiedFrom: p.copy && slot === 1 ? (FIGHTERS.find(f => !f.forms && f.skills.includes(p.copy)) || {}).id : null, protean: false };
}
function side(g, i, self) {
  const p = g.p[i], o = g.p[1 - i];
  const hidden = !self && p.f.hiddenMeter;
  const res = resources(p, o, g);
  const skills = slotsOf(p).map(sl => skillInfo(g, p, o, sl, hidden));
  return {
    id: p.f.id, art: art(p, g), name: E.nameOf(p), baseArt: (p.skin && p.skin.art) || p.f.id, baseName: (p.skin && p.skin.display) || p.f.name, fs: E.fsNameOf(p), passive: p.f.passiveName, hp: Math.max(0, p.hp), maxHp: p.maxHp,
    speed: E.speedOf(p), form: p.form, forms: p.f.forms ? Object.entries(p.f.forms).map(([k, f]) => ({ key: k, name: f.name, hp: k === p.form ? Math.max(0, p.hp) : null, max: f.hp })) : null,
    meter: hidden ? null : p.meter, meterMax: E.RULES.METER_MAX,
    shield: p.shield, shieldMax: E.RULES.SHIELD_MAX, broken: !!p.broken, stunned: p.stunT === g.T, attach: p.attach ? { name: p.attach.name, left: p.attach.left, dmg: p.attach.dmg } : null,
    skill: skills[0], skills,
    fx: effects(p, o, g, self, !self),
    statuses: statuses(p, g), effects: effectList(p, g), resources: res,
    returns: (g.sched || []).filter(x => x.T === g.T && x.owner === 1 - i).map(x => ({ name: x.name })),
  };
}

// Why a Special can't be used right now (null = usable)
function skillBlock(g, i, slot = 1) {
  const p = g.p[i], o = g.p[1 - i], T = g.T, sk = E.skillOf(p, slot), type = E.skillType(p, g, slot), cost = E.skillCost(g, p, o, slot);
  if (p.stunT === T) return 'Stunned';
  if (E.active(p, 'stagger', T)) return 'Staggered';
  const l = E.active(p, 'lock', T); if (l && E.lockBlocks(l, type)) return `${TYPE[type]} locked`;
  if (sk.can && !sk.can(p, o, g)) return p.f.id === 'banjo' ? 'No Wonderwings left' : p.f.id === 'rob' ? 'Beam recharging' : p.f.id === 'terry' && slot > 2 ? 'Needs GO!' : 'Unavailable';
  if (p.meter < cost) return `Needs ${cost} meter`;
  return null;
}

function view(g, seat, pending, reveal) {
  const me = g.p[seat], T = g.T;
  let rv = null;
  if (reveal) {
    const flip = seat === 1;
    const pick = a => (flip ? [a[1], a[0]] : a);
    const hideMeter = (arr, i) => arr.map((v, k) => (k !== seat && g.p[k].f.hiddenMeter ? null : v));
    rv = {
      turn: reveal.turn, kind: reveal.kind,
      winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp',
      acts: pick(reveal.acts),
      before: { hp: pick(reveal.before.hp), meter: pick(hideMeter(reveal.before.meter)) },
      events: reveal.events,
      fx: (reveal.fx || []).map(a => ({ kind: a.kind, side: a.side === seat ? 'me' : 'opp' })),
      announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })),
    };
  }
  return {
    turn: g.T, over: g.over, winner: g.winner, seat,
    me: side(g, seat, true), opp: side(g, 1 - seat, false),
    actions: g.over ? [] : E.legalActions(g, seat),
    skillBlocked: g.over ? null : skillBlock(g, seat, 1),
    skillBlocks: g.over ? [] : slotsOf(me).map(sl => skillBlock(g, seat, sl)),
    offer: me.f.id === 'hero' ? (me.mem.offer || null) : null, taunt: !!me.f.taunt, grabType: E.grabTypeOf(me),
    waiting: !!pending[seat], oppReady: !!pending[1 - seat],
    slowed: E.wtActive(g.p[1 - seat], T),                                        // opponent has Witch Time: I must lock in first
    peek: E.wtActive(me, T) && pending[1 - seat] ? actLabel(g.p[1 - seat], pending[1 - seat]) : null,
    mustWait: E.wtActive(me, T) && !pending[1 - seat],
    shulk: me.f.id === 'shulk', pulse: g.p[seat].f.id === 'byleth' && !g.p[seat].mem.dp, reveal: rv,
  };
}

function actLabel(p, a) {
  if (a.kind === 'fs') return { title: E.fsNameOf(p), sub: 'FINAL SMASH', type: 'FS' };
  if (a.kind === 'stun') return { title: 'Stunned', sub: "Can't act", type: 'N' };
  if (a.kind === 'skill') return { title: E.skillName(p, a.slot || 1), sub: p.f.id === 'hero' && a.slot === 2 ? 'Command Selection' : `${TYPE[a.type]} special`, type: a.type };
  if (a.taunt) return { title: 'Taunt', sub: 'Does nothing', type: 'B' };
  if (a.type === 'S') { const c = (p.shStreak || 0) + 1; return { title: TYPE.S, sub: `Basic · ${c} shield if it whiffs`, type: 'S' }; }
  return { title: TYPE[a.type], sub: 'Basic', type: a.type };
}

module.exports = { view, actLabel };
