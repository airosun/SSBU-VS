// Wario
'use strict';
module.exports = {
  id: 'wario',
  num: '30',
  name: 'Wario',
  w: 107,
  grab: 'Regular',
  speed: 4,
  smash: 16,
  thr: 10,
  s1: { name: 'Chomp', type: 'CG', cost: 2, dmg: 13, sh: 0, text: 'Command grab. Heals Wario 5.' },
  s2: {
    name: 'Wario Waft',
    type: 'A',
    cost: 2,
    dmg: [ 4, 10, 16, 24 ],
    sh: [ 0, 1, 1, 2 ],
    text: 'The Waft gauge (0-3) fills by 1 every turn. Using it spends the gauge: damage depends on the level.'
  },
  passive: null,
  fs: {
    name: 'Wario-Man',
    dmg: 20,
    br: false,
    text: 'Wario becomes Wario-Man for 2 turns: his wins deal +3.'
  }
};
