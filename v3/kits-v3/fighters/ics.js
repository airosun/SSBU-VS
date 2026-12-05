// Ice Climbers
'use strict';
module.exports = {
  id: 'ics',
  num: '15',
  name: 'Ice Climbers',
  w: 92,
  grab: 'Regular',
  speed: 2,
  smash: 13,
  thr: 10,
  s1: {
    name: 'Belay',
    type: 'A',
    cost: 2,
    dmg: 9,
    sh: 1,
    text: 'Rope climb that carries them up. Both Climbers gain Armor 2 next turn.'
  },
  s2: {
    name: 'Blizzard',
    type: 'P',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: "Freeze: 2 per turn for 2 turns. If Nana is KO'd the blizzard is only half the freeze."
  },
  passive: {
    name: 'Nana / Popo',
    text: "Both are active, so each has less HP than a solo fighter (Popo 56, Nana 36 of the 92 total). Nana's partner bonus: every win deals +3 while she is alive. After 52 total damage Nana is KO'd: the +3 bonus is gone and Blizzard/Belay lose their second Climber (Blizzard freeze 1 turn shorter)."
  },
  fs: { name: 'Iceberg', dmg: 12, br: false, text: 'Frozen 3 (3 turns) from frostbite.' }
};
