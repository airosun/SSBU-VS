// Every fighter's kit. Names, numbers and player-facing text come from data/kits.json (the reviewed kits sheet);
// the hooks below are what the engine runs. Hooks: res.gain/onTurnEnd/onHitTaken/winBonus/takeMod/onWin,
// sig.bonus/onUse/onWin/onLose/after/safeFrom/sigSafeFrom/losesTo/loseReduce/clashImmune/needs,
// passive.winBonus/onWin/onLose/onTie/clashImmune/clashFull/clashReduce/takeMod/shieldCost/shieldMult/grabPenalty/crit/onLethal/fsShieldProof,
// fs.dmg/rider/noBreak.
'use strict';
const E = require('./engine');
const DATA = require('../data/kits.json');
const SKINS = require('../data/skins.json');   // alternate costumes (art in public/images/skins)
const { S, T, U, addRes, heal, burn, lock, force, stun, announce, ustat, drainFs, shieldDmg, breakShield, selfDmg, delayed } = E;
const TY = { Smash: S, Grab: T, Shield: U };

const basic = (c, t) => c.act && c.act.kind === 'basic' && c.act.type === t;
const used = (c, t) => c.act && c.act.type === t && (c.act.kind === 'basic' || c.act.kind === 'sig');
const won = (c, t) => c.res === 'win' && (!t || used(c, t));
const both = (c, t) => c.act.type === t && c.oppAct.type === t && c.act.kind !== 'fs' && c.oppAct.kind !== 'fs';
const low = p => p.hp < p.maxHp / 2;
const third = p => p.hp < p.maxHp / 3;
// common shapes
// timed gains: the engine skips them on a turn the fighter uses their Signature
const timed = fn => Object.assign(fn, { timed: true });
const every = n => timed(c => c.T % n === 0 ? 1 : 0);
const perTurn = timed(() => 1);
const onBasic = (...ts) => c => ts.some(t => basic(c, t)) ? 1 : 0;
const onWin = t => c => won(c, t) ? 1 : 0;
const onHit = c => c.hit ? 1 : 0;
const winB = (t, n) => c => used(c, t) ? (typeof n === 'function' ? n(c) : n) : 0;
const tieDeal = (t, n, why) => c => { if (both(c, t)) selfDmg(c.g, c.opp, typeof n === 'function' ? n(c) : n, why, c.me); };
const moveBurns = (from, to, g, frac = 1) => {
  let n = 0;
  for (const b of from.burns) { const x = Math.ceil(b.x * frac); if (x > 0) { to.burns.push({ ...b, x, start: g.T + 1, by: g.p.indexOf(from) }); n++; } if (frac === 1) b.left = 0; }
  from.burns = from.burns.filter(b => b.left > 0);
  if (n) E.emit(g, `${E.nameOf(from)} turns the damage over time back on ${E.nameOf(to)}.`);
};
// a resource that is lost when it runs out and comes back after N turns (Luma, Nana, bombs)
const comeback = (key, turns, refill) => c => {
  const p = c.me;
  if (p.res === 0 && !p.mem[key]) p.mem[key] = c.T + turns;
  if (p.res === 0 && p.mem[key] && c.T >= p.mem[key]) { p.mem[key] = 0; addRes(c.g, p, refill || p.maxRes, 'back'); }
};

// Hero's menu spell (Kaboom 40% · Psyche Up 25% · Thwack 25% · Kamikaze 10%)
const SPELL_TIP = { Kaboom: '+10 damage', Thwack: '1/8 KO under 40 HP, else +2', 'Psyche Up': 'your next win deals +8', Kamikaze: '40 damage to both fighters' };
function heroOffer(g) { const r = g.rng(); return r < 0.4 ? 'Kaboom' : r < 0.65 ? 'Psyche Up' : r < 0.9 ? 'Thwack' : 'Kamikaze'; }
const HOOKS = {
  banjo: {
    sig: { bonus: 5, onUse: c => { c.me.mem.armorT = c.T; c.me.mem.armor = 4; } },
    passive: { onTie: tieDeal(U, 4, 'Rear Egg') },
    fs: { rider: c => addRes(c.g, c.me, 2, 'Jinjonator') },
  },
  bayo: {
    res: { gain: onBasic(S) },
    sig: { bonus: 0, onWin: c => { c.me.buff = { name: 'Witch Time', bonus: 6, until: c.T + 3, uses: 1 }; announce(c.g, c.me, 'Witch Time!'); } },
    passive: { clashFull: true },
  },
  bowser: {
    res: { gain: onHit },
    sig: { bonus: 6, onUse: c => { c.me.mem.armorT = c.T; c.me.mem.armor = 4; } },
    passive: { takeMod: (c, d) => d > 0 && d < 8 ? Math.max(0, d - 2) : d },
  },
  bjr: {
    res: { gain: every(3), takeMod: (c, d) => { if (c.me.res > 0 && d > 0) { c.me.res--; return Math.max(0, d - 2); } return d; } },
    sig: { onUse: c => { delayed(c.g, c.opp, 8, c.T + 1, c.me, 'Mechakoopa', [U]); E.emit(c.g, 'A Mechakoopa waddles toward the opponent!'); } },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T)) addRes(c.g, c.me, 1, 'Clown Car'); } },
    fs: { rider: c => { c.opp.mem.weaken = 4; E.emit(c.g, `${E.nameOf(c.opp)} is Weakened: their next win deals 4 less.`); } },
  },
  byleth: {
    res: { gain: perTurn },
    sig: { bonus: 4, onWin: c => shieldDmg(c.g, c.opp, 1, 'Areadbhar') },
    passive: { onLethal: c => { if (!c.me.mem.pulsed) { c.me.mem.pulsed = true; c.me.hp = 1; announce(c.g, c.me, 'Divine Pulse! Byleth turns back time and survives at 1 HP!'); ustat(c.g, c.me, 'Divine Pulse'); } } },
  },
  falcon: {
    res: { gain: onBasic(S, T) },
    sig: { bonus: 14 },
    passive: { winBonus: winB(S, c => { const h = c.me.hist[c.me.hist.length - 1]; return h && h.res === 'win' && h.type === S ? 6 : 2; }) },
  },
  chrom: {
    res: { gain: onBasic(S) },
    sig: { bonus: 6, safeFrom: [U], after: c => selfDmg(c.g, c.me, 3, 'Soaring Slash recoil') },
    passive: { winBonus: winB(U, c => c.me.res) },
  },
  cloud: {
    res: { gain: c => c.hit || basic(c, S) ? 1 : 0 },
    sig: { bonus: 10 },
    passive: { winBonus: winB(S, c => c.me.res >= c.me.maxRes ? 3 : 0) },
  },
  corrin: {
    res: { gain: onWin(T) },
    sig: { bonus: 4, onWin: c => drainFs(c.g, c.opp, 1, 'Counter Surge') },
    passive: { winBonus: winB(T, c => c.me.res) },
  },
  daisy: {
    res: { gain: every(2) },
    sig: { bonus: 5, loseReduce: 3 },
    passive: { winBonus: winB(U, 3) },
    fs: { rider: c => heal(c.g, c.me, 12, 'Daisy Blossom') },
  },
  peach: {
    res: { gain: every(2) },
    sig: { bonus: c => { if (c.g.rng() < 1 / 8) { announce(c.g, c.me, 'Stitchface!'); return 8; } return 3; } },
    passive: { onWin: c => { if (used(c, U)) heal(c.g, c.me, 4, 'Float'); } },
    fs: { rider: c => heal(c.g, c.me, 12, 'Peach Blossom') },
  },
  dpit: {
    res: { gain: onWin(S) },
    sig: { bonus: 3, safeFrom: [U], onWin: c => shieldDmg(c.g, c.opp, 2, 'Electroshock Arm') },
    passive: { winBonus: winB(U, 2), onWin: c => { if (used(c, U)) addRes(c.g, c.me, 1, 'Dark Rebellion'); } },
  },
  dsamus: {
    res: { gain: perTurn },
    sig: { spendAll: true, bonus: c => 3 * (c.me.mem.sigSpent || 0), copyBonus: 9, onWin: c => { if ((c.me.mem.sigSpent || 0) >= 5) burn(c.g, c.opp, 3, 2, c.me, 'Phazon', 'poison'); } },
    passive: { onWin: c => { if (used(c, T)) burn(c.g, c.opp, 2, 2, c.me, 'Phazon Corruption', 'poison'); } },
  },
  diddy: {
    res: { gain: every(3) },
    sig: { onWin: c => lock(c.g, c.opp, U, 1, 'Banana Peel') },
    passive: { winBonus: winB(T, 2) },
  },
  dk: {
    res: { gain: onWin(T) },
    sig: { spendAll: true, bonus: c => 4 * (c.me.mem.sigSpent || 0), copyBonus: 8 },
    passive: { winBonus: winB(T, 3) },
  },
  doc: {
    res: { gain: every(2) },
    sig: { bonus: 3, clashImmune: true },
    passive: { onWin: c => { if (used(c, U)) heal(c.g, c.me, 3, "Doctor's Orders"); } },
  },
  duckhunt: {
    res: { gain: perTurn },
    sig: { bonus: c => 2 * (1 + Math.floor(c.g.rng() * 5)) },
    passive: { onTie: tieDeal(U, 3, 'Trick Shot') },
  },
  falco: {
    res: { gain: perTurn },
    sig: { onWin: c => { shieldDmg(c.g, c.opp, 2, 'Falco Phantasm'); lock(c.g, c.opp, U, 1, 'spiked'); } },
    passive: { onTie: c => { if (both(c, U) && c.me.res) { const n = c.me.res; addRes(c.g, c.me, -n); selfDmg(c.g, c.opp, n, 'Reflector Kick', c.me); } } },
  },
  fox: {
    res: { gain: perTurn },
    sig: { bonus: 4, onWin: c => moveBurns(c.me, c.opp, c.g, 0.5) },
    passive: { onTie: c => { if ((both(c, T) || both(c, U)) && c.me.res) { const n = c.me.res; addRes(c.g, c.me, -n); selfDmg(c.g, c.opp, n, 'Blaster', c.me); } } },
  },
  ganon: {
    res: { gain: onBasic(S) },
    sig: { bonus: 16, onLose: c => selfDmg(c.g, c.me, 4, 'Warlock Punch end lag') },
    passive: { winBonus: winB(T, 3), onWin: c => { if (used(c, T)) shieldDmg(c.g, c.opp, 1, 'Flame Choke'); } },
  },
  greninja: {
    res: { gain: c => basic(c, U) || c.act.kind === 'dodge' ? 1 : 0 },
    sig: { bonus: 4 },
    passive: { onTie: tieDeal(T, 4, 'Water Shuriken') },
  },
  hero: {
    // the menu spell is rerolled at the end of every turn
    res: { gain: perTurn, onTurnEnd: c => { c.me.mem.offer = heroOffer(c.g); } },
    sig: {
      // Command Selection: the menu offers one spell (rerolled every turn) or Hocus Pocus at the original random odds
      init: (p, g) => { p.mem.offer = heroOffer(g); },
      options: p => [{ name: p.mem.offer || 'Kaboom', tip: SPELL_TIP[p.mem.offer || 'Kaboom'] }, { name: 'Hocus Pocus', tip: 'random: Kaboom 50% · Psyche Up 25% · Thwack 20% · Kamikaze 5%' }],
      onUse: c => {
        const r = c.g.rng(), p = c.me, hocus = c.act.opt === 1;
        p.mem.spell = hocus ? (r < 0.05 ? 'Kamikaze' : r < 0.55 ? 'Kaboom' : r < 0.75 ? 'Thwack' : 'Psyche Up') : (p.mem.offer || 'Kaboom');
        announce(c.g, p, hocus ? `Hocus Pocus: ${p.mem.spell}!` : `Command Selection: ${p.mem.spell}!`);
        if (p.mem.spell === 'Kamikaze') { selfDmg(c.g, c.opp, 40, 'Kamikaze', p); selfDmg(c.g, p, 40, 'Kamikaze'); }
        if (p.mem.spell === 'Psyche Up') p.buff = { name: 'Psyche Up', bonus: 8, until: c.T + 4, uses: 1 };
      },
      bonus: c => {
        const s = c.me.mem.spell;
        if (s === 'Kaboom') return 10;
        if (s === 'Thwack') { if (c.opp.hp < 40 && c.g.rng() < 1 / 8) { announce(c.g, c.me, 'Thwack! Instant KO!'); return c.opp.hp; } return 2; }
        return 0;
      },
    },
    passive: { crit: 1.5, critType: S },
  },
  ics: {
    res: { onHitTaken: c => { if (c.dmg >= 14 && c.me.res > 0) { c.me.res = 0; c.me.mem.nanaBack = c.g.T + 3; announce(c.g, c.me, 'Nana is knocked away!'); } },
      onTurnEnd: c => { if (c.me.res === 0 && c.me.mem.nanaBack && c.T >= c.me.mem.nanaBack) { c.me.mem.nanaBack = 0; addRes(c.g, c.me, 1, 'Nana is back'); } } },
    sig: { needs: p => p.res < 1 ? 'Needs Nana' : null, bonus: 4, onWin: c => burn(c.g, c.opp, 2, 2, c.me, 'Blizzard', 'frozen') },
    passive: { winBonus: winB(T, c => c.me.res > 0 ? 3 : 0) },
    fs: { rider: c => burn(c.g, c.opp, 3, 2, c.me, 'Iceberg', 'frozen') },
  },
  ike: {
    // Eruption charges every turn except a turn Ike wins with Smash, which empties it into the hit (and, like every timed gain, not on a Counter turn)
    res: { gain: timed(c => c.res === 'win' && used(c, S) ? 0 : 1) },
    sig: { bonus: 3 },
    passive: { winBonus: winB(S, c => c.me.res), onWin: c => { if (used(c, S) && c.me.res) addRes(c.g, c.me, -c.me.res, 'Eruption'); } },
  },
  incin: {
    res: { gain: onHit },
    sig: { spendAll: true, bonus: c => 3 * (c.me.mem.sigSpent || 0), copyBonus: 9 },
    passive: { winBonus: winB(T, 3) },
  },
  inkling: {
    res: { gain: c => basic(c, U) ? 2 : 0 },
    sig: { bonus: 4, onWin: c => { c.opp.mem.ink = Math.max((c.opp.mem.inkUntil || 0) >= c.T ? c.opp.mem.ink : 0, 1); c.opp.mem.inkUntil = c.T + 2; E.emit(c.g, `${E.nameOf(c.opp)} is inked.`); } },
    passive: { onWin: c => { if (used(c, T)) { c.opp.mem.ink = 2; c.opp.mem.inkUntil = c.T + 2; E.emit(c.g, `${E.nameOf(c.opp)} is inked: +2 from every hit for 2 turns.`); } } },
  },
  isabelle: {
    res: { gain: c => won(c, U) && basic(c, U) ? 1 : 0 },
    sig: { bonus: 6 },
    passive: { onWin: c => { if (used(c, U)) delayed(c.g, c.opp, 3, c.T + 1, c.me, 'Lloid Trap'); } },
    fs: { rider: c => heal(c.g, c.me, 8, 'Dream Town Hall') },
  },
  jiggly: {
    res: { gain: c => c.res === 'win' ? 1 : 0 },
    sig: { onWin: c => { if (stun(c.g, c.opp, 'Asleep')) announce(c.g, c.opp, `${E.nameOf(c.opp)} fell asleep!`); } },
    passive: { winBonus: winB(S, c => c.opp.stunT === c.T ? 20 : 0) },
  },
  joker: {
    res: { gain: c => (c.hit ? 1 : 0) + (won(c, U) ? 1 : 0) },
    sig: { onUse: c => { c.me.buff = { name: 'Arsene', bonus: 4, until: c.T + 2 }; announce(c.g, c.me, 'Arsene!'); } },
    passive: { winBonus: winB(U, 2), onWin: c => { if (used(c, U)) addRes(c.g, c.me, 1, "Rebel's Guard"); } },
  },
  kazuya: {
    res: { gain: onHit, winBonus: c => c.me.res >= 3 && c.act.kind !== 'sig' ? 2 : 0,
      onTurnEnd: c => { if (third(c.me) && !c.me.mem.raged) { c.me.mem.raged = true; addRes(c.g, c.me, 3, 'Rage'); announce(c.g, c.me, 'RAGE!'); } } },
    sig: { bonus: 10 },
    passive: { winBonus: winB(S, 2), clashReduce: 2 },
  },
  ken: {
    res: { gain: onWin(S) },
    sig: { bonus: 6, safeFrom: [U] },
    passive: { winBonus: winB(U, 3) },
  },
  dedede: {
    res: { gain: every(3) },
    sig: { bonus: 4, onLose: c => { if (c.oppAct.type === U) selfDmg(c.g, c.opp, 4, 'Gordo bounce', c.me); } },
    passive: { winBonus: winB(T, 3) },
  },
  krool: {
    res: { gain: every(3), onHitTaken: c => { if (c.me.res > 0) addRes(c.g, c.me, -1, 'armor dented'); } },
    sig: { bonus: 5 },
    passive: { clashImmune: p => p.res > 0 },
  },
  kirby: {
    sig: { copy: true },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T) && !c.opp.f.sig.copy) { c.me.mem.copied = E.copyOf(c.opp.f.sig); if (c.me.res < 1) addRes(c.g, c.me, 1, 'Inhale'); E.emit(c.g, `Kirby copies ${c.opp.f.sig.name}!`); } } },
  },
  link: {
    res: { onTurnEnd: comeback('bombBack', 3, 1) },
    sig: { onWin: c => delayed(c.g, c.opp, 8, c.T + 1, c.me, 'Remote Bomb') },
    passive: { shieldCost: (p, c) => Math.max(1, c - 1) },
    fs: { noBreak: true },
  },
  mac: {
    res: { onHitTaken: c => { if (c.me.res >= 1) return; c.me.mem.hits = (c.me.mem.hits || 0) + 1; if (c.me.mem.hits >= 3) { c.me.mem.hits = 0; addRes(c.g, c.me, 1, 'KO Punch ready'); } } },
    sig: { bonus: 14, safeFrom: [U] },
    passive: { winBonus: winB(U, 3), grabPenalty: 3 },
  },
  lucario: {
    res: { gain: onHit, winBonus: c => c.me.res },
    sig: { bonus: c => 2 * (c.me.res + (c.me.mem.sigSpent || 0)), copyBonus: 6 },
    passive: { winBonus: winB(S, c => c.me.res) },
    fs: { dmg: c => 26 + 3 * c.me.res },
  },
  lucas: {
    res: { gain: c => won(c, U) ? 1 : 0 },
    sig: { bonus: 4, onWin: c => burn(c.g, c.opp, 3, 1, c.me, 'PK Freeze', 'frozen') },
    passive: { winBonus: winB(T, 2) },
  },
  lucina: {
    res: { gain: onBasic(U) },
    sig: { bonus: 5, onWin: c => { c.opp.mem.breakAfter = false; breakShield(c.g, c.opp); } },
    passive: { shieldMult: 1.5 },
  },
  luigi: {
    res: { gain: onBasic(T) },
    sig: { bonus: c => { if (c.g.rng() < 1 / 8) { announce(c.g, c.me, 'Misfire!'); return 14; } return 4; } },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T)) drainFs(c.g, c.opp, 1, 'Poltergust'); } },
    fs: { rider: c => shieldDmg(c.g, c.opp, 2, 'Poltergust G-00.0') },
  },
  mario: {
    res: { gain: c => c.res === 'win' ? 1 : 0 },
    sig: { onWin: c => { if (c.oppAct.kind === 'basic' || c.oppAct.kind === 'sig') force(c.g, c.opp, c.oppAct.type, 'Cape'); } },
    passive: { winBonus: winB(S, c => { const h = c.me.hist[c.me.hist.length - 1]; return h && h.kind === 'basic' && h.type !== S ? 2 : 0; }) },
  },
  marth: {
    res: { gain: onBasic(S) },
    sig: { bonus: 6, onWin: c => { c.opp.mem.breakAfter = false; breakShield(c.g, c.opp); } },
    passive: { winBonus: winB(S, c => c.me.res) },
  },
  megaman: {
    res: { gain: every(2) },
    sig: { safeFrom: [T], onWin: c => { c.me.mem.guardT = c.T + 1; c.me.mem.guard = 3; c.me.mem.guardName = 'Leaf Shield'; } },
    passive: { onTie: tieDeal(T, 4, 'Mega Buster') },
  },
  mk: {
    res: { gain: c => c.res === 'win' ? 1 : 0 },
    sig: { bonus: 4, safeFrom: [U] },
    passive: { winBonus: winB(S, 2), onWin: c => { if (used(c, S)) addRes(c.g, c.me, 1, 'Mach Speed'); } },
  },
  mewtwo: {
    res: { gain: perTurn },
    sig: { bonus: 3, safeFrom: [T] },
    passive: { onWin: c => { if (used(c, U)) lock(c.g, c.opp, S, 1, 'Disable'); } },
  },
  minmin: {
    res: { gain: onBasic(S) },
    sig: { bonus: 6, safeFrom: [U] },
    passive: { winBonus: winB(S, 2), clashReduce: 2 },
  },
  gnw: {
    // Oil fills when Game & Watch Shields without winning, or takes a hit; a Shield win empties it into Oil Panic
    res: { gain: c => (basic(c, U) && c.res !== 'win' ? 1 : 0) + (c.hit ? 1 : 0) },
    sig: { bonus: c => { const r = 1 + Math.floor(c.g.rng() * 9); announce(c.g, c.me, `Judge: ${r}!`); return r === 9 ? 21 : r; } },
    passive: { winBonus: winB(U, c => 2 * c.me.res), onWin: c => { if (used(c, U) && c.me.res) addRes(c.g, c.me, -c.me.res, 'Oil Panic'); } },
  },
  ness: {
    res: { gain: c => won(c, U) ? 1 : 0 },
    sig: { bonus: 2, onWin: c => heal(c.g, c.me, 6, 'PSI Magnet') },
    passive: { onWin: c => { if (used(c, S)) burn(c.g, c.opp, 2, 2, c.me, 'PK Fire'); } },
  },
  olimar: {
    res: { gain: onBasic(U) },
    sig: { bonus: 5 },
    passive: { winBonus: winB(T, c => c.me.res), onWin: c => { if (basic(c, T) && c.me.res) addRes(c.g, c.me, -1, 'Pikmin thrown'); } },
  },
  pacman: {
    res: { gain: perTurn },
    sig: { spendAll: true, bonus: c => { const n = c.me.mem.sigSpent || 0; return n >= 8 ? 16 : 2 * n; }, copyBonus: 8 },
    passive: { winBonus: winB(S, 2), onWin: c => { if (used(c, S)) addRes(c.g, c.me, 1, 'Power Pellet'); } },
  },
  palutena: {
    res: { gain: perTurn },
    sig: { bonus: c => c.oppAct.kind === 'sig' && c.oppAct.type === S ? 6 : 0 },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T)) c.me.shield = Math.min(c.me.maxShield, c.me.shield + 1); } },
  },
  pichu: {
    res: { gain: onBasic(S, T) },
    sig: { bonus: 7, after: c => selfDmg(c.g, c.me, 3, 'Thunder recoil') },
    passive: { winBonus: winB(S, 3), onWin: c => { if (used(c, S)) selfDmg(c.g, c.me, 1, 'recoil'); } },
    fs: { rider: c => selfDmg(c.g, c.me, 4, 'Volt Tackle recoil') },
  },
  pikachu: {
    res: { gain: onBasic(S, T) },
    sig: { bonus: 6, onWin: c => lock(c.g, c.opp, T, 1, 'Paralyzed') },
    passive: { clashImmune: true },
  },
  plant: {
    res: { gain: every(2) },
    sig: { bonus: 4, onLose: c => selfDmg(c.g, c.opp, 3, 'Ptooie', c.me) },
    passive: { onTie: c => { if (both(c, U)) burn(c.g, c.opp, 2, 2, c.me, 'Poison Breath', 'poison'); } },
  },
  pit: {
    res: { gain: onBasic(U) },
    sig: { safeFrom: [T], onWin: c => { c.me.mem.freeShield = true; E.emit(c.g, 'Pit\'s next Shield is free.'); } },
    passive: { onWin: c => { if (used(c, T)) lock(c.g, c.opp, U, 1, 'Upperdash Arm'); } },
  },
  pt: {
    res: { gain: every(2) },
    sig: { onUse: c => { const p = c.me; p.mem.poke = ((p.mem.poke || 0) + 1) % 3; announce(c.g, p, `Go, ${['Squirtle', 'Ivysaur', 'Charizard'][p.mem.poke]}!`); } },
    passive: { winBonus: c => { const k = c.me.mem.poke || 0, b = [2, 3, 5][k];
      if (used(c, U)) return b;
      if (k === 1) return used(c, T) ? 3 : 0;
      return used(c, S) ? b : 0; } },
  },
  pyra: {
    res: { gain: every(2) },
    sig: { onUse: c => { const p = c.me; p.mem.form = p.mem.form ? 0 : 1; announce(c.g, p, p.mem.form ? 'Mythra!' : 'Pyra!'); } },
    passive: {
      winBonus: c => (c.me.mem.form ? used(c, U) : used(c, S)) ? 3 : 0,
      onWin: c => { if (c.me.mem.form && used(c, U) && !c.me.mem.foresight) { c.me.mem.foresight = true; c.me.dodges++; announce(c.g, c.me, 'Foresight: +1 Dodge!'); } },
    },
  },
  rob: {
    res: { gain: onBasic(U) },
    sig: { bonus: 4, onLose: c => { if (c.oppAct.type === U) shieldDmg(c.g, c.opp, 2, 'Gyro'); } },
    passive: { onTie: tieDeal(U, 4, 'Robo Beam') },
  },
  richter: {
    res: { gain: perTurn },
    sig: { bonus: 3, onWin: c => burn(c.g, c.opp, 3, 2, c.me, 'Holy Water') },
    passive: { onTie: c => { if (both(c, U)) { selfDmg(c.g, c.opp, 4, 'Cross', c.me); addRes(c.g, c.me, 1, 'Cross'); } } },
  },
  ridley: {
    res: { gain: onBasic(S) },
    sig: { bonus: c => low(c.opp) ? 12 : 4 },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T)) heal(c.g, c.me, 3, 'Space Pirate Rush'); } },
  },
  robin: {
    res: { gain: every(2) },
    sig: { bonus: 4, onWin: c => heal(c.g, c.me, c.opp.dmgTurn, 'Nosferatu') },
    passive: { winBonus: winB(S, c => c.me.res >= 3 ? 3 : 0) },
  },
  rosa: {
    res: { onHitTaken: c => { if (c.me.res > 0) { addRes(c.g, c.me, -1, 'Luma hit'); if (!c.me.res) announce(c.g, c.me, 'Luma is knocked away!'); } }, onTurnEnd: comeback('lumaBack', 3) },
    sig: { bonus: 2, safeFrom: [T] },
    passive: { shieldCost: (p, c) => p.res > 0 ? Math.max(1, c - 1) : c, winBonus: winB(U, c => c.me.res > 0 ? 2 : 0) },
  },
  roy: {
    res: { gain: onBasic(S) },
    sig: { bonus: 8, safeFrom: [U], onWin: c => burn(c.g, c.opp, 3, 1, c.me, 'Flare Blade') },
    passive: { winBonus: winB(S, c => low(c.me) ? 5 : 2) },
  },
  ryu: {
    res: { gain: c => used(c, S) && (c.kind === 'clash' || c.res === 'win') ? 1 : 0 },
    sig: { bonus: 6 },
    passive: { onTie: tieDeal(T, 4, 'Hadoken') },
  },
  samus: {
    res: { gain: perTurn },
    sig: { spendAll: true, bonus: c => 3 * (c.me.mem.sigSpent || 0), copyBonus: 9 },
    passive: { onTie: tieDeal(U, 4, 'Missile') },
  },
  seph: {
    res: { gain: onHit, winBonus: c => c.me.res >= 3 ? 3 : 0 },
    sig: { bonus: 4 },
    passive: { winBonus: winB(S, c => c.me.res >= 3 ? 4 : 2) },
    fs: { rider: c => burn(c.g, c.opp, 3, 2, c.me, 'Supernova', 'poison') },
  },
  sheik: {
    res: { gain: onBasic(S, U) },
    sig: { spendAll: true, bonus: c => 2 * (c.me.mem.sigSpent || 0), copyBonus: 8 },
    passive: { clashImmune: true },
  },
  shulk: {
    res: { gain: every(2),
      // each art has a matching drawback: Buster +4 dealt / +4 taken · Shield −4 taken / −4 dealt · Speed Grab +3 / Smash −3
      winBonus: c => { const a = (c.me.mem.artUntil || 0) >= c.T ? c.me.mem.art : -1;
        return a === 0 ? 4 : a === 1 ? -4 : a === 2 ? (used(c, T) ? 3 : used(c, S) ? -3 : 0) : 0; },
      takeMod: (c, d) => { const a = (c.me.mem.artUntil || 0) >= c.g.T ? c.me.mem.art : -1; return a === 1 ? Math.max(0, d - 4) : a === 0 ? d + 4 : d; } },
    // the player picks the art: each option is its own Signature action (act.opt 0 Buster, 1 Shield, 2 Speed)
    // Each art lasts 3 turns, then has a 1-turn cooldown. Picking a different art while one is active ends the old one early and
    // starts its cooldown; the active art can't be picked again (no back-to-back). mem.cd[k] = last turn art k is unavailable.
    sig: { options: ['Buster', 'Shield', 'Speed'],
      optBlock: (p, g, k) => p.mem.art === k && (p.mem.artUntil || 0) >= g.T ? 'Active' : ((p.mem.cd || {})[k] || 0) >= g.T ? 'Cooldown' : null,
      onUse: c => { const p = c.me, k = Number.isInteger(c.act.opt) ? c.act.opt : 0, cd = p.mem.cd = { ...(p.mem.cd || {}) };
        if ((p.mem.artUntil || 0) >= c.T && p.mem.art !== undefined && p.mem.art !== k) { cd[p.mem.art] = c.T + 1; E.emit(c.g, `Monado ${['Buster', 'Shield', 'Speed'][p.mem.art]} ends early.`); }
        p.mem.art = k; p.mem.artUntil = c.T + 2; cd[k] = c.T + 3;
        announce(c.g, p, `Monado ${['Buster', 'Shield', 'Speed'][k]}!`); } },
    passive: { winBonus: winB(U, 3) },
  },
  simon: {
    res: { gain: perTurn },
    sig: { bonus: 5, sigSafeFrom: [U] },
    passive: { winBonus: winB(T, 3) },
  },
  snake: {
    res: { onWin: c => { const p = c.me; if (p.mem.c4Stuck && p.mem.c4T < c.T) { p.mem.c4Stuck = false; p.mem.c4Back = c.T + 3; announce(c.g, p, 'C4 detonated!'); selfDmg(c.g, c.opp, 8, 'C4', p); } },
      onTurnEnd: c => { const p = c.me; if (p.res === 0 && !p.mem.c4Stuck && p.mem.c4Back && c.T >= p.mem.c4Back) { p.mem.c4Back = 0; addRes(c.g, p, 1, 'new C4'); } } },
    sig: { onWin: c => { c.me.mem.c4Stuck = true; c.me.mem.c4T = c.T; E.emit(c.g, 'The C4 sticks!'); }, onLose: c => { c.me.mem.c4Back = c.T + 3; }, copyOnWin: c => selfDmg(c.g, c.opp, 4, 'C4', c.me) },
    passive: { winBonus: winB(U, 2), hideShield: true },
  },
  sonic: {
    res: { gain: onBasic(S, T), onHitTaken: c => { if (c.me.res) addRes(c.g, c.me, -Math.min(2, c.me.res), 'Rings dropped'); } },
    sig: { bonus: 2, safeFrom: [U], losesTo: [S] },
    passive: { winBonus: winB(T, 2) },
    fs: { dmg: c => 26 + c.me.res },
  },
  sora: {
    res: { gain: c => c.res === 'win' ? 1 : 0 },
    sig: { bonus: 4 },
    passive: {
      winBonus: winB(S, c => (c.me.mem.spell || 0) === 2 ? 3 : 0),
      onWin: c => { if (!used(c, S)) return; const k = c.me.mem.spell || 0;
        if (k === 0) burn(c.g, c.opp, 2, 2, c.me, 'Firaga'); else if (k === 1) burn(c.g, c.opp, 2, 1, c.me, 'Blizzaga', 'frozen'); else E.emit(c.g, 'Thundaga!');
        c.me.mem.spell = (k + 1) % 3; },
    },
  },
  steve: {
    res: { gain: onBasic(U, T) },
    // a full bar (5, up to diamond) drops the anvil and spends everything; otherwise 3 for a diamond sword
    sig: { onUse: c => { const p = c.me; p.mem.anvil = p.res + 3 >= p.maxRes; if (p.mem.anvil) { addRes(c.g, p, -p.res, 'anvil'); announce(c.g, p, 'Anvil drop!'); } },
      bonus: c => c.me.mem.anvil ? 14 : 6, copyBonus: 6, copyOnUse: null },
    passive: { winBonus: winB(T, 2) },
  },
  terry: {
    res: { onTurnEnd: c => { if (third(c.me) && !c.me.mem.go) { c.me.mem.go = true; addRes(c.g, c.me, 1, 'GO!'); announce(c.g, c.me, 'GO!'); } } },
    sig: { bonus: 16 },
    passive: { onTie: tieDeal(T, 4, 'Power Wave') },
  },
  tlink: {
    res: { gain: onBasic(U) },
    sig: { bonus: 4, onLose: c => selfDmg(c.g, c.opp, 4, 'Bomb', c.me) },
    passive: { winBonus: winB(T, 2), onWin: c => { if (used(c, T)) addRes(c.g, c.me, 1, 'Hookshot'); } },
  },
  villager: {
    res: { gain: c => won(c, U) && basic(c, U) ? 1 : 0 },
    sig: { bonus: 8 },
    passive: { winBonus: winB(S, c => basic(c, S) && (c.me.mem.smashN || 0) % 3 === 2 ? 5 : 0),
      onTurnEnd: c => { if (basic(c, S)) c.me.mem.smashN = (c.me.mem.smashN || 0) + 1; } },
  },
  wario: {
    res: { gain: perTurn },
    sig: { bonus: 10, safeFrom: [U], sigSafeFrom: [U] },
    passive: { onWin: c => { if (used(c, T)) heal(c.g, c.me, 4, 'Chomp'); } },
  },
  wft: {
    res: { gain: onBasic(U) },
    sig: { bonus: 4, onUse: c => heal(c.g, c.me, 8, 'Deep Breathing'), onWin: c => { c.me.buff = { name: 'Deep Breathing', bonus: 3, until: c.T + 6, uses: 2 }; } },
    passive: { onTie: tieDeal(T, 3, 'Header') },
  },
  wolf: {
    res: { gain: onWin(S) },
    sig: { bonus: 5, safeFrom: [U] },
    passive: { winBonus: winB(U, 2), onWin: c => { if (used(c, U)) moveBurns(c.me, c.opp, c.g); } },
  },
  yoshi: {
    res: { gain: onBasic(U) },
    sig: { bonus: 3, onWin: c => { lock(c.g, c.opp, S, 1, 'Egg Lay'); lock(c.g, c.opp, T, 1, 'Egg Lay'); } },
    passive: { fsShieldProof: true },
  },
  ylink: {
    res: { gain: onBasic(S) },
    sig: { bonus: 3, onWin: c => burn(c.g, c.opp, 3, 2, c.me, 'Fire Arrow') },
    passive: { onTie: tieDeal(T, 4, 'Boomerang') },
  },
  zelda: {
    res: { gain: onBasic(U) },
    sig: { sigSafeFrom: [T] },
    passive: { onTie: tieDeal(U, 5, 'Phantom') },
    fs: { dmg: c => 30 + (low(c.opp) ? 10 : 0) },
  },
  zss: {
    res: { gain: onBasic(T) },
    sig: { onWin: c => lock(c.g, c.opp, S, 1, 'Paralyzer') },
    passive: { winBonus: winB(T, c => c.oppAct.kind === 'sig' && c.oppAct.type === U ? 4 : 2) },
  },
};

// How each resource bar looks. color: one color for every pip · colors: one per pip, in order (shuffle: dealt in a random order each
// match) · icon: an icon in every pip · icons: one icon per pip, matching colors · mode: special behaviour handled by the view/client.
// Icons live in public/images/pips/ (small copies of the art in public/images).
const RES_LOOK = {
  banjo: { color: '#f2c230', icon: 'golden-feather' }, bayo: { color: '#000000', icon: 'witchtime' }, bowser: { color: '#ff5a1f' },
  bjr: { color: '#7bd389', icon: 'clown-car' }, falcon: { color: '#ff7b00' }, chrom: { color: '#3f6fe0' },
  cloud: { color: '#f58ac3', flash: ['#e7e8a6', '#77b9f3'] },                       // Limit: pink, flashing yellow/blue when full
  corrin: { color: '#5b8fd9' }, daisy: { color: '#f0ead2', icon: 'turnip' }, peach: { color: '#f0ead2', icon: 'turnip' },
  dpit: { color: '#7a4fd6' }, dsamus: { color: '#2fd4ff' }, diddy: { color: '#f3eab9', icon: 'banana' }, dk: { color: '#dddcd9' },
  duckhunt: { color: '#a9bccf' }, falco: { color: '#0b8ff4' }, fox: { color: '#ea1a7f' }, ganon: { color: '#8a3fd6' },
  greninja: { color: '#94d2ff', icon: 'water' }, hero: { color: '#4f7dff' }, ics: { color: '#ff8ec4', icon: 'nana' },
  ike: { color: '#ff6a2a' }, incin: { color: '#ff3b30' },
  inkling: { color: '#ff9500', skin: { boy: '#181fec' } },                          // Inkling Boy's ink is blue
  isabelle: { color: '#6fd06f', icon: 'lloid' }, jiggly: { color: '#ff9ad5' },
  joker: { color: '#ff52d9', arsene: '#6bf5ec' },                                    // while Arsene is out the bar turns cyan and drains
  kazuya: { color: '#d41c1c', icon: 'devil-gene' }, ken: { color: '#ff6a00' }, dedede: { color: '#9aa1b8', icon: 'gordo' },
  krool: { color: '#e0b03a' }, kirby: { color: '#ff8ec7' }, link: { color: '#a2d6fb', icon: 'remote-bomb' },
  mac: { color: '#ffcf3a', icon: 'ko' }, lucario: { color: '#3f7bff' }, lucas: { color: '#ffd23f' }, lucina: { color: '#4a7cff' },
  luigi: { color: '#3ccf5a', icon: 'poltergust' }, mario: { color: '#f7ecca', icon: 'coin' }, marth: { color: '#8fd3ff' },
  megaman: { color: '#686a6e', icon: 'metal-blade' }, mk: { color: '#6b7fff' }, mewtwo: { color: '#9b59ff' }, minmin: { color: '#075f29' },
  gnw: { color: '#151513' }, ness: { color: '#ff7ad1' }, palutena: { color: '#7fe0ff' }, pichu: { color: '#ffe14d' }, pikachu: { color: '#ffd400' },
  plant: { color: '#a3acbf', icon: 'ptooie' }, pit: { color: '#5bb2d7' }, rob: { color: '#ff5a5a', icon: 'gyro' },
  richter: { color: '#ff4d6d' }, simon: { color: '#ff4d6d' }, ridley: { color: '#b46bff' }, robin: { color: '#e7cdf9', icon: 'tome' },
  rosa: { color: '#ffe066', icon: 'luma' }, roy: { color: '#ff5a1f' }, ryu: { color: '#4fb7ff' }, samus: { color: '#43afe5' },
  seph: { color: '#9aa3c4', icon: 'black-wing' }, sheik: { color: '#c3cbd8' }, snake: { color: '#9aab63', icon: 'c4' },
  sonic: { color: '#fff2c7', icon: 'rings' }, terry: { color: '#0d0d0d', icon: 'go' }, tlink: { color: '#4f7dff', icon: 'bomb' },
  villager: { color: '#8bd36b', icon: 'lloid' }, wario: { color: '#9ccc3a' }, wft: { color: '#7fe0c0' }, wolf: { color: '#b46bff' },
  yoshi: { color: '#5cc96b', icon: 'egg' }, ylink: { color: '#f0c0a3', icon: 'fire-arrow' }, zelda: { color: '#6fc3ff' }, zss: { color: '#4fb7ff' },
  pt: { color: '#c5d9ec', icon: 'pokeball' },
  olimar: { colors: ['#e53935', '#1e66f5', '#fdd835', '#f5f5f5', '#8e44ad'], icons: ['pikmin-red', 'pikmin-blue', 'pikmin-yellow', 'pikmin-white', 'pikmin-purple'], shuffle: true },
  pacman: { colors: ['#e53935', '#ff5277', '#ff9800', '#c62828', '#7cb342', '#3f51b5', '#fdd835', '#ffe9a3'],
    icons: ['cherry', 'strawberry', 'orange', 'apple', 'melon', 'galaxian', 'bell', 'key'] },
  doc: { pills: ['#e53935', '#1e88e5', '#fdd835'] },                                // each pip a two-colour pill, dealt at random
  byleth: { color: '#f9e1ae', icons: ['sword-of-the-creator', 'areadbhar', 'aymr', 'failnaught'] },
  pyra: { colors: ['#ff4a3d', '#ff9a3d', '#ffd23f'] }, shulk: { colors: ['#b46bff', '#fdd835', '#4fb7ff'] },
  sora: { colors: ['#ff6a00', '#7fd8ff', '#ffe14d'] },
  steve: { colors: ['#a0632d', '#9e9e9e', '#d8d8d8', '#fdd835', '#4ee6e6'], icons: ['wood', 'stone', 'iron', 'gold', 'diamond'] },
};

const ROSTER = DATA.map((d, k) => {
  const h = HOOKS[d.id] || {};
  if (!HOOKS[d.id]) throw new Error('No hooks for ' + d.id);
  const sigType = TY[d.sig.type];
  return {
    id: d.id, no: k + 1, name: d.name, hp: d.hp, atk: d.atk, smash: d.smash,
    skins: (SKINS[d.id] || []).map(x => ({ id: x.id, name: x.name, display: x.display || null, key: `${d.id}@${x.id}` })), defaultSkin: (SKINS._defaults || {})[d.id] || 'Default',
    res: { name: d.res.name, max: d.res.max, start: d.res.start, text: d.res.text, look: RES_LOOK[d.id] || { color: '#f7c548' }, ...(h.res || {}) },
    sig: { name: d.sig.name, type: sigType, cost: d.sig.cost, text: d.sig.text, ...(h.sig || {}) },
    passive: { name: d.pas.name, boosts: d.pas.boosts, text: d.pas.text, ...(h.passive || {}) },
    fs: { name: d.fs.name, gauge: d.fs.gauge, dmg: d.fs.dmg, text: d.fs.text, ...(h.fs || {}) },
  };
});
const BY_ID = Object.fromEntries(ROSTER.map(f => [f.id, f]));
const TN = { S: 'Smash', T: 'Grab', U: 'Shield' };
// fighters whose in-battle art changes with their current form; each form has its own sprite and its own framing
// extra in-battle sprites that aren't a starting form (framed in the Studio): Joker with Arsene, per costume
const BATTLE_ART = { joker: [{ key: 'joker#arsene', name: 'With Arsene' }, { key: 'joker@shujin#arsene', name: 'Shujin Academy Uniform with Arsene' }] };
const FORMS = { pyra: [{ key: 'pyra#pyra', name: 'Pyra' }, { key: 'pyra#mythra', name: 'Mythra' }],
  pt: [{ key: 'pt#squirtle', name: 'Squirtle' }, { key: 'pt#ivysaur', name: 'Ivysaur' }, { key: 'pt#charizard', name: 'Charizard' }] };
// what the client may see (text only, no hooks)
const PUBLIC = ROSTER.map(f => ({
  id: f.id, no: f.no, name: f.name, hp: f.hp, atk: f.atk, smash: f.smash, maxFs: f.fs.gauge, skins: f.skins, defaultSkin: f.defaultSkin, forms: FORMS[f.id] || null, battleArt: BATTLE_ART[f.id] || null,
  resource: { name: f.res.name, max: f.res.max, start: f.res.start, text: f.res.text, look: f.res.look },
  signature: { name: f.sig.name, type: TN[f.sig.type], cost: f.sig.cost, spendAll: !!f.sig.spendAll, copy: !!f.sig.copy, text: f.sig.text },
  passive: { name: f.passive.name, boosts: f.passive.boosts, text: f.passive.text },
  finalSmash: { name: f.fs.name, dmg: typeof f.fs.dmg === 'number' ? f.fs.dmg : null, text: f.fs.text },
}));
module.exports = { ROSTER, BY_ID, PUBLIC };
