// Full screen for the browser version (the apps are full screen anyway). Loaded after the game and web.js.
//
//   Computers and Android   real full screen. Browsers only allow it from a click, a tap or a key, so the first one switches
//                           it on, and so does the next one whenever it was left (Esc, the back gesture, another tab).
//                           A run that is no longer full screen pauses, and Resume goes back to full screen.
//   iPhone and iPad         no browser there lets a page go full screen (Apple keeps that for videos; an iPad allows it, but
//                           pulling a finger down, which is how the slingshot works, throws the page out again). What works is
//                           what readers do on any long page: swipe up, and the browser folds its bars away. So before a run
//                           the game asks for one swipe up, lets the page scroll under it, and then holds it still. If the
//                           bars come back during a run it pauses and asks again.
//   Home Screen, F11        already full screen: nothing to do.
//
// Where bars can't be folded away at all (browsers inside other apps), the game never insists: it moves Jump and Rocket out of
// the way instead (place), so it can be played at any height.
(() => {
  'use strict';
  const d = document, el = d.documentElement, $ = (id) => d.getElementById(id), mm = (q) => matchMedia(q).matches, now = () => performance.now();
  const state = () => { try { return st; } catch (_) { return ''; } }; // menu · idle: at the slingshot · count: 3-2-1 · run · pick · dying · over
  const held = () => { try { return !!gPause; } catch (_) { return false; } };
  const touch = mm('(pointer: coarse)'), ua = navigator.userAgent, app = navigator.standalone === true || mm('(display-mode: standalone)') || (touch && mm('(display-mode: fullscreen)'));
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const ask = !apple && (d.fullscreenEnabled || d.webkitFullscreenEnabled) && (el.requestFullscreen || el.webkitRequestFullscreen);
  const S = () => window.__uiS || 1, wide = () => innerWidth > innerHeight;
  // the browser's screen height, in the game's own units
  const tall = () => (wide() ? Math.min : Math.max)(screen.width, screen.height) / S();

  // ---- Jump and Rocket: where the browser's bars take height away they get smaller and move down, so there is room to steer
  const css = d.createElement('style'); d.head.appendChild(css);
  function place() {
    const H = innerHeight, low = touch && !app && H < 760 && tall() - H > 70, t = Math.max(0, Math.min(1, (H - 560) / 200)), mix = (a, b) => a + (b - a) * t;
    const j = low ? mix(36, 49) : 49, r = low ? mix(27, 35) : 35, jb = low ? mix(20, 96) : 96, gap = low ? mix(7, 9) : 9, side = 12, B = 'calc(env(safe-area-inset-bottom,0px) + ';
    BTN.j = [side + j, jb + j, j]; BTN.r = [side + 2 * j + gap + r, jb + j, r];
    css.textContent = !low ? '' : ['j', 'r'].map((k) => { const b = BTN[k], x = (b[0] - b[2]).toFixed(1), z = (b[2] / (k === 'j' ? 49 : 35)).toFixed(4), y = B + (b[1] - b[2]).toFixed(1) + 'px)';
      return `#${k}b{left:${x}px;bottom:${y};scale:${z};transform-origin:0 100%}body.lh #${k}b{left:auto;right:${x}px;transform-origin:100% 100%}`; }).join('');
  }
  place(); addEventListener('resize', place); addEventListener('uifit', place);
  if (app) return;

  // ---- the cover that asks for full screen
  let cv = null;
  const look = d.createElement('style'); look.textContent = `
#fsc{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;font-family:Fredoka,system-ui,sans-serif;background:linear-gradient(rgba(8,42,88,.72),rgba(8,42,88,.5) 45%,rgba(8,42,88,.78));user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;animation:fscin .22s ease-out;cursor:pointer}
#fsc b{display:block;font:400 clamp(30px,10vw,46px)/1.08 "Lilita One",Fredoka,system-ui,sans-serif;letter-spacing:.5px;padding:0 18px;text-shadow:0 3px 0 #0b2a50,0 0 1px #0b2a50,2px 0 0 #0b2a50,-2px 0 0 #0b2a50,0 -2px 0 #0b2a50}
#fsc p{margin:12px 26px 0;max-width:330px;font-weight:500;font-size:16.5px;line-height:1.35;text-shadow:0 1px 3px rgba(5,25,55,.8)}
#fsc .up{position:relative;width:74px;height:168px;margin:0 0 20px}
#fsc .up svg{position:absolute;left:0;width:74px;height:30px;fill:none;stroke:#ffd23d;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;opacity:.25;animation:fscup 1.5s linear infinite}
#fsc .up svg:nth-child(1){top:0;animation-delay:.36s}#fsc .up svg:nth-child(2){top:30px;animation-delay:.18s}#fsc .up svg:nth-child(3){top:60px}
#fsc .up i{position:absolute;left:14px;top:112px;width:46px;height:46px;border-radius:50%;background:#fff;box-shadow:0 0 0 8px rgba(255,255,255,.28),0 5px 12px rgba(5,25,55,.45);animation:fscdot 1.5s cubic-bezier(.4,0,.3,1) infinite}
#fsc small{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);padding:0 24px;font-weight:500;font-size:14px;line-height:1.45;color:#dcebfb}#fsc small a{color:#ffe08a;font-weight:600}#fsc small svg{width:15px;height:15px;vertical-align:-2.5px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@keyframes fscin{from{opacity:0}}@keyframes fscup{0%,70%,100%{opacity:.25}22%{opacity:1}}@keyframes fscdot{0%{transform:none;opacity:0}15%{opacity:1}70%{transform:translateY(-92px);opacity:1}85%,100%{transform:translateY(-104px);opacity:0}}
@media (max-height:520px){#fsc .up{height:112px;margin-bottom:8px;scale:.7}#fsc p{margin-top:6px;font-size:15px}}
@media (prefers-reduced-motion:reduce){#fsc .up *{animation:none;opacity:1}}
html.fsw #pzm{visibility:hidden}
html.fsp{overflow:visible;height:auto;scrollbar-width:none;overscroll-behavior:none}html.fsp::-webkit-scrollbar{display:none}html.fsp body{overflow:visible;height:auto}html.fsp body>canvas{position:fixed;left:0;top:0}
html.fsp.fsw,html.fsp.fsw body,html.fsw #fsc{touch-action:pan-y}#fspad{height:0}html.fsp #fspad{height:60000px}`; d.head.appendChild(look);
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>', V = '<svg viewBox="0 0 74 30"><path d="M8 24 37 7l29 17"/></svg>';
  function cover(kind) {
    if (cv) { if (cv.dataset.k === kind) return; cv.remove(); }
    const run = state() === 'run' || state() === 'count', c = cv = d.createElement('div'); c.id = 'fsc'; c.dataset.k = kind; c.setAttribute('role', 'dialog');
    c.innerHTML = kind === 'swipe'
      ? `<div class="up">${V}${V}${V}<i></i></div><b>Swipe up<br>to ${run ? 'keep playing' : 'play'}</b><p>That makes room: your browser folds its bars away and the game fills the screen.</p><small>No bars at all: tap ${SHARE} Share, then Add to Home Screen. Or get the <a href="https://apps.apple.com/app/id6823469130">free app</a>.</small>`
      : `<b>${kind === 'click' ? 'Click' : 'Tap'} to ${run ? 'keep playing' : 'play'}<br>full screen</b>${kind === 'click' ? '<p>Or press any key.</p>' : ''}`;
    // nothing done on the cover reaches the game underneath
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'click', 'mousedown', 'mouseup']) c.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    d.body.appendChild(c);
  }
  const uncover = () => { if (cv) { cv.remove(); cv = null; } };

  // ---- computers and Android: real full screen
  if (ask) {
    let busy = 0, no = 0, was = false;
    const full = () => !!(d.fullscreenElement || d.webkitFullscreenElement) || mm('(display-mode: fullscreen)') || (innerWidth * S() >= screen.width && innerHeight * S() >= screen.height);
    const fail = () => { busy = 0; no++; };
    const go = (e) => {
      if (no > 2 || full() || busy > now()) return;
      if (e.type === 'keydown' ? e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^(Key|Digit|Arrow|Space|Enter)/.test(e.code) : e.button > 0) return;
      const t = e.target; if (t && t.closest && t.closest('a[href],input,textarea,select,iframe')) return;
      busy = now() + 1500;
      try {
        const p = ask.call(el, { navigationUI: 'hide' });
        if (p && p.then) p.then(() => { no = 0; if (touch) try { screen.orientation.lock('portrait').catch(() => {}); } catch (_) {} }, fail);
      } catch (_) { fail(); }
    };
    for (const t of ['pointerup', 'touchend', 'click', 'keydown']) d.addEventListener(t, go, true);
    const change = () => { if (full()) { was = true; busy = 0; uncover(); } else if (was) { was = false; busy = 0; try { gamePause(); } catch (_) {} } };
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(t, change); addEventListener('resize', change);
    // Esc closes the pause screen only while the game is full screen (it can't switch full screen on)
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && no <= 2 && !full() && held()) e.stopImmediatePropagation(); }, true);
    setInterval(() => {
      if (no > 2 || full() || busy > now()) return uncover();
      const s = state(); if (s === 'run' && !held()) { try { gamePause(); } catch (_) {} } // Resume is a tap: it brings full screen back
      if (s === 'idle') cover(touch ? 'tap' : 'click'); else uncover();
    }, 250);
    return;
  }

  // ---- iPhone and iPad: one swipe up folds the browser's bars away
  if (!apple || !touch) return;
  const ruler = (h) => { const e = d.createElement('i'); e.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:' + h; el.appendChild(e); return e; }, small = ruler('100svh'), large = ruler('100lvh');
  const best = {}; // the height reached after a swipe, upright and sideways, for browsers that don't tell
  const folded = () => { const a = small.offsetHeight, b = large.offsetHeight, h = innerHeight, m = best[wide()]; if (b - a > 14) return h > b - Math.max(8, (b - a) * .35); return m ? h > m - 10 : false; };
  let open = false, off = false, mine = false, fingers = 0, y0 = 0, s0 = 0, h0 = 0, tries = 0, touches = 0, since = 0, last = 0, clean = 0;
  const pad = d.createElement('div'); pad.id = 'fspad'; d.body.appendChild(pad);
  function start() {
    open = true; tries = touches = since = clean = 0; h0 = innerHeight; el.classList.add('fsp', 'fsw'); cover('swipe');
    if (scrollY < 1500 || scrollY > 40000) scrollTo(0, 3000); // away from the top, where a finger moving down would reload the page
  }
  function done() {
    open = false; const y = scrollY; el.classList.remove('fsw'); uncover(); scrollTo(0, y); window.__vpY = y; // the page stays scrolled, and now holds still
    if (mine) { mine = false; try { gameResume(); } catch (_) {} }
  }
  const giveUp = () => { off = true; done(); };
  const T = (e) => { fingers = e.touches.length; if (!open) return;
    if (e.type === 'touchstart' && fingers === 1) { y0 = e.touches[0].clientY; s0 = scrollY; }
    if (e.type !== 'touchstart' && !fingers) { last = now(); touches++; const c = e.changedTouches[0]; if ((c && y0 - c.clientY > 50) || scrollY - s0 > 60) since = last; } };
  for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, T, { capture: true, passive: true });
  function step() {
    const s = state(), need = (s === 'idle' || s === 'run' || s === 'count') && !(s === 'run' && held() && !mine);
    if (!open) { if (!off && need && !folded()) start(); else return; }
    if (s === 'run' && !held()) { try { gamePause(); mine = held(); } catch (_) {} }
    if (!need && !mine) { open = false; el.classList.remove('fsw'); uncover(); return; } // back in the menu
    if (fingers) { clean = 0; return; }
    const told = large.offsetHeight - small.offsetHeight > 14;
    if (!told && since && innerHeight > h0 + 14) best[wide()] = Math.max(best[wide()] || 0, innerHeight);
    if (folded()) { if (++clean > 1) done(); return; } clean = 0;
    if (since && now() - since > 1100) { since = 0; if (++tries >= (told ? 3 : 1)) giveUp(); } else if (!since && touches >= 6 && now() - last > 1100) giveUp();
  }
  setInterval(step, 120);
})();
