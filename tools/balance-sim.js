// Balance simulation: every ordered matchup (both seats) played N times with a weighted-random policy.
// node tools/balance-sim.js [gamesPerOrderedPair] [outfile]
'use strict';
const fs = require('fs');
const E = require('../src/engine'), { FIGHTERS } = require('../src/fighters');
const N = +process.argv[2] || 20, OUT = process.argv[3] || '/tmp/balance.json';
const ids = FIGHTERS.map(f => f.id), idx = Object.fromEntries(ids.map((id, i) => [id, i]));
const W = ids.map(() => ids.map(() => 0)), D = ids.map(() => ids.map(() => 0)), G = ids.map(() => ids.map(() => 0)), TURNS = [];
let seed = 7000;
function pick(g, i) {
  const l = E.legalActions(g, i);
  const fs_ = l.filter(a => a.kind === 'fs'); if (fs_.length) return { ...fs_[0] };            // always cash in a Final Smash
  const w = l.map(a => a.kind === 'skill' ? 2 : a.kind === 'basic' && a.taunt ? 0.2 : 1);
  let r = g.rng() * w.reduce((x, y) => x + y, 0), k = 0; while (r >= w[k] && k < l.length - 1) { r -= w[k]; k++; }
  const x = { ...l[k] }; if (g.p[i].f.id === 'hero') x.pick = Math.floor(g.rng() * 4); return x;
}
const t0 = Date.now(); let errors = 0;
for (let a = 0; a < FIGHTERS.length; a++) for (let b = 0; b < FIGHTERS.length; b++) for (let k = 0; k < N; k++) {
  const g = E.newGame(FIGHTERS[a], FIGHTERS[b], seed++);
  try { while (!g.over) { E.prepTurn(g); E.resolve(g, [pick(g, 0), pick(g, 1)]); } } catch (e) { errors++; continue; }
  G[a][b]++; TURNS.push(g.T);
  if (g.winner === 0) W[a][b]++; else if (g.winner === 1) W[b][a]++; else D[a][b]++;     // W[x][y] = games x beat y
}
console.log(`${FIGHTERS.length * FIGHTERS.length * N} games in ${((Date.now() - t0) / 1000).toFixed(0)}s, ${errors} errors`);
fs.writeFileSync(OUT, JSON.stringify({ ids, names: FIGHTERS.map(f => f.name), N, W, D, G, avgTurns: TURNS.reduce((x, y) => x + y, 0) / TURNS.length }));
