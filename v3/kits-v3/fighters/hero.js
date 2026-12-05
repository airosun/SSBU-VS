// Hero
'use strict';
module.exports = {
  id: 'hero',
  num: '72',
  name: 'Hero',
  w: 101,
  grab: 'Regular',
  speed: 3,
  smash: 16,
  thr: 9,
  s1: {
    name: 'Frizz / Frizzle / Kafrizz',
    type: 'P',
    cost: 2,
    dmg: [ 10, 15, 22 ],
    sh: [ 1, 1, 2 ],
    text: 'Fire spell; the tier is the strongest you can pay for with MP: Frizz (2 MP) 10, Frizzle (4 MP) 15 + Burn, Kafrizz (8 MP) 22 + Burn. Can be reflected back at Hero.'
  },
  s2: {
    name: 'Command Selection',
    type: 'B',
    cost: 2,
    dmg: 0,
    sh: 0,
    text: "When selected, give a pop-up of 3 random choices from the list and Hocus Pocus. The player then selects one of those four choices; Hocus Pocus has an equal chance to be any of the spells in the list. Spells (projectile): Sizz 11, Sizzle 11 + Burn, Bang 13, Kaboom 13 + small Burn, Snooze (Stagger), Whack 3 (1/6 KO under 20 HP), Magic Burst (damage = MP x 2, uses all MP). Slashes (attack): Flame Slash 16 + Burn, Kacrackle Slash 16 + Freeze, Metal Slash 3 (KOs a Metal Hero), Hatchet Man 28 + instantly breaks a shield + end lag, Thwack 3 (1/12 KO), Kamikaze (massive, KOs Hero too). Buffs: Psyche Up (next win +10), Oomph (+3 for 3 turns), Accelerate (+1 meter for 3 turns), Kaclang (metal: no damage next turn, can't act), Heal (+14 HP). Bounce (reflector)."
  },
  passive: {
    name: 'MP Gauge',
    text: 'MP 0-10, starts full. Frizz/Frizzle/Kafrizz and Magic Burst spend MP; Hero regains +2 MP each time he picks an Attack-type action and +1 every turn. Frizz-line is unusable below 2 MP. Each of his successful basic Attacks has a 1/8 chance to be a critical hit.'
  },
  fs: { name: 'Gigaslash', dmg: 21, br: false, text: 'No extra effect.' }
};
