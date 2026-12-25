// Every fighter's kit. Names, numbers and text come from data/kits.json (the kits sheet); the hooks below are what the engine runs.
// Special fields the engine reads: type, dmg | stages, safeVs, maxShieldDmg, maxNoPunish, bomb/blast, copy/copyHits, onLand(c), onWin(c).
'use strict';
const E = require('./engine');
const DATA = require('../data/kits.json');
const SKINS = require('../data/skins.json');   // alternate costumes (art in public/images/skins)

// effects that run when a Special lands (deals damage) or wins its exchange; c = { g, me, opp, won, landed, kind }
// Bury (Splat Roller, Minecart): lands on a fighter who can't act this turn too, but never two turns in a row
function buryOpp(c) { const o = c.opp, T = c.g.T, name = c.name || 'It';
  if (o.stunT === T && o.stunWhy === 'Buried') return E.emit(c.g, `${E.nameOf(o)} was just Buried: ${name} only deals damage.`);
  if (o.stunT === T) { o.stunT = T + 1; o.stunWhy = 'Buried'; E.emit(c.g, `${E.nameOf(o)} can't act next turn (Buried).`); return E.announce(c.g, c.me, `${E.nameOf(o)} is Buried!`); }
  if (E.stun(c.g, o, 'Buried')) E.announce(c.g, c.me, `${E.nameOf(o)} is Buried!`);
}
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
    if (sp.copy || sp.bonus || sp.nocopy) return E.emit(c.g, `${E.nameOf(c.me)} inhales ${E.nameOf(c.opp)}, but there's nothing to copy.`);
    // some Specials have their own Kirby version (Luma Shot → Star Bits)
    c.me.copied = sp.kirbyCopy || sp; c.me.copyHits = 0; c.me.charge = 0; c.me.waft = 0;
    // Pac-Man: Kirby gets the whole Bonus Fruit ladder, starting from Cherry
    const base = c.opp.copied || c.opp.f.sp; if (base.ladder) { c.me.copied = base; c.me.arm = 0; c.me.mem.ladderFresh = true; }   // no climb on the turn he copies
    if (sp.pikminThrow) { c.me.pikmin = []; c.me.pluckI = 0; E.emit(c.g, `${E.nameOf(c.me)} has no Pikmin yet: every win plucks one.`); }   // Kirby's own Pikmin, plucked from scratch
    // which stock icon to show: the exact fighter/form he inhaled (a copying Kirby passes on where his copy came from)
    c.me.copiedFrom = c.opp.copiedFrom && c.opp.copied ? c.opp.copiedFrom : E.stockName(c.opp);
    E.announce(c.g, c.me, `Copy Ability! ${E.nameOf(c.me)} gets ${c.me.copied.name}!`); E.ustat(c.g, c.me, 'Specials copied');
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
  rest: { onLand: c => { E.addDot(c.g, c.opp, c.me, 'Flower', 2, 3); E.makeVuln(c.g, c.me, 'Drowsy'); E.announce(c.g, c.me, `REST! A flower sprouts on ${E.nameOf(c.opp)}!`); } },
  vegetable: { roll: (g, p) => {
    let r = g.rng() * 100;
    const v = VEGGIES.find(x => (r -= x[1]) < 0) || VEGGIES[0];
    return { dmg: v[2], name: v[0], breaks: !!v[3], text: `${E.nameOf(p)} plucks a ${v[0]} (${v[2]} DMG${v[3] ? ', breaks Shields' : ''})!` };
  } },
  drtornado: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', E.RULES.WEAKEN) },
  warlockpunch: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', E.RULES.WEAKEN) },
  boomerang: { onWin: c => { c.me.mem.returnHit = { T: c.g.T + 1, dmg: c.me.f.sp.returnDmg || 4, name: 'Boomerang' }; E.emit(c.g, 'The Boomerang will swing back next turn (Shield to block it).'); } },
  // Flare Blade: Roy's Burns by charge; Chrom's costs recoil by charge (both checked before the charge is spent)
  flareblade: { onLand: c => { const t = (c.me.f.sp.burnByStage || [])[c.me.charge]; if (t) E.addDot(c.g, c.opp, c.me, 'Burn', 3, t); },
    onUse: c => { const r = (c.me.f.sp.recoilByStage || [])[c.me.charge]; if (r) E.hit(c.g, c.me, c.me, r, 'recoil'); } },
  // Judge: 1-9, never the same number twice in a row
  judge: {
    roll: (g, p) => {
      const opts = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => n !== p.mem.lastJudge), n = opts[Math.floor(g.rng() * opts.length)];
      p.mem.lastJudge = n; const J = JUDGE[n];
      return { dmg: J.dmg, name: `Judge ${n}`, judge: n, text: `${E.nameOf(p)} rolls a ${n}!` };
    },
    onUse: c => { const r = c.me.roll; if (r && JUDGE[r.judge].recoil) E.hit(c.g, c.me, c.me, JUDGE[r.judge].recoil, 'Judge 1 recoil'); },
    onLand: c => {
      const r = c.me.roll, J = r && JUDGE[r.judge]; if (!J) return;
      if (J.shield) E.shieldDmg(c.g, c.opp, J.shield, 'Judge 3');
      if (J.burn) E.addDot(c.g, c.opp, c.me, 'Burn', J.burn[0], J.burn[1]);
      if (J.heal) E.heal(c.g, c.me, J.heal, 'Judge 7');
      if (J.freeze && E.stun(c.g, c.opp, 'Frozen')) E.announce(c.g, c.me, `Judge 8! ${E.nameOf(c.opp)} is frozen solid!`);
    } },
  paralyzer: { onUse: c => {
    if (c.won && c.landed && E.stun(c.g, c.opp, 'Paralyzed')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is paralyzed!`);
    if (c.returned && E.stun(c.g, c.me, 'Paralyzed')) E.announce(c.g, c.opp, `The Paralyzer bounces back! ${E.nameOf(c.me)} is paralyzed!`);
  } },
  chomp: { altWhen: p => p.waft >= 10, onWin: c => E.heal(c.g, c.me, 2, 'Chomp') },
  waft: { onUse: c => { c.me.waft = 0; E.announce(c.g, c.me, 'WAFT!'); } },
  ikecounter: { onWin: c => E.addDot(c.g, c.opp, c.me, 'Burn', 2, 2) },
  c4: { bomb: true, bonus: true },
  vision: { crit: { chance: 1 / 3, mult: 1.2, name: 'Reading the Future' } },
  wildgunman: { roll: (g, p) => {
    const opts = GUNMEN.filter(x => x.id !== p.mem.lastGunman), G = opts[Math.floor(g.rng() * opts.length)];
    p.mem.lastGunman = G.id;
    return { dmg: G.dmg, name: G.name, hits: G.hits || 0, gun: G.id, text: `${E.nameOf(p)} summons the ${G.name} gunman (${G.hits ? `${G.hits} shots, ${G.dmg} total` : `${G.dmg} DMG`})!` };
  }, onLand: c => { const r = c.me.roll; if (!r) return;
    if (r.gun === 'sombrero') E.addDot(c.g, c.opp, c.me, 'Burn', 1, 2);
    if (r.gun === 'tall') E.makeVuln(c.g, c.opp, 'Weakened', 1, 2); } },
  // Ryu / Ken: a powered Hadoken / Shoryuken Burns on a win, then the power is spent
  hadoken: { poweredBonus: 5, onUse: c => { if (c.me.powered && c.won && c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 2, 1); if (c.me.powered) E.emit(c.g, 'The power-up is spent.'); c.me.powered = false; } },
  shoryuken: { poweredBonus: 5, onUse: c => { if (c.me.powered && c.won && c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 2, 1); if (c.me.powered) E.emit(c.g, 'The power-up is spent.'); c.me.powered = false; } },
  crossslash: { altWhen: p => p.limit >= 100 },
  limitcrossslash: { onUse: c => { c.me.limit = 0; E.announce(c.g, c.me, 'LIMIT CROSS SLASH!'); } },
  countersurge: { surge: true },
  witchtime: { onWin: c => { if (E.stun(c.g, c.opp, 'Slowed')) E.announce(c.g, c.me, 'WITCH TIME!'); E.makeVuln(c.g, c.opp, 'Weakened', 1, 3); } },
  // Bury can land on a fighter who is dizzy or paralyzed this turn (they stay stuck next turn), but never twice in a row
  splatroller: { onWin: c => buryOpp(c) },
  straightlunge: { altWhen: p => p.power >= E.RULES.POWER_MAX, onUse: c => E.makeVuln(c.g, c.me, 'Weakened', 1, 2) },
  kouppercut: { onUse: c => { c.me.power = 0; c.me.mem.usedKO = true; E.announce(c.g, c.me, 'KO UPPERCUT!'); } },
  substitute: { onPick: c => { c.me.mem.halfLoss = 'Substitute'; } },
  barrier: { dual: true },
  galaxian: { onLand: c => E.makeVuln(c.g, c.opp, 'Weakened', 1, 2) },
  bell: { onLand: c => { if (E.stun(c.g, c.opp, 'Stunned')) E.announce(c.g, c.me, `Ding! ${E.nameOf(c.opp)} is stunned!`); } },
  nosferatu: { onLand: c => { const dealt = c.g.dealtX ? c.g.dealtX[c.g.p.indexOf(c.me)] : 0; if (dealt > 0) E.heal(c.g, c.me, Math.max(1, Math.round(dealt / 2)), 'Nosferatu'); } },   // heals back half what it dealt
  wolfflash: { roll: (g, p) => g.rng() < 1 / 4 ? { dmg: Math.round(p.f.sp.dmg * 1.75), name: 'Sweet Spot', text: `SWEET SPOT! ${E.nameOf(p)}'s Wolf Flash hits clean for 1.75x!` } : { dmg: p.f.sp.dmg } },
  pocket: { pocketSys: true, absorbs: true },
  leafshield: { altWhen: p => p.leaves > 0, onUse: c => { c.me.leaves = 4; E.announce(c.g, c.me, 'Leaf Shield! 4 leaves spin up.'); } },
  leafthrow: { leafThrow: true, onUse: c => { E.emit(c.g, `${E.nameOf(c.me)} throws the Leaf Shield (${c.me.leaves} leaves).`); c.me.leaves = 0; } },
  deepbreathing: { buff: true, onWin: c => { E.heal(c.g, c.me, 4, 'Deep Breathing'); c.me.buffFrom = c.g.T + 1; c.me.buffT = c.g.T + 3; E.announce(c.g, c.me, `${E.nameOf(c.me)} breathes deep: +25% damage for 3 turns!`); } },
  lumashot: { needsLuma: true, onPick: c => { c.me.mem.noSplit = true; } },
  withdraw: { onWin: c => E.makeVuln(c.g, c.opp, 'Weakened', 1, 2) },
  pkfreeze: { onPick: c => E.makeVuln(c.g, c.me, 'Weakened', 1, 3, c.g.T, 2), onWin: c => { if (c.landed && E.stun(c.g, c.opp, 'Frozen')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is frozen solid!`); } },
  // Pikmin Throw: the lead Pikmin is thrown (and gone); its effect happens when it lands
  monkeyflip: { onWin: c => E.makeVuln(c.g, c.opp, 'Weakened', 1, 2) },
  monkeykick: { onWin: c => E.makeVuln(c.g, c.opp, 'Weakened', 1, 2) },
  pikminthrow: { pikminThrow: true, onUse: c => {
    const k = c.me.pikmin && c.me.pikmin.shift(); c.me.mem.threw = true; if (!k) return;
    E.emit(c.g, `${E.nameOf(c.me)} throws his ${k.charAt(0).toUpperCase() + k.slice(1)} Pikmin.`);
    if (!c.landed) return;
    if (k === 'red') E.addDot(c.g, c.opp, c.me, 'Burn', 2, 2);
    if (k === 'yellow') E.makeVuln(c.g, c.opp, 'Weakened', 1, 2);
    if (k === 'white') E.addDot(c.g, c.opp, c.me, 'Poison', 2, 4);
  } },
  blizzard: { onWin: c => {
    if (c.me.nana) { if (E.stun(c.g, c.opp, 'Frozen')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is frozen solid!`); }
    else E.makeVuln(c.g, c.opp, 'Weakened', E.RULES.WEAKEN);   // Popo alone: no Freeze, the cold Weakens instead
  } },
});
// ---------- Ridley to Hero ----------
const sleepOpp = (c, by) => {   // like Sing: a fighter who can't act this turn is still put to sleep for next turn
  if (c.opp.stunT === c.g.T) { c.opp.stunT = c.g.T + 1; c.opp.stunWhy = 'Asleep'; E.emit(c.g, `${E.nameOf(c.opp)} can't act next turn (Asleep).`); E.announce(c.g, c.me, `${E.nameOf(c.opp)} falls asleep!`); }
  else if (E.stun(c.g, c.opp, 'Asleep')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} falls asleep!`);
};
const instaKO = (c, hp, name) => { if (c.opp.hp > 0 && c.opp.hp <= hp) { if (c.g.rng() < 1 / 6) { c.opp.hp = 0; E.announce(c.g, c.me, `${name}! ${E.nameOf(c.opp)} is KO'd instantly!`); E.ustat(c.g, c.me, `${name} KOs`); } else E.emit(c.g, `${name} fails to KO (1 in 6).`); } };
const HOCUS = [ // Hocus Pocus rolls: [id, name, chance %, good/bad]
  ['mega', 'Mega Mushroom', 4.88], ['invincible', 'Invincible', 1.22], ['mpcharge', 'MP Charge', 3.96],
  ['timer', 'Timer', 6.1], ['mpdrain', 'MP Drain', 6.1], ['poison', 'Poison', 6.1], ['sleep', 'Sleep', 6.1], ['mini', 'Mini Mushroom', 5.49], ['flower', 'Flower', 6.1],
  ['invisible', 'Invisible', 6.1], ['spell', 'a spell', 47.85]];
Object.assign(HOOKS, {
  flamenova: { onWin: c => { if (c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 2, 2); } },
  ewgf: { onWin: c => { if (E.stun(c.g, c.opp, 'Paralyzed')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is paralyzed!`); } },
  firaga: { onWin: c => { if (c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 2, 2); } },
  thundaga: { onWin: c => E.makeVuln(c.g, c.opp, 'Weakened', 1, 3, c.g.T + 1, 1) },
  blizzaga: { onWin: c => { if (E.stun(c.g, c.opp, 'Frozen')) E.announce(c.g, c.me, `${E.nameOf(c.opp)} is frozen solid!`); } },
  minecart: { altWhen: p => (p.inv || []).includes('iron') && (p.inv || []).includes('gold'), onWin: c => buryOpp(c) },
  // Redstone-Powered Minecart uses up 1 Iron and 1 Gold whatever happens
  redstonecart: { onUse: c => { for (const m of ['iron', 'gold']) { const k = c.me.inv.lastIndexOf(m); if (k >= 0) c.me.inv.splice(k, 1); } E.emit(c.g, `${E.nameOf(c.me)} uses 1 Iron and 1 Gold.`); } },
  powerdunk: { altWhen: p => p.goMode },
  failnaught: { failnaught: true, onUse: c => { c.me.mem.failWas = c.me.failBoost; c.me.failBoost = false; },
    onWin: c => { if (!c.me.failBoost) { c.me.failBoost = true; E.emit(c.g, `${E.nameOf(c.me)}'s next Failnaught is Powered Up (+4, +2 Shield DMG).`); } } },
  areadbhar: { roll: (g, p) => g.rng() < 1 / 5 ? { dmg: Math.round(13 * 1.2), sweet: true, name: 'Sweet Spot', text: 'SWEET SPOT! Areadbhar hits clean for 1.2x!' } : { dmg: 13 } },
  aymr: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', 1, 4, c.g.T + 1, 1) },
  megawattpunch: { onUse: c => E.makeVuln(c.g, c.me, 'Weakened', 1, 4, c.g.T + 1, 1) },
  dragonpunch: { dragon: true, onUse: c => { c.me.mem.dragonUsed = c.me.dragonUp; },
    onWin: c => { if (c.me.mem.dragonUsed && c.landed) { E.announce(c.g, c.me, 'Powered-up Dragon Punch!'); E.addDot(c.g, c.opp, c.me, 'Burn', 2, 2); } } },
  holywater: { onWin: c => { if (c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 3, 2); } },
  revenge: { onWin: c => { if (!c.me.revenge) { c.me.revenge = true; E.announce(c.g, c.me, `Revenge! ${E.nameOf(c.me)}'s next win is Powered Up (1.8x)!`); } } },
  rebelsguard: { altWhen: p => p.arsene, onWin: c => { if (!c.me.f.rebel || c.me.arsene) return; const n = c.oppPow * E.RULES.REBEL_GUARD; c.me.rebel = Math.min(100, c.me.rebel + n);
    E.emit(c.g, `Rebel's Guard absorbs ${c.oppName}: +${Math.round(n * 10) / 10}% Rebellion (${Math.floor(c.me.rebel)}%).`); } },
  tetrakarn: { dual: true },
  // Hero's spells
  flameslash: { onWin: c => { if (c.landed) E.addDot(c.g, c.opp, c.me, 'Burn', 2, 3); } },
  // freezes a fighter who's dizzy this turn too (Shield break, Parry...) so they stay stuck next turn; never freezes twice in a row
  kacrackle: { onWin: c => { const o = c.opp, T = c.g.T;
    if (o.stunT === T && o.stunWhy === 'Frozen') return E.emit(c.g, `${E.nameOf(o)} was just Frozen: Kacrackle Slash only deals damage.`);
    if (o.stunT === T) { o.stunT = T + 1; o.stunWhy = 'Frozen'; E.emit(c.g, `${E.nameOf(o)} can't act next turn (Frozen).`); return E.announce(c.g, c.me, `${E.nameOf(o)} is frozen solid!`); }
    if (E.stun(c.g, o, 'Frozen')) E.announce(c.g, c.me, `${E.nameOf(o)} is frozen solid!`); } },
  hatchetman: { breakOnly: true, onWin: c => { if (c.kind !== 'poke' && c.oppType === E.U && !E.dizzy(c.g, c.opp)) { E.announce(c.g, c.me, `Hatchet Man shatters the Shield!`); c.opp.mem.breakAfter = false; E.breakShield(c.g, c.opp); } } },
  // Snooze: sleeps the opponent on a win, and in a clash with a Strike (nothing lands, but they fall asleep); reflected or Parried, it puts Hero to sleep
  snooze: { onUse: c => {
    if (c.won || (!c.lost && c.oppType === E.S)) return sleepOpp(c);
    if (c.returned && E.stun(c.g, c.me, 'Asleep')) E.announce(c.g, c.opp, `Snooze bounces back! ${E.nameOf(c.me)} falls asleep!`);
  } },
  whack: { onWin: c => instaKO(c, 30, 'Whack') },
  thwack: { onWin: c => instaKO(c, 40, 'Thwack') },
  kamikazee: { onUse: c => { E.announce(c.g, c.me, `KAMIKAZEE! ${E.nameOf(c.me)} goes down with it!`); c.me.hp = 0; (c.g.kami = c.g.kami || []).push(c.g.p.indexOf(c.me)); } },
  oomph: { onUse: c => {   // the Power Up happens win, lose or whiff
    c.me.oomphFrom = c.g.T + 1; c.me.oomphT = c.g.T + E.RULES.OOMPH_TURNS; E.announce(c.g, c.me, `Oomph! Powered Up for ${E.RULES.OOMPH_TURNS} turns.`); } },
  psycheup: { onWin: c => { if (c.me.psyche) return E.emit(c.g, 'Already Psyched Up: no extra effect.'); c.me.psyche = true; E.announce(c.g, c.me, 'Psyche Up! The next Strike win does 1.5x.'); } },
  bounce: { onUse: c => { c.me.bounceFrom = c.g.T + 1; c.me.bounceT = c.g.T + 2; E.emit(c.g, `${E.nameOf(c.me)} is covered by Bounce: Projectiles that beat him in the next 2 turns are reflected.`); } },
  heal: { onWin: c => E.heal(c.g, c.me, 11, 'Heal') },
  hocuspocus: { hocus: true,
    roll: (g, p) => {
      let r = g.rng() * 100; const h = HOCUS.find(x => (r -= x[2]) < 0) || HOCUS[HOCUS.length - 1];
      if (h[0] === 'spell') { const sp = p.f.sp, x = weightedSpell(g, sp.spells.filter(v => v.id !== 'hocuspocus')), spell = sp.spellById[x.id];
        return { dmg: 0, spell, name: spell.name, hocus: true, text: `Hocus Pocus turns into ${spell.name}!` }; }
      return { dmg: 0, effect: h[0], name: h[1], hocus: true, text: `Hocus Pocus rolls ${h[1]} (happens win or lose).` };
    },
    // effects happen whatever the exchange did (win, loss, whiff or block); a rolled spell plays as that spell instead
    onUse: c => { const r = c.me.roll; if (!r || !r.effect) return; const g = c.g, me = c.me, T = g.T;
      E.announce(g, me, `Hocus Pocus: ${r.name}!`); E.ustat(g, me, 'Hocus Pocus effects');
      if (r.effect === 'mega') me.size = { add: E.RULES.SIZE_ADD, from: T + 1, to: T + E.RULES.SIZE_TURNS, name: 'Mega Mushroom' };
      if (r.effect === 'mini') me.size = { add: -E.RULES.SIZE_ADD, from: T + 1, to: T + E.RULES.SIZE_TURNS, name: 'Mini Mushroom' };
      if (r.effect === 'invincible') { me.invincFrom = T + 1; me.invincT = T + E.RULES.INVINC_TURNS; }
      if (r.effect === 'mpcharge') { me.mp = E.RULES.MP_MAX; E.emit(g, `MP fully restored (${me.mp}).`); }
      if (r.effect === 'mpdrain') { me.mp = 0; E.emit(g, 'All MP drained.'); }
      if (r.effect === 'timer') E.makeVuln(g, me, 'Weakened', 1, 3, T + 1, 2);
      if (r.effect === 'poison') E.addDot(g, me, me, 'Poison', 3, 2);
      if (r.effect === 'sleep') E.stun(g, me, 'Asleep');
      if (r.effect === 'flower') E.addDot(g, me, me, 'Flower', 2, 2);
      if (r.effect === 'invisible') { g.invisT = T + 1; E.emit(g, 'Next turn both fighters act at random (Strike, Grab or Shield).'); }
    } },
});
function weightedSpell(g, list) { const tot = list.reduce((a, x) => a + x.odds, 0); let r = g.rng() * tot; for (const x of list) if ((r -= x.odds) < 0) return x; return list[list.length - 1]; }
const JUDGE = { 1: { dmg: 2, recoil: 12 }, 2: { dmg: 4 }, 3: { dmg: 6, shield: 2 }, 4: { dmg: 8 }, 5: { dmg: 10 }, 6: { dmg: 10, burn: [1, 2] }, 7: { dmg: 14, heal: 4 }, 8: { dmg: 13, freeze: true }, 9: { dmg: 32 } };
const GUNMEN = [{ id: 'leader', name: 'Leader', dmg: 10 }, { id: 'blacksuit', name: 'Black Suit', dmg: 9 }, { id: 'sombrero', name: 'Sombrero', dmg: 11 }, { id: 'short', name: 'Short', dmg: 8, hits: 2 }, { id: 'tall', name: 'Tall', dmg: 8 }];
const SPECS = {};
const POCKET_USE = c => { E.emit(c.g, `${E.nameOf(c.me)} empties the Pocket.`); c.me.pocket = null; };
function special(d) {
  const key = d.key || d.id;
  if (SPECS[key]) return SPECS[key];   // Samus and Dark Samus share one Charge Shot
  const sp = { ...d, fruitSets: d.fruitSets ? d.fruitSets.map((set, n) => set.map(v => special({ key: (d.key || d.id) + ':' + v.id, ...v }))) : null, kirbyCopy: d.kirbyCopy ? special(d.kirbyCopy) : null, alt: d.alt ? special(d.alt) : null, variants: d.variants ? d.variants.map(v => special({ key: (d.key || d.id) + ':' + v.id, ...v })) : null, arms: d.arms ? d.arms.map(v => special(v)) : null, spellById: d.spells ? Object.fromEntries(d.spells.map(v => [v.id, special(v)])) : null, beatsVs: (d.beatsVs || []).map(t => E.CODE[t]), losesVs: (d.losesVs || []).map(t => E.CODE[t]), whiffVs: (d.whiffVs || []).map(t => E.CODE[t]), winsVs: (d.winsVs || []).map(t => E.CODE[t]), type: E.CODE[d.type], chipVs: (d.chipVs || []).map(t => E.CODE[t]), chargeOn: d.chargeOn ? d.chargeOn.map(t => E.CODE[t]) : null, safeVs: (d.safeVs || []).map(t => E.CODE[t]), ...(HOOKS[d.id] || {}) };
  if (!sp.type) throw new Error('Unknown Special type ' + d.type);
  return (SPECS[key] = sp);
}

function fighter(d, k, base = d) {
  return {
  id: base.id, no: k + 1, name: base.name, hp: base.hp, atk: d.atk, strike: d.strike, formName: d.formName || null, artKey: d.artKey || null, pikminSys: d.pikminSys || null,
  grab: { name: d.grab.name, type: E.CODE[d.grab.type] }, grabMult: d.grabMult || (E.CODE[d.grab.type] === E.H ? E.RULES.TETHER_MULT : 1), noPoke: !!d.noPoke,
  ability: d.ability, sp: special(d.special), float: !!d.float, toughGuy: !!d.toughGuy, nana: !!d.nana, tipper: d.tipper || 0, strikeRecoil: d.strikeRecoil || 0, grabRecoil: d.grabRecoil || 0, aura: !!d.aura, grabPockets: !!d.grabPockets, luma: !!d.luma, powerMeter: !!d.powerMeter, strikeShieldDmg: d.strikeShieldDmg || 0, levin: d.levin || null, arts: !!d.arts, clownCar: !!d.clownCar, limit: !!d.limit, bulletArts: !!d.bulletArts, inkTank: !!d.inkTank, belly: !!d.belly, rebel: !!d.rebel, arseneStrike: d.arseneStrike || null, mpSys: !!d.mpSys, strikes: d.strikes || null, armSys: !!d.armSys, craft: !!d.craft, winged: !!d.winged, rage: !!d.rage, rageGrab: d.rageGrab || null, foresight: !!d.foresight, strikeNoTool: d.strikeNoTool || null,
  skins: (SKINS[base.id] || []).map(x => ({ id: x.id, name: x.name, display: x.display || null, key: `${base.id}@${x.id}` })), defaultSkin: (SKINS._defaults || {})[base.id] || 'Default',
  };
}
// Pokémon Trainer: one fighter per Pokémon (shared HP, name and costumes); the engine swaps between them
const ROSTER = DATA.map((d, k) => {
  if (!d.forms) return fighter(d, k);
  const forms = d.forms.map(fd => fighter({ ...fd, ability: d.ability }, k, d));
  forms.forEach(f => { f.forms = forms; });
  return forms[0];
});
const BY_ID = Object.fromEntries(ROSTER.map(f => [f.id, f]));
// what the client may see (text only, no hooks)
const kitText = f => ({
  atk: f.atk, strike: f.strike, grab: { name: f.grab.name, type: E.TYPE[f.grab.type], dmg: Math.round(f.atk * f.grabMult) },
  special: { name: f.sp.name, type: f.sp.typeLabel || (f.sp.menuSys ? '???' : E.TYPE[f.sp.type]), dmg: f.sp.dmg ?? null, stages: f.sp.stages || null, text: f.sp.text,
    alt: f.sp.alt ? { name: f.sp.alt.name, type: E.TYPE[f.sp.alt.type], dmg: f.sp.alt.dmg ?? null, text: f.sp.alt.text } : null,
    kirby: f.sp.kirbyCopy ? { name: f.sp.kirbyCopy.name, type: E.TYPE[f.sp.kirbyCopy.type], dmg: f.sp.kirbyCopy.dmg ?? null, text: f.sp.kirbyCopy.text } : null,
    variants: f.sp.variants ? f.sp.variants.map(v => ({ name: v.name, type: E.TYPE[v.type], dmg: v.dmg ?? null })) : null,
    fruitSets: f.sp.fruitSets ? f.sp.fruitSets.map(set => set.map(v => ({ name: v.name, dmg: v.dmg }))) : null,
    spells: f.sp.spells ? f.sp.spells.map(v => ({ name: v.name, type: E.TYPE[E.CODE[v.type]], dmg: v.dmg ?? null, mp: v.mp, odds: v.odds, text: v.text })) : null,
    // versions with their own text: Byleth's weapons, Min Min's ARMs
    versions: (f.sp.arms || (f.sp.variants && f.sp.variants.some(v => v.text) ? f.sp.variants : null) || []).map(v => ({ name: v.name, type: E.TYPE[v.type], dmg: v.dmg ?? null, text: v.text })) },
});
const ART = require('../data/art.json');
// extra in-battle sprites the Studio can frame (Joker with Arsène, base and each costume): '<id>#<tag>' and '<id>@<skin>#<tag>'
const TAGS = { arsene: 'with Arsène' };
const battleArt = f => { const out = [];
  for (const k of Object.keys(ART)) { const m = k.match(/^([^@#]+)(?:@([^#]+))?#(.+)$/); if (!m || m[1] !== f.id || !TAGS[m[3]]) continue;
    const sk = m[2] && f.skins.find(x => x.id === m[2]); out.push({ key: k, name: `${sk ? sk.name : f.defaultSkin || 'Default'} ${TAGS[m[3]] || m[3]}` }); }
  return out.length ? out : null; };
// official Super Smash Bros. Ultimate fighter numbers; echo fighters share their original's number with ϵ
const SMASH_NO = { mario: '1', dk: '2', link: '3', samus: '4', dsamus: '4ϵ', yoshi: '5', kirby: '6', fox: '7', pikachu: '8', luigi: '9', ness: '10', falcon: '11', jiggly: '12',
  peach: '13', daisy: '13ϵ', bowser: '14', ics: '15', sheik: '16', zelda: '17', doc: '18', pichu: '19', falco: '20', marth: '21', lucina: '21ϵ', ylink: '22', ganon: '23',
  mewtwo: '24', roy: '25', chrom: '25ϵ', gnw: '26', mk: '27', pit: '28', dpit: '28ϵ', zss: '29', wario: '30', snake: '31', ike: '32', pt: '33–35', diddy: '36', lucas: '37',
  sonic: '38', dedede: '39', olimar: '40', lucario: '41', rob: '42', tlink: '43', wolf: '44', villager: '45', megaman: '46', wft: '47', rosa: '48', mac: '49', greninja: '50',
  palutena: '54', pacman: '55', robin: '56', shulk: '57', bjr: '58', duckhunt: '59', ryu: '60', ken: '60ϵ', cloud: '61', corrin: '62', bayo: '63', inkling: '64',
  ridley: '65', simon: '66', richter: '66ϵ', krool: '67', isabelle: '68', incin: '69', plant: '70', joker: '71', hero: '72', banjo: '73', terry: '74', byleth: '75', minmin: '76', steve: '77', seph: '78', pyra: '79–80', kazuya: '81', sora: '82' };
const PUBLIC = ROSTER.map(f => ({
  id: f.id, no: f.no, smashNo: SMASH_NO[f.id] || String(f.no), name: f.name, hp: f.hp, skins: f.skins, defaultSkin: f.defaultSkin, battleArt: battleArt(f), ability: f.ability,
  forms: f.forms ? f.forms.map(x => ({ name: x.formName, key: x.artKey })) : null,
  formKits: f.forms ? f.forms.map(x => ({ name: x.formName, ...kitText(x) })) : null,
  ...kitText(f),
}));
module.exports = { ROSTER, BY_ID, PUBLIC };
