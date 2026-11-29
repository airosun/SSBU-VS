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
{ const g = mk('falcon', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); ok(E.legalActions(g, 0)[0].kind === 'stun', 'end lag stuns Falcon'); }
{ // Dedede Gordo sent back by Attack
  const g = mk('dedede', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'A')); ok(g.p[0].hp === 110 - 20 - 10, 'Gordo sent back (hp ' + g.p[0].hp + ')'); }
{ // Young Link boomerang returns 2 turns later
  const g = mk('ylink', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'G')); const h1 = g.p[1].hp;
  turn(g, act(g, 0, 'basic', 'S'), act(g, 1, 'basic', 'G')); turn(g, act(g, 0, 'basic', 'G'), act(g, 1, 'basic', 'G'));
  ok(g.p[1].hp < h1, 'boomerang comes back (' + h1 + ' -> ' + g.p[1].hp + ')'); }
{ // Hero never crashes & Kamikaze rare
  let k = 0; for (let s = 1; s < 400; s++) { const g = mk('hero', 'mario', s); g.p[0].meter = 4; const a = act(g, 0, 'skill'); E.resolve(g, [a, act(g, 1, 'basic', 'S')]); if (g.events.some(e => /Kamikaze/.test(e))) k++; }
  ok(k > 5 && k < 40, 'Kamikaze about 5% (' + k + '/400)'); }
{ // Witch Time: Bayonetta takes 2
  const g = mk('bayo', 'mario'); g.p[0].meter = 4; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(g.p[0].hp === 98 && g.p[0].mem.wt === g.T, 'Witch Time costs 2 HP and arms wt'); }
{ // Shulk Monado cooldown
  const g = mk('shulk', 'mario'); g.p[0].meter = 8; g.p[0].mem.artPick = 'buster'; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S'));
  ok(g.p[0].mem.art === 'buster', 'Monado Buster active'); g.p[0].mem.artPick = 'buster'; turn(g, act(g, 0, 'skill'), act(g, 1, 'basic', 'S')); ok(g.p[0].mem.art !== 'buster', 'used Art cannot be re-picked (' + g.p[0].mem.art + ')'); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
