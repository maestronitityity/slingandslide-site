// Test page only: the panel to try what is new, characters, rides, the prize machine, looks and lands, with a frame counter
(() => {
  'use strict';
  const EX = [['glow', 'Glow'], ['rays', 'Sun rays'], ['shadow', 'Shadows'], ['weather', 'Leaves, snow, sparks'], ['sides', 'Side scenery']];
  const css = document.createElement('style'); css.textContent = `#ltb{position:fixed;left:8px;top:44%;z-index:60;border:0;border-radius:14px;padding:8px 10px;font:800 12px system-ui,sans-serif;color:#fff;background:rgba(12,22,44,.62);line-height:1.25;text-align:left}
#ltp{position:fixed;inset:0;z-index:97;display:none;align-items:flex-end;justify-content:center;background:rgba(6,12,26,.45);font-family:system-ui,sans-serif}#ltp.on{display:flex}
#ltp .bx{width:min(100%,460px);max-height:88%;overflow:auto;background:rgba(20,32,56,.996);color:#fff;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;touch-action:pan-y}
#ltp h3{margin:0 0 4px;font:800 18px system-ui}#ltp p{margin:0 0 10px;font:500 13px/1.4 system-ui;color:#b9c7e4}#ltp h4{margin:14px 0 6px;font:800 13px system-ui;color:#8fd0ff}
#ltp .r{display:flex;flex-wrap:wrap;gap:8px}#ltp .r button{border:2px solid #33486f;background:#1d2d4e;color:#fff;border-radius:12px;padding:10px 12px;font:700 14px system-ui;min-height:44px}#ltp .r button.s{background:#2f7dff;border-color:#8fc0ff}
#ltp .g{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}#ltp .g button{border:2.5px solid #33486f;background:#efe4cf;border-radius:12px;padding:3px 0 2px;min-height:44px;overflow:hidden}#ltp .g button img{width:88%;height:auto;aspect-ratio:1;object-fit:contain;display:block;margin:0 auto}#ltp .g button.s{box-shadow:0 0 0 3px #5fdc7a}
#ltp .sp{width:100%;margin-top:4px;border:0;border-radius:14px;padding:13px;font:800 15px system-ui;background:#ffc93c;color:#2a1c00;min-height:48px}#ltp pre{margin:10px 0;padding:11px 10px;border-radius:12px;background:#0c1528;font:600 11.5px/1.6 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
#ltw{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);z-index:98;width:min(330px,calc(100% - 32px));box-sizing:border-box;padding:12px 14px;border-radius:14px;background:rgba(12,22,44,.92);color:#fff;font:700 14px/1.4 system-ui,sans-serif;text-align:center}
#ltp .go{width:100%;margin-top:16px;border:0;border-radius:14px;padding:14px;font:800 16px system-ui;background:#4fcf6a;color:#06240f;min-height:48px}`; document.head.appendChild(css);
  const b = document.createElement('button'), p = document.createElement('div'); b.id = 'ltb'; p.id = 'ltp'; document.body.append(b, p); const eat = (e) => e.stopPropagation(); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchend', 'click', 'mousedown']) for (const q of [b, p]) q.addEventListener(t, eat);
  let paused = 0; const L = window.LOOK || {};
  const open = () => { if (st === 'run' && !gPause) { gPause = 1; paused = 1; } draw(); p.classList.add('on'); }, close = () => { p.classList.remove('on'); if (paused) { gPause = 0; paused = 0; } };
  // the road up to there, without its rocks and pads (thousands of them would take seconds to make)
  const road = (n) => { if (n < 300) return; const F = ['addF', 'addRockAt', 'addBoost'], keep = F.map((k) => window[k]); for (const k of F) window[k] = () => true; feats.push({ d: -1e9, lx: 0, rs: 0, t: '', u: 1, m: null }); try { gen(n); } finally { F.forEach((k, i) => { window[k] = keep[i]; }); feats.length = 0; padQ.length = 0; padOwe = 0; } };
  let end = 0; const goTo = (k, D0) => { // put the rider straight into a land (or, with 'just before the next one', 400 m before its end)
    paused = 0; try { gameResume(1); } catch (_) {} gPause = 0; p.classList.remove('on'); if (st !== 'run' && st !== 'idle') play(); if (sky) { exitSky(); skFall = 0; } skyReset(); newWorld(); const D = D0 || (k > 13 ? 600 : end && CH[k + 1] ? CH[k + 1].d - 400 : CH[k].d + 40); dragging = false; pull = 0; st = 'run'; road(D - 60); gen(D + 420); d = lastD = D; dist = trip = D - 2; nextPick = (Math.floor(D / 2000) + 1) * 2000; px = lv = steer = 0; inv = .5; const l = Math.floor(d) - BEH; cols.forEach((c, j) => { c.i = l + j; place(c); }); y = Hf(d); gr = true; v = vx = 48; vy = 0; L.snap = L.snapAir = 1; pitch = Math.atan(slope(d)); cam.position.y = y + 5; ly = y + 1.5; bgY = 1e9; { const q = document.getElementById('hint'); if (q) q.style.display = 'none'; } save.sk.d2 = Math.max(2, save.sk.d2 | 0); save.sk.d1 = Math.max(1, save.sk.d1 | 0); jl = 2; rkUsed = 0;
    if (k > 13) { cam.position.y += 101; y = Hf(d) + 101; gr = false; vy = 10; vx = 48; cloudCheck(); if (k === 15) { spRoadN = spN - 1; y = skH(d) + 101; gr = false; spaceStep(1 / 60); } }
  };
  let spN = 10; const space = (n) => { spN = n; goTo(15); spN = 10; };
  // the clouds at one time of their day (0 morning, .46 sunset, .7 night): somewhere on the first two roads, where there is something to land on
  const cloudAt = (u, then) => { goTo(14); if (!sky || spc) return; let p = 0; while (p < .998 && dayW(p) < u) p += .002; const h = p < .5 ? 0 : 1; while (skDy.length <= h) skMore(skEnd + 200); const r = skDy[h], k0 = skI; let q = r.a + (p * 2 - h) * (r.b - r.a), x = null; skMore(q + 300); for (let i = 0; i < 400 && x == null; i++, q += 1) for (const l of [0, 1, -1, 2, -2, 3, -3]) if ([0, 6, 12].every((z) => onDeck(q + z, l * LW))) { x = l * LW; break; } skI = k0; if (x == null) return; d = lastD = q; px = x; y = skH(d) + 5; vy = 0; vx = 42; gr = false; L.snap = L.snapAir = 1; cam.position.y = y + 5; ly = y + 1.5; if (then) then(q, x); };
  const gold = () => cloudAt(.04, (q0, x0) => { const k0 = skI; for (let q = q0 + 45; q < q0 + 260; q++) for (const l of [0, 1, -1, 2, -2, 3, -3]) { const x = Math.max(-3, Math.min(3, Math.round(x0 / LW) + l)) * LW; if ([-3, 0, 3].every((z) => onDeck(q + z, x))) { skI = k0; gpAdd(q, x); return; } } skI = k0; });
  const knock = () => { space(5); setTimeout(() => { if (st !== 'run' || !spc) return; inv = 0; const s = window.shUse; window.shUse = () => 0; try { hzHit('a', rider.position.x, rider.position.y, rider.position.z); } finally { window.shUse = s; } }, 1800); };
  // the slingshot as weak as a new player's, or strong: standing at it, ready to pull
  const sling1 = (n) => { quiet(); save.sl = n; save.ck = Math.round(n * .7); if (!n) { save.char = 'chick'; save.dev = 'lid'; dress(); } recalcMods(); persist(); close(); play(); };
  const btn = (t, on, f) => { const q = document.createElement('button'); q.textContent = t; if (on) q.className = 's'; q.onclick = f; return q; }, row = (h, a) => { const t = document.createElement('h4'), r = document.createElement('div'); t.textContent = h; r.className = 'r'; r.append(...a); return [t, r]; };
  // pick any character or ride, and see any prize being opened, without owning or paying for anything (this page has a save of its own)
  const quiet = () => { paused = 0; try { gameResume(1); } catch (_) {} gPause = 0; if (sky) { exitSky(); skFall = 0; } if (st !== 'menu') { $('pick').style.display = 'none'; enterMenu(''); } },
    use = (id) => { quiet(); save.own[id] = Math.max(1, save.own[id] | 0); equip(id); setTab('garage'); draw(); },
    grid = (t) => { const g = document.createElement('div'); g.className = 'g'; for (const it of ITEMS.filter((i) => Array.isArray(t) ? t.includes(i.id) : i.t === t)) { const q = document.createElement('button'), m = new Image(); m.src = 'icons/m_' + it.id + '.webp'; m.alt = q.title = it.n; q.append(m); q.style.borderColor = RAR[it.r].c; if (save.char === it.id || save.dev === it.id) q.className = 's'; q.onclick = () => use(it.id); g.append(q); } return g; },
    prize = (r, n) => { p.classList.remove('on'); quiet(); setTab('gacha'); const L = ITEMS.filter((i) => r == null || i.r === r); lastRoll = []; for (let i = 0; i < n; i++) lastRoll.push({ it: L[Math.random() * L.length | 0], nw: 1, rf: 0 }); gmPlay(n); };
  // the Special deals from the first one on, without any Legendary or Mythic, or from the Mythics on
  const deal = (n) => { quiet(); save.dn = n; for (const i of ITEMS) if (i.r > (n ? 4 : 3)) delete save.own[i.id]; if (!save.own[save.char]) save.char = 'chick'; if (!save.own[save.dev]) save.dev = 'lid'; recalcMods(); persist(); dress(); setTab('garage'); close(); dealShow(); };
  // the moment after a new player's very first run (everything you have learned and own comes back with 'My own save again')
  const first = () => { quiet(); Object.assign(save, { runs: 1, sk: {}, sp: 3, lvl: Math.max(1, save.lvl | 0), gd: 0 }); recalcMods(); persist(); setTab('garage'); close(); };
  // caught by a meteor
  const boom = () => { goTo(1); setTimeout(() => { if (st === 'run') fbDie(); }, 900); };
  // the awards for dodging: one step away from the first of each kind, or some ready to claim
  const DODGE = ['b10', 'm10', 'r5', 'u1', 's1', 'sb1', 'p5'], near = () => { quiet(); for (const a of ACH) if (a.k === 'o' || a.k === 'p') { delete save.ach[a.id]; delete save.ach[a.id + 'c']; } save.ct = { b: 9, m: 9, a: 4 }; persist(); setTab('garage'); close(); achShow(); },
    ready = () => { near(); lbHide(); for (const id of DODGE) save.ach[id] = 1; save.ct = { b: 37, m: 41, a: 8, u: 2, s: 1, v: 6, r: 7 }; persist(); setTab('garage'); achShow(); };
  const PICKS = ['ninja', 'paladin', 'wolf', 'walrus', 'stag', 'golem', 'phoenix', 'unicorn', 'angel', 'reaper', 'hover', 'ship', 'moon', 'racer', 'scarab', 'comet', 'rainbow'];
  // what is new in this version, ready to try
  const news = () => [head('Your 17 picks: tap one to use it'), grid(PICKS), ...row('New this time', [
    btn('Sunset in the clouds', 0, () => cloudAt(.31)), btn('Night in the clouds', 0, () => cloudAt(.64)), btn('Gold plate', 0, gold),
    btn('Awards: some to claim', 0, ready), btn('Awards: one dodge away', 0, near), btn('Space Road 5: rocks', 0, () => space(5)), btn('Space Road 10: UFOs too', 0, () => space(10)), btn('Birds', 0, () => { goTo(13, 200000); inv = 1; nextBird = dist + 5; }), // three to five at once
    btn('Free 5 gems waiting', 0, () => { save.dg = 0; persist(); quiet(); setTab('shop'); close(); })]),
  ...row('From the rounds before', [
    btn('Start as a new player', 0, () => __testSave(1)), btn('My own save again', 0, () => __testSave(0)), btn('First steps', 0, first),
    btn('Slingshot of a new player', 0, () => sling1(0)), btn('Strong slingshot', 0, () => sling1(30)),
    btn('Space from Road 1', 0, () => space(1)), btn('Road 16: both at once', 0, () => space(16)), btn('Hit in Space', 0, knock),
    btn('Deals from the start', 0, () => deal(0)), btn('Deals: the Mythics', 0, () => deal(2)),
    btn('90 diamonds', 0, () => { save.gems = 90; persist(); quiet(); setTab('garage'); close(); }),
    btn('3 skill points, no skills', 0, () => { save.sk = {}; save.sp = 3; persist(); quiet(); setTab('skills'); close(); }), btn('Blown up', 0, boom),
    btn('Hear a song change', 0, () => { const e = end; end = 1; goTo(0); end = e; })])]; // 400 m before Autumn Hills
  const head = (h) => { const t = document.createElement('h4'); t.textContent = h; return t; };
  function draw() {
    const x = document.createElement('div'); x.className = 'bx'; const h = document.createElement('h3'), i = document.createElement('p'); h.textContent = 'Test page for version 1.2.0'; i.textContent = 'This page has a save of its own, which started as a copy of yours, and no rankings. Nothing here changes the real game.' + (L.ok ? '' : ' (This browser is too old for the enhanced look, so it shows the classic one.)'); x.append(h, i);
    x.append(...news()); 
    x.append(...row('Go to a land (its song starts with it)', CH.map((c, k) => btn(c.n + ' · ' + c.d / 1000 + ' km', 0, () => goTo(k))).concat([btn('The Clouds', 0, () => goTo(14)), btn('Space', 0, () => goTo(15))])));
    x.append(...row('', [btn('Start 400 m before the next land', end, () => { end = end ? 0 : 1; draw(); })]));
    x.append(head('Characters: tap one to use it'), grid('c'), head('Rides'), grid('d'));
    x.append(...row('Prize machine: see one being opened', RAR.map((q, i) => btn(q.k, 0, () => prize(i, 1))).concat([btn('Ten at once', 0, () => prize(null, 10)), btn('+1,000 💎', 0, () => { save.gems += 1000; persist(); quiet(); setTab('gacha'); close(); })])));
    x.append(...row('Look', [btn('New', L.on, () => { SET.look = 1; L.set(1); draw(); }), btn('Classic', !L.on, () => { SET.look = 0; L.set(0); draw(); })]));
    x.append(...row('Extras', EX.map(([k, t]) => btn(t, L.opt[k], () => { L.opt[k] = L.opt[k] ? 0 : 1; L.refresh(); draw(); }))));
    { const q = document.createElement('button'); q.className = 'sp'; q.style.marginTop = '16px'; q.textContent = '⏱ Speed test (about a minute)'; q.onclick = speedTest; x.append(q); }
    const c = document.createElement('button'); c.className = 'go'; c.textContent = 'Back to the game'; c.onclick = close; x.append(c); p.replaceChildren(x);
  }
  // one-tap speed test: rides by itself, opens a few windows, and shows how fast this device draws everything and which part costs what
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), SK = 'looktest-speed'; let testing = 0;
  async function speedTest() {
    if (testing || !L.ok) return; testing = 1; p.classList.remove('on'); paused = 0; gPause = 0; b.style.display = 'none'; const w = document.createElement('div'); w.id = 'ltw'; document.body.append(w); let prev = null; try { prev = JSON.parse(sessionStorage.getItem(SK)); sessionStorage.removeItem(SK); } catch (_) {} const two = prev && prev.out, out = two ? prev.out : [], opt0 = Object.assign({}, L.opt), lv0 = L.lvl;
    SET.look = 1; L.set(1); const LB = window.loopB, TS = window.tutShow, RR = R.render, gl = R.getContext(), TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let js = 0, jn = 0, gt = 0, gn = 0; const qs = []; window.tutShow = () => {}; window.loopB = function () { const a = performance.now(); try { return LB.apply(this, arguments); } finally { js += performance.now() - a; jn++; } };
    // the graphics chip's own time, where the browser tells
    if (TQ) R.render = function () { let q = null; if (qs.length < 8) try { q = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, q); } catch (_) { q = null; } try { return RR.apply(this, arguments); } finally { if (q) { gl.endQuery(TQ.TIME_ELAPSED_EXT); qs.push(q); } while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)) { const z = qs.shift(); if (!gl.getParameter(TQ.GPU_DISJOINT_EXT)) { gt += gl.getQueryParameter(z, gl.QUERY_RESULT) / 1e6; gn++; } gl.deleteQuery(z); } } };
    const drive = setInterval(() => { if (st !== 'run') return; inv = 1; steer = 0; nextPick = nextBird = 1e9; if (sky) { px = lv = 0; const h = skH(d) + .3; if (y < h) { y = h; vy = Math.max(0, vy); } } if (gr) v = Math.max(v, 50); else vx = Math.max(vx, 50); }, 40);
    let step = 0; const N = two ? 2 : 17, say = async (t) => { step++; w.innerHTML = ''; w.textContent = 'Speed test ' + (two ? 'part 2, ' : '') + step + ' of ' + N + ': ' + t + '. Please don\'t touch the screen'; w.style.display = ''; };
    // nothing may lie over the picture while measuring, just like in a real ride
    const meas = async (ms) => { w.style.display = 'none'; await wait(200); js = jn = gt = gn = 0; const g = []; let last = 0, on = 1, hid = document.hidden; const f = (t) => { if (last) g.push(t - last); last = t; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await wait(ms); on = 0; hid = hid || document.hidden; g.sort((x, y) => y - x); const sum = g.reduce((x, y) => x + y, 0), m = Math.max(1, Math.round(g.length * .05)), slow = g.slice(0, m).reduce((x, y) => x + y, 0) / m; return { f: g.length ? Math.round(1000 * g.length / sum) : 0, s: slow ? Math.round(1000 / slow) : 0, j: jn ? js / jn : 0, g: gn ? gt / gn : 0, h: hid ? 1 : 0 }; };
    const row = async (name, ms = 3000) => { const r = await meas(ms); r.n = name; out.push(r); return r; }, full = () => { L.noAuto = 1; L.setLvl(0); };
    let err = ''; try {
      if (two) { full(); await say('Meadow'); goTo(0); await wait(1300); await row('no edge smoothing'); await say('Space'); goTo(15); await wait(1300); await row('Space, same'); }
      else {
        await say('main menu'); enterMenu(''); await wait(1300); await row('Main menu', 2500);
        await say('opening windows'); await wait(700); w.style.display = 'none'; { const T = []; for (let i = 0; i < 6; i++) { const t0 = performance.now(); let last = t0, mx = 0; if (i & 1) qShow(0); else achShow(); await new Promise((r) => { const f = () => { const t = performance.now(); mx = Math.max(mx, t - last); last = t; t - t0 < 500 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); T.push(mx); lbHide(); await wait(250); } T.sort((x, y) => x - y); out.push({ n: 'Opening windows', w: Math.round((T[2] + T[3]) / 2) }); }
        for (const [n, id, show] of [['Prize machine', 'chick', 0], ['Prize reveal', 'phoenix', 1]]) { await say(n.toLowerCase()); setTab('gacha'); await wait(500); w.style.display = 'none'; lastRoll = [{ it: ITM[id], nw: 1, rf: 0 }]; gmPlay(1); await wait(show ? 300 : 250); if (show) { gmSkipNow(); await wait(900); } await row(n, show ? 2500 : 1700); gmSkipNow(); await wait(300); gmClose(); await wait(400); }
        await say('a normal ride'); L.noAuto = 0; L.setLvl(lv0); goTo(0); await wait(900); w.style.display = 'none'; await wait(9500); { const r = await row('A normal ride', 3500); r.q = L.lvl; r.p = Math.round(100 * R.getPixelRatio() / Math.min(devicePixelRatio, 2.6)); }
        full(); for (const [n, k] of [['Meadow', 0], ['Mushroom Marsh', 6], ['Jade Peaks', 9], ['Clouds', 14], ['Space', 15]]) { await say(n); goTo(k); await wait(1300); await row(n); }
        const part = async (n, o, f) => { await say('Meadow, ' + n); Object.assign(L.opt, opt0, o); L.refresh(); if (f) f(); goTo(0); await wait(1300); await row(n, 2600); };
        await part('no shadows', { shadow: 0 }); await part('no glow, rays', { glow: 0, rays: 0 }); await part('no grass', { floor: 'paint' }); await part('no scenery', { sides: 0, floor: 'paint' }); await part('floor and sky only', { sides: 0, floor: 'paint', shadow: 0, glow: 0, rays: 0, weather: 0 });
        await part('half sharp', {}, () => { R.setPixelRatio(Math.max(1, R.getPixelRatio() / 2)); R.setSize(innerWidth, innerHeight); }); L.setLvl(0);
        await say('Meadow, Classic'); L.set(0); goTo(0); await wait(1300); await row('Classic look');
      }
    } catch (e) { err = String(e).slice(0, 160); }
    clearInterval(drive); window.loopB = LB; window.tutShow = TS; R.render = RR; Object.assign(L.opt, opt0); L.set(1); L.refresh(); L.noAuto = 0; { const q = out.find((r) => r.q != null); L.setLvl(q ? q.q : lv0); } w.remove(); b.style.display = ''; testing = 0; try { enterMenu(''); } catch (_) {}
    if (!two && L.cls > 0 && !err) try { sessionStorage.setItem(SK, JSON.stringify({ out })); location.reload(); return; } catch (_) {} // older chips: two more measurements without edge smoothing, which needs a fresh page
    let model = ''; try { if (navigator.userAgentData) model = (await navigator.userAgentData.getHighEntropyValues(['model'])).model || ''; } catch (_) {} if (!model) model = (/\(([^)]*)\)/.exec(navigator.userAgent) || ['', ''])[1];
    const pad = (t, n) => (t + ' '.repeat(n)).slice(0, n), line = (r) => r.w != null ? pad(r.n, 19) + 'longest wait ' + r.w + ' ms' : pad(r.n, 19) + pad(r.f + ' (' + r.s + ')', 10) + pad(r.j.toFixed(1), 6) + (r.g ? r.g.toFixed(1) : '-') + (r.q != null ? '  sharp ' + r.p + '%' : '') + (r.h ? ' (interrupted)' : ''), k = out.findIndex((r) => r.n === 'Meadow'), e = out.findIndex((r) => r.n === 'no shadows');
    const txt = pad('', 19) + 'fps(low)  ms    gpu ms\n' + out.map((r, i) => (i === k ? '- full sharpness\n' : i === e ? '- Meadow without...\n' : '') + line(r)).join('\n') + '\n' + [model, innerWidth + '×' + innerHeight + ' ×' + (+devicePixelRatio.toFixed(2)), L.chip].filter(Boolean).join(' · ') + (window.__openMs ? '\nopened in ' + (window.__openMs / 1000).toFixed(1) + ' s' : '') + (err ? '\n' + err : '') + '\n1.2.0, 29 Dec 15:01';
    const x = document.createElement('div'); x.className = 'bx'; const h = document.createElement('h3'), i = document.createElement('p'), r = document.createElement('pre'), c = document.createElement('button'), o = document.createElement('button'); h.textContent = 'Speed test result'; i.textContent = 'Take a screenshot of this, or tap Copy and paste it into the chat.'; r.textContent = txt; c.className = 'sp'; c.textContent = 'Copy result'; c.onclick = async () => { try { await navigator.clipboard.writeText(txt); c.textContent = 'Copied'; } catch (_) { c.textContent = 'Please take a screenshot'; } }; o.className = 'go'; o.textContent = 'Back to the game'; o.onclick = close; x.append(h, i, r, c, o); p.replaceChildren(x); p.classList.add('on'); window.__speed = txt;
  }
  p.addEventListener('pointerdown', (e) => { if (e.target === p) close(); }); b.onclick = open;
  let n = 0, t0 = performance.now(), lo = 0, last = t0; const tick = (t) => { n++; const g = t - last; last = t; if (g > 50) lo++; if (t - t0 > 1000) { b.innerHTML = '🧪 Test 1.2.0<br>' + Math.round(n * 1000 / (t - t0)) + ' fps' + (L.lvl ? ' · saver ' + L.lvl : ''); n = 0; t0 = t; } requestAnimationFrame(tick); }; b.innerHTML = '🧪 Test 1.2.0'; requestAnimationFrame(tick);
  try { if (sessionStorage.getItem(SK)) setTimeout(speedTest, 1600); } catch (_) {} // part 2 after the reload
  // the deals are new this time: a save from an earlier round of tests begins with the first one again, once
  try { if (localStorage.getItem('deals') !== '4') { localStorage.setItem('deals', '4'); if (save.dn | 0) { save.dn = 0; persist(); if (st === 'menu') showMenu(lastMsg || ''); } } } catch (_) {}
})();
