'use strict';
const fs = require('fs'); const d = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/balance.json'));
const n = d.ids.length, rows = [];
for (let a = 0; a < n; a++) {
  let w = 0, l = 0, dr = 0; const vs = [];
  for (let b = 0; b < n; b++) { if (a === b) continue;
    const wa = d.W[a][b] + d.W[a][b] * 0, wins = d.W[a][b], loss = d.W[b][a], draws = d.D[a][b] + d.D[b][a], tot = wins + loss + draws;
    w += wins; l += loss; dr += draws; vs.push({ id: d.ids[b], name: d.names[b], rate: tot ? (wins + draws / 2) / tot : .5, games: tot }); }
  const tot = w + l + dr; rows.push({ id: d.ids[a], name: d.names[a], wins: w, losses: l, draws: dr, games: tot, rate: (w + dr / 2) / tot, vs });
}
rows.sort((x, y) => y.rate - x.rate);
const m = rows.reduce((s, r) => s + r.rate, 0) / n, sd = Math.sqrt(rows.reduce((s, r) => s + (r.rate - m) ** 2, 0) / n);
console.log('mean', m.toFixed(3), 'sd', sd.toFixed(3), 'min', rows[n - 1].rate.toFixed(3), 'max', rows[0].rate.toFixed(3), 'avg turns', d.avgTurns.toFixed(1));
const draw = rows.reduce((s, r) => s + r.draws, 0) / rows.reduce((s, r) => s + r.games, 0); console.log('draw rate', draw.toFixed(3));
rows.forEach((r, i) => console.log(String(i + 1).padStart(2), r.name.padEnd(20), (r.rate * 100).toFixed(1)));
