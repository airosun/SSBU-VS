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
  burn: ['Burn (old)', 'type', 'Replaced by your uploaded Burn icon'],
  poison: ['Poison (old)', 'type', 'Replaced by your uploaded Poison icon'],
  frozen: ['Frozen (old)', 'type', 'Replaced by your uploaded Frozen icon'],
  paralyzed: ['Paralyzed (old)', 'type', 'Replaced by your uploaded Paralyzed icon'],
  sleep: ['Asleep (old)', 'type', 'Replaced by your uploaded Sleep icon'],
  dizzy: ['Dizzy (old)', 'type', 'Replaced by your uploaded Dizzy icon'],
  weak: ['Weakened (old)', 'type', 'Replaced by your uploaded Weakened icon'],
  egg: ['Egg (old)', 'type', 'Replaced by your uploaded Egg icon'],
  turned: ['Turned Around', 'use', 'Status: Turned Around (Mario\'s Cape), also Rest\'s drowsiness'],
  flower: ['Flower (old)', 'type', 'Replaced by your uploaded Flower icon'],
  nana: ['Nana in', 'use', 'Ice Climbers: Nana still fighting (status and Special line)'],
  nanaKO: ['Nana KO\'d', 'use', 'Ice Climbers: Popo alone (status and Special line)'],
  bomb: ['Bomb (old)', 'type', 'Replaced by your uploaded Remote Bomb icon'],
  copy: ['Copy', 'use', 'Kirby\'s copy ability (only if a stock icon is missing; the inhaled fighter\'s stock shows instead)'],
  leaf: ['Leaf (old)', 'type', 'Replaced by your uploaded Leaf icon'],
  lock: ['Lock', 'use', 'Greyed-out action buttons (reason shown beside it)'],
  pickaxe: ['Pick-Axe / Mine (old)', 'type', 'Replaced by your uploaded wood / stone / iron / gold / diamond pickaxe and empty icon'],
  build: ['Build (old)', 'type', 'Replaced by your uploaded crafting table icon'],
  mat_wood: ['Wood (old)', 'type', 'Replaced by your uploaded wood icon'],
  mat_stone: ['Stone (old)', 'type', 'Replaced by your uploaded stone icon'],
  mat_iron: ['Iron (old)', 'type', 'Replaced by your uploaded iron icon'],
  mat_gold: ['Gold (old)', 'type', 'Replaced by your uploaded gold icon'],
  mat_diamond: ['Diamond (old)', 'type', 'Replaced by your uploaded diamond icon'],
  winged: ['Winged Form', 'use', "Sephiroth's Winged Form (Placeholder: needs your icon)"],
  rage: ['Rage Drive', 'use', "Kazuya's Rage Drive (Placeholder: needs your icon)"],
  go: ['GO! Mode (old)', 'type', 'Replaced by your uploaded go mode icon'],
  cmd: ['Command Selection', 'use', 'Hero: the Command Selection button and its spell window (Placeholder: needs your icon)'],
  invisible: ['Invisible (old)', 'type', 'Replaced by your uploaded invisible icon'],
  mega: ['Mega Mushroom (old)', 'type', 'Replaced by your uploaded mega-mushroom icon'],
  mini: ['Mini Mushroom (old)', 'type', 'Replaced by your uploaded mini-mushroom icon'],
  invincible: ['Invincible (old)', 'type', 'Replaced by your uploaded invincible icon'],
  oomph: ['Oomph (old)', 'type', 'Replaced by your uploaded oomph icon'],
  psyche: ['Psyche Up (old)', 'type', 'Replaced by your uploaded psyche_up icon'],
  revenge: ['Revenge', 'use', "Incineroar: next win 1.8x (Placeholder: needs your icon)"],
  arsene: ['Arsène (old)', 'type', 'Replaced by your uploaded arsene icon'],
  X: ['Stunned card', 'use', 'Action card when a fighter can\'t act'],
  slowed: ['Slowed (old)', 'type', 'Replaced by your uploaded Slowed icon'],
  buried: ['Buried (old)', 'type', 'Replaced by your uploaded Buried icon'],
  ink: ['Ink (old)', 'type', 'Replaced by your uploaded Ink (Orange) and Ink (Blue) icon'],
  artbuster: ['Monado Buster (old)', 'type', 'Replaced by your uploaded Buster Monado icon'],
  artshield: ['Monado Shield (old)', 'type', 'Replaced by your uploaded Shield Monado icon'],
  artspeed: ['Monado Speed (old)', 'type', 'Replaced by your uploaded Speed Monado icon'],
  powered: ['Powered up (old)', 'type', 'Replaced by your uploaded Powered icon'],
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
  c4: ['C4 (old)', 'type', 'Replaced by your uploaded C4 icon'],
  art: ['Art', 'old', 'v4 status, not used now'],
  form: ['Form', 'old', 'v4 status, not used now'],
  forced: ['Forced', 'old', 'v4 status, not used now'],
  sealed: ['Sealed', 'old', 'v4 status, not used now'],
};
const GROUPS = [['use', 'In the game now', 'Shown somewhere in battle, the stats or the menus.'],
  ['type', 'Replaced by your icons', 'Icons I drew first. Your uploaded PNGs show in the game instead.'],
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
