// Shulk
'use strict';
module.exports = {
  id: 'shulk',
  num: '57',
  name: 'Shulk',
  w: 97,
  grab: 'Regular',
  speed: 2,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Monado Arts',
    type: 'B',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Pick an Art for 3 turns: Speed (+1 meter per turn, wins -2), Shield (take 3 less, wins -2), Buster (wins +4, take +3). You may switch early, but an Art you've used can't be re-picked until its 3 turns pass and it refreshes."
  },
  s2: {
    name: 'Vision',
    type: 'C',
    cost: 2,
    dmg: 16,
    sh: 0,
    text: 'Deals 16 to an Attacker. Shulk sees it coming: he takes no damage from that Attack.'
  },
  passive: null,
  fs: { name: 'Chain Attack', dmg: 16, br: false, text: 'Charge 4 (next win +4).' }
};
