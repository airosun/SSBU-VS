# SSBU VS!

A 1v1 rock-paper-scissors battler with the Super Smash Bros. Ultimate cast, built on the Shinobi VS layout. Each turn both players secretly pick **Smash**, **Grab**, **Shield**, their **Signature**, their **Final Smash** or a **Dodge**.

- Smash beats Grab · Grab beats Shield · Shield beats Smash. A winning Smash or Grab deals the fighter's **ATK**; a winning Shield parries and punishes the end lag for **1.2× ATK**. Smash vs Smash is a clash (each side takes half the other's ATK); matching Grabs or Shields cancel out.
- **Shield meter**: 6 for everyone, starts full. Shield costs 1, then 2, then 3 for each one in a row; +1 back each turn without a Shield. When it runs out the shield breaks: dizzy (can't act) next turn, then it refills. While dizzy, shield damage, shield breaks and sleep have no extra effect, so it never lasts more than one turn.
- **Dodge**: 3 per match, never refilled, never two turns in a row. Avoids all damage that turn (Final Smashes and damage over time included) and deals none.
- **VS CPU**: choose your fighter, then the CPU's (with costume and starting form), or let it be random.
- **Final Smash gauge** (5–7, per fighter): +1 for each exchange you lose and +1 when your shield breaks. A full gauge fires the Final Smash, which always hits: only a Dodge avoids it, and a Shield blocks it but always breaks.
- **Resource**: each fighter has their own, filled their own way. **Signature** spends it, counts as Smash, Grab or Shield (counters are Shield-type), beats a basic action of its type and has its own effect. **Passive**: powers up one basic action.
- End of a match: **GAME!** A double KO (or equal HP at the 60-turn limit) is a **TIE!** and goes to **SUDDEN DEATH**: both fighters at 1 HP, only Smash/Grab/Shield, until someone wins outright.

## Run it

```bash
npm install
npm start                          # http://localhost:3000
npm test                           # one CPU-vs-CPU game for every pairing
node tools/smoke.js 3 --rates      # 3 games per pairing, with each fighter's win rate
```

## Layout

| Path | What it is |
| --- | --- |
| `data/kits.json` | Every kit's names, numbers and text (from the reviewed kits sheet) |
| `data/art.json` | Fighter and costume art paths and default face boxes for portrait framing |
| `data/skins.json` | Alternate costumes (same set as SSBU-IF); art in `public/images/skins/`. Bowser Jr.'s Koopalings use their own names |
| `src/engine.js` | Rules and turn resolution (`RULES` holds the global numbers) |
| `src/kits.js` | The hooks that make each kit work, merged with `data/kits.json` |
| `src/ai.js` | CPU: one-turn lookahead solved as a zero-sum game |
| `src/view.js` | What each player may see (Snake's Shield meter is hidden), action buttons, turn reveal |
| `server.js` | Express + Socket.IO: CPU games, room lobby (line + host Begin), spectators, rematches |
| `public/` | Client; fighter art in `public/images/`, logo from `Smash_Ball.png` |

## Fighters page and Portrait Studio

`/dex` lists every fighter's art, stats and full kit, with search, filters and sorting. `/studio` frames every portrait (zoom and focus) for each place it appears, with each alternate costume framed separately. Saving needs `STUDIO_KEY`; framing is stored in Postgres when `DATABASE_URL` is set (table `ssbu_portraits`), otherwise in memory.

The previous versions (v1–v3) are in the git history.
