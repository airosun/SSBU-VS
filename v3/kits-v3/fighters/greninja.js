// Greninja
'use strict';
module.exports = {
  id: 'greninja',
  num: '50',
  name: 'Greninja',
  w: 88,
  grab: 'Regular',
  speed: 5,
  smash: 12,
  thr: 8,
  s1: {
    name: 'Water Shuriken',
    type: 'P',
    cost: 2,
    dmg: 12,
    sh: 1,
    text: 'Throws a shuriken. Every win while holding it grows it: +2 damage per charge level (max +6), reset on throw.'
  },
  s2: { name: 'Substitute', type: 'C', cost: 2, dmg: 13, sh: 0, text: 'Deals 13 to an Attacker.' },
  passive: null,
  fs: { name: 'Secret Ninja Attack', dmg: 20, br: false, text: 'Stagger.' }
};
