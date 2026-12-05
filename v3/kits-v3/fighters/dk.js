// Donkey Kong
'use strict';
module.exports = {
  id: 'dk',
  num: '02',
  name: 'Donkey Kong',
  w: 127,
  grab: 'Regular',
  speed: 1,
  smash: 20,
  thr: 12,
  s1: {
    name: 'Giant Punch',
    type: 'A',
    cost: 3,
    dmg: [ 12, 16, 20, 25 ],
    sh: [ 1, 1, 2, 3 ],
    text: 'Charge levels 0-3: every win adds a level; using it resets to 0.'
  },
  s2: {
    name: 'Headbutt',
    type: 'A',
    cost: 2,
    dmg: 14,
    sh: 3,
    text: 'Buries them: they cannot pick Shield next turn.'
  },
  passive: { name: 'Cargo Throws', text: 'Stronger throws: his Grab and Grab-type Specials deal +5 damage.' },
  fs: {
    name: 'Jungle Rush',
    dmg: 12,
    br: false,
    text: 'Stagger + Paralyze. Giant Punch is fully charged.'
  }
};
