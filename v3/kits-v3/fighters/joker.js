// Joker
'use strict';
module.exports = {
  id: 'joker',
  num: '71',
  name: 'Joker',
  w: 93,
  grab: 'Regular',
  speed: 4,
  smash: 15,
  thr: 9,
  s1: {
    name: 'Eiha / Eigaon',
    type: 'P',
    cost: 2,
    dmg: [ 12, 20 ],
    sh: [ 1, 2 ],
    text: 'Curse spell. 1/8 chance to Curse: Weaken 3. With Arsene out it becomes Eigaon (20).'
  },
  s2: {
    name: "Rebel's Guard / Tetrakarn / Makarakarn",
    type: 'C',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: 'Absorbs all damage from the hit it faces (even if it loses). Adds the absorbed damage to the Rebellion gauge if it wins, half of it if it loses. With Arsene out it becomes Tetrakarn (20 to an Attacker) or Makarakarn (reflects Projectiles): counts as Counter + Reflector.'
  },
  passive: {
    name: 'Rebellion Gauge',
    text: "Gauge 0-30: +1 every turn, and every lost exchange adds half the damage he takes. Rebel's Guard adds all the damage it absorbs when it wins (half when it loses). At 30 Arsene is summoned for 3 turns: Joker's wins deal +4 and the Specials upgrade as above. The gauge empties on summon."
  },
  fs: {
    name: 'All-Out Attack',
    dmg: 16,
    br: false,
    text: '22 while Arsene is out; Arsene stays 2 more turns.'
  }
};
