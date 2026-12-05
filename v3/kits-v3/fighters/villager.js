// Villager
'use strict';
module.exports = {
  id: 'villager',
  num: '45',
  name: 'Villager',
  w: 92,
  grab: 'Regular',
  speed: 3,
  smash: 14,
  thr: 9,
  s1: {
    name: 'Pocket',
    type: 'R',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "Empty: absorbs a Projectile (no damage) and stores it. Holding one: throws it back as a Projectile for that attack's damage and effects. One at a time."
  },
  s2: {
    name: 'Timber',
    type: 'B',
    cost: 1,
    dmg: '0 | 8 | 22',
    sh: 0,
    text: 'Three steps over three uses: plant a sapling (Buff), chop it (Attack 8), then Timber! the tree falls (Attack 22, shield damage 2). Progress is lost if Villager takes 15+ in one hit.'
  },
  passive: {
    name: 'Grab-activated Pocket',
    text: 'His Grab beats Projectiles: he pockets it (stored just like Pocket) instead of losing to it.'
  },
  fs: { name: 'Dream Home', dmg: 18, br: false, text: 'Armor 6 next turn.' }
};
