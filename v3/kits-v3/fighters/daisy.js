// Daisy
'use strict';
module.exports = {
  id: 'daisy',
  num: '13e',
  name: 'Daisy',
  w: 89,
  grab: 'Regular',
  speed: 4,
  smash: 15,
  thr: 8,
  s1: { name: 'Toad', type: 'C', cost: 2, dmg: 13, sh: 0, text: 'Deals 13 to an Attacker.' },
  s2: {
    name: 'Daisy Bomber',
    type: 'A',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'Flying bomber dash. 1/8 chance it spikes: +6 damage.'
  },
  passive: null,
  fs: { name: 'Daisy Blossom', dmg: 11, br: false, text: 'Heal 9.' }
};
