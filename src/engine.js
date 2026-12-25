// SSBU VS! v5 core engine: four actions (Strike, Grab, Shield, Special), the action matchup chart from the rules sheet,
// a Shield meter with Parry and Shield Poke rolls. Every Special is one of the 7 action types.
'use strict';

const RULES = {
  SHIELD_MAX: 6,          // everyone's Shield meter
  SHIELD_MULT: 1.2,       // a Shield that beats a Strike punishes for 1.2x the Shielder's ATK
  COUNTER_MULT: 1.5,      // a Counter that beats a Strike deals 1.5x the Counter user's ATK
  REFLECT_MULT: 1.5,
  TETHER_MULT: 0.8,       // Tether Grabs deal 0.8x ATK (they beat almost everything)      // a Reflector that beats a Projectile sends it back for 1.5x its DMG
  SHIELD_REGEN: 1,        // Shield back per turn you don't Shield
  PARRY: 1 / 8,           // chance a Shielded Strike/Projectile is Parried (rolled first, never changes)
  // Shield Poke chance by Shield level going into the turn (rolled if there was no Parry): full (6) → never, 5 → 1/10, 4-3 → 1/8, 2-0 → 1/6
  POKE: [[6, 0], [5, 1 / 10], [3, 1 / 8], [0, 1 / 6]],
  STALE_WINDOW: 5,        // move staling: look at your last 5 picks...
  STALE_AT: 3,            // ...a move already picked 3+ times in them is stale next time...
  STALE_STEP: 0.15,       // ...and deals 15% less per pick from the 3rd (3 already: -15%, 4: -30%, 5: -45%)
  PROJ_CLOSE: 2,          // two Projectiles whose DMG are within this much of each other whiff
  VULN: 1.25,             // Turned Around / Egg: damage taken next turn
  WEAKEN: 1.15,           // Weakened (Blizzard without Nana): damage taken next turn
  TIPPER: 1 / 6,          // Marth: chance a Strike/Special win is a Tipper (his ATK becomes his tipperAtk for that hit)
  AURA_MIN: 0.66, AURA_STEP: 0.01347, AURA_MAX: 1.67,   // Lucario: damage multiplier by HP lost (0.66x at 100 HP, 1.67x at 25 HP)
  LUMA_HP: 15, LUMA_BACK: 3,  // Rosalina's Luma: HP, turns before a new one appears
  POWER_MAX: 10,          // Little Mac's Power Meter
  ARTS: { buster: { win: 4, weaken: 4 }, shield: { win: -4, loss: -4 }, speed: { win: -2 } },   // Shulk's Monado Arts
  ART_TURNS: 3, ART_COOLDOWN: 5,   // an Art lasts 3 turns and goes on a 5-turn cooldown (both counting the turn it's picked)
  CLOWN_CAR: 1 / 6,       // Bowser Jr.: chance a loss only deals half
  LIMIT_DEALT: 1.5, LIMIT_TAKEN: 2, LIMIT_TURNS: 3,   // Cloud's Limit gauge: % per point dealt / taken; drains 3 turns after filling
  INK_MAX: 5, INK_EMPTY: 2, INK_REFILL: 2, INK_STACK: 2, INK_TURNS: 2,   // Inkling's Ink Tank and Ink on the opponent
  POCKET_MULT: 1.2,       // Villager throws a pocketed Projectile back for 1.2x its DMG
  BUFF_MULT: 1.25,        // Wii Fit Trainer's Deep Breathing
  FLOAT_MULT: 0.85,       // Peach/Daisy Float: damage taken from Grabs
  NANA_AT: 0.25,          // Ice Climbers lose Nana at 25% HP
  MP_MAX: 100, MP_PER_DMG: 1, MP_TAKEN: 0.5,   // Hero's MP: spells cost MP; Strike restores 1.5 per point dealt
  BELLY_MAX: 15, BELLY_REFILL: 3,  // King K. Rool's Belly Armor
  REBEL_TURN: 10, REBEL_TAKEN: 1, REBEL_DEALT: 0.5, REBEL_GUARD: 2.5, ARSENE_DRAIN: 25, ARSENE_TAKEN: 1, ARSENE_MULT: 1.2,   // Joker's Rebellion Gauge and Arsène
  REVENGE_MULT: 1.8,       // Incineroar's Revenge Power Up
  OOMPH_MULT: 1.1, OOMPH_TURNS: 3, PSYCHE_MULT: 1.5, SIZE_ADD: 3, SIZE_TURNS: 2, INVINC_TURNS: 3,   // Hero's buffs and Hocus Pocus
  // Steve's Crafting: tools by material (durability, DMG multiplier); Mine Order loops after the last item
  MATS: { wood: { name: 'Wood', dur: 5, mult: 1 }, stone: { name: 'Stone', dur: 6, mult: 1.1 }, iron: { name: 'Iron', dur: 8, mult: 1.2 }, gold: { name: 'Gold', dur: 5, mult: 1, winClash: true }, diamond: { name: 'Diamond', dur: 8, mult: 1.35 } },
  MAT_RANK: ['diamond', 'iron', 'stone', 'gold', 'wood'],   // "best material" for Build
  NO_TOOL_MULT: 0.8, MINE_MAX: 10, MINE_MAX_FIST: 5, MINE_WEAR: 0.5, STRIKE_WEAR: 1, INV_MAX: 5,
  MINE_ORDER: 'wood stone iron wood iron stone iron wood stone wood stone iron gold wood iron iron iron wood stone diamond wood iron iron stone iron stone gold wood iron iron stone iron stone wood iron wood stone gold wood iron stone diamond stone wood stone iron wood iron wood iron gold wood iron iron wood iron iron stone gold iron stone diamond wood iron iron stone gold iron stone gold'.split(' '),
  GO_HP: 35,              // Terry's GO! Mode (also Sephiroth's Winged Form and Kazuya's Rage)
  WINGED_MULT: 1.2, WINGED_DEALT: 50, RAGE_GRAB: 2, RAGE_LOSSES: 5, FORESIGHT: 1 / 6,
  DRAGON_BONUS: 4, DRAGON_LOSSES: 3,   // Min Min's Powered-up Dragon
  TURN_LIMIT: 60,         // then more HP wins; equal HP goes to Sudden Death
  SD_LIMIT: 300,          // safety stop for Sudden Death
};
// S Strike · T Grab · U Shield · P Projectile (a Strike) · H Tether (a Grab) · C Counter (a Shield) · R Reflector (a Shield) · X can't act
const S = 'S', T = 'T', U = 'U', P = 'P', H = 'H', C = 'C', R = 'R', X = 'X';
const TYPE = { S: 'Strike', T: 'Grab', U: 'Shield', P: 'Projectile', H: 'Tether', C: 'Counter', R: 'Reflector', X: 'Stunned' };
const FAMILY = { S: S, P: S, T: T, H: T, U: U, C: U, R: U };
const CODE = { Strike: S, Grab: T, Shield: U, Projectile: P, Tether: H, Counter: C, Reflector: R };

// The rules sheet, read across (row = my action, column = theirs):
// W I win · L I lose · Z whiff (nothing lands) · K clash (Strike vs Strike: both take half; Reflector vs Grab/Tether: the Reflector deals its DMG)
// B I'm blocked by a Shield (nothing lands) · b I block it · ? Projectile rule (compare DMG)
const CHART = {
  S: { S: 'K', T: 'W', U: 'L', P: '?', H: 'W', C: 'L', R: 'W' },
  T: { S: 'L', T: 'Z', U: 'W', P: 'L', H: 'L', C: 'W', R: 'K' },
  U: { S: 'W', T: 'L', U: 'Z', P: 'b', H: 'L', C: 'Z', R: 'Z' },
  P: { S: '?', T: 'W', U: 'B', P: '?', H: 'L', C: 'W', R: 'L' },
  H: { S: 'L', T: 'W', U: 'W', P: 'W', H: 'Z', C: 'W', R: 'K' },
  C: { S: 'W', T: 'L', U: 'Z', P: 'L', H: 'L', C: 'Z', R: 'Z' },
  R: { S: 'L', T: 'K', U: 'Z', P: 'W', H: 'K', C: 'Z', R: 'Z' },
};

// ---------- RNG ----------
function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------- log ----------
function emit(g, text) { if (g.events) g.events.push(text); }
function announce(g, p, text) { if (!g.events) return; g.events.push('★ ' + text); (g.announce = g.announce || []).push({ side: g.p.indexOf(p), text }); }
const nameOf = p => p.name || p.f.name;
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
// stock icon name (public/images/stocks/<name>.webp): the active form if the fighter has forms (Pokémon Trainer's Pokémon, Pyra/Mythra), else the fighter
const stockName = p => (p.form && p.form.name ? p.form.name : p.f.name).toLowerCase();
function stat(g, p) { return g && g.stats ? g.stats[g.p.indexOf(p)] : null; }
function ustat(g, p, key, n = 1) { const st = stat(g, p); if (!st || !n) return; st.unique = st.unique || {}; st.unique[key] = (st.unique[key] || 0) + n; }

// ---------- players ----------
function makePlayer(f, skin, start = 0) {
  const sk = skin && (f.skins || []).find(x => x.id === skin) || null;
  const forms = f.forms || null, fi = forms ? Math.max(0, Math.min(forms.length - 1, start | 0)) : 0;
  if (forms) f = forms[fi];
  return { f, skin: sk ? sk.id : null, name: sk && sk.display ? sk.display : f.name, hp: f.hp, maxHp: f.hp,
    shield: RULES.SHIELD_MAX, maxShield: RULES.SHIELD_MAX, shieldStreak: 0, stunT: 0, stunWhy: '',
    charge: 0,          // Giant Punch / Charge Shot stage
    bomb: null,         // Remote Bomb: null (in hand), 'opp' (stuck on the opponent) or 'self' (thrown back)
    copied: null,       // Kirby: the Special he inhaled
    copyHits: 0,        // ...and how many times he has taken damage since
    vulnT: 0, vulnWhy: '', // Turned Around / Egg: takes extra damage on turn vulnT
    dots: [],           // damage over time: { name, n, left, src } (Burn, Flower)
    nana: !!f.nana,     // Ice Climbers: Nana still fighting
    roll: null,         // this turn's random Special result (Vegetable, Green Missile misfire)
    restReady: false,   // Jigglypuff: Sing becomes Rest while the opponent is asleep
    waft: 0,            // Wario: turns of Waft charge (Chomp becomes Waft when full)
    bombT: 0,           // turn a bomb was placed (Snake's C4 goes off on its own)
    luma: f.luma ? RULES.LUMA_HP : 0, lumaBack: 0,   // Rosalina & Luma
    leaves: 0,          // Mega Man's Leaf Shield
    pocket: null,       // Villager's pocketed Projectile
    buffFrom: 0, buffT: 0, // Wii Fit Trainer's damage buff
    power: 0,           // Little Mac's Power Meter
    dur: null, durBack: 0, // Special durability (Palutena's barrier, Robin's Nosferatu): uses left, turn it's back after wearing out
    levin: f.levin ? f.levin.max : 0, levinBack: 0,   // Robin's Levin Sword
    fruitSet: 0,        // Pac-Man: which Bonus Fruit set is on offer
    art: null, artCd: {}, // Shulk: active Monado Art { name, to }, and the turn each Art is ready again
    powered: false,     // Ryu / Ken: next Hadoken / Shoryuken is powered up
    limit: 0, limitFullT: 0, // Cloud's Limit gauge (0-100)
    surge: 0,           // Corrin: Counter Surge win streak
    ink: f.inkTank ? RULES.INK_MAX : 0, inkStacks: [],   // Inkling's Ink Tank; Ink stuck on this fighter (turn it wears off)
    forms, formI: fi, form: forms ? { name: f.formName } : null,   // Pokémon Trainer: the active Pokémon
    pikmin: f.pikminSys ? f.pikminSys.start.slice() : null, pluckI: f.pikminSys ? f.pikminSys.start.length : 0,   // Olimar: lead Pikmin first
    mp: f.mpSys ? RULES.MP_MAX : 0, menu: [],   // Hero: MP and this turn's 4 spells
    belly: f.belly ? RULES.BELLY_MAX : 0,       // King K. Rool's Belly Armor
    rebel: 0, arsene: false,                    // Joker's Rebellion Gauge and Arsène
    revenge: false,                             // Incineroar: next win is Powered Up
    oomphFrom: 0, oomphT: 0, psyche: false, bounceFrom: 0, bounceT: 0, size: null, invincFrom: 0, invincT: 0,   // Hero's buffs (Oomph, Psyche Up, Mega/Mini Mushroom, Invincible)
    oppFrac: 1,                                 // the opponent's HP share (Ridley's Space Pirate Rush)
    tool: f.craft ? 'wood' : null, toolDur: f.craft ? RULES.MATS.wood.dur : 0, inv: [], mineI: 0, minedT: 0, minedN: 0,   // Steve
    goMode: false,                              // Terry
    winged: false, wingedUsed: false, wingedDealt: 0,   // Sephiroth
    rage: false, rageUsed: false, rageLosses: 0,   // Kazuya
    arm: 0, dragonUp: false, dragonLosses: 0,   // Min Min
    failBoost: false,                           // Byleth's Failnaught
    recent: [], hist: [], dmgTurn: 0, healTurn: 0, hitTurn: false, mem: {} };
}
function clonePlayer(p) { return { ...p, inv: p.inv.slice(), menu: p.menu.slice(), size: p.size ? { ...p.size } : null, artCd: { ...p.artCd }, inkStacks: p.inkStacks.slice(), pikmin: p.pikmin ? p.pikmin.slice() : null, form: p.form ? { ...p.form } : null, dots: p.dots.map(d => ({ ...d })), recent: p.recent.map(r => ({ ...r })), hist: p.hist.slice(-4), mem: { ...p.mem }, dmgTurn: 0, healTurn: 0, hitTurn: false }; }
function newGame(fA, fB, seed, skins = [], starts = []) {
  const g = { T: 1, p: [makePlayer(fA, skins[0], starts[0]), makePlayer(fB, skins[1], starts[1])], rng: makeRng(seed), over: false, winner: null, sd: false, invisT: 0 };
  for (const p of g.p) if (p.f.mpSys) rollMenu(g, p);
  return g;
}
function cloneGame(g) { return { T: g.T, p: [clonePlayer(g.p[0]), clonePlayer(g.p[1])], rng: g.rng, over: g.over, winner: g.winner, sd: g.sd, invisT: g.invisT, sim: true }; }
// Hero's Command Selection: 4 spells by relative odds, no repeats, Bang/Kaboom and Sizz/Sizzle never together
function weighted(g, list) { const tot = list.reduce((a, x) => a + x.odds, 0); let r = g.rng() * tot; for (const x of list) if ((r -= x.odds) < 0) return x; return list[list.length - 1]; }
function rollMenu(g, p) {
  const all = p.f.sp.spells, out = [];
  while (out.length < 4) { const pool = all.filter(x => !out.includes(x.id) && !out.includes(x.excl)); if (!pool.length) break; out.push(weighted(g, pool).id); }
  p.menu = out;
}
const spellCost = (p, v) => v.mp === 'all' ? p.mp : v.mp || 0;
const canCast = (p, v) => v.mp === 'all' ? p.mp > 0 : p.mp >= (v.mp || 0);

// ---------- statuses ----------
const dizzy = (g, p) => p.stunT >= g.T;
function stun(g, p, why) {
  if (dizzy(g, p)) { emit(g, `${nameOf(p)} is already dizzy: ${why} has no extra effect.`); return false; }
  p.stunT = g.T + 1; p.stunWhy = why;
  emit(g, `${nameOf(p)} can't act next turn (${why}).`);
  return true;
}
function breakShield(g, p) {
  if (dizzy(g, p)) return;
  p.shield = 0;
  announce(g, p, `SHIELD BREAK! ${nameOf(p)} is dizzy!`);
  stun(g, p, 'Shield break'); ustat(g, p, 'Shield breaks');
}
function shieldDmg(g, p, n, why) {
  if (n <= 0) return;
  if (dizzy(g, p)) { emit(g, `${nameOf(p)} is already shield broken: ${why || 'the hit'} does nothing to the Shield.`); return; }
  const b = p.shield; p.shield = Math.max(0, p.shield - n);
  emit(g, `${nameOf(p)}'s Shield takes ${b - p.shield} extra damage${why ? ` (${why})` : ''}: ${p.shield}/${p.maxShield}.`);
  if (p.shield <= 0) { p.mem.breakAfter = false; breakShield(g, p); }
}
function shieldCost(p) { return 1 + p.shieldStreak; }
function pokeChance(level) { for (const [min, c] of RULES.POKE) if (level >= min) return c; return RULES.POKE[RULES.POKE.length - 1][1]; }
// move staling: the last STALE_WINDOW picks (Strike / Grab / Shield / Special) are remembered
// each Special that can change into another (Sing → Rest, Kirby's copies) stales on its own
const moveKey = (a, p) => a.kind === 'sp' ? 'sp:' + (p ? ((specOf(p).menuSys || specOf(p).ownStale) && a.v ? chosenSp(p, a).id : (p.copied || p.f.sp).ladder ? (p.copied || p.f.sp).id : specOf(p).id) : '') : a.kind === 'basic' ? a.type : null;
function staleCount(p, key) { return key ? p.recent.filter(r => r.k === key).length : 0; }
// how much a move deals if picked now: stale only if it's ALREADY in STALE_AT of the last STALE_WINDOW picks (3 → -15%, 4 → -30%, 5 → -45%)
function staleMult(p, key) { const n = staleCount(p, key); return n >= RULES.STALE_AT ? Math.max(0, 1 - RULES.STALE_STEP * (n - RULES.STALE_AT + 1)) : 1; }
function addDot(g, p, src, name, n, turns) {
  const d = p.dots.find(x => x.name === name);
  if (d) { d.left = turns; d.n = n; d.src = src; } else p.dots.push({ name, n, left: turns, src });
  emit(g, `${nameOf(p)} has ${name}: ${n} damage a turn for ${turns} turns.`);
}
function heal(g, p, n, why) {
  const d = Math.max(0, Math.min(p.maxHp - p.hp, Math.round(n))); p.hp += d; p.healTurn += d;
  if (g.stats) g.stats[g.p.indexOf(p)].healed += d;
  emit(g, `${nameOf(p)} heals ${d}${why ? ` (${why})` : ''}.`); return d;
}
function makeVuln(g, p, why, mult = RULES.VULN, add = 0, from = g.T + 1, turns = 1) {
  p.vulnFrom = from; p.vulnT = from + turns - 1; p.vulnWhy = why; p.vulnMult = mult; p.vulnAdd = add;
  const when = from === g.T ? (turns > 1 ? 'this turn and next turn' : 'this turn') : (turns > 1 ? `for the next ${turns} turns` : 'next turn');
  emit(g, `${nameOf(p)} is ${why}: takes ${add ? `${add} more` : `${Math.round((mult - 1) * 100)}% more`} damage ${when}.`);
}

// uses left on a Special with durability (starts full)
const durLeft = (p, sp) => p.dur === null || p.durFor !== sp.id ? sp.durability : p.dur;
// a Special's pickable versions (Diddy's two; Pac-Man's 4 fruits, alternating sets every turn)
const variantsOf = (p, sp) => sp.menuSys ? p.menu.map(id => sp.spellById[id]) : sp.fruitSets ? sp.fruitSets[p.fruitSet % sp.fruitSets.length] : sp.variants || [];
// the Special actually picked: a variant / spell, or the Special itself
const chosenSp = (p, a) => { const sp = specOf(p); return a.v && variantsOf(p, sp).length ? variantsOf(p, sp)[a.v - 1] : sp; };
// Lucario's Aura: 0.67x at full HP, rising with every point of HP lost, up to 1.67x
const auraMult = p => Math.min(RULES.AURA_MAX, RULES.AURA_MIN + RULES.AURA_STEP * Math.max(0, p.maxHp - p.hp));
const atkOf = p => p.f.atk * (p.f.aura ? auraMult(p) : 1);
// ---------- Specials ----------
// a fighter's current Special: Kirby's is whatever he has inhaled, otherwise his Inhale
function specOf(p) { const sp = p.copied || p.f.sp; if (sp.pocketSys && p.pocket) return p.pocket;
  if (sp.arms) return sp.arms[p.arm % sp.arms.length];   // Min Min: the current ARM's Punch
  return sp.alt && (sp.altWhen ? sp.altWhen(p) : p.restReady) ? sp.alt : sp; }
// the Special's DMG right now (charge stages)
function spDmg(p, sp = specOf(p)) { if (p.roll && p.roll.sp === sp) return p.roll.dmg;
  if (sp.pikminThrow) return p.pikmin && p.pikmin.length ? (sp.pikminDmg[p.pikmin[0]] || sp.dmg) : 0;
  if (sp.leafThrow) return sp.dmg + 2 * p.leaves;
  if (sp.pirateRush) return Math.round(12 + (1 - p.oppFrac) * 8);
  if (sp.mpBurst) return Math.round(sp.mpBurst * p.mp);
  if (sp.failnaught && p.failBoost) return sp.dmg + 4;
  if (sp.dragon && p.dragonUp) return sp.dmg + RULES.DRAGON_BONUS;
  if (sp.poweredBonus && p.powered) return sp.dmg + sp.poweredBonus; return sp.stages ? sp.stages[Math.min(p.charge, sp.stages.length - 1)] : sp.dmg || 0; }
const maxed = (p, sp) => !!(sp.stages && p.charge >= sp.stages.length - 1);
function spReady(g, p) {
  const sp = specOf(p);
  if (g.sd) return 'Sudden Death';
  if (sp.bomb && p.bomb) return 'Bomb already out';
  if (sp.pikminThrow && !(p.pikmin && p.pikmin.length)) return 'No Pikmin';
  if (sp.needsLuma && p.luma <= 0) return 'No Luma';
  if (sp.buff && p.buffT >= g.T) return 'Still buffed';
  if (sp.durability && durLeft(p, sp) <= 0) return sp.noRecharge ? 'Used up' : 'Recharging';
  return null;
}
// what an action actually is this turn: its type (Strike...Reflector) and how much it hits for
function actOf(p, a) {
  if (a.kind === 'stun') return { type: X, pow: 0, name: p.stunWhy || 'Stunned' };
  if (a.kind === 'sp') { let sp = chosenSp(p, a); if (sp.hocus && p.roll && p.roll.sp === sp && p.roll.spell) sp = p.roll.spell; return { type: sp.type, pow: spDmg(p, sp) * (sp.aura ? auraMult(p) : 1), sp, name: sp.name }; }
  if (p.f.pikminSys && a.type !== U) {
    // Olimar: weaker without Pikmin; a Purple lead doubles his Strike, a Blue lead doubles his Grab; with any Pikmin his Grab is a Tether
    const lead = p.pikmin && p.pikmin[0], P = p.f.pikminSys;
    if (a.type === S) return { type: S, pow: p.f.atk * (!lead ? P.without : lead === 'purple' ? 2 : 1), name: lead ? P.strike : P.strikeNone };
    if (!lead) return { type: T, pow: p.f.atk * P.without, name: P.grabNone };
    return { type: H, pow: p.f.atk * RULES.TETHER_MULT * (lead === 'blue' ? 2 : 1), name: lead === 'blue' ? P.grabBlue : P.grab };
  }
  if (a.type === U) return { type: U, pow: atkOf(p), name: 'Shield' };
  const inkLess = p.f.inkTank && p.ink <= 0 ? RULES.INK_EMPTY : 0;
  if (a.type === S && inkLess) return { type: S, pow: atkOf(p) - inkLess, name: p.f.strike };
  if (a.type === S) { if (p.f.levin) { const lv = p.levin > 0; return { type: S, pow: atkOf(p) + (lv ? p.f.levin.plus : -p.f.levin.minus), name: lv ? p.f.levin.name : p.f.levin.bronze }; }
    if (p.arsene) return { type: S, pow: atkOf(p) * RULES.ARSENE_MULT, name: p.f.arseneStrike };
    if (p.f.craft) return p.tool ? { type: S, pow: atkOf(p) * RULES.MATS[p.tool].mult, name: `${RULES.MATS[p.tool].name} ${p.f.strike}` } : { type: S, pow: atkOf(p) * RULES.NO_TOOL_MULT, name: p.f.strikeNoTool };
    return { type: S, pow: atkOf(p), name: (p.f.strikes && p.f.strikes[p.skin]) || p.f.strike }; }
  const mult = p.f.grabMult || 1;
  if (p.f.rage && p.rage) return { type: p.f.grab.type, pow: Math.round(atkOf(p) * mult) * RULES.RAGE_GRAB, name: p.f.rageGrab };   // Kazuya's Heaven's Door
  return { type: p.f.grab.type, pow: Math.round(atkOf(p) * mult) - inkLess, name: p.f.grab.name, pockets: !!p.f.grabPockets };
}

// ---------- actions ----------
// { kind: 'basic', type: S|T|U } · { kind: 'sp', type } · { kind: 'stun', type: 'X' }; det: true also detonates the Remote Bomb
function legalActions(g, i) {
  const p = g.p[i];
  if (p.stunT === g.T) return [{ kind: 'stun', type: X }];
  const acts = [S, T, U].map(t => ({ kind: 'basic', type: t }));
  if (g.invisT === g.T) return acts;   // Invisible: the action is picked at random from these three
  const sp = specOf(p);
  if (!sp.bonus && !spReady(g, p)) { if (!sp.fruitSets && !sp.menuSys && !sp.noBase) acts.push({ kind: 'sp', type: sp.type }); variantsOf(p, sp).forEach((v, k) => { if (!sp.menuSys || canCast(p, v)) acts.push({ kind: 'sp', type: v.type, v: k + 1 }); }); }
  // Snake's C4 is a bonus action picked together with a regular action: Plant it, then Detonate it
  if (sp.bonus && !p.bomb && !g.sd) for (const a of acts.slice()) acts.push({ ...a, plant: true });
  if (p.bomb && !g.sd) for (const a of acts.slice()) if (!a.plant) acts.push({ ...a, det: true });
  // Shulk: a Monado Art can be picked together with any action (one at a time, each on its own cooldown)
  if (p.f.arts && !g.sd) for (const a of acts.slice()) for (const art of Object.keys(RULES.ARTS)) if ((p.artCd[art] || 0) <= g.T) acts.push({ ...a, art });
  // Pokémon Trainer: Switch is picked together with an action and happens after the turn
  if ((p.forms || p.f.armSys) && !g.sd) for (const a of acts.slice()) acts.push({ ...a, swap: true });   // Min Min: Switch ARM works the same way
  return acts;
}
function sameAct(a, b) { return a.kind === b.kind && a.type === b.type && !!a.det === !!b.det && !!a.plant === !!b.plant && !!a.swap === !!b.swap && (a.v || 0) === (b.v || 0) && (a.art || null) === (b.art || null); }
const actName = (p, a) => actOf(p, a).name;

// ---------- damage ----------
function hit(g, att, def, n, label, opts) {
  let d = Math.max(0, Math.round(n)); const parts = [];
  if (att && att.winged && att !== def && !(opts && opts.dot) && d > 0) { const b = d; d = Math.round(d * RULES.WINGED_MULT); parts.push(`+${d - b} Winged Form`); }
  if (opts && opts.loss && def.invincT >= g.T && def.invincFrom <= g.T && d > 0) { parts.push(`-${d} Invincible`); d = 0; def.invincT = 0; emit(g, `${nameOf(def)} is Invincible: the hit does nothing (used up).`); }
  if (opts && opts.loss && def.artNow === 'shield' && d > 0) { const b = d; d = Math.max(0, d - 4); parts.push(`-${b - d} Monado Shield`); }
  if (opts && opts.loss && def.f.clownCar && d > 0 && g.rng() < RULES.CLOWN_CAR) { const b = d; d = Math.round(d / 2); parts.push(`-${b - d} Clown Car`); }
  if (att !== def && !(opts && opts.dot) && d > 0) { const n = def.inkStacks.filter(t => t >= g.T).length; if (n) { d += RULES.INK_STACK * n; parts.push(`+${RULES.INK_STACK * n} Ink`); } }
  if (opts && opts.loss && def.mem.halfLoss && d > 0) { const b = d; d = Math.round(d / 2); parts.push(`-${b - d} ${def.mem.halfLoss}`); }
  if (opts && opts.loss && def.leaves > 0 && d > 0) { const b = d; d = Math.max(0, d - def.leaves); parts.push(`-${b - d} Leaf Shield`); }
  if (opts && opts.loss && def.luma > 0 && !def.mem.noSplit && d > 0) {
    const l = Math.min(def.luma, Math.floor(d / 2)); def.luma -= l; d -= l; parts.push(`Luma takes ${l}`);
    if (def.luma <= 0) { def.lumaBack = g.T + RULES.LUMA_BACK + 1; announce(g, def, `Luma is KO'd! A new one comes in ${RULES.LUMA_BACK} turns.`); }
  }
  if (opts && opts.grab && def.f.float && d > 0) { const b = d; d = Math.round(d * RULES.FLOAT_MULT); if (b - d) parts.push(`-${b - d} ${def.f.ability.name}`); }
  if (def.vulnT >= g.T && (def.vulnFrom || 0) <= g.T && d > 0) { const b = d; d = Math.round(d * (def.vulnMult || RULES.VULN)) + (def.vulnAdd || 0); parts.push(`+${d - b} ${def.vulnWhy}`); }
  // King K. Rool's Belly Armor: while it's up (he Strikes, or Gut Check loses to a Projectile) it takes half of each hit
  if (def.mem.bellyOn && def.belly > 0 && att !== def && !(opts && opts.dot) && d > 0) { const a = Math.min(def.belly, Math.round(d / 2)); def.belly -= a; d -= a; parts.push(`Belly Armor takes ${a}`); if (def.belly <= 0) def.mem.bellyBreak = true; }
  def.hp -= d; def.dmgTurn += d; if (d > 0) def.hitTurn = true;
  if (att && att.winged && att !== def) att.wingedDealt += d;
  // Cloud's Limit fills on damage dealt and taken
  for (const [q, per] of [[att, RULES.LIMIT_DEALT], [def, RULES.LIMIT_TAKEN]]) if (q.f.limit && d > 0 && att !== def && q.limit < 100) { q.limit = Math.min(100, q.limit + per * d); if (q.limit >= 100) { q.limitFullT = g.T; announce(g, q, 'Limit Break! Limit Cross Slash is ready!'); } }
  // Joker's Rebellion fills on damage taken; while Arsène is out it drains instead
  if (att.f.rebel && !att.arsene && d > 0 && att !== def) att.rebel = Math.min(100, att.rebel + RULES.REBEL_DEALT * d);   // ...and half as much on damage dealt
  if (def.f.rebel && d > 0 && att !== def) def.rebel = def.arsene ? Math.max(0, def.rebel - RULES.ARSENE_TAKEN * d) : Math.min(100, def.rebel + RULES.REBEL_TAKEN * d);
  let mpGain = 0; if (def.f.mpSys && d > 0 && att !== def && def.mp < RULES.MP_MAX) { const b = def.mp; def.mp = Math.min(RULES.MP_MAX, def.mp + Math.round(RULES.MP_TAKEN * d)); mpGain = def.mp - b; }   // Hero gains 1 MP per point taken
  if (d > 0 && def.copied && !(opts && opts.dot)) def.copyHits++;   // damage over time doesn't wear down Kirby's copy
  if (att !== def && !(opts && opts.dot) && g.dealtX) g.dealtX[g.p.indexOf(att)] += d;
  if (g.stats) {
    const a = stat(g, att), b = stat(g, def);
    if (att !== def) { a.dealt += d; b.hitTaken += d; if (d > a.biggest) { a.biggest = d; a.biggestWith = label; a.biggestTurn = g.T; } }
    else b.otherTaken += d;
  }
  emit(g, att === def ? `${nameOf(def)} takes ${d} from their own ${label}${parts.length ? ` (${parts.join(' ')})` : ''}.`
    : `${nameOf(att)}'s ${label} deals ${d} to ${nameOf(def)}${parts.length ? ` (${Math.round(n)} base ${parts.join(' ')})` : ''}.`);
  if (mpGain) emit(g, `${nameOf(def)} gains ${mpGain} MP from the hit (${def.mp}).`);
  return d;
}
// what a winning action deals
// a multi-hit Projectile (Falco's Blaster) only has its first shot sent back
const firstShot = d => d.sp && d.sp.hitList ? d.sp.hitList[0] * d.pow / d.sp.dmg : d.sp && d.sp.hits ? d.pow / d.sp.hits : d.pow;
function winDmg(A, B) {
  if (B.sp && B.sp.returnable && B.type === P && (A.type === S || (A.type === P && Math.abs(A.pow - B.pow) <= RULES.PROJ_CLOSE))) return B.pow;   // the Gordo is sent back: Dedede takes the Gordo's DMG
  if (A.sp && A.sp.beatsProj && B.type === P) return firstShot(B) * (A.sp.reflectMult || RULES.REFLECT_MULT) * A.k;
  if (A.sp && A.sp.winDmg !== undefined) return A.sp.winDmg;
  if (A.sp && A.sp.breakOnly && B.type === U) return 0;   // Hatchet Man only breaks the Shield
  if (A.sp && A.sp.multiClash && B.type === P) return A.pow * A.k * (A.sp.hits - 2) / A.sp.hits;   // Chroma Dust's last 2 hits
  if ((A.pockets || (A.sp && A.sp.absorbs)) && B.type === P) return 0;   // only a pocketed Projectile does no damage
  if (A.type === U) return atkOf(A.p) * RULES.SHIELD_MULT * A.k;
  const karn = A.sp && A.sp.karn ? A.sp.karn : 1;   // Tetrakarn / Makarakarn: 1.2x
  if (A.type === C) return (atkOf(A.p) * RULES.COUNTER_MULT + (A.sp && A.sp.surge ? 2 * A.p.surge : 0)) * A.k * karn;
  if (A.type === R) return B.type === P ? firstShot(B) * RULES.REFLECT_MULT * A.k * karn : A.pow * A.k;
  return A.pow * A.k;
}

// ---------- resolve one turn ----------
function relate(A, B) {
  // Kamikazee can't be defended against (two at once: both go down)
  const unb = d => d.sp && d.sp.unblockable;
  if (unb(A) && unb(B)) return 'Z'; if (unb(A)) return 'W'; if (unb(B)) return 'L';
  if (A.type === X && B.type === X) return 'Z';
  if (B.type === X) return 'W';
  if (A.type === X) return 'L';
  // moves that always beat / lose to / whiff on a type (Hatchet Man beats Shield and loses to Grabs; Fishing Rod whiffs on Shield)
  const has = (d, k, t) => d.sp && d.sp[k] && d.sp[k].includes(t);
  if (has(A, 'beatsVs', B.type) || has(B, 'losesVs', A.type)) return 'W';
  if (has(B, 'beatsVs', A.type) || has(A, 'losesVs', B.type)) return 'L';
  if (has(A, 'whiffVs', B.type) || has(B, 'whiffVs', A.type)) return 'Z';
  // "doesn't lose to Strike" (Cape, Reflector): that matchup whiffs instead
  if (A.sp && A.sp.safeVs && A.sp.safeVs.includes(B.type) && CHART[A.type][B.type] === 'L') return 'Z';
  if (B.sp && B.sp.safeVs && B.sp.safeVs.includes(A.type) && CHART[B.type][A.type] === 'L') return 'Z';
  // Inhale eats Projectiles: no one wins (whiff), Kirby heals afterwards
  if ((A.sp && A.sp.eats && B.type === P) || (B.sp && B.sp.eats && A.type === P)) return 'Z';
  // Shulk's Speed Art: his Strikes win clashes and beat Projectiles
  const fast = d => d.type === S && d.p && d.p.artNow === 'speed';
  if (fast(A) && !fast(B) && (B.type === S || B.type === P)) return 'W';
  if (fast(B) && !fast(A) && (A.type === S || A.type === P)) return 'L';
  // Villager's Grab catches Projectiles (pockets them)
  if (A.pockets && B.type === P) return 'W';
  if (B.pockets && A.type === P) return 'L';
  // Upperdash / Electroshock Arm: a Strike that beats Projectiles and sends them back
  if (A.sp && A.sp.beatsProj && B.type === P) return 'W';
  if (B.sp && B.sp.beatsProj && A.type === P) return 'L';
  // Spin Dash beats weaker Projectiles; a Gordo loses to (and is sent back by) a stronger Strike
  if (A.sp && A.sp.beatsWeakProj && B.type === P && B.pow < A.pow) return 'W';
  if (B.sp && B.sp.beatsWeakProj && A.type === P && A.pow < B.pow) return 'L';
  const sentBack = (G, O) => G.sp && G.sp.returnable && G.type === P && ((O.type === S && O.pow >= (G.sp.returnAt || G.pow + 1)) || (O.type === P && !(O.sp && O.sp.returnable) && Math.abs(O.pow - G.pow) <= RULES.PROJ_CLOSE));
  if (sentBack(A, B)) return 'L';
  if (sentBack(B, A)) return 'W';
  // Warlock Punch wins any clash with another Strike; Falcon Punch loses any
  if (A.type === S && B.type === S) {
    const tw = d => (!d.sp && d.p.f.craft && d.p.tool && RULES.MATS[d.p.tool].winClash) || d.p.winged, tl = d => !d.sp && d.p.f.craft && !d.p.tool;   // Steve: Gold tool / no tool
    const wa = (A.sp && (A.sp.winClash || A.sp.cleanClash)) || tw(A), wb = (B.sp && (B.sp.winClash || B.sp.cleanClash)) || tw(B); if (wa && !wb) return 'W'; if (wb && !wa) return 'L';
    const la = (A.sp && A.sp.loseClash) || tl(A), lb = (B.sp && B.sp.loseClash) || tl(B); if (la && !lb) return 'L'; if (lb && !la) return 'W';
  }
  // Flying Slam wins what would be a whiff against a Grab
  if (A.sp && A.sp.winsVs && A.sp.winsVs.includes(B.type) && CHART[A.type][B.type] === 'Z' && !(B.sp && B.sp.winsVs && B.sp.winsVs.includes(A.type))) return 'W';
  if (B.sp && B.sp.winsVs && B.sp.winsVs.includes(A.type) && CHART[B.type][A.type] === 'Z' && !(A.sp && A.sp.winsVs && A.sp.winsVs.includes(B.type))) return 'L';
  // Kazuya's Heaven's Door beats regular Grabs instead of whiffing
  const rg = d => !d.sp && d.p.rage && d.type === T;
  if (rg(A) && B.type === T && !rg(B)) return 'W'; if (rg(B) && A.type === T && !rg(A)) return 'L';
  // Chroma Dust: its first 2 hits cancel another Projectile and the last 2 land
  const mc = d => d.sp && d.sp.multiClash && d.type === P;
  if (mc(A) && B.type === P && !mc(B)) return 'W'; if (mc(B) && A.type === P && !mc(A)) return 'L';
  // Ptooie clashes with Strikes (both take full damage)
  if ((A.sp && A.sp.clashStrike && A.type === P && B.type === S) || (B.sp && B.sp.clashStrike && B.type === P && A.type === S)) return 'K';
  const r = CHART[A.type][B.type];
  if (r !== '?') return r;
  if (A.type === P && B.type === S) return A.pow > B.pow ? 'W' : 'Z';
  if (A.type === S && B.type === P) return B.pow > A.pow ? 'L' : 'Z';
  // Projectile vs Projectile: close DMG whiffs, otherwise the bigger one wins
  if (Math.abs(A.pow - B.pow) <= RULES.PROJ_CLOSE) return 'Z';
  return A.pow > B.pow ? 'W' : 'L';
}

// Invisible (Hocus Pocus): this turn both sides get a random Strike, Grab or Shield (done once; the server calls it first for the reveal)
function invisActs(g, acts) {
  return acts.map(a => { if (g.invisT !== g.T || a.kind === 'stun' || a.rand) return { ...a }; return { kind: 'basic', type: [S, T, U][Math.floor(g.rng() * 3)], rand: true }; });
}
// Hero's Bounce effect: for 2 turns after Bounce, a Projectile that beats him is reflected back (1.5x) instead of hitting him
function bounceBack(g, W, L) {
  if (W.type !== P || !(L.p.bounceT >= g.T && L.p.bounceFrom <= g.T)) return false;
  announce(g, L.p, `Bounce! ${W.name} is reflected back!`);
  hit(g, L.p, W.p, firstShot(W) * RULES.REFLECT_MULT * W.k, `reflected ${W.name}`); return true;
}
// ---------- Steve: Mine and Build happen right away during the turn, before actions lock in ----------
function wearTool(g, p, n) {
  if (!p.tool) return; p.toolDur = Math.max(0, Math.round((p.toolDur - n) * 10) / 10);
  if (p.toolDur <= 0) { announce(g, p, `${nameOf(p)}'s ${RULES.MATS[p.tool].name} Pick-Axe breaks!`); p.tool = null; }
}
// 10 mines a turn with a tool, 5 with bare hands (mines already made with a tool that broke still count)
const mineCap = p => p.tool ? RULES.MINE_MAX : RULES.MINE_MAX_FIST;
function canCraft(g, i) { const p = g.p[i]; return p.f.craft && !g.over && !g.sd && p.stunT !== g.T && p.hp > 0; }
function mine(g, i) {
  const p = g.p[i]; if (!canCraft(g, i)) return { err: "Steve can't mine right now." };
  if (p.minedT !== g.T) { p.minedT = g.T; p.minedN = 0; }
  const cap = mineCap(p); if (p.minedN >= cap) return { err: `Already mined ${p.minedN} time${p.minedN === 1 ? '' : 's'} this turn (the limit is ${cap}${p.tool ? '' : ' with bare hands'}).` };
  const item = RULES.MINE_ORDER[p.mineI % RULES.MINE_ORDER.length]; p.mineI++; p.minedN++;
  p.inv.push(item); let dropped = null; if (p.inv.length > RULES.INV_MAX) dropped = p.inv.shift();
  const had = p.tool; wearTool(g, p, RULES.MINE_WEAR);
  return { msg: `Mined ${RULES.MATS[item].name}!${dropped ? ` (dropped the oldest: ${RULES.MATS[dropped].name})` : ''}${had && !p.tool ? ` Your ${RULES.MATS[had].name} Pick-Axe broke.` : ''}`, item, left: Math.max(0, mineCap(p) - p.minedN) };
}
function build(g, i) {
  const p = g.p[i]; if (!canCraft(g, i)) return { err: "Steve can't build right now." };
  if (!p.inv.length) return { err: 'Nothing to build with: mine first.' };
  const best = RULES.MAT_RANK.find(m => p.inv.includes(m)); p.inv.splice(p.inv.lastIndexOf(best), 1);
  p.tool = best; p.toolDur = RULES.MATS[best].dur;
  return { msg: `Built ${/^[AEIOU]/.test(RULES.MATS[best].name) ? 'an' : 'a'} ${RULES.MATS[best].name} Pick-Axe (${p.toolDur} durability).`, item: best };
}
function resolve(g, acts) {
  const Tn = g.T, PL = g.p;
  acts = invisActs(g, acts);
  for (let i = 0; i < 2; i++) PL[i].oppFrac = Math.max(0, PL[1 - i].hp) / PL[1 - i].maxHp;
  for (const p of PL) { p.dmgTurn = 0; p.healTurn = 0; p.hitTurn = false; p.shielding = false; }
  // ---- Shield meter ----
  for (let i = 0; i < 2; i++) {
    const p = PL[i], a = acts[i];
    if (a.kind === 'basic' && a.type === U) {
      const c = shieldCost(p); p.shieldStreak++; p.shielding = true; p.mem.shieldIn = p.shield;
      p.shield -= c; emit(g, `${nameOf(p)} Shields (${c} Shield, ${Math.max(0, p.shield)}/${p.maxShield} left).`);
      if (p.shield <= 0) { p.shield = 0; p.mem.breakAfter = true; }
    } else p.shieldStreak = 0;
  }
  // Shulk picks a Monado Art: it lasts this turn and the next 2, and that Art goes on cooldown
  for (let i = 0; i < 2; i++) { const p = PL[i], art = acts[i].art; if (art && p.f.arts) { p.art = { name: art, to: Tn + RULES.ART_TURNS - 1 }; p.artCd[art] = Tn + RULES.ART_COOLDOWN; announce(g, p, `Monado ${art.charAt(0).toUpperCase() + art.slice(1)}!`); ustat(g, p, 'Monado Arts'); } }
  for (const p of PL) p.artNow = p.art && p.art.to >= Tn ? p.art.name : null;
  // Snake plants the C4 on the opponent before the exchange plays out
  for (let i = 0; i < 2; i++) { const p = PL[i]; if (acts[i].plant && !p.bomb) { p.bomb = 'opp'; p.bombT = Tn; announce(g, p, `${nameOf(p)} plants C4 on ${nameOf(PL[1 - i])}!`); ustat(g, p, 'C4 planted'); } }
  // random Specials roll before the exchange (Vegetable, Green Missile misfire, Judge)
  for (let i = 0; i < 2; i++) { const p = PL[i]; p.roll = null; if (acts[i].kind === 'sp') { const sp = chosenSp(p, acts[i]); if (sp.roll) p.roll = { sp, ...sp.roll(g, p) }; } }
  // move staling: k is this pick's damage multiplier (matchups still compare the full DMG); Ice Climbers without Nana deal half
  const D = [0, 1].map(i => ({ ...actOf(PL[i], acts[i]), p: PL[i], o: PL[1 - i], a: acts[i], i, k: staleMult(PL[i], moveKey(acts[i], PL[i])) * (PL[i].f.nana && !PL[i].nana ? 0.5 : 1) * (PL[i].buffT >= Tn && PL[i].buffFrom <= Tn ? RULES.BUFF_MULT : 1) }));
  for (const d of D) if (d.p.roll && d.p.roll.text) emit(g, d.p.roll.text);
  // Hero pays the picked spell's MP (Magic Burst, even from Hocus Pocus, uses it all)
  for (const d of D) if (d.p.f.mpSys && d.a.kind === 'sp') { const pick = chosenSp(d.p, d.a), cost = d.sp && d.sp.mpBurst ? d.p.mp : spellCost(d.p, pick); d.p.mp = Math.max(0, d.p.mp - cost); emit(g, `${nameOf(d.p)} spends ${cost} MP (${d.p.mp} left).`); }
  // King K. Rool's Belly Armor is up when he Strikes, or when Gut Check loses to a Projectile
  for (const d of D) if (d.p.f.belly) d.p.mem.bellyOn = (d.a.kind === 'basic' && d.type === S) || !!(d.sp && d.sp.gutCheck && D[1 - d.i].type === P);
  const RANK = { W: 3, K: 2, Z: 1, B: 1, b: 1, L: 0 };
  for (const d of D) if (d.sp && d.sp.dual) {
    // the barrier's Reflector side loses to Grabs and Tethers (no chip), so against those it's a loss either way: Counter
    const o = D[1 - d.i], asC = relate({ ...d, type: C }, o), asR = FAMILY[o.type] === T ? 'L' : relate({ ...d, type: R }, o);
    d.type = RANK[asR] > RANK[asC] ? R : C; d.p.mem.role = TYPE[d.type];
    if (d.sp.roleNames) { d.name = d.sp.roleNames[TYPE[d.type]]; d.p.mem.roleName = d.name; }
    emit(g, `${d.sp.name} acts as a ${TYPE[d.type]}${d.sp.roleNames ? ` (${d.name})` : ''}.`);
  }
  for (const d of D) if (d.sp && d.sp.onPick) d.sp.onPick({ g, me: d.p, opp: d.o });
  // Inkling: Strike and Grab use Ink (empty: -2 DMG, already counted), Shield refills 2
  for (const d of D) if (d.p.f.inkTank && d.a.kind === 'basic') {
    if (d.type === U) { const b = d.p.ink; d.p.ink = Math.min(RULES.INK_MAX, d.p.ink + RULES.INK_REFILL); if (d.p.ink > b) emit(g, `${nameOf(d.p)} refills Ink (${d.p.ink}/${RULES.INK_MAX}).`); }
    else if (d.p.ink > 0) d.p.ink--; else emit(g, `${nameOf(d.p)} is out of Ink: ${d.name} does 2 less.`);
  }
  for (const d of D) if (d.p.f.nana && d.a.kind !== 'stun') emit(g, d.p.nana ? `Popo and Nana both attack (2 hits of half).` : `Popo attacks alone (half damage).`);
  for (const d of D) if (staleMult(d.p, moveKey(d.a, d.p)) < 1) { emit(g, `${d.name} is stale (already ${staleCount(d.p, moveKey(d.a, d.p))} of the last ${RULES.STALE_WINDOW} picks): ${Math.round((1 - staleMult(d.p, moveKey(d.a, d.p))) * 100)}% less damage.`); ustat(g, d.p, 'Stale moves used'); }
  for (let i = 0; i < 2; i++) { const k = moveKey(acts[i], PL[i]); if (k) { PL[i].recent.push({ k, t: D[i].type }); if (PL[i].recent.length > RULES.STALE_WINDOW) PL[i].recent.shift(); } }
  for (const d of D) if (d.sp) { emit(g, `${nameOf(d.p)} uses ${d.sp.name} (${TYPE[d.sp.type]}${d.pow ? `, ${d.pow} DMG` : ''}).`); ustat(g, d.p, `${d.sp.name} used`); }
  let r = relate(D[0], D[1]), winner = -1, kind = 'whiff', note = '';
  g.dealtX = [0, 0];                // exchange damage dealt by each side (recoil)
  const conn = [false, false];      // did this side's Special land (deal damage)?
  const returned = [false, false];  // was this side's Projectile sent back at them (Parry / Reflector)?
  // ---- Shield vs Strike / Projectile: Parry first, then Shield Poke ----
  const pierce = d => d.sp && d.sp.unblockable;   // Kamikazee: no Parry or Shield Poke roll (Hatchet Man still gets both)
  const shieldI = [0, 1].find(i => D[i].a.kind === 'basic' && D[i].type === U && (D[1 - i].type === S || D[1 - i].type === P) && !pierce(D[1 - i]));
  let parried = false, poked = false, bounced = false;
  if (shieldI !== undefined) {
    const sh = D[shieldI], at = D[1 - shieldI];
    const pc = pokeChance(sh.p.mem.shieldIn ?? sh.p.shield);
    // a stale Strike/Projectile is easier to read: its stale % is added to the Parry chance
    const stalePct = 1 - staleMult(at.p, moveKey(at.a, at.p)), parryC = RULES.PARRY + stalePct;
    if (stalePct > 0) emit(g, `${at.name} is predictable: ${Math.round(parryC * 1000) / 10}% Parry chance.`);
    if (g.rng() < parryC) parried = true;
    else if (!sh.p.f.noPoke && g.rng() < pc) poked = true;
    else if (sh.p.f.noPoke && g.rng() < pc) emit(g, `${sh.p.f.ability.name}: ${nameOf(sh.p)}'s Shield can't be poked!`);
    if (parried) {
      announce(g, sh.p, `PARRY! ${nameOf(sh.p)} parries ${at.name}!`); ustat(g, sh.p, 'Parries');
      winner = shieldI; kind = 'parry';
      if (at.type === P) { hit(g, sh.p, at.p, firstShot(at) * at.k, `parried ${at.name}`, { loss: true }); returned[1 - shieldI] = true; if (at.sp && at.sp.hits) emit(g, 'Only the first shot comes back; the second never fires.'); }
      else { hit(g, sh.p, at.p, winDmg(sh, at), 'Shield punish', { loss: true }); stun(g, at.p, 'Parried'); }
    } else if (poked) {
      announce(g, at.p, `SHIELD POKE! ${at.name} gets through!`); ustat(g, at.p, 'Shield Pokes');
      winner = 1 - shieldI; kind = 'poke';
      if (bounceBack(g, at, sh)) returned[1 - shieldI] = true;
      else { hit(g, at.p, sh.p, at.pow * at.k, at.name, { loss: true }); if (at.sp) conn[1 - shieldI] = true; }
    }
  }
  if (!parried && !poked) {
    if (r === 'W') winner = 0; else if (r === 'L') winner = 1;
    if (winner >= 0) {
      const W = D[winner], L = D[1 - winner];
      kind = 'win';
      emit(g, `${W.name} beats ${L.name}: ${nameOf(W.p)} wins the exchange.`);
      // a fully charged Strike that loses to a Shield takes no damage from it
      const immune = W.type === U && L.sp && L.sp.maxNoPunish && maxed(L.p, L.sp);
      if (immune) emit(g, `Full-charge ${L.name}: ${nameOf(L.p)} takes no punish from the Shield.`);
      else if (bounceBack(g, W, L)) bounced = true;
      else if (winDmg(W, L) > 0) {
        let dm = winDmg(W, L);
        // Marth's Tipper: a Strike or Special win can hit for 1.25x
        if (W.p.f.tipper && (W.a.kind === 'sp' || (W.a.kind === 'basic' && W.type === S)) && g.rng() < RULES.TIPPER) { dm *= W.p.f.tipper / W.p.f.atk; announce(g, W.p, `TIPPER! (${W.p.f.tipper} ATK)`); ustat(g, W.p, 'Tippers'); }
        // Monado Arts change win damage (Buster +4, Shield -4, Speed -2)
        if (W.p.artNow) { const m = RULES.ARTS[W.p.artNow].win || 0; if (m) { dm = Math.max(0, dm + m); emit(g, `Monado ${W.p.artNow}: ${m > 0 ? '+' : ''}${m} damage.`); } }
        // Incineroar's Revenge Power Up (not on the Revenge win itself); Hero's Oomph, Psyche Up, Mega / Mini Mushroom
        if (W.p.revenge && !(W.sp && W.sp.revengeSet)) { dm *= RULES.REVENGE_MULT; W.p.revenge = false; announce(g, W.p, `Revenge! ${RULES.REVENGE_MULT}x damage!`); }
        if (W.p.oomphT >= Tn && W.p.oomphFrom <= Tn) { dm *= RULES.OOMPH_MULT; emit(g, `Oomph: ${RULES.OOMPH_MULT}x damage.`); }
        if (W.p.psyche && FAMILY[W.type] === S) { dm *= RULES.PSYCHE_MULT; W.p.psyche = false; announce(g, W.p, `Psyche Up: ${RULES.PSYCHE_MULT}x damage!`); }
        if (W.p.size && W.p.size.from <= Tn && W.p.size.to >= Tn) { dm = Math.max(0, dm + W.p.size.add); emit(g, `${W.p.size.name}: ${W.p.size.add > 0 ? '+' : ''}${W.p.size.add} damage.`); }
        // Vision: 1 in 3 wins read the future for 1.2x
        if (W.sp && W.sp.crit && g.rng() < W.sp.crit.chance) { dm *= W.sp.crit.mult; announce(g, W.p, `${W.sp.crit.name}!`); }
        const label = W.type === U && W.a.kind === 'basic' ? 'Shield punish' : W.name;
        const rh = W.p.roll && W.p.roll.sp === W.sp ? W.p.roll.hits : 0;
        if (rh > 1) for (let h = 0; h < rh; h++) hit(g, W.p, L.p, dm / rh, `${label} (shot ${h + 1})`, { loss: true });
        else if (W.sp && W.sp.hitList && W.type === P) W.sp.hitList.forEach((n, h) => hit(g, W.p, L.p, dm * n / W.sp.dmg, `${label} (hit ${h + 1})`, { loss: true }));
        else if (W.sp && W.sp.multiClash && L.type === P) for (let h = 2; h < W.sp.hits; h++) hit(g, W.p, L.p, dm / (W.sp.hits - 2), `${label} (hit ${h + 1})`, { loss: true });   // Chroma Dust: hits 1-2 cancelled the Projectile
        else if (W.sp && W.sp.hits > 1 && W.type === P) for (let h = 0; h < W.sp.hits; h++) hit(g, W.p, L.p, dm / W.sp.hits, `${label} (hit ${h + 1})`, { loss: true });
        else hit(g, W.p, L.p, dm, label, { grab: FAMILY[W.type] === T, loss: !(W.sp && W.sp.unblockable) });
      }
      if (W.p.artNow === 'buster' && L.p.hp > 0) makeVuln(g, L.p, 'Weakened', 1, RULES.ARTS.buster.weaken);
      // Duck Hunt's Short Gunman fires two shots: handled by hits on the roll
      // Inkling: Strike and Grab wins splatter Ink on the opponent
      if (W.p.f.inkTank && W.a.kind === 'basic' && (W.type === S || FAMILY[W.type] === T)) { L.p.inkStacks.push(Tn + RULES.INK_TURNS); L.p.inkColor = W.p.skin === 'boy' ? 'blue' : 'orange'; emit(g, `${nameOf(L.p)} is inked (+${RULES.INK_STACK} damage taken for ${RULES.INK_TURNS} turns).`); }
      // Villager pockets a Projectile (with his Grab or Pocket)
      if ((W.pockets || (W.sp && W.sp.absorbs)) && L.type === P) {
        W.p.pocket = { id: 'pocketthrow', name: `Pocket: ${L.name}`, type: P, dmg: Math.round(L.pow * RULES.POCKET_MULT), pocketThrow: true, from: L.name, safeVs: [], chipVs: [], winsVs: [], text: `Throws the pocketed ${L.name} (${Math.round(L.pow * RULES.POCKET_MULT)} DMG).`,
          onUse: c => { emit(c.g, `${nameOf(c.me)} empties the Pocket.`); c.me.pocket = null; } };
        announce(g, W.p, `${nameOf(W.p)} pockets ${L.name}!`); ustat(g, W.p, 'Projectiles pocketed');
      }
      // Warlock Punch wins the clash but still takes the other Strike's full damage
      if (W.sp && W.sp.winClash && L.type === S) { emit(g, `${W.name} powers through ${L.name}, but ${nameOf(W.p)} takes the full hit.`); hit(g, L.p, W.p, L.pow * L.k, L.name); }
      if (W.sp && !bounced) conn[winner] = true;
      if (bounced) returned[winner] = true;
      const gordoBack = L.sp && L.sp.returnable && L.type === P && (W.type === S || (W.type === P && Math.abs(W.pow - L.pow) <= RULES.PROJ_CLOSE));
      if (((W.type === R && !(W.sp && W.sp.absorbs)) || (W.sp && W.sp.beatsProj) || gordoBack) && L.type === P) returned[1 - winner] = true;   // absorbing (Pocket) doesn't send it back
      if (gordoBack) emit(g, `${W.name} sends the ${L.name.replace(/ Throw$/, '')} back at ${nameOf(L.p)}!`);
      // a Reflector that loses to a Strike still chips the Striker for its own DMG (Cape still turns them around)
      if (L.sp && L.sp.chipVs && L.sp.chipVs.includes(W.type) && L.pow > 0) { hit(g, L.p, W.p, L.pow * L.k, L.name); conn[L.i] = true; }
    } else if (r === 'K') {
      kind = 'clash';
      if (D.some(d => d.sp && d.sp.clashStrike && d.type === P)) {
        emit(g, `${D[0].name} vs ${D[1].name}: CLASH! Both take full damage.`);
        for (const [x, y] of [[D[0], D[1]], [D[1], D[0]]]) hit(g, x.p, y.p, x.pow * x.k, x.name);
        for (const d of D) if (d.sp) conn[d.i] = true;
      } else if (D[0].type === S && D[1].type === S) {
        const tg = D.filter(d => d.p.f.toughGuy);
        if (tg.length === 1) {
          // Tough Guy: Bowser wins Strike clashes, takes the half but deals full
          const B = tg[0], O = D[1 - B.i]; winner = B.i; kind = 'win';
          emit(g, `Strike vs Strike: ${B.p.f.ability.name}! ${nameOf(B.p)} powers through.`);
          hit(g, O.p, B.p, O.pow * O.k / 2, 'clash'); hit(g, B.p, O.p, B.pow * B.k, B.name);
          if (B.sp) conn[B.i] = true;
        } else {
          emit(g, 'Strike vs Strike: CLASH!');
          for (const [x, y] of [[D[0], D[1]], [D[1], D[0]]]) { if (y.sp && y.sp.noClashDmg) emit(g, `${y.name} takes no damage in the clash.`); else hit(g, x.p, y.p, x.pow * x.k / 2, 'clash'); }
        }
      } else {
        const Rf = D.find(d => d.type === R), Gb = D.find(d => d !== Rf);
        emit(g, `${Rf.name} vs ${Gb.name}: CLASH!`);
        hit(g, Rf.p, Gb.p, Rf.pow * Rf.k, Rf.name); if (Rf.sp) conn[Rf.i] = true;
      }
    } else if (r === 'B' || r === 'b') {
      kind = 'block'; const sh = D[r === 'b' ? 0 : 1], at = D[r === 'b' ? 1 : 0];
      emit(g, `${nameOf(sh.p)} blocks ${at.name}: no damage.`); note = 'block';
    } else {
      // Luma Shot in a Projectile clash: Luma takes half the other Projectile's DMG
      for (const d of D) if (d.sp && d.sp.needsLuma && D[1 - d.i].type === P && d.p.luma > 0) {
        const n = Math.min(d.p.luma, Math.round(D[1 - d.i].pow / 2)); d.p.luma -= n; emit(g, `Luma takes ${n} from the clash (${d.p.luma}/${RULES.LUMA_HP}).`);
        if (d.p.luma <= 0) { d.p.lumaBack = g.T + RULES.LUMA_BACK + 1; announce(g, d.p, `Luma is KO'd! A new one comes in ${RULES.LUMA_BACK} turns.`); }
      }
      const eater = D.find(d => d.sp && d.sp.eats && D[1 - d.i].type === P);
      if (eater) {
        const pr = D[1 - eater.i], n = Math.min(eater.p.maxHp - eater.p.hp, Math.round(pr.pow * eater.sp.eats));
        announce(g, eater.p, `${nameOf(eater.p)} eats ${pr.name}!`);
        eater.p.hp += n; eater.p.healTurn += n; ustat(g, eater.p, 'Projectiles eaten');
        if (g.stats) g.stats[eater.i].healed += n;
        emit(g, `${eater.name} swallows ${pr.name}: whiff, ${nameOf(eater.p)} heals ${n} (${Math.round(eater.sp.eats * 100)}% of ${pr.pow}).`);
        kind = 'eat';
      } else emit(g, `${D[0].name} vs ${D[1].name}: nothing lands.`);
    }
  }
  // fully charged Strikes/Projectiles chip extra Shield when they hit a Shield (not on a Parry or a Shield Poke)
  if (shieldI !== undefined && !parried && !poked) {
    const at = D[1 - shieldI];
    if (at.sp && at.sp.maxShieldDmg && maxed(at.p, at.sp)) shieldDmg(g, D[shieldI].p, at.sp.maxShieldDmg, `full-charge ${at.name}`);
    if (at.sp && at.sp.shieldDmg) shieldDmg(g, D[shieldI].p, at.sp.shieldDmg + (at.sp.failnaught && at.p.failBoost ? 2 : 0) + (at.p.roll && at.p.roll.sp === at.sp && at.p.roll.sweet ? 2 : 0), at.name);
    if (!at.sp && at.type === S && at.p.f.strikeShieldDmg) shieldDmg(g, D[shieldI].p, at.p.f.strikeShieldDmg, at.name);
    if (at.p.oomphT >= Tn && at.p.oomphFrom <= Tn) shieldDmg(g, D[shieldI].p, 1, 'Oomph');
    if (at.p.psyche) shieldDmg(g, D[shieldI].p, 1, 'Psyche Up');
    // Shieldbreaker: Shield damage by charge stage; full charge breaks the Shield outright
    if (at.sp && at.sp.stageShield) { const v = at.sp.stageShield[Math.min(at.p.charge, at.sp.stageShield.length - 1)];
      if (v >= 99) { if (!dizzy(g, D[shieldI].p)) { announce(g, at.p, `${at.name} shatters the Shield!`); D[shieldI].p.mem.breakAfter = false; breakShield(g, D[shieldI].p); } }
      else shieldDmg(g, D[shieldI].p, v, `${at.name} stage ${at.p.charge}`); }
    if (at.p.roll && at.p.roll.breaks && at.p.roll.sp === at.sp && !dizzy(g, D[shieldI].p)) { announce(g, at.p, `${at.p.roll.name} shatters the Shield!`); D[shieldI].p.mem.breakAfter = false; breakShield(g, D[shieldI].p); }
  }
  // ---- Special effects ----
  for (const d of D) {
    if (!d.sp) continue;
    const o = D[1 - d.i], won = winner === d.i, c = { g, me: d.p, opp: d.o, won, lost: winner === 1 - d.i, landed: conn[d.i], returned: returned[d.i], kind, pow: d.pow * d.k, name: d.name, oppType: o.type, oppPow: o.pow * o.k, oppName: o.name };
    if (d.sp.onUse) d.sp.onUse(c);
    if (d.sp.onLand && conn[d.i]) d.sp.onLand(c);
    if (d.sp.onWin && won) d.sp.onWin(c);
    if (d.sp.stages) { if (d.p.charge) emit(g, `${nameOf(d.p)}'s ${d.sp.name} charge is used up.`); d.p.charge = 0; d.p.mem.usedCharge = true; }
  }
  // charge stages: exchange wins charge Giant Punch (any win) / Charge Shot (Strike wins only); not on the turn it's used
  for (let i = 0; i < 2; i++) {
    const p = PL[i], sp = specOf(p);
    if (winner === i && sp.stages && !p.mem.usedCharge && p.charge < sp.stages.length - 1 && (!sp.chargeOn || sp.chargeOn.includes(D[i].type))) {
      p.charge++; emit(g, `${sp.name} charges: stage ${p.charge}/${sp.stages.length - 1} (${spDmg(p, sp)} DMG).`);
      if (p.charge === sp.stages.length - 1) announce(g, p, `${sp.name} is fully charged!`);
    }
    p.mem.usedCharge = false;
  }
  // Remote Bomb: whoever loses the exchange ends up holding it
  for (let i = 0; i < 2; i++) {
    const p = PL[i];
    if (!p.bomb || winner < 0) continue;
    const holder = p.bomb === 'opp' ? 1 - i : i, loser = 1 - winner;
    const bn = (p.f.sp.bombName || 'Remote Bomb');
    if (holder !== loser) { p.bomb = loser === i ? 'self' : 'opp'; emit(g, loser === i ? `The ${bn} ends up back on ${nameOf(p)}!` : `The ${bn} ends up on ${nameOf(PL[1 - i])}!`); }
  }
  // Detonate: after the exchange, the bomb blows up on whoever holds it
  for (let i = 0; i < 2; i++) {
    const p = PL[i];
    if (!p.bomb) continue;
    const sp = p.f.sp.bomb ? p.f.sp : specOf(p), auto = sp.autoT && Tn - p.bombT + 1 >= sp.autoT;
    if (!acts[i].det && !auto) continue;
    const tgt = p.bomb === 'opp' ? PL[1 - i] : p, bname = sp.bombName || 'bomb';
    announce(g, p, `${auto && !acts[i].det ? `The ${bname} goes off on its own! ` : 'DETONATE! '}${tgt === p ? `${nameOf(p)} blows himself up!` : `The ${bname} goes off on ${nameOf(tgt)}!`}`);
    hit(g, p, tgt, sp.blast || 12, sp.bombName || sp.name); ustat(g, p, tgt === p ? 'Bombs blown up on self' : 'Bombs detonated on the opponent');
    p.bomb = null;
  }
  // Kirby loses his copied Special after taking damage 3 times
  for (const p of PL) if (p.copied && p.copyHits >= (p.f.sp.copyHits || 3)) {
    emit(g, `${nameOf(p)} has taken ${p.copyHits} hits and loses ${p.copied.name}: back to ${p.f.sp.name}.`);
    if (p.copied.bomb && p.bomb) { emit(g, 'His Remote Bomb fizzles out.'); p.bomb = null; }
    if (p.copied.stages) p.charge = 0;
    if (p.copied.pikminThrow) p.pikmin = null;   // Kirby's Pikmin leave with the copy
    p.copied = null; p.copyHits = 0; p.copiedFrom = null;
  }
  // Little Mac's Power Meter: +2 on a win, +1 on a loss or clash that hurt him; losing while it's full empties it
  for (let i = 0; i < 2; i++) {
    const p = PL[i]; if (!p.f.powerMeter) continue;
    if (p.mem.usedKO) { p.mem.usedKO = false; continue; }
    if (p.power >= RULES.POWER_MAX && winner === 1 - i && FAMILY[D[1 - i].type] === T) { p.power = 0; announce(g, p, `Caught by a Grab! ${nameOf(p)}'s Power Meter empties!`); continue; }
    const before = p.power;
    if (winner === i) p.power += 2; else if (winner === 1 - i || (kind === 'clash' && p.dmgTurn > 0)) p.power += 1;
    p.power = Math.min(RULES.POWER_MAX, p.power);
    if (before < RULES.POWER_MAX && p.power >= RULES.POWER_MAX) announce(g, p, 'Power Meter full: KO Uppercut ready!');
  }
  // Special durability (Palutena's barrier, Robin's Nosferatu) and Robin's Levin Sword wear down with use
  for (let i = 0; i < 2; i++) {
    const p = PL[i], d = D[i];
    if (d.sp && d.sp.durability) { const left = durLeft(p, d.sp) - 1; p.dur = left; p.durFor = d.sp.id; emit(g, `${d.sp.name}: ${left} use${left === 1 ? '' : 's'} left.`); if (left <= 0) { if (d.sp.noRecharge) { p.durBack = Infinity; announce(g, p, `${d.sp.name} is used up for the match.`); } else { p.durBack = Tn + 2; announce(g, p, `${d.sp.name} is worn out: back in 1 turn.`); } } }
    if (p.f.levin && acts[i].kind === 'basic' && acts[i].type === S && p.levin > 0) { p.levin--; if (p.levin <= 0) { p.levinBack = Tn + 2; announce(g, p, `The Levin Sword is out: Bronze Sword next turn.`); } }
    p.mem.halfLoss = null;
  }
  // Bayonetta's Bullet Arts: every Strike adds 2 hits of 1, win or lose
  for (const d of D) if (d.p.f.bulletArts && d.a.kind === 'basic' && d.type === S && d.p.hp > 0) for (let h = 0; h < 2; h++) hit(g, d.p, d.o, 1, 'Bullet Arts');
  // Ryu / Ken: a Hadoken / Shoryuken win powers up the next one
  for (const d of D) if (d.sp && d.sp.poweredBonus && winner === d.i && !d.p.powered) { d.p.powered = true; emit(g, `${nameOf(d.p)}'s next ${d.sp.name} is powered up!`); }
  // Corrin: Counter Surge win streak
  // the streak only grows on a Counter Surge win and only resets on a Counter Surge loss; other turns keep it
  for (const d of D) if (d.sp && d.sp.surge) { if (winner === d.i) d.p.surge = Math.min(2, d.p.surge + 1); else if (winner === 1 - d.i) { if (d.p.surge) emit(g, `${nameOf(d.p)}'s Counter Surge streak is broken.`); d.p.surge = 0; } }
  // Mega Man loses a leaf on every loss
  for (let i = 0; i < 2; i++) if (winner === 1 - i && PL[i].leaves > 0) { PL[i].leaves--; emit(g, `${nameOf(PL[i])} loses a leaf (${PL[i].leaves} left).`); }
  for (const p of PL) p.mem.noSplit = false;
  // Olimar's Pikmin: a win plucks one (up to 3); a loss KOs the lead (not on the turn he threw it)
  for (let i = 0; i < 2; i++) {
    const p = PL[i]; if (!p.pikmin) continue; const P = p.f.pikminSys || (p.copied && p.copied.pikminThrow ? p.copied.pikminSys : null); if (!P) continue;
    if (winner === 1 - i && p.pikmin.length && !p.mem.threw) { const ko = p.pikmin.shift(); emit(g, `${nameOf(p)}'s ${cap(ko)} Pikmin is KO'd!`); }
    if (winner === i && p.pikmin.length < 3) { const n = P.order[p.pluckI % P.order.length]; p.pluckI++; p.pikmin.push(n); emit(g, `${nameOf(p)} plucks a ${cap(n)} Pikmin.`); }
    p.mem.threw = false;
  }
  // recoil (Pichu): Strikes and Specials with recoil always cost a share of their DMG, hit or miss; his Grab only costs recoil on a win
  for (const d of D) {
    let n = 0;
    if (d.sp && d.sp.recoil) n = d.pow * d.k * d.sp.recoil;
    else if (d.a.kind === 'basic' && d.type === S && d.p.f.strikeRecoil) n = d.pow * d.k * d.p.f.strikeRecoil;
    else if (d.a.kind === 'basic' && FAMILY[d.type] === T && d.p.f.grabRecoil && winner === d.i) n = g.dealtX[d.i] * d.p.f.grabRecoil;
    if (n > 0) hit(g, d.p, d.p, Math.max(1, Math.round(n)), 'recoil');
  }
  // King K. Rool: Belly Armor breaks into a stun; every win restores 3
  for (let i = 0; i < 2; i++) { const p = PL[i]; if (!p.f.belly) continue;
    if (p.mem.bellyBreak) { p.mem.bellyBreak = false; announce(g, p, `BELLY ARMOR BREAK! ${nameOf(p)} is dizzy!`); stun(g, p, 'Belly Armor break'); }
    else if (winner === i && p.belly < RULES.BELLY_MAX) { p.belly = Math.min(RULES.BELLY_MAX, p.belly + RULES.BELLY_REFILL); emit(g, `${nameOf(p)}'s Belly Armor: ${p.belly}/${RULES.BELLY_MAX}.`); }
    p.mem.bellyOn = false; }
  // Incineroar loses his Revenge Power Up to a Grab / Tether
  for (let i = 0; i < 2; i++) if (PL[i].revenge && winner === 1 - i && FAMILY[D[1 - i].type] === T && !(D[i].sp && D[i].sp.revengeSet && winner === i)) { PL[i].revenge = false; emit(g, `${nameOf(PL[i])}'s Revenge Power Up is lost.`); }
  // Kazuya: Rage Drive ends after 5 losses (once a match)
  for (let i = 0; i < 2; i++) { const p = PL[i]; if (p.rage && winner === 1 - i && ++p.rageLosses >= RULES.RAGE_LOSSES) { p.rage = false; announce(g, p, `Rage Drive ends (${RULES.RAGE_LOSSES} losses).`); } }
  // Pac-Man: the Bonus Fruit climbs a step each turn he doesn't throw and drops back to Cherry when he does
  for (const d of D) { const base = d.p.copied || d.p.f.sp; if (!base.ladder || d.p.hp <= 0) continue;
    if (d.p.mem.ladderFresh) { d.p.mem.ladderFresh = false; continue; }
    if (d.a.kind === 'sp' && base.arms.includes(d.sp)) { if (d.p.arm) emit(g, `${nameOf(d.p)}'s Bonus Fruit drops back to ${base.arms[0].name}.`); d.p.arm = 0; }
    else if (d.p.arm < base.arms.length - 1) d.p.arm++; }
  // Sora: Magic moves to the next spell after every use
  for (const d of D) if (d.sp && d.sp.cycleNext) { const base = d.p.copied || d.p.f.sp; if (base.arms) { d.p.arm = (d.p.arm + 1) % base.arms.length; emit(g, `${nameOf(d.p)}'s Magic is now ${base.arms[d.p.arm].name}.`); } }
  // Mythra's Foresight: Shielding a Strike or Projectile has a 1 in 6 chance to leave the opponent Weakened (rolled after the Parry roll; not on a Parry)
  for (const d of D) if (!parried && d.p.f.foresight && d.a.kind === 'basic' && d.type === U && FAMILY[D[1 - d.i].type] === S && g.rng() < RULES.FORESIGHT) { announce(g, d.p, 'Foresight!'); makeVuln(g, d.o, 'Weakened', 1, 2, Tn + 1, 1); }
  // Steve: every Strike wears his tool by 1
  for (const d of D) if (d.p.f.craft && d.a.kind === 'basic' && d.type === S && d.p.tool) wearTool(g, d.p, RULES.STRIKE_WEAR);
  // Min Min: a Grab / Tether win with the Dragon ARM powers up her next Dragon Punch win; 3 losses first and it's gone
  for (const d of D) { const p = d.p; if (!p.f.armSys) continue;
    if (d.sp && d.sp.dragon && winner === d.i && p.mem.dragonUsed) { p.dragonUp = false; p.dragonLosses = 0; }
    else if (winner === d.i && d.a.kind === 'basic' && FAMILY[d.type] === T && p.arm === 0 && !p.dragonUp) { p.dragonUp = true; p.dragonLosses = 0; announce(g, p, 'Powered-up Dragon! The next Dragon Punch win hits harder.'); }
    else if (p.dragonUp && winner === 1 - d.i && ++p.dragonLosses >= RULES.DRAGON_LOSSES) { p.dragonUp = false; emit(g, `${nameOf(p)}'s Powered-up Dragon fades (${RULES.DRAGON_LOSSES} losses).`); }
    p.mem.dragonUsed = false; }
  // Hero: Strike restores MP (1.5 per point dealt)
  for (const d of D) if (d.p.f.mpSys && d.a.kind === 'basic' && d.type === S && g.dealtX[d.i] > 0 && d.p.mp < RULES.MP_MAX) { const b = d.p.mp; d.p.mp = Math.min(RULES.MP_MAX, d.p.mp + Math.round(RULES.MP_PER_DMG * g.dealtX[d.i])); emit(g, `${nameOf(d.p)} restores ${d.p.mp - b} MP (${d.p.mp}).`); }
  // returning hits (Young Link's Boomerang): lands on its own unless the opponent Shields this turn
  for (let i = 0; i < 2; i++) {
    const p = PL[i], rh = p.mem.returnHit;
    if (!rh || rh.T !== Tn) continue;
    p.mem.returnHit = null;
    if (acts[1 - i].kind === 'basic' && acts[1 - i].type === U) emit(g, `${nameOf(PL[1 - i])} shields the returning ${rh.name}.`);
    else { emit(g, `The ${rh.name} comes back around!`); hit(g, p, PL[1 - i], rh.dmg, `${rh.name} (return)`); }
  }
  // damage over time (Burn, Flower)
  for (const p of PL) {
    for (const d of p.dots) { hit(g, d.src, p, d.n, d.name, { dot: true }); d.left--; }
    const gone = p.dots.filter(d => d.left <= 0); p.dots = p.dots.filter(d => d.left > 0);
    for (const d of gone) emit(g, `${nameOf(p)}'s ${d.name} wears off.`);
  }
  // Ice Climbers: Nana is KO'd at 30% HP
  for (const p of PL) if (p.nana && p.hp > 0 && p.hp <= p.maxHp * RULES.NANA_AT) { p.nana = false; announce(g, p, 'Nana is KO\'d! Popo fights on alone.'); }
  // ---- end of turn: Shield meter ----
  for (let i = 0; i < 2; i++) {
    const p = PL[i];
    if (p.mem.breakAfter) { p.mem.breakAfter = false; breakShield(g, p); }
    else if (p.stunT === Tn && acts[i].kind === 'stun') { p.shield = p.maxShield; emit(g, `${nameOf(p)} recovers: Shield refilled.`); if (p.f.belly && p.belly <= 0) { p.belly = RULES.BELLY_MAX; emit(g, `${nameOf(p)}'s Belly Armor is back.`); } }
    else if (!p.shielding && p.stunT <= Tn && p.shield < p.maxShield) p.shield = Math.min(p.maxShield, p.shield + RULES.SHIELD_REGEN);
    p.hist.push({ kind: acts[i].kind, type: acts[i].type, res: winner === i ? 'win' : winner < 0 ? 'tie' : 'lose', T: Tn });
    if (p.hist.length > 6) p.hist.shift();
  }
  // Pokémon Trainer: Switch happens after the turn, always Squirtle > Ivysaur > Charizard > Squirtle
  for (let i = 0; i < 2; i++) {
    const p = PL[i];
    if (acts[i].swap && p.f.armSys && p.hp > 0) { const arms = p.f.sp.arms, prev = arms[p.arm].name; p.arm = (p.arm + 1) % arms.length; if (p.dragonUp) { p.dragonUp = false; emit(g, 'Powered-up Dragon is lost.'); } announce(g, p, `ARM switch: ${prev} → ${arms[p.arm].name}!`); ustat(g, p, 'ARM switches'); continue; }
    if (!acts[i].swap || !p.forms || p.hp <= 0) continue;
    const prev = p.f; p.formI = (p.formI + 1) % p.forms.length; p.f = p.forms[p.formI]; p.form = { name: p.f.formName };
    p.charge = 0; p.mem.returnHit = null;
    announce(g, p, p.f.id === 'pt' ? `${prev.formName}, return! Go, ${p.f.formName}!` : `${prev.formName} switches out: ${p.f.formName} takes over!`); ustat(g, p, 'Switches');
  }
  const ko0 = PL[0].hp <= 0, ko1 = PL[1].hp <= 0;
  let tie = false;
  // Kamikazee KOs Hero first: he loses even if the opponent goes down too
  if (g.kami && g.kami.length === 1) { g.over = true; g.winner = 1 - g.kami[0]; }
  else if (ko0 || ko1) { if (ko0 && ko1) tie = true; else { g.over = true; g.winner = ko0 ? 1 : 0; } }
  g.kami = null;
  // Sephiroth: Winged Form once at 35 HP or less, until he deals 50 in it; Kazuya: Rage Drive at 35 HP or less
  for (const p of PL) { if (p.hp <= 0) continue;
    if (p.winged && p.wingedDealt >= RULES.WINGED_DEALT) { p.winged = false; announce(g, p, 'Winged Form fades.'); }
    if (p.f.winged && !p.wingedUsed && p.hp <= RULES.GO_HP) { p.winged = true; p.wingedUsed = true; p.wingedDealt = 0; announce(g, p, 'Winged Form! 1.2x damage until he deals 50.'); }
    if (p.f.rage && !p.rageUsed && p.hp <= RULES.GO_HP) { p.rage = true; p.rageUsed = true; p.rageLosses = 0; announce(g, p, "Rage Drive! Double Face Kick becomes Heaven's Door!"); } }
  // Terry: GO! Mode at 35 HP or less, for the rest of the match
  for (const p of PL) if (p.f.sp.alt && p.f.sp.alt.id === 'busterwolf' && !p.goMode && p.hp > 0 && p.hp <= RULES.GO_HP) { p.goMode = true; announce(g, p, 'GO! Power Dunk becomes Buster Wolf!'); }
  // Joker: the Rebellion Gauge fills 1% a turn; when full Arsène comes out, and the gauge drains 25% a turn (and 1% per point taken) until he leaves
  for (const p of PL) if (p.f.rebel && p.hp > 0) {
    if (p.arsene) { p.rebel = Math.max(0, p.rebel - RULES.ARSENE_DRAIN); if (p.rebel <= 0) { p.arsene = false; p.rebel = 0; announce(g, p, 'Arsène fades away. The Rebellion Gauge starts over.'); } else emit(g, `Arsène: ${Math.ceil(p.rebel)}% left.`); }
    else { p.rebel = Math.min(100, p.rebel + RULES.REBEL_TURN); if (p.rebel >= 100) { p.rebel = 100; p.arsene = true; announce(g, p, `Arsène! ${nameOf(p)}'s Persona answers the call!`); } } }
  g.T++;
  for (const p of PL) if (p.waft < 99) p.waft++;
  for (const p of PL) {
    if (p.f.limit && p.limit >= 100 && Tn - p.limitFullT >= RULES.LIMIT_TURNS) { p.limit = 0; announce(g, p, 'The Limit fades.'); }
    if (p.stunT === Tn && p.stunWhy === 'Buried' && p.inkStacks.length) { p.inkStacks = []; emit(g, `${nameOf(p)} digs out: all Ink washed off.`); }
    p.inkStacks = p.inkStacks.filter(t => t >= g.T);
    if (p.art && p.art.to < g.T) p.art = null;
    if (p.size && p.size.to < g.T) p.size = null;
    if (p.f.mpSys) rollMenu(g, p);   // Hero's next menu
  }
  for (const p of PL) { p.fruitSet++; if (p.dur !== null && p.dur <= 0 && g.T >= p.durBack) { p.dur = null; emit(g, `${nameOf(p)}'s Special is ready again.`); } if (p.f.levin && p.levin <= 0 && g.T >= p.levinBack) { p.levin = p.f.levin.max; announce(g, p, 'The Levin Sword is recharged!'); } }
  for (const p of PL) if (p.f.luma && p.luma <= 0 && g.T >= p.lumaBack) { p.luma = RULES.LUMA_HP; announce(g, p, 'A new Luma appears!'); }
  for (let i = 0; i < 2; i++) PL[i].oppFrac = Math.max(0, PL[1 - i].hp) / PL[1 - i].maxHp;
  for (let i = 0; i < 2; i++) { PL[i].restReady = PL[1 - i].stunT === g.T && PL[1 - i].stunWhy === 'Asleep'; PL[i].lastRoll = PL[i].roll; PL[i].roll = null; }
  if (!g.over && !tie && !g.sd && g.T > RULES.TURN_LIMIT) {
    emit(g, 'Time! The fighter with more HP wins.');
    if (PL[0].hp === PL[1].hp) tie = true; else { g.over = true; g.winner = PL[0].hp > PL[1].hp ? 0 : 1; }
  }
  if (tie) { if (g.sd && g.T > RULES.SD_LIMIT) { g.over = true; g.winner = -1; } else suddenDeath(g); }
  return { winner, kind, tie, note, parried, poked };
}
// TIE! Both fighters go to 1 HP and only Strike, Grab and Shield are allowed until someone wins outright.
function suddenDeath(g) {
  g.sd = true; g.sdStart = g.T;
  emit(g, 'TIE! SUDDEN DEATH: both fighters at 1 HP. Only Strike, Grab and Shield.');
  for (const p of g.p) {
    p.hp = 1; p.stunT = 0; p.vulnT = 0; p.bomb = null; if (p.pikmin) { p.pikmin = p.f.pikminSys ? p.f.pikminSys.start.slice() : null; } p.dots = []; p.restReady = false; p.mem.returnHit = null; p.waft = 0;
    p.shield = p.maxShield; p.shieldStreak = 0; p.mem.breakAfter = false;
  }
}

module.exports = { durLeft, variantsOf, auraMult, atkOf, heal, addDot, FAMILY_OF: FAMILY, stockName, pokeChance, moveKey, staleCount, staleMult, RULES, S, T, U, P, H, C, R, X, TYPE, FAMILY, CODE, CHART, makeRng, emit, announce, nameOf, ustat, stun, dizzy, shieldDmg, breakShield,
  shieldCost, makeVuln, invisActs, mine, build, mineCap, canCraft, wearTool, chosenSp, canCast, spellCost, rollMenu, specOf, spDmg, maxed, spReady, actOf, newGame, cloneGame, legalActions, sameAct, hit, actName, relate, resolve };
