// Full screen for the browser version (the apps are full screen anyway). Loaded after the game and web.js.
//
//   Computers and Android   real full screen. Browsers only allow it from a click, a tap or a key, so the first one switches
//                           it on, and so does the next one whenever it was left (Esc, the back gesture, another tab).
//                           A run that is no longer full screen pauses, and Resume goes back to full screen.
//   iPhone                  no browser there lets a page go full screen (Apple keeps that for videos). What works is what
//                           readers do on any long page: swipe up, and the browser folds its bars away. So before a run the
//                           game asks for one swipe up, lets the page scroll under it, and then holds it still. If the bars
//                           come back during a run it pauses and asks again.
//   iPad                    its browsers allow full screen, but pulling a finger down, which is how the slingshot works,
//                           throws the page out of it again. The bars are thin there, so the game just fills the window.
//                           Safari there also shows the page behind its bars and behind the clock. So the picture is drawn a
//                           little taller than the window and reaches from the top edge of the screen to the bottom edge.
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
#fsc{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;padding:0 14px 84px;text-align:center;color:#fff;font-family:Fredoka,system-ui,sans-serif;background:linear-gradient(rgba(10,40,84,.78),rgba(10,40,84,.52) 38%,rgba(10,40,84,.8));user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;animation:fscin .2s ease-out;cursor:pointer}
#fsc b{display:block;font:400 clamp(32px,11vw,50px)/1.06 "Lilita One",Fredoka,system-ui,sans-serif;letter-spacing:.5px;-webkit-text-stroke:9px #13294a;paint-order:stroke fill}#fsc b em{font-style:normal;color:#ffd23d}
#fsc p{margin:13px 12px 0;max-width:320px;font-weight:500;font-size:17px;line-height:1.35;text-shadow:0 1px 3px rgba(5,22,48,.85)}
#fsc .up{position:relative;width:96px;height:176px;margin:0 0 14px}
#fsc .up svg{position:absolute;overflow:visible}#fsc .up .v{left:14px;width:68px;height:28px;fill:none;stroke:#ffd23d;stroke-width:10;stroke-linecap:round;stroke-linejoin:round;opacity:.22;animation:fscup 1.6s linear infinite}
#fsc .up .v:nth-child(1){top:0;animation-delay:.4s}#fsc .up .v:nth-child(2){top:29px;animation-delay:.2s}#fsc .up .v:nth-child(3){top:58px}
#fsc .up .h{left:20px;top:92px;width:64px;height:80px;animation:fsch 1.6s cubic-bezier(.45,0,.25,1) infinite}
#fsc small{position:absolute;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);max-width:380px;margin:0 auto;box-sizing:border-box;padding:10px 14px 11px;border-radius:18px;background:var(--card,#f1e5cf);color:var(--ink,#3d2c1c);box-shadow:0 5px 0 var(--edge,#bfa273);font-weight:500;font-size:14.5px;line-height:1.4}#fsc small a{color:inherit;font-weight:600}#fsc small svg{width:15px;height:15px;vertical-align:-2px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@keyframes fscin{from{opacity:0}}@keyframes fscup{0%,75%,100%{opacity:.22}25%{opacity:1}}@keyframes fsch{0%{transform:translateY(8px);opacity:0}14%{transform:none;opacity:1}66%{transform:translateY(-78px);opacity:1}84%,100%{transform:translateY(-88px);opacity:0}}
@media (max-height:560px){#fsc{padding-bottom:70px}#fsc .up{height:96px;width:52px;margin-bottom:4px}#fsc .up>*{scale:.54;transform-origin:0 0}#fsc .up .v:nth-child(2){top:15px}#fsc .up .v:nth-child(3){top:31px}#fsc .up .v{left:8px}#fsc .up .h{left:10px;top:50px}#fsc p{margin-top:8px;font-size:15.5px;max-width:520px}#fsc small{font-size:13.5px;padding:7px 12px 8px;max-width:620px}}
@media (prefers-reduced-motion:reduce){#fsc .up *{animation:none;opacity:1}}
html.fsw #pzm{visibility:hidden}
html.fsp{overflow:visible;height:auto;scrollbar-width:none;overscroll-behavior:none}html.fsp::-webkit-scrollbar{display:none}html.fsp body{overflow:visible;height:auto}html.fsp body>canvas{position:fixed;left:0;top:0}
html.fsp.fsw,html.fsp.fsw body,html.fsw #fsc{touch-action:pan-y}#fspad{height:0}html.fsp #fspad{height:60000px}
html.fse.nu.fsm,html.fse.nu.fsm body{background:var(--card)}html.fse #menu{position:absolute;top:var(--fsy,0);bottom:auto;height:100dvh}html.fse.nu #menu .tabs{position:relative}html.fse.nu #menu .tabs::after{content:'';position:absolute;left:0;right:0;top:100%;height:160px;background:inherit;pointer-events:none}
html.fse #fsc{box-shadow:0 0 0 160px rgba(10,40,84,.8);animation:none}html.fse.nu :is(#pick,#pzm,#rsum,#dlm,#wnm,#fbm,#udm,#cfm,#lbm .lbbg,#gcp .gcbg,#acm .ssbg){box-shadow:0 0 0 160px var(--dim)}`; d.head.appendChild(look);
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>', V = '<svg class="v" viewBox="0 0 68 28"><path d="M6 23 34 6l28 17"/></svg>';
  const shape = '<rect x="21" y="3" width="15" height="48" rx="7.5"/><rect x="33.5" y="28" width="13.5" height="30" rx="6.7"/><rect x="44.5" y="31" width="12.5" height="28" rx="6.2"/><rect x="20.5" y="38" width="36.5" height="37" rx="15"/><rect x="8" y="35" width="13.5" height="31" rx="6.7" transform="rotate(-30 15 50)"/>';
  const HAND = `<svg class="h" viewBox="0 0 64 80" aria-hidden="true"><g fill="#13294a" stroke="#13294a" stroke-width="8" stroke-linejoin="round">${shape}</g><g fill="#fff6e4">${shape}</g><path d="M34.7 43v7M46 45v6" stroke="#d9c39a" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  function cover(kind) {
    if (cv) { if (cv.dataset.k === kind) return; cv.remove(); }
    const on = state() === 'run' || state() === 'count' ? 'to keep playing' : 'to play', c = cv = d.createElement('div'); c.id = 'fsc'; c.dataset.k = kind; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Full screen');
    c.innerHTML = kind === 'swipe'
      ? `<div class="up">${V}${V}${V}${HAND}</div><b><em>Swipe up</em><br>${on}</b><p>Your browser's bars fold away and the game fills the screen.</p><small>No bars at all: tap ${SHARE} Share, then Add to Home Screen. Or get the <a href="https://apps.apple.com/app/id6823469130">free app</a>.</small>`
      : `<b><em>${kind === 'click' ? 'Click' : 'Tap'}</em> ${on}<br>full screen</b>${kind === 'click' ? '<p>Any key works too.</p>' : ''}`;
    // nothing done on the cover reaches the game underneath
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'click', 'mousedown', 'mouseup']) c.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    d.body.appendChild(c);
  }
  const uncover = () => { if (cv) { cv.remove(); cv = null; } };

  // ---- computers and Android: real full screen
  if (ask) {
    let busy = 0, no = 0, was = false;
    const full = () => !!(d.fullscreenElement || d.webkitFullscreenElement) || mm('(display-mode: fullscreen)'); // the second one: F11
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

  // ---- iPhone: one swipe up folds the browser's bars away (on an iPad they take up next to nothing, so it is left alone)
  if (!apple || !touch || Math.min(screen.width, screen.height) > 600) return;
  const ruler = (h) => { const e = d.createElement('i'); e.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:' + h; el.appendChild(e); return e; }, small = ruler('100svh'), large = ruler('100lvh');
  // Browsers name two sizes, with their bars out and folded. The second can be more than the window ever gets (Safari with its
  // address bar at the top), so anything clearly taller than the first counts as folded. 0: this browser doesn't say
  const told = () => { const a = small.offsetHeight, b = large.offsetHeight; return b - a > 14 ? a + Math.max(12, (b - a) * .35) : 0; };
  const best = {}, px = () => innerHeight * S(); // the height a swipe has led to, upright and sideways: that is what this window can do
  const folded = () => { const m = best[wide()], t = told(); return m ? px() > m - 12 : t ? innerHeight > t : false; };
  let open = false, off = false, mine = false, fingers = 0, y0 = 0, s0 = 0, h0 = 0, tries = 0, touches = 0, since = 0, last = 0, moved = 0, still = 0, lastH = 0, out = 0;
  const pad = d.createElement('div'); pad.id = 'fspad'; d.body.appendChild(pad); const pic = R.domElement; try { history.scrollRestoration = 'manual'; } catch (_) {}
  Object.defineProperty(window, '__vpY', { get: () => scrollY }); // (index.html) the page may stay where it is
  function scrolls() { // the page can be scrolled from now on, away from its top: a finger moving down there would reload it
    if (d.body.firstElementChild !== pic) d.body.prepend(pic); // first in the page: it stays behind the menus, now that it is placed
    el.classList.add('fsp'); if (scrollY < 1500 || scrollY > 40000) scrollTo(0, 3000);
  }

  // The picture behind the bars and the clock (Safari from iOS 26). It has to lie in the page: next to anything fixed to the
  // window Safari paints a plain colour there, and goes on painting it for as long as that thing exists. So the picture is only
  // ever fixed under the cover, which is what Safari then looks at, and which goes away, and the menu lies in the page too. E: how much is drawn above and below the window
  let E = null, slid = -1e9; const reach = +(/Version\/(\d+)/.exec(ua) || [])[1] >= 26 && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPT\//.test(ua);
  const foot = d.createElement('i'); foot.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px)'; el.appendChild(foot);
  const lay = () => { pic.style.position = open ? '' : 'absolute'; pic.style.top = open ? '' : scrollY - (E ? E.t : 0) + 'px'; el.style.setProperty('--fsy', scrollY + 'px'); };
  function measure() { // above the window: the clock (72 at most), and the address bar if it is up there (130). Below it: the bar, or nothing where the window ends with the screen
    const m = Math.round(tall() - innerHeight), low = foot.offsetHeight > 0, up = low || large.offsetHeight > tall() - 70, z = 1 / S(); E = null;
    if (!open && m > 7 && m < 300) E = { t: Math.min(m, Math.round((up ? 130 : 72) * z)), b: low ? 0 : Math.min(Math.max(0, m - 20), Math.round(112 * z)), fix, y: (v) => (E.b - E.t + v * innerHeight) / (innerHeight + E.t + E.b) };
    window.__edge = E; lay();
  }
  const redraw = () => dispatchEvent(new Event('resize')); // the game lays itself out again
  function fix(c) { // a camera made for the window: the same view, with more above and below
    if (!E) return; const h = innerHeight, H = h + E.t + E.b, k = h / H, o = (E.b - E.t) / H, m = c.projectionMatrix.elements;
    for (let i = 0; i < 16; i += 4) m[i + 1] = m[i + 1] * k + m[i + 3] * o; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  addEventListener('scroll', () => { slid = now(); }, { passive: true });
  if (reach) {
    const size = R.setSize, view = cam.updateProjectionMatrix, V = THREE.Vector3.prototype, at = V.project;
    R.setSize = (a, h, c) => size.call(R, a, E && h === innerHeight ? h + E.t + E.b : h, c);
    cam.updateProjectionMatrix = function () { view.call(this); fix(this); };
    V.project = function (c) { at.call(this, c); if (E && c === cam) this.y = (this.y * (innerHeight + E.t + E.b) + E.t - E.b) / innerHeight; return this; }; // the game asks for places in the window
    addEventListener('resize', measure, true); addEventListener('scroll', lay, { passive: true });
    el.classList.add('fse'); scrolls(); redraw();
  }

  function start() { open = true; tries = touches = since = still = 0; h0 = px(); scrolls(); el.classList.add('fsw'); cover('swipe'); if (reach) redraw(); }
  function closeIt() { open = false; el.classList.remove('fsw'); if (reach) redraw(); uncover(); scrollTo(0, scrollY); } // the page stays scrolled, and now holds still
  function done() { closeIt(); if (mine) { mine = false; try { gameResume(); } catch (_) {} } }
  const giveUp = () => { off = true; done(); };
  const T = (e) => { moved = now(); fingers = e.touches.length; if (!open) return;
    if (e.type === 'touchstart' && fingers === 1) { y0 = e.touches[0].clientY; s0 = scrollY; }
    if (e.type !== 'touchstart' && !fingers) { last = moved; touches++; const c = e.changedTouches[0]; if ((c && y0 - c.clientY > 50) || scrollY - s0 > 60) since = last; } };
  for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, T, { capture: true, passive: true }); addEventListener('touchmove', () => { moved = now(); }, { capture: true, passive: true });
  let tint = -1;
  function step() {
    const s = state(), menu = s === 'menu' ? 1 : 0; if (reach && menu !== tint) { tint = menu; el.classList.toggle('fsm', !!menu); } // (the page's own colour is what Safari paints below the menu)
    const need = (s === 'idle' || s === 'run' || s === 'count') && !(s === 'run' && held() && !mine), h = px();
    if (!open) { if (reach && !fingers && scrollY < 1500) scrolls(); out = !off && need && !folded() ? out + 1 : 0; if (out < (s === 'idle' ? 2 : 3)) return; out = 0; start(); }
    if (s === 'run' && !held()) { try { gamePause(); mine = held(); } catch (_) {} }
    if (!need && !(mine && s === 'run')) { mine = false; return closeIt(); } // the run is over
    if (fingers && now() - moved > 2500) fingers = 0; // a lift that was never reported
    still = !fingers && h === lastH ? still + 1 : 0; lastH = h; if (still < 2) return; // a finger is down, or the bars are still moving
    if (folded() || (since && h > h0 + 12)) { if (now() - slid < 130 && now() - last < 900) return scrollTo(0, scrollY); /* let the page come to rest first */ best[wide()] = h; return done(); }
    if (since && now() - since > 1100) { since = 0; const t = told(); if (t && innerHeight > t) { best[wide()] = h; return done(); } if (++tries >= (t ? 2 : 1)) giveUp(); } else if (!since && touches >= 6 && now() - last > 1100) giveUp();
  }
  setInterval(step, 120);
})();
