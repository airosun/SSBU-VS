// Builds a gallery page of every icon drawn in code for SSBU VS! (the ICON set in public/app.js).
// Run: node tools/icon-gallery.js [out.html]   (default: icon-gallery.html in the current folder)
// Your uploaded PNG icons (public/images/icons, stocks) aren't included: these are only the SVGs drawn in code.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
const a = src.indexOf('const svg ='), i = src.indexOf('const ICON = {'), j = src.indexOf('\n};', i) + 3;
const ctx = {};
vm.runInNewContext(src.slice(a, src.indexOf('\n', a)).replace('const svg', 'svg') + ';' + src.slice(i, j).replace('const ICON', 'ICON'), ctx);
const ICON = ctx.ICON;

// [name, where it shows]; group: use (in the game now), type (replaced by your uploaded icons), old (not shown anymore)
const INFO = {
  burn: ['Burn', 'use', 'Status: Burn (PK Fire, Roy\'s Flare Blade, Red Pikmin, Judge 6, Ike\'s Counter)'],
  poison: ['Poison', 'use', 'Status: Poison (White Pikmin)'],
  frozen: ['Frozen', 'use', 'Status: Frozen (Ice Climbers\' Blizzard, PK Freeze, Judge 8)'],
  paralyzed: ['Paralyzed', 'use', 'Status: Paralyzed (Zero Suit Samus\'s Paralyzer)'],
  sleep: ['Asleep', 'use', 'Status: Asleep (Jigglypuff\'s Sing)'],
  dizzy: ['Dizzy / Stunned', 'use', 'Status: can\'t act (shield break, Parried, Bell)'],
  weak: ['Weakened', 'use', 'Status: Weakened (Blizzard without Nana, Dr. Tornado, Warlock Punch, Withdraw, Yellow Pikmin, Galaxian, Straight Lunge, PK Freeze, Monkey Flip)'],
  egg: ['Egg', 'use', 'Status: Egg (Yoshi\'s Egg Lay)'],
  turned: ['Turned Around', 'use', 'Status: Turned Around (Mario\'s Cape), also Rest\'s drowsiness'],
  flower: ['Flower', 'use', 'Status: Flower (Jigglypuff\'s Rest)'],
  nana: ['Nana in', 'use', 'Ice Climbers: Nana still fighting (status and Special line)'],
  nanaKO: ['Nana KO\'d', 'use', 'Ice Climbers: Popo alone (status and Special line)'],
  bomb: ['Bomb', 'use', 'Remote Bomb / C4 status, Detonate and Plant buttons, detonate marker in the stats timeline'],
  copy: ['Copy', 'use', 'Kirby\'s copy ability (only if a stock icon is missing; the inhaled fighter\'s stock shows instead)'],
  leaf: ['Leaf', 'use', 'Mega Man\'s Leaf Shield leaves on the Special line'],
  lock: ['Lock', 'use', 'Greyed-out action buttons (reason shown beside it)'],
  X: ['Stunned card', 'use', 'Action card when a fighter can\'t act'],
  die: ['Die', 'use', 'Random button (the same shape is drawn by CSS on the button)'],
  S: ['Strike (old)', 'type', 'Replaced by your uploaded Strike icon'],
  T: ['Grab (old)', 'type', 'Replaced by your uploaded Grab icon'],
  U: ['Shield (old)', 'type', 'Replaced by your uploaded Shield icon'],
  P: ['Projectile (old)', 'type', 'Replaced by your uploaded Projectile icon'],
  H: ['Tether (old)', 'type', 'Replaced by your uploaded Tether icon'],
  C: ['Counter (old)', 'type', 'Replaced by your uploaded Counter icon'],
  R: ['Reflector (old)', 'type', 'Replaced by your uploaded Reflector icon'],
  D: ['Dodge', 'old', 'v4 Dodge action (removed)'],
  FS: ['Final Smash', 'old', 'v4 Final Smash (removed for now)'],
  regen: ['Regen', 'old', 'v4 status, not used now'],
  charge: ['Charge', 'old', 'v4 status, not used now'],
  ink: ['Ink', 'old', 'v4 status, not used now'],
  guard: ['Guard', 'old', 'v4 status, not used now'],
  c4: ['C4 (old)', 'old', 'v4 C4 icon, not used now (the bomb icon is used for C4)'],
  art: ['Art', 'old', 'v4 status, not used now'],
  form: ['Form', 'old', 'v4 status, not used now'],
  forced: ['Forced', 'old', 'v4 status, not used now'],
  sealed: ['Sealed', 'old', 'v4 status, not used now'],
};
const GROUPS = [['use', 'In the game now', 'Shown somewhere in battle, the stats or the menus.'],
  ['type', 'Replaced by your icons', 'The action-type icons I drew first. Your uploaded PNGs show instead.'],
  ['old', 'Not shown anymore', 'Left over from v4. Nothing in the game uses these.']];
const keys = Object.keys(ICON);
for (const k of keys) if (!INFO[k]) INFO[k] = [k, 'use', 'New icon (add a description in tools/icon-gallery.js)'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tile = k => `<article class="t ${INFO[k][1]}"><div class="big">${ICON[k]}</div><div class="sizes"><span class="on-dark">${ICON[k]}</span><span class="on-light">${ICON[k]}</span><span class="tiny">${ICON[k]}</span></div>
  <h3>${esc(INFO[k][0])}</h3><code>${esc(k)}</code><p>${esc(INFO[k][2])}</p></article>`;
const stamp = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SSBU VS! icon gallery</title>
<meta name="claude:search" content="A gallery of every SVG icon drawn in code for the SSBU VS! battler: status effects, bombs, leaves, locks and leftovers from earlier versions. Each tile shows the icon large, on dark and light chips and at small size, with its name and where it appears in the game. Like an icon sheet or sprite reference.">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@500;800&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f3f4f8,#0d111b);--card:light-dark(#fff,#161c2b);--ink:light-dark(#11151f,#eef1f8);--mute:light-dark(#5b6476,#9aa6c0);--red:#e8382f;--line:light-dark(#dfe3ec,#26304a)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
.ico{width:100%;height:100%;display:block}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>
<style>
header{background:var(--red);color:#fff;padding:28px 16px 22px}
header div{max-width:1240px;margin:auto}
h1{font:800 clamp(32px,5vw,48px)/1.05 Rubik,sans-serif;margin:0 0 8px}
header p{margin:0;max-width:70ch;opacity:.92}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
nav a{color:#fff;background:#0003;padding:8px 14px;border-radius:20px;text-decoration:none;font-weight:600;font-size:14px}
</style>
<header><div><h1>Icon gallery</h1>
<p>Every icon drawn in code for SSBU VS!, ${keys.length} in all. Each one is an SVG that scales to any screen, shown large, on dark and light, and at the small size it appears in battle. Your uploaded PNGs (action types, stocks) aren't here. Updated ${esc(stamp)}.</p>
<nav>${GROUPS.map(([g, t]) => `<a href="#${g}">${esc(t)} · ${keys.filter(k => INFO[k][1] === g).length}</a>`).join('')}</nav></div></header>
<style>
main{max-width:1240px;margin:auto;padding:8px 16px 40px}
h2{font:800 28px/1.1 Rubik,sans-serif;margin:32px 0 4px}
.lead{color:var(--mute);margin:0 0 16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.t{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px}
.big{width:72px;height:72px;color:var(--ink);margin-bottom:10px}
.sizes{display:flex;gap:8px;align-items:center;margin-bottom:10px}
.sizes span{display:grid;place-items:center;border-radius:8px}
.on-dark{width:36px;height:36px;background:#0d111b;color:#eef1f8;padding:6px}
.on-light{width:36px;height:36px;background:#fff;color:#11151f;padding:6px;border:1px solid #dfe3ec}
.tiny{width:16px;height:16px;color:var(--ink)}
h3{font:800 18px/1.2 Rubik,sans-serif;margin:0}
code{font-size:13px;color:var(--mute)}
.t p{font-size:14px;margin:6px 0 0;color:var(--mute)}
.t.use .big{color:var(--red)}
.t.old{opacity:.75}
</style>
<main>${GROUPS.map(([g, t, d]) => `<section id="${g}"><h2>${esc(t)}</h2><p class="lead">${esc(d)}</p><div class="grid">${keys.filter(k => INFO[k][1] === g).map(tile).join('')}</div></section>`).join('')}</main>
</body></html>
`;
const out = process.argv[2] || 'icon-gallery.html';
fs.writeFileSync(out, html);
console.log(`wrote ${out}: ${keys.length} icons`);
