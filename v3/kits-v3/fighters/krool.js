// King K. Rool
'use strict';
module.exports = {
  id: 'krool',
  num: '67',
  name: 'King K. Rool',
  w: 133,
  grab: 'Regular',
  speed: 1,
  smash: 20,
  thr: 13,
  s1: {
    name: 'Blunderbuss',
    type: 'P',
    cost: 2,
    dmg: 15,
    sh: 1,
    text: 'Cannonball.'
  },
  s2: {
    name: 'Gut Check',
    type: 'C+R',
    cost: 2,
    dmg: 13,
    sh: 0,
    text: 'Deals 13 to an Attacker and reflects Projectiles back.'
  },
  passive: {
    name: 'Belly Super Armor',
    text: 'Every Attack-type action he uses has Armor 3 (takes 3 less damage that turn). The belly can soak 24 damage in total; then it breaks and K. Rool is left in a Shield Broken state. It reforms once his shield refills.'
  },
  fs: {
    name: 'Blast-o-Matic',
    dmg: 23,
    br: true,
    text: 'K. Rool takes Recoil 3. Breaks the shield outright.'
  }
};
