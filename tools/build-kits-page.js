// Builds public/kits-v3.json (the data the /kits editor page loads) from the v3/kits-v3 module.
'use strict';
const fs = require('fs'), path = require('path');
const K = require('../v3/kits-v3');
const out = {
  config: { ATTACK_SCALE: K.CONFIG.ATTACK_SCALE, GRAB_SCALE: K.CONFIG.GRAB_SCALE, POKE_MAX_SHIELD: K.CONFIG.SHIELD_POKE.maxShieldLevel, POKE_CHANCE_DENOM: Math.round(1 / K.CONFIG.SHIELD_POKE.chance), CLASH_SPEED_PER: K.CONFIG.SPEED.clashReducePerPoint, CLASH_SPEED_CAP: K.CONFIG.SPEED.clashReduceCap },
  types: K.TYPES,
  fighters: JSON.parse(JSON.stringify(K.FIGHTERS)),
};
fs.writeFileSync(path.join(__dirname, '../public/kits-v3.json'), JSON.stringify(out));
console.log('public/kits-v3.json', out.fighters.length, 'fighters');
