// Robin
'use strict';
module.exports = {
  id: 'robin',
  num: '56',
  name: 'Robin',
  w: 95,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Thunder',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'Spell tome. 1/8 chance to Paralyze.'
  },
  s2: {
    name: 'Nosferatu',
    type: 'CG',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: 'Drains 1 meter from the enemy and heals Robin 5.'
  },
  passive: null,
  fs: { name: 'Pair Up', dmg: 20, br: false, text: "Robin's next 2 wins deal +3. Heals 4." }
};
