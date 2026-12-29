// Test page only: everything is saved under its own names, starting from a copy of your real save, so nothing here changes the real game
(() => {
  'use strict';
  try {
    const L = window.localStorage, P = Storage.prototype, G = P.getItem, W = P.setItem, D = P.removeItem, X = 'test120:';
    for (const k of Object.keys(L)) if (k.startsWith('looktest:')) D.call(L, k); // left over from the test page for 1.1.0
    if (G.call(L, X + 'vs') == null && G.call(L, X + 'new') == null && G.call(L, 'vs') != null) W.call(L, X + 'vs', G.call(L, 'vs'));
    // the first Jump is free now and the second costs 3: what an earlier test save paid for them comes back, once (a copy of the real save gets it from the game itself)
    if (G.call(L, X + 'jump') == null) { W.call(L, X + 'jump', '1'); try { const s = JSON.parse(G.call(L, X + 'vs') || 'null'), n = s && s.cm === 2 && s.sk ? [0, 3, 14][s.sk.d2 | 0] || 0 : 0; if (n) { s.sp = (s.sp | 0) + n; W.call(L, X + 'vs', JSON.stringify(s)); } } catch (_) {} }
    P.getItem = function (k) { return G.call(this, this === L ? X + k : k); };
    P.setItem = function (k, v) { return W.call(this, this === L ? X + k : k, v); };
    P.removeItem = function (k) { return D.call(this, this === L ? X + k : k); };
    // for the panel: a brand-new player, or a fresh copy of the real save
    window.__testSave = (fresh) => { P.setItem = () => {}; /* the running game must not save over it */ for (const k of Object.keys(L)) if (k.startsWith(X)) D.call(L, k); if (fresh) W.call(L, X + 'new', '1'); location.reload(); };
  } catch (_) {}
  window.__lookTest = 1; // (the What's new window and the login reward come here as in the real game)
  try { if (sessionStorage.getItem('looktest-speed')) window.__noAA = 1; } catch (_) {} // second part of the speed test: no edge smoothing
})();
