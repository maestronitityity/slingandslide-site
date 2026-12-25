// Test page only: the panel to try floors, looks and areas, with a frame counter
(() => {
  'use strict';
  const FL = [['paint', 'A · Painted'], ['lush', 'B · Real grass'], ['tiles', 'C · Soft blocks'], ['mown', 'D · Mown lawn'], ['facet', 'E · Low-poly']], EX = [['glow', 'Glow'], ['rays', 'Sun rays'], ['shadow', 'Shadows'], ['weather', 'Leaves, snow, sparks'], ['sides', 'Side scenery']];
  const css = document.createElement('style'); css.textContent = `#ltb{position:fixed;left:8px;top:44%;z-index:60;border:0;border-radius:14px;padding:8px 10px;font:800 12px system-ui,sans-serif;color:#fff;background:rgba(12,22,44,.62);line-height:1.25;text-align:left}
#ltp{position:fixed;inset:0;z-index:97;display:none;align-items:flex-end;justify-content:center;background:rgba(6,12,26,.45);font-family:system-ui,sans-serif}#ltp.on{display:flex}
#ltp .bx{width:min(100%,460px);max-height:88%;overflow:auto;background:#142038;color:#fff;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;touch-action:pan-y}
#ltp h3{margin:0 0 4px;font:800 18px system-ui}#ltp p{margin:0 0 10px;font:500 13px/1.4 system-ui;color:#b9c7e4}#ltp h4{margin:14px 0 6px;font:800 13px system-ui;color:#8fd0ff}
#ltp .r{display:flex;flex-wrap:wrap;gap:8px}#ltp .r button{border:2px solid #33486f;background:#1d2d4e;color:#fff;border-radius:12px;padding:10px 12px;font:700 14px system-ui;min-height:44px}#ltp .r button.s{background:#2f7dff;border-color:#8fc0ff}
#ltp .go{width:100%;margin-top:16px;border:0;border-radius:14px;padding:14px;font:800 16px system-ui;background:#4fcf6a;color:#06240f;min-height:48px}`; document.head.appendChild(css);
  const b = document.createElement('button'), p = document.createElement('div'); b.id = 'ltb'; p.id = 'ltp'; document.body.append(b, p); const eat = (e) => e.stopPropagation(); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchend', 'click', 'mousedown']) for (const q of [b, p]) q.addEventListener(t, eat);
  let paused = 0; const L = window.LOOK || {};
  const open = () => { if (st === 'run' && !gPause) { gPause = 1; paused = 1; } draw(); p.classList.add('on'); }, close = () => { p.classList.remove('on'); if (paused) { gPause = 0; paused = 0; } };
  const goTo = (k) => { // put the rider straight into an area
    paused = 0; gPause = 0; p.classList.remove('on'); if (st !== 'run' && st !== 'idle') play(); if (sky) { exitSky(); skFall = 0; } skyReset(); newWorld(); const D = k < 14 ? CH[k].d + 40 : 600; dragging = false; pull = 0; st = 'run'; gen(D + 420); d = dist = lastD = D; nextPick = (Math.floor(D / 2000) + 1) * 2000; px = lv = steer = 0; inv = .5; const l = Math.floor(d) - BEH; cols.forEach((c, j) => { c.i = l + j; place(c); }); y = Hf(d); gr = true; v = vx = 48; vy = 0; L.snap = L.snapAir = 1; pitch = Math.atan(slope(d)); cam.position.y = y + 5; ly = y + 1.5; bgY = 1e9; { const q = document.getElementById('hint'); if (q) q.style.display = 'none'; } save.sk.d2 = Math.max(2, save.sk.d2 | 0); save.sk.d1 = Math.max(1, save.sk.d1 | 0); jl = 2; rkUsed = 0;
    if (k > 13) { cam.position.y += 101; y = Hf(d) + 101; gr = false; vy = 10; vx = 48; cloudCheck(); if (k === 15) { spRoadN = 9; y = skH(d) + 101; gr = false; spaceStep(1 / 60); } }
  };
  const btn = (t, on, f) => { const q = document.createElement('button'); q.textContent = t; if (on) q.className = 's'; q.onclick = f; return q; }, row = (h, a) => { const t = document.createElement('h4'), r = document.createElement('div'); t.textContent = h; r.className = 'r'; r.append(...a); return [t, r]; };
  function draw() {
    const x = document.createElement('div'); x.className = 'bx'; const h = document.createElement('h3'), i = document.createElement('p'); h.textContent = 'New look: test page'; i.textContent = L.ok ? 'This uses a copy of your save and no rankings, so nothing here changes the real game.' : 'This browser is too old for the new look, so it shows the classic one.'; x.append(h, i);
    x.append(...row('Look', [btn('New', L.on, () => { SET.look = 1; L.set(1); draw(); }), btn('Classic', !L.on, () => { SET.look = 0; L.set(0); draw(); })]));
    x.append(...row('Floor', FL.map(([k, t]) => btn(t, L.opt.floor === k, () => { L.opt.floor = k; L.refresh(); try { localStorage.setItem('floor', k); } catch (_) {} draw(); }))));
    x.append(...row('Extras', EX.map(([k, t]) => btn(t, L.opt[k], () => { L.opt[k] = L.opt[k] ? 0 : 1; L.refresh(); draw(); }))));
    x.append(...row('Go to', CH.map((c, k) => btn(c.n, 0, () => goTo(k))).concat([btn('The Clouds', 0, () => goTo(14)), btn('Space', 0, () => goTo(15))])));
    const c = document.createElement('button'); c.className = 'go'; c.textContent = 'Back to the game'; c.onclick = close; x.append(c); p.replaceChildren(x);
  }
  p.addEventListener('pointerdown', (e) => { if (e.target === p) close(); }); b.onclick = open;
  try { const f = localStorage.getItem('floor'); if (FL.some((q) => q[0] === f) && L.opt) { L.opt.floor = f; L.refresh && L.refresh(); } } catch (_) {}
  let n = 0, t0 = performance.now(), lo = 0, last = t0; const tick = (t) => { n++; const g = t - last; last = t; if (g > 50) lo++; if (t - t0 > 1000) { b.innerHTML = '🎨 New look<br>' + Math.round(n * 1000 / (t - t0)) + ' fps' + (L.lvl ? ' · saver ' + L.lvl : ''); n = 0; t0 = t; } requestAnimationFrame(tick); }; b.innerHTML = '🎨 New look'; requestAnimationFrame(tick);
})();
