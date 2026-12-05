// Builds public/preview-data.json: every fighter's resource widgets in several real game states (picked from random play), using the real view code.
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../src/engine'), { FIGHTERS, BY_ID } = require('../src/fighters'), { view } = require('../src/view');
const sig = s => JSON.stringify(s.me.resources);
const out = [], none = [];
for (const f of FIGHTERS) {
  const seen = new Map(); let n = 0;
  for (let k = 0; k < 40 && seen.size < 5; k++) {
    const opp = FIGHTERS[(k * 7 + 3) % FIGHTERS.length];
    const g = E.newGame(f, opp, 500 + k);
    for (let t = 0; t < 30 && !g.over; t++) {
      E.prepTurn(g);
      const st = view(g, 0, [null, null], null);
      if (st.me.resources.length) { const key = sig(st); if (!seen.has(key)) seen.set(key, { label: `Turn ${g.T}`, side: 'me', state: { me: st.me, opp: st.opp } }); }
      const acts = [0, 1].map(i => { const l = E.legalActions(g, i); const skill = l.filter(a => a.kind === 'skill'); const pool = i === 0 && skill.length && g.rng() < 0.5 ? skill : l; const x = { ...pool[Math.floor(g.rng() * pool.length)] }; x.pick = Math.floor(g.rng() * 4); return x; });
      E.resolve(g, acts);
    }
  }
  const states = [...seen.values()].slice(0, 5);
  if (states.length) out.push({ id: f.id, name: f.name, states }); else none.push(f.name);
}
fs.writeFileSync(path.join(__dirname, '../public/preview-data.json'), JSON.stringify(out));
console.log(out.length, 'fighters with widgets;', none.length, 'without:', none.join(', '));
