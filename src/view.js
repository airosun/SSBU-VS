// What each player is allowed to see: both sides, the actions on offer, and the turn reveal.
'use strict';
const E = require('./engine');
const ART = require('../data/art.json');
const TYPE = E.TYPE;

// Pokémon Trainer and Pyra/Mythra swap art with their current form
function art(p) {
  const key = p.skin ? `${p.f.id}@${p.skin}` : p.f.id, a = ART[key] || ART[p.f.id] || {};
  // Pokémon Trainer and Pyra/Mythra show the active Pokémon / form, each with its own sprite and framing
  const form = p.f.id === 'pt' ? `pt#${['squirtle', 'ivysaur', 'charizard'][p.mem.poke || 0]}` : p.f.id === 'pyra' ? (p.mem.form ? 'pyra#mythra' : 'pyra#pyra') : null;
  if (form && ART[form]) return { img: ART[form].front, fallback: a.front, v: 'base', key: form };
  // Joker with Arsene out: the Joker + Arsene sprite for his costume
  if (p.f.id === 'joker' && p.buff && p.buff.name === 'Arsene' && ART[key + '#arsene']) return { img: ART[key + '#arsene'].front, fallback: a.front, v: 'base', key: key + '#arsene' };
  return { img: a.front, v: 'base', key };
}

// Monado Arts, shown with their kanji from earlier games (斬 Buster, 盾 Shield, 疾 Speed)
const MONADO = [
  { name: 'Buster', kanji: '斬', color: '#b06bff', tip: 'wins deal +4, but takes +4 from every hit' },
  { name: 'Shield', kanji: '盾', color: '#ffd23f', tip: 'takes 4 less from every hit, but wins deal 4 less' },
  { name: 'Speed', kanji: '疾', color: '#3da2ff', tip: 'Grab wins deal +3, but Smash wins deal 3 less' },
];
function effectList(p, g) {
  const Tn = g.T, out = [];
  for (const kind of Object.keys(E.DOT)) {
    const bs = p.burns.filter(b => (b.kind || 'burn') === kind); if (!bs.length) continue;
    const total = bs.reduce((a, b) => a + b.x * b.left, 0), per = bs.reduce((a, b) => a + b.x, 0);
    const t = Math.max(...bs.map(b => b.left + Math.max(0, (b.start || 0) - Tn)));
    out.push({ id: kind, debuff: true, n: per, t, tip: `${E.DOT[kind][1]}: takes ${per} damage at the end of each turn for ${t} more turn${t > 1 ? 's' : ''}, ${total} total.` });
  }
  for (const b of p.pend) out.push({ id: 'bomb', debuff: true, n: b.x, t: b.at - Tn + 1, tip: `${b.why}: ${b.x} damage at the end of ${b.at === Tn ? 'this turn' : 'next turn'}${b.avoid.length ? ' unless they Shield' : ''} (a Dodge avoids it).` });
  if (p.stunT === Tn) out.push({ id: 'dizzy', debuff: true, t: 1, tip: `${p.stunWhy || 'Stunned'}: can't act this turn.` });
  else if (p.stunT === Tn + 1) out.push({ id: 'dizzy', debuff: true, t: 1, tip: `${p.stunWhy || 'Stunned'}: can't act next turn.` });
  if ((p.sigLock || 0) >= Tn) out.push({ id: 'sealed', debuff: true, t: p.sigLock - Tn + 1, tip: `Can't use ${p.f.sig.name}` });
  for (const t of ['S', 'T', 'U']) if (E.locked(p, t, Tn)) {
    const left = p.locks[t] - Tn + 1;
    out.push({ id: 'lock', type: t, debuff: true, t: left, tip: `Can't use ${TYPE[t]}${left > 1 ? ` for ${left} turns` : ' this turn'}` });
  }
  if (p.forced && p.forced.T === Tn) out.push({ id: 'forced', debuff: true, t: 1, tip: `Must use ${TYPE[p.forced.type]} this turn` });
  if (p.buff && p.buff.until >= Tn) out.push({ id: 'charge', n: p.buff.bonus, t: p.buff.uses ? null : p.buff.until - Tn + 1, tip: `${p.buff.name}: ${p.buff.uses ? `next ${p.buff.uses > 1 ? p.buff.uses + ' wins' : 'win'}` : 'wins'} deal +${p.buff.bonus}` });
  if (p.mem.weaken) out.push({ id: 'weak', debuff: true, n: p.mem.weaken, tip: `Weakened: next win deals ${p.mem.weaken} less` });
  if ((p.mem.inkUntil || 0) >= Tn) out.push({ id: 'ink', debuff: true, n: p.mem.ink, t: p.mem.inkUntil - Tn + 1, tip: `Inked: takes +${p.mem.ink} from every hit` });
  if ((p.mem.guardT || 0) === Tn) out.push({ id: 'guard', n: p.mem.guard, t: 1, tip: `${p.mem.guardName}: takes ${p.mem.guard} less this turn` });
  if (p.mem.copied) out.push({ id: 'copy', tip: `Copy Ability: ${p.mem.copied.name}` });
  if (p.mem.c4Stuck) out.push({ id: 'c4', tip: 'C4 stuck on the opponent: detonates for 8 on Snake\'s next exchange win' });
  if ((p.mem.artUntil || 0) >= Tn) { const A = MONADO[p.mem.art]; out.push({ id: 'art', glyph: A.kanji, color: A.color, t: p.mem.artUntil - Tn + 1, tip: `Monado ${A.name}: ${A.tip}` }); }
  if (p.f.id === 'pt') out.push({ id: 'form', tip: `Active: ${['Squirtle (Smash +2)', 'Ivysaur (Grab +3)', 'Charizard (Smash +5)'][p.mem.poke || 0]}` });
  if (p.f.id === 'pyra') out.push({ id: 'form', tip: p.mem.form ? 'Mythra: Shield wins +3' : 'Pyra: Smash wins +3' });
  return out;
}

// the resource bar as drawn: pips (color, icon, pill colors) plus Cloud's full-bar flash and Joker's Arsene drain
function resView(p, g) {
  const f = p.f, L = f.res.look || {}, r = { name: f.res.name, n: p.res, max: p.maxRes, pips: p.pips, icon: p.pips.some(x => x.i) };
  if (L.flash && p.res >= p.maxRes) r.flash = L.flash;
  if (L.arsene && p.buff && p.buff.name === 'Arsene' && p.buff.until >= g.T) {
    const left = p.buff.until - g.T + 1;                      // Arsene lasts 3 turns; the bar drains with him
    r.pips = p.pips.map(x => ({ ...x, c: L.arsene })); r.n = Math.ceil(p.maxRes * left / 3); r.mode = 'arsene'; r.label = `Arsene · ${left} turn${left > 1 ? 's' : ''}`;
  }
  return r;
}
function side(g, i, viewer) {
  const p = g.p[i], o = g.p[1 - i], f = p.f;
  const hidden = f.passive.hideShield && viewer !== i;   // Snake's Cypher: opponents can't see his Shield meter
  return {
    id: f.id, name: p.name, art: art(p), hp: Math.max(0, p.hp), maxHp: p.maxHp, dmgTurn: p.dmgTurn || 0, healTurn: p.healTurn || 0, atk: f.atk,
    fs: p.fs, maxFs: p.maxFs, fsReady: p.fs >= p.maxFs,
    shield: hidden ? null : p.shield, maxShield: p.maxShield, shieldCost: hidden ? null : E.shieldCost(p), shieldStreak: hidden ? null : p.shieldStreak,
    dodges: p.dodges, dodgeBlock: E.dodgeReady(g, p),
    res: resView(p, g),
    smash: E.smashName(g, p, o), effects: effectList(p, g), sd: !!g.sd,
    monado: f.id === 'shulk' ? { arts: MONADO.map(a => ({ name: a.name, kanji: a.kanji, color: a.color, tip: a.tip })), active: (p.mem.artUntil || 0) >= g.T ? p.mem.art : -1, left: (p.mem.artUntil || 0) >= g.T ? p.mem.artUntil - g.T + 1 : 0, cd: [0, 1, 2].map(k => !(p.mem.art === k && (p.mem.artUntil || 0) >= g.T) && ((p.mem.cd || {})[k] || 0) >= g.T) } : null,
  };
}

function sigBlock(g, i) {
  const p = g.p[i], o = g.p[1 - i];
  const r = E.sigReady(g, p, o); if (r) return r;
  if (E.locked(p, E.sigType(p, o), g.T)) return `${TYPE[E.sigType(p, o)]} blocked`;
  return 'Unavailable';
}
// every button the player should see this turn, usable or greyed out with the reason
function actionList(g, i) {
  const p = g.p[i], o = g.p[1 - i], f = p.f, legal = E.legalActions(g, i), has = a => legal.some(l => E.sameAct(l, a));
  if (legal.length === 1 && legal[0].kind === 'stun') return [{ kind: 'stun', type: 'X', title: p.stunWhy === 'Shield break' ? 'Dizzy!' : p.stunWhy || 'Stunned', sub: "Can't act this turn" }];
  const forced = p.forced && p.forced.T === g.T ? 'Forced' : null;
  const why = t => g.sd ? null : forced || (E.locked(p, t, g.T) ? 'Blocked' : null);
  const out = [];
  const rest = E.smashName(g, p, o) === 'Rest';
  out.push({ kind: 'basic', type: 'S', title: E.smashName(g, p, o), sub: rest ? 'Smash · Rest: +20 on a win' : 'Smash · beats Grab', rest, blocked: has({ kind: 'basic', type: 'S' }) ? null : why('S') || 'Blocked' });
  out.push({ kind: 'basic', type: 'T', title: 'Grab', sub: 'Grab · beats Shield', blocked: has({ kind: 'basic', type: 'T' }) ? null : why('T') || 'Blocked' });
  const sc = E.shieldCost(p), breaks = !g.sd && sc >= p.shield;
  out.push({ kind: 'basic', type: 'U', title: 'Shield', sub: g.sd ? 'Shield · beats Smash' : `Shield · beats Smash · ${sc} Shield${breaks ? ' (breaks!)' : ''}`,
    blocked: has({ kind: 'basic', type: 'U' }) ? null : why('U') || 'Blocked' });
  if (g.sd) return out;
  const s = E.sigOf(p, o), st = E.sigType(p, o);
  const cost = f.sig.spendAll ? `all ${f.res.name}` : f.sig.cost ? `${f.sig.cost} ${f.res.name}` : 'free';
  if (f.id === 'hero' && !f.sig.copy) E.sigOptions(p, g).forEach((x, k) =>
    out.push({ kind: 'sig', type: st, opt: k, title: x.name, sub: `${k ? 'Random spell' : 'Command Selection'} · ${TYPE[st]} · ${cost} · ${x.tip}`,
      blocked: has({ kind: 'sig', type: st, opt: k }) ? null : forced || sigBlock(g, i) }));
  else if (f.sig.options) f.sig.options.forEach((nm, k) => { const A = MONADO[k];
    out.push({ kind: 'sig', type: st, opt: k, title: `${A.kanji} ${nm}`, sub: `${f.sig.name} · ${TYPE[st]} · ${cost} · ${A.tip}`,
      blocked: has({ kind: 'sig', type: st, opt: k }) ? null : forced || (f.sig.optBlock && f.sig.optBlock(p, g, k)) || sigBlock(g, i) }); });
  else out.push({ kind: 'sig', type: st, title: f.sig.copy ? (s ? `Copy: ${s.name}` : f.sig.name) : f.sig.name, sub: `Signature · ${TYPE[st]} · ${cost}`,
    blocked: has({ kind: 'sig', type: st }) ? null : forced || sigBlock(g, i) });
  out.push({ kind: 'fs', type: 'FS', title: f.fs.name, sub: `Final Smash · full gauge (${p.maxFs})`, blocked: has({ kind: 'fs', type: 'FS' }) ? null : forced || `Needs ${p.maxFs} charge` });
  out.push({ kind: 'dodge', type: 'D', title: 'Dodge', sub: `Dodge · avoids everything · ${p.dodges} left`, blocked: has({ kind: 'dodge', type: 'D' }) ? null : E.dodgeReady(g, p) || 'Unavailable' });
  return out;
}

function view(g, seat, pending, reveal) {
  let rv = null;
  if (reveal) {
    const pick = a => (seat === 1 ? [a[1], a[0]] : a);
    rv = { turn: reveal.turn, kind: reveal.kind, tie: reveal.tie, winner: reveal.winner < 0 ? -1 : reveal.winner === seat ? 'me' : 'opp', acts: pick(reveal.acts),
      before: { hp: pick(reveal.before.hp), fs: pick(reveal.before.fs), shield: pick(reveal.before.shield), res: pick(reveal.before.res), art: pick(reveal.before.art) },
      events: reveal.events, announce: (reveal.announce || []).map(a => ({ side: a.side === seat ? 'me' : 'opp', text: a.text })) };
  }
  return {
    turn: g.T, over: g.over, winner: g.winner, seat, sd: !!g.sd, sdStart: g.sdStart || 0,
    me: side(g, seat, seat), opp: side(g, 1 - seat, seat),
    actions: g.over ? [] : actionList(g, seat),
    waiting: !!pending[seat], oppReady: !!pending[1 - seat], reveal: rv,
  };
}

function actLabel(g, i, a) {
  const p = g.p[i], o = g.p[1 - i], f = p.f;
  if (a.kind === 'fs') return { title: f.fs.name, sub: 'FINAL SMASH', type: 'FS' };
  if (a.kind === 'dodge') return { title: 'Dodge', sub: 'Dodge', type: 'D' };
  if (a.kind === 'stun') return { title: p.stunWhy === 'Shield break' ? 'Dizzy!' : p.stunWhy || 'Stunned', sub: "Can't act", type: 'X' };
  if (a.kind === 'sig' && f.id === 'hero' && Number.isInteger(a.opt)) return { title: a.opt ? `Hocus Pocus: ${p.mem.spell || '?'}` : p.mem.spell || 'Command Selection', sub: `Command Selection · ${TYPE[a.type]}`, type: a.type, sig: true };
  if (a.kind === 'sig' && f.sig.options && Number.isInteger(a.opt)) return { title: `Monado ${f.sig.options[a.opt]}`, sub: `Signature · ${TYPE[a.type]}`, type: a.type, sig: true };
  if (a.kind === 'sig') { const s = E.sigOf(p, o); return { title: f.sig.copy ? `Copy: ${s.name}` : s.name, sub: `Signature · ${TYPE[a.type]}`, type: a.type, sig: true }; }
  if (a.type === 'U') return { title: 'Shield', sub: `Shield · ${E.shieldCost(p)} Shield`, type: 'U' };
  return { title: a.type === 'S' ? E.smashName(g, p, o) : 'Grab', sub: TYPE[a.type], type: a.type };
}
module.exports = { view, actLabel, art, TYPE };
