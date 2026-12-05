// Validates the v3 kit module after you edit it. Usage: node tools/check-kits-v3.js
'use strict';
const K = require('../v3/kits-v3');
const bad = K.validate();
console.log(`${K.FIGHTERS.length} fighters, ${K.FIGHTERS.filter(f => f.passive).length} with passives, ${K.FIGHTERS.filter(f => f.forms).length} multi-form`);
for (const f of K.FIGHTERS.filter(f => f.forms)) { const d = K.derive(f).forms; console.log(' ', f.name, Object.entries(d).map(([k, v]) => `${k} ${v.hp} HP`).join(' / ')); }
// swap sanity: 58/75 Squirtle -> Charizard keeps the same percentage
console.log('  carry 60/75 Squirtle -> Charizard:', K.carryHp(60, 75, 116), '| Charizard 29/116 -> Squirtle:', K.carryHp(29, 116, 75));
if (bad.length) { console.log('PROBLEMS:\n' + bad.join('\n')); process.exit(1); } else console.log('kits-v3 OK');
