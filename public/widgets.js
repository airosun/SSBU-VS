// Resource widgets. Shared by the battle screen and preview.html.
// Generic shapes are drawn here as SVG; character/item art comes from public/images (uploaded by you).
(function () {
  const S = 26; // standard icon size (px) — matches the resource bar row height
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const svg = (inner, size = S, vb = '0 0 24 24', extra = '') => `<svg class="ico" width="${size}" height="${size}" viewBox="${vb}" ${extra}>${inner}</svg>`;
  const EMPTY = '#343a4d';

  // ---- generic icon shapes ----
  const SHAPES = {
    arrow: c => svg(`<path d="M2 12h15M12 6l7 6-7 6" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 12l-0.5-3.5M2 12l-0.5 3.5" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`),
    shuriken: c => svg(`<path d="M12 1l2.6 7.4L22 6.5l-4.4 5.5 4.4 5.5-7.4-1.9L12 23l-2.6-7.4L2 17.5 6.4 12 2 6.5l7.4 1.9z" fill="${c}" stroke="#0c2a55" stroke-width="1" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#0c0e13"/>`),
    thought: (c, on) => svg(`<path d="M7 16c-3.3 0-5-2.2-5-4.4C2 9.5 3.7 8 5.6 8c.6-2.4 2.6-4 5-4 2 0 3.6 1 4.4 2.7 .5-.2 1-.3 1.6-.3 2.4 0 4.4 1.9 4.4 4.3 0 2.5-2 4.3-4.4 4.3z" fill="${c}"/><circle cx="6" cy="19.2" r="1.7" fill="${c}"/><circle cx="3.2" cy="22" r="1.1" fill="${c}"/>`),
    xmark: c => svg(`<path d="M5 5l14 14M19 5L5 19" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`),
    star: c => svg(`<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2 6.1 20.5l1.3-6.6L2.5 9.4l6.6-.8z" fill="${c}"/>`),
    dot: c => svg(`<circle cx="12" cy="12" r="8" fill="${c}"/>`),
    flame: c => svg(`<path d="M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.6-5 3-6.3.2 2 1 3.3 2.3 3.8C10.6 8 11 5 12 2z" fill="${c}"/>`),
    tally: (c, on) => svg(on
      ? `<defs><linearGradient id="fireg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d00"/><stop offset=".6" stop-color="#ff9a1a"/><stop offset="1" stop-color="#ffe066"/></linearGradient></defs><rect x="10" y="4" width="4.2" height="17" rx="2" fill="url(#fireg)"/><path d="M12 1c1 2 2.6 3 2.6 5a2.6 2.6 0 0 1-5.2 0c0-1.4.8-2.2 1.4-2.8.1.9.5 1.4 1 1.6C11.6 3.6 11.7 2.3 12 1z" fill="#ffb02e"/>`
      : `<rect x="10" y="4" width="4.2" height="17" rx="2" fill="${c}"/>`, S, '0 0 24 24', on ? 'class="ico fire"' : ''),
    shield: c => svg(`<path d="M12 2l8 3v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5z" fill="${c}"/><path d="M12 5.5l5 1.9v3.8c0 3.4-2.1 6.1-5 7.4z" fill="#fff" opacity=".18"/>`),
    crown: c => svg(`<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="${c}"/><rect x="5" y="19.5" width="14" height="2" rx="1" fill="${c}"/>`),
    cross: c => svg(`<path d="M10 2h4v6h6v4h-6v10h-4V12H4V8h6z" fill="${c}"/>`),
    eye: c => svg(`<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="${c}"/><circle cx="12" cy="12" r="3.6" fill="#0c0e13"/><circle cx="13.2" cy="10.8" r="1.1" fill="#fff" opacity=".8"/>`),
    pellet: c => svg(`<circle cx="12" cy="12" r="7" fill="${c}"/>`),
    wing: c => svg(`<path d="M3 20C5 11 11 4 21 3c-2 3-2.5 5-2 7-3 0-5 1-6.5 3 2 0 3.5.5 4.5 1.7-3 .2-5 1.3-6.5 3 1.5.3 2.6.8 3.2 1.6C9.6 20.5 6 20.6 3 20z" fill="${c}"/>`),
    sword: c => svg(`<path d="M17.5 2.5L21 3l.5 3.5-10 10-3.5-3.5z" fill="${c}"/><path d="M5.5 13.5l5 5-1.4 1.4-1.8-1.8-2.6 2.6-1.4-1.4 2.6-2.6-1.8-1.8z" fill="${c}"/>`),
    plasma: c => svg(`<circle cx="12" cy="12" r="6" fill="${c}"/><circle cx="12" cy="12" r="10" fill="none" stroke="${c}" stroke-width="1.5" opacity=".5"/>`),
    snowflake: c => svg(`<g stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/></g>`),
    bolt: c => svg(`<path d="M13.5 2L4 13.5h6.5L9 22l11-12.5h-6.7z" fill="${c}"/>`),
    rocket: c => svg(`<path d="M12 2c3 2.5 4.5 6 4.5 10l-1.8 4H9.3l-1.8-4C7.5 8 9 4.5 12 2z" fill="${c}"/><circle cx="12" cy="9.5" r="1.8" fill="#0c0e13"/><path d="M7.5 12L4 16l3.3.5M16.5 12L20 16l-3.3.5M10 17h4l-2 4.5z" fill="${c}"/>`),
    bubbles: c => svg(`<circle cx="8" cy="15" r="5" fill="${c}"/><circle cx="16.5" cy="9" r="3.6" fill="${c}" opacity=".85"/><circle cx="17" cy="18" r="2.4" fill="${c}" opacity=".7"/><circle cx="6.5" cy="13.2" r="1.4" fill="#fff" opacity=".5"/>`),
    icecube: c => svg(`<path d="M12 2.5l8.5 4.5v10L12 21.5 3.5 17V7z" fill="${c}"/><path d="M12 2.5l8.5 4.5L12 11.5 3.5 7z" fill="#fff" opacity=".45"/><path d="M12 11.5v10" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>`),
    arrowDown: c => svg(`<path d="M10 3h4v10h4.5L12 21 5.5 13H10z" fill="${c}"/>`),
    arrowUp: c => svg(`<path d="M10 21h4V11h4.5L12 3 5.5 11H10z" fill="${c}"/>`),
    spiral: c => svg(`<path d="M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a3.5 3.5 0 1 0-7 0a5.5 5.5 0 1 0 11 0a7.5 7.5 0 1 0-15 0" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`),
    lock: c => svg(`<rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="${c}"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="${c}" stroke-width="2.4"/>`),
    crosshair: c => svg(`<g fill="none" stroke="${c}" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/></g><circle cx="12" cy="12" r="1.6" fill="${c}"/>`),
  };
  const PILL_C = { blue: '#3d8bfd', white: '#f2f2f2', red: '#e5413a', yellow: '#ffd23f' };
  const pill = (colors, on) => svg(`<g transform="rotate(-40 12 12)"><rect x="3" y="8" width="9" height="8" rx="4" fill="${on ? PILL_C[colors[0]] : EMPTY}"/><rect x="11" y="8" width="10" height="8" rx="4" fill="${on ? PILL_C[colors[1]] : EMPTY}"/><rect x="11" y="8" width="3" height="8" fill="${on ? PILL_C[colors[1]] : EMPTY}"/></g>`);
  const imgIcon = (name, on = true, size = S, cls = '') =>
    `<img class="ico img i-${name} ${on ? '' : 'sil'} ${cls}" src="images/${name}.png" width="${size}" height="${size}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:W.fallback('${name}', ${on}, ${size})}))">`;
  // icon by id: "img:<file>" uses an uploaded image, otherwise a generic shape
  function icon(id, color, on = true, size = S) {
    if (id.startsWith('img:')) return imgIcon(id.slice(4), on, size);
    const f = SHAPES[id]; return f ? f(on ? color : EMPTY, on).replace(`width="${S}" height="${S}"`, `width="${size}" height="${size}"`) : '';
  }
  const fallback = (name, on, size) => name === 'lloid' ? icon('rocket', '#e8c35a', on, size) : `<span class="ico" style="width:${size}px;height:${size}px"></span>`;

  const COLORS = { shield: '#5aa9ff', crown: '#f2c230', cross: '#f2e6c4', eye: '#3fd07a', pellet: '#ffffff', wing: '#e9ecf5', sword: '#bfe8ff', plasma: '#3da2ff', rocket: '#e8c35a' };
  const lbl = (l, r = '') => `<div class="lbl"><span>${l}</span><span>${r}</span></div>`;

  // ---- widgets ----
  const R = {};
  R.segbar = r => {
    if (r.style === 'waft') {
      // cloud-shaped bar split into 5 sections
      const w = 200, h = 40, id = 'cl' + Math.random().toString(36).slice(2, 7);
      const cloud = 'M18 34 C4 34 2 20 14 18 C12 6 30 2 36 12 C42 2 60 2 64 13 C70 4 90 4 94 14 C100 4 122 4 126 14 C132 4 152 4 156 14 C162 6 184 8 184 20 C198 20 198 34 184 34 Z';
      // sections span the whole cloud (x 0–200) so a full Waft fills it edge to edge; dividers drawn on top
      const segW = w / r.max;
      let parts = '';
      for (let i = 0; i < r.max; i++) parts += `<rect x="${i * segW}" y="0" width="${segW + 0.5}" height="${h}" fill="${i < r.value ? `url(#${id}g)` : EMPTY}"/>`;
      for (let i = 1; i < r.max; i++) parts += `<line x1="${i * segW}" y1="0" x2="${i * segW}" y2="${h}" stroke="#5c6680" stroke-width="2"/>`;
      return `<div class="w-seg waft ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, r.value >= r.max ? 'FULL' : `${r.value} / ${r.max}`)}
        <svg viewBox="0 0 ${w} ${h}" class="cloud"><defs><clipPath id="${id}"><path d="${cloud}"/></clipPath>
        <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f5b0"/><stop offset="1" stop-color="#8fd16a"/></linearGradient></defs>
        <g clip-path="url(#${id})">${parts}</g><path d="${cloud}" fill="none" stroke="#5c6680" stroke-width="2"/></svg></div>`;
    }
    if (r.style === 'robo') {
      // one light-purple -> deep-red gradient spans the whole bar; each charged stage reveals its slice of it
      const w = 200, h = 22, id = 'rb' + Math.random().toString(36).slice(2, 7), segW = w / r.max, dmg = [0, 11, 16, 22][Math.max(0, r.value)];
      let parts = '';
      for (let i = 0; i < r.max; i++) parts += `<rect x="${i * segW}" y="0" width="${segW + .5}" height="${h}" fill="${i < r.value ? `url(#${id})` : EMPTY}"/>`;
      for (let i = 1; i < r.max; i++) parts += `<line x1="${i * segW}" y1="0" x2="${i * segW}" y2="${h}" stroke="#0c0e13" stroke-width="2.4"/>`;
      return `<div class="w-seg robo ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, r.value ? `Stage ${r.value} / ${r.max} · ${dmg} dmg` : 'Stage 0 / 3 · can\'t fire')}
        <svg viewBox="0 0 ${w} ${h}" class="roboBar"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop offset="0" stop-color="#d8b9ff"/><stop offset=".5" stop-color="#c0399a"/><stop offset="1" stop-color="#8a0f1e"/></linearGradient>
        <clipPath id="${id}c"><rect width="${w}" height="${h}" rx="6"/></clipPath></defs><g clip-path="url(#${id}c)">${parts}</g><rect width="${w}" height="${h}" rx="6" fill="none" stroke="#6b7694" stroke-width="1.6"/></svg></div>`;
    }
    const cells = Array.from({ length: r.max }, (_, i) => `<div class="cell ${i < r.value ? 'on' : ''}" style="--n:${r.max};--i:${i}"></div>`).join('');
    return `<div class="w-seg ${r.style} ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, `${r.value} / ${r.max}`)}<div class="cells">${cells}</div></div>`;
  };

  // Sword meters: Shield Breaker (plain blade fills), Flare Blade (red flames), Eruption (blue flames); 3 sections, glows when full
  R.sword = r => {
    const id = 'sw' + Math.random().toString(36).slice(2, 7), flames = r.flames, n = r.max;
    const x0 = 56, x1 = 196, sw = (x1 - x0) / n;
    const G = { plain: ['#ffffff', '#bfe8ff', '#6aa6e8'], red: ['#ffe066', '#ff8a1a', '#e5321a'], blue: ['#e6fbff', '#59d0ff', '#2a62ff'] }[r.tint];
    const blade = `M${x0} 13 H182 L198 20 L182 27 H${x0} Z`;
    const flamePath = (cx, w, h) => `M${cx} ${20 - h} C${cx + w * .2} ${20 - h * .55} ${cx + w} ${20 - h * .35} ${cx + w * .8} ${20 + h * .05} C${cx + w * .6} ${20 + h * .45} ${cx - w * .6} ${20 + h * .45} ${cx - w * .8} ${20 + h * .05} C${cx - w} ${20 - h * .35} ${cx - w * .2} ${20 - h * .45} ${cx} ${20 - h}Z`;
    let fill = '', sil = '';
    for (let i = 0; i < n; i++) {
      const on = i < r.value, cx = x0 + sw * (i + .5);
      if (flames) {
        const F = 'M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.6-5 3-6.3.2 2 1 3.3 2.3 3.8C10.6 8 11 5 12 2z', tf = `translate(${cx - 20.4} -5) scale(1.7)`;
        sil += `<g transform="${tf}"><path d="${F}" fill="#262c3d" stroke="#4a536c" stroke-width="1.3"/></g>`;
        if (on) fill += `<g transform="${tf}"><path d="${F}" fill="url(#${id}f)" class="flm"/></g>`;
      } else if (on) fill += `<rect x="${x0 + sw * i - (i ? .5 : 0)}" y="10" width="${sw + 1}" height="20" fill="url(#${id}f)"/>`;
    }
    const dividers = !flames ? Array.from({ length: n - 1 }, (_, i) => `<line x1="${x0 + sw * (i + 1)}" y1="13" x2="${x0 + sw * (i + 1)}" y2="27" stroke="#0c0e13" stroke-width="1.6"/>`).join('') : '';
    const body = flames ? '#39415a' : '#262c3d';
    return `<div class="w-seg sword ${r.tint} ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, r.value >= r.max ? 'FULL' : `${r.value} / ${r.max}`)}
      <svg viewBox="0 0 200 40" class="swordSvg"><defs><linearGradient id="${id}f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${G[2]}"/><stop offset=".55" stop-color="${G[1]}"/><stop offset="1" stop-color="${G[0]}"/></linearGradient>
        <clipPath id="${id}c"><path d="${blade}"/></clipPath></defs>
        <rect x="8" y="17.5" width="30" height="5" rx="2.5" fill="#5b4631"/><circle cx="6" cy="20" r="4" fill="#8a6b3d"/><rect x="38" y="6" width="9" height="28" rx="3" fill="#8a6b3d"/><rect x="47" y="12" width="9" height="16" rx="2" fill="#6d5430"/>
        <path d="${blade}" fill="${body}" stroke="#4a536c" stroke-width="1.5"/>
        ${flames ? sil + fill : `<g clip-path="url(#${id}c)">${fill}</g>${dividers}`}
        ${!flames ? `<path d="${blade}" fill="none" stroke="#6b7694" stroke-width="1.5"/>` : ''}</svg></div>`;
  };
  // Smoke cloud (Giant Punch): the Waft cloud filled with white smoke, flashing when ready
  R.smoke = r => {
    const w = 200, h = 40, id = 'sm' + Math.random().toString(36).slice(2, 7), segW = w / r.max;
    const cloud = 'M18 34 C4 34 2 20 14 18 C12 6 30 2 36 12 C42 2 60 2 64 13 C70 4 90 4 94 14 C100 4 122 4 126 14 C132 4 152 4 156 14 C162 6 184 8 184 20 C198 20 198 34 184 34 Z';
    let parts = '', puffs = '';
    for (let i = 0; i < r.max; i++) parts += `<rect x="${i * segW}" y="0" width="${segW + .5}" height="${h}" fill="${i < r.value ? `url(#${id}g)` : EMPTY}"/>`;
    for (let i = 0; i < r.value; i++) puffs += `<circle class="puff" cx="${i * segW + segW * .5}" cy="${22 + (i % 2) * 4}" r="9" fill="#fff" opacity=".5" style="animation-delay:${i * .35}s"/>`;
    for (let i = 1; i < r.max; i++) parts += `<line x1="${i * segW}" y1="0" x2="${i * segW}" y2="${h}" stroke="#5c6680" stroke-width="2"/>`;
    return `<div class="w-seg smoke ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, r.value >= r.max ? 'READY!' : `${r.value} / ${r.max}`)}
      <svg viewBox="0 0 ${w} ${h}" class="cloud"><defs><clipPath id="${id}"><path d="${cloud}"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd6e6"/></linearGradient></defs>
      <g clip-path="url(#${id})">${parts}${puffs}</g><path d="${cloud}" fill="none" stroke="#8a93ab" stroke-width="2"/></svg></div>`;
  };
  // Leaf Shield: four leaves that vanish as they are destroyed
  const LEAF = '<path d="M12 2C5 5 3 12 6 18c1.4 2.4 3.6 3.6 6 4 .5-3 .4-5 .2-7 2.4-1.2 4-3.4 4.6-6C17.4 6.6 15.4 3.6 12 2z" fill="#4cb944"/><path d="M12 5v15M12 10l-3-2M12 14l3-2" stroke="#1f6b24" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M12 2C7 4.6 5 9 6 13" stroke="#b6f08c" stroke-width="1.3" fill="none" opacity=".7"/>';
  R.leaves = r => `<div class="w-leaves">${lbl(r.label, r.value ? `${r.value} / ${r.max}` : 'None')}<div class="row-ico">${
    Array.from({ length: r.max }, (_, i) => `<span class="leafSlot ${i < r.value ? 'on' : ''}" style="--r:${(i - 1.5) * 18}deg">${i < r.value ? svg(LEAF, 34) : ''}</span>`).join('')}</div></div>`;
  R.bar = r => `<div class="w-bar ${r.style} ${r.text ? 'ready' : ''}">${lbl(r.label, r.text || `${r.value} / ${r.max}`)}
      <div class="track"><div style="width:${Math.min(100, 100 * r.value / r.max)}%"></div></div></div>`;
  R.luma = r => `<div class="w-luma ${r.hp > 0 ? '' : 'down'}">${imgIcon('luma', r.hp > 0, 52)}
      <div class="lumaInfo">${lbl('Luma', r.hp > 0 ? `${r.hp} / ${r.max}` : `Back in ${r.back} turn${r.back === 1 ? '' : 's'}`)}
      <div class="track"><div style="width:${100 * Math.max(0, r.hp) / r.max}%"></div></div></div></div>`;
  R.belly = r => {
    const broken = r.value <= 0, dmg = r.max - Math.max(0, r.value), n = broken ? 0 : Math.ceil(dmg / r.max * 8);
    const cracks = ['M32 10 l-3 7 4 4 -3 6', 'M50 20 l-6 3 1 5 -5 3', 'M14 22 l6 4 -1 5 5 3', 'M52 40 l-7-1 -2 5 -6 0', 'M12 42 l7-2 2 5 5 1', 'M24 52 l3-6 5 1 2-5', 'M42 54 l-2-6 -5 0 -1-5', 'M32 58 l1-6 -4-3']
      .slice(0, n).map(d => `<path d="${d}" fill="none" stroke="#5a3d06" stroke-width="1.6" stroke-linecap="round"/>`).join('');
    return `<div class="w-belly ${broken ? 'broken' : ''}"><svg viewBox="0 0 64 64" width="64" height="64">
        <defs><radialGradient id="bg1" cx=".4" cy=".35"><stop offset="0" stop-color="#ffe58a"/><stop offset=".7" stop-color="#e3a51c"/><stop offset="1" stop-color="#a8720c"/></radialGradient></defs>
        <circle cx="32" cy="32" r="29" fill="${broken ? '#2f6b35' : 'url(#bg1)'}" stroke="${broken ? '#1d4421' : '#8a5c08'}" stroke-width="2"/>
        <path d="M29 33 q3 4 6 0" fill="none" stroke="${broken ? '#173a1b' : '#6b4506'}" stroke-width="2.4" stroke-linecap="round"/>${cracks}</svg>
        <div class="bellyNum">${Math.max(0, r.value)}/20</div>${broken ? `<div class="rsub">Reforms in ${r.back}</div>` : ''}</div>`;
  };
  const FRUIT_ICONS = ['🍒', '🍓', '🍊', '🍎', '🍈', '🚀', '🔔', '🔑'];
  R.fruit = r => `<div class="w-fruit"><div class="fruitIco" title="${r.name}">${FRUIT_ICONS[r.idx]}</div><div class="fruitNum">+${r.bonus}</div><div class="rsub">Bonus Fruit</div></div>`;
  R.icons = r => {
    const n = r.mode === 'remove' ? r.value : r.max;
    const items = Array.from({ length: n }, (_, i) => icon(r.icon, r.color, i < r.value)).join('');
    return `<div class="w-icons ${r.flash && r.value >= r.max ? 'flash' : ''}">${lbl(r.label, `${r.value} / ${r.max}`)}<div class="row-ico ${r.icon === 'tally' ? 'tallies' : ''}">${items || '<span class="rsub">All used</span>'}</div></div>`;
  };
  R.pikmin = r => `<div class="w-icons">${lbl(r.label, `${r.colors.length} / ${r.max}`)}<div class="row-ico">${
    Array.from({ length: r.max }, (_, i) => r.colors[i] ? imgIcon('pikmin-' + r.colors[i], true, S + 4) : `<span class="slot-empty"></span>`).join('')}</div></div>`;
  R.villager = r => `<div class="w-icons">${lbl('Pocket', r.pocket ? `${r.pocket} dmg stored` : 'empty')}<div class="row-ico">
      <span class="pocket ${r.pocket ? 'on' : ''}" title="${r.pocket ? esc(`Pocket: +${r.pocket} damage${r.from ? ` (from ${r.from})` : ''}`) : 'Pocket: empty'}">${icon('thought', '#4fd06a', !!r.pocket, 30)}<small>Pocket</small></span></div></div>`;
  R.tier = r => r.tier < 0
    ? `<div class="w-tier">${r.base === 'Fists' ? icon('xmark', '#e5413a', true, 34) : imgIcon('wood', true, 34)}<div><b>${r.base}</b> tools<div class="rsub">${r.base === 'Fists' ? 'No tool yet' : 'Wood'}${r.left ? ` · breaks in ${r.left} turn${r.left === 1 ? '' : 's'}` : ''}</div></div></div>`
    : `<div class="w-tier">${imgIcon(['stone', 'iron', 'diamond'][r.tier], true, 34)}<div><b>${r.names[r.tier]}</b> tools<div class="rsub">${r.tier ? `Wins +${r.tier * 3}` : 'No bonus yet'}${r.left ? ` · breaks in ${r.left} turn${r.left === 1 ? '' : 's'}` : ''}</div></div></div>`;
  // one gradient spread across the whole bar; each filled segment reveals its slice
  R.gradbar = r => {
    const w = 200, h = 22, id = 'gb' + Math.random().toString(36).slice(2, 7), segW = w / r.max;
    let parts = '';
    for (let i = 0; i < r.max; i++) parts += `<rect x="${i * segW}" y="0" width="${segW + .5}" height="${h}" fill="${i < r.value ? `url(#${id})` : EMPTY}"/>`;
    for (let i = 1; i < r.max; i++) parts += `<line x1="${i * segW}" y1="0" x2="${i * segW}" y2="${h}" stroke="#0c0e13" stroke-width="2.4"/>`;
    return `<div class="w-seg grad ${r.value >= r.max ? 'full' : ''}">${lbl(r.label, `${r.value} / ${r.max}`)}
      <svg viewBox="0 0 ${w} ${h}" class="roboBar"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0">${r.stops.map((c, i) => `<stop offset="${i / (r.stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>
      <clipPath id="${id}c"><rect width="${w}" height="${h}" rx="6"/></clipPath></defs><g clip-path="url(#${id}c)">${parts}</g><rect width="${w}" height="${h}" rx="6" fill="none" stroke="#6b7694" stroke-width="1.6"/></svg></div>`;
  };
  // icons that appear one by one as the resource grows
  R.stack = r => `<div class="w-icons ${r.value >= r.max ? 'flash' : ''}">${lbl(r.label, `${r.value} / ${r.max}`)}<div class="row-ico">${
    Array.from({ length: r.value }, () => icon(r.icon, r.color, true, r.size || 26)).join('') || `<span class="rsub">${r.empty || 'none'}</span>`}</div></div>`;
  // an image per growth stage (index = value)
  R.stage = r => `<div class="w-icons">${lbl(r.label, r.value ? r.names[r.value - 1] : 'none')}<div class="row-ico">${r.value ? imgIcon(r.imgs[r.value - 1], true, 44) : `<span class="rsub">${r.empty || 'none'}</span>`}</div></div>`;
  R.sun = r => {
    const cols = ['#e8590c', '#ff8a2b', '#ffc27a'], radii = [10, 20, 30];
    const rings = [2, 1, 0].map(i => `<circle cx="32" cy="32" r="${radii[i]}" fill="${i < r.value ? cols[i] : '#0c0e13'}" stroke="#5c6680" stroke-width="1.6"/>`).join('');
    return `<div class="w-sun ${r.value >= r.max ? 'full' : ''}"><svg viewBox="0 0 64 64" width="64" height="64">${rings}</svg><div>${lbl('Sun Salutation', `${r.value} / ${r.max}`)}</div></div>`;
  };
  R.bucket = r => {
    const id = 'bk' + Math.random().toString(36).slice(2, 7), f = Math.max(0, Math.min(1, r.value / r.max)), y = 46 - 36 * f;
    return `<div class="w-bucket ${f >= 1 ? 'full' : ''}"><div class="bkChip"><svg viewBox="0 0 48 52" width="46" height="50"><defs><clipPath id="${id}"><path d="M8 10h32l-4 34a3 3 0 0 1-3 2.6H15a3 3 0 0 1-3-2.6z"/></clipPath></defs>
      <rect x="0" y="${y}" width="48" height="52" fill="#000" clip-path="url(#${id})"/>
      <path d="M8 10h32l-4 34a3 3 0 0 1-3 2.6H15a3 3 0 0 1-3-2.6z" fill="none" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/><path d="M10 10c0-9 28-9 28 0" fill="none" stroke="#000" stroke-width="2.2"/></svg></div>
      <div>${lbl('Oil', r.value >= r.max ? 'FULL' : `${r.value} / ${r.max}`)}</div></div>`;
  };
  R.arm = r => `<div class="w-arm ${r.glow ? 'glow' : ''}">${lbl('Arm', r.glow ? 'POWERED UP' : '')}<b style="color:${r.color}">${r.name}</b></div>`;
  R.forms = r => `<div class="w-forms">${lbl('Form', r.active)}<div class="row-ico">${r.forms.map(k => `<span class="fm ${k === r.active ? 'on' : ''}">${imgIcon(r.pre + '-' + k, k === r.active, 40)}</span>`).join('')}</div></div>`;
  R.hero = r => `<div class="w-hero"><div class="lvNum">${r.level}</div><div class="xp"><small>(Lv.${r.level})</small> XP
      <div class="xpbar">${Array.from({ length: r.xpMax }, (_, i) => `<i class="${i < r.xp ? 'on' : ''}"></i>`).join('')}</div>
      ${r.level >= 3 ? '<span class="rsub">MAX</span>' : ''}</div>${r.levelUp ? '<div class="lvup">▲ LEVEL UP</div>' : ''}</div>`;
  R.routine = r => {
    const tiles = [0, 1, 2].map(i => { const t = r.acts[i]; return `<span class="rt ${t || 'none'}">${t || '·'}</span>`; }).join('');
    return `<div class="w-routine ${r.ready ? 'ready' : ''}">${lbl('Balanced Routine', r.ready ? 'READY' : '')}<div class="row-ico">${tiles}</div></div>`;
  };
  const SPELL = { firaga: ['flame', '#ff8a1f', 'Firaga'], blizzaga: ['snowflake', '#8fdcff', 'Blizzaga'], thundaga: ['bolt', '#ffd23f', 'Thundaga'] };
  R.spell = r => { const [i, c, n] = SPELL[r.spell]; return `<div class="w-state">${icon(i, c, true, 30)}<div><div class="rsub">Next spell</div><b>${n}</b></div></div>`; };
  const ART = { buster: ['斬', '#b06bff', 'Buster'], shield: ['盾', '#ffd23f', 'Shield'], speed: ['疾', '#3da2ff', 'Speed'] };
  R.art = r => `<div class="w-monado">${lbl('Monado Arts', r.active ? `${ART[r.active][2]} active` : '')}<div class="monRow">${['speed', 'shield', 'buster'].map(k => {
      const [ch, col, nm] = ART[k], act = r.active === k, cd = !act && (r.cooldown || {})[k] > 0;
      return `<div class="monArt ${act ? 'active' : cd ? 'cool' : ''}" style="--c:${col}" title="${nm}${act ? `: ${r.left} turn${r.left === 1 ? '' : 's'} left` : cd ? `: back in ${r.cooldown[k]} turn${r.cooldown[k] === 1 ? '' : 's'}` : ''}"><div class="kanji">${ch}</div><div class="monN">${act ? r.left : cd ? r.cooldown[k] : ''}</div></div>`; }).join('')}</div></div>`;
  R.countdown = r => r.now
    ? `<div class="w-count now">${icon(r.icon, COLORS.rocket, true, 40)}<div><b>${r.what}!</b><div class="rsub">${r.label} · this turn</div></div></div>`
    : `<div class="w-count"><div class="countNum">${r.turns}</div><div><b>turn${r.turns === 1 ? '' : 's'}</b><div class="rsub">until ${r.what}</div></div></div>`;
  R.once = r => {
    const on = r.state !== 'used';
    const ico = r.icon === 'pill' ? pill(r.colors, on) : icon(r.icon, COLORS[r.icon], on, 30);
    const txt = r.state === 'used' ? (r.usedText || 'Used') : r.state === 'active' ? 'ACTIVE' : (r.readyText || 'Ready');
    return `<div class="w-once ${r.state} ${r.icon}">${ico}<div><div class="rsub">${r.label}</div><b>${txt}</b></div></div>`;
  };
  R.cond = r => {
    const ico = r.icon === 'go' ? `<span class="goTxt ${r.on ? 'on' : ''}">GO!</span>` : icon(r.icon, COLORS[r.icon], r.on, 30);
    return `<div class="w-cond ${r.on ? 'on' : ''}">${ico}<div><div class="rsub">${r.icon === 'go' ? 'Power Gauge' : r.label}</div><b>${r.on ? 'ACTIVE' : r.hint}</b></div></div>`;
  };

  const render = r => (R[r.kind] ? R[r.kind](r) : '');
  const mark = (m) => m === 'crosshair' ? `<div class="mark crosshair">${icon('crosshair', '#ff4d4d', true, 56)}</div>`
    : m === 'c4' ? `<div class="mark c4" title="C4 planted">${imgIcon('c4', true, 30)}</div>`
    : m === 'mechakoopa' ? `<div class="mark c4" title="Mechakoopa attached">${imgIcon('mechakoopa', true, 34)}</div>` : '';
  // status indicators drawn on the portrait
  const FX = { burn: ['flame', '#ff7a1a'], poison: ['bubbles', '#b05cff'], freeze: ['icecube', '#9fe3ff'], warioman: ['img:wario-man', null], weaken: ['arrowDown', '#c27bff'], stagger: ['spiral', '#ffd23f'], paralyze: ['bolt', '#ffe94d'],
    lock: ['lock', '#cfd5e6'], charge: ['arrowUp', '#ffd36a'], armor: ['shield', '#6cc4ff'], stun: ['spiral', '#ffd23f'], egg: ['img:egg', null], attach: ['img:c4', null] };
  const LOCK_L = { A: 'A', C: 'C', G: 'G' };
  const fxBadges = list => !list || !list.length ? '' : `<div class="fxBadges">${list.map(e => {
    const [ic0, col] = FX[e.id] || ['dot', '#cfd5e6']; const ic = e.img ? 'img:' + e.img : ic0; const n = e.id === 'lock' ? LOCK_L[e.n] : e.n;
    return `<span class="fxb ${e.debuff ? 'bad' : 'good'} fx-${e.id}" title="${esc(e.tip)}" tabindex="0" onclick="this.classList.toggle('tip')">${icon(ic, col, true, 22)}${n !== undefined ? `<i>${n}</i>` : ''}<em>${esc(e.tip)}</em></span>`;
  }).join('')}</div>`;
  const fxClass = list => (list || []).filter(e => e.debuff).map(e => 'has-' + e.id).join(' ');
  const RETURN = { Boomerang: svg('<path d="M4 18c0-9 7-15 17-14-5 1-9 4-10 9l7 1c-3 3-8 6-14 4z" fill="#e8c35a" stroke="#7a5a12" stroke-width="1.2" stroke-linejoin="round"/>', 30), Cross: svg('<path d="M10 2h4v6h6v4h-6v10h-4V12H4V8h6z" fill="#f2e6c4" stroke="#7a5a12" stroke-width="1.2" stroke-linejoin="round"/>', 30) };
  const incoming = list => !list || !list.length ? '' : `<div class="incoming">${list.map(x => `<span class="inc" title="${esc(x.name)} returns and hits this turn!">${RETURN[x.name] || ''}<small>${esc(x.name)}</small></span>`).join('')}</div>`;
  window.W = { incoming, render, icon, fallback, mark, S, fxBadges, fxClass };
})();
