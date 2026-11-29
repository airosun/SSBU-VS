// Action-type icons (one per type, drawn on a 24x24 grid in currentColor) shared by buttons, cards and tags.
(function () {
  const P = {
    // fist with an impact tick
    A: '<rect x="5" y="10" width="13" height="9.5" rx="3.6"/><circle cx="7.6" cy="9.6" r="2.2"/><circle cx="11" cy="8.8" r="2.3"/><circle cx="14.4" cy="9.2" r="2.2"/><path d="M17.4 11.2c1.7.2 2.9 1.4 3 3.2l.1 1.4-3.1.1z"/><path d="M19 3.2l1.3 2.4M21.6 6.2l-2.5.6M16.2 2.4l.4 2.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
    S: '<path d="M12 2l8 3v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5z"/><path d="M12 5.4l4.9 1.8v3.9c0 3.3-2 5.9-4.9 7.2z" fill="#fff" opacity=".28"/>',
    // open hand
    G: '<rect x="6.5" y="11" width="11.5" height="9" rx="3.6"/><rect x="6.6" y="5.6" width="2.5" height="9" rx="1.25"/><rect x="9.6" y="3.4" width="2.5" height="10" rx="1.25"/><rect x="12.6" y="3.9" width="2.5" height="9.5" rx="1.25"/><rect x="15.6" y="6" width="2.4" height="8.5" rx="1.2"/><path d="M6.8 14.6L3.2 11.8a1.3 1.3 0 0 1 1.7-2l3.3 2.4z"/>',
    // orb with speed streaks
    P: '<circle cx="16" cy="8" r="5.2"/><circle cx="14.4" cy="6.4" r="1.5" fill="#fff" opacity=".4"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M10 12.5L3.5 19M8.5 9l-5 0M12.5 16.5l-3.2 3.6"/></g>',
    // three-pronged claw over a grip
    CG: '<g stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M4.8 3c0 6.2 2.4 10 7.2 12.4"/><path d="M12 2.5v13"/><path d="M19.2 3c0 6.2-2.4 10-7.2 12.4"/></g><circle cx="12" cy="18.6" r="3.4"/>',
    // turn-back arrow
    C: '<path d="M20.4 12a8.4 8.4 0 1 1-3-6.4" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="M14.3 2.8l6.6 1.6-3.7 5.8z"/>',
    // mirror
    R: '<path d="M12 1.8l7.4 10.2L12 22.2 4.6 12z"/><path d="M12 5.2l4 6.8-4 6.9" fill="#fff" opacity=".3"/><path d="M8.5 11.6l2.6-3.7" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
    // power-up
    B: '<path d="M12 2.6l7.4 8.2h-4.5v4.2H9.1v-4.2H4.6z"/><rect x="8.4" y="16.4" width="7.2" height="2.4" rx="1.1"/><rect x="9.6" y="20" width="4.8" height="1.9" rx=".9"/>',
    N: '<path d="M12 12m-1.4 0a1.4 1.4 0 1 0 2.8 0a3.4 3.4 0 1 0-6.8 0a5.4 5.4 0 1 0 10.8 0a7.4 7.4 0 1 0-14.8 0" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    FS: '<path d="M12 1.6l2.6 6.3 6.8.6-5.2 4.4 1.6 6.6-5.8-3.6-5.8 3.6 1.6-6.6-5.2-4.4 6.8-.6z"/>',
    // random roll (Hero's Command Selection)
    '?': '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><g fill="#fff" fill-opacity=".85"><circle cx="8.3" cy="8.3" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="15.7" cy="15.7" r="1.5"/><circle cx="15.7" cy="8.3" r="1.5"/><circle cx="8.3" cy="15.7" r="1.5"/></g>',
  };
  const NAMES = { A: 'Attack', S: 'Shield', G: 'Grab', P: 'Projectile', CG: 'Command Grab', C: 'Counter', R: 'Reflector', B: 'Buff', N: 'Stunned', FS: 'Final Smash', '?': 'Random command' };
  const icon = (t, size = 20) => P[t] ? `<svg class="aico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${P[t]}</svg>` : '';
  window.ACT = { icon, NAMES, has: t => !!P[t] };
})();
