// Byleth
'use strict';
module.exports = {
  id: 'byleth',
  num: '75',
  name: 'Byleth',
  w: 97,
  grab: 'Regular',
  speed: 3,
  smash: 18,
  thr: 9,
  s1: {
    name: 'Failnaught',
    type: 'P',
    cost: 2,
    dmg: 14,
    sh: 1,
    text: 'Bow shot. 1/6 chance of a critical hit: 20 damage instead. Wins projectile clashes with projectiles under 20 damage'
  },
  s2: {
    name: 'Areadbhar',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: 1,
    text: 'Long spear. 1/6 chance of a critical hit (tipper): 24 instead.'
  },
  passive: null,
  fs: { name: 'Progenitor God Ruptured Heaven', dmg: 18, br: false, text: 'Ignores Armor.' }
};
