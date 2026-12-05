// Pokémon Trainer (multi-form: each form has its own HP; swapping keeps the HP percentage; active form at 0 HP = fighter defeated)
'use strict';
module.exports = {
  id: 'pt',
  num: '33',
  name: 'Pokémon Trainer',
  forms: {
    squirtle: {
      name: 'Squirtle',
      speed: 4,
      w: 75,
      grab: 'Regular',
      smash: 12,
      thr: 7,
      s1: {
        name: 'Waterfall',
        type: 'A',
        cost: 2,
        dmg: 14,
        sh: 1,
        text: 'Rising water column: also beats Projectiles that are fired at it point-blank (counts as an Attack for clashes).'
      },
      s2: {
        name: 'Pokémon Change',
        type: 'B',
        cost: 1,
        dmg: 0,
        sh: 0,
        text: 'Swap to the next Pokémon (Ivysaur); it takes over from next turn with the same HP percentage the old one had (each Pokémon has its own max HP). Each Pokémon keeps its own Attack and Grab numbers.'
      }
    },
    ivysaur: {
      name: 'Ivysaur',
      speed: 2,
      w: 96,
      grab: 'Tether',
      smash: 14,
      thr: 8,
      s1: { name: 'Razor Leaf', type: 'P', cost: 2, dmg: 12, sh: 1, text: 'Fires leaves: 3 hits of 4.' },
      s2: {
        name: 'Pokémon Change',
        type: 'B',
        cost: 1,
        dmg: 0,
        sh: 0,
        text: 'Swap to the next Pokémon (Charizard); it takes over from next turn with the same HP percentage the old one had (each Pokémon has its own max HP). Each Pokémon keeps its own Attack and Grab numbers.'
      }
    },
    charizard: {
      name: 'Charizard',
      speed: 2,
      w: 116,
      grab: 'Regular',
      smash: 16,
      thr: 10,
      s1: { name: 'Flare Blitz', type: 'A', cost: 2, dmg: 24, sh: 2, text: 'Charizard takes Recoil 6.' },
      s2: {
        name: 'Pokémon Change',
        type: 'B',
        cost: 1,
        dmg: 0,
        sh: 0,
        text: 'Swap to the next Pokémon (Squirtle); it takes over from next turn with the same HP percentage the old one had (each Pokémon has its own max HP). Each Pokémon keeps its own Attack and Grab numbers.'
      }
    }
  },
  passive: null,
  fs: {
    name: 'Triple Finish',
    dmg: 21,
    br: false,
    text: "All three Pokémon attack. The active Pokémon doesn't change."
  },
  swap: 'percent'
};
