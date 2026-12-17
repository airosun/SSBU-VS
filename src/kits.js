// Every fighter's kit. Names, numbers and text come from data/kits.json (the kits sheet); the hooks below are what the engine runs.
// Special fields the engine reads: type, dmg | stages, safeVs, maxShieldDmg, maxNoPunish, bomb/blast, copy/copyHits, onLand(c), onWin(c).
'use strict';
const E = require('./engine');
const DATA = require('../data/kits.json');
const SKINS = require('../data/skins.json');   // alternate costumes (art in public/images/skins)

// effects that run when a Special lands (deals damage) or wins its exchange; c = { g, me, opp, won, landed, kind }
const HOOKS = {
  cape: { onLand: c => E.makeVuln(c.g, c.opp, 'Turned Around') },
  egglay: { onWin: c => E.makeVuln(c.g, c.opp, 'an Egg') },
  // once thrown the bomb is always out: on a win it sticks to the opponent; on a clash, whiff or block Link is still holding it;
  // on a loss he's holding it and takes its hit (unless it was already sent back at him by a Parry / Reflector). Eaten by Inhale: gone.
  remotebomb: { bomb: true, onUse: c => {
    if (c.kind === 'eat') return;
    if (c.won) { c.me.bomb = 'opp'; return E.announce(c.g, c.me, `The Remote Bomb sticks to ${E.nameOf(c.opp)}!`); }
    c.me.bomb = 'self';
    if (c.lost && !c.returned) E.hit(c.g, c.me, c.me, c.pow, 'Remote Bomb');
    E.emit(c.g, `${E.nameOf(c.me)} is still holding the Remote Bomb.`);
  } },
  inhale: { onWin: c => {
    const sp = E.specOf(c.opp);
    if (sp.copy) return E.emit(c.g, `${E.nameOf(c.me)} inhales ${E.nameOf(c.opp)}, but there's nothing to copy.`);
    c.me.copied = sp; c.me.copyHits = 0; c.me.charge = 0;
    // which stock icon to show: the exact fighter/form he inhaled (a copying Kirby passes on where his copy came from)
    c.me.copiedFrom = c.opp.copiedFrom && c.opp.copied ? c.opp.copiedFrom : E.stockName(c.opp);
    E.announce(c.g, c.me, `Copy Ability! ${E.nameOf(c.me)} gets ${sp.name}!`); E.ustat(c.g, c.me, 'Specials copied');
  } },
};
const VEGGIES = [ // Peach/Daisy's Vegetable pull: [name, chance %, DMG, breaks a Shield]
  ['Smiley Face', 60, 8], ['Bored Face', 10, 8], ['Sleepy Face', 8, 8], ['Shocked Face', 5, 8], ['Laughing Face', 5, 8], ['Winky Face', 7, 8],
  ['Dot-Eyes', 1.5, 13], ['Stitch Face', 1.5, 18], ['Mr. Saturn', 1, 3, true], ['Bob-omb', 1, 24, true]];
Object.assign(HOOKS, {
  greenmissile: { roll: (g, p) => g.rng() < 1 / 8 ? { dmg: p.f.sp.dmg * 2, name: 'Misfire', text: `MISFIRE! ${E.nameOf(p)}'s Green Missile rockets off for double damage!` } : { dmg: p.f.sp.dmg } },
  pkfire: { onUse: c => {
    if (c.won && c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', c.me.copied ? 3 : 3, 3);
    if (c.returned) { E.emit(c.g, 'The Burn comes back too!'); E.addDot(c.g, c.me, c.opp, 'Burn', 3, 3); }
  } },
  sing: { onWin: c => {
    // a fighter who can't act this turn (shield break, Parry, Freeze) is still put to sleep for next turn, so Rest can follow
    if (c.opp.stunT === c.g.T) { c.opp.stunT = c.g.T + 1; c.opp.stunWhy = 'Asleep'; E.emit(c.g, `${E.nameOf(c.opp)} can't act next turn (Asleep).`); E.announce(c.g, c.me, `${E.nameOf(c.opp)} falls asleep!`); }
    else if (E.stun(c.g, c.opp, 'Asleep')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} falls asleep!`);
  } },
  rest: { onLand: c => { E.addDot(c.g, c.opp, c.me, 'Flower', 2, 3); E.makeVuln(c.g, c.me, 'drowsy after Rest'); E.announce(c.g, c.me, `REST! A flower sprouts on ${E.nameOf(c.opp)}!`); } },
  vegetable: { onWin: c => { const r = c.me.roll; if (r && r.name) E.announce(c.g, c.me, `${E.nameOf(c.me)} pulled ${/^[AEIOU]/i.test(r.name) ? 'an' : 'a'} ${r.name}! (${r.dmg} DMG)`); },
    roll: (g, p) => {
    let r = g.rng() * 100;
    const v = VEGGIES.find(x => (r -= x[1]) < 0) || VEGGIES[0];
    return { dmg: v[2], name: v[0], breaks: !!v[3], text: `${E.nameOf(p)} plucks a ${v[0]} (${v[2]} DMG${v[3] ? ', breaks Shields' : ''})!` };
  } },
  drtornado: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', E.RULES.WEAKEN) },
  warlockpunch: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', E.RULES.WEAKEN) },
  boomerang: { onWin: c => { c.me.mem.returnHit = { T: c.g.T + 1, dmg: c.me.f.sp.returnDmg || 4, name: 'Boomerang' }; E.emit(c.g, 'The Boomerang will swing back next turn (Shield to block it).'); } },
  blizzard: { onWin: c => {
    if (c.me.nana) { if (E.stun(c.g, c.opp, 'Frozen')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is frozen solid!`); }
    else E.makeVuln(c.g, c.opp, 'Weakened', E.RULES.WEAKEN);   // Popo alone: no Freeze, the cold Weakens instead
  } },
});
const SPECS = {};
function special(d) {
  if (SPECS[d.id]) return SPECS[d.id];   // Samus and Dark Samus share one Charge Shot
  const sp = { ...d, alt: d.alt ? special(d.alt) : null, winsVs: (d.winsVs || []).map(t => E.CODE[t]), type: E.CODE[d.type], chipVs: (d.chipVs || []).map(t => E.CODE[t]), chargeOn: d.chargeOn ? d.chargeOn.map(t => E.CODE[t]) : null, safeVs: (d.safeVs || []).map(t => E.CODE[t]), ...(HOOKS[d.id] || {}) };
  if (!sp.type) throw new Error('Unknown Special type ' + d.type);
  return (SPECS[d.id] = sp);
}

const ROSTER = DATA.map((d, k) => ({
  id: d.id, no: k + 1, name: d.name, hp: d.hp, atk: d.atk, strike: d.strike,
  grab: { name: d.grab.name, type: E.CODE[d.grab.type] }, grabMult: d.grabMult || (E.CODE[d.grab.type] === E.H ? E.RULES.TETHER_MULT : 1), noPoke: !!d.noPoke,
  ability: d.ability, sp: special(d.special), float: !!d.float, toughGuy: !!d.toughGuy, nana: !!d.nana, tipper: d.tipper || 0, strikeRecoil: d.strikeRecoil || 0, grabRecoil: d.grabRecoil || 0,
  skins: (SKINS[d.id] || []).map(x => ({ id: x.id, name: x.name, display: x.display || null, key: `${d.id}@${x.id}` })), defaultSkin: (SKINS._defaults || {})[d.id] || 'Default',
}));
const BY_ID = Object.fromEntries(ROSTER.map(f => [f.id, f]));
// what the client may see (text only, no hooks)
const PUBLIC = ROSTER.map(f => ({
  id: f.id, no: f.no, name: f.name, hp: f.hp, atk: f.atk, skins: f.skins, defaultSkin: f.defaultSkin, forms: null, battleArt: null,
  strike: f.strike, grab: { name: f.grab.name, type: E.TYPE[f.grab.type], dmg: Math.round(f.atk * f.grabMult) },
  ability: f.ability,
  special: { name: f.sp.name, type: E.TYPE[f.sp.type], dmg: f.sp.dmg ?? null, stages: f.sp.stages || null, text: f.sp.text,
    alt: f.sp.alt ? { name: f.sp.alt.name, type: E.TYPE[f.sp.alt.type], dmg: f.sp.alt.dmg ?? null } : null },
}));
module.exports = { ROSTER, BY_ID, PUBLIC };
