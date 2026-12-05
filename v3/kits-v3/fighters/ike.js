// Ike
'use strict';
module.exports = {
  id: 'ike',
  num: '32',
  name: 'Ike',
  w: 107,
  grab: 'Regular',
  speed: 2,
  smash: 18,
  thr: 11,
  s1: {
    name: 'Aether',
    type: 'A',
    cost: 2,
    dmg: 18,
    sh: 2,
    text: 'Leaps up and slashes down: beats Projectiles (jumps over them). 1/6 chance to heal Ike 4.'
  },
  s2: { name: 'Counter', type: 'C', cost: 2, dmg: 16, sh: 0, text: 'Deals 16 to an Attacker.' },
  passive: null,
  fs: { name: 'Great Aether', dmg: 16, br: false, text: 'Heal 6.' }
};
