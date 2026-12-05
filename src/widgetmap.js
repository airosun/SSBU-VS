// One entry per resource widget. The battle screen (view.js) and the widget catalog page both use this file,
// so the catalog always shows exactly what the game draws.
//   status: 'v2'      = widget carried over from v2 as it was
//           'new'     = drafted for v3, nothing existed before
//   fighters: who uses it. build(p, o, g) -> widget spec(s) for public/widgets.js, or null to show nothing.
//   samples: states shown on the catalog page. set(p, o, g) edits a fresh game; retired entries give static `specs`.
'use strict';
const E = require('./engine');

const R = (p, k) => { const r = (p.f.res ? p.f.res(p) : []).find(x => x.k === k); return r || { v: 0, max: 1 }; };

const TOOLS = ['Fists', 'Wood', 'Stone', 'Iron', 'Diamond'];
const TIER_IMG = [null, null, 'stone', 'iron', 'diamond'];
const FRUITS = ['Cherry', 'Strawberry', 'Orange', 'Apple', 'Melon', 'Galaxian', 'Bell', 'Key'];
const sw = (label, k, max) => (p) => ({ kind: 'segbar', style: 'other', label, value: R(p, k).v, max: R(p, k).max || max });

const ENTRIES = [
  // ---- carried over from v2 ----
  { id: 'charge-shot', label: 'Charge Shot', status: 'v2', fighters: ['samus', 'dsamus'], note: 'Blue energy cells; full = glowing.',
    build: p => ({ kind: 'segbar', style: 'samus', label: 'Charge Shot', value: R(p, 'Charge Shot').v, max: 3 }),
    samples: [0, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.cs = v; } })) },
  { id: 'shadow-ball', label: 'Shadow Ball', status: 'v2', fighters: ['mewtwo'], note: 'Light purple to dark purple gradient across the whole bar.',
    build: p => ({ kind: 'gradbar', label: 'Shadow Ball', value: R(p, 'Shadow Ball').v, max: 3, stops: ['#e6d2ff', '#9b59e8', '#3a0f7a'] }),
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
  { id: 'arrow-streak', label: 'Arrow streak', status: 'v2', fighters: ['link'], note: 'An arrow appears for each step of the streak; another is added each time.',
    build: p => ({ kind: 'stack', label: 'Arrow streak', icon: 'arrow', color: '#d9c27a', value: R(p, 'Arrow streak').v, max: 3, size: 30 }),
    samples: [0, 1, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.arr = v; } })) },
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
  { id: 'belly-armor', label: 'Belly Armor', status: 'v2', fighters: ['krool'], note: 'Golden belly that cracks as it soaks damage; turns green and reads Shield Broken when it breaks.',
    build: p => ({ kind: 'belly', value: R(p, 'Belly Armor').v, max: 24 }),
    samples: [24, 12, 0].map(v => ({ label: `${v}/24`, set: p => { p.mem.bb = v === 0; p.mem.belly = 24 - v; } })) },
  { id: 'ko-gauge', label: 'KO gauge', status: 'v2', fighters: ['mac'], note: 'KO Stars, red; they flash when full.',
    build: p => ({ kind: 'icons', label: 'KO gauge', icon: 'star', value: R(p, 'KO gauge').v, max: 4, color: '#e5413a', flash: true }),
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
  { id: 'pocket', label: 'Pocket', status: 'v2', fighters: ['villager', 'isabelle'], note: 'Green thought cloud; lit when something is stored.',
    build: p => ({ kind: 'villager', saplings: 0, max: 0, pocket: p.mem.pocket ? p.mem.pocket.dmg : 0, from: p.mem.pocketFrom || '' }),
    samples: [{ label: 'empty', set: () => {} }, { label: '14 stored', set: p => { p.mem.pocket = { dmg: 14, sh: 1 }; p.mem.pocketFrom = 'Fireball'; } }] },
  { id: 'tool', label: 'Tool tier', status: 'v2', fighters: ['steve'], note: 'Fists = red X, Wood = wood image, then Stone / Iron / Diamond.',
    build: p => { const t = p.mem.t || 0; return { kind: 'tier', tier: t - 2, names: ['Stone', 'Iron', 'Diamond'], left: t ? p.mem.d : null, base: TOOLS[t] }; },
    samples: [0, 1, 2, 3, 4].map(t => ({ label: TOOLS[t], set: p => { p.mem.t = t; p.mem.d = 3; } })) },
  { id: 'spell', label: 'Next Magic', status: 'v2', fighters: ['sora'], note: 'Icon for the next spell in the cycle.',
    build: p => ({ kind: 'spell', spell: ['firaga', 'thundaga', 'blizzaga'][p.mem.spn || 0] }),
    samples: [0, 1, 2].map(n => ({ label: ['Firaga', 'Thundaga', 'Blizzaga'][n], set: p => { p.mem.spn = n; } })) },
  { id: 'monado', label: 'Monado Arts', status: 'v2', fighters: ['shulk'], note: 'Three kanji tiles; the active one lights up with turns left, used ones show their cooldown.',
    build: (p, o, g) => { const cd = {}; for (const a of ['speed', 'shield', 'buster']) cd[a] = Math.max(0, ((p.mem.used || {})[a] || 0) - g.T + 1);
      const act = p.mem.art && (p.mem.artEnd || 0) >= g.T && (p.mem.artFrom || 0) <= g.T ? p.mem.art : null;
      return { kind: 'art', art: null, active: act, left: Math.max(0, (p.mem.artEnd || 0) - g.T + 1), cooldown: cd }; },
    samples: [{ label: 'none used', set: () => {} }, { label: 'Buster active', set: (p, o, g) => { p.mem.art = 'buster'; p.mem.artFrom = 1; p.mem.artEnd = g.T + 1; p.mem.used = { buster: g.T + 1 }; } }, { label: 'Buster on cooldown', set: (p, o, g) => { p.mem.art = 'buster'; p.mem.artFrom = 1; p.mem.artEnd = g.T - 1; p.mem.used = { buster: g.T + 1 }; } }] },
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
  { id: 'pellet', label: 'Power Pellet', status: 'v2', fighters: ['pacman'], note: 'Only shown while active; nothing otherwise.',
    build: (p, o, g) => (p.mem.pp || 0) >= g.T ? { kind: 'once', label: 'Power Pellet', icon: 'pellet', state: 'active' } : null,
    samples: [{ label: 'not active (nothing shown)', set: () => {} }, { label: 'active', set: (p, o, g) => { p.mem.ppFrom = g.T; p.mem.pp = g.T + 1; } }] },
  { id: 'rage-drive', label: 'Rage Drive', status: 'v2', fighters: ['kazuya'], note: 'Nothing before Rage. In Rage with Heaven\'s Door still available: Waiting look. Rage with Heaven\'s Door spent: Active look. After Rage ends: Used.',
    build: p => { const m = p.mem; if (m.rdOn) return { kind: 'once', label: 'Rage Drive', icon: 'img:devil-gene', state: m.rdDoors ? 'active' : 'ready', readyText: "Heaven's Door ready" }; if (m.rdDone) return { kind: 'once', label: 'Rage Drive', icon: 'img:devil-gene', state: 'used', usedText: 'Over' }; return null; },
    samples: [{ label: 'before Rage (nothing)', set: () => {} }, { label: "Rage, Heaven's Door ready", set: p => { p.mem.rdOn = 1; } }, { label: "Rage, Door spent", set: p => { p.mem.rdOn = 1; p.mem.rdDoors = 1; } }, { label: 'Rage ended', set: p => { p.mem.rdDone = 1; } }] },
  // ---- new in v3: drafts, tell me how they should look ----
  { id: 'clown-car', label: 'Clown Car', status: 'v2', fighters: ['bjr'], note: 'Uses your Clown Car image; greys out when the car is gone.',
    build: p => ({ kind: 'once', label: 'Clown Car', icon: 'img:clown-car', state: R(p, 'Clown Car').v ? 'ready' : 'used', readyText: 'Aboard', usedText: 'Out' }),
    samples: [{ label: 'aboard', set: p => { p.mem.car = 1; } }, { label: 'out', set: p => { p.mem.car = 0; } }] },
  { id: 'shuriken', label: 'Shuriken', status: 'new', fighters: ['greninja'], note: 'Blue shuriken appear as they stack.',
    build: p => ({ kind: 'stack', label: 'Shuriken', icon: 'shuriken', color: '#3da2ff', value: R(p, 'Shuriken').v, max: 3, size: 30 }),
    samples: [0, 1, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.ws = v; } })) },
  { id: 'flare', label: 'Flare', status: 'new', fighters: ['seph'], note: 'Blue to orange gradient across the whole bar.',
    build: p => ({ kind: 'gradbar', label: 'Flare', value: R(p, 'Flare').v, max: 2, stops: ['#3da2ff', '#ff8a1f'] }),
    samples: [0, 1, 2].map(v => ({ label: `${v}/2`, set: p => { p.mem.fl = v; } })) },
  { id: 'timber', label: 'Timber', status: 'new', fighters: ['villager'], note: 'Sapling image when planted, tree image at the next stage.',
    build: p => ({ kind: 'stage', label: 'Timber', value: R(p, 'Timber').v, imgs: ['sapling', 'tree'], names: ['Sapling', 'Tree'] }),
    samples: [0, 1, 2].map(v => ({ label: ['nothing planted', 'sapling', 'tree'][v], set: p => { p.mem.tim = v; } })) },
  { id: 'sun-salutation', label: 'Sun Salutation', status: 'new', fighters: ['wft'], note: 'Circle split into three rings that fill from the centre out, orange to light orange.',
    build: p => ({ kind: 'sun', value: R(p, 'Sun Salutation').v, max: 3 }),
    samples: [1, 2, 3].map(v => ({ label: `${v}/3`, set: p => { p.mem.ss = v - 1; } })) },
  { id: 'oil', label: 'Oil', status: 'new', fighters: ['gnw'], note: 'Black bucket outline that fills with black; solid when full.',
    build: p => ({ kind: 'bucket', value: R(p, 'Oil').v, max: 16 }),
    samples: [0, 8, 16].map(v => ({ label: `${v}/16`, set: p => { p.mem.oil = v; } })) },
  { id: 'mp', label: 'MP', status: 'new', fighters: ['hero'], note: 'Round blue bar with a thin black outline.',
    build: p => ({ kind: 'bar', style: 'mp', label: 'MP', value: R(p, 'MP').v, max: 10 }),
    samples: [10, 4, 0].map(v => ({ label: `${v}/10`, set: p => { p.mem.mp = v; } })) },
  { id: 'arm', label: 'ARMS', status: 'new', fighters: ['minmin'], note: 'Arm name in its colour (Dragon green, Ram Ram orange, Megawatt yellow); Powered Dragon glows orange.',
    build: p => { const a = p.mem.arm || 0; return { kind: 'arm', name: ['Dragon', 'Ram Ram', 'Megawatt'][a], color: ['#4cd964', '#ff9a2e', '#ffe14d'][a], glow: !!p.mem.pow }; },
    samples: [{ label: 'Dragon', set: () => {} }, { label: 'Ram Ram', set: p => { p.mem.arm = 1; } }, { label: 'Megawatt', set: p => { p.mem.arm = 2; } }, { label: 'Powered Dragon', set: p => { p.mem.pow = 1; } }] },
  { id: 'form', label: 'Form', status: 'new', fighters: ['pt', 'pyra'], note: 'Draft: portraits of each form with the active one lit.',
    build: p => ({ kind: 'forms', pre: p.f.id, forms: Object.keys(p.f.forms), active: p.form }),
    samples: [{ label: 'first form', set: () => {} }, { label: 'second form', set: p => { p.form = Object.keys(p.f.forms)[1]; } }] }
];

const forFighter = id => ENTRIES.filter(e => e.fighters.includes(id));
function resources(p, o, g) {
  const out = [];
  for (const e of forFighter(p.f.id)) { const r = e.build(p, o, g); if (r) out.push(...[].concat(r)); }
  return out;
}
module.exports = { ENTRIES, resources, forFighter };
