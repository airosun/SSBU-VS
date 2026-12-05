// Wii Fit Trainer
'use strict';
module.exports = {
  id: 'wft',
  num: '47',
  name: 'Wii Fit Trainer',
  w: 96,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Sun Salutation',
    type: 'P',
    cost: 2,
    dmg: [ 12, 18, 24 ],
    sh: 1,
    text: 'Charge levels 1-3: every basic win adds a level. Firing resets it.'
  },
  s2: {
    name: 'Deep Breathing',
    type: 'B',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Heals 5. For the next 2 turns your wins deal +3.'
  },
  passive: null,
  fs: { name: 'Wii Fit', dmg: 15, br: false, text: 'Heal 4 and gain Charge 4.' }
};
