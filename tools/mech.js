// Targeted mechanics checks
const E = require('../src/engine'), { BY_ID } = require('../src/fighters');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const mk = (a, b, seed = 3) => { const g = E.newGame(BY_ID[a], BY_ID[b], seed); g.events = []; return g; };
const act = (g, i, kind, type) => E.legalActions(g, i).find(a => a.kind === kind && (!type || a.type === type));
const turn = (g, a, b) => E.resolve(g, [a, b]);
{ // shield absorbs attack, loses a level; attack vs shield: shield wins
  const g = mk('mario', 'mario'); turn(g, act(g, 0, 'basic', 'A'), act(g, 1, 'basic', 'S'));
  ok(g.p[1].hp === 100 && g.p[1].shield <= 4, 'shield blocks attack, costs a level (hp ' + g.p[1].hp + ', sh ' + g.p[1].shield + ')'); }
{ // break after 5 attack hits into shield, then stun + free attack, then full refill
  const g = mk('mario', 'mario', 11); g.p[1].shield = 1;
  turn(g, act(g, 0, 'basic', 'A'), act(g, 1, 'basic', 'S'));
  ok(g.p[1].broken && g.p[1].stunT === g.T, 'shield break stuns next turn');
  const l = E.legalActions(g, 1); ok(l.length === 1 && l[0].kind === 'stun', 'stunned player has no choice');
  turn(g, act(g, 0, 'basic', 'A'), l[0]); ok(g.p[1].hp < 100, 'free attack lands on stunned player');
  ok(g.p[1].shield === 5 && !g.p[1].broken, 'shield fully refills after the break'); }
{ // a whiffed Shield still costs a level; consecutive Shields cost 1, 2, then break
  const g = mk('mario', 'mario', 5);
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].shield === 4 && g.p[1].shield === 4, 'both shielding costs each side 1 (' + g.p[0].shield + '/' + g.p[1].shield + ')');
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].shield === 2 && g.p[1].shield === 2, 'second consecutive shield costs 2 (total 3 used)');
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].broken && g.p[1].broken, 'third consecutive shield breaks your own shield'); }
{ // Hero's rolled command is exposed on the plan for the reveal card
  const g = mk('hero', 'mario', 3); g.p[0].meter = 4; const a = act(g, 0, 'skill', 'B'); const b = act(g, 1, 'basic', 'G'); const out = turn(g, a, b); const ra = out.acts[0];
  ok(ra.plan && typeof ra.plan.rolled === 'string', 'Hero plan records the rolled command (' + (ra.plan && ra.plan.rolled) + ')'); }
{ // block only pays the attack's value; being grabbed costs nothing; whiff vs Counter/Reflect/Buff pays
  let g = mk('mario', 'mario', 7); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'A')); ok(g.p[0].shield === 4, 'blocking an attack costs only its shield damage (sh ' + g.p[0].shield + ')');
  g = mk('mario', 'mario', 8); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'G')); ok(g.p[0].shield === 5, 'shield beaten by a Grab costs nothing (sh ' + g.p[0].shield + ')');
  g = mk('mario', 'mario', 9); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'G')); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].shield === 4, 'a whiff after a grabbed turn costs only 1 (sh ' + g.p[0].shield + ')'); }
{ // skipping a turn resets the cost
  const g = mk('mario', 'mario', 6);
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); turn(g, act(g, 0, 'basic', 'G'), act(g, 1, 'basic', 'G')); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S'));
  ok(g.p[0].shield === 4 && g.p[0].shStreak === 1, 'cost resets after a turn without shield (sh ' + g.p[0].shield + ')'); }
{ // shield recharges 1 stage per turn unused
  const g = mk('mario', 'mario'); g.p[0].shield = 2; turn(g, act(g, 0, 'basic', 'G'), act(g, 1, 'basic', 'G')); ok(g.p[0].shield === 3, 'shield recharges one stage when unused'); }
{ // Final Smash blocked by shield, heavy shield damage
  const g = mk('mario', 'mario'); g.p[0].meter = 8; turn(g, act(g, 0, 'fs'), act(g, 1, 'basic', 'S')); ok(g.p[1].hp === 100 && g.p[1].shield <= 1, 'FS blocked, shield -4 (' + g.p[1].shield + ')'); }
{ // FS that breaks shield in one
  const g = mk('marth', 'mario'); g.p[0].meter = 8; turn(g, act(g, 0, 'fs'), act(g, 1, 'basic', 'S')); ok(g.p[1].broken, 'Marth FS breaks shield outright'); }
{ // projectile reflected by Fox
  const g = mk('pikachu', 'fox'); g.p[0].meter = 4; g.p[1].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'skill')); ok(g.p[0].hp === 80, 'Fox reflects Thunder for 20 (hp ' + g.p[0].hp + ')'); }
{ // Reflector vs Attack: attacker wins, Fox trades 6
  const g = mk('mario', 'fox'); g.p[1].meter = 4; turn(g, act(g, 0, 'basic', 'A'), act(g, 1, 'skill')); ok(g.p[1].hp === 90 && g.p[0].hp === 94, 'Reflector trades with Attack (' + g.p[0].hp + '/' + g.p[1].hp + ')'); }
{ // C4 sticks, passes back on win, explodes after 4
  const g = mk('snake', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); ok(g.p[1].attach && g.p[1].attach.name === 'C4', 'C4 sticks (P beats G)');
  turn(g, act(g, 0, 'basic', 'G'), act(g, 1, 'basic', 'A')); ok(g.p[0].attach && !g.p[1].attach, 'C4 passed back after enemy wins'); }
{ // Falcon Punch KO + endlag
  const g = mk('falcon', 'mario'); g.p[0].meter = 4; g.p[1].hp = 40; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); ok(g.p[1].hp <= 0, 'Falcon Punch KOs under 20 HP'); }
{ // Dedede Gordo sent back by Attack
  const g = mk('dedede', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'A')); ok(g.p[0].hp === 110 - 20 - 10, 'Gordo sent back (hp ' + g.p[0].hp + ')'); }
{ // Young Link boomerang returns 2 turns later
  const g = mk('ylink', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); const h1 = g.p[1].hp;
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'G')); turn(g, act(g, 0, 'basic', 'G'), act(g, 1, 'basic', 'G'));
  ok(g.p[1].hp < h1, 'boomerang comes back (' + h1 + ' -> ' + g.p[1].hp + ')'); }
{ // Hero never crashes & Kamikaze rare
  let k = 0; for (let s = 1; s < 400; s++) { const g = mk('hero', 'mario', s); g.p[0].meter = 4; const a = act(g, 0, 'skill'); E.resolve(g, [a, act(g, 1, 'basic', 'S')]); if (g.events.some(e => /Kamikaze/.test(e))) k++; }
  ok(k > 5 && k < 40, 'Kamikaze about 5% (' + k + '/400)'); }
{ // Witch Time: costs 2 HP; the peek is only granted if the Counter wins, and lasts two turns
  let g = mk('bayo', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S'));
  ok(g.p[0].hp === 98 && !E.wtActive(g.p[0], g.T), 'Witch Time that does not win grants no peek (still costs 2 HP)');
  g = mk('bayo', 'mario'); g.p[0].meter = 4; const T0 = g.T; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'A'));
  ok(g.p[0].hp === 98 && E.wtActive(g.p[0], T0 + 1) && E.wtActive(g.p[0], T0 + 2) && !E.wtActive(g.p[0], T0 + 3) && !E.wtActive(g.p[0], T0), 'winning Witch Time covers the next TWO turns'); }
{ // R.O.B.: Robo Beam charge is a passive, stages 0-3: starts full, firing drains to 0, +1 stage per turn, can't fire at 0
  const g = mk('rob', 'mario', 4); g.p[0].meter = 8; ok((g.p[0].mem.rc == null ? 3 : g.p[0].mem.rc) === 3, 'R.O.B. starts at stage 3');
  const can = () => E.legalActions(g, 0).some(a => a.kind === 'skill');
  const dmgOf = () => { const a = act(g, 0, 'skill'); const hp = g.p[1].hp; turn(g, a, act(g, 1, 'basic', 'G')); return hp - g.p[1].hp; };
  const d1 = dmgOf(); ok(d1 === 22 && g.p[0].mem.rc === 0, 'first Robo Beam deals 22 and drains to stage 0 (' + d1 + '/' + g.p[0].mem.rc + ')');
  ok(!can(), 'cannot fire at stage 0');
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.rc === 1 && can(), 'stage 1 can fire');
  const d2 = dmgOf(); ok(d2 === 11, 'stage 1 deals 11 (' + d2 + ')');
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.rc === 2, 'recharges 1 stage per turn (' + g.p[0].mem.rc + ')'); }
{ // Shulk Monado cooldown
  const g = mk('shulk', 'mario'); g.p[0].meter = 8; g.p[0].mem.artPick = 'buster'; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S'));
  ok(g.p[0].mem.art === 'buster', 'Monado Buster active'); g.p[0].mem.artPick = 'buster'; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.art !== 'buster', 'used Art cannot be re-picked (' + g.p[0].mem.art + ')'); }
{ // end lag only when the Special does not land
  let g = mk('falcon', 'mario', 21); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); ok(E.legalActions(g, 0)[0].kind !== 'stun', 'Falcon Punch that lands has no end lag');
  g = mk('falcon', 'mario', 21); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(E.legalActions(g, 0)[0].kind === 'stun', 'Falcon Punch into a Shield leaves end lag'); }
{ // Samus: firing a Charge Shot that loses drains the charge
  const g = mk('samus', 'mario', 22); g.p[0].meter = 4; g.p[0].mem.cs = 3; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.cs === 0 || g.p[0].mem.cs === 1, 'lost Charge Shot drains charge (' + g.p[0].mem.cs + ', passive +1 allowed next turn)');
  const d = mk('dsamus', 'mario', 23); turn(d, act(d, 0, 'basic', 'S'), act(d, 1, 'basic', 'S')); ok(d.p[0].mem.cs === 1, 'Dark Samus charges passively on a non-fire turn'); }
{ // Pyra swap optional
  let g = mk('pyra', 'mario', 24); g.p[0].meter = 4; g.p[0].mem.swap = false; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(isFinite(g.p[0].hp) && (g.p[0].mem.form || 'P') === 'P', 'Pyra stays Pyra without the swap option');
  g = mk('pyra', 'mario', 24); g.p[0].meter = 4; g.p[0].mem.swap = true; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.form === 'M', 'Pyra swaps to Mythra when chosen'); }
{ // Olimar loses the first Pikmin; Pichu recoil on every win; Byleth pulse spent on a win
  const g = mk('olimar', 'mario', 25); g.p[0].mem.pc = ['red', 'blue', 'white']; turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'G')); ok(g.p[0].mem.pc.join() === 'blue,white', 'Olimar loses the first Pikmin (' + g.p[0].mem.pc + ')');
  const p = mk('pichu', 'mario', 26); turn(p, act(p, 0, 'basic', 'G'), act(p, 1, 'basic', 'S')); ok(p.p[0].hp === 99, 'Pichu takes recoil on a Grab win (' + p.p[0].hp + ')');
  const b = mk('byleth', 'mario', 27); b.p[0].mem.dpArmed = true; turn(b, act(b, 0, 'basic', 'A'), act(b, 1, 'basic', 'G')); ok(b.p[0].mem.dp === 1, 'Byleth Divine Pulse is spent even on a win'); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
