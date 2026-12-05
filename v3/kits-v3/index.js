// SSBU VS! v3 kit module. `require('./v3/kits-v3')` gives the whole roster with derived stats.
//   config.js            global rules, scaling, Shield Poke, HP-carry rule
//   types.js             action types and who beats whom (unchanged from v2)
//   fighters/<id>.js     one data file per fighter (the files you edit)
// Nothing in the live game reads this module yet; it is the editable source for the v3 rebuild.
'use strict';
const CONFIG = require('./config');
const { TYPES, BEATS } = require('./types');

// Roster order (the order of your sheet). Remove an id to drop a fighter; add a file + id to add one.
const ROSTER = [
  'banjo', 'bayo', 'bowser', 'bjr', 'byleth', 'falcon', 'chrom', 'cloud',
  'corrin', 'daisy', 'dpit', 'dsamus', 'diddy', 'dk', 'doc', 'duckhunt',
  'falco', 'fox', 'ganon', 'greninja', 'hero', 'ics', 'ike', 'incin',
  'inkling', 'isabelle', 'jiggly', 'joker', 'kazuya', 'ken', 'dedede', 'krool',
  'kirby', 'link', 'mac', 'lucario', 'lucas', 'lucina', 'luigi', 'mario',
  'marth', 'megaman', 'mk', 'mewtwo', 'minmin', 'gnw', 'ness', 'olimar',
  'pacman', 'palutena', 'peach', 'pichu', 'pikachu', 'plant', 'pit', 'pt',
  'pyra', 'rob', 'richter', 'ridley', 'robin', 'rosa', 'roy', 'ryu',
  'samus', 'seph', 'sheik', 'shulk', 'simon', 'snake', 'sonic', 'sora',
  'steve', 'terry', 'tlink', 'villager', 'wario', 'wft', 'wolf', 'yoshi',
  'ylink', 'zelda', 'zss'
];
const FIGHTERS = ROSTER.map(id => require('./fighters/' + id));
const BY_ID = Object.fromEntries(FIGHTERS.map(f => [f.id, f]));

const maxHp = x => x.hp ?? CONFIG.hpFromWeight(x.w);                    // per form / per fighter; override with `hp` on the fighter or form
const statsOf = x => ({ hp: maxHp(x), grab: x.grab, attack: x.atk ?? Math.round(x.smash * CONFIG.ATTACK_SCALE), grabDmg: x.grabDmg ?? Math.round(x.thr * CONFIG.GRAB_SCALE), speed: x.speed ?? 3 });
// Derived numbers for a fighter: { hp, attack, grabDmg, grab } or, for multi-form fighters, { forms: { key: {...} } }.
function derive(f) {
  if (!f.forms) return statsOf(f);
  const forms = {}; for (const k in f.forms) forms[k] = statsOf(f.forms[k]);
  return { forms };
}
// HP after swapping forms: the HP PERCENTAGE carries over (Pokémon Trainer, Pyra / Mythra).
function carryHp(hp, fromMax, toMax) {
  if (hp <= 0) return 0;
  const r = CONFIG.FORM_SWAP.rounding === 'floor' ? Math.floor : CONFIG.FORM_SWAP.rounding === 'ceil' ? Math.ceil : Math.round;
  return Math.min(toMax, Math.max(CONFIG.FORM_SWAP.minWhileAlive, r(hp / fromMax * toMax)));
}

function validate() {
  const bad = []; const err = (id, m) => bad.push(`${id}: ${m}`);
  const typeOk = t => String(t).split('+').every(x => x in TYPES);
  const seen = new Set();
  for (const f of FIGHTERS) {
    if (seen.has(f.id)) err(f.id, 'duplicate id'); seen.add(f.id);
    if (!f.name) err(f.id, 'missing name');
    if (f.forms && (f.w || f.hp)) err(f.id, 'multi-form fighters keep w/hp on each form, not on the fighter');
    if (f.forms && f.swap !== 'percent') err(f.id, "multi-form fighters need swap: 'percent'");
    const forms = f.forms ? Object.entries(f.forms) : [[null, f]];
    for (const [k, x] of forms) {
      const tag = k ? `${f.id}/${k}` : f.id;
      if (!x.hp && !x.w) err(tag, 'needs w (weight) or hp');
      if (!['Regular', 'Tether'].includes(x.grab)) err(tag, 'grab must be Regular or Tether');
      if (!x.atk && !x.smash) err(tag, 'needs smash (F-smash %) or atk');
      if (!x.grabDmg && !x.thr) err(tag, 'needs thr (throw %) or grabDmg');
      for (const sk of ['s1', 's2']) {
        const s = x[sk]; if (!s) { err(tag, `missing ${sk}`); continue; }
        if (!typeOk(s.type)) err(tag, `${sk} bad type ${s.type}`);
        if (typeof s.cost !== 'number' || s.cost < 0 || s.cost > CONFIG.METER_MAX) err(tag, `${sk} bad cost`);
        if (!s.name || !s.text) err(tag, `${sk} missing name/text`);
      }
    }
    if (f.passive !== null && !(f.passive && f.passive.name && f.passive.text)) err(f.id, 'passive must be null or {name,text}');
    if (!f.fs || !f.fs.name || !f.fs.text || typeof f.fs.dmg !== 'number') err(f.id, 'bad final smash');
  }
  return bad;
}
module.exports = { CONFIG, TYPES, BEATS, ROSTER, FIGHTERS, BY_ID, derive, carryHp, validate };
