// Pyra / Mythra (multi-form: each form has its own HP; swapping keeps the HP percentage)
'use strict';
module.exports = {
  id: 'pyra',
  num: '79',
  name: 'Pyra / Mythra',
  forms: {
    pyra: {
      name: 'Pyra',
      speed: 3,
      w: 98,
      grab: 'Regular',
      smash: 15,
      thr: 9,
      s1: {
        name: 'Flame Nova',
        type: 'A',
        cost: 2,
        dmg: 24,
        sh: 2,
        text: 'Burn: 2 per turn for 2 turns.'
      },
      s2: {
        name: 'Swap to Mythra',
        type: 'B',
        cost: 1,
        dmg: 0,
        sh: 0,
        text: 'Switch to Mythra from next turn, keeping the same HP percentage (each has its own max HP).'
      }
    },
    mythra: {
      name: 'Mythra',
      speed: 4,
      w: 98,
      grab: 'Regular',
      smash: 12,
      thr: 8,
      passive: {
        name: 'Foresight',
        text: 'When her Shield blocks an attack there is a 1/6 chance Foresight activates: the opponent is Locked out of Shield next turn. Foresight is rolled before Parry, so if it activates Parry cannot.'
      },
      s1: {
        name: 'Lightning Buster',
        type: 'A',
        cost: 2,
        dmg: 15,
        sh: 1,
        text: 'Rapid close-range hits: 3 hits of 5.'
      },
      s2: {
        name: 'Swap to Pyra',
        type: 'B',
        cost: 1,
        dmg: 0,
        sh: 0,
        text: 'Switch to Pyra from next turn, keeping the same HP percentage (each has its own max HP).'
      }
    }
  },
  passive: null,
  fs: {
    name: 'Burning Sword / Sacred Arrow',
    dmg: 14,
    br: false,
    text: 'Pyra: Burning Sword, 14 + Burn 3 (2 turns). Mythra: Sacred Arrow, 12 + Stagger + gain 2 meter.'
  },
  swap: 'percent'
};
