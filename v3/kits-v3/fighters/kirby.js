// Kirby
'use strict';
module.exports = {
  id: 'kirby',
  num: '06',
  name: 'Kirby',
  w: 79,
  grab: 'Regular',
  smash: 14,
  thr: 8,
  s1: {
    name: 'Inhale',
    type: 'CG',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: "Copies the opponent's Special (the one they just used, else their Special 1) into this slot. Lost after 2 losses or if Kirby Taunts."
  },
  s2: {
    name: 'Stone',
    type: 'S',
    cost: 2,
    dmg: 10,
    sh: 0,
    text: "Blocks like a Shield without using shield levels (can't be poked) and deals 10 to a Close Attacker it blocks. Loses to Grabs."
  },
  passive: {
    name: 'Copy Abilities',
    text: "Inhale copies the enemy's Special. Taking 2 losses or choosing the new Taunt action removes the copied ability. Taunt is an extra basic action for Kirby only: it does nothing (counts as a Buff) and gains 0 meter."
  },
  fs: { name: 'Ultra Sword', dmg: 16, br: false, text: 'Heal 5.' }
};
