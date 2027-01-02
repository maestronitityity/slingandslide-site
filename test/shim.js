// Test page only: everything is saved under its own names, starting from a copy of your real save, so nothing here changes the real game
(() => {
  'use strict';
  try {
    const L = window.localStorage, P = Storage.prototype, G = P.getItem, W = P.setItem, D = P.removeItem, X = 'test121:';
    for (const k of Object.keys(L)) if (/^(looktest|test120):/.test(k)) D.call(L, k); // left over from the test pages before
    if (G.call(L, X + 'vs') == null && G.call(L, X + 'new') == null && G.call(L, 'vs') != null) W.call(L, X + 'vs', G.call(L, 'vs'));
    P.getItem = function (k) { return G.call(this, this === L ? X + k : k); };
    P.setItem = function (k, v) { return W.call(this, this === L ? X + k : k, v); };
    P.removeItem = function (k) { return D.call(this, this === L ? X + k : k); };
    // the hills (panel.js): as in the game, unless you chose something else here
    { let q = {}; try { q = JSON.parse(G.call(L, X + 'hills') || '{}') || {}; } catch (_) {} window.__hills = q.on === 0 ? 0 : +q.k || undefined; }
    // for the panel: a brand-new player, or a fresh copy of the real save
    window.__testSave = (fresh) => { P.setItem = () => {}; /* the running game must not save over it */ for (const k of Object.keys(L)) if (k.startsWith(X) && k !== X + 'hills') D.call(L, k); if (fresh) W.call(L, X + 'new', '1'); location.reload(); };
  } catch (_) {}
  // the login reward asks the server what day it is; here this page answers itself, so it works the same and nothing leaves it
  try { window.__tm = +localStorage.getItem('tm') || 0; } catch (_) { window.__tm = 0; } // how far the panel has moved this page into the future (the monthly pass)
  { const F = window.fetch; window.fetch = function (u) { return /\/time$/.test(String(u)) ? Promise.resolve(new Response(JSON.stringify({ t: Date.now() + (window.__tm || 0) }))) : F.apply(this, arguments); }; }
  window.__lookTest = 1; // (the What's new window and the login reward come here as in the real game)
  try { if (sessionStorage.getItem('looktest-speed')) window.__noAA = 1; } catch (_) {} // second part of the speed test: no edge smoothing
})();
