// Glossary terms in kit text: [[Term]] or [[Term|shown words]] become highlighted words with a dashed underline.
// Hover, focus or tap one to see its definition; the full alphabetized list is on /glossary.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const idx = {};
  window.GLOSSARY = fetch('/api/glossary').then(r => r.json()).then(list => { for (const x of list) for (const k of [x.term, ...(x.aliases || [])]) idx[k.toLowerCase()] = x; return list; }).catch(() => []);
  window.termText = s => esc(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, shown) => `<span class="term" tabindex="0" role="button" data-term="${t}">${shown || t}</span>`);
  window.termSlug = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
  let tip = null, cur = null, pinned = false;
  function show(el, pin) {
    const x = idx[(el.dataset.term || '').toLowerCase()]; if (!x) return;
    if (!tip) { tip = document.createElement('div'); tip.id = 'termTip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const host = el.closest('dialog[open]') || document.body; if (tip.parentNode !== host) host.appendChild(tip);   // a modal window sits above the page, so the tip goes inside it
    tip.innerHTML = `<div class="ttHead"><b>${esc(x.term)}</b><span class="ttKind">${esc(x.kind)}</span></div><div>${esc(x.def)}</div><a class="ttMore" href="/glossary#${termSlug(x.term)}">Glossary</a>`;
    tip.style.display = 'block'; cur = el; pinned = !!pin;
    const r = el.getBoundingClientRect(), w = Math.min(300, innerWidth - 16); tip.style.width = w + 'px';
    const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), h = tip.offsetHeight;
    const below = r.bottom + 8 + h < innerHeight || r.top - 8 - h < 0;
    tip.style.left = left + 'px'; tip.style.top = (below ? r.bottom + 8 : r.top - 8 - h) + 'px';
  }
  function hide() { if (tip) tip.style.display = 'none'; cur = null; pinned = false; }
  const termOf = e => e.target.closest && e.target.closest('.term');
  document.addEventListener('mouseover', e => { const t = termOf(e); if (t && !pinned) show(t); });
  document.addEventListener('mouseout', e => { const t = termOf(e); if (t && t === cur && !pinned && !(e.relatedTarget && tip && tip.contains(e.relatedTarget))) hide(); });
  document.addEventListener('focusin', e => { const t = termOf(e); if (t) show(t); });
  // a tap or click pins the definition (and doesn't press the button the word sits in)
  document.addEventListener('click', e => {
    const t = termOf(e);
    if (t) { e.preventDefault(); e.stopPropagation(); if (cur === t && pinned) hide(); else show(t, true); return; }
    if (tip && !tip.contains(e.target)) hide();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); else if ((e.key === 'Enter' || e.key === ' ') && termOf(e)) { e.preventDefault(); show(termOf(e), true); } });
  addEventListener('scroll', () => { if (cur && !pinned) hide(); }, true);
})();
