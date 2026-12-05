// Olimar
'use strict';
module.exports = {
  id: 'olimar',
  num: '40',
  name: 'Olimar',
  w: 79,
  grab: 'Tether',
  speed: 2,
  smash: 12,
  thr: 8,
  s1: {
    name: 'Pikmin Pluck',
    type: 'B',
    cost: 1,
    dmg: 0,
    sh: 0,
    text: 'Plucks a random Pikmin and adds it to the line (max 3).'
  },
  s2: {
    name: 'Pikmin Throw',
    type: 'P',
    cost: 2,
    dmg: 11,
    sh: 1,
    text: 'Throws the first Pikmin in the line. Red: Burn. White: Poison. Yellow: 1/8 Paralyze. Blue: +4 damage and 1 Freeze. Purple: no status, double damage (22).'
  },
  passive: {
    name: 'Pikmin',
    text: 'Each Pikmin following him gives his wins +1 (max +3); a Purple Pikmin gives +4 instead. Blue Pikmin make his throws and Grab hit +4 harder. Red, Yellow and White Pikmin put their element (fire/electric/poison) on his Pikmin Throw.'
  },
  fs: { name: 'End of Day', dmg: 20, br: false, text: 'Olimar gains 3 Pikmin.' }
};
