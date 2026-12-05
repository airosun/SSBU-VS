// Marth
'use strict';
module.exports = {
  id: 'marth',
  num: '21',
  name: 'Marth',
  w: 90,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Shield Breaker',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: [ 1, 2, 3 ],
    text: 'Charges like Eruption: each basic win adds a level (max 3), reset on use. 1/8 chance of a tipper crit (24). Only at full charge does it break the shield outright.'
  },
  s2: { name: 'Counter', type: 'C', cost: 2, dmg: 16, sh: 0, text: 'Deals 16 to an Attacker.' },
  passive: {
    name: 'Tipper',
    text: 'Each successful basic Attack has a 1/8 chance to be a tipper (+3 to the win)'
  },
  fs: {
    name: 'Critical Hit',
    dmg: 23,
    br: true,
    text: 'KO if it leaves them under 20 HP. Fully charges Shield Breaker. Breaks the shield outright.'
  }
};
