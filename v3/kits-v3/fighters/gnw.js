// Mr. Game & Watch
'use strict';
module.exports = {
  id: 'gnw',
  num: '26',
  name: 'Mr. Game & Watch',
  w: 75,
  grab: 'Regular',
  speed: 2,
  smash: 14,
  thr: 9,
  s1: {
    name: 'Judge',
    type: 'A',
    cost: 2,
    dmg: '3 | 6 | 9 | 11 | 16 | 16 | 16 | 16 | 28',
    sh: [
      1, 1, 1, 1, 1,
      1, 1, 1, 3
    ],
    text: 'Rolls 1-9: 1 min damage + 4 recoil; 2-4 rising damage; 5 good + 25% Shock; 6 good + Burn; 7 good + heals 6; 8 good + Freeze; 9 massive (instant KO under 20 HP).'
  },
  s2: {
    name: 'Oil Panic',
    type: 'R',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Absorbs energy-based Projectiles (no damage) and stores their damage as oil. Every other Projectile is reflected back at its full damage. With oil stored, using it releases the oil as an Attack for 1.5x the stored damage (max 24).'
  },
  passive: null,
  fs: { name: 'Octopus', dmg: 15, br: false, text: 'Lock Grab + Drain 1.' }
};
