// Jigglypuff
'use strict';
module.exports = {
  id: 'jiggly',
  num: '12',
  name: 'Jigglypuff',
  w: 68,
  grab: 'Regular',
  speed: 1,
  smash: 13,
  thr: 7,
  s1: {
    name: 'Sing',
    type: 'A',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Sings a Lullaby. The enemy is put to sleep and can't act next turn."
  },
  s2: {
    name: 'Rest',
    type: 'A',
    cost: 3,
    dmg: 28,
    sh: 3,
    text: 'Instant KO if the hit would leave them under 20 HP. End lag only if it misses. Only worth it if it lands.'
  },
  passive: null,
  fs: { name: 'Puff Up', dmg: 20, br: true, text: 'Lock Attack. Breaks the shield outright.' }
};
