// Crash test: every fighter plays random games against random opponents.
const E = require('../src/engine'), { FIGHTERS } = require('../src/fighters');
let games = 0, errs = {};
const N = +process.argv[2] || 6;
for (const a of FIGHTERS) for (const b of FIGHTERS) for (let k = 0; k < N; k++) {
  const g = E.newGame(a, b, 1000 + games++);
  try {
    while (!g.over) {
      E.prepTurn(g);
      const acts = [0, 1].map(i => { const l = E.legalActions(g, i); const x = { ...l[Math.floor(g.rng() * l.length)] }; if (a.id === 'hero' || b.id === 'hero') x.pick = Math.floor(g.rng() * 4); return x; });
      E.resolve(g, acts);
    }
  } catch (e) { const key = `${a.id} v ${b.id}: ${e.message}`; if (!errs[e.message.slice(0, 80)]) errs[e.message.slice(0, 80)] = [key, e.stack.split('\n').slice(0, 4).join('\n')]; }
}
console.log(games, 'games;', Object.keys(errs).length, 'distinct errors');
for (const k in errs) console.log('---', errs[k][0], '\n', errs[k][1]);
