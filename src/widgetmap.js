// One entry per resource widget. The battle screen (view.js) and the widget catalog page both use this file,
// so the catalog always shows exactly what the game draws.
//   status: 'v2'      = widget carried over from v2 as it was
//           'new'     = drafted for v3, nothing existed before
//           'retired' = v2 widget whose mechanic no longer exists in v3 (kept so you can bring it back)
//   fighters: who uses it. build(p, o, g) -> widget spec(s) for public/widgets.js, or null to show nothing.
//   samples: states shown on the catalog page. set(p, o, g) edits a fresh game; retired entries give static `specs`.
'use strict';
const E = require('./engine');

const R = (p, k) => { const r = (p.f.res ? p.f.res(p) : []).find(x => x.k === k); return r || { v: 0, max: 1 }; };
const ARMS = ['Dragon', 'Ram-Ram', 'Megawatt'];
const TOOLS = ['Fists', 'Wood', 'Stone', 'Iron', 'Diamond'];
const TIER_IMG = [null, null, 'stone', 'iron', 'diamond'];
const FRUITS = ['Cherry', 'Strawberry', 'Orange', 'Apple', 'Melon', 'Galaxian', 'Bell', 'Key'];
const sw = (label, k, max) => (p) => ({ kind: 'segbar', style: 'other', label, value: R(p, k).v, max: R(p, k).max || max });

const ENTRIES = [
  // ---- carried over from v2 ----
  { id: 'charge-shot', label: 'Charge Shot', status: 'v2', fighters: ['samus', 'dsamus'], note: 'Blue energy cells; full = glowing.',
    build: p => ({ kind: 'segbar', style: 'samus', label: 'Charge Shot', value: R(p, 'Charge Shot').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.cs = v; } })) },
  { id: 'shadow-ball', label: 'Shadow Ball', status: 'v2', fighters: ['mewtwo'], note: 'Uses the Charge Shot look.',
    build: p => ({ kind: 'segbar', style: 'samus', label: 'Shadow Ball', value: R(p, 'Shadow Ball').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.sbl = v; } })) },
  { id: 'giant-punch', label: 'Giant Punch', status: 'v2', fighters: ['dk'], note: 'Smoke rings that fill up.',
    build: p => ({ kind: 'smoke', label: 'Giant Punch', value: R(p, 'Giant Punch').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.gp = v; } })) },
  { id: 'flare-blade', label: 'Flare Blade', status: 'v2', fighters: ['chrom'], note: 'Blue sword with flames; glows when full.',
    build: p => ({ kind: 'sword', tint: 'blue', flames: true, label: 'Flare Blade', value: R(p, 'Flare Blade').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.fb = v; } })) },
  { id: 'shield-breaker', label: 'Shield Breaker', status: 'v2', fighters: ['marth', 'lucina'], note: 'Plain blade that fills.',
    build: p => ({ kind: 'sword', tint: 'plain', flames: false, label: 'Shield Breaker', value: R(p, 'Shield Breaker').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.sb = v; } })) },
  { id: 'arrow-streak', label: 'Arrow streak', status: 'v2', fighters: ['link'], note: 'Cloud-style bar from v2.',
    build: p => ({ kind: 'segbar', style: 'waft', label: 'Arrow streak', value: R(p, 'Arrow streak').v, max: 3 }),
    samples: [0, 1, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.arr = v; } })) },
  { id: 'waft', label: 'Waft', status: 'v2', fighters: ['wario'], note: 'Green gas cloud; fills edge to edge.',
    build: p => ({ kind: 'segbar', style: 'waft', label: 'Waft', value: R(p, 'Waft').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.wg = v; } })) },
  { id: 'robo-beam', label: 'Robo Beam', status: 'v2', fighters: ['rob'], note: 'Purple to red gradient; damage shown per stage.',
    build: p => ({ kind: 'segbar', style: 'robo', label: 'Robo Beam', value: R(p, 'Robo Beam').v, max: 3 }),
    samples: [0, 1, 3].map(v => ({ label: `stage ${v}`, set: p => { p.mem.rc = v; } })) },
  { id: 'ink', label: 'Ink on opponent', status: 'v2', fighters: ['inkling'], note: 'Shown on Inkling\'s side; counts the ink on the opponent.',
    build: (p, o) => ({ kind: 'segbar', style: 'ink', label: 'Ink on opponent', value: o.mem.ink || 0, max: 5 }),
    samples: [0, 2, 5].map(v => ({ label: `${v}/5`, set: (p, o) => { o.mem.ink = v; } })) },
  { id: 'limit', label: 'Limit', status: 'v2', fighters: ['cloud'], note: 'Orange bar; text when Limit Break is ready.',
    build: p => { const v = R(p, 'Limit').v; return { kind: 'bar', style: 'limit', label: 'Limit', value: v, max: 6, text: v >= 6 ? 'LIMIT BREAK READY' : null }; },
    samples: [0, 3, 6].map(v => ({ label: `${v}/6`, set: p => { p.mem.lim = v; } })) },
  { id: 'rebellion', label: 'Rebellion', status: 'v2', fighters: ['joker'], note: 'Red gauge to 30.',
    build: p => ({ kind: 'bar', style: 'rebellion', label: 'Rebellion', value: R(p, 'Rebellion').v, max: 30 }),
    samples: [0, 14, 30].map(v => ({ label: `${v}/30`, set: p => { p.mem.acc = v; } })) },
  { id: 'arsene', label: 'Arsene', status: 'v2', fighters: ['joker'], note: 'Only drawn while Arsene is summoned.',
    build: (p, o, g) => (p.mem.ars || 0) >= g.T ? { kind: 'bar', style: 'arsene', label: 'Arsene', value: p.mem.ars - g.T + 1, max: 4, text: `ARSENE · ${p.mem.ars - g.T + 1} turns left` } : null,
    samples: [{ label: 'summoned', set: (p, o, g) => { p.mem.ars = g.T + 2; } }, { label: 'not summoned (nothing shown)', set: () => {} }] },
  { id: 'ko-gauge', label: 'KO gauge', status: 'v2', fighters: ['mac'], note: 'KO Stars, red.',
    build: p => ({ kind: 'icons', label: 'KO gauge', icon: 'star', value: R(p, 'KO gauge').v, max: 4, color: '#e5413a' }),
    samples: [0, 2, 4].map(v => ({ label: `${v}/4`, set: p => { p.mem.g = v; } })) },
  { id: 'wonderwing', label: 'Wonderwing', status: 'v2', fighters: ['banjo'], note: 'Golden Feathers; they disappear as used.',
    build: p => ({ kind: 'icons', label: 'Wonderwing', icon: 'img:golden_feather', value: R(p, 'Wonderwing').v, max: 5, mode: 'remove' }),
    samples: [5, 2, 0].map(v => ({ label: `${v} left`, set: p => { p.mem.ww = v; } })) },
  { id: 'leaves', label: 'Leaf Shield', status: 'v2', fighters: ['megaman'], note: 'Leaves pop on a loss.',
    build: p => ({ kind: 'leaves', label: 'Leaf Shield', value: R(p, 'Leaves').v, max: 4 }),
    samples: [0, 2, 4].map(v => ({ label: `${v}/4`, set: p => { p.mem.leaves = v; } })) },
  { id: 'luma', label: 'Luma', status: 'v2', fighters: ['rosa'], note: 'Luma portrait with an HP track.',
    build: p => ({ kind: 'luma', hp: R(p, 'Luma').v, max: 18, back: 0 }),
    samples: [18, 7, 0].map(v => ({ label: `${v}/18`, set: p => { p.mem.luma = v; } })) },
  { id: 'pikmin', label: 'Pikmin', status: 'v2', fighters: ['olimar'], note: 'Coloured Pikmin in line.',
    build: p => ({ kind: 'pikmin', label: 'Pikmin', colors: (p.mem.pc || []).slice(0, 3), max: 3 }),
    samples: [[], ['red'], ['blue', 'yellow', 'purple']].map(c => ({ label: c.length ? c.join(', ') : 'none', set: p => { p.mem.pc = c; } })) },
  { id: 'pocket', label: 'Pocket', status: 'v2', fighters: ['villager', 'isabelle'], note: 'Stored Projectile damage.',
    build: p => ({ kind: 'villager', saplings: 0, max: 0, pocket: p.mem.pocket ? p.mem.pocket.dmg : 0, from: p.mem.pocketFrom || '' }),
    samples: [{ label: 'empty', set: () => {} }, { label: '14 stored', set: p => { p.mem.pocket = { dmg: 14, sh: 1 }; p.mem.pocketFrom = 'Fireball'; } }] },
  { id: 'tool', label: 'Tool tier', status: 'v2', fighters: ['steve'], note: 'Stone / Iron / Diamond icon (Fists and Wood use a plain label).',
    build: p => { const t = p.mem.t || 0; return { kind: 'tier', tier: Math.max(0, t - 2), names: ['Stone', 'Iron', 'Diamond'], left: t ? p.mem.d : null, base: TOOLS[t] }; },
    samples: [0, 2, 3, 4].map(t => ({ label: TOOLS[t], set: p => { p.mem.t = t; p.mem.d = 3; } })) },
  { id: 'spell', label: 'Next Magic', status: 'v2', fighters: ['sora'], note: 'Icon for the next spell in the cycle.',
    build: p => ({ kind: 'spell', spell: ['firaga', 'thundaga', 'blizzaga'][p.mem.spn || 0] }),
    samples: [0, 1, 2].map(n => ({ label: ['Firaga', 'Thundaga', 'Blizzaga'][n], set: p => { p.mem.spn = n; } })) },
  { id: 'monado', label: 'Monado Arts', status: 'v2', fighters: ['shulk'], note: 'Three kanji tiles; the active one lights up with turns left.',
    build: (p, o, g) => ({ kind: 'art', art: null, active: p.mem.art && (p.mem.artEnd || 0) >= g.T ? p.mem.art : null, left: Math.max(0, (p.mem.artEnd || 0) - g.T + 1), cooldown: {} }),
    samples: [{ label: 'none', set: () => {} }, { label: 'Buster active', set: (p, o, g) => { p.mem.art = 'buster'; p.mem.artFrom = 1; p.mem.artEnd = g.T + 1; } }] },
  { id: 'nana', label: 'Nana', status: 'v2', fighters: ['ics'], note: 'Partner icon; greys out when Nana is lost.',
    build: p => ({ kind: 'once', label: 'Nana', icon: 'img:ice-climbers-icon', state: p.mem.nana ? 'ready' : 'used', readyText: 'With you', usedText: 'Lost' }),
    samples: [{ label: 'with you', set: p => { p.mem.nana = 1; } }, { label: 'lost', set: p => { p.mem.nana = 0; } }] },
  { id: 'witch-time', label: 'Witch Time', status: 'v2', fighters: ['bayo'], note: 'Lights up after a counter lands.',
    build: (p, o, g) => ({ kind: 'cond', label: 'Witch Time', icon: 'img:witchtime', on: E.wtActive(p, g.T), hint: 'Counter lands: see their next pick' }),
    samples: [{ label: 'inactive', set: () => {} }, { label: 'active', set: (p, o, g) => { p.mem.wt = g.T; p.mem.wtEnd = g.T + 1; } }] },
  { id: 'owa', label: 'One-Winged Angel', status: 'v2', fighters: ['seph'], note: 'Wing icon lights at 30 HP or less.',
    build: p => ({ kind: 'cond', label: 'One-Winged Angel', icon: 'wing', on: p.hp <= 30, hint: 'Active at 30 HP or less' }),
    samples: [{ label: 'inactive', set: () => {} }, { label: 'active', set: p => { p.hp = 28; } }] },
  { id: 'go', label: 'GO!', status: 'v2', fighters: ['terry'], note: 'Power Gauge GO! text.',
    build: p => ({ kind: 'cond', label: 'GO!', icon: 'go', on: p.hp <= 35, hint: 'Active at 35 HP or less' }),
    samples: [{ label: 'inactive', set: () => {} }, { label: 'active', set: p => { p.hp = 30; } }] },
  { id: 'aura', label: 'Aura', status: 'v2', fighters: ['lucario'], note: 'Blue flames for every 20 HP lost.',
    build: p => ({ kind: 'icons', label: 'Aura', icon: 'flame', value: Math.min(5, Math.floor((p.maxHp - p.hp) / 20)), max: 5, color: '#3d8bfd' }),
    samples: [0, 3, 5].map(v => ({ label: `${v}/5`, set: p => { p.hp = p.maxHp - v * 20; } })) },
  { id: 'fruit', label: 'Bonus Fruit', status: 'v2', fighters: ['pacman'], note: 'The fruit advances each turn since the last throw.',
    build: (p, o, g) => { const n = Math.max(1, Math.min(8, g.T - (p.mem.lt || 0))); return { kind: 'fruit', idx: n - 1, name: FRUITS[n - 1], bonus: n }; },
    samples: [{ label: 'Cherry', set: (p, o, g) => { p.mem.lt = g.T - 1; } }, { label: 'Apple', set: (p, o, g) => { p.mem.lt = g.T - 4; } }, { label: 'Key', set: (p, o, g) => { p.mem.lt = g.T - 8; } }] },
  { id: 'pellet', label: 'Power Pellet', status: 'v2', fighters: ['pacman'], note: 'White pellet; glows while active.',
    build: (p, o, g) => ({ kind: 'once', label: 'Power Pellet', icon: 'pellet', state: (p.mem.pp || 0) >= g.T ? 'active' : 'ready', readyText: 'Ready' }),
    samples: [{ label: 'ready', set: () => {} }, { label: 'active', set: (p, o, g) => { p.mem.ppFrom = g.T; p.mem.pp = g.T + 1; } }] },
  { id: 'rage-drive', label: 'Rage Drive', status: 'v2', fighters: ['kazuya'], note: 'Devil Gene art; glows in Rage, greys out once spent.',
    build: p => ({ kind: 'once', label: 'Rage Drive', icon: 'img:devil-gene', state: p.mem.rdOn ? 'active' : p.mem.rdDone ? 'used' : 'ready', readyText: 'At 45 HP or less' }),
    samples: [{ label: 'waiting', set: () => {} }, { label: 'active', set: p => { p.mem.rdOn = 1; } }, { label: 'spent', set: p => { p.mem.rdDone = 1; } }] },

  // ---- new in v3: drafts, tell me how they should look ----
  { id: 'clown-car', label: 'Clown Car', status: 'new', fighters: ['bjr'], note: 'Draft: Jr. portrait, greyed when the car is gone.',
    build: p => ({ kind: 'once', label: 'Clown Car', icon: 'img:bjr', state: R(p, 'Clown Car').v ? 'ready' : 'used', readyText: 'Aboard', usedText: 'Out' }),
    samples: [{ label: 'aboard', set: p => { p.mem.car = 1; } }, { label: 'out', set: p => { p.mem.car = 0; } }] },
  { id: 'shuriken', label: 'Shuriken', status: 'new', fighters: ['greninja'], note: 'Draft: plain cell bar.',
    build: sw('Shuriken', 'Shuriken', 3), samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.ws = v; } })) },
  { id: 'flare', label: 'Flare', status: 'new', fighters: ['seph'], note: 'Draft: plain cell bar.',
    build: sw('Flare', 'Flare', 2), samples: [0, 1, 2].map(v => ({ label: `${v}/2`, set: p => { p.mem.fl = v; } })) },
  { id: 'timber', label: 'Timber', status: 'new', fighters: ['villager'], note: 'Draft: plain cell bar.',
    build: sw('Timber', 'Timber', 2), samples: [0, 1, 2].map(v => ({ label: `${v}/2`, set: p => { p.mem.tim = v; } })) },
  { id: 'sun-salutation', label: 'Sun Salutation', status: 'new', fighters: ['wft'], note: 'Draft: plain cell bar (v2 showed the last three actions instead).',
    build: sw('Sun Salutation', 'Sun Salutation', 3), samples: [1, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.ss = v - 1; } })) },
  { id: 'oil', label: 'Oil', status: 'new', fighters: ['gnw'], note: 'Draft: dark bar to 16.',
    build: p => ({ kind: 'bar', style: 'limit', label: 'Oil', value: R(p, 'Oil').v, max: 16 }),
    samples: [0, 8, 16].map(v => ({ label: `${v}/16`, set: p => { p.mem.oil = v; } })) },
  { id: 'mp', label: 'MP', status: 'new', fighters: ['hero'], note: 'Draft: bar to 10 (v2 showed level and XP).',
    build: p => ({ kind: 'bar', style: 'limit', label: 'MP', value: R(p, 'MP').v, max: 10 }),
    samples: [10, 4, 0].map(v => ({ label: `${v}/10`, set: p => { p.mem.mp = v; } })) },
  { id: 'arm', label: 'ARMS', status: 'new', fighters: ['minmin'], note: 'Draft: current arm name, lit when Powered Up.',
    build: p => ({ kind: 'cond', label: 'Arm', icon: 'img:minmin', on: !!p.mem.pow, hint: ARMS[p.mem.arm || 0] + (p.mem.pow ? ' (Powered Up)' : '') }),
    samples: [{ label: 'Dragon', set: () => {} }, { label: 'Megawatt, powered', set: p => { p.mem.arm = 2; p.mem.pow = 1; } }] },
  { id: 'form', label: 'Form', status: 'new', fighters: ['pt', 'pyra'], note: 'Draft: portraits of each form with the active one lit.',
    build: p => ({ kind: 'forms', pre: p.f.id, forms: Object.keys(p.f.forms), active: p.form }),
    samples: [{ label: 'first form', set: () => {} }, { label: 'second form', set: p => { p.form = Object.keys(p.f.forms)[1]; } }] },

  // ---- retired: mechanic is gone in v3 ----
  ...[
    { id: 'exalted-prince', label: 'Exalted Prince', fighters: ['chrom'], note: 'Once per game.', spec: { kind: 'once', label: 'Exalted Prince', icon: 'crown', state: 'ready' }, alt: { kind: 'once', label: 'Exalted Prince', icon: 'crown', state: 'used' } },
    { id: 'sword-beam', label: 'Sword Beam', fighters: ['link'], note: 'Active at 80+ HP.', spec: { kind: 'cond', label: 'Sword Beam', icon: 'sword', on: true, hint: 'Active at 80+ HP' }, alt: { kind: 'cond', label: 'Sword Beam', icon: 'sword', on: false, hint: 'Active at 80+ HP' } },
    { id: 'eruption', label: 'Eruption', fighters: ['ike'], note: 'Red flame sword.', spec: { kind: 'sword', tint: 'red', flames: true, label: 'Eruption', value: 2, max: 3 }, alt: { kind: 'sword', tint: 'red', flames: true, label: 'Eruption', value: 3, max: 3 } },
    { id: 'falcon-streak', label: 'Attack streak', fighters: ['falcon'], note: 'Orange tallies.', spec: { kind: 'icons', label: 'Attack streak', icon: 'tally', value: 2, max: 3, color: '#ff7a1a' }, alt: { kind: 'icons', label: 'Attack streak', icon: 'tally', value: 3, max: 3, color: '#ff7a1a' } },
    { id: 'belly', label: 'Belly', fighters: ['krool'], note: 'Cracking golden belly, reforms after a few turns.', spec: { kind: 'belly', value: 14, max: 20, back: 0 }, alt: { kind: 'belly', value: 0, max: 20, back: 3 } },
    { id: 'weapon-get', label: 'Weapon Get', fighters: ['megaman'], note: 'Yellow dots.', spec: { kind: 'icons', label: 'Weapon Get', icon: 'dot', value: 2, max: 3, color: '#ffd23f' }, alt: { kind: 'icons', label: 'Weapon Get', icon: 'dot', value: 3, max: 3, color: '#ffd23f' } },
    { id: 'phantom-guard', label: 'Phantom Guard', fighters: ['zelda'], note: 'Once per game.', spec: { kind: 'once', label: 'Phantom Guard', icon: 'shield', state: 'ready' }, alt: { kind: 'once', label: 'Phantom Guard', icon: 'shield', state: 'used' } },
    { id: 'megavitamin', label: 'Megavitamin', fighters: ['doc'], note: 'Pill with colours.', spec: { kind: 'once', label: 'Megavitamin', icon: 'pill', state: 'ready', colors: ['red', 'blue'] }, alt: { kind: 'once', label: 'Megavitamin', icon: 'pill', state: 'used', colors: ['red', 'blue'] } },
    { id: 'hunters-resolve', label: "Hunter's Resolve", fighters: ['richter'], note: 'Cross icon.', spec: { kind: 'once', label: "Hunter's Resolve", icon: 'cross', state: 'ready' }, alt: { kind: 'once', label: "Hunter's Resolve", icon: 'cross', state: 'active' } },
    { id: 'divine-pulse', label: 'Divine Pulse', fighters: ['byleth'], note: 'Eye icon.', spec: { kind: 'once', label: 'Divine Pulse', icon: 'eye', state: 'ready' }, alt: { kind: 'once', label: 'Divine Pulse', icon: 'eye', state: 'used' } },
    { id: 'second-chance', label: 'Second Chance', fighters: ['sora'], note: 'Sora icon.', spec: { kind: 'once', label: 'Second Chance', icon: 'img:sora-icon', state: 'ready' }, alt: { kind: 'once', label: 'Second Chance', icon: 'img:sora-icon', state: 'used' } },
    { id: 'turnip-pull', label: 'Turnip Pull', fighters: ['peach'], note: 'Countdown to Stitch Face.', spec: { kind: 'countdown', label: 'Turnip Pull', icon: 'img:stitch', now: false, turns: 2, what: 'Stitchface' }, alt: { kind: 'countdown', label: 'Turnip Pull', icon: 'img:stitch', now: true, turns: 0, what: 'Stitchface' } },
    { id: 'bomb-bag', label: 'Bomb Bag', fighters: ['tlink'], note: 'Countdown to a Bomb.', spec: { kind: 'countdown', label: 'Bomb Bag', icon: 'img:bomb', now: false, turns: 2, what: 'Bomb' }, alt: { kind: 'countdown', label: 'Bomb Bag', icon: 'img:bomb', now: true, turns: 0, what: 'Bomb' } },
    { id: 'lloid-trap', label: 'Lloid Trap', fighters: ['isabelle'], note: 'Countdown to the Lloid Rocket.', spec: { kind: 'countdown', label: 'Lloid Trap', icon: 'img:lloid', now: false, turns: 3, what: 'Lloid Rocket' }, alt: { kind: 'countdown', label: 'Lloid Trap', icon: 'img:lloid', now: true, turns: 0, what: 'Lloid Rocket' } },
    { id: 'hero-level', label: 'Level / XP', fighters: ['hero'], note: 'Level number and XP pips.', spec: { kind: 'hero', level: 1, xp: 3, xpMax: 5, levelUp: false }, alt: { kind: 'hero', level: 3, xp: 5, xpMax: 5, levelUp: true } },
    { id: 'routine', label: 'Balanced Routine', fighters: ['wft'], note: 'Last three actions as tiles.', spec: { kind: 'routine', acts: ['A', 'G'], ready: false }, alt: { kind: 'routine', acts: ['A', 'G', 'S'], ready: true } }
  ].map(e => ({ id: e.id, label: e.label, status: 'retired', fighters: [], was: e.fighters, note: e.note + ' The v3 kit no longer has this mechanic.', build: () => null,
    samples: [{ label: 'v2 look', specs: [e.spec] }, { label: 'v2 look (other state)', specs: [e.alt] }] }))
];

const forFighter = id => ENTRIES.filter(e => e.fighters.includes(id));
function resources(p, o, g) {
  const out = [];
  for (const e of forFighter(p.f.id)) { const r = e.build(p, o, g); if (r) out.push(...[].concat(r)); }
  return out;
}
module.exports = { ENTRIES, resources, forFighter };
