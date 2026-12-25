// Test page only: everything is saved under its own names, starting from a copy of your real save, so nothing here changes the real game
(() => {
  'use strict';
  try {
    const L = window.localStorage, P = Storage.prototype, G = P.getItem, W = P.setItem, D = P.removeItem, X = 'looktest:';
    if (G.call(L, X + 'vs') == null && G.call(L, 'vs') != null) W.call(L, X + 'vs', G.call(L, 'vs'));
    W.call(L, X + 'ss_a2hs', '1'); // no "add to Home Screen" tip on a test page
    P.getItem = function (k) { return G.call(this, this === L ? X + k : k); };
    P.setItem = function (k, v) { return W.call(this, this === L ? X + k : k, v); };
    P.removeItem = function (k) { return D.call(this, this === L ? X + k : k); };
  } catch (_) {}
  window.__look = 1; window.__noDaily = 1; window.__lookTest = 1;
  try { if (sessionStorage.getItem('looktest-speed')) window.__noAA = 1; } catch (_) {} // second part of the speed test: no edge smoothing
})();
