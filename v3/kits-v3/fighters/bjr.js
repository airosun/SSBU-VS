// Bowser Jr.
'use strict';
module.exports = {
  id: 'bjr',
  num: '58',
  name: 'Bowser Jr.',
  w: 108,
  grab: 'Regular',
  speed: 1,
  smash: 14,
  thr: 8,
  s1: {
    name: 'Clown Kart Dash',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: 1,
    text: "Dash that passes through Projectiles: beats Projectiles (and loses to nothing a regular Close Attack doesn't lose to)."
  },
  s2: {
    name: 'Mechakoopa',
    type: 'P',
    cost: 2,
    dmg: 2,
    sh: 0,
    text: 'Sticks a Mechakoopa on the enemy: explodes for 16 after 2 turns (ignores shield). If the carrier wins an exchange it passes to the other player. One out at a time.'
  },
  passive: {
    name: 'Junior Clown Car',
    text: 'While in the Clown Car, Bowser Jr. takes 2 less damage from every hit. A single hit of 15+ (before reduction) wrecks the car for 3 turns.'
  },
  fs: {
    name: 'Shadow Mario Paint',
    dmg: 13,
    br: false,
    text: "Weaken 4 + Blinds enemy (all their actions a blurred and locations are swapped so they don't know which action they select)"
  }
};
