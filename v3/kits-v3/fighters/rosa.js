// Rosalina & Luma
'use strict';
module.exports = {
  id: 'rosa',
  num: '48',
  name: 'Rosalina & Luma',
  w: 82,
  grab: 'Regular',
  smash: 13,
  thr: 9,
  s1: {
    name: 'Luma Shot',
    type: 'P',
    cost: 2,
    dmg: '8 + Luma HP (max 18)',
    sh: [ 1, 2 ],
    text: "Cannot be used while Luma is KO'd."
  },
  s2: {
    name: 'Gravitational Pull',
    type: 'TG',
    cost: 2,
    dmg: 6,
    sh: 0,
    text: 'Pulls them off balance: Staggered next turn. Tether Grab (also beats Projectiles).'
  },
  passive: {
    name: 'Luma',
    text: "Luma has 18 HP and takes 1/3 of every hit meant for Rosalina (rounded up). When KO'd he respawns after 3 turns. No Luma Shot while he is KO'd."
  },
  fs: { name: 'Grand Star', dmg: 10, br: false, text: "Luma is fully restored (and returns if KO'd)." }
};
