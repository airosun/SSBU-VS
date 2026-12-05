// Builds public/widgets-catalog.json for the /widgets page: every resource, what it looks like now, who uses it.
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../src/engine'), { BY_ID } = require('../src/fighters'), { ENTRIES } = require('../src/widgetmap');
const out = [];
for (const e of ENTRIES) {
  const users = e.status === 'retired' ? e.was : e.fighters;
  const samples = e.samples.map(s => {
    if (s.specs) return { label: s.label, specs: s.specs };
    const f = BY_ID[e.fighters[0]], g = E.newGame(f, BY_ID.mario, 11); g.T = 3; E.prepTurn(g);
    s.set(g.p[0], g.p[1], g);
    return { label: s.label, specs: [].concat(e.build(g.p[0], g.p[1], g) || []) };
  });
  out.push({ id: e.id, label: e.label, status: e.status, note: e.note, chars: users.map(id => ({ id, name: BY_ID[id].name })), samples });
}
fs.writeFileSync(path.join(__dirname, '../public/widgets-catalog.json'), JSON.stringify(out));
const c = {}; out.forEach(e => c[e.status] = (c[e.status] || 0) + 1); console.log(out.length, 'resources', c);
const empty = out.filter(e => e.samples.every(s => !s.specs.length)).map(e => e.id); if (empty.length) console.log('no spec in any sample:', empty.join(', '));
