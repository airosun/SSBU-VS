// Terry
'use strict';
module.exports = {
  id: 'terry',
  num: '74',
  name: 'Terry',
  w: 108,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 10,
  s1: {
    name: 'Power Wave / Power Geyser',
    type: 'P',
    cost: 2,
    dmg: [ 12, 24 ],
    sh: [ 1, 2 ],
    text: 'Power Wave 12. In GO! you may instead pick Power Geyser (cost 4): 24.'
  },
  s2: {
    name: 'Power Dunk / Buster Wolf',
    type: 'A',
    cost: 3,
    dmg: [ 20, 30 ],
    sh: [ 2, 3 ],
    text: 'Power Dunk 20. In GO! you may instead pick Buster Wolf (cost 5): 30.'
  },
  passive: {
    name: 'Go!',
    text: 'At low HP (35 or less) Terry enters GO!: he can additionally use Power Geyser and Buster Wolf (they do not replace his other Specials and cost more).'
  },
  fs: {
    name: 'Triple Wolf',
    dmg: 18,
    br: true,
    text: '24 while Terry is in GO!. Breaks the shield outright.'
  }
};
