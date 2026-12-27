// Global Rankings in the app (iPhone/iPad and Android): the game's own Distance / Score / Height
// boards for this hour, this month and all time, shared with slingandslide.com.
// Loaded after native.js. In a normal browser it does nothing (the website has its own).
//
// Players join automatically with their Game Center name (iPhone/iPad) or Google Play Games
// name (Android): the platform gives the app a proof of who the player is (checked by our
// server with Apple or Google), so
// nobody has to make an account or pick a name. Settings has "Remove me", which deletes
// their rankings data from the server and stops the app from re-joining until they
// choose to join again.
(() => {
  'use strict';
  const C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;
  const API = 'https://sling-shop.slingandslide.workers.dev';
  const d = document;
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  };
  const esc = (x) => String(x).replace(/[&<>"'`]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
  let tok = /^[0-9a-f]{64}$/.test(ls.get('ss_tok') || '') ? ls.get('ss_tok') : null;
  let me = null; try { me = JSON.parse(ls.get('ss_me') || 'null'); } catch (_) {}
  if (!tok) me = null;
  const off = () => ls.get('ss_lb_off') === '1';
  const gcOn = () => !!(window.GC && window.GC.ok);
  // iPhone/iPad sign in with Game Center, Android with Google Play Games. native.js sets window.GCP
  // (identity, showLeaderboard) for whichever the phone has. An Android build without Play Games
  // sign-in shows Global Rankings view-only.
  const AND = C.getPlatform() === 'android', PN = AND ? 'Google Play Games' : 'Game Center';
  const AUTH = AND ? '/auth/playgames' : '/auth/gamecenter';
  const viewOnly = () => AND && !window.GCP;
  // iPhone/iPad: Global Rankings with Game Center is fully automatic: no Join / Try again buttons,
  // everything retries by itself. "Remove me" (Settings) deletes the player's data; they join again
  // automatically the next time the game is opened.
  const IOS = !AND;
  if (IOS) ls.del('ss_lb_off');

  async function api(m, path, body) {
    const r = await fetch(API + path, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && tok && path !== AUTH) { tok = null; me = null; ls.del('ss_tok'); ls.del('ss_me'); link(); }
    return { s: r.status, j };
  }

  // ---- the game's database interface, backed by the server ------------------
  let snapCb = null, snapErr = null, docs = [], loaded = false, pollT = 0;
  const emit = () => { if (snapCb) snapCb({ docs: docs.map((x) => ({ id: x.id, data: () => x })) }); };
  async function pull() {
    try { const r = await fetch(API + '/lb'); const j = await r.json(); if (Array.isArray(j.docs)) { docs = j.docs; loaded = true; emit(); } }
    catch (_) { if (!loaded && snapErr) snapErr(new Error('offline')); }
  }
  const db = {
    collection: () => { const q = { orderBy: () => q, limit: () => q, onSnapshot: (cb, err) => { snapCb = cb; snapErr = err; pull(); clearInterval(pollT); pollT = setInterval(() => { if (!d.hidden) pull(); }, 45000); return () => {}; } }; return q; },
    doc: () => ({
      set: async (o) => {
        const r = await api('POST', '/lb', { doc: o });
        if (r.j.held) { const k = [o.b, o.s, o.h].join(); if (ls.get('ss_held') !== k) { ls.set('ss_held', k); toast('Wow! Results this big get a quick check before they show in the rankings.'); } }
        if (r.s === 200 && r.j.doc) { const x = { ...r.j.doc, id: r.j.id }; docs = docs.filter((y) => y.id !== x.id).concat(x); emit(); return; }
        throw Object.assign(new Error('rankings'), { code: r.j && r.j.error });
      },
    }),
  };
  const user = { id: async () => (me && me.id) || 'guest', can: async () => !!(tok && me && me.nick) };
  if (!window.claude) window.claude = { use: async (k) => (k === 'db' ? db : k === 'user' ? user : null) };

  function link() {
    try {
      lbUid = (tok && me && me.id) || 'guest';
      lbCan = !!(tok && me && me.nick);
      if (!lbDb) lbInit(); else if (snapCb) emit();
      if (lbCan) setTimeout(() => { try { lbPost(); } catch (_) {} }, 1500);
    } catch (_) {}
    refresh();
  }

  // ---- join with Game Center / Play Games ------------------------------------
  let joining = false, joinErr = '', joinTries = 0, joinT = 0;
  async function join() {
    if (off() || joining || !gcOn() || !window.GCP || !window.GCP.identity) return;
    clearTimeout(joinT); joining = true; joinErr = '';
    try {
      const idn = await window.GCP.identity();
      const r = await api('POST', AUTH, idn);
      if (r.s === 200 && r.j.token) {
        tok = r.j.token; me = { id: r.j.id, nick: r.j.nick };
        ls.set('ss_tok', tok); ls.set('ss_me', JSON.stringify(me));
        joinTries = 0;
        link();
      } else joinErr = 'the rankings server said ' + ((r.j && r.j.error) || 'HTTP ' + r.s);
    } catch (e) { joinErr = String((e && e.message) || e) || 'no connection'; }
    joining = false;
    if (joinErr) {
      // iPhone/iPad: keep trying by itself (5 s, 15 s, 30 s, then every minute)
      if (IOS) { joinTries++; joinT = setTimeout(join, [5e3, 15e3, 30e3][joinTries - 1] || 60e3); }
      refresh();
    }
  }
  // iPhone/iPad: ask Game Center again by itself (Apple shows its sign-in screen if it can), at most every 30 s.
  let gcAskT = 0;
  const gcAsk = () => {
    // (not while Game Center is still answering the launch sign-in: no answer yet means it's busy)
    if (!IOS || gcOn() || !window.GC || !window.GC.retry || !window.GC.info || Date.now() - gcAskT < 30e3) return;
    gcAskT = Date.now(); window.GC.retry().catch(() => {}).finally(() => refresh());
  };
  addEventListener('gc-auth', () => join());
  addEventListener('gc-state', () => refresh());
  // Why Game Center / Play Games isn't signed in (the platform's own message where there is one), with Try again.
  const gcWhy = () => {
    const i = (window.GC && window.GC.info) || {};
    if (i.waitingForSheet) return IOS ? 'Opening Game Center sign-in…' : PN + ' wants to show a sign-in screen. Tap Try again.';
    // Game Center won't show its sign-in screen again in this app after it was closed once (GKError 2),
    // so Try again can't help: the player signs in from the Settings app instead.
    if (!AND && (i.code === 2 || i.code === 6)) return 'Game Center isn\u2019t signed in. Open the <b>Settings app → Game Center</b> on this device and sign in, then come back to the game.';
    if (!AND && i.code === 15) return 'Game Center doesn\u2019t recognise this version of the game yet. Please update the game from the App Store.';
    if (i.error) return PN + ' says: “' + esc(i.error) + '”';
    return window.GC && window.GC.info ? PN + ' isn\u2019t signed in for this game yet.' : 'Connecting to ' + PN + '…';
  };
  const retryBtn = (id) => (!IOS && window.GC && window.GC.retry ? `<button id=${id}>Try again</button>` : '');
  const wireRetry = (root, id) => { const b = root.querySelector('#' + id); if (b) b.onclick = () => { b.disabled = true; b.textContent = 'Trying…'; window.GC.retry().finally(() => refresh()); }; };
  d.addEventListener('visibilitychange', () => { if (!d.hidden && !tok) { join(); gcAsk(); } });

  // ---- rankings window: who you are, or how to join ---------------------------
  const baseShow = window.lbShow;
  window.lbShow = function () {
    const r = baseShow.apply(this, arguments);
    const row = d.querySelector('#lbm .lbn');
    if (row) {
      const gcb = gcOn() && !AND ? '<button id=ssgc>Game Center</button>' : '';
      if (viewOnly()) row.innerHTML = `<div class=ssme>The top players worldwide. Posting your own scores from Android is coming soon.</div>`;
      else if (off()) row.innerHTML = IOS ? `<div class=ssme>You've been removed from Global Rankings. You'll join again automatically next time you open the game.</div>` : `<div class=ssme>You're not in Global Rankings.</div><button id=ssjn>Join</button>`;
      else if (tok && me) row.innerHTML = `<div class=ssme>Playing as <b>${esc(me.nick || '')}</b></div>${gcb}`;
      else if (gcOn()) { row.innerHTML = joinErr ? (IOS ? `<div class=ssme>Joining Global Rankings… (trying again automatically: ${esc(joinErr)})</div>${gcb}` : `<div class=ssme>Couldn't join Global Rankings (${esc(joinErr)}).</div><button id=ssjr>Try again</button>${gcb}`) : `<div class=ssme>Joining Global Rankings…</div>${gcb}`; const jr = row.querySelector('#ssjr'); if (jr) jr.onclick = () => { jr.disabled = true; join(); }; }
      else { row.innerHTML = `<div class=ssme>${gcWhy()} Your scores post ${IOS ? 'automatically' : 'once you\'re signed in to ' + PN}.</div>${retryBtn('ssgr')}`; wireRetry(row, 'ssgr'); }
      const g = row.querySelector('#ssgc'); if (g) g.onclick = () => { try { window.GCP.showLeaderboard({}); } catch (_) {} };
      const jn = row.querySelector('#ssjn'); if (jn) jn.onclick = () => { ls.del('ss_lb_off'); join(); refresh(); };
    }
    pull(); if (!tok) { join(); gcAsk(); }
    return r;
  };
  const baseRender = window.lbRender;
  window.lbRender = function () {
    const r = baseRender.apply(this, arguments);
    const f = d.getElementById('lbf');
    if (f) f.textContent = f.textContent.replace(' View-only access: ask for Contributor access to post your score.', tok ? '' : viewOnly() ? ' Posting scores from Android is coming soon.' : ' Sign in to ' + PN + ' to post your scores.');
    return r;
  };

  // ---- Settings: rankings section with "Remove me" ----------------------------
  let delArm = 0;
  const baseSet = window.renderSet;
  window.renderSet = function () {
    const r = baseSet.apply(this, arguments);
    const e = d.getElementById('setm'), dataBox = e && e.querySelector('.spd');
    if (!dataBox || viewOnly()) return r;
    const box = d.createElement('div'); box.className = 'spd ssacc';
    if (off() && IOS) {
      box.innerHTML = `<b>Global Rankings</b><div class=ssme>You've been removed from Global Rankings. You'll join again automatically next time you open the game.</div>`;
    } else if (off()) {
      box.innerHTML = `<b>Global Rankings</b><div class=ssme>You're not in Global Rankings.</div><div class=ssrow><button class=ssb2 id=ssjn2>Join Global Rankings</button></div>`;
      box.querySelector('#ssjn2').onclick = () => { ls.del('ss_lb_off'); join(); renderSet(); };
    } else if (tok && me) {
      box.innerHTML = `<b>Global Rankings</b><div class=ssme>Playing as <b>${esc(me.nick || '')}</b> (your ${PN} name).</div><div class=ssrow><button class="ssb2 ssdel" id=ssrm>${delArm ? 'Tap again to remove' : 'Remove me from Global Rankings'}</button></div><small>Removes your name and scores from Global Rankings. Your progress in the game stays.${IOS ? ' You\u2019ll join again automatically next time you open the game.' : ''}</small>`;
      box.querySelector('#ssrm').onclick = async () => {
        if (!delArm) { delArm = 1; renderSet(); setTimeout(() => { delArm = 0; }, 5000); return; }
        delArm = 0; let ok = false; try { ok = (await api('POST', '/me/delete', {})).s === 200; } catch (_) {}
        if (ok) { ls.set('ss_lb_off', '1'); tok = null; me = null; ls.del('ss_tok'); ls.del('ss_me'); docs = docs.filter((x) => x.id !== lbUid); link(); toast('Removed from Global Rankings'); }
        else toast("Couldn't remove right now. Check your connection and try again.");
      };
    } else {
      box.innerHTML = `<b>Global Rankings</b><div class=ssme>${gcOn() ? (joinErr ? (IOS ? 'Joining… (trying again automatically)' : 'Couldn\u2019t join: ' + esc(joinErr)) : 'Joining…') : gcWhy() + ' Your scores post to Global Rankings ' + (IOS ? 'automatically.' : 'once you\u2019re signed in to ' + PN + '.')}</div>${gcOn() || IOS ? '' : '<div class=ssrow>' + retryBtn('ssgr2').replace('<button', '<button class=ssb2') + '</div>'}`;
      wireRetry(box, 'ssgr2');
      gcAsk();
    }
    dataBox.parentNode.insertBefore(box, dataBox);
    return r;
  };
  function refresh() {
    try { if (setOpen) renderSet(); } catch (_) {}
    try { if (lbOpen) lbShow(); } catch (_) {}
    try { const e = d.getElementById('rkb'); if (e) e.textContent = lbTxt(); } catch (_) {}
  }

  const css = d.createElement('style');
  css.textContent = `.ssacc .ssme,#lbm .ssme{font-size:13px;line-height:1.35;margin:4px 0;flex:1}
#lbm .lbn{align-items:center;flex-wrap:wrap}
.ssacc .ssrow{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}
.ssacc .ssb2{border:0;border-radius:10px;font-family:inherit;font-weight:900;font-size:12px;color:#fff;background:#4d6f93;box-shadow:0 3px 0 #3a5673;padding:8px 12px}
.ssacc .ssdel{background:#7a3a3a;box-shadow:0 3px 0 #552525}
#sstoast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);transform:translateX(-50%);z-index:96;max-width:calc(100% - 32px);box-sizing:border-box;padding:10px 16px;border-radius:14px;background:rgba(19,40,61,.95);color:#fff;font:800 13px/1.35 system-ui,-apple-system,sans-serif;border:2px solid #ffd23d;text-align:center;pointer-events:none}`;
  d.head.appendChild(css);
  let toastT = 0;
  function toast(msg) {
    let e = d.getElementById('sstoast');
    if (!e) { e = d.createElement('div'); e.id = 'sstoast'; e.setAttribute('role', 'status'); d.body.appendChild(e); }
    e.textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 3800);
  }

  link();
  if (gcOn()) join();
  // iPhone/iPad: if Game Center's launch sign-in didn't work, ask again by itself (and again on every return to the game)
  if (IOS) { addEventListener('gc-state', () => setTimeout(gcAsk, 3000)); }
})();
