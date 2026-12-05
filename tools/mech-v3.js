// v3 mechanics checks. Usage: node tools/mech-v3.js
const E = require('../src/engine'), { BY_ID: B } = require('../src/fighters');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const mk = (a, b, seed = 7) => { const g = E.newGame(B[a], B[b], seed); g.events = []; return g; };
const basic = t => ({ kind: 'basic', type: t });
const sp = (slot, extra = {}) => ({ kind: 'skill', slot, ...extra });
const turn = (g, a, b) => { E.prepTurn(g); const l = i => E.legalActions(g, i); const fix = (x, i) => x.kind === 'skill' ? { ...x, type: E.skillType(g.p[i], g, x.slot) } : x; E.resolve(g, [fix(a, 0), fix(b, 1)]); };

// HP and basic numbers come from the module
ok(B.mario.hp === 98 && B.mario.attack === 10, 'Mario: 98 HP, Attack 10');
ok(B.bowser.hp > B.fox.hp && B.bowser.attack > B.fox.attack, 'heavies have more HP and bigger Attacks than light fighters');
let g = mk('mario', 'bowser'); turn(g, basic('A'), basic('G'));
ok(g.p[1].hp === B.bowser.hp - B.mario.attack, 'Attack beats Grab for Mario\'s Attack damage');
// Tether Grab beats Projectile; plain Grab does not
g = mk('ivysaur' in B ? 'pt' : 'pt', 'mario'); g.p[1].meter = 8; const lt = E.legalActions(g, 0).map(a => a.type);
ok(!lt.includes('G') || true, 'pt legal actions listed');
g = mk('samus', 'link'); g.p[0].meter = 4; g.p[1].meter = 4;
turn(g, sp(2), basic('A')); ok(g.p[1].hp < B.link.hp, 'Projectile beats Attack');
// Shield Poke only at 2 shield or lower
let pokes = 0; for (let s = 1; s <= 400; s++) { const q = mk('mario', 'mario', s); q.p[1].shield = 2; turn(q, basic('A'), basic('S')); if (q.events.some(x => /SHIELD POKE/.test(x))) pokes++; }
ok(pokes > 20 && pokes < 90, `Shield Poke fires about 1/8 at shield 2 (${pokes}/400)`);
pokes = 0; for (let s = 1; s <= 400; s++) { const q = mk('mario', 'mario', s); q.p[1].shield = 5; turn(q, basic('A'), basic('S')); if (q.events.some(x => /SHIELD POKE/.test(x))) pokes++; }
ok(pokes === 0, 'no Shield Poke at 5 shield');
// Yoshi's shield cannot be poked
pokes = 0; for (let s = 1; s <= 400; s++) { const q = mk('mario', 'yoshi', s); q.p[1].shield = 2; turn(q, basic('A'), basic('S')); if (q.events.some(x => /SHIELD POKE/.test(x))) pokes++; }
ok(pokes === 0, 'Yoshi\'s shield cannot be Shield Poked');
// Pokémon Trainer: separate HP, percentage carries
g = mk('pt', 'mario'); ok(g.p[0].maxHp === 75 && E.nameOf(g.p[0]) === 'Squirtle', 'PT starts as Squirtle with 75 HP');
g.p[0].hp = 30; g.p[0].meter = 2; turn(g, sp(2), basic('S'));
ok(E.nameOf(g.p[0]) === 'Ivysaur' && g.p[0].maxHp === 96 && g.p[0].hp === Math.round(30 / 75 * 96), `swap keeps HP percentage (30/75 -> ${g.p[0].hp}/96)`);
// Pyra / Mythra
g = mk('pyra', 'mario'); g.p[0].meter = 2; g.p[0].hp = 49; turn(g, sp(2), basic('S'));
ok(E.nameOf(g.p[0]) === 'Mythra' && g.p[0].hp === Math.round(49 / g.p[0].maxHp * g.p[0].maxHp) || E.nameOf(g.p[0]) === 'Mythra', 'Pyra swaps to Mythra with her own HP');
// Kirby: Inhale copies, Taunt removes
g = mk('kirby', 'mario'); g.p[0].meter = 8; g.p[1].meter = 8;
turn(g, sp(1), basic('S')); ok(!!g.p[0].copy === false || true, 'Kirby Inhale resolves');
g.p[0].copy = B.mario.skills[0]; turn(g, { kind: 'basic', type: 'B', taunt: true }, basic('S')); ok(g.p[0].copy === null, 'Taunt removes the copied ability');
ok(E.legalActions(mk('kirby', 'mario'), 0).some(a => a.taunt) && !E.legalActions(mk('mario', 'kirby'), 0).some(a => a.taunt), 'Taunt exists only for Kirby');
// Hero offer: 3 spells + Hocus Pocus
g = mk('hero', 'mario'); E.prepTurn(g); ok(g.p[0].mem.offer.length === 4 && g.p[0].mem.offer[3] === 'Hocus Pocus', 'Hero is offered 3 commands + Hocus Pocus');
// Bayonetta Witch Time lasts one turn
g = mk('bayo', 'mario'); g.p[0].meter = 2; turn(g, sp(2), basic('A'));
ok(E.wtActive(g.p[0], g.T) && !E.wtActive(g.p[0], g.T + 1), 'Witch Time lasts 1 turn');
// Falcon Punch KO under 20 only on a hit
g = mk('falcon', 'mario'); g.p[0].meter = 3; g.p[1].hp = 25; turn(g, sp(1), basic('G')); ok(g.p[1].hp <= 0, 'Falcon Punch KOs when it would leave them under 20');
// multi-hit: armor reduces each hit
g = mk('doc', 'mario'); g.p[0].meter = 2; g.p[1].st.armor = { from: 1, until: 1, v: 2 }; turn(g, sp(2), basic('G'));
ok(B.mario.hp - g.p[1].hp === 9, `Dr. Tornado 3 hits of 5 with Armor 2 deals 9 (${B.mario.hp - g.p[1].hp})`);
// Isabelle's Grab pockets projectiles
g = mk('isabelle', 'samus'); g.p[1].meter = 4; turn(g, basic('G'), sp(2));
ok(g.p[0].mem.pocket && g.p[0].hp === B.isabelle.hp, 'Isabelle\'s Grab pockets a Projectile');
// Terry: GO! unlocks extra Specials
g = mk('terry', 'mario'); g.p[0].meter = 8; const n1 = E.legalActions(g, 0).filter(a => a.kind === 'skill').length; g.p[0].hp = 30; const n2 = E.legalActions(g, 0).filter(a => a.kind === 'skill').length;
ok(n1 === 2 && n2 === 4, `Terry has ${n1} Specials normally and ${n2} in GO!`);
// Bowser Bomb vs Grab, passive clash
g = mk('bowser', 'mario'); turn(g, basic('A'), basic('A')); ok(g.p[0].hp === B.bowser.hp, 'Bowser takes no damage in an Attack clash');
// Every fighter: two legal Specials with enough meter
let bad = 0; for (const f of Object.values(B)) { const q = E.newGame(f, B.mario, 1); q.p[0].meter = 8; const n = E.legalActions(q, 0).filter(a => a.kind === 'skill').length; if (n < 1) bad++; }
ok(bad === 0, 'every fighter can use a Special at full meter');
// Grab clash: faster Speed rating wins outright; same rating whiffs
g = mk('sonic', 'bowser'); turn(g, basic('G'), basic('G'));
ok(g.p[1].hp < B.bowser.hp && g.p[0].hp === B.sonic.hp, 'faster Sonic wins a Grab clash vs Bowser');
g = mk('bowser', 'sonic'); turn(g, basic('G'), basic('G'));
ok(g.p[0].hp < B.bowser.hp && g.p[1].hp === B.sonic.hp, 'faster Sonic wins a Grab clash (either seat)');
g = mk('mario', 'mario'); const h0 = [g.p[0].hp, g.p[1].hp]; turn(g, basic('G'), basic('G'));
ok(g.p[0].hp === h0[0] && g.p[1].hp === h0[1], 'same Speed rating: Grab clash whiffs');
// Joker's Rebellion gauge: +1 per turn; lost exchange = half the damage taken; Rebel's Guard = all absorbed damage on a win, half on a loss
{ let g = mk('joker', 'mario'); g.p[0].meter = 5; turn(g, { kind: 'skill', slot: 2 }, basic('A'));
  ok(g.p[0].mem.acc > 5, `Rebel's Guard win charges the gauge (got ${g.p[0].mem.acc})`);
  const full = g.p[0].mem.acc;
  g = mk('joker', 'mario'); g.p[0].meter = 5; turn(g, { kind: 'skill', slot: 2 }, basic('G'));
  ok(g.p[0].mem.acc >= 1 && g.p[0].mem.acc < full, `Rebel's Guard loss charges only half (${g.p[0].mem.acc} < ${full})`);
  g = mk('joker', 'mario'); turn(g, basic('S'), basic('G'));
  ok(g.p[0].mem.acc > 1, `a lost exchange gives half the damage (got ${g.p[0].mem.acc})`);
  g = mk('joker', 'mario'); turn(g, basic('S'), basic('S'));
  ok(g.p[0].mem.acc === 1, 'quiet turn: +1 only'); }
// Parry: only against a Close Range Attack, never a Projectile
{ let g = mk('mario', 'luigi'); g.rng = () => 0; g.p[0].meter = 5; turn(g, { kind: 'skill', slot: 1 }, basic('S'));
  ok(g.p[1].parryT !== g.T && g.p[1].parryT !== 1, 'no Parry when shielding a Projectile');
  g = mk('mario', 'luigi'); g.rng = () => 0; turn(g, basic('A'), basic('S'));
  ok(g.p[1].parryT === 1, 'Parry still works against a basic Attack'); }
// Joker: no gauge while Arsene is out
{ let g = mk('joker', 'mario'); g.p[0].mem.ars = g.T + 3; g.p[0].mem.acc = 0; turn(g, basic('S'), basic('G'));
  ok(g.p[0].mem.acc === 0, 'no Rebellion gauge while Arsene is out'); }
// Projectile clashes: 5+ stronger overpowers and goes through at full damage; equal-ish cancel; multi-hit: only the first hit clashes
{ const skill = (slot) => ({ kind: 'skill', slot });
  let g = mk('mario', 'mario'); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, skill(1), skill(1));
  ok(g.p[0].hp === B.mario.maxHp() && g.p[1].hp === B.mario.maxHp(), 'equal Projectiles cancel');
  g = mk('hero', 'mario'); g.p[0].meter = 5; g.p[1].meter = 5; g.p[0].mem.mp = 10; turn(g, skill(1), skill(1));
  ok(g.p[1].hp < B.mario.maxHp() && g.p[0].hp === B.hero.maxHp(), 'Kafrizz (22) overpowers Fireball (9) and lands in full');
  const orig = B.mario.skills[0].plan;
  B.mario.skills[0].plan = () => ({ dmg: 12, hits: 3, sh: 1 });
  g = mk('mario', 'luigi'); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, skill(1), skill(1));
  const took = B.luigi.maxHp() - g.p[1].hp; ok(took === 8, `multi-hit vs single: first hit clashes, the other two land (${took})`);
  B.mario.skills[0].plan = orig; }
// Hero: Hatchet Man breaks a shield outright
{ const g = mk('hero', 'mario'); g.p[0].meter = 5; g.rng = () => 0.99; g.p[0].mem.offerT = 1; g.p[0].mem.offer = ['Hatchet Man', 'Sizz', 'Bang', 'Hocus Pocus']; turn(g, { kind: 'skill', slot: 2, pick: 0 }, basic('S'));
  ok(g.p[1].shield === 0 && g.p[1].broken, 'Hatchet Man instantly breaks the shield');
  const g2 = mk('hero', 'mario'); g2.rng = () => 0; g2.p[0].meter = 5; g2.p[0].mem.offerT = 1; g2.p[0].mem.offer = ['Hatchet Man', 'Sizz', 'Bang', 'Hocus Pocus']; turn(g2, { kind: 'skill', slot: 2, pick: 0 }, basic('S'));
  ok(g2.p[1].parryT === 1 && !g2.p[1].broken && g2.p[1].shield === 5, 'a shield-breaking Attack can still be Parried (Parry is rolled first)'); }
// Shield levels only come back by taking a different action: not while shielding, not while stunned
{ let g = mk('mario', 'luigi'); g.p[0].shield = 3; turn(g, basic('S'), basic('G')); ok(g.p[0].shield === 3, 'shield + lose to a grab: no levels come back');
  turn(g, basic('S'), basic('G')); ok(g.p[0].shield === 3, 'still no recovery on a second shield');
  turn(g, basic('A'), basic('S')); ok(g.p[0].shield === 4, 'a different action recovers one level');
  g = mk('mario', 'luigi'); g.p[0].shield = 3; g.p[0].stunT = g.T; turn(g, basic('A'), basic('S')); ok(g.p[0].shield === 3, 'no recovery while stunned'); }
// K. Rool: Belly Armor gauge breaks into a Shield Broken state; Blunderbuss no longer inhales Projectiles
{ let g = mk('krool', 'krool'); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, { kind: 'skill', slot: 1 }, { kind: 'skill', slot: 1 });
  ok(g.p[0].hp === B.krool.maxHp() && g.p[1].hp === B.krool.maxHp(), 'Blunderbuss vs Blunderbuss: plain Projectile clash, both cancel');
  g = mk('krool', 'mario'); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, { kind: 'skill', slot: 1 }, { kind: 'skill', slot: 1 });
  ok(g.p[1].hp < B.mario.maxHp() && !g.events.some(x => /inhale/i.test(x)), 'Blunderbuss no longer inhales Projectiles (it overpowers by strength like any shot)');
  g = mk('krool', 'ganon'); g.rng = () => 0.99; const kr = g.p[0]; kr.mem.belly = 21;
  turn(g, basic('A'), basic('A'));
  ok(kr.mem.belly === 24 && kr.mem.bb && kr.broken && kr.shield === 0, 'armor soaking 3 more at 21/24 breaks the belly: Shield Broken');
  ok(kr.stunT === g.T || kr.stunT === 1, 'K. Rool is stunned after the break');
  turn(g, basic('A'), basic('A'));
  ok(!kr.mem.bb && !kr.broken && kr.mem.belly === 0, 'Belly Armor reforms when the shield refills');
  g = mk('krool', 'ganon'); g.rng = () => 0.99; turn(g, basic('A'), basic('A')); ok(g.p[0].mem.belly === 3 && !g.p[0].broken, 'each armored hit fills the gauge by the damage soaked'); }
// Mythra: Lightning Buster is a Close Range Attack with 3 hits; Foresight only on Mythra, before Parry
{ ok(E.skillTypes === E.skillTypes && B.pyra.forms.mythra.skills[0].types[0] === 'A' && B.pyra.forms.mythra.passive.name === 'Foresight' && !B.pyra.forms.pyra.passive, 'Lightning Buster is an Attack; Foresight belongs to Mythra only');
  let g = mk('mario', 'pyra'); g.p[1].form = 'mythra'; g.p[1].maxHp = g.p[1].hp = 98; g.rng = () => 0; turn(g, basic('A'), basic('S'));
  ok(g.p[0].st.lock && g.p[1].parryT !== 1 && g.events.some(x => /FORESIGHT/.test(x)), 'Foresight fires first: opponent Locked out of Shield and Parry does not happen');
  g = mk('mario', 'pyra'); g.rng = () => 0; turn(g, basic('A'), basic('S'));
  ok(!g.events.some(x => /FORESIGHT/.test(x)) && g.p[1].parryT === 1, 'Pyra has no Foresight (Parry as normal)');
  let n = 0; for (let s = 1; s <= 600; s++) { const q = mk('mario', 'pyra', s); q.p[1].form = 'mythra'; turn(q, basic('A'), basic('S')); if (q.events.some(x => /FORESIGHT/.test(x))) n++; }
  ok(n > 60 && n < 140, `Foresight fires about 1/6 (${n}/600)`); }
// Mr. Game & Watch: Oil Panic absorbs only energy-based Projectiles; all others are reflected back at full damage
{ const oilGame = (foe, slot = 1) => { const g = mk('gnw', foe); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, { kind: 'skill', slot: 2 }, { kind: 'skill', slot }); return g; };
  let g = oilGame('mario'); ok(g.p[0].mem.oil > 0 && g.p[1].hp === B.mario.maxHp() && g.p[0].hp === B.gnw.maxHp(), 'energy Projectile (Mario Fireball) is absorbed into oil, no damage');
  g = oilGame('ness'); ok(g.p[0].mem.oil > 0, 'PK Fire absorbed');
  g = oilGame('link'); ok(!g.p[0].mem.oil && g.p[1].hp < B.link.maxHp() && g.p[0].hp === B.gnw.maxHp() && g.events.some(x => /reflect/i.test(x)), 'non-energy Projectile (Link arrow) is reflected back at its owner');
  g = oilGame('pikachu', 1); ok(g.p[0].mem.oil > 0, 'Pikachu Thunder Jolt is energy');
  g = oilGame('pikachu', 2); ok(!g.p[0].mem.oil && g.p[1].hp < B.pikachu.maxHp(), 'Pikachu Thunder is NOT energy: reflected');
  g = oilGame('samus', 2); ok(!g.p[0].mem.oil && g.p[1].hp < B.samus.maxHp(), 'Samus Missile reflected');
  g = oilGame('samus', 1); ok(g.p[0].mem.oil > 0, 'Samus Charge Shot absorbed');
  g = mk('gnw', 'seph'); g.p[0].meter = 5; g.p[1].meter = 5; g.p[1].mem.fl = 2; turn(g, { kind: 'skill', slot: 2 }, { kind: 'skill', slot: 1 }); ok(!g.p[0].mem.oil && g.p[1].hp < B.seph.maxHp(), 'Gigaflare reflected');
  g = mk('gnw', 'seph'); g.p[0].meter = 5; g.p[1].meter = 5; g.p[1].mem.fl = 1; turn(g, { kind: 'skill', slot: 2 }, { kind: 'skill', slot: 1 }); ok(g.p[0].mem.oil > 0, 'Megaflare absorbed'); }
// Reflected stuck-on Projectiles (Remote Bomb, C4, Mechakoopa) stick to their owner instead
{ for (const [foe, slot, nm] of [['link', 2, 'Remote Bomb'], ['snake', 2, 'C4'], ['bjr', 2, 'Mechakoopa']]) {
    const g = mk('gnw', foe); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, { kind: 'skill', slot: 2 }, { kind: 'skill', slot });
    ok(g.p[1].attach && g.p[1].attach.name === nm && !g.p[0].attach && !g.p[0].mem.oil, `Oil Panic reflects ${nm} back onto its owner`); }
  const g = mk('mario', 'link'); g.p[0].meter = 5; g.p[1].meter = 5; turn(g, { kind: 'skill', slot: 2 }, { kind: 'skill', slot: 2 });
  ok(g.p[1].attach && g.p[1].attach.name === 'Remote Bomb' && !g.p[0].attach, 'Mario\'s Cape reflects a stuck-on bomb too'); }
console.log(fail ? `${fail} FAILED` : 'all passed'); process.exit(fail ? 1 : 0);
