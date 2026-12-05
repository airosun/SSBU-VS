// Lucario
'use strict';
module.exports = {
  id: 'lucario',
  num: '41',
  name: 'Lucario',
  w: 92,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: { name: 'Aura Sphere', type: 'P', cost: 2, dmg: 13, sh: 1, text: 'Aura boosts it like any win.' },
  s2: {
    name: 'Double Team',
    type: 'C',
    cost: 2,
    dmg: 13,
    sh: 0,
    text: 'Deals 13 to an Attacker. Aura boosts it like any win.'
  },
  passive: {
    name: 'Aura',
    text: 'The more damage he has taken the stronger he is: +1 to every win per 20 HP missing (max +5).'
  },
  fs: {
    name: 'Aura Storm',
    dmg: 16,
    br: false,
    text: '+1 for every 10 HP Lucario is missing (max +10).'
  }
};
