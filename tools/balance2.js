// Round-robin CPU-vs-CPU balance report (no changes made): win rate per fighter, both seats.
const E = require('../src/engine'), AI = require('../src/ai'), { FIGHTERS } = require('../src/fighters');
const R = +process.argv[2] || 4, W = {}, G = {}, D = {}; let seed = 1000, turns = 0, games = 0, seat0 = 0, draws = 0;
for (const f of FIGHTERS) { W[f.id] = 0; G[f.id] = 0; }
for (const a of FIGHTERS) for (const b of FIGHTERS) { if (a === b) continue;
  for (let k = 0; k < R; k++) { const g = E.newGame(a, b, seed++); let n = 0;
    while (!g.over && n++ < 80) E.resolve(g, AI.chooseActions(g));
    games++; turns += g.T; G[a.id]++; G[b.id]++;
    if (g.winner === 0) { W[a.id]++; seat0++; } else if (g.winner === 1) W[b.id]++; else { draws++; W[a.id] += 0.5; W[b.id] += 0.5; } } }
const rows = FIGHTERS.map(f => [f.id, W[f.id] / G[f.id]]).sort((x, y) => y[1] - x[1]);
console.log(`games ${games}, avg turns ${(turns / games).toFixed(1)}, draws ${(100 * draws / games).toFixed(1)}%, seat-0 win ${(100 * seat0 / (games - draws)).toFixed(1)}%`);
const fmt = r => r.map(([i, w]) => `${i} ${(100 * w).toFixed(0)}%`).join(', ');
console.log('TOP 12:', fmt(rows.slice(0, 12))); console.log('BOTTOM 12:', fmt(rows.slice(-12)));
const sd = Math.sqrt(rows.reduce((s, [, w]) => s + (w - 0.5) ** 2, 0) / rows.length); console.log('spread (sd of win rate):', (100 * sd).toFixed(1) + '%', ' >60%:', rows.filter(r => r[1] > 0.6).length, ' <40%:', rows.filter(r => r[1] < 0.4).length);
require('fs').writeFileSync(process.argv[3] || '/tmp/balance2.json', JSON.stringify(rows));
