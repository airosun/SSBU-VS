// What each player is allowed to see: both sides, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const TYPE = E.TYPE;
const stockUrl = n => n ? `/images/stocks/${encodeURIComponent(n)}.webp` : null;

function art(p) {
  let key = p.f.artKey || (p.skin ? `${p.f.id}@${p.skin}` : p.f.id);
  if (p.arsene && ART[key + '#arsene']) key += '#arsene';   // Joker with Arsène out
  const a = ART[key] || ART[p.f.id] || {};
  return { img: a.front, v: 'base', key };
}

function effectList(p, g) {
  const Tn = g.T, out = [];
  const sid = p.stunWhy === 'Frozen' ? 'frozen' : p.stunWhy === 'Asleep' ? 'sleep' : p.stunWhy === 'Paralyzed' ? 'paralyzed' : p.stunWhy === 'Slowed' ? 'slowed' : p.stunWhy === 'Buried' ? 'buried' : 'dizzy';
  if (p.stunT === Tn) out.push({ id: sid, debuff: true, t: 1, tip: `${p.stunWhy || 'Stunned'}: can't act this turn.` });
  else if (p.stunT === Tn + 1) out.push({ id: sid, debuff: true, t: 1, tip: `${p.stunWhy || 'Stunned'}: can't act next turn.` });
  { const n = p.inkStacks.filter(t => t >= Tn).length; if (n) out.push({ id: 'ink' + (p.inkColor || 'orange'), debuff: true, n, tip: `Inked x${n}: takes ${2 * n} more damage from each hit.` }); }
  if (p.art && p.art.to >= Tn) out.push({ id: 'art' + p.art.name, t: 1, n: p.art.to - Tn + 1, tip: `Monado ${p.art.name}: ${p.art.to - Tn + 1} turn${p.art.to - Tn ? 's' : ''} left.` });
  if (E.specOf(p).poweredBonus && p.powered) out.push({ id: 'powered', tip: `Next ${E.specOf(p).name} is powered up: +5 and Burns on a win.` });
  for (const d of p.dots) out.push({ id: d.name === 'Burn' ? 'burn' : d.name === 'Poison' ? 'poison' : 'flower', debuff: true, n: d.left, tip: `${d.name}: ${d.n} damage a turn, ${d.left} turn${d.left === 1 ? '' : 's'} left.` });
  if (p.f.nana) out.push({ id: p.nana ? 'nana' : 'nanaKO', debuff: !p.nana, tip: p.nana ? 'Nana is in: Popo and Nana each hit for half, twice. Lost at 25% HP.' : "Nana is KO'd: Popo deals half damage." });
  if (p.vulnT >= Tn && (p.vulnFrom || 0) <= Tn) { const vid = p.vulnWhy === 'an Egg' ? 'egg' : p.vulnWhy === 'Weakened' ? 'weak' : 'turned', vname = p.vulnWhy === 'an Egg' ? 'Egg' : p.vulnWhy === 'Weakened' ? 'Weakened' : p.vulnWhy === 'Turned Around' ? 'Turned Around' : 'Drowsy';
    out.push({ id: vid, debuff: true, t: 1, tip: `${vname}: takes ${p.vulnAdd ? `${p.vulnAdd} more damage from each hit` : `${Math.round(((p.vulnMult || E.RULES.VULN) - 1) * 100)}% more damage`} this turn.` }); }
  { const bn = E.specOf(p).bombName || p.f.sp.bombName || 'Remote Bomb', bl = E.specOf(p).blast || p.f.sp.blast || 12;
  if (p.bomb === 'opp') out.push({ id: bn === 'C4' ? 'c4' : 'bomb', tip: `${bn} stuck on the opponent: Detonate to blow it up (${bl}).` });
  if (p.bomb === 'self') out.push({ id: bn === 'C4' ? 'c4' : 'bomb', debuff: true, tip: `The ${bn} ended up on you! Win an exchange to send it back.` }); }
  if (g.invisT === Tn) out.push({ id: 'invisible', tip: 'Invisible: this turn your action is picked at random (Strike, Grab or Shield).' });
  else if (g.invisT === Tn + 1) out.push({ id: 'invisible', tip: 'Invisible: next turn both fighters act at random (Strike, Grab or Shield).' });
  if (p.size && p.size.to >= Tn) out.push({ id: p.size.add > 0 ? 'mega' : 'mini', debuff: p.size.add < 0, n: p.size.to - Math.max(Tn, p.size.from) + 1, tip: `${p.size.name}: wins do ${p.size.add > 0 ? '+' : ''}${p.size.add} damage.` });
  if (p.invincT >= Tn) out.push({ id: 'invincible', n: p.invincT - Math.max(Tn, p.invincFrom) + 1, tip: 'Invincible: the next loss does no damage.' });
  if (p.oomphT >= Tn) out.push({ id: 'oomph', n: p.oomphT - Math.max(Tn, p.oomphFrom) + 1, tip: 'Oomph: 1.1x damage and +1 Shield damage.' });
  if (p.bounceT >= Tn) out.push({ id: 'bounce', n: p.bounceT - Math.max(Tn, p.bounceFrom) + 1, tip: 'Bounce: a Projectile that beats you is reflected back (1.5x).' });
  if (p.psyche) out.push({ id: 'psyche', tip: 'Psyche Up: the next Strike win does 1.5x damage; +1 Shield damage until then.' });
  if (p.winged) out.push({ id: 'winged', n: Math.max(0, E.RULES.WINGED_DEALT - p.wingedDealt), tip: `Winged Form: 1.2x damage and wins every Strike clash. Ends after ${Math.max(0, E.RULES.WINGED_DEALT - p.wingedDealt)} more damage dealt.` });
  if (p.rage) out.push({ id: 'rage', n: E.RULES.RAGE_LOSSES - p.rageLosses, tip: `Rage Drive: Double Face Kick is now Heaven's Door (2x damage, beats regular Grabs). Ends after ${E.RULES.RAGE_LOSSES - p.rageLosses} more loss${E.RULES.RAGE_LOSSES - p.rageLosses === 1 ? '' : 'es'}.` });
  if (p.goMode) out.push({ id: 'go', tip: 'GO! Mode: Power Dunk is now Buster Wolf.' });
  if (p.dragonUp) out.push({ id: 'powered', tip: `Powered-up Dragon: the next Dragon Punch win does +4 and Burns. ${3 - p.dragonLosses} loss${3 - p.dragonLosses === 1 ? '' : 'es'} left before it fades.` });
  if (p.failBoost) out.push({ id: 'powered', tip: 'Failnaught is Powered Up: +4 DMG and +2 Shield DMG next use.' });
  if (p.revenge) out.push({ id: 'revenge', tip: 'Revenge: the next win does 1.8x damage. Lost to a Grab or Tether.' });
  if (p.arsene) out.push({ id: 'arsene', n: Math.ceil(p.rebel / E.RULES.ARSENE_DRAIN), tip: `Arsène is out: Arsène Dagger Slash (1.2x) and Tetrakarn / Makarakarn. Gauge ${Math.ceil(p.rebel)}%: drains 25% a turn and 1% per point of damage taken.` });
  if (p.copied) { const left = (p.f.sp.copyHits || 3) - p.copyHits; out.push({ id: 'copy', n: left, img: stockUrl(p.copiedFrom), tip: `Copy Ability: ${p.copied.name}. Lost after ${left} more hit${left === 1 ? '' : 's'}.` }); }
  return out;
}
// the Special's live status for the side panel (charge stages, bomb, copy)
function spView(p, g) {
  const sp = E.specOf(p);
  const M = E.RULES.MATS;
  return { craft: p.f.craft ? { tool: p.tool ? M[p.tool].name : null, toolId: p.tool, dur: p.toolDur, max: p.tool ? M[p.tool].dur : 0, mult: p.tool ? M[p.tool].mult : E.RULES.NO_TOOL_MULT, inv: p.inv.map(k => ({ id: k, name: M[k].name })), mineLeft: Math.max(0, E.mineCap(p) - (p.minedT === g.T ? p.minedN : 0)), mineCap: E.mineCap(p), best: p.inv.length ? M[E.RULES.MAT_RANK.find(m => p.inv.includes(m))].name : null } : null,
    go: p.f.sp.alt && p.f.sp.alt.id === 'busterwolf' ? p.goMode : null, arm: p.f.armSys ? { name: p.f.sp.arms[p.arm].name, dragonUp: p.dragonUp, losses: p.dragonLosses } : null, failBoost: p.failBoost || null,
    owner: String(p.copied ? p.copiedFrom : p.f.id).split('#')[0], name: sp.name, type: sp.typeLabel || (sp.menuSys ? '???' : TYPE[sp.type]), code: sp.menuSys || sp.typeLabel ? 'cmd' : sp.type, dmg: Math.round(E.spDmg(p, sp) * (sp.aura ? E.auraMult(p) : 1)), copied: !!p.copied, copyLeft: p.copied ? (p.f.sp.copyHits || 3) - p.copyHits : null, copyStock: p.copied ? stockUrl(p.copiedFrom) : null, copyFrom: p.copied ? p.copiedFrom : null,
    stages: sp.stages ? sp.stages.length - 1 : 0, charge: sp.stages ? p.charge : 0, maxed: E.maxed(p, sp), pikmin: p.pikmin ? p.pikmin.slice() : null, aura: p.f.aura ? Math.round(E.auraMult(p) * 100) / 100 : null, luma: p.f.luma ? { hp: p.luma, max: E.RULES.LUMA_HP, back: p.luma > 0 ? 0 : Math.max(0, p.lumaBack - g.T) } : null, leaves: p.leaves || 0, power: p.f.powerMeter ? p.power : null, powerMax: E.RULES.POWER_MAX, dur: sp.durability ? { left: E.durLeft(p, sp), max: sp.durability, id: sp.id } : null, levin: p.f.levin ? { left: p.levin, max: p.f.levin.max } : null, limit: p.f.limit ? Math.floor(p.limit) : null, ink: p.f.inkTank ? { n: p.ink, max: E.RULES.INK_MAX, color: p.skin === 'boy' ? 'blue' : 'orange' } : null, surge: (p.f.sp.surge || sp.surge) ? p.surge : null, mp: p.f.mpSys ? { n: p.mp, max: E.RULES.MP_MAX } : null, belly: p.f.belly ? { n: p.belly, max: E.RULES.BELLY_MAX } : null, rebel: p.f.rebel ? { n: Math.ceil(p.rebel), arsene: p.arsene } : null, revenge: p.revenge || null, powered: sp.poweredBonus ? p.powered : null, art: p.art && p.art.to >= g.T ? { name: p.art.name, left: p.art.to - g.T + 1 } : null, fruitSet: sp.fruitSets ? (p.fruitSet % sp.fruitSets.length) + 1 : null, ladder: (p.copied || p.f.sp).ladder ? { i: p.arm + 1, n: (p.copied || p.f.sp).arms.length, next: p.arm + 1 < (p.copied || p.f.sp).arms.length ? (p.copied || p.f.sp).arms[p.arm + 1].name : null } : null, pocket: p.pocket ? p.pocket.from : (sp.pocketSys ? '' : null), buff: p.buffT >= g.T ? p.buffT - Math.max(g.T, p.buffFrom) + 1 : 0, form: p.form ? p.form.name : null, bomb: p.bomb, bombName: sp.bombName || null, bombLeft: p.bomb && sp.autoT ? sp.autoT - (g.T - p.bombT) : null, waft: p.f.sp.id === 'chomp' || (p.copied && p.copied.id === 'chomp') ? Math.min(10, p.waft) : null, nana: p.f.nana ? p.nana : null, alt: !!(p.restReady && sp !== (p.copied || p.f.sp) && !(p.copied || p.f.sp).altWhen) };   // only Sing → Rest (opponent asleep)
}
function side(g, i, mine) {
  const p = g.p[i], f = p.f;
  return {
    id: f.id, name: p.form ? `${p.name} · ${p.form.name}` : p.name, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, dmgTurn: p.dmgTurn || 0, healTurn: p.healTurn || 0, atk: f.atk,
    shield: p.shield, maxShield: p.maxShield, shieldCost: E.shieldCost(p), shieldStreak: p.shieldStreak, poke: Math.round(E.pokeChance(p.shield) * 100), recent: mine ? p.recent.map(r => r.t) : null,   // your last 5 picks are only sent to you
    sp: spView(p, g), effects: effectList(p, g), sd: !!g.sd,
  };
}

// every button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], f = p.f, legal = E.legalActions(g, i), has = a => legal.some(l => E.sameAct(l, a));
  if (legal.length === 1 && legal[0].kind === 'stun') return [{ kind: 'stun', type: 'X', title: p.stunWhy === 'Shield break' ? 'Dizzy!' : p.stunWhy || 'Stunned', sub: "Can't act this turn" }];
  const out = [];
  const sA = E.actOf(p, { kind: 'basic', type: 'S' }), gA = E.actOf(p, { kind: 'basic', type: 'T' });
  out.push({ kind: 'basic', type: 'S', title: sA.name, sub: `Strike · ${Math.round(sA.pow)} DMG` });
  out.push({ kind: 'basic', type: 'T', icon: gA.type, title: gA.name, sub: `${TYPE[gA.type]} · ${Math.round(gA.pow)} DMG` });
  const sc = E.shieldCost(p), breaks = sc >= p.shield;
  out.push({ kind: 'basic', type: 'U', title: 'Shield', sub: `Shield · ${sc} Shield${breaks ? ' (breaks!)' : ''}` });
  const sp = E.specOf(p), d = Math.round(E.spDmg(p, sp) * (sp.aura ? E.auraMult(p) : 1));   // Aura Sphere includes Lucario's Aura
  // Hero: one Command Selection button that opens this turn's 4 spells (only sent to him)
  if (sp.menuSys) { const blockedAll = E.spReady(g, p);
    const options = E.variantsOf(p, sp).map((v, k) => ({ kind: 'sp', type: v.type, v: k + 1, title: v.name, mp: v.mp === 'all' ? 'All' : v.mp, text: v.text,
      sub: `${TYPE[v.type]}${v.mpBurst ? ` · ${Math.round(v.mpBurst * p.mp)} DMG` : v.dmg ? ` · ${v.dmg} DMG` : ''} · ${v.mp === 'all' ? 'all' : v.mp} MP`,
      blocked: blockedAll || (has({ kind: 'sp', type: v.type, v: k + 1 }) ? null : 'Not enough MP') }));
    for (const o of options) { const m = E.staleMult(p, 'sp:' + E.variantsOf(p, sp)[o.v - 1].id); if (m < 1) { o.stale = Math.round((1 - m) * 100); o.sub += ` · STALE −${o.stale}%`; } }
    out.push({ kind: 'menu', type: 'sp', icon: 'cmd', title: sp.name, sub: `Choose 1 of 4 spells · ${p.mp} MP`, options, blocked: blockedAll || (options.some(o => !o.blocked) ? null : 'Not enough MP') });
  }
  if (!sp.bonus && !sp.fruitSets && !sp.menuSys && !sp.noBase) out.push({ kind: 'sp', type: sp.type, title: sp.name, sub: `${p.copied ? 'Copied · ' : ''}${TYPE[sp.type]}${d ? ` · ${d} DMG` : ''}${sp.stages ? ` · stage ${p.charge}/${sp.stages.length - 1}` : ''}`,
    blocked: has({ kind: 'sp', type: sp.type }) ? null : E.spReady(g, p) || 'Unavailable' });
  if (!sp.bonus && !sp.menuSys) E.variantsOf(p, sp).forEach((v, k) => out.push({ kind: 'sp', type: v.type, v: k + 1, title: v.name, sub: `${sp.fruitSets ? 'Bonus Fruit · ' : ''}${TYPE[v.type]} · ${v.dmg} DMG`,
    blocked: has({ kind: 'sp', type: v.type, v: k + 1 }) ? null : E.spReady(g, p) || 'Unavailable' }));
  for (const a of out) if (!a.blocked && a.kind !== 'menu' && !has(a)) a.blocked = 'Unavailable';
  // move staling: tell the player before they pick a stale move
  for (const a of out) { if (a.kind === 'menu') continue; const m = E.staleMult(p, E.moveKey(a, p)); if (m < 1) { a.stale = Math.round((1 - m) * 100); a.sub += ` · STALE −${a.stale}%${E.FAMILY[a.type] === 'S' ? ` · +${a.stale}% Parry` : ''}`; } }
  return out;
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    rv = { turn: reveal.turn, kind: reveal.kind, tie: reveal.tie, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts),
      before: { hp: pick(reveal.before.hp), shield: pick(reveal.before.shield), art: pick(reveal.before.art) },
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  return {
    turn: g.T, over: g.over, winner: g.winner, seat, sd: !!g.sd, sdStart: g.sdStart || 0,
    me: side(g, seat, true), opp: side(g, 1 - seat, false),
    actions: g.over ? [] : actionList(g, seat), canDetonate: !g.over && E.legalActions(g, seat).some(a => a.det), canPlant: !g.over && E.legalActions(g, seat).some(a => a.plant), canSwap: !g.over && E.legalActions(g, seat).some(a => a.swap),
    arts: g.p[seat].f.arts && !g.sd ? ['buster', 'shield', 'speed'].map(n => ({ name: n, ready: (g.p[seat].artCd[n] || 0) <= g.T, cd: Math.max(0, (g.p[seat].artCd[n] || 0) - g.T), active: !!(g.p[seat].art && g.p[seat].art.name === n && g.p[seat].art.to >= g.T) })) : null,
    nextForm: g.p[seat].forms ? g.p[seat].forms[(g.p[seat].formI + 1) % g.p[seat].forms.length].formName : g.p[seat].f.armSys ? g.p[seat].f.sp.arms[(g.p[seat].arm + 1) % 3].name : null,
    swapLabel: g.p[seat].f.armSys ? 'Switch ARM' : 'Switch',
    craft: E.canCraft(g, seat) && !pending[seat],
    bombName: E.specOf(g.p[seat]).bombName || (g.p[seat].f.sp.bombName) || 'Remote Bomb',
    invisible: g.invisT === g.T,
    waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv,
  };
}

function actLabel(g, i, a) {
  const p = g.p[i], A = E.actOf(p, a);
  if (a.kind === 'stun') return { title: p.stunWhy === 'Shield break' ? 'Dizzy!' : p.stunWhy || 'Stunned', sub: "Can't act", type: 'X' };
  const det = (a.det ? ' + Detonate' : '') + (a.plant ? ' + C4' : '') + (a.swap ? ' + Switch' : '') + (a.art ? ` + ${a.art.charAt(0).toUpperCase() + a.art.slice(1)}` : '');
  if (a.kind === 'sp' && p.f.mpSys) return { title: A.name + det, sub: `Command Selection · ${TYPE[A.type]}${A.pow ? ` · ${Math.round(A.pow)}` : ''}`, type: A.type, sp: true };
  if (a.kind === 'sp') return { title: A.name + det, sub: `Special · ${TYPE[A.type]}${A.pow ? ` · ${Math.round(A.pow)}` : ''}`, type: A.type, sp: true };
  return { title: A.name + det, sub: TYPE[A.type], type: A.type };
}
module.exports = { view, actLabel, art, TYPE };
