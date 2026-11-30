// All 83 kits (v2). Specials are plan-based: plan(c) -> { dmg, sh, fx, own, rfx, onUse, attach, endlag, ko20, negates, absorb, types }.
'use strict';
const E = require('./engine');
const { setStatus, active, gain, drain, heal, selfDmg, burn, charge, weaken, last, wonLast, lostLast } = E;
const N = {};   // (v1 tuning table retired: numbers now live in each plan)

const isA = a => a && a.type === 'A', isC = a => a && a.type === 'C', isG = a => a && a.type === 'G';
const basic = a => a && a.kind === 'basic';
const opSkill = c => c.oppAct && c.oppAct.kind === 'skill';
const turnsDiv = (T, n) => T % n === 0;
const F = [];
function def(id, name, kit) { F.push({ id, name, ...kit }); }
const arr = t => typeof t === 'string' ? [t] : t;
// SK: fixed special. extra = plan extras (object, or c => object)
function SK(name, types, cost, dmg, sh, extra = {}, more = {}) {
  return { name, types: arr(types), cost, plan: c => ({ dmg: typeof dmg === 'function' ? dmg(c) : dmg, sh: typeof sh === 'function' ? sh(c) : sh, ...(typeof extra === 'function' ? extra(c) : extra) }), ...more };
}
const SKP = (name, types, cost, plan, more = {}) => ({ name, types: arr(types), cost, plan, ...more });
const st1 = (c, name, turns = 1, v) => setStatus(c.g, c.opp, name, turns, v);
const lvl = (k, max) => c => { if (c.act.kind !== 'skill') c.me.mem[k] = Math.min(max, (c.me.mem[k] || 0) + 1); };
const para8 = c => { if (c.g.rng() < 1 / 8) setStatus(c.g, c.opp, 'paralyze', 1); };
const dot = (x, n, kind) => c => burn(c.g, c.opp, x, n, kind);
const rnd = (c, n) => Math.floor(c.g.rng() * n);
const bySh = (d) => d >= 25 ? 3 : d >= 17 ? 2 : 1;   // approved shield-damage ladder

// 1 Mario
def('mario', 'Mario', {
  winBonus: c => { const h = last(c.me); return basic(c.act) && h && h.type !== c.act.type ? 2 : 0; },
  skill: SK('Cape', 'R', 2, 6, 0, { rfx: c => weaken(c.opp, 3, c.g) }, { trade: true }),
});
// 2 DK
const GP = [12, 16, 20, 25], GPS = [1, 1, 2, 3];
def('dk', 'Donkey Kong', {
  onWin: c => { if (isG(c.act)) charge(c.me, 4, c.g); lvl('gp', 3)(c); },
  skill: SKP('Giant Punch', 'A', 3, c => { const l = c.me.mem.gp || 0; return { dmg: GP[l], sh: GPS[l] }; }, { onUse: c => { c.me.mem.gp = 0; } }),
  potential: p => 2 * (p.mem.gp || 0),
});
// 3 Link
const BOW = [13, 16, 19, 22];
def('link', 'Link', {
  winBonus: c => isA(c.act) && c.me.hp >= 80 ? 3 : 0,
  skill: SKP('Bow and Arrows', 'P', 2, c => ({ dmg: BOW[c.me.mem.arr || 0], sh: 1, fx: c2 => { c2.me.mem.arr = Math.min(3, (c2.me.mem.arr || 0) + 1); } }),
    { onSkillLose: c => { c.me.mem.arr = 0; } }),
});
// 4 Samus
const CS = [9, 13, 17, 22], CSS = [1, 1, 2, 2];
def('samus', 'Samus', {
  onTurnEnd: c => { if (c.act.kind !== 'skill') c.me.mem.cs = Math.min(3, (c.me.mem.cs || 0) + 1); },
  skill: SKP('Charge Shot', 'P', 2, c => ({ dmg: CS[c.me.mem.cs || 0], sh: CSS[c.me.mem.cs || 0] }), { onUse: c => { E.ustat(c.g, c.me, 'Charge Shot stacks fired', c.me.mem.cs || 0); c.me.mem.cs = 0; } }),
  potential: p => 1.6 * (p.mem.cs || 0),
});
// 4e Dark Samus
def('dsamus', 'Dark Samus', {
  winBonus: c => c.me.meter >= 4 ? 1 : 0,
  onTurnEnd: c => { if (c.act.kind !== 'skill') c.me.mem.cs = Math.min(3, (c.me.mem.cs || 0) + 1); },
  skill: SKP('Charge Shot', 'P', 2, c => ({ dmg: CS[c.me.mem.cs || 0], sh: CSS[c.me.mem.cs || 0] }), { onUse: c => { c.me.mem.cs = 0; } }),
  potential: p => 1.6 * (p.mem.cs || 0),
});
// 5 Yoshi
def('yoshi', 'Yoshi', {
  clashTaken: () => -99,
  skill: SK('Egg Lay', 'CG', 2, 3, 0, { fx: c => setStatus(c.g, c.opp, 'egg', 1) }),
});
// 6 Kirby
def('kirby', 'Kirby', {
  onWin: c => { if (isG(c.act)) heal(c.me, 3, c.g); },
  skill: SK('Inhale', 'CG', 2, 6, 0, { fx: c => { const os = E.skillOf(c.opp); if (os.name !== 'Inhale') { c.me.copy = os; c.me.copyLoss = 0; E.announce(c.g, c.me, `Kirby copies ${E.skillName(c.opp)}!`); E.ustat(c.g, c.me, 'Skills copied'); } } }),
  onSkillLose: c => { if (c.me.copy && ++c.me.copyLoss >= 2) { E.emit(c.g, 'Kirby loses the copied ability.'); c.me.copy = null; c.me.copyLoss = 0; } },
});
// 7 Fox
def('fox', 'Fox', { clashDealt: () => 2, skill: SK('Reflector', 'R', 2, 6, 0, {}, { trade: true }) });
// 8 Pikachu
def('pikachu', 'Pikachu', {
  onLose: c => { if (E.isGrabT(c.oppAct.type)) { E.announce(c.g, c.me, 'Static! The grab shocks ' + E.nameOf(c.opp) + '.'); selfDmg(c.opp, 3, c.g); if (c.g.rng() < 0.5) setStatus(c.g, c.opp, 'paralyze', 1); } },
  skill: SK('Thunder', 'P', 2, 20, 2, { fx: para8 }),
});
// 9 Luigi
def('luigi', 'Luigi', {
  winBonus: c => lostLast(c.me) ? 4 : 0,   // Scaredy Cat: he fights back harder after a loss
  skill: SKP('Green Missile', 'A', 2, c => { if (c.g.rng() < 1 / 8) { E.announce(c.g, c.me, 'MISFIRE! The missile rockets!'); E.ustat(c.g, c.me, 'Misfires'); return { dmg: 22, sh: 2 }; } return { dmg: 13, sh: 1 }; }),
});
// 10 Ness
def('ness', 'Ness', { onOppSkill: c => gain(c.g, c.me, 1), skill: SK('PK Fire', 'P', 2, 10, 1, { fx: dot(2, 2) }) });
// 11 Captain Falcon
def('falcon', 'Captain Falcon', {
  winBonus: c => isA(c.act) ? Math.min(6, 2 * ((c.me.mem.st || 0) + 1)) : 0,
  onWin: c => { c.me.mem.st = isA(c.act) ? (c.me.mem.st || 0) + 1 : 0; },
  onTurnEnd: c => { if (c.res !== 'win') c.me.mem.st = 0; },
  skill: SK('Falcon Punch', 'A', 3, 28, 3, { ko20: true, endlag: true }),
});
// 12 Jigglypuff
def('jiggly', 'Jigglypuff', {
  winBonus: c => active(c.opp, 'stagger', c.T) ? 3 : 0,
  onLose: c => { if (isG(c.oppAct)) setStatus(c.g, c.opp, 'stagger', 1); },
  skill: SK('Rest', 'A', 3, 28, 3, { ko20: true, endlag: true }),
});
// 13 Peach
def('peach', 'Peach', {
  winBonus: c => turnsDiv(c.T, 4) ? (E.announce(c.g, c.me, 'Peach pulled a Stitchface turnip! +8 damage.'), 8) : 0,
  skill: SK('Toad', 'C', 2, 13, 0),
});
// 13e Daisy
const VEG = [[0.5, 11, 1, 'Turnip'], [0.7, 13, 1, 'Winky Face'], [0.8, 17, 2, 'Dot Eyes'], [0.9, 22, 2, 'Stitch Face'], [0.95, 5, 'B', 'Mr. Saturn'], [1, 28, 'B', 'Bob-omb']];
def('daisy', 'Daisy', {
  winBonus: c => c.me.hp < 50 ? 2 : 0,
  skill: SKP('Vegetable', 'P', 2, c => { const r = c.g.rng(); const v = VEG.find(x => r < x[0]) || VEG[5]; E.announce(c.g, c.me, `Daisy pulls a ${v[3]}!`); return { dmg: v[1], sh: v[2] }; }),
});
// 14 Bowser
def('bowser', 'Bowser', {
  reduce: (c, d) => basic(c.oppAct) && !c.fs ? Math.max(Math.min(d, 1), d - 2) : d,
  skill: SK('Flying Slam', 'CG', 3, 20, 0),
});
// 15 Ice Climbers
def('ics', 'Ice Climbers', {
  winBonus: c => (c.me.mem.nanaLost ? 0 : 2) + (isG(c.act) && c.me.mem.chain === c.T ? 6 : 0),
  onTurnEnd: c => { if (c.me.hp < 40 && !c.me.mem.nanaLost) { c.me.mem.nanaLost = true; E.announce(c.g, c.me, 'Nana is lost! The Ice Climbers lose their +2.'); } },
  skill: SK('Blizzard', 'P', 2, 13, 1, { fx: dot(2, 2, 'freeze') }),
});
// 16 Sheik
def('sheik', 'Sheik', {
  onTie: c => { if (c.kind === 'whiff') selfDmg(c.opp, 3, c.g); },
  skill: SK('Bouncing Fish', 'A', 2, 16, 1),
});
// 17 Zelda
def('zelda', 'Zelda', {
  absorb: (c, d) => { if (d >= 15 && !c.me.mem.pg) { c.me.mem.pg = 1; E.announce(c.g, c.me, 'Zelda\'s Phantom Guard activates!'); return Math.min(d, 10); } return d; },
  skill: SK("Nayru's Love", 'R', 2, 11, 0, {}, { trade: true }),
});
// 18 Dr. Mario
def('doc', 'Dr. Mario', {
  initMem: () => { const c = ['blue', 'white', 'red', 'yellow'].sort(() => Math.random() - 0.5); return { pill: c.slice(0, 2) }; },
  onTurnEnd: c => { if (c.me.hp > 0 && c.me.hp <= 40 && !c.me.mem.mv) { c.me.mem.mv = 1; E.announce(c.g, c.me, 'Dr. Mario used a Megavitamin!'); heal(c.me, 10, c.g); } },
  skill: SK('Megavitamins', 'P', 2, 13, 1),
});
// 19 Pichu
def('pichu', 'Pichu', {
  winBonus: () => 3, onWin: c => selfDmg(c.me, 1, c.g, 'Pichu recoil'),
  skill: SK('Thunder Jolt', 'P', 2, 13, 1, { fx: para8, own: c => selfDmg(c.me, 2, c.g, 'Thunder Jolt recoil') }),
});
// 20 Falco
def('falco', 'Falco', {
  onWin: c => { if (isA(c.act)) gain(c.g, c.me, 1); },
  skill: SK('Reflector', 'R', 2, 2, 0, {}, { trade: true }),
});
// 21 Marth / 21e Lucina: Shield Breaker charges like Eruption (a level per basic win). Shield damage 1/2/3, and only a full charge breaks the shield outright.
const SBS = [1, 2, 3, 'B'];
const sbPlan = crit => c => { const l = c.me.mem.sb || 0; let d = 16; if (crit && c.g.rng() < 1 / 8) { E.announce(c.g, c.me, 'Tipper! A critical hit!'); d = 24; } return { dmg: d, sh: SBS[l] }; };
def('marth', 'Marth', {
  winBonus: c => isA(c.act) && basic(c.act) && c.g.rng() < 1 / 8 ? (E.announce(c.g, c.me, 'Tipper! Marth\'s attack crits for +5!'), E.ustat(c.g, c.me, 'Tippers'), 5) : 0, onWin: lvl('sb', 3),
  skill: SKP('Shield Breaker', 'A', 2, sbPlan(true), { onUse: c => { c.me.mem.sb = 0; } }),
  potential: p => 2 * (p.mem.sb || 0),
});
def('lucina', 'Lucina', {
  winBonus: () => 1, onWin: lvl('sb', 3),
  skill: SKP('Shield Breaker', 'A', 2, sbPlan(false), { onUse: c => { c.me.mem.sb = 0; } }),
  potential: p => 2 * (p.mem.sb || 0),
});
// 22 Young Link
const sched = (name, dmg, sh, gap) => c => { c.g.sched.push({ T: c.g.T + gap, owner: c.g.p.indexOf(c.me), dmg, sh, name }); };
def('ylink', 'Young Link', {
  onWin: c => { if (isA(c.act)) burn(c.g, c.opp, 1, 2); },
  skill: SK('Boomerang', 'P', 2, 11, 1, { own: sched('Boomerang', 11, 1, 2) }),
});
// 23 Ganondorf
def('ganon', 'Ganondorf', {
  winBonus: () => 2, vuln: c => isG(c.oppAct) ? 2 : 0,
  skill: SK('Warlock Punch', 'A', 3, 28, 3, { ko20: true, endlag: true }, { fullClash: true }),
});
// 24 Mewtwo
def('mewtwo', 'Mewtwo', {
  maxHp: () => 100, taxOpp: 1,
  skill: SK('Confusion', 'R', 2, 3, 0, { rfx: c => setStatus(c.g, c.opp, 'stagger', 1) }, { trade: true }),
});
// 25 Roy
def('roy', 'Roy', {
  winBonus: c => { const h = last(c.me); return h && h.res === 'win' && h.type === 'G' ? 2 : 0; },
  skill: SK('Counter', 'C', 2, 16, 0, { fx: dot(1, 2) }),
});
// 25e Chrom
const FB = [11, 15, 19, 24], FBS = [1, 1, 2, 'B'];
def('chrom', 'Chrom', {
  onWin: lvl('fb', 3),
  onTurnEnd: c => { if (c.me.hp > 0 && c.me.hp < 50 && !c.me.mem.ep) { c.me.mem.ep = 1; E.announce(c.g, c.me, 'Exalted Prince! Chrom gains 2 meter.'); gain(c.g, c.me, 2); } },
  skill: SKP('Flare Blade', 'A', 3, c => ({ dmg: FB[c.me.mem.fb || 0], sh: FBS[c.me.mem.fb || 0] }), { onUse: c => { c.me.mem.fb = 0; } }),
  potential: p => 2 * (p.mem.fb || 0),
});
// 26 Mr. Game & Watch
const JD = [3, 6, 9, 11, 16, 16, 16, 16, 28];
def('gnw', 'Mr. Game & Watch', {
  onTie: c => gain(c.g, c.me, 1),
  skill: SKP('Judge', 'A', 2, c => {
    const r = 1 + rnd(c, 9); E.ustat(c.g, c.me, 'Judge rolls'); if (r === 9) E.ustat(c.g, c.me, 'Judge 9s');
    E.announce(c.g, c.me, `Judge: ${r}!` + (r === 9 ? ' Critical hit!' : r === 1 ? ' It backfires!' : ''));
    const fx = c2 => { if (r === 5 && c2.g.rng() < 0.25) setStatus(c2.g, c2.opp, 'paralyze', 1); if (r === 6) burn(c2.g, c2.opp, 2, 2); if (r === 7) heal(c2.me, 6, c2.g); if (r === 8) burn(c2.g, c2.opp, 2, 2, 'freeze'); };
    return { dmg: JD[r - 1], sh: r === 9 ? 3 : 1, ko20: r === 9, fx, own: r === 1 ? c2 => selfDmg(c2.me, 4, c2.g, 'Judge backfire') : undefined };
  }),
});
// 27 Meta Knight
def('mk', 'Meta Knight', { onWin: c => { if (c.act.kind === 'skill') gain(c.g, c.me, 1); }, skill: SK('Mach Tornado', 'A', 2, 16, 1) });
// 28 Pit
def('pit', 'Pit', {
  onTurnEnd: c => { if (c.res === 'win') heal(c.me, 1, c.g); },
  skill: SK('Guardian Orbitars', ['R', 'S'], 2, 0, 0),
});
// 28e Dark Pit
def('dpit', 'Dark Pit', {
  winBonus: c => { const h = last(c.me); return h && h.oppSkill ? 3 : 0; },
  skill: SK('Electroshock Arm', ['R', 'A'], 2, 16, 1, {}, { ignoreArmor: true }),
});
// 29 Zero Suit Samus
def('zss', 'Zero Suit Samus', { onWin: c => { if (isG(c.act)) gain(c.g, c.me, 1); }, skill: SK('Plasma Whip', 'CG', 3, 20, 0) });
// 30 Wario
def('wario', 'Wario', {
  winBonus: c => ((c.me.mem.wman || 0) >= c.T ? 3 : 0) + (isA(c.act) && (c.me.mem.gas || 0) >= 5 ? (c.me.mem.gas = 0, E.announce(c.g, c.me, 'WARIO WAFT! Full gas released.'), E.ustat(c.g, c.me, 'Wario Wafts'), 10) : 0),
  onTurnEnd: c => { c.me.mem.gas = Math.min(5, (c.me.mem.gas || 0) + 1); },
  skill: SK('Chomp', 'CG', 2, 13, 0, { own: c => heal(c.me, 5, c.g) }),
  potential: p => 1.5 * (p.mem.gas || 0),
});
// 31 Snake
def('snake', 'Snake', {
  hiddenMeter: true,
  winBonus: c => isA(c.act) && c.opp.attach ? 2 : 0,
  skill: SK('C4', 'P', 2, 2, 0, { attach: { name: 'C4', dmg: 24, left: 3 } }),
  potential: (p, g) => g && g.p.some(q => q !== p && q.attach && q.attach.name === 'C4') ? 6 : 0,
});
// 32 Ike
const ER = [12, 17, 22, 27], ERS = [1, 1, 2, 3], ERR = [2, 4, 6, 8];
def('ike', 'Ike', {
  winBonus: c => isA(c.act) ? 3 : 0, clashTaken: () => 2, onWin: lvl('er', 3),
  skill: SKP('Eruption', 'A', 3, c => { const l = c.me.mem.er || 0; return { dmg: ER[l], sh: ERS[l], own: c2 => selfDmg(c2.me, ERR[l], c2.g, 'Eruption recoil') }; }, { onUse: c => { c.me.mem.er = 0; } }),
});
// 33 Pokémon Trainer
const PT_SPEC = ['A', 'P', 'A'];
const PIKMIN = ['red', 'blue', 'yellow', 'white', 'purple'];
const PT_SK = [
  SK('Withdraw', 'A', 2, 16, 1),
  SKP('Bullet Seed', 'P', 2, c => { const n = 2 + rnd(c, 4); E.announce(c.g, c.me, `Bullet Seed hits ${n} times!`); return { dmg: 4 * n, sh: 1 }; }),
  SK('Flare Blitz', 'A', 3, 24, 2, { own: c => selfDmg(c.me, 5, c.g, 'Flare Blitz recoil') }),
];
def('pt', 'Pokémon Trainer', {
  winBonus: c => c.act.type === PT_SPEC[c.me.mem.poke || 0] ? 3 : 0,
  onTurnEnd: c => { if (c.act.kind === 'skill' && c.me.mem.swap) { c.me.mem.poke = ((c.me.mem.poke || 0) + 1) % 3; E.announce(c.g, c.me, `Pokémon Trainer switches to ${['Squirtle', 'Ivysaur', 'Charizard'][c.me.mem.poke]}!`); E.ustat(c.g, c.me, 'Pokémon switches'); } c.me.mem.swap = false; },
  skill: p => PT_SK[p.mem.poke || 0],
});
// 36 Diddy Kong
def('diddy', 'Diddy Kong', {
  onLose: c => { const h = last(c.opp); if (basic(c.oppAct) && h && h.res === 'win' && h.kind === 'basic' && h.type === c.oppAct.type) { E.announce(c.g, c.me, E.nameOf(c.opp) + ' slipped on a Banana Peel!'); selfDmg(c.opp, 4, c.g); } },
  skill: SK('Monkey Flip', 'CG', 2, 16, 0, { fx: c => setStatus(c.g, c.opp, 'stagger', 1) }),
});
// 37 Lucas
def('lucas', 'Lucas', { costMod: p => lostLast(p) ? -1 : 0, skill: SK('PK Freeze', 'P', 2, 12, 1, { fx: dot(2, 2, 'freeze') }, { minCost: 1 }) });
// 38 Sonic
def('sonic', 'Sonic', {
  turnMeter: c => wonLast(c.me) ? 1 : 0,
  skill: SK('Spin Dash', 'A', 2, 16, 1, {}, { clashWin: true, beats: ['P'] }),
});
// 39 King Dedede
def('dedede', 'King Dedede', { maxHp: () => 110, skill: SK('Gordo Throw', 'P', 2, 20, 2, {}, { gordo: true, loses: ['A'] }) });
// 40 Olimar
const pikOf = p => (p.mem.pc && p.mem.pc[0]) || null;
def('olimar', 'Olimar', {
  initMem: () => ({ pc: [PIKMIN[(Math.random() * 5) | 0], PIKMIN[(Math.random() * 5) | 0]] }),
  onTurnEnd: c => { const m = c.me.mem; m.pc = m.pc || [];
    if (c.res === 'win' && m.pc.length < 3) m.pc.push(PIKMIN[(Math.random() * 5) | 0]); else if (c.res === 'lose' && m.pc.length > 0) m.pc.shift(); },
  skill: SKP('Pikmin Throw', 'P', 2, c => { const k = pikOf(c.me); const fx = c2 => { if (k === 'red') burn(c2.g, c2.opp, 2, 2); if (k === 'white') burn(c2.g, c2.opp, 2, 2, 'poison'); if (k === 'yellow') setStatus(c2.g, c2.opp, 'paralyze', 1); if (k === 'blue') burn(c2.g, c2.opp, 2, 2, 'freeze'); };
    return { dmg: k === 'purple' ? 22 : 11, sh: k === 'purple' ? 2 : 1, fx }; },
    { can: p => (p.mem.pc || []).length > 0, onUse: c => { const k = c.me.mem.pc.shift(); E.ustat(c.g, c.me, 'Pikmin thrown'); E.emit(c.g, `Olimar throws a ${k} Pikmin.`); } }),
  potential: p => 1.5 * ((p.mem.pc || []).length),
});
// 41 Lucario
def('lucario', 'Lucario', {
  winBonus: c => Math.min(4, Math.floor((c.me.maxHp - c.me.hp) / 20)),   // Aura also boosts his Double Team
  skill: SK('Double Team', 'C', 2, 13, 0),
});
// 42 R.O.B.
const RB = [0, 11, 16, 22], RBS = [0, 1, 1, 2];   // damage / shield damage by charge stage (stage 0 can't fire)
const rcOf = m => m.rc == null ? 3 : m.rc;
def('rob', 'R.O.B.', {
  immune: true,
  // passive: the beam starts fully charged (stage 3) and recharges 1 stage per turn; firing drains it to 0 (no recharge that turn)
  onTurnEnd: c => { if (c.act.kind !== 'skill') c.me.mem.rc = Math.min(3, rcOf(c.me.mem) + 1); },
  skill: SKP('Robo Beam', 'P', 2, c => { const i = Math.max(1, Math.min(3, rcOf(c.me.mem))); return { dmg: RB[i], sh: RBS[i] }; }, { can: p => rcOf(p.mem) > 0, onUse: c => { c.me.mem.rc = 0; } }),
});
// 43 Toon Link
def('tlink', 'Toon Link', {
  onWin: c => { if (turnsDiv(c.T, 3)) { E.announce(c.g, c.me, 'Bomb Bag! Toon Link tosses a bomb.'); burn(c.g, c.opp, 3, 1); } },
  skill: SK('Spin Attack', 'A', 2, 16, 1),
});
// 44 Wolf
def('wolf', 'Wolf', { winBonus: c => c.opp.hp < 50 ? 3 : 0, skill: SK('Wolf Flash', 'A', 2, 16, 1, {}, { ignoreArmor: true }) });
// 45 Villager
def('villager', 'Villager', {
  winBonus: c => opSkill(c) ? 4 : 0,
  skill: SKP('Pocket', 'R', 2, c => { const pk = c.me.mem.pocket;
    if (pk) return { types: ['P'], dmg: pk.dmg, sh: pk.sh, fx: pk.fx, onUse: () => { c.me.mem.pocket = null; } };
    return { types: ['R'], dmg: 0, sh: 0, negates: ['P'], absorb: true }; }),
  potential: p => p.mem.pocket ? 6 : 0,
});
// 46 Mega Man
def('megaman', 'Mega Man', {
  winBonus: c => (c.me.mem.wg || 0) + (c.me.mem.leaves || 0),
  takeMod: c => -(c.me.mem.leaves || 0),
  onLose: c => { if (c.me.mem.leaves > 0) c.me.mem.leaves--; },
  onWin: c => { if (opSkill(c)) { if ((c.me.mem.wg || 0) < 3) E.ustat(c.g, c.me, 'Weapons gotten'); c.me.mem.wg = Math.min(3, (c.me.mem.wg || 0) + 1); } },
  skill: SK('Leaf Shield', 'B', 2, 0, 0, { onUse: c => { c.me.mem.leaves = 4; E.emit(c.g, 'Mega Man surrounds himself with 4 leaves.'); } }),
  potential: p => 4 * (p.mem.wg || 0) + 2 * (p.mem.leaves || 0),
});
// 47 Wii Fit Trainer
def('wft', 'Wii Fit Trainer', {
  winBonus: c => (c.me.mem.br ? (c.me.mem.br = 0, 3) : 0) + ((c.me.mem.dbS || 99) <= c.T && c.T <= (c.me.mem.dbE || 0) ? 3 : 0),
  onTurnEnd: c => { const h = c.me.hist.slice(-3).map(x => x.type); if (h.length === 3 && new Set(h).size === 3 && h.every(t => t !== 'FS')) c.me.mem.br = 1; },
  skill: SK('Deep Breathing', 'B', 2, 0, 0, { onUse: c => { heal(c.me, 5, c.g); c.me.mem.dbS = c.T + 1; c.me.mem.dbE = c.T + 2; } }),
});
// 48 Rosalina & Luma
def('rosa', 'Rosalina & Luma', {
  initMem: () => ({ luma: 10, down: 0 }),
  absorb: (c, d) => { const m = c.me.mem; if (m.luma > 0) { const t = Math.min(m.luma, d); m.luma -= t; d -= t; if (m.luma === 0) { m.down = c.T; E.announce(c.g, c.me, 'Luma is knocked out! It returns in 10 turns.'); E.ustat(c.g, c.me, 'Luma knockouts'); } } return d; },
  onTurnEnd: c => { const m = c.me.mem; if (m.luma === 0 && c.T - m.down >= 10) { m.luma = 10; E.announce(c.g, c.me, 'Luma returns!'); } },
  skill: SKP('Luma Shot', 'P', 2, c => { const d = 8 + c.me.mem.luma; return { dmg: d, sh: d >= 17 ? 2 : 1 }; }, { can: p => p.mem.luma > 0 }),
  potential: p => p.mem.luma || 0,
});
// 49 Little Mac
def('mac', 'Little Mac', {
  onTurnEnd: c => { if (c.me.dmgTurn > 0 && (c.me.mem.ko || 0) < 2) { c.me.mem.ko = (c.me.mem.ko || 0) + 1; E.ustat(c.g, c.me, 'KO Stars earned'); } },
  vuln: c => isG(c.oppAct) ? 2 : 0, winBonus: () => 2,
  skill: SK('KO Uppercut', 'A', 2, 28, 3, { ko20: true, endlag: true }, { can: p => (p.mem.ko || 0) >= 2, onUse: c => { c.me.mem.ko = 0; } }),
  potential: p => 3 * (p.mem.ko || 0),
});
// 50 Greninja
def('greninja', 'Greninja', { winBonus: c => { if (!basic(c.act)) return 0; const t = new Set(c.me.hist.slice(-2).filter(h => h.kind === 'basic').map(h => h.type)); t.add(c.act.type); return 2 * (t.size - 1); }, skill: SK('Substitute', 'C', 2, 13, 0) });
// 54 Palutena
def('palutena', 'Palutena', {
  onWin: c => { if (opSkill(c)) heal(c.me, 2, c.g); },
  skill: SK('Counter / Reflect Barrier', ['C', 'R'], 2, 13, 0),
});
// 55 Pac-Man
const FRUIT = [8, 10, 12, 14, 16, 18, 20, 24];
def('pacman', 'Pac-Man', {
  onTurnEnd: c => { if (c.me.hp > 0 && c.me.hp < 30 && !c.me.mem.ppu) { c.me.mem.ppu = 1; c.me.mem.double = 2; E.announce(c.g, c.me, 'Power Pellet! Pac-Man\'s next 2 wins deal double damage.'); } },
  skill: SKP('Bonus Fruit', 'P', 2, c => { const d = FRUIT[Math.min(7, c.T - (c.me.mem.lt || 0) - 1)]; return { dmg: d, sh: d >= 20 ? 2 : 1 }; }, { onUse: c => { c.me.mem.lt = c.T; } }),
});
// 56 Robin
def('robin', 'Robin', {
  winBonus: c => (basic(c.act) && c.me.mem.tome ? (c.me.mem.tome = 0, 5) : 0),
  onTurnEnd: c => { if (c.act.kind === 'skill') c.me.mem.tome = 1; },
  skill: SK('Nosferatu', 'CG', 2, 6, 0, { fx: c => drain(c.opp, 1, c.g), own: c => heal(c.me, 5, c.g) }),
});
// 57 Shulk: Monado Arts, a 3-turn Art. You can switch Arts early, but an Art you've used can't be picked again until it refreshes.
const ART = ['speed', 'shield', 'buster'], ARTN = { speed: 'Speed', shield: 'Shield', buster: 'Buster' };
const artOn = (p, T) => p.mem.art && (p.mem.artEnd || 0) >= T && (p.mem.artFrom || 0) <= T ? p.mem.art : null;
const artFree = (p, g, a) => (p.mem.used && p.mem.used[a] != null ? p.mem.used[a] : 0) < g.T;
const artAuto = (p, o, g) => { const free = ART.filter(a => artFree(p, g, a));
  const pick = p.hp < 35 ? 'shield' : p.meter < 2 ? 'speed' : p.hp >= o.hp ? 'buster' : 'speed';
  return free.includes(pick) ? pick : free[0]; };
def('shulk', 'Shulk', {
  initMem: () => ({ used: {} }),
  turnMeter: c => artOn(c.me, c.T) === 'speed' ? 1 : 0,
  winBonus: c => ({ buster: 4, shield: -2, speed: -2 })[artOn(c.me, c.T)] || 0,
  takeMod: c => ({ buster: 3, shield: -3, speed: 0 })[artOn(c.me, c.T)] || 0,
  skill: SK('Monado Arts', 'B', 2, 0, 0, {}, { can: (p, o, g) => ART.some(a => artFree(p, g, a)),
    onUse: c => { const m = c.me.mem; const want = m.artPick;
      const a = want && artFree(c.me, c.g, want) ? want : artAuto(c.me, c.opp, c.g);
      m.art = a; m.artFrom = c.T + 1; m.artEnd = c.T + 3; m.used = { ...(m.used || {}), [a]: c.T + 3 }; m.artPick = null;
      E.announce(c.g, c.me, `Shulk activates Monado ${ARTN[a]}!`); E.ustat(c.g, c.me, `Monado ${ARTN[a]} used`); } }),
});
// 58 Bowser Jr.
def('bjr', 'Bowser Jr.', {
  maxHp: () => 95, takeMod: () => -1,
  skill: SK('Mechakoopa', 'P', 2, 2, 0, { attach: { name: 'Mechakoopa', dmg: 16, left: 3 } }),
});
// 59 Duck Hunt
def('duckhunt', 'Duck Hunt', {
  punishBonus: () => 2,
  skill: SKP('Wild Gunman', 'P', 2, c => { const r = rnd(c, 3);
    if (r === 0) { E.announce(c.g, c.me, 'Red Scarf draws!'); return { dmg: 11, sh: 1, fx: dot(2, 2) }; }
    if (r === 1) { E.announce(c.g, c.me, 'Lanky Gunman draws!'); return { dmg: 20, sh: 2 }; }
    const n = 2 + rnd(c, 2); E.announce(c.g, c.me, `Black Coat fires ${n} shots!`); return { dmg: 7 * n, sh: 1 }; }),
});
// 60 Ryu
def('ryu', 'Ryu', {
  reduce: (c, d) => c.win && isG(c.oppAct) ? d - 3 : d,
  skill: SK('Shoryuken', 'A', 2, 17, 1, {}, { clashWin: true }),
});
// 60e Ken
def('ken', 'Ken', { winBonus: c => isA(c.act) && wonLast(c.me) ? 2 : 0, skill: SK('Tatsumaki Senpukyaku', 'A', 2, 20, 2) });
// 61 Cloud
def('cloud', 'Cloud', {
  onHit: (c, d) => { const m = c.me.mem; if (m.limit) return; m.acc = (m.acc || 0) + d; if (m.acc >= 20) { m.limit = 1; m.acc = 0; E.announce(c.g, c.me, 'Cloud\'s Limit is ready!'); } },
  costMod: p => p.mem.limit ? -99 : 0,
  skill: SKP('Cross Slash', 'A', 2, c => c.me.mem.limit ? { dmg: 26, sh: 2 } : { dmg: 13, sh: 1 }, { minCost: 0, onUse: c => { if (c.me.mem.limit) E.ustat(c.g, c.me, 'Limit Breaks'); c.me.mem.limit = 0; } }),
  potential: p => p.mem.limit ? 10 : (p.mem.acc || 0) * 0.3,
});
// 62 Corrin
def('corrin', 'Corrin', { winBonus: c => basic(c.act) && isG(c.act) ? 3 : 0, skill: SK('Counter Surge', 'C', 2, 16, 0) });
// 63 Bayonetta
def('bayo', 'Bayonetta', {
  winBonus: c => { const h = last(c.me); return h && h.res === 'win' && h.type === 'C' ? 3 : 0; },
  skill: SK('Witch Time', 'C', 2, 0, 0, { onUse: c => { selfDmg(c.me, 2, c.g, 'Witch Time'); charge(c.me, 9, c.g); }, own: c => { c.me.mem.wt = c.T + 1; c.me.mem.wtEnd = c.T + 2; E.announce(c.g, c.me, 'Witch Time! Bayonetta sees the next TWO moves first.'); } }),
});
// 64 Inkling
def('inkling', 'Inkling', {
  hitBonus: c => c.me.mem.ink || 0,
  onWin: c => { const b = c.me.mem.ink || 0; c.me.mem.ink = Math.min(3, b + 1 + (c.act.kind === 'skill' ? 2 : 0)); E.ustat(c.g, c.me, 'Ink applied', c.me.mem.ink - b); },
  onTurnEnd: c => { if (c.res !== 'win') c.me.mem.ink = Math.max(0, (c.me.mem.ink || 0) - 1); },
  skill: SK('Splat Bomb', 'P', 2, 16, 1, { fx: c => { c.me.mem.ink = 3; } }),
  potential: p => 1.5 * (p.mem.ink || 0),
});
// 65 Ridley
def('ridley', 'Ridley', { winBonus: c => isG(c.act) ? 4 : 0, vuln: c => isC(c.oppAct) ? 2 : 0, skill: SK('Space Pirate Rush', 'CG', 2, 16, 0) });
// 66 Simon
def('simon', 'Simon', { winBonus: c => basic(c.act) && isA(c.act) ? 2 : 0, skill: SK('Cross', 'P', 2, 11, 1, { own: sched('Cross', 11, 1, 2) }) });
// 66e Richter
def('richter', 'Richter', {
  winBonus: c => c.me.mem.hr === 1 ? (c.me.mem.hr = 2, 8) : 0,
  onTurnEnd: c => { if (c.me.hp > 0 && c.me.hp < 30 && !c.me.mem.hr) { c.me.mem.hr = 1; E.announce(c.g, c.me, 'Hunter\'s Resolve: Richter\'s next win deals +8.'); } },
  skill: SK('Holy Water', 'P', 2, 10, 1, { fx: dot(2, 2) }),
});
// 67 King K. Rool
def('krool', 'King K. Rool', {
  initMem: () => ({ belly: 20, broke: 0 }),
  reduce: (c, d) => { const m = c.me.mem; if (c.oppAct && c.oppAct.type === 'A' && m.belly > 0) { const r = Math.min(4, d, m.belly); m.belly -= r; if (m.belly === 0) { m.broke = c.T; E.announce(c.g, c.me, 'K. Rool\'s Belly Armor breaks!'); E.ustat(c.g, c.me, 'Belly Armor breaks'); } return d - r; } return d; },
  onTurnEnd: c => { const m = c.me.mem; if (m.belly === 0 && c.T - m.broke >= 5) m.belly = 20; },
  skill: SK('Gut Check', ['C', 'R'], 2, 13, 0, {}, { onUse: c => { c.me.mem.belly = 20; } }),
  potential: p => (p.mem.belly || 0) * 0.3,
});
// 68 Isabelle
def('isabelle', 'Isabelle', {
  onLose: c => { if (turnsDiv(c.T, 4)) { E.announce(c.g, c.me, 'Lloid Trap! The rocket hits ' + E.nameOf(c.opp) + '.'); selfDmg(c.opp, 5, c.g); } },
  skill: SK('Fishing Rod', 'CG', 2, 16, 0, { negates: ['P'] }),
});
// 69 Incineroar
def('incin', 'Incineroar', {
  onLose: c => { if (E.isGrabT(c.oppAct.type) && c.me.charge > 0) { c.me.charge = 0; E.emit(c.g, 'The Grab cancels Incineroar\'s power-up.'); } else if (c.oppAct.kind !== 'stun') charge(c.me, 3, c.g); },
  skill: SK('Revenge', 'C', 2, 6, 0, { fx: c => charge(c.me, 8, c.g) }),
});
// 70 Piranha Plant
def('plant', 'Piranha Plant', { onWin: c => { if (isG(c.act)) burn(c.g, c.opp, 1, 2, 'poison'); }, skill: SK('Poison Breath', 'P', 2, 12, 1, { fx: dot(2, 2, 'poison') }) });
// 71 Joker
const arsene = (p, T) => (p.mem.ars || 0) >= T;
const jGauge = (g, p, d) => { const m = p.mem; if (arsene(p, g.T + 1) || d <= 0) return; m.acc = (m.acc || 0) + d; if (m.acc >= 30) { m.acc = 0; m.ars = g.T + 4; E.announce(g, p, 'Joker summons Arsene for 4 turns!'); E.ustat(g, p, 'Arsene summons'); } };
def('joker', 'Joker', {
  onHit: (c, d) => jGauge(c.g, c.me, d),
  absorb: (c, d) => { if (c.me.mem.rg === c.T && d > 0) { E.emit(c.g, `Rebel's Guard absorbs ${d} damage.`); jGauge(c.g, c.me, d); return 0; } return d; },
  winBonus: c => arsene(c.me, c.T) ? 3 : 0,
  costMod: (p, o, g) => arsene(p, g.T) ? -1 : 0,
  skill: SKP("Rebel's Guard", 'C', 2, c => arsene(c.me, c.T) ? { dmg: 20, sh: 0 } : { dmg: 0, sh: 0 }, { onUse: c => { c.me.mem.rg = c.T; } }),
  potential: (p, g) => arsene(p, g.T + 1) ? 8 : (p.mem.acc || 0) * 0.2,
});
// 72 Hero: Command Selection rolls when you lock in and acts as the rolled command.
const HERO = [
  ['Sizz', 'P', 11, 1, c => ({})], ['Sizzle', 'P', 11, 1, c => ({ fx: dot(2, 2) })], ['Bang', 'P', 13, 1, c => ({})], ['Kaboom', 'P', 13, 1, c => ({ fx: dot(1, 2) })],
  ['Snooze', 'P', 2, 0, c => ({ fx: c2 => { c2.opp.stunT = c2.g.T + 1; E.emit(c2.g, `${E.nameOf(c2.opp)} falls asleep and can't act next turn.`); } })],
  ['Flame Slash', 'A', 13, 1, c => ({ fx: dot(2, 2) })], ['Kacrackle Slash', 'A', 13, 1, c => ({ fx: dot(2, 2, 'freeze') })],
  ['Metal Slash', 'A', 3, 1, c => ({ fx: c2 => { const o = c2.opp; if (o.f.id === 'hero' && o.mem.mf && o.mem.mf <= c2.g.T && o.mem.mt >= c2.g.T) { o.hp = 0; E.announce(c2.g, c2.me, 'Metal Slash! A critical hit on the metal Hero!'); } } })],
  ['Hatchet Man', 'A', 28, 3, c => ({ endlag: true })],
  ['Whack', 'A', 3, 1, c => ({ fx: c2 => { if (c2.opp.hp > 0 && c2.opp.hp < 20 && c2.g.rng() < 1 / 6) { c2.opp.hp = 0; E.announce(c2.g, c2.me, 'Whack! Instant KO!'); } } })],
  ['Thwack', 'A', 3, 1, c => ({ fx: c2 => { if (c2.opp.hp > 0 && c2.opp.hp < 20 && c2.g.rng() < 1 / 12) { c2.opp.hp = 0; E.announce(c2.g, c2.me, 'Thwack! Instant KO!'); } } })],
  ['Magic Burst', 'P', null, 0, c => { const n = c.me.meter + 2; return { dmg: 3 * n, sh: n >= 6 ? 2 : 1, onUse: c2 => { c2.me.meter = 0; } }; }],
  ['Psyche Up', 'B', 0, 0, c => ({ onUse: c2 => charge(c2.me, 10, c2.g) })],
  ['Oomph', 'B', 0, 0, c => ({ onUse: c2 => { c2.me.mem.oomph = c2.T + 3; } })],
  ['Acceleratle', 'B', 0, 0, c => ({ onUse: c2 => { c2.me.mem.accel = c2.T + 3; } })],
  ['Kaclang', 'B', 0, 0, c => ({ onUse: c2 => { c2.me.mem.mf = c2.T + 1; c2.me.mem.mt = c2.T + 1; c2.me.stunT = c2.T + 1; } })],
  ['Bounce', 'R', 2, 0, c => ({})],
  ['Heal', 'B', 0, 0, c => ({ onUse: c2 => heal(c2.me, 10, c2.g) })],
];
const KAMIKAZE = ['Kamikaze', 'A', 28, 3, c => ({ own: c2 => { E.announce(c2.g, c2.me, 'Kamikaze! Hero is KO\'d.'); c2.me.hp = 0; } })];
def('hero', 'Hero', {
  winBonus: c => Math.min(3, Math.floor((c.T - 1) / 5)) + ((c.me.mem.oomph || 0) >= c.T ? 3 : 0),
  turnMeter: c => (c.me.mem.accel || 0) >= c.T ? 1 : 0,
  skill: SKP('Command Selection', 'B', 2, c => {
    const r = c.g.rng(); const e = r < 0.05 ? KAMIKAZE : HERO[Math.min(17, Math.floor((r - 0.05) / 0.95 * 18))];
    const [name, ty, dmg, sh, mk] = e;
    E.announce(c.g, c.me, `Command Selection: ${name}!`); E.ustat(c.g, c.me, `${name} cast`);
    const x = mk(c);
    return { types: [ty], dmg: dmg == null ? 0 : dmg, sh, rolled: name, ...x };
  }),
});
// 73 Banjo & Kazooie
def('banjo', 'Banjo & Kazooie', {
  initMem: () => ({ feathers: 5, wins: 0 }),
  onWin: c => { c.me.mem.wins++; if (c.me.mem.wins % 5 === 0) heal(c.me, 10, c.g); },
  skill: SK('Wonderwing', 'A', 2, 20, 2, {}, { clashWin: true, can: p => (p.mem.feathers ?? 5) > 0, onUse: c => { c.me.mem.feathers = (c.me.mem.feathers ?? 5) - 1; } }),
});
// 74 Terry
def('terry', 'Terry', {
  costMod: p => p.hp < 40 ? -1 : 0,
  skill: SKP('Power Dunk', 'A', 2, c => c.me.hp < 40 ? { dmg: 28, sh: 3 } : { dmg: 20, sh: 2 }, { minCost: 1 }),
});
// 75 Byleth
def('byleth', 'Byleth', {
  onTurnEnd: c => {
    const m = c.me.mem; if (m.dp) return;
    if (m.dpArmed === undefined) {   // CPU: fires on a lethal or 10+ damage turn
      if (c.res !== 'lose' || c.me.dmgTurn <= 0 || !(c.me.dmgTurn >= 10 || c.me.hp <= 0)) return;
    } else if (!m.dpArmed) return;
    m.dp = 1;   // an armed Pulse is spent even if you won the turn
    const u = Math.min(10, Math.max(0, c.me.dmgTurn)); if (u > 0) c.me.hp += u;
    E.announce(c.g, c.me, u > 0 ? `Divine Pulse! Byleth undoes ${u} damage.` : 'Divine Pulse is spent with nothing to undo.'); E.ustat(c.g, c.me, 'Damage undone by Divine Pulse', u);
  },
  skill: SKP('Areadbhar', 'A', 2, c => { if (c.g.rng() < 1 / 6) { E.announce(c.g, c.me, 'Areadbhar strikes true! Critical hit!'); return { dmg: 24, sh: 2 }; } return { dmg: 16, sh: 1 }; }),
});
// 76 Min Min: Dragon -> Ram-Ram -> Megawatt
def('minmin', 'Min Min', {
  winBonus: c => { const h = last(c.me); return basic(c.act) && h && h.type === c.act.type ? 3 : 0; },
  skill: SKP('Punch', 'A', 2, c => { const a = c.me.mem.arm || 0;
    if (a === 0) return { dmg: 16, sh: 1, fx: dot(2, 2) };
    if (a === 1) return { dmg: 11, sh: 1, own: c2 => { if (c2.opp.hp > 0) E.hit(c2.g, c2.me, c2.opp, { base: 11, win: false, aAct: c2.act, dAct: c2.oppAct, what: 'Ram-Ram' }); } };
    return { dmg: 28, sh: 3, own: c2 => selfDmg(c2.me, 8, c2.g, 'Megawatt recoil') }; },
    { onUse: c => { c.me.mem.arm = ((c.me.mem.arm || 0) + 1) % 3; } }),
});
// 77 Steve: Mine upgrades tools Stone(+0) -> Iron(+3) -> Diamond(+6, 3 turns)
const TOOL = [0, 3, 6];
def('steve', 'Steve', {
  winBonus: c => TOOL[c.me.mem.tool || 0],
  onTurnEnd: c => { const m = c.me.mem; if ((m.tool || 0) === 2 && c.T >= (m.dEnd || 0)) { m.tool = 0; E.emit(c.g, 'Steve\'s Diamond tools break.'); } },
  skill: SK('Mine', 'B', 2, 0, 0, { onUse: c => { const m = c.me.mem; m.tool = Math.min(2, (m.tool || 0) + 1); if (m.tool === 2) m.dEnd = c.T + 3; E.announce(c.g, c.me, `Steve crafts ${['Stone', 'Iron', 'Diamond'][m.tool]} tools.`); E.ustat(c.g, c.me, 'Tool upgrades'); } }, { can: p => (p.mem.tool || 0) < 2 }),
  potential: p => 3 * (p.mem.tool || 0),
});
// 78 Sephiroth
const wing = c => c.opp.hp - c.me.hp >= 30;
def('seph', 'Sephiroth', {
  winBonus: c => wing(c) ? 3 : 0, turnMeter: c => wing(c) ? 1 : 0,
  skill: SK('Scintilla', 'C', 2, 20, 0, { negates: ['P'] }),
});
// 79 Pyra / Mythra
const isP = p => (p.mem.form || 'P') === 'P';
const NOVA = SK('Flame Nova', 'A', 2, 24, 2, { fx: dot(2, 2) });
const RAY = SK('Ray of Punishment', 'P', 2, 24, 2);
def('pyra', 'Pyra / Mythra', {
  onWin: c => { if (!isP(c.me)) gain(c.g, c.me, 1); },
  onTurnEnd: c => { if (c.act.kind === 'skill' && c.me.mem.swap) { c.me.mem.form = isP(c.me) ? 'M' : 'P'; E.announce(c.g, c.me, `Aegis Swap: ${isP(c.me) ? 'Pyra' : 'Mythra'} takes over.`); E.ustat(c.g, c.me, 'Aegis Swaps'); } c.me.mem.swap = false; },
  skill: p => isP(p) ? NOVA : RAY,
});
// 81 Kazuya
def('kazuya', 'Kazuya', {
  winBonus: c => c.me.hp < 35 ? 3 + (c.me.mem.rd ? 0 : (c.me.mem.rd = 1, E.announce(c.g, c.me, 'RAGE DRIVE! Kazuya\'s hit deals +8.'), 8)) : 0,
  skill: SKP("Heaven's Door", 'CG', 3, c => ({ dmg: c.me.hp < 35 ? 28 : 20, sh: 0 })),
});
// 82 Sora: Magic cycles Firaga -> Blizzaga -> Thundaga after each win
def('sora', 'Sora', {
  onLethal: c => { if (!c.me.mem.sc && c.me.hp + c.me.dmgTurn >= 20) { c.me.mem.sc = 1; c.me.hp = 1; E.announce(c.g, c.me, 'Second Chance! Sora hangs on with 1 HP.'); E.ustat(c.g, c.me, 'Second Chance saves'); } },
  onWin: c => { if (c.act.kind === 'skill') c.me.mem.spn = ((c.me.mem.spn || 0) + 1) % 3; },
  skill: SKP('Magic', 'P', 2, c => { const s = c.me.mem.spn || 0; E.ustat(c.g, c.me, `${['Firaga', 'Blizzaga', 'Thundaga'][s]} cast`);
    return { dmg: 13, sh: 1, fx: s === 0 ? dot(2, 2) : s === 1 ? dot(2, 2, 'freeze') : (c2 => setStatus(c2.g, c2.opp, 'paralyze', 1)) }; }),
});

// ---------- Final Smashes (proposal Nov 2026; numbers live in FSN) ----------
// Balance pass (Nov 2026): every Final Smash +3 damage, plus these per-fighter adjustments
const FS_BREAK = new Set(['link','dpit','rob','marth','lucina','ryu','bowser','krool','falcon','mac','mewtwo','jiggly','terry','banjo']);
const FSN = {_all: 3, mario: -2, link: -1, samus: -2, dsamus: 1, kirby: -2, fox: 2, falcon: 1, jiggly: 3, daisy: -2, bowser: -3, ics: -1, zelda: -2, doc: -2, falco: 1, marth: 6, lucina: 2, mewtwo: 5, wario: 4, snake: -2, ike: -1, lucas: -1, sonic: -2, olimar: 5, lucario: 3, tlink: 1, wolf: -2, villager: 2, rosa: -5, mac: 1, palutena: 4, pacman: 1, robin: 5, shulk: -3, ryu: -2, inkling: 5, ridley: 3, richter: -3, krool: -1, isabelle: -2, joker: -1, banjo: 4, byleth: -1, pyra: -3, kazuya: -4, peach: -1, sheik: -1, greninja: 1, corrin: 2, mk: 1, diddy: 1, ylink: 1, dpit: -1};
// FSN[id] adds to (or subtracts from) that fighter's Final Smash damage; FSN._all applies to everyone. Used for balancing.
const fsDef = (id, dmg, rider, extra = {}) => {
  const f = BY_ID_TMP[id];
  f.fs = { sh: FS_BREAK.has(id) ? 'B' : 4, dmg: c => Math.max(1, (typeof dmg === 'function' ? dmg(c) : dmg) + (FSN[id] || 0) + (FSN._all || 0)), rider, ...extra };
};
const BY_ID_TMP = Object.fromEntries(F.map(f => [f.id, f]));
const ko = (c, below) => { if (c.opp.hp > 0 && c.opp.hp < below) { E.announce(c.g, c.me, `Critical Hit! ${E.nameOf(c.opp)} is KO'd.`); c.opp.hp = 0; } };
fsDef('mario', 14, c => burn(c.g, c.opp, 3, 2));
fsDef('dk', 12, c => { st1(c, 'stagger'); st1(c, 'paralyze'); c.me.mem.gp = 3; });
fsDef('link', 19, null, { ignoreArmor: true });
fsDef('samus', 10, c => { burn(c.g, c.opp, 3, 3); c.me.mem.cs = 3; });
fsDef('dsamus', 10, c => { burn(c.g, c.opp, 2, 2); drain(c.opp, 2, c.g); c.me.mem.cs = 3; });
fsDef('yoshi', 16, c => setStatus(c.g, c.me, 'armor', 1, 4));
fsDef('kirby', 15, c => heal(c.me, 5, c.g));
fsDef('fox', 12, c => { st1(c, 'lock', 1, 'S'); charge(c.me, 3, c.g); });
fsDef('pikachu', 15, c => st1(c, 'paralyze', 2));
fsDef('luigi', 11, c => { const t = Math.min(2, c.opp.meter); drain(c.opp, 2, c.g); gain(c.g, c.me, t); });
fsDef('ness', 9, c => burn(c.g, c.opp, 2, 5));
fsDef('falcon', 16, c => { c.me.mem.st = 2; });
fsDef('jiggly', 14, c => st1(c, 'lock', 1, 'A'));
fsDef('peach', 10, c => { st1(c, 'stagger'); st1(c, 'paralyze'); heal(c.me, 5, c.g); });
fsDef('daisy', 10, c => heal(c.me, 9, c.g));
fsDef('bowser', 20);
fsDef('ics', 10, c => burn(c.g, c.opp, 3, 3, 'freeze'));
fsDef('sheik', 14, c => weaken(c.opp, 6, c.g));
fsDef('zelda', c => c.opp.hp < 40 ? 22 : 14);
fsDef('doc', 14, c => heal(c.me, 5, c.g));
fsDef('pichu', 19, c => { st1(c, 'paralyze'); selfDmg(c.me, 3, c.g, 'Volt Tackle recoil'); });
fsDef('falco', 14, c => { st1(c, 'stagger'); st1(c, 'paralyze'); });
fsDef('marth', 14, c => { ko(c, 20); c.me.mem.sb = 3; });
fsDef('lucina', 16, c => { ko(c, 15); c.me.mem.sb = 3; });
fsDef('ylink', 16, c => st1(c, 'stagger'));
fsDef('ganon', 16, c => { st1(c, 'stagger'); c.me.mem.unshakable = c.T + 2; });
fsDef('mewtwo', 12, c => { st1(c, 'stagger', 2); st1(c, 'paralyze'); });
fsDef('roy', 15, c => burn(c.g, c.opp, 4, 1));
fsDef('chrom', 15, c => { heal(c.me, 4, c.g); c.me.mem.fb = 3; });
fsDef('gnw', 12, c => { st1(c, 'lock', 1, 'G'); drain(c.opp, 1, c.g); });
fsDef('mk', 16, c => gain(c.g, c.me, 1), { ignoreArmor: true });
fsDef('pit', 15, c => weaken(c.opp, 5, c.g));
fsDef('dpit', 19, null, { ignoreArmor: true });
fsDef('zss', 12, c => { st1(c, 'paralyze'); st1(c, 'lock', 1, 'S'); });
fsDef('wario', 13, c => { c.me.mem.wman = c.T + 2; E.announce(c.g, c.me, 'Wario transforms into Wario-Man!'); });
fsDef('snake', 9, c => { burn(c.g, c.opp, 5, 2); if (c.opp.hp > 0 && !c.opp.attach) { c.opp.attach = { name: 'C4', dmg: 20, left: 4, by: c.g.p.indexOf(c.me), fresh: true }; E.announce(c.g, c.me, 'C4 sticks to ' + E.nameOf(c.opp) + '!'); } });
fsDef('ike', 14, c => { heal(c.me, 6, c.g); c.me.mem.er = Math.min(3, (c.me.mem.er || 0) + 2); });
fsDef('pt', 18);
fsDef('diddy', 15, c => gain(c.g, c.me, 1));
fsDef('lucas', 10, c => { burn(c.g, c.opp, 3, 2); heal(c.me, 3, c.g); });
fsDef('sonic', 12, c => setStatus(c.g, c.me, 'armor', 2, 4));
fsDef('dedede', 16, c => st1(c, 'stagger'));
fsDef('olimar', 12, c => { c.me.mem.pc = [0, 1, 2].map(() => PIKMIN[(Math.random() * 5) | 0]); });
fsDef('lucario', c => 10 + Math.min(10, Math.floor((c.me.maxHp - c.me.hp) / 10)));
fsDef('rob', 18, c => { c.me.mem.rc = 3; }, { ignoreArmor: true });
fsDef('tlink', 14, c => st1(c, 'lock', 1, 'S'));
fsDef('wolf', 13, c => { weaken(c.opp, 4, c.g); st1(c, 'stagger'); });
fsDef('villager', 13, c => setStatus(c.g, c.me, 'armor', 1, 6));
fsDef('megaman', 16, c => { weaken(c.opp, 4, c.g); c.me.mem.leaves = 4; });
fsDef('wft', 12, c => { heal(c.me, 4, c.g); charge(c.me, 4, c.g); });
fsDef('rosa', 12, c => { if (c.me.mem.luma < 10) { c.me.mem.luma = 10; E.announce(c.g, c.me, 'Luma is fully restored!'); } });
fsDef('mac', 16, c => { c.me.mem.ko = 2; });
fsDef('greninja', 16, c => st1(c, 'stagger'));
fsDef('palutena', 10, c => drain(c.opp, 3, c.g));
fsDef('pacman', 14, c => { c.me.mem.lt = c.T - 7; });
fsDef('robin', 12, c => { heal(c.me, 4, c.g); });
fsDef('shulk', 16, c => { c.me.mem.used = {}; charge(c.me, 4, c.g); });
fsDef('bjr', 10, c => { weaken(c.opp, 4, c.g); st1(c, 'lock', 1, 'A'); if (c.opp.hp > 0 && !c.opp.attach) { c.opp.attach = { name: 'Mechakoopa', dmg: 16, left: 3, by: c.g.p.indexOf(c.me), fresh: true }; E.announce(c.g, c.me, 'A Mechakoopa latches onto ' + E.nameOf(c.opp) + '!'); } });
fsDef('duckhunt', 18, null, { armorMult: 3 });
fsDef('ryu', 20);
fsDef('ken', 14, c => { st1(c, 'stagger'); st1(c, 'paralyze'); });
fsDef('cloud', 15, c => { c.me.mem.limit = 1; c.me.mem.acc = 0; });
fsDef('corrin', 12, c => { st1(c, 'lock', 1, 'A'); weaken(c.opp, 3, c.g); });
fsDef('bayo', 12, c => { st1(c, 'paralyze'); c.me.mem.wt = c.T + 1; c.me.mem.wtEnd = c.T + 2; });
fsDef('inkling', 12, c => { c.me.mem.ink = 3; });
fsDef('ridley', 14, c => drain(c.opp, 2, c.g));
fsDef('simon', 10, c => { burn(c.g, c.opp, 2, 3); st1(c, 'stagger'); });
fsDef('richter', 12, c => { burn(c.g, c.opp, 4, 1); heal(c.me, 3, c.g); });
fsDef('krool', 21, c => selfDmg(c.me, 3, c.g, 'Blast-o-Matic recoil'));
fsDef('isabelle', 14, c => heal(c.me, 5, c.g));
fsDef('incin', c => c.me.hp < c.opp.hp ? 20 : 14);
fsDef('plant', 12, c => { st1(c, 'lock', 1, 'G'); st1(c, 'stagger'); });
fsDef('joker', c => (c.me.mem.ars || 0) >= c.T ? 20 : 14, c => { if ((c.me.mem.ars || 0) >= c.T) c.me.mem.ars += 2; });
fsDef('hero', 18);
fsDef('banjo', 15, c => { c.me.mem.feathers = Math.min(5, (c.me.mem.feathers ?? 5) + 1); });
fsDef('terry', c => c.me.hp < 40 ? 21 : 15);
fsDef('byleth', 16, c => { if (c.me.mem.dp) { c.me.mem.dp = 0; E.announce(c.g, c.me, 'Divine Pulse is restored!'); } });
fsDef('minmin', 14, c => st1(c, 'lock', 1, 'S'));
fsDef('steve', 14, c => { c.me.mem.tool = Math.min(2, (c.me.mem.tool || 0) + 1); if (c.me.mem.tool === 2) c.me.mem.dEnd = c.T + 3; });
fsDef('seph', 13, c => {
  const opts = ['stagger', 'paralyze', 'lock', 'weaken'];
  const LBL = { stagger: 'Stagger', paralyze: 'Paralyze', weaken: 'Weaken 5' }, TY = { A: 'Attack', S: 'Shield', G: 'Grab' }, got = [];
  for (let k = 0; k < 2; k++) { const e = opts.splice(Math.floor(c.g.rng() * opts.length), 1)[0];
    if (e === 'lock') { const t = ['A', 'S', 'G'][Math.floor(c.g.rng() * 3)]; got.push(`Lock ${TY[t]}`); st1(c, 'lock', 1, t); }
    else { got.push(LBL[e]); if (e === 'weaken') weaken(c.opp, 5, c.g); else st1(c, e); } }
  E.announce(c.g, c.me, `Supernova: ${got.join(' + ')}!`);
});
fsDef('pyra', c => isP(c.me) ? 14 : 12, c => { if (isP(c.me)) burn(c.g, c.opp, 3, 2); else { st1(c, 'stagger'); gain(c.g, c.me, 2); } });
fsDef('kazuya', 16, c => heal(c.me, 4, c.g));
fsDef('sora', 14, c => drain(c.opp, 2, c.g));

const KITS = require('../data/kits.json');
for (const f of F) { const k = KITS.find(x => x.id === f.id); f.passiveName = k ? k.passive.name : 'Passive'; f.fsName = k ? k.finalSmash : 'Final Smash'; }
const BY_ID = Object.fromEntries(F.map(f => [f.id, f]));
module.exports = { FIGHTERS: F, BY_ID, N, FSN };
