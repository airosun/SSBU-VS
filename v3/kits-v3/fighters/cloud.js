// Cloud
'use strict';
module.exports = {
  id: 'cloud',
  num: '61',
  name: 'Cloud',
  w: 100,
  grab: 'Regular',
  speed: 3,
  smash: 18,
  thr: 8,
  s1: {
    name: 'Cross Slash',
    type: 'A',
    cost: 2,
    dmg: 13,
    sh: 1,
    text: 'At full Limit it becomes Limit Cross Slash: 26 damage, shield damage 2, costs 0, spends the Limit.'
  },
  s2: {
    name: 'Limit Charge / Finishing Touch',
    type: 'B',
    cost: 1,
    dmg: 0,
    sh: 0,
    text: 'Limit Charge (Buff, cost 1): +3 Limit. At full Limit it becomes Finishing Touch (Close Attack, cost 2): 30 damage, shield damage 3, spends the Limit.'
  },
  passive: {
    name: 'Limit Gauge',
    text: 'Limit fills 0-6: +1 each time Cloud picks an Attack-type action and +1 for each hit he takes (also fillable with Limit Charge). At 6 the gauge is Full (Limit Cross Slash / Finishing Touch).'
  },
  fs: { name: 'Omnislash', dmg: 18, br: false, text: 'Limit is refilled to full.' }
};
