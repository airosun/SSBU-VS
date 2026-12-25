// SSBU VS! client
const PID = (() => { let v = null; try { v = localStorage.getItem('ssbu-pid'); } catch {}
  if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); try { localStorage.setItem('ssbu-pid', v); } catch {} }
  return v; })();
const socket = io({ auth: { pid: PID }, reconnectionDelayMax: 3000 });
const $ = s => document.querySelector(s);
const TYPE = { S: 'Strike', T: 'Grab', U: 'Shield', P: 'Projectile', H: 'Tether', C: 'Counter', R: 'Reflector', X: 'Stunned' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let KITS = [], BY = {}, ART = {}, PORT = {}, myPick = null, mySkin = null, myStart = 0;
// VS CPU picks in two steps: your fighter, then the CPU's (cpuMine holds yours while you choose the opponent)
let cpuRoom = false, cpuStep = 'me', cpuMine = null;
let detOn = false, swapOn = false, artOn = null, shown = null, lastStats = null, animating = false, queued = null, lastAnimTurn = 0, logTurnsShown = 0, hajime = false;
const TYPE_OF = { Strike: 'S', Grab: 'T', Shield: 'U', Projectile: 'P', Tether: 'H', Counter: 'C', Reflector: 'R' };

const screens = ['home', 'room', 'select', 'battle'];
const show = id => { const was = $('#' + id).classList.contains('hidden'); screens.forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); if (was) window.scrollTo(0, 0); };
const nameVal = () => $('#name').value.trim() || 'Challenger';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const typeTag = t => `<span class="tag ${TYPE_OF[t] || t}">${TYPE_OF[t] ? `<img class="tagIco" src="/images/icons/${encodeURIComponent(t + ' white')}.png" alt="">` : ''}${t}</span>`;
// a sprite with a fallback (a transformation whose art hasn't been added yet shows the base sprite)
// portrait framing from the Portrait Studio: zoom + focus per fighter, per variant (base / tf), per place it's shown
const frame = (id, v, ctx) => ART[id] ? `style="${PF.style(PF.get(PORT[id], ART[id], v, ctx))}"` : '';
const spr = (src, fb, cls = '', st = '') => `<img class="${cls}" ${st} src="${src}" alt="" ${fb ? `onerror="this.onerror=null;this.src='${fb}'"` : 'onerror="this.style.visibility=\'hidden\'"'}>`;
const face = id => ART[id] ? `<div class="faceWrap">${spr(ART[id].front, null, 'pimg', frame(id, 'base', 'face'))}</div>` : '';
const skinKey = (id, sk) => sk ? `${id}@${sk}` : id;
const costumes = k => [{ id: null, name: k.defaultSkin || 'Default', display: null }, ...(k.skins || [])];

fetch('/api/kits').then(r => r.json()).then(d => {
  KITS = d.kits.slice(); BY = Object.fromEntries(KITS.map(k => [k.id, k])); ART = d.art; renderGrid();
});
fetch('/api/portraits').then(r => r.json()).then(p => { PORT = p || {}; renderGrid(); if (shown && !animating) drawSides(shown); }).catch(() => {});
$('#name').value = localStorage.getItem('ssbu-name') || '';
$('#name').addEventListener('change', () => localStorage.setItem('ssbu-name', $('#name').value));
$('#cpuBtn').onclick = () => socket.emit('cpu', { name: nameVal() });
$('#createBtn').onclick = () => socket.emit('create', { name: nameVal() });
$('#joinBtn').onclick = () => socket.emit('join', { name: nameVal(), code: $('#code').value });
$('#howBtn').onclick = () => $('#how').showModal();
$('#randomBtn').onclick = () => submitPick({ random: true });
$('#search').oninput = renderGrid; $('#typeFilter').onchange = renderGrid;
$('#statsBtn').onclick = () => { if (lastStats) { renderStats(lastStats); $('#statsDlg').showModal(); } };
$('#rematchBtn').onclick = () => socket.emit('rematch');
$('#newBtn').onclick = () => { myPick = null; socket.emit('newFighter'); };
const leaveMatch = () => { socket.emit('leave'); myPick = null; resetBattle(); show('home'); };
$('#homeBtn').onclick = leaveMatch;
$('#lobbyBtn').onclick = () => socket.emit('toLobby');
$('#roomLeave').onclick = $('#selLeave').onclick = leaveMatch;
$('#beginBtn').onclick = () => socket.emit('begin');
$('#copyCode').onclick = () => { const c = $('#roomCode').textContent; (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(() => toast('Room code copied.'), () => toast('Room code: ' + c)); };
$('#leaveBtn').onclick = () => {
  const live = shown && !shown.over && !shown.spectating;
  if (!live || confirm(shown.cpu ? 'Leave this battle? It will end and won\'t be saved.' : 'Leave this match? Everyone goes back to the lobby.')) leaveMatch();
};
$('#logToggle').onclick = () => { const c = $('#logBox').classList.toggle('collapsed'); $('#logToggle').textContent = c ? 'Show full log ▾' : 'Hide full log ▴'; };
let logWasCollapsed = true;
function setLogPopped(on) {
  const box = $('#logBox');
  if (on) { logWasCollapsed = box.classList.contains('collapsed'); box.classList.remove('collapsed'); } else box.classList.toggle('collapsed', logWasCollapsed);
  box.classList.toggle('popped', on); $('#logShade').classList.toggle('on', on);
  $('#logPop').textContent = on ? '⤡ Collapse' : '⤢ Pop out'; $('#logToggle').classList.toggle('hidden', on);
}
$('#logPop').onclick = () => setLogPopped(!$('#logBox').classList.contains('popped'));
$('#logShade').onclick = () => setLogPopped(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#logBox').classList.contains('popped')) setLogPopped(false); });
function resetBattle() { shown = null; queued = null; animating = false; lastAnimTurn = 0; logTurnsShown = 0; hajime = false; $('#log').innerHTML = ''; }

// ---------- fighter select ----------
const spDmgText = sp => sp.stages ? `${sp.stages.join(' / ')} DMG` : sp.dmg ? `${sp.dmg} DMG` : '';
function kitRows(k) {
  if (k.formKits) return k.formKits.map(fk => `<div class="formHead">${esc(fk.name)} · ${fk.atk} ATK</div>${kitRows({ ...fk, ability: null })}`).join('') + (k.ability ? `<div><b>${esc(k.ability.name)}</b> <span class="kt">Ability</span><div>${termText(k.ability.text)}</div></div>` : '');
  const sp = k.special;
  return `<div><b>${esc(k.strike)}</b> ${typeTag('Strike')} <span class="kt">${k.atk} DMG</span></div>
    <div><b>${esc(k.grab.name)}</b> ${typeTag(k.grab.type)} <span class="kt">${k.grab.dmg} DMG</span></div>
    <div><b>Shield</b> ${typeTag('Shield')} <span class="kt">punishes for ${Math.round(k.atk * 1.2)}</span></div>
    <div><b>${esc(sp.name)}</b> ${typeTag(sp.type)} <span class="kt">Special · ${spDmgText(sp)}</span><div>${termText(sp.text)}</div>${sp.alt ? `<div class="altRow"><b>${esc(sp.alt.name)}</b> ${typeTag(sp.alt.type)} <span class="kt">Becomes${sp.alt.dmg ? ` · ${sp.alt.dmg} DMG` : ''}</span><div>${termText(sp.alt.text)}</div></div>` : ''}${sp.kirby ? `<div class="altRow"><b>${esc(sp.kirby.name)}</b> ${typeTag(sp.kirby.type)} <span class="kt">Kirby's copy</span><div>${termText(sp.kirby.text)}</div></div>` : ''}${sp.versions && sp.versions.length ? `<div class="spellList">${sp.versions.map(v => `<div><b>${esc(v.name)}</b> ${typeTag(v.type)} <span class="kt">${v.dmg ? v.dmg + ' DMG' : ''}</span><div>${termText(v.text)}</div></div>`).join('')}</div>` : ''}${sp.spells ? `<div class="spellList">${sp.spells.map(v => `<div><b>${esc(v.name)}</b> ${typeTag(v.type)} <span class="kt">${v.mp === 'all' ? 'All' : v.mp} MP · ${v.odds}% odds</span><div>${termText(v.text)}</div></div>`).join('')}</div>` : ''}</div>
    ${k.ability ? `<div><b>${esc(k.ability.name)}</b> <span class="kt">Ability</span><div>${termText(k.ability.text)}</div></div>` : ''}`;
}
function kitBlock(k) { return `<div class="kit">${kitRows(k)}</div>`; }
// Versions of the same fighter would share one card (none in SSBU VS! yet).
function groups() {
  const out = [], seen = {};
  for (const k of KITS) {
    const key = k.group || k.id;
    if (!seen[key]) { seen[key] = { key, forms: [] }; out.push(seen[key]); }
    seen[key].forms.push(k);
  }
  for (const g of out) g.main = g.forms.find(f => f.groupDefault) || g.forms[0];
  return out;
}
const kitMatches = (k, q, t) => (!q || [k.name, k.strike, k.grab.name, k.special.name, k.ability ? k.ability.name : ''].some(x => x.toLowerCase().includes(q))) && (!t || k.special.type === t);
function renderGrid() {
  $('#randomBtn').classList.toggle('picked', myPick === 'random');
  const q = $('#search').value.toLowerCase(), t = $('#typeFilter').value;
  const list = groups().filter(g => g.forms.some(k => kitMatches(k, q, t)));
  $('#grid').innerHTML = list.map(g => {
    const picked = g.forms.find(f => f.id === myPick), show = picked || g.main, n = g.forms.length, key = picked ? skinKey(show.id, mySkin) : show.id, nc = (show.skins || []).length;
    return `<div class="card scroll pickCard ${picked ? 'picked' : ''}" data-group="${esc(g.key)}">
      <div class="sprite">${ART[key] ? spr(ART[key].front, null, 'pimg', frame(key, 'base', 'card')) : ''}</div>
      ${n > 1 ? `<span class="formCount" title="${n} versions">${n}</span>` : nc ? `<span class="formCount skinCount" title="${nc + 1} costumes">${nc + 1}</span>` : ''}
      <span class="rosterNo">#${String(show.no).padStart(3, '0')}</span>
      <h3>${esc(show.name)}</h3>
    </div>`;
  }).join('') || '<div class="empty">No fighters match.</div>';
  document.querySelectorAll('#grid .card').forEach(c => c.onclick = () => {
    const g = groups().find(x => x.key === c.dataset.group);
    const cur = g.forms.find(f => f.id === myPick);
    // open on the version that matches the search/filter, else the one already picked, else the default
    const match = g.forms.filter(k => kitMatches(k, q, t));
    confirmPick((cur || (match.includes(g.main) ? g.main : match[0]) || g.main).id, g, cur ? mySkin : null, cur ? myStart : 0);
  });
}
function submitPick(p) {
  if (cpuRoom && cpuStep === 'me') { cpuMine = p; cpuStep = 'opp'; myPick = null; mySkin = null; myStart = 0; selInfo(); renderGrid(); window.scrollTo(0, 0); return; }
  myPick = p.random ? 'random' : p.id; mySkin = p.skin || null; myStart = p.start || 0;
  socket.emit('pick', cpuRoom ? { ...cpuMine, opp: p } : p); renderGrid();
}
// the bar above the grid: room info, or which step of the VS CPU pick you're on
function selInfo(l) {
  if (!cpuRoom) return;
  const mine = cpuMine && (cpuMine.random ? 'Random' : BY[cpuMine.id] ? BY[cpuMine.id].name : '');
  $('#lobbyInfo').innerHTML = cpuStep === 'me' ? '<b>1 / 2</b> · Choose your fighter.'
    : `<b>2 / 2</b> · Choose your opponent (you: <b>${esc(mine)}</b>) <button id="cpuBack" class="ghost small">Change my fighter</button>`;
  $('#randomBtn').textContent = cpuStep === 'opp' ? 'Random opponent' : 'Random';
  const b = $('#cpuBack'); if (b) b.onclick = () => { cpuStep = 'me'; const m = cpuMine; cpuMine = null; myPick = m && (m.random ? 'random' : m.id); mySkin = m && m.skin || null; myStart = m && m.start || 0; selInfo(); renderGrid(); };
}
function confirmPick(id, g, skin = null, start = 0) {
  g = g || groups().find(x => x.forms.some(f => f.id === id));
  const k = BY[id], aKey = skinKey(id, skin), a = ART[aKey] || ART[id], cs = costumes(k), cur = cs.find(c => c.id === skin) || cs[0];
  const shownName = cur.display || k.name;
  let m = $('#confirm'); if (!m) { m = document.createElement('div'); m.id = 'confirm'; document.body.appendChild(m); }
  const picker = g && g.forms.length > 1 ? `<label class="formPick"><span>Version</span><select id="cForm">${
    g.forms.map(f => `<option value="${esc(f.id)}" ${f.id === id ? 'selected' : ''}>#${String(f.no).padStart(3, '0')} · ${esc(f.form || f.name)}</option>`).join('')}</select></label>` : '';
  m.innerHTML = `<div class="cpanel scroll">
    <div class="chead"><div><span class="rosterNo inline">#${String(k.no).padStart(3, '0')}</span><h2>${esc(shownName)}</h2></div><button class="ghost" id="cClose">✕</button></div>
    ${picker}
    <div class="cbody">
      <div class="cprev"><div class="cbig">${a ? spr(a.front, null, 'pimg', frame(aKey, 'base', 'confirm')) : ''}</div>
        ${k.forms ? `<div class="costumes starts"><div class="clabel">Starts as · ${esc(k.forms[start].name)}</div><div class="skinRow">${k.forms.map((f, n) => `<button class="skinT startT ${n === start ? 'on' : ''}" data-start="${n}" title="Start as ${esc(f.name)}"><span class="faceWrap">${ART[f.key] ? spr(ART[f.key].front, null, 'pimg', frame(f.key, 'base', 'face')) : ''}</span><small>${esc(f.name)}</small></button>`).join('')}</div></div>` : ''}
        ${cs.length > 1 ? `<div class="costumes"><div class="clabel">Costume · ${esc(cur.name)}</div><div class="skinRow">${cs.map(c => { const ck = skinKey(id, c.id); return `<button class="skinT ${c === cur ? 'on' : ''}" data-skin="${c.id || ''}" title="${esc(c.name)}"><span class="faceWrap">${ART[ck] ? spr(ART[ck].front, null, 'pimg', frame(ck, 'base', 'face')) : ''}</span></button>`; }).join('')}</div></div>` : ''}</div>
      <div class="cside"><div class="statline big"><span><b>${k.hp}</b> HP</span><span><b>${k.atk}</b> ATK</span></div>
        ${kitBlock(k)}
      </div></div>
    <div class="cfoot"><button class="ghost" id="cCancel">Back</button><button class="primary" id="cOk">${cpuRoom && cpuStep === 'opp' ? `Fight ${esc(shownName)}` : `Choose ${esc(shownName)}`}</button></div></div>`;
  const close = () => { m.classList.add('hidden'); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName !== 'SELECT') $('#cOk').click(); };
  $('#cClose').onclick = $('#cCancel').onclick = close; m.onclick = e => { if (e.target === m) close(); };
  $('#cOk').onclick = () => { close(); submitPick({ id, skin, start }); };
  m.querySelectorAll('.skinT:not(.startT)').forEach(b => b.onclick = () => { document.removeEventListener('keydown', key); confirmPick(id, g, b.dataset.skin || null, start); });
  m.querySelectorAll('.startT').forEach(b => b.onclick = () => { document.removeEventListener('keydown', key); confirmPick(id, g, skin, +b.dataset.start); });
  if ($('#cForm')) $('#cForm').onchange = e => { document.removeEventListener('keydown', key); confirmPick(e.target.value, g); };
  document.addEventListener('keydown', key); m.classList.remove('hidden'); ($('#cForm') || $('#cOk')).focus();
}
socket.on('err', m => alert(m));
// Steve: what each Mine / Build tap did, listed under the buttons for this turn
let minedLog = { turn: 0, lines: [] }, lastState = null;
socket.on('crafted', r => { const t = lastState && lastState.turn; if (minedLog.turn !== t) minedLog = { turn: t, lines: [] };
  minedLog.lines.unshift(`${r.item ? `<span class="matChip">${ICON['mat_' + r.item] || ''}</span>` : ''}${esc(r.msg)}`); minedLog.lines = minedLog.lines.slice(0, 6); });
// short message at the bottom of the screen (e.g. your opponent left)
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
socket.on('notice', toast);
const conn = document.createElement('div'); conn.id = 'connBar'; conn.className = 'hidden'; document.body.appendChild(conn);
const setConn = txt => { conn.textContent = txt || ''; conn.classList.toggle('hidden', !txt); };
const inMatch = () => ['battle', 'select', 'room'].some(id => !$('#' + id).classList.contains('hidden'));
socket.on('disconnect', () => { if (inMatch()) setConn('Connection lost — reconnecting…'); });
socket.on('connect', () => setConn(''));
const wake = () => { if (document.visibilityState === 'visible' && !socket.connected) { if (inMatch()) setConn('Reconnecting…'); socket.connect(); } };
document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); window.addEventListener('online', wake);
socket.on('noRoom', () => { if (!inMatch()) return; setConn(''); myPick = null; resetBattle(); show('home'); alert('That battle is no longer available (the server may have restarted). Start a new one from here.'); });
socket.on('lobby', l => {
  const fresh = $('#select').classList.contains('hidden');
  cpuRoom = !!l.cpu; if (fresh || !cpuRoom) { cpuStep = 'me'; cpuMine = null; }
  resetBattle(); show('select');
  if (cpuRoom && cpuStep === 'opp') { renderGrid(); return selInfo(); }
  if (l.myPick !== myPick) myPick = l.myPick || null;
  mySkin = l.mySkin || null; myStart = l.myStart || 0;
  renderGrid();
  const others = l.players.map(p => p ? `${esc(p.name)}${p.picked ? ' ✓' : ''}` : '<i>waiting…</i>').join(' vs ');
  if (l.cpu) return selInfo();
  $('#randomBtn').textContent = 'Random';
  $('#lobbyInfo').innerHTML = `Room <b>${l.code}</b> · ${others}${l.watching ? ` · ${l.watching} watching` : ''}`;
});
// the room lobby: who's in line, and (for spectators) the players choosing fighters
socket.on('room', r => {
  resetBattle(); myPick = null; show('room');
  $('#roomCode').textContent = r.code;
  const playing = r.phase === 'select';
  $('#roomStatus').innerHTML = playing
    ? `${r.players.map(p => `<b>${esc(p.name)}</b>${p.picked ? ' ✓' : ''}`).join(' and ')} are choosing fighters. You'll spectate the battle.`
    : r.members.length < 2 ? 'Share the code. The match can start once someone joins.'
    : r.host ? 'The first two in line play. Everyone else spectates and waits their turn.' : 'Waiting for the host to begin. The first two in line play.';
  $('#roomList').innerHTML = r.members.map((m, k) => {
    const badge = playing ? (m.seat >= 0 ? '<span class="badge play">Playing</span>' : '<span class="badge">Watching</span>')
      : k < 2 ? '<span class="badge play">Next match</span>' : '<span class="badge">In line</span>';
    return `<li class="${!playing && k < 2 ? 'next' : ''}"><span class="nm">${esc(m.name)}${m.me ? ' (you)' : ''}${m.host ? ' ★' : ''}</span>${m.away ? '<span class="away">away</span>' : ''}${badge}</li>`;
  }).join('');
  const b = $('#beginBtn'); b.classList.toggle('hidden', !r.host || playing); b.disabled = r.members.length < 2;
});

// ---------- side panels ----------
const kitOpen = { me: null, opp: null };
const wide = () => window.matchMedia('(min-width: 701px) and (min-height: 601px)').matches;
function kitToggle(el) { kitOpen[el.dataset.side] = el.open; }
function kitHTML(s, key) {
  const k = BY[s.id]; if (!k) return '';
  const open = kitOpen[key] ?? (wide() && !matchMedia('(min-width: 1000px) and (min-height: 560px)').matches);
  return `<details class="kitBox" data-side="${key}" ${open ? 'open' : ''} ontoggle="kitToggle(this)"><summary>Kit · ${esc(k.special.name)}${k.ability ? ' · ' + esc(k.ability.name) : ''}</summary>${kitRows(k)}</details>`;
}
// Hand-drawn status and action icons (inline SVG, 24×24, colored with currentColor)
const svg = (body, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICON = {
  // damage over time
  burn: svg('<path fill="currentColor" d="M12 2c1 3.2-.7 4.8-2 6.4C8.6 10.1 7 11.8 7 14.6 7 18.4 9.3 22 12 22s5-3.1 5-6.9c0-2.4-1.1-3.9-2.2-5.2-.2 1.6-.9 2.6-1.8 3 .4-3.6-.1-8-1-10.9z"/><path fill="#ffe08a" d="M12 22c-1.6 0-2.8-1.6-2.8-3.6 0-1.8 1.2-2.8 2.1-4 .2 1.2.8 1.9 1.6 2.2.6-.6.9-1.4.9-2.3 1 1 1.9 2.2 1.9 4 0 2.1-1.5 3.7-3.7 3.7z"/>'),
  poison: svg('<path fill="currentColor" d="M12 3c2.9 4.1 6 7.6 6 11.2A6 6 0 0 1 6 14.2C6 10.6 9.1 7.1 12 3z"/><circle cx="10" cy="14.5" r="1.7" fill="#e9d7ff"/><circle cx="13.6" cy="17.4" r="1.1" fill="#e9d7ff"/><circle cx="17.5" cy="4.5" r="1.6" fill="currentColor"/><circle cx="20" cy="8.3" r="1" fill="currentColor"/>'),
  frozen: svg('<path fill="currentColor" d="M11 2h2v4.2l2.6-1.6 1 1.7L13 8.6v2.7l2.4-1.4V6.8h2v2l3.4-2 1 1.7-3.4 2 1.8 1-1 1.8-3-1.8L13 13.1v2.8l3.6 2.2-1 1.7-2.6-1.6V22h-2v-3.8l-2.6 1.6-1-1.7L11 15.9v-2.8l-2.6 1.5-3 1.8-1-1.8 1.8-1-3.4-2 1-1.7 3.4 2v-2h2v3.1L11 11.3V8.6L7.4 6.3l1-1.7L11 6.2z"/>'),
  // other effects
  regen: svg('<path d="M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5" fill="none" stroke="#f4f4f4" stroke-width="1.8"/><rect x="3" y="6.5" width="18" height="14" rx="2.2" fill="#f4f4f4"/><path d="M10.4 9.4h3.2v2.5h2.5v3.2h-2.5v2.5h-3.2v-2.5H7.9v-3.2h2.5z" fill="#e0262e"/>'),
  charge: svg('<path fill="currentColor" d="M12 3 19 11h-4.5v9h-5v-9H5z"/>'),
  bomb: svg('<circle cx="10.5" cy="14" r="7" fill="currentColor"/><path d="M14.5 8.5l2.2-2.2" stroke="currentColor" stroke-width="2.2"/><path d="M17 6c1-1.6 2.6-1.8 3.6-.8M18.6 3.2l.6-1.4M21 4.4l1.4-.6" stroke="#ffd27a" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="8" cy="11.5" r="1.6" fill="#fff" opacity=".55"/>'),
  dizzy: svg('<g fill="currentColor"><path d="M6 3.5l.9 2.1 2.2.2-1.7 1.4.5 2.2L6 8.2 4.1 9.4l.5-2.2L3 5.8l2.2-.2z"/><path d="M18 5.5l.9 2.1 2.2.2-1.7 1.4.5 2.2-1.9-1.2-1.9 1.2.5-2.2L15 7.8l2.2-.2z"/><path d="M12 11l.9 2.1 2.2.2-1.7 1.4.5 2.2-1.9-1.2-1.9 1.2.5-2.2L9 13.3l2.2-.2z"/></g><ellipse cx="12" cy="19.5" rx="9" ry="2.4" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
  weak: svg('<path fill="currentColor" d="M12 21 5 13h4.5V4h5v9H19z"/>'),
  ink: svg('<path fill="currentColor" d="M12 3c2.6 3.7 6 7.3 6 11a6 6 0 0 1-12 0c0-3.7 3.4-7.3 6-11z"/><circle cx="5" cy="7" r="1.6" fill="currentColor"/><circle cx="19.5" cy="6" r="1.2" fill="currentColor"/>'),
  guard: svg('<path fill="currentColor" d="M12 2.5 20 6v6c0 4.8-3.4 8.4-8 9.5C7.4 20.4 4 16.8 4 12V6z"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor"/><rect x="4" y="4" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>'),
  c4: svg('<rect x="4" y="7" width="16" height="11" rx="1.5" fill="currentColor"/><rect x="7" y="10" width="6" height="3" fill="#101521"/><circle cx="16.5" cy="11.5" r="1.3" fill="#ff4d4d"/>'),
  art: svg('<path fill="currentColor" d="M12 2l2.4 7.2H22l-6.1 4.5 2.3 7.3L12 16.5 5.8 21l2.3-7.3L2 9.2h7.6z"/>'),
  form: svg('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
  leaf: svg('<path fill="currentColor" d="M20 3C11 3 5 7 4.5 14c-.2 2.4.6 4.4 1.6 5.6l1.2-1.4C6.6 17 6.2 15.6 6.4 14 7 9 11.5 6 18 5.2 17 11.6 14 16 9 17.4c1.5.9 3.6 1.2 5.4.6C19 16.6 21 11 20 3z"/>'),
  die: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.6" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.6" fill="currentColor"/>'),
  slowed: svg('<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path fill="currentColor" d="M10 18h4l-2-2.5z"/>'),
  buried: svg('<path fill="currentColor" d="M2 21c1.5-5 5-8 10-8s8.5 3 10 8z"/><path d="M12 3v7M9 7l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  ink: svg('<path fill="currentColor" d="M12 2c2 4 6 7 6 11a6 6 0 0 1-12 0c0-4 4-7 6-11z"/><circle cx="19" cy="5" r="1.8" fill="currentColor"/><circle cx="5" cy="7" r="1.3" fill="currentColor"/>'),
  artbuster: svg('<path fill="currentColor" d="M13.5 2 21 2v7.5L11 19.5l-2-2-2.5 2.5L4 22l-2-2 2-2.5L6.5 15l-2-2z"/>'),
  artshield: svg('<path fill="currentColor" d="M12 2 20 5v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M12 6v11" stroke="#0008" stroke-width="2"/>'),
  artspeed: svg('<path fill="currentColor" d="M3 5h4l6 7-6 7H3l6-7zM11 5h4l6 7-6 7h-4l6-7z"/>'),
  powered: svg('<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M4.2 19.8 7 17M17 7l2.8-2.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  paralyzed: svg('<path fill="currentColor" d="M13 2 5 13h5l-2 9 9-12h-5l3-8z"/>'),
  sleep: svg('<path fill="currentColor" d="M5 5h6v1.6L7.6 10H11v1.5H5V10l3.4-3.5H5zM13 11h5v1.3l-2.8 3H18V16.6h-5v-1.3l2.8-3H13zM17 3h4v1l-2.2 2.4H21V7.6h-4v-1L19.2 4.2H17z"/>'),
  flower: svg('<circle cx="12" cy="9" r="2.6" fill="#ffd23f"/><g fill="currentColor"><circle cx="12" cy="4.6" r="2.4"/><circle cx="16.4" cy="9" r="2.4"/><circle cx="12" cy="13.4" r="2.4"/><circle cx="7.6" cy="9" r="2.4"/></g><path d="M12 15v7M12 19c-2-2-4-2-5-1M12 18c2-2 4-2 5-1" stroke="#3fae4f" stroke-width="1.8" fill="none"/>'),
  nana: svg('<circle cx="8" cy="9" r="3.2" fill="currentColor"/><circle cx="16" cy="9" r="3.2" fill="#ff8fc0"/><path d="M3 21c0-4 2.4-7 5-7s5 3 5 7zM11 21c0-4 2.4-7 5-7s5 3 5 7z" fill="currentColor" opacity=".8"/>'),
  nanaKO: svg('<circle cx="10" cy="9" r="3.4" fill="currentColor"/><path d="M4 21c0-4 2.6-7 6-7s6 3 6 7z" fill="currentColor"/><path d="M16 4l5 5M21 4l-5 5" stroke="#ff6a6a" stroke-width="2.2" stroke-linecap="round"/>'),
  egg: svg('<ellipse cx="12" cy="13" rx="7" ry="8.5" fill="#f4f4f4"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><circle cx="14.5" cy="15" r="2.2" fill="currentColor"/><circle cx="13" cy="8" r="1.2" fill="currentColor"/>'),
  turned: svg('<path d="M5 12a7 7 0 1 1 2 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path fill="currentColor" d="M3 13.5 7.5 18 8 12z"/>'),
  forced: svg('<g fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="9"/><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/></g>'),
  sealed: svg('<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 12.5c.8 0 1.2-.6 1-1.2-.3-1-1.6-1.3-2.4-.6-1.2 1-.8 3 .6 3.6 2 .8 4.1-.8 4-3-.1-2.9-3-4.6-5.6-3.6-3.3 1.3-4 5.6-1.6 8 2.8 2.9 8 2 9.4-1.8"/>'),
  lock: svg('<rect x="5" y="10.5" width="14" height="10.5" rx="2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="15.2" r="1.6" fill="#1b120c"/><path d="M12 15.8v2.4" stroke="#1b120c" stroke-width="1.6"/>', 'lockIco'),
  // Ridley to Hero (placeholders until you make real ones)
  cmd: svg('<rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8M8 12h8M8 16h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path fill="currentColor" d="M5.6 6.6 7.4 8 5.6 9.4z"/>'),
  invisible: svg('<path d="M12 4c-4 0-6 3-6 7v9l2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6v-9c0-4-2-7-6-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.4 1.8"/><circle cx="9.5" cy="10.5" r="1.3" fill="currentColor"/><circle cx="14.5" cy="10.5" r="1.3" fill="currentColor"/>'),
  mega: svg('<path fill="currentColor" d="M3 12a9 7 0 0 1 18 0z"/><circle cx="8" cy="8.5" r="1.8" fill="#fff"/><circle cx="14.5" cy="7.5" r="2.2" fill="#fff"/><path fill="#f4e3c3" d="M8 12h8v6a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/><path d="M18.5 2.5v4M16.5 4.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  mini: svg('<path fill="currentColor" d="M7 14a5 4 0 0 1 10 0z"/><circle cx="10" cy="12" r="1" fill="#fff"/><circle cx="13.5" cy="11.5" r="1.2" fill="#fff"/><path fill="#f4e3c3" d="M10 14h4v3.5a1.2 1.2 0 0 1-1.2 1.2h-1.6a1.2 1.2 0 0 1-1.2-1.2z"/><path d="M16.5 4.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  invincible: svg('<path fill="currentColor" d="M12 2.5 19.5 5.5v5.8c0 4.6-3.2 8.3-7.5 10.2-4.3-1.9-7.5-5.6-7.5-10.2V5.5z" opacity=".35"/><path d="M12 2.5 19.5 5.5v5.8c0 4.6-3.2 8.3-7.5 10.2-4.3-1.9-7.5-5.6-7.5-10.2V5.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="m12 7 1.4 2.9 3.2.4-2.3 2.2.6 3.1L12 14.1l-2.9 1.5.6-3.1-2.3-2.2 3.2-.4z"/>'),
  oomph: svg('<path fill="currentColor" d="M6.5 11.5V8.6a1.4 1.4 0 0 1 2.8 0v-.8a1.4 1.4 0 0 1 2.8 0v.4a1.4 1.4 0 0 1 2.8 0v.9a1.4 1.4 0 0 1 2.6.7v4.4c0 3.6-2.4 6.3-5.8 6.3h-1.1c-2.6 0-4.6-1.5-5.4-3.9l-1-3a1.5 1.5 0 0 1 2.3-1.6z"/><path d="M5 5.5 3 3.5M12 4V1.5M19 5.5l2-2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  psyche: svg('<circle cx="12" cy="12" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M5.3 18.7l2.4-2.4M16.3 7.7l2.4-2.4"/></g>'),
  revenge: svg('<path fill="currentColor" d="M12 2c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.6.7-2.7 1.6-3.6C9.8 9 11 9.6 11.6 8.5 12.6 6.5 11.5 4 12 2z"/><path fill="currentColor" opacity=".55" d="M6 13c-1.5 1.4-2 3-2 4.5C4 20 7.6 22 12 22s8-2 8-4.5c0-1.5-.5-3.1-2-4.5.2 3.3-2.6 6-6 6s-6.2-2.7-6-6z"/>'),
  arsene: svg('<path fill="currentColor" d="M12 2 9.5 6.5 4 5l2 5-3 2 3 2-2 5 5.5-1.5L12 22l2.5-4.5L20 19l-2-5 3-2-3-2 2-5-5.5 1.5z" opacity=".35"/><path fill="currentColor" d="M8.5 10.5c1.2-1 2.2-1 3.5 0 1.3-1 2.3-1 3.5 0-.5 2-1.8 3-3.5 3s-3-1-3.5-3z"/><path d="M12 13.5V17" stroke="currentColor" stroke-width="1.6"/>'),
  // Steve (placeholders until you make real ones)
  pickaxe: svg('<path fill="currentColor" d="M3.5 6.2C7.6 2.4 13.6 2 18.3 4.8l1 .6-1.7 1.7-.7-.4c-3.4-1.8-7.6-1.6-10.8.6z"/><path fill="currentColor" d="M17.8 4.2 19.8 6.2 7.5 18.5l-2.8 2.8a1.4 1.4 0 0 1-2-2l2.8-2.8z" opacity=".75"/>'),
  build: svg('<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke="currentColor" stroke-width="1.4"/>'),
  mat_wood: svg('<path fill="#8d6a3c" d="M12 2 21 7v10l-9 5-9-5V7z"/><path fill="#c8a06a" d="M12 2 21 7l-9 5-9-5z"/><path fill="#0003" d="M12 12v10l9-5V7z"/><path fill="#5e4423" d="M7 9.5h2v2H7zM14 5h2v2h-2zM15 14h2v2h-2zM6 15h2v2H6z"/>'), mat_stone: svg('<path fill="#7a7a7a" d="M12 2 21 7v10l-9 5-9-5V7z"/><path fill="#a5a5a5" d="M12 2 21 7l-9 5-9-5z"/><path fill="#0003" d="M12 12v10l9-5V7z"/><path fill="#555" d="M7 9.5h2v2H7zM14 5h2v2h-2zM15 14h2v2h-2zM6 15h2v2H6z"/>'), mat_iron: svg('<path fill="#b9b1a6" d="M12 2 21 7v10l-9 5-9-5V7z"/><path fill="#e8e2da" d="M12 2 21 7l-9 5-9-5z"/><path fill="#0003" d="M12 12v10l9-5V7z"/><path fill="#d8af93" d="M7 9.5h2v2H7zM14 5h2v2h-2zM15 14h2v2h-2zM6 15h2v2H6z"/>'),
  mat_gold: svg('<path fill="#e3b22b" d="M12 2 21 7v10l-9 5-9-5V7z"/><path fill="#ffe766" d="M12 2 21 7l-9 5-9-5z"/><path fill="#0003" d="M12 12v10l9-5V7z"/><path fill="#fff7c2" d="M7 9.5h2v2H7zM14 5h2v2h-2zM15 14h2v2h-2zM6 15h2v2H6z"/>'), mat_diamond: svg('<path fill="#4fd3c6" d="M12 2 21 7v10l-9 5-9-5V7z"/><path fill="#9ff4ea" d="M12 2 21 7l-9 5-9-5z"/><path fill="#0003" d="M12 12v10l9-5V7z"/><path fill="#e8fffc" d="M7 9.5h2v2H7zM14 5h2v2h-2zM15 14h2v2h-2zM6 15h2v2H6z"/>'),
  go: svg('<rect x="2" y="5" width="20" height="14" rx="3" fill="#e5001c"/><text x="12" y="16" text-anchor="middle" font-family="Impact, Arial Narrow, sans-serif" font-weight="900" font-size="10" fill="#ffe81a">GO!</text>'),
  // Sephiroth / Kazuya (placeholders until you make real ones)
  winged: svg('<path fill="currentColor" d="M12 20c-1-4-3.5-7-8.5-9.5C6 10 8 10.5 9.5 12 8.5 9 8.8 6 10.5 3c.4 3.4 1 6 1.5 8.5.5-2.5 1.1-5.1 1.5-8.5 1.7 3 2 6 1 9 1.5-1.5 3.5-2 6-1.5-5 2.5-7.5 5.5-8.5 9.5z"/>'),
  rage: svg('<path fill="currentColor" d="M12 2.5c.8 2.6 2.7 3.6 3.2 6.4.9-1 1.1-2.1 1-3.4 2.5 2 3.8 5 3.8 8 0 4.4-3.6 8-8 8s-8-3.6-8-8c0-2.5 1-4.6 2.7-6.2 0 1.6.6 2.8 1.6 3.6C8 7.8 10 5.4 12 2.5z" opacity=".9"/><path fill="#fff" d="M9 14.5l2-1 1 1-2 1zM15 14.5l-2-1-1 1 2 1z"/>'),
  // basic actions
  S: svg('<path fill="currentColor" d="M7.5 9.2V6.8a1.6 1.6 0 0 1 3.2 0v-.9a1.6 1.6 0 0 1 3.2 0v.6a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3 .8v5.2c0 4.1-2.7 7-6.6 7h-1.3c-3 0-5.3-1.7-6.2-4.4L4.6 12a1.7 1.7 0 0 1 2.9-1.7z"/><path d="M10.7 7v3.4M13.9 6.5v3.9M17.1 7.5v3" stroke="#1b120c" stroke-width="1" opacity=".55"/>'),
  T: svg('<path fill="currentColor" d="M5.5 13.2V8.4a1.5 1.5 0 0 1 3 0v3.2h.4V5.8a1.5 1.5 0 0 1 3 0v5.8h.4V5a1.5 1.5 0 0 1 3 0v6.6h.4V7.2a1.5 1.5 0 0 1 3 0v7.4c0 4-2.8 6.9-6.6 6.9h-1c-2.6 0-4.4-1.2-5.6-3.4l-2-3.8a1.4 1.4 0 0 1 2.3-1.5z"/>'),
  U: svg('<circle cx="12" cy="12" r="9.2" fill="currentColor" opacity=".35"/><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.5 8.6a6 6 0 0 1 4-2.4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".85"/>'),
  P: svg('<circle cx="15" cy="12" r="5.5" fill="currentColor"/><circle cx="15" cy="12" r="2.4" fill="#fff" opacity=".7"/><path d="M2 9h6M3 12h5M2 15h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/>'),
  H: svg('<path d="M3 19c3-1 4-4 6-7s4-6 8-7" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2.5 2"/><path fill="currentColor" d="M15 3.5 21 3l-.5 6-2-2-3 3-1.5-1.5 3-3z"/>'),
  C: svg('<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M13.5 4 7 13h4.5L10 20l7-9h-4.5z"/>'),
  R: svg('<path fill="currentColor" opacity=".4" d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 18 11 11M11 11l7 2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
  D: svg('<path d="M3 8h9M2 12h11M3 16h9" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7"/><path fill="currentColor" d="M14 5.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12.5 12.5h4.5l3 4.5-1.6 1-2.2-3.1-1 2.6 2.3 3.5-1.7 1-3-4.6z"/>'),
  FS: svg('<path fill="currentColor" d="M12 1.5l2.7 5.5 6-1.2-3.4 5.1 4.2 4.4-6 .7L14.6 22 12 17.5 9.4 22l-.9-6-6-.7 4.2-4.4-3.4-5.1 6 1.2z"/>'),
  X: svg('<g fill="currentColor"><path d="M7 4l.9 2.1 2.2.2-1.7 1.4.5 2.2L7 8.7 5.1 9.9l.5-2.2L4 6.3l2.2-.2z"/><path d="M17 4l.9 2.1 2.2.2-1.7 1.4.5 2.2-1.9-1.2-1.9 1.2.5-2.2L14 6.3l2.2-.2z"/></g><ellipse cx="12" cy="16" rx="8" ry="3" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
};
const EFX = ICON;
// your uploaded action-type icons (public/images/icons) replace the drawn ones wherever an action type is shown
const ICON_FILE = { S: 'Strike', T: 'Grab', U: 'Shield', P: 'Projectile', H: 'Tether', C: 'Counter', R: 'Reflector' };
for (const [k, f] of Object.entries(ICON_FILE)) ICON[k] = `<img class="ico typeImg" src="/images/icons/${f}.png" alt="${f}" draggable="false">`;
// your uploaded status icons (public/images/icons) replace the drawn ones
const STATUS_FILE = { burn: 'Burn', poison: 'Poison', frozen: 'Frozen', bomb: 'Remote Bomb', c4: 'C4', dizzy: 'Dizzy', weak: 'Weakened', leaf: 'Leaf', paralyzed: 'Paralyzed', sleep: 'Sleep', flower: 'Flower', egg: 'Egg',
  slowed: 'Slowed', buried: 'Buried', inkorange: 'Ink (Orange)', inkblue: 'Ink (Blue)', artbuster: 'Buster Monado', artshield: 'Shield Monado', artspeed: 'Speed Monado', powered: 'Powered' };
for (const [k, f] of Object.entries(STATUS_FILE)) ICON[k] = `<img class="ico statusImg" src="/images/icons/${encodeURIComponent(f)}.png" alt="${f}" draggable="false">`;
// uploads named with their own file extension
const STATUS_IMG = { winged: 'wing form.png', rage: 'rage drive.png', mat_wood: 'wood.webp', mat_stone: 'stone.webp', mat_iron: 'iron.webp', mat_gold: 'gold.webp', mat_diamond: 'diamond.webp', build: 'crafting table.png', go: 'go mode.png',
  pick_wood: 'wood pickaxe.webp', pick_stone: 'stone pickaxe.webp', pick_iron: 'iron pickaxe.webp', pick_gold: 'gold pickaxe.webp', pick_diamond: 'diamond pickaxe.webp', pick_none: 'empty.png', arsene: 'arsene.webp', invincible: 'invincible.webp', invisible: 'invisible.webp', mega: 'mega-mushroom.webp', mini: 'mini-mushroom.webp', oomph: 'oomph.png', psyche: 'psyche_up.png', bounce: 'bounce.png' };
for (const [k, f] of Object.entries(STATUS_IMG)) ICON[k] = `<img class="ico statusImg" src="/images/icons/${encodeURIComponent(f)}" alt="${k}" draggable="false">`;
const bombIcon = name => name === 'C4' ? ICON.c4 : ICON.bomb;
// white versions, for when the icon sits on a block of its own color (tags, mix bar, won timeline cells)
const ICONW = Object.fromEntries(Object.entries(ICON_FILE).map(([k, f]) => [k, `<img class="ico typeImg" src="/images/icons/${encodeURIComponent(f + ' white')}.png" alt="${f}" draggable="false">`]));
const actIcon = t => `<span class="aico a-${t}">${ICON[t] || ''}</span>`;
const fxBody = e => (e.id === 'lock' ? `<span class="lockPair">${ICON[e.type] || ''}${ICON.lock}</span>` : e.glyph ? `<span class="kanji" style="color:${e.color}">${esc(e.glyph)}</span>` : `${e.img ? `<img class="stockIco" src="${e.img}" alt="">` : ICON[e.id] || '•'}${e.n !== undefined ? `<b>${esc(e.n)}</b>` : ''}`)
  + (e.t ? `<span class="fxT" title="turns left">${esc(e.t)}t</span>` : '');
const shieldBar = s => `<div class="shieldBar ${s.shield <= 2 ? 'lowSh' : ''}" title="Shield ${s.shield}/${s.maxShield}">${Array.from({ length: s.maxShield }, (_, i) => `<i class="${i < s.shield ? 'on' : ''}"></i>`).join('')}</div>`;
// the Special's live state: charge stages (Giant Punch, Charge Shot), where the Remote Bomb is, what Kirby copied
// Little Mac's KO pip: a right-pointing arrowhead traced (mirrored) from your drawing
const KO_PIP = on => `<svg class="koPip ${on ? 'on' : ''}" viewBox="-12 -12 297 494" aria-hidden="true"><path d="M49 0 L273 249 L0 470 L124 247 Z"/></svg>`;
// Little Mac's full meter: the K.O. badge (redrawn from your image) replaces the pips until he uses it or loses it
const KO_BADGE = `<svg class="koBadge" viewBox="0 0 72 32" role="img" aria-label="K.O. ready"><path d="M7 1.5h58l5.5 5.5v18L65 30.5H7L1.5 25V7z" fill="#3a1a10"/><path d="M7.6 3h56.8l4.6 4.6v16.8L64.4 29H7.6L3 24.4V7.6z" fill="#fec89a"/><path d="M8.3 4.8h55.4l3.5 3.5v15.4l-3.5 3.5H8.3l-3.5-3.5V8.3z" fill="#e5001c"/><text x="36" y="24.6" text-anchor="middle" font-family="'Barlow Condensed', 'Arial Narrow', Impact, sans-serif" font-weight="900" font-size="21" fill="#ffe81a" stroke="#b8000f" stroke-width=".6" paint-order="stroke" letter-spacing=".5">K.O.</text></svg>`;
// Steve: the pickaxe of his current material (empty hands with no tool)
const pickIcon = id => ICON['pick_' + (id || 'none')] || ICON.pickaxe;
function spPanel(sp) {
  const bits = [];
  if (sp.stages) bits.push(`<span class="spCharge ch-${esc(sp.owner || '')} ${sp.maxed ? 'max' : ''}" title="Charge stage ${sp.charge}/${sp.stages}">${Array.from({ length: sp.stages }, (_, i) => `<i class="${i < sp.charge ? 'on' : ''}"></i>`).join('')}</span>`);
  if (sp.bomb) bits.push(`<span class="spNote ${sp.bomb === 'self' ? 'bad' : ''}">${bombIcon(sp.bombName)} ${esc(sp.bombName || 'Bomb')} ${sp.bomb === 'opp' ? 'on opponent' : 'on you!'}${sp.bombLeft ? ` · goes off in ${sp.bombLeft}` : ''}</span>`);
  if (sp.waft !== null && sp.waft !== undefined) bits.push(`<span class="spCharge waft ${sp.waft >= 10 ? 'max' : ''}" title="Waft ${sp.waft}/10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < sp.waft ? 'on' : ''}"></i>`).join('')}</span>`);
  if (sp.aura) bits.push(`<span class="spNote" title="Aura: damage multiplier from HP lost">Aura ×${sp.aura.toFixed(2)}</span>`);
  if (sp.luma) bits.push(sp.luma.hp > 0 ? `<span class="spNote" title="Luma's HP">Luma <span class="lumaBar"><i style="width:${100 * sp.luma.hp / sp.luma.max}%"></i></span> ${sp.luma.hp}/${sp.luma.max}</span>` : `<span class="spNote bad">Luma back in ${sp.luma.back} turn${sp.luma.back === 1 ? '' : 's'}</span>`);
  if (sp.leaves) bits.push(`<span class="spNote leaves" title="Leaf Shield leaves">${ICON.leaf.repeat(sp.leaves)} ${sp.leaves} leaves</span>`);
  if (sp.power !== null && sp.power !== undefined) bits.push(`<span class="spCharge power ${sp.power >= sp.powerMax ? 'max' : ''}" title="Power Meter ${sp.power}/${sp.powerMax}">${sp.power >= sp.powerMax ? KO_BADGE : Array.from({ length: sp.powerMax }, (_, i) => KO_PIP(i < sp.power)).join('')}</span>`);
  // Banjo & Kazooie: a golden feather per Wonderwing use left (spent ones fade)
  if (sp.dur && sp.dur.id === 'wonderwing') bits.push(`<span class="feathers" title="Golden Feathers: ${sp.dur.left} of ${sp.dur.max} Wonderwings left">${Array.from({ length: sp.dur.max }, (_, i) => `<img class="feather ${i < sp.dur.left ? 'on' : ''}" src="/images/icons/golden%20feather.png" alt="" draggable="false">`).join('')}${sp.dur.left <= 0 ? ' <small>used up</small>' : ''}</span>`);
  else if (sp.dur) bits.push(`<span class="spCharge dur ${esc(sp.dur.id || '')}" title="${sp.dur.left} of ${sp.dur.max} uses left">${Array.from({ length: sp.dur.max }, (_, i) => `<i class="${i < sp.dur.left ? 'on' : ''}"></i>`).join('')}${sp.dur.left <= 0 ? ' <small>recharging</small>' : ''}</span>`);
  if (sp.levin) bits.push(`<span class="spNote ${sp.levin.left ? '' : 'bad'}" title="Levin Sword uses left">${sp.levin.left ? `Levin Sword ${sp.levin.left}/${sp.levin.max}` : 'Bronze Sword'}</span>`);
  if (sp.limit !== null && sp.limit !== undefined) bits.push(`<span class="spNote" title="Limit gauge">Limit <span class="limitBar ${sp.limit >= 100 ? 'full' : ''}"><i style="width:${sp.limit}%"></i></span> ${sp.limit}%</span>`);
  if (sp.ink) bits.push(`<span class="spCharge ink ${sp.ink.color}" title="Ink ${sp.ink.n}/${sp.ink.max}">${Array.from({ length: sp.ink.max }, (_, i) => `<i class="${i < sp.ink.n ? 'on' : ''}"></i>`).join('')}${sp.ink.n ? '' : ' <small>empty: -2</small>'}</span>`);
  if (sp.surge !== null && sp.surge !== undefined) bits.push(`<span class="spCharge surge" title="Counter Surge streak (+${2 * sp.surge} on the next win)">${[0, 1].map(i => `<i class="${i < sp.surge ? 'on' : ''}"></i>`).join('')} +${2 * sp.surge}</span>`);
  if (sp.mp) bits.push(`<span class="spNote mpNote" title="MP ${sp.mp.n}/${sp.mp.max}"><span class="mpBar"><i style="width:${100 * sp.mp.n / sp.mp.max}%"></i></span> ${sp.mp.n} MP</span>`);
  if (sp.belly) bits.push(`<span class="spNote ${sp.belly.n ? '' : 'bad'}" title="Belly Armor">Belly Armor <span class="bellyBar"><i style="width:${100 * sp.belly.n / sp.belly.max}%"></i></span> ${sp.belly.n}/${sp.belly.max}</span>`);
  if (sp.rebel) bits.push(`<span class="spNote ${sp.rebel.arsene ? 'arseneNote' : ''}" title="${sp.rebel.arsene ? 'Arsène: drains 25% a turn and 1% per point of damage taken' : 'Rebellion Gauge'}">${sp.rebel.arsene ? `${ICON.arsene} Arsène` : 'Rebellion'} <span class="rebelBar ${sp.rebel.arsene ? 'arsene' : ''}"><i style="width:${sp.rebel.n}%"></i></span> ${sp.rebel.n}%</span>`);
  if (sp.revenge) bits.push(`<span class="spNote">${ICON.revenge} Revenge ready (1.8x)</span>`);
  if (sp.craft) { const c = sp.craft;
    bits.push(`<span class="spNote toolNote" title="Durability ${c.dur}/${c.max}">${pickIcon(c.toolId)} ${c.tool ? `${esc(c.tool)} Pick-Axe ${c.mult}x <span class="durBar"><i style="width:${c.max ? 100 * c.dur / c.max : 0}%"></i></span> ${c.dur}/${c.max}` : `No tool: Punch ${c.mult}x`}</span>`);
    bits.push(`<span class="spNote invNote" title="Holds the 5 most recent materials">${c.inv.length ? c.inv.map(m => `<span class="matChip" title="${esc(m.name)}">${ICON['mat_' + m.id]}</span>`).join('') : '<small>No materials</small>'}${Array.from({ length: Math.max(0, 5 - c.inv.length) }, () => '<span class="matChip matEmpty"></span>').join('')}</span>`); }
  if (sp.arm) bits.push(`<span class="spNote">ARM: <b>${esc(sp.arm.name.replace(' Punch', ''))}</b>${sp.arm.dragonUp ? ` · ${ICON.powered} Powered-up Dragon (${3 - sp.arm.losses} loss${3 - sp.arm.losses === 1 ? '' : 'es'} left)` : ''}</span>`);
  if (sp.go) bits.push(`<span class="spNote goNote">${ICON.go} GO! Mode</span>`);
  if (sp.failBoost) bits.push(`<span class="spNote">${ICON.powered} Failnaught Powered Up</span>`);
  if (sp.powered) bits.push(`<span class="spNote">${ICON.powered} Powered up</span>`);
  if (sp.art) bits.push(`<span class="spNote">${ICON['art' + sp.art.name]} Monado ${sp.art.name} · ${sp.art.left}</span>`);
  if (sp.fruitSet) bits.push(`<span class="spNote">Fruit set ${sp.fruitSet}</span>`);
  if (sp.ladder) bits.push(`<span class="spNote" title="Climbs a step each turn he doesn't throw; throwing drops it back to Cherry">Fruit ${sp.ladder.i}/${sp.ladder.n}${sp.ladder.next ? ` · next: ${esc(sp.ladder.next)}` : ' · top'}</span>`);
  if (sp.pocket !== null && sp.pocket !== undefined) bits.push(`<span class="spNote">${sp.pocket ? `Pocket: ${esc(sp.pocket)}` : 'Pocket empty'}</span>`);
  if (sp.buff) bits.push(`<span class="spNote" title="Deep Breathing">+25% damage · ${sp.buff} turn${sp.buff === 1 ? '' : 's'}</span>`);
  if (sp.pikmin) bits.push(`<span class="pikmin" title="Pikmin (lead first)">${sp.pikmin.length ? sp.pikmin.map((k, n) => `<i class="pk ${k} ${n ? '' : 'lead'}" title="${k}${n ? '' : ' (lead)'}"></i>`).join('') : '<small>No Pikmin!</small>'}</span>`);
  if (sp.nana !== null && sp.nana !== undefined) bits.push(`<span class="spNote ${sp.nana ? '' : 'bad'}">${ICON[sp.nana ? 'nana' : 'nanaKO']} ${sp.nana ? 'Nana in' : 'Popo alone · half damage'}</span>`);
  if (sp.alt) bits.push(`<span class="spNote">Opponent asleep!</span>`);
  if (sp.copied) bits.push(`<span class="spNote">${sp.copyStock ? `<img class="stockIco" src="${sp.copyStock}" alt="${esc(sp.copyFrom || '')}" title="Copied from ${esc(sp.copyFrom || '')}">` : ICON.copy} Copied · ${sp.copyLeft} hit${sp.copyLeft === 1 ? '' : 's'} left</span>`);
  return `<div class="spLine a-${sp.code}">${actIcon(sp.code)}<b>${esc(sp.name)}</b><span class="kt">${esc(sp.type)}${sp.dmg ? ` · ${sp.dmg} DMG` : ''}</span>${bits.join('')}</div>`;
}
function sideHTML(s, player, mine) {
  const pct = 100 * s.hp / s.maxHp;
  const fx = s.effects.map(e => `<span class="fx ${e.debuff ? 'bad' : 'good'} fx-${e.id}${e.type ? ' a-' + e.type : ''}" data-tip="${esc(e.tip)}" tabindex="0" role="button" aria-label="${esc(e.tip)}">${fxBody(e)}</span>`).join('');
  const dizzy = s.effects.some(e => e.id === 'dizzy' && e.t);
  return `
    <div class="pname">${esc(player)}${mine ? ' (you)' : ''}</div>
    <div class="cname">${esc(s.name)}</div>
    <div class="who"><div class="pwrap ${s.effects.map(e => 'has-' + e.id).join(' ')}">${spr(s.art.img, s.art.fallback, 'portrait pimg', frame(s.art.key || s.id, s.art.v, 'battle'))}<div class="fxs">${fx}</div></div></div>
    <div class="atkTag">ATK <b>${s.atk}</b></div>
    <div class="lbl hpLbl"><span>HP</span><span class="hpnum">${s.hp} / ${s.maxHp}</span></div>
    <div class="hp"><div class="ghost" style="width:${pct}%"></div><div class="fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}" style="width:${pct}%"></div></div>
    ${s.sd ? '<div class="sdTag">SUDDEN DEATH</div>' : `
    <div class="lbl"><span>Shield</span><span class="snum">${s.shield} / ${s.maxShield}</span></div>
    ${shieldBar(s)}
    <div class="subTag">Next Shield costs <b>${s.shieldCost}</b>${s.shieldStreak ? ` (${s.shieldStreak} in a row)` : ''} · Poke chance <b>${s.poke}%</b></div>
    ${!s.recent ? '' : `<div class="recent" title="Your last 5 picks (only you can see these): a move already picked 3 times in them is stale next time">${s.recent.map(t => `<span class="aico a-${t}">${ICON[t] || ''}</span>`).join('') || '<small>No picks yet</small>'}</div>`}
    <div class="lbl"><span>Special</span></div>
    ${spPanel(s.sp)}`}
    ${kitHTML(s, mine ? 'me' : 'opp')}`;
}
function drawSides(st) { $('#meSide').innerHTML = sideHTML(st.me, st.names[st.seat], !st.spectating); $('#oppSide').innerHTML = sideHTML(st.opp, st.names[1 - st.seat], false); }
function floatNum(el, diff, slot = '') {
  if (!diff) return; const hp = el.querySelector('.hp'); if (!hp) return;
  const f = document.createElement('div'); f.className = 'floatNum ' + (diff < 0 ? 'loss' : 'gain') + (slot ? ' ' + slot : ''); f.textContent = (diff > 0 ? '+' : '−') + Math.abs(diff);
  const host = el.querySelector('.hpLbl') || hp.parentNode; host.appendChild(f); setTimeout(() => f.remove(), 1900);
}
// a turn can both hurt and heal: show both numbers, but the bar moves once (to the final HP)
function hpFloats(el, from, to) {
  const net = to.hp - from.hp, dmg = to.dmgTurn || 0;
  const heal = Math.max(to.healTurn || 0, net + Math.min(dmg, from.hp)); // also catches revives (Kakuzu's hearts)
  if (dmg > 0 && heal > 0) { floatNum(el, -dmg, 'pairL'); floatNum(el, heal, 'pairR'); }
  else floatNum(el, net);
}
function animateBars(el, from, to) {
  hpFloats(el, from, to);
  const pct = 100 * to.hp / to.maxHp, fill = el.querySelector('.hp .fill'), ghost = el.querySelector('.hp .ghost');
  fill.className = `fill ${pct <= 30 ? 'low' : pct <= 60 ? 'mid' : ''}`;
  fill.style.width = pct + '%'; ghost.style.width = pct + '%';
  if (to.hp > from.hp) el.querySelector('.hp').classList.add('heal');
  el.querySelector('.hpnum').textContent = `${to.hp} / ${to.maxHp}`;
  const sb = el.querySelector('.shieldBar');
  if (sb && to.shield != null && from.shield != null) {
    sb.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < to.shield));
    sb.classList.toggle('lowSh', to.shield <= 2);
    if (to.shield < from.shield) { sb.classList.remove('hit'); void sb.offsetWidth; sb.classList.add('hit'); }
    el.querySelector('.snum').textContent = `${to.shield} / ${to.maxShield}`;
  }
}

// ---------- center stage ----------
function cardBack(el, locked) { const b = el.querySelector('.back'); b.innerHTML = `<img class="leafImg" src="img/smash-ball.png" alt="">${locked ? '<span class="lk">READY!</span>' : ''}`; b.classList.toggle('locked', locked); }
function cardFront(el, act, art, id) {
  const f = el.querySelector('.front');
  f.className = `face front ${act.type}`;
  f.innerHTML = `${act.sp ? '<div class="sigTag">SPECIAL</div>' : ''}<div class="faceWrap">${spr(art.img, art.fallback, 'pimg', frame(art.key || id, art.v || 'base', 'face'))}</div><div class="t">${esc(act.title)}</div><div class="s">${esc(act.sub)}</div>`;
}
function resetStage(st) {
  $('#resultBanner').classList.add('hidden'); document.querySelector('.cards').classList.remove('ended');
  for (const k of ['me', 'opp']) { $(`#${k}Slot`).className = 'slot'; $(`#${k}Card`).classList.remove('flipped'); }
  cardBack($('#meCard'), !!st.waiting); cardBack($('#oppCard'), !!st.oppReady);
  $('#burst').className = ''; $('#burst').textContent = '';
}
// Hero's Command Selection: a window with this turn's 4 spells; one of them has to be picked
function commandMenu(a, st, send) {
  let d = $('#cmdDlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'cmdDlg'; d.className = 'cmdDlg'; document.body.appendChild(d); d.addEventListener('cancel', e => e.preventDefault()); }
  const mp = st.me.sp.mp ? st.me.sp.mp.n : 0;
  d.innerHTML = `<h3>${ICON.cmd} Command Selection</h3><div class="cmdMp"><span class="mpBar"><i style="width:${mp}%"></i></span> ${mp} MP</div>
    <div class="cmdGrid">${a.options.map((o, k) => `<button class="cmdOpt ${o.type} ${o.blocked ? 'blocked' : ''} ${o.stale ? 'stale' : ''}" data-k="${k}" ${o.blocked ? 'disabled' : ''}>
      <span class="btnTitle">${actIcon(o.type)}${esc(o.title)}<span class="cmdCost">${esc(o.mp)} MP</span></span><small>${o.blocked ? `<span class="lockSmall">${ICON.lock}</span>${esc(o.blocked)}` : esc(o.sub)}</small><span class="cmdText">${termText(o.text)}</span></button>`).join('')}</div>
    <div class="cmdHint">Pick one of the four.</div>`;
  d.querySelectorAll('.cmdOpt').forEach(b => b.onclick = () => { const o = a.options[+b.dataset.k]; if (o.blocked) return; d.close(); send(o); });
  d.showModal();
}
function callout(a) {
  const c = document.createElement('div'); c.className = 'callout ' + a.side; c.textContent = a.text;
  $(a.side === 'me' ? '#meSide' : '#oppSide').appendChild(c); setTimeout(() => c.remove(), 2600);
}
function burst(txt, cls = '') { const b = $('#burst'); b.textContent = txt; b.className = ''; void b.offsetWidth; b.className = 'go ' + cls; }

// ---------- controls & log ----------
function drawControls(st) {
  $('#turn').textContent = st.over ? 'GAME!' : st.sd ? `SUDDEN DEATH · TURN ${st.turn}` : `TURN ${st.turn}`;
  const acts = st.over ? [] : st.actions;
  if (!st.canDetonate && !st.canPlant) detOn = false;
  if (!st.canSwap) swapOn = false;
  if (!st.arts || !st.arts.some(a => a.name === artOn && a.ready)) artOn = null;
  $('#actions').innerHTML = acts.map((a, i) => `<button class="${a.icon || a.type} ${a.kind} ${a.blocked ? 'blocked' : ''} ${a.stale ? 'stale' : ''}" data-i="${i}" ${st.waiting || a.blocked ? 'disabled' : ''}>
      <span class="btnTitle">${actIcon(a.icon || a.type)}${esc(a.title)}</span><small>${a.blocked ? `<span class="lockSmall">${ICON.lock}</span>` + esc(a.blocked) : esc(a.sub)}</small></button>`).join('')
    + (st.canDetonate ? `<button class="detBtn ${detOn ? 'on' : ''}" id="detBtn" ${st.waiting ? 'disabled' : ''}><span class="btnTitle">${bombIcon(st.bombName)}Detonate ${detOn ? 'ON' : 'OFF'}</span><small>Blows up the ${esc(st.bombName)} after this exchange</small></button>`
      : st.canPlant ? `<button class="detBtn ${detOn ? 'on' : ''}" id="detBtn" ${st.waiting ? 'disabled' : ''}><span class="btnTitle">${bombIcon(st.bombName)}Plant ${esc(st.bombName)} ${detOn ? 'ON' : 'OFF'}</span><small>Bonus action: sticks it on the opponent with your pick</small></button>` : '')
    + (st.arts ? st.arts.map(a => `<button class="detBtn artBtn art-${a.name} ${artOn === a.name ? 'on' : ''}" data-art="${a.name}" ${st.waiting || !a.ready ? 'disabled' : ''}><span class="btnTitle">${ICON['art' + a.name]}${a.name.charAt(0).toUpperCase() + a.name.slice(1)}${a.active ? ' (active)' : ''}</span><small>${a.ready ? (artOn === a.name ? 'Picked: goes with your action' : 'Monado Art') : `Cooldown: ${a.cd} turn${a.cd === 1 ? '' : 's'}`}</small></button>`).join('') : '')
    + (st.me.sp.craft && !st.over ? `<button class="detBtn craftBtn" id="mineBtn" ${!st.craft || !st.me.sp.craft.mineLeft ? 'disabled' : ''}><span class="btnTitle">${pickIcon(st.me.sp.craft.toolId)}Mine</span><small>${st.me.sp.craft.mineLeft} left this turn${st.me.sp.craft.tool ? '' : ' (bare hands: 5 max)'} · tap to dig</small></button>`
      + `<button class="detBtn craftBtn" id="buildBtn" ${!st.craft || !st.me.sp.craft.inv.length ? 'disabled' : ''}><span class="btnTitle">${ICON.build}Build${st.me.sp.craft.best ? ` ${esc(st.me.sp.craft.best)}` : ''}</span><small>${st.me.sp.craft.best ? `Uses 1 ${esc(st.me.sp.craft.best)}` : 'Mine something first'}</small></button>`
      + (minedLog.turn === st.turn && minedLog.lines.length ? `<div class="mineLog">${minedLog.lines.map(l => `<div>${l}</div>`).join('')}</div>` : '') : '')
    + (st.canSwap ? `<button class="detBtn swapBtn ${swapOn ? 'on' : ''}" id="swapBtn" ${st.waiting ? 'disabled' : ''}><span class="btnTitle">${esc(st.swapLabel || 'Switch')} → ${esc(st.nextForm)} ${swapOn ? 'ON' : 'OFF'}</span><small>Happens after this turn, with your pick</small></button>` : '');
  const db = $('#detBtn'); if (db) db.onclick = () => { detOn = !detOn; drawControls(st); };
  const sb2 = $('#swapBtn'); if (sb2) sb2.onclick = () => { swapOn = !swapOn; drawControls(st); };
  const mb = $('#mineBtn'); if (mb) mb.onclick = () => socket.emit('craft', 'mine');
  const bb = $('#buildBtn'); if (bb) bb.onclick = () => socket.emit('craft', 'build');
  document.querySelectorAll('#actions .artBtn').forEach(b => b.onclick = () => { artOn = artOn === b.dataset.art ? null : b.dataset.art; drawControls(st); });
  const send = a => {
    socket.emit('act', { kind: a.kind, type: a.type, v: a.v || 0, det: detOn && st.canDetonate, plant: detOn && st.canPlant, swap: swapOn && st.canSwap, art: artOn, turn: st.turn }); detOn = false; swapOn = false; artOn = null;
    document.querySelectorAll('#actions button').forEach(x => (x.disabled = true));
    cardBack($('#meCard'), true);
  };
  document.querySelectorAll('#actions button[data-i]').forEach(b => b.onclick = () => {
    const a = acts[+b.dataset.i]; if (a.blocked) return;
    if (a.kind === 'menu') return commandMenu(a, st, send);
    socket.emit('act', { kind: a.kind, type: a.type, v: a.v || 0, det: detOn && st.canDetonate, plant: detOn && st.canPlant, swap: swapOn && st.canSwap, art: artOn, turn: st.turn }); detOn = false; swapOn = false; artOn = null;
    document.querySelectorAll('#actions button').forEach(x => (x.disabled = true));
    cardBack($('#meCard'), true);
  });
  const spec = !!st.spectating;
  if (st.waiting || st.over) { const cd = $('#cmdDlg'); if (cd && cd.open) cd.close(); }
  $('#actions').classList.toggle('hidden', spec);
  if (spec) $('#status').innerHTML = `<span class="specBadge">Spectating</span>` + esc(st.over ? (st.winner === -1 ? 'No contest.' : `${st.names[st.winner]} wins!`)
    : `${st.names[0]} vs ${st.names[1]}` + (st.waiting && st.oppReady ? '' : st.waiting ? ` · ${st.names[0]} locked in` : st.oppReady ? ` · ${st.names[1]} locked in` : ''));
  else $('#status').textContent = st.over ? (st.winner === -1 ? 'No contest.' : st.winner === st.seat ? 'Victory!' : 'Defeat.')
    : st.away && st.away[1 - st.seat] ? `${st.names[1 - st.seat]} disconnected — holding their spot for a few minutes…`
    : st.waiting ? 'Locked in — waiting for your opponent…' : st.invisible ? 'Invisible! Whatever you pick, your action is random (Strike, Grab or Shield).' : st.oppReady ? 'Your opponent has locked in.' : 'Choose your action.';
  $('#after').classList.toggle('hidden', !st.over);
  $('#leaveBtn').classList.toggle('hidden', !!st.over && !spec);
  $('#leaveBtn').textContent = spec || !st.cpu ? '⟵ Leave room' : '⟵ Leave match';
  for (const id of ['#rematchBtn', '#newBtn']) $(id).classList.toggle('hidden', spec);
  $('#lobbyBtn').classList.toggle('hidden', spec || !!st.cpu);
  $('#homeBtn').textContent = st.cpu ? 'Leave' : 'Leave room';
  $('#homeBtn').classList.toggle('hidden', spec);
  const rb = $('#resultBanner'); rb.classList.toggle('hidden', !st.over);
  document.querySelector('.cards').classList.toggle('ended', !!st.over);
  if (st.over) {
    const n = i => { const f = i === st.seat ? st.me : st.opp; return st.me.name === st.opp.name ? `${st.names[i]}'s ${f.name}` : f.name; };
    rb.className = st.winner === -1 ? 'draw' : st.winner === st.seat || spec ? 'mine' : 'theirs';
    rb.querySelector('.rbTop').textContent = 'GAME!';
    rb.querySelector('.rbWho').textContent = st.winner === -1 ? 'No contest' : `${n(st.winner)} wins!`;
    requestAnimationFrame(() => fitResult(rb));
  }
  $('#rematchBtn').textContent = st.rematch && st.rematch[st.seat] ? 'Waiting for rematch…' : 'Rematch';
}
const SKILL_LINE = / uses [^:]+\(/;
const HL = /wins the exchange|CLASH|GAME!|TIE!|SUDDEN DEATH|SHIELD BREAK|blocks /;
function drawLog(st, upTo) {
  const entries = st.log.filter(e => e.turn <= upTo);
  if (entries.length === logTurnsShown) return;
  const fresh = entries.length > logTurnsShown;
  $('#log').innerHTML = entries.slice().reverse().map((e, idx) => `<div class="lturn ${idx === 0 && fresh ? 'new' : ''}"><h4>${e.turn ? `TURN ${e.turn}` : 'GO!'}</h4>
    ${e.lines.map(l => `<div class="${l.startsWith('★ ') ? 'ann' : SKILL_LINE.test(l) ? 'skl-line' : HL.test(l) ? 'hl' : ''}">${esc(l)}</div>`).join('')}</div>`).join('');
  logTurnsShown = entries.length;
}

// ---------- turn reveal ----------
async function playReveal(st) {
  animating = true;
  const rv = st.reveal, prev = shown || st;
  const meB = { ...prev.me, hp: rv.before.hp[0], shield: rv.before.shield[0], art: rv.before.art[0], sd: prev.sd !== undefined ? !!prev.sd : st.me.sd };
  const oppB = { ...prev.opp, hp: rv.before.hp[1], shield: rv.before.shield[1], art: rv.before.art[1], sd: prev.sd !== undefined ? !!prev.sd : st.opp.sd };
  drawSides({ ...st, me: meB, opp: oppB });
  $('#turn').textContent = `TURN ${rv.turn}`;
  $('#actions').innerHTML = ''; $('#after').classList.add('hidden');
  $('#status').textContent = 'Reveal!';
  resetStage({ waiting: true, oppReady: true });
  cardFront($('#meCard'), rv.acts[0], rv.before.art[0], prev.me.id); cardFront($('#oppCard'), rv.acts[1], rv.before.art[1], prev.opp.id);
  await wait(350);
  $('#meCard').classList.add('flipped'); $('#oppCard').classList.add('flipped');
  await wait(750);
  if (rv.winner !== -1 && (rv.kind === 'win' || rv.kind === 'parry' || rv.kind === 'poke')) {
    const w = rv.winner === 'me' ? '#meSlot' : '#oppSlot', l = rv.winner === 'me' ? '#oppSlot' : '#meSlot';
    $(w).classList.add('win'); $(l).classList.add('lose');
    const wa = rv.acts[rv.winner === 'me' ? 0 : 1], la = rv.acts[rv.winner === 'me' ? 1 : 0];
    burst(rv.kind === 'parry' ? 'PARRY!' : rv.kind === 'poke' ? 'SHIELD POKE!' : la.type === 'X' ? 'PUNISH!' : wa.type === 'U' ? 'SHIELDED!' : wa.type === 'C' ? 'COUNTER!' : wa.type === 'R' ? 'REFLECTED!'
      : (wa.type === 'T' || wa.type === 'H') && ['U', 'C', 'R'].includes(la.type) ? 'GRABBED!' : 'HIT!', rv.kind === 'parry' || rv.kind === 'poke' ? 'st' : '');
  } else if (rv.kind === 'clash') { $('#meSlot').classList.add('clash'); $('#oppSlot').classList.add('clash'); burst('CLASH!'); }
  else if (rv.kind === 'block') burst('BLOCKED');
  else if (rv.kind === 'eat') burst('GULP!', 'st');
  else if (rv.kind === 'whiff') burst('WHIFF');
  await wait(1100);
  for (const a of rv.announce || []) { callout(a); await wait(1300); }
  animateBars($('#meSide'), meB, st.me); animateBars($('#oppSide'), oppB, st.opp);
  await wait(1400);
  drawLog(st, rv.turn); await wait(300);
  if (rv.tie) { await tieSequence(); }
  shown = st; animating = false;
  const next = queued; queued = null;
  if (next && next !== st) render(next); else settle(st);
}
function settle(st) {
  lastStats = st.over && st.stats ? st : null;
  $('#statsBtn').classList.toggle('hidden', !lastStats);
  drawSides(st);
  if (!st.over) resetStage(st);
  drawControls(st);
  drawLog(st, Infinity);
}
function render(st) {
  show('battle');
  if (animating) { queued = st; return; }
  if (!shown && !lastAnimTurn && st.reveal) lastAnimTurn = st.reveal.turn;
  if (st.reveal && st.reveal.turn > lastAnimTurn) { lastAnimTurn = st.reveal.turn; playReveal(st); return; }
  shown = st; settle(st);
  if (!hajime && st.turn === 1 && !st.reveal) { hajime = true; burst('GO!', 'st'); }
}
socket.on('state', st => { lastState = st; if (!st.reveal && lastAnimTurn) resetBattle(); render(st); });

// TIE! then SUDDEN DEATH, shown between the reveal and the next turn
async function tieSequence() {
  const rb = $('#resultBanner');
  rb.className = 'tie'; rb.querySelector('.rbTop').textContent = 'TIE!'; rb.querySelector('.rbWho').textContent = 'Both fighters are down';
  requestAnimationFrame(() => fitResult(rb)); await wait(1700);
  rb.className = 'sd'; rb.querySelector('.rbTop').textContent = 'SUDDEN DEATH'; rb.querySelector('.rbWho').textContent = '1 HP · Strike, Grab or Shield';
  requestAnimationFrame(() => fitResult(rb)); await wait(2000);
  rb.className = 'hidden';
}
// ---------- battle report ----------
function renderStats(st) {
  const S = st.stats, me = st.seat, op = 1 - me, P = S.players, sides = [st.me, st.opp], idx = [me, op], names = [st.names[me], st.names[op]];
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0) + '%';
  const exch = p => p.wins + p.losses + p.clashes + p.whiffs;
  const rows = [
    ['Hit damage dealt', p => p.dealt], ['Damage taken', p => p.hitTaken + p.otherTaken, null, true], ['HP healed', p => p.healed],
    ['Biggest hit', p => p.biggest, p => p.biggest ? `${p.biggestWith}, turn ${p.biggestTurn}` : ''],
    ['Exchanges won', p => p.wins, p => `${pct(p.wins, exch(p))} of turns`], ['Longest win streak', p => p.bestStreak],
    ['Specials', p => p.spUses, p => p.spUses ? `${p.spWins} won (${pct(p.spWins, p.spUses)})` : ''],
    ['Parries', p => p.parries], ['Shield Pokes', p => p.pokes], ['Shield meter spent', p => p.shieldSpent],
    ['Shield breaks suffered', p => p.breaks, null, true],
  ];
  const statRows = rows.map(([label, f, sub, lowGood]) => {
    const a = f(P[me]), b = f(P[op]), m = Math.max(a, b, 1);
    const leads = (v, o) => lowGood ? v < o : v >= o && v > 0;
    const cell = (v, p, side) => `<div class="sv ${side}"><div class="sbar ${leads(v, side === 'l' ? b : a) ? 'lead' : ''}" style="width:${100 * v / m}%"></div><b>${v}</b>${sub && sub(p) ? `<small>${esc(sub(p))}</small>` : ''}</div>`;
    return `<div class="srow">${cell(a, P[me], 'l')}<div class="slabel">${label}</div>${cell(b, P[op], 'r')}</div>`;
  }).join('');
  // action mix and timeline come from the turn-by-turn picks (each with its real type: Tether Grabs, typed Specials)
  const TL = S.timeline.filter(t => t.acts);
  const MIXK = ['S', 'P', 'T', 'H', 'U', 'C', 'R', 'X'];
  const mix = k => { const c = {}; TL.forEach(t => { const y = t.acts[k].t; c[y] = (c[y] || 0) + 1; }); const tot = TL.length || 1;
    const seg = y => c[y] ? `<div class="mseg ${y}" style="flex:${c[y]}" title="${TYPE[y]}: ${c[y]}">${100 * c[y] / tot >= 5 && ICONW[y] ? ICONW[y] : ''}</div>` : '';
    return `<div class="mix">${MIXK.map(seg).join('')}</div><div class="mixLegend">${MIXK.filter(y => c[y]).map(y => `${TYPE[y]} ${c[y]}`).join(' · ')}</div>`; };
  const tlRow = (k, n) => `<div class="tlRow"><div class="tlName">${esc(n)}</div><div class="tlCells">${TL.map(t => {
    const a = t.acts[k], res = t.win === k ? 'w' : t.win === -1 || t.win === undefined ? 'd' : 'l';
    return `<span class="tlCell ${res} ${a.sp ? 'sp' : ''} a-${a.t}" title="Turn ${t.turn}: ${esc(a.title)}${res === 'w' ? ' (won)' : res === 'l' ? ' (lost)' : ''}">${ICON[a.t] || '·'}${a.det ? `<i class="tlDet">${bombIcon(a.bomb)}</i>` : ''}</span>`; }).join('')}</div></div>`;
  const timeline = TL.length ? `<h3 class="sh">Action timeline</h3><div class="tlWrap"><div class="tlRow tlTurns"><div class="tlName"></div><div class="tlCells">${TL.map(t => `<span class="tlCell num">${t.turn}</span>`).join('')}</div></div>${tlRow(idx[0], names[0])}${tlRow(idx[1], names[1])}</div>
    <div class="small tlKey">Bright = won the exchange · dim = lost · plain = clash/whiff · gold ring = Special</div>` : '';
  const T = S.timeline, W = 640, H = 200, pad = 30, maxHp = Math.max(sides[0].maxHp, sides[1].maxHp);
  const x = i => pad + (W - pad - 10) * i / Math.max(1, T.length - 1), y = v => 10 + (H - 40) * (1 - v / maxHp);
  const line = (k, cls) => `<polyline class="${cls}" points="${T.map((t, i) => `${x(i)},${y(t.hp[k])}`).join(' ')}"/>`;
  const grid = [0, .25, .5, .75, 1].map(f => Math.round(f * maxHp)).map(v => `<line x1="${pad}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="2" y="${y(v) + 4}" class="gt">${v}</text>`).join('');
  const ticks = T.filter((_, i) => i % Math.ceil(T.length / 10) === 0).map(t => `<text x="${x(t.turn)}" y="${H - 8}" class="gt" text-anchor="middle">${t.turn}</text>`).join('');
  const mech = (p, s, n) => { const u = Object.entries(p.unique || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const flow = '';
    return `<div class="mech"><div class="mechHead">${face(s.art && s.art.key || s.id)}<div><div class="pname">${esc(n)}</div><b>${esc(s.name)}</b></div></div>${flow}${u.length ? u.map(([k, v]) => `<div class="mrow"><span>${esc(k)}</span><b>${v}</b></div>`).join('') : '<div class="small">No other special mechanics came into play.</div>'}</div>`; };
  $('#statsBody').innerHTML = `
    <div class="shead ${st.winner === me ? 'win' : st.winner === -1 ? '' : 'lose'}"><h2>${st.winner === -1 ? 'No contest' : st.winner === me ? 'Victory!' : 'Defeat'}</h2><span>${S.turns} turns</span></div>
    <div class="sfighters">${[0, 1].map(i => `<div class="sf ${i ? 'r' : ''} ${st.winner === idx[i] ? 'won' : ''}">${face(sides[i].art && sides[i].art.key || sides[i].id)}<div><div class="pname">${esc(names[i])}</div><b>${esc(sides[i].name)}</b><div class="small">${sides[i].hp} / ${sides[i].maxHp} HP left</div></div></div>`).join('<div class="svs">VS</div>')}</div>
    <div class="stable">${statRows}</div>
    <h3 class="sh">HP over time</h3>
    <svg class="hpchart" viewBox="0 0 ${W} ${H}">${grid}${ticks}${line(me, 'l1')}${line(op, 'l2')}</svg>
    <div class="legend"><span class="k1"></span>${esc(names[0])} (${esc(sides[0].name)}) <span class="k2"></span>${esc(names[1])} (${esc(sides[1].name)})</div>
    <h3 class="sh">Fighter mechanics</h3><div class="mechs">${[0, 1].map(i => mech(P[idx[i]], sides[i], names[i])).join('')}</div>
    <h3 class="sh">Action mix</h3><div class="mixes"><div><div class="small">${esc(names[0])}</div>${mix(me)}</div><div><div class="small">${esc(names[1])}</div>${mix(op)}</div></div>
    ${timeline}`;
}

// status tooltips: hover on desktop, tap on touch screens
(() => {
  const pop = document.createElement('div'); pop.className = 'tipPop'; pop.hidden = true; document.body.appendChild(pop);
  let cur = null, timer = 0;
  const show = el => { cur = el; pop.textContent = el.dataset.tip; pop.hidden = false;
    const r = el.getBoundingClientRect(), w = Math.min(260, innerWidth - 16); pop.style.maxWidth = w + 'px';
    const pr = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - pr.width - 8, r.left + r.width / 2 - pr.width / 2)) + 'px';
    pop.style.top = (r.top - pr.height - 8 >= 4 ? r.top - pr.height - 8 : r.bottom + 8) + scrollY + 'px';
    clearTimeout(timer); timer = setTimeout(hide, 4000); };
  const hide = () => { pop.hidden = true; cur = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el) show(el); });
  document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('[data-tip]'); if (el) { e.stopPropagation(); if (cur === el && !pop.hidden && matchMedia('(hover: none)').matches) hide(); else show(el); } else hide(); }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.tip) { e.preventDefault(); show(e.target); } if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true });
})();

// desktop: the action buttons (and after-match buttons) live in the middle column, between the two fighters,
// so the fighter panels keep their size when the buttons disappear during the reveal
(() => {
  const mq = matchMedia('(min-width: 1000px) and (min-height: 560px)');
  const place = () => {
    const stage = document.querySelector('#battle .stage'), arena = document.querySelector('#battle .arena');
    const acts = $('#actions'), after = $('#after'); if (!stage || !arena || !acts || !after) return;
    if (mq.matches) { stage.append(acts, after); }
    else { arena.after(acts); acts.after(after); }
  };
  place(); mq.addEventListener('change', place);
})();

// keep each result-banner line on one line inside the middle column, shrinking the font if needed
function fitLine(el, maxW, minPx) {
  el.style.fontSize = ''; const base = parseFloat(getComputedStyle(el).fontSize);
  const r = document.createRange(), cs = getComputedStyle(el);
  const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
  const textW = () => { r.selectNodeContents(el); return r.getBoundingClientRect().width + pad; };
  for (let px = base; px > minPx && textW() > maxW; px -= 1) el.style.fontSize = px + 'px';
}
function fitResult(rb) {
  const box = rb.parentElement.getBoundingClientRect(); const maxW = Math.max(120, box.width - 12);
  fitLine(rb.querySelector('.rbTop'), maxW, 18); fitLine(rb.querySelector('.rbWho'), maxW, 10);
}
// post-game buttons: shrink the text a little if the row would overflow
function fitAfter() {
  const row = $('#after'); if (!row || row.classList.contains('hidden')) return;
  const btns = [...row.querySelectorAll('button')].filter(b => b.offsetParent); btns.forEach(b => (b.style.fontSize = ''));
  let px = parseFloat(getComputedStyle(btns[0] || row).fontSize);
  while (px > 10 && btns.some(b => b.scrollWidth > b.clientWidth + 1)) { px -= .5; btns.forEach(b => (b.style.fontSize = px + 'px')); }
}
new MutationObserver(() => requestAnimationFrame(fitAfter)).observe(document.getElementById('after'), { attributes: true, attributeFilter: ['class'], subtree: true });
addEventListener('resize', () => requestAnimationFrame(fitAfter));
