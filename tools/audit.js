// Every fighter: Final Smash vs each opposing action, and Special vs each type, with full meter. Reports crashes/NaN and FS outcomes.
const E = require('../src/engine'), { FIGHTERS, BY_ID } = require('../src/fighters');
let bad = 0;
for (const f of FIGHTERS) for (const o of ['mario', 'fox', 'snake']) {
  for (const t of ['A', 'S', 'G']) {
    try {
      const g = E.newGame(f, BY_ID[o], 5); g.events = []; g.p[0].meter = 8; g.p[1].meter = 4;
      const fs = E.legalActions(g, 0).find(a => a.kind === 'fs'), b = E.legalActions(g, 1).find(a => a.type === t);
      E.resolve(g, [fs, b]);
      if (g.p.some(p => isNaN(p.hp) || isNaN(p.meter) || p.shield < 0)) throw new Error('bad state');
      for (let k = 0; k < 6 && !g.over; k++) { g.p[0].meter = 8; const L = E.legalActions(g, 0), M = E.legalActions(g, 1); E.resolve(g, [L[Math.floor(g.rng() * L.length)], M[Math.floor(g.rng() * M.length)]]); }
    } catch (e) { bad++; console.log('CRASH', f.id, o, t, e.message); }
  }
  const g = E.newGame(f, BY_ID.mario, 9); g.events = []; g.p[0].meter = 8;
  const fs = E.legalActions(g, 0).find(a => a.kind === 'fs'); E.resolve(g, [fs, E.legalActions(g, 1).find(a => a.type === 'G')]);
  const d = 100 - g.p[1].hp; if (d < 8 || d > 40) console.log('FS damage check', f.id, d);
}
console.log(bad ? bad + ' crashes' : 'audit clean');
