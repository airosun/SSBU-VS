// Bayonetta
'use strict';
module.exports = {
  id: 'bayo',
  num: '63',
  name: 'Bayonetta',
  w: 81,
  grab: 'Regular',
  speed: 3,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Heel Slide / After Burner Kick',
    type: 'A',
    cost: 2,
    dmg: '9 + 9',
    sh: 1,
    text: 'Heel Slide for 9; if it wins, After Burner Kick follows for 9 more (the second kick also hits a raised Shield for 1 level).'
  },
  s2: {
    name: 'Witch Time',
    type: 'C',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Bayonetta takes 2 damage and gains Charge 9 (next win +9). If the Counter wins, Witch Time covers the next turn: you see the opponent's pick before choosing yours."
  },
  passive: {
    name: 'Bullet Arts',
    text: 'Her Attack and Heel Slide fire extra bullets: +2 damage on every hit that also lands (without shield cost) through a raised Shield.'
  },
  fs: {
    name: 'Infernal Climax',
    dmg: 15,
    br: false,
    text: 'Paralyze next turn. Gain Charge 6. Witch Time is active for the next turn.'
  }
};
