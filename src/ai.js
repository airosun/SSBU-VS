// CPU player: 1-turn lookahead payoff matrix, solved as a zero-sum game (fictitious play), then sampled.
'use strict';
const E = require('./engine');
const SHIELD_VALUE = 1.2;   // HP per point of Shield meter
const CHARGE_VALUE = 3;     // HP per Giant Punch / Charge Shot stage

function score(p, o, g) {
  if (g.sd) return p.hp > 0 ? 0 : -1;
  let s = p.hp + SHIELD_VALUE * p.shield + CHARGE_VALUE * p.charge;
  if (p.stunT >= g.T) s -= 10;
  if (p.vulnT >= g.T) s -= 3;
  if (p.copied) s += 4;
  s += 0.12 * (p.mp || 0) + 0.5 * (p.belly || 0) + 0.08 * (p.rebel || 0) + (p.arsene ? 6 : 0) + (p.revenge ? 5 : 0) + (p.psyche ? 3 : 0) + (p.oomphT >= g.T ? 3 : 0);
  if (p.bomb === 'opp') s += 6; else if (p.bomb === 'self') s -= 3;
  if (o.bomb === 'self') s -= 6; else if (o.bomb === 'opp') s += 3;
  return s;
}
function evaluate(g) {
  if (g.over) return g.winner === 0 ? 1000 : g.winner === 1 ? -1000 : 0;
  return score(g.p[0], g.p[1], g) - score(g.p[1], g.p[0], g);
}
function solve(M, iters = 120) {
  const n = M.length, m = M[0].length;
  const rc = new Array(n).fill(0), cc = new Array(m).fill(0), rowPay = new Array(n).fill(0), colPay = new Array(m).fill(0);
  let r = 0, c = 0;
  for (let t = 0; t < iters; t++) {
    rc[r]++; cc[c]++;
    for (let i = 0; i < n; i++) rowPay[i] += M[i][c];
    for (let j = 0; j < m; j++) colPay[j] += M[r][j];
    r = 0; for (let i = 1; i < n; i++) if (rowPay[i] > rowPay[r]) r = i;
    c = 0; for (let j = 1; j < m; j++) if (colPay[j] < colPay[c]) c = j;
  }
  return [rc.map(x => x / iters), cc.map(x => x / iters)];
}
function sample(probs, rng) { let x = rng(); for (let i = 0; i < probs.length; i++) { x -= probs[i]; if (x <= 0) return i; } return probs.length - 1; }

function chooseActions(g) {
  const A0 = E.legalActions(g, 0), A1 = E.legalActions(g, 1);
  const M = A0.map(a => A1.map(b => { const c = E.cloneGame(g); E.resolve(c, [a, b]); return evaluate(c); }));
  const [p0, p1] = solve(M);
  return [A0[sample(p0, g.rng)], A1[sample(p1, g.rng)]];
}
module.exports = { chooseActions, evaluate, solve };
