// Random-play smoke test: every fighter vs random opponents, random legal actions. Reports crashes and stuck games.
const E = require('../src/engine'), { FIGHTERS } = require('../src/fighters');
let games = 0, crashes = 0, draws = 0, turns = 0;
const N = +process.argv[2] || 300;
let seed = 7;
for (let k = 0; k < N; k++) {
  const a = FIGHTERS[(k * 7) % FIGHTERS.length], b = FIGHTERS[(k * 13 + 5) % FIGHTERS.length];
  const g = E.newGame(a, b, seed++); g.events = []; g.stats = [0, 1].map(() => ({ dealt: 0, hitTaken: 0, otherTaken: 0, healed: 0, biggest: 0, fsDamage: 0, unique: {} }));
  try {
    while (!g.over) {
      const acts = [0, 1].map(i => { const l = E.legalActions(g, i); return l[Math.floor(g.rng() * l.length)]; });
      E.resolve(g, acts); g.events.length = 0;
      for (const p of g.p) { if (isNaN(p.hp) || isNaN(p.meter)) throw new Error('NaN state ' + p.f.id); if (p.shield < 0 || p.shield > 5) throw new Error('shield ' + p.shield + ' ' + p.f.id); }
    }
    turns += g.T; games++; if (g.winner === -1) draws++;
  } catch (e) { crashes++; console.log('CRASH', a.id, 'vs', b.id, 'seed', seed - 1, e.stack.split('\n').slice(0, 4).join('\n')); }
}
console.log({ games, crashes, draws, avgTurns: (turns / games).toFixed(1) });
