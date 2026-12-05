// Validates v3/kits-v3.js after you edit it. Usage: node tools/check-kits-v3.js
'use strict';
const { CONFIG, TYPES, FIGHTERS, derive } = require('../v3/kits-v3.js');
const bad = []; const err = (id, m) => bad.push(`${id}: ${m}`);
const typeOk = t => String(t).split('+').every(x => x in TYPES);
const ids = new Set();
for (const f of FIGHTERS) {
  if (ids.has(f.id)) err(f.id, 'duplicate id'); ids.add(f.id);
  if (!f.name || !f.w) err(f.id, 'missing name/weight');
  const forms = f.forms ? Object.entries(f.forms) : [[null, f]];
  for (const [k, x] of forms) {
    const tag = k ? `${f.id}/${k}` : f.id;
    if (!['Regular', 'Tether'].includes(x.grab)) err(tag, 'grab must be Regular or Tether');
    if (!x.atk && !x.smash) err(tag, 'needs smash (F-smash %) or atk'); if (!x.grabDmg && !x.thr) err(tag, 'needs thr (throw %) or grabDmg');
    for (const sk of ['s1', 's2']) {
      const s = x[sk]; if (!s) { err(tag, `missing ${sk}`); continue; }
      if (!typeOk(s.type)) err(tag, `${sk} bad type ${s.type}`);
      if (typeof s.cost !== 'number' || s.cost < 0 || s.cost > CONFIG.METER_MAX) err(tag, `${sk} bad cost`);
      if (!s.name || !s.text) err(tag, `${sk} missing name/text`);
    }
  }
  if (f.passive !== null && !(f.passive && f.passive.name && f.passive.text)) err(f.id, 'passive must be null or {name,text}');
  if (!f.fs || !f.fs.name || !f.fs.text || typeof f.fs.dmg !== 'number') err(f.id, 'bad final smash');
}
const d = FIGHTERS.map(f => ({ f, d: derive(f) }));
console.log(`${FIGHTERS.length} fighters, ${FIGHTERS.filter(f => f.passive).length} with passives, ${FIGHTERS.filter(f => f.forms).length} multi-form`);
if (bad.length) { console.log('PROBLEMS:\n' + bad.join('\n')); process.exit(1); } else console.log('kits-v3 OK');
