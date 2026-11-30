# Regenerates the Special/passive/Final Smash display text in data/kits.json for v2 from the approved proposal sheet.
import json, re, openpyxl, sys
WB = sys.argv[1] if len(sys.argv) > 1 else '/mnt/user-data/outputs/SSBU-VS_Special_Damage_Proposal.xlsx'
rows = {}
ws = openpyxl.load_workbook(WB).worksheets[0]
for r in ws.iter_rows(min_row=5, values_only=True):
    if r[0] is None: continue
    rows.setdefault(r[1], []).append([('' if x is None else str(x)) for x in r[:9]])
kits = json.load(open('data/kits.json'))
FS_BREAK = {'link','dpit','rob','marth','lucina','ryu','bowser','krool','falcon','mac','mewtwo','jiggly','terry','banjo'}
def row_for(k):
    n = k['name']
    if k['id'] == 'pt': return rows['Pokémon Trainer (Squirtle)'] + rows['Pokémon Trainer (Ivysaur)'] + rows['Pokémon Trainer (Charizard)']
    if k['id'] == 'pyra': return rows.get('Pyra', []) + rows.get('Mythra', [])
    return rows.get(n) or rows.get(n.replace('Pokémon', 'Pokemon')) or rows.get({'Mr. Game & Watch':'Mr. Game & Watch','Rosalina & Luma':'Rosalina & Luma','Pyra / Mythra':'Pyra'}.get(n, n)) or []
def compose(r):
    _, f, name, typ, meter, dmg, sh, det, flag = (r + [''] * 9)[:9]
    out = []
    if dmg not in ('', '0', 'see Details'): out.append(f'Damage {dmg}.')
    if sh not in ('', '0', 'see Details'): out.append(f'Shield damage {sh}.')
    if det: out.append(det)
    return ' '.join(out)
# hand-edited for the changes you asked for after the proposal
OVR = {
 'rob': 'Damage 11 / 16 / 22 at charge stage 1 / 2 / 3 (shield damage 1 / 1 / 2). Cannot be fired at stage 0. Firing drains the whole charge to stage 0; it recharges 1 stage per turn from the next turn (passive).',
 'samus': 'Charge levels 0-3. Damage 9 / 13 / 17 / 22. Shield damage 1 / 1 / 2 / 2. Firing resets the charge to zero, win or lose.',
 'dsamus': 'Charge levels 0-3. Damage 9 / 13 / 17 / 22. Shield damage 1 / 1 / 2 / 2. Firing resets the charge to zero, win or lose.',
 'ryu': 'Damage 17. Shield damage 1. Wins Attack clashes outright.',
 'mario': 'Reflects Projectiles back at full damage and effects. Against an Attack it trades: Mario takes the hit and deals 6, and the opponent is Weakened 3 (next win -3).',
 'yoshi': 'Damage 3. The opponent becomes an Egg: they still pick normally next turn, but Yoshi\'s next action is guaranteed to land (if it would lose, both effects happen).',
 'fox': 'Reflects Projectiles back. Against an Attack it trades: Fox takes the hit and deals 6.',
 'falco': 'Reflects Projectiles back. Against an Attack it trades: Falco takes the hit and deals 2.',
 'mewtwo': 'Reflects Projectiles back. Against an Attack it trades: deals 3 and the attacker is Staggered next turn.',
 'zelda': 'Reflects Projectiles. Against an Attack it trades: Zelda takes the hit and deals 11.',
 'pit': 'Counts as a Reflector and a Shield: reflects Projectiles and blocks Attacks. Uses Pit\'s own shield levels, so it can break.',
 'villager': 'Empty: absorbs a Projectile (it does no damage) and stores it. Holding one: Pocket throws it back as a Projectile for that attack\'s damage and effects. Holds one at a time.',
 'megaman': 'Surround Mega Man with 4 leaves. Each leaf gives Armor 1 and +1 damage; each loss pops one leaf.',
 'wft': 'Heals 5. For the next 2 turns your wins deal +3.',
 'shulk': 'Pick an Art for 3 turns: Speed +1 meter per turn, wins -2. Shield: take 3 less, wins -2. Buster: wins +4, take +3. You may switch Arts early, but an Art you used can\'t be picked again until its 3 turns have passed and it refreshes.',
 'steve': 'Upgrades your tools one tier: Stone (+0), Iron (+3), Diamond (+6 to wins). Diamond lasts 3 turns, then back to Stone.',
 'snake': 'Sticks a C4 on the enemy (Damage 2). It explodes for 24 after 3 turns (ignores shield), or at once if Snake lands another C4. If the carrier wins an exchange, the C4 passes back to the other player.',
 'bjr': 'Sticks a Mechakoopa on the enemy (Damage 2). It explodes for 16 after 3 turns (ignores shield). If the carrier wins an exchange, it passes back. One at a time.',
 'bayo': 'Bayonetta takes 2 damage. If it wins, Witch Time: for the next two turns you see the opponent\'s pick before choosing yours.',
 'marth': 'Damage 16 (1/8 tipper crit: 24). Charges like Eruption: each basic win adds a level (max 3), reset on use. Shield damage 1 / 2 / 3, and only at full charge does it break the shield outright.',
 'lucina': 'Damage 16. Charges like Eruption: each basic win adds a level (max 3), reset on use. Shield damage 1 / 2 / 3, and only at full charge does it break the shield outright.',
 'pichu': 'Damage 13, shield damage 1. 1/8 chance to Paralyze. Pichu takes Recoil 2.',
 'lucario': 'Counter. Damage 13 to an Attacker. Aura boosts it like any win.',
 'hero': 'Rolled when you lock in; acts as the rolled command. All equal odds except Kamikaze (5%). Projectile spells can be reflected back at Hero with the same damage and effects. Sizz 11, Sizzle 11 + Burn, Bang 13, Kaboom 13 + small Burn, Snooze 2 (enemy can\'t act next turn), Flame Slash 13 + Burn, Kacrackle Slash 13 + Freeze, Metal Slash 3 (instant KO vs a metal Hero), Hatchet Man 28 + end lag, Whack 3 (1/6 instant KO under 20 HP), Thwack 3 (1/12), Magic Burst 3 per meter (all meter spent), Kamikaze 28 then Hero is KO\'d (both dead = draw), Psyche Up next win +10, Oomph wins +3 for 3 turns, Acceleratle +1 meter per turn for 3 turns, Kaclang metal: no damage, no action next turn, Bounce reflects Projectiles, Heal 10.',
}
PASS = {
 'rob': 'Immune to Stagger and Paralyze. Robo Beam charge: the beam starts at full charge (stage 3). Each turn it recharges 1 stage (stages 0-3); it cannot fire at stage 0.',
 'byleth': 'Once per match, arm Divine Pulse before locking in: it is spent that turn. If you took damage, undo up to 10 of it, even if you won the exchange. A Final Smash refreshes it.',
 'jiggly': 'When the opponent wins against you with a Grab action, they are Staggered. Your wins deal +3 against a Staggered opponent.',
 'luigi': 'Scaredy Cat: your wins deal +4 on the turn after you lose.',
 'marth': 'Tipper: your basic Attack wins have a 1/8 chance to crit for +5 (same odds as Shield Breaker). Each basic win also charges Shield Breaker one level (max 3).',
 'olimar': 'Each win adds a random Pikmin (max 3); each loss removes the first Pikmin in line (the one that has been with you longest). Pikmin Throw uses the first Pikmin.',
 'pikachu': 'When the opponent wins against you with a Grab action, they take 3 damage and have a 1/2 chance to be Paralyzed.',
 'pyra': 'Mythra\'s wins gain 1 meter. After using a Special you may choose to swap between Pyra and Mythra (it is optional). You choose who starts.',
 'samus': 'Charge Beam: gain a Charge Shot level each turn you don\'t fire it (max 3). Firing drains all the charge, win or lose, and you start again from zero.',
 'dsamus': 'Phazon Overload: while you have 4+ meter, your wins deal +1. You also gain a Charge Shot level each turn you don\'t fire it (max 3); firing drains all of it, win or lose.',
 'mac': 'You earn a KO Star (max 2) each turn you take damage. KO Uppercut needs 2 Stars and spends them. Your wins deal +2, and you take +2 damage from Grabs.',
 'villager': 'Your wins deal +4 when the opponent used a Special that turn.',
 'plant': 'Your Grab wins Poison 1 (2 turns).',
 'marth': 'Your wins deal +3 if you also won last turn. Each basic win charges Shield Breaker one level (max 3).',
 'lucina': 'Your wins deal +1. Each basic win charges Shield Breaker one level (max 3).',
 'pichu': 'Your wins deal +3, but every win costs Pichu Recoil 1.',
 'mac': 'You earn a KO Star (max 2) each turn you take damage. KO Uppercut needs 2 Stars and spends them. You take +2 damage from Grabs.',
 'villager': 'Your wins deal +2 when the opponent used a Special that turn.',
 'megaman': 'Winning against a Special earns a Weapon Get (+1 damage on your wins, max 3).',
 'shulk': 'While a Monado Art is active, its bonuses and drawbacks apply (see Monado Arts).',
 'steve': 'Your wins gain the damage bonus of your current tool tier (see Mine).',
 'snake': 'Your meter is hidden from the opponent. Your Attack wins deal +2 to an enemy carrying a C4.',
 'incin': 'When you lose, gain Charge 3 (next win +3). Losing to a Grab cancels any Charge instead.',
 'olimar': 'Each win adds a random Pikmin (max 3); each loss removes the last. Pikmin Throw uses the first Pikmin.',
 'joker': 'Damage you take (including damage Rebel\'s Guard absorbs) fills the Rebellion gauge. At 30, Arsene appears for 4 turns: wins +3 and Specials cost 1 less.',
 'pt': 'Your wins with the current Pokémon\'s type deal +3 (Squirtle Attack, Ivysaur Projectile, Charizard Attack). After a Special you may switch Pokémon.',
 'mk': 'Winning with your Special refunds 1 meter.',
 'plant': 'Your Grab wins Poison 2 (2 turns).',
 'greninja': 'Protean: your basic wins deal +2 for each different basic action type you used in your last 2 turns (max +4).',
}
FSX = {'snake': ' Also sticks a C4 on the opponent.', 'bjr': ' Also latches a Mechakoopa onto the opponent.', 'marth': ' Fully charges Shield Breaker.', 'lucina': ' Fully charges Shield Breaker.', 'dk': ' Giant Punch is fully charged.', 'samus': ' Charge Shot is fully charged.', 'dsamus': ' Charge Shot is fully charged.', 'chrom': ' Flare Blade is fully charged.', 'bayo': ' Witch Time is active for the next two turns.', 'robin': ' Heals 4.'}
for k in kits:
    rs = row_for(k)
    if not rs: print('NO ROW', k['id'], k['name']); continue
    first = rs[0]
    if k['id'] in ('pt', 'pyra'):
        k['skill'] = {'name': ' / '.join(r[2] for r in rs), 'type': 'Attack / Projectile', 'cost': int(rs[0][4]) if rs[0][4].isdigit() else 2, 'text': ' | '.join(f'{r[2]}: {compose(r)}' for r in rs)}
        if k['id'] == 'pyra': k['skill']['text'] = k['skill']['text'] + ' After using a Special you may swap to the other form.'
        else: k['skill']['text'] += ' After using a Special you may switch Pokémon.'
    else:
        typ = first[3]
        if k['id'] == 'hero': typ = 'Random command'
        text = OVR.get(k['id']) or compose(first)
        k['skill'] = {'name': first[2], 'type': typ, 'cost': int(first[4]) if first[4].isdigit() else 2, 'text': text}
    if PASS.get(k['id']): k['passive']['text'] = PASS[k['id']]
    ft = k['finalSmashText']
    for _x in FSX.values(): ft = ft.replace(_x, '')
    ft = re.sub(r' Can be blocked.*$', '', ft).replace('Lock Counter', 'Lock Shield') + FSX.get(k['id'], '')
    k['finalSmashText'] = ft + (' Can be blocked, but breaks the shield outright.' if k['id'] in FS_BREAK else ' Can be blocked, costing the shield 4 levels.')
for k in kits:
    t = k['skill']['text']
    if k['id'] == 'pyra': t = t.replace('Flame Nova: Damage 16. Shield damage 1.', 'Flame Nova: Damage 24. Shield damage 2.').replace('Ray of Punishment: Damage 8 x 3 beams (24). Shield damage 1.', 'Ray of Punishment: Damage 8 x 3 beams (24). Shield damage 2.')
    if k['id'] == 'pt': t = t.replace('Flare Blitz: Damage 20. Shield damage 2.', 'Flare Blitz: Damage 24. Shield damage 2.')
    t = t.replace('End lag: cannot select an action next turn.', 'End lag only if it misses: you cannot select an action next turn.').replace('End lag.', 'End lag only if it misses: you cannot select an action next turn.')
    if k['id'] == 'bayo': t = 'Bayonetta takes 2 damage and gains Charge 9 (next win +9). If it wins, Witch Time: for the next two turns you see the opponent\'s pick before choosing yours.'
    if k['id'] == 'diddy': t = t.replace('Damage 13.', 'Damage 16.')
    if k['id'] in ('richter', 'ness'): t = t.replace('Damage 12.', 'Damage 10.')
    k['skill']['text'] = t
json.dump(kits, open('data/kits.json', 'w'), ensure_ascii=False, indent=1)
print('kits written', len(kits))
