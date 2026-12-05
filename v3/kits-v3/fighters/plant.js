// Piranha Plant
'use strict';
module.exports = {
  id: 'plant',
  num: '70',
  name: 'Piranha Plant',
  w: 112,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 10,
  s1: { name: 'Ptooie', type: 'P', cost: 2, dmg: 14, sh: 1, text: 'Spits a spiked ball.' },
  s2: {
    name: 'Poison Breath',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Poison: 2 per turn for 2 turns.'
  },
  passive: null,
  fs: { name: 'Petey Piranha', dmg: 15, br: false, text: 'Lock Grab + Stagger.' }
};
