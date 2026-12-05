// Roy
'use strict';
module.exports = {
  id: 'roy',
  num: '25',
  name: 'Roy',
  w: 95,
  grab: 'Regular',
  speed: 3,
  smash: 17,
  thr: 9,
  s1: {
    name: 'Double-Edge Dance',
    type: 'A',
    cost: 2,
    dmg: '6 + 6 + 6',
    sh: 1,
    text: 'Up to three hits; each hit a separate hit (Armor reduces each).'
  },
  s2: {
    name: 'Counter',
    type: 'C',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Deals 16 to an Attacker plus a small Burn (1 per turn for 2 turns).'
  },
  passive: null,
  fs: { name: 'Critical Hit', dmg: 18, br: false, text: 'Burn 4 (1 turn).' }
};
