// Captain Falcon
'use strict';
module.exports = {
  id: 'falcon',
  num: '11',
  name: 'Captain Falcon',
  w: 104,
  grab: 'Regular',
  smash: 17,
  thr: 9,
  s1: {
    name: 'Falcon Punch',
    type: 'A',
    cost: 3,
    dmg: 28,
    sh: 3,
    text: 'Instant KO if the hit would leave them under 20 HP. End lag only if it misses: you cannot select an action next turn.'
  },
  s2: {
    name: 'Falcon Kick',
    type: 'A',
    cost: 2,
    dmg: 16,
    sh: 2,
    text: 'Flaming kick. On a win, burns the opponent for 1 per turn for 2 turns. End lag only if it misses (you cannot act next turn).'
  },
  passive: null,
  fs: { name: 'Blue Falcon', dmg: 20, br: true, text: 'Breaks the shield outright.' }
};
