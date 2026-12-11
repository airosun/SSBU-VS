// Smoke test + quick balance read: CPU vs CPU games for every pairing, with an error check.
// node tools/smoke.js [games per pairing] [-v] [--only id]
'use strict';
const E = require('../src/engine'), AI = require('../src/ai'), { ROSTER } = require('../src/kits');
const N = +process.argv[2] || 1, verbose = process.argv.includes('-v');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
let games = 0, turns = 0, fss = 0, dodges = 0, shields = 0, sigs = 0, sds = 0, errors = 0;
const rec = Object.fromEntries(ROSTER.map(s => [s.id, [0, 0]]));
const A = only ? ROSTER.filter(f => f.id === only) : ROSTER;
for (const a of A) for (const b of ROSTER) for (let k = 0; k < N; k++) {
  const g = E.newGame(a, b, (Math.random() * 2 ** 31) | 0); g.events = [];
  try {
    let sd = false;
    while (!g.over) {
      const acts = AI.chooseActions(g);
      acts.forEach(x => { if (x.kind === 'fs') fss++; if (x.kind === 'sig') sigs++; if (x.kind === 'dodge') dodges++; if (x.kind === 'basic' && x.type === 'U') shields++; });
      E.resolve(g, acts);
      if (g.sd) sd = true;
      if (verbose && games === 0) console.log(`T${g.T - 1}: ` + g.events.join('\n   '));
      g.events.length = 0;
    }
    if (sd) sds++;
  } catch (e) { errors++; console.log('ERROR', a.id, 'vs', b.id, e.stack.split('\n').slice(0, 4).join(' | ')); continue; }
  games++; turns += g.T - 1;
  if (a !== b) { rec[a.id][0] += g.winner === 0 ? 1 : g.winner === -1 ? 0.5 : 0; rec[a.id][1]++; rec[b.id][0] += g.winner === 1 ? 1 : g.winner === -1 ? 0.5 : 0; rec[b.id][1]++; }
}
const pg = x => (x / games).toFixed(2);
console.log(`${games} games, avg ${(turns / games).toFixed(1)} turns, per game: ${pg(fss)} Final Smashes, ${pg(sigs)} Signatures, ${pg(shields)} Shields, ${pg(dodges)} Dodges; ${sds} went to Sudden Death; ${errors} errors`);
if (process.argv.includes('--rates')) for (const s of [...ROSTER].sort((x, y) => rec[y.id][0] / rec[y.id][1] - rec[x.id][0] / rec[x.id][1])) if (rec[s.id][1]) console.log(`  ${s.name.padEnd(20)} ${(100 * rec[s.id][0] / rec[s.id][1]).toFixed(0)}%`);
if (errors) process.exit(1);
