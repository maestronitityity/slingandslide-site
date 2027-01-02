// Native app glue for Sling & Slide: real in-app purchases (StoreKit / Google Play)
// and Game Center leaderboards. Loaded after the game script.
//
// In a normal browser this file does nothing, so the game keeps its test shop and
// local leaderboard for development and the claude.ai preview.
(() => {
  'use strict';
  const C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;

  const platform = C.getPlatform();
  const NP = C.registerPlugin('NativePurchases');
  // GameCenter is part of this app (GameCenterPlugin.swift, registered in MainViewController)
  // rather than an npm plugin, and Capacitor doesn't list app-registered plugins for the
  // web page, so registerPlugin() alone reports it as "not implemented". Describe it
  // ourselves (same shape Capacitor generates) before registering.
  if (platform === 'ios') {
    const H = (C.PluginHeaders = C.PluginHeaders || []);
    if (!H.some((h) => h.name === 'GameCenter')) {
      H.push({ name: 'GameCenter', methods: [
        ...['authenticate', 'status', 'submitScore', 'showLeaderboard', 'identity', 'requestReview', 'reportAchievements', 'showAchievements', 'storeVersion', 'openStore', 'removeListener'].map((name) => ({ name, rtype: 'promise' })),
        { name: 'addListener', rtype: 'callback' },
      ] });
    }
  }
  const GCP = platform === 'ios' ? C.registerPlugin('GameCenter') : null;
  // Android: Google Play Games (PlayGamesPlugin.java, registered in MainActivity) does the same job for
  // Global Rankings. Described here too in case Capacitor doesn't list it for the page.
  if (platform === 'android') {
    const H = (C.PluginHeaders = C.PluginHeaders || []);
    if (!H.some((h) => h.name === 'PlayGames')) H.push({ name: 'PlayGames', methods: ['authenticate', 'status', 'identity', 'requestReview', 'unlockAchievements', 'showAchievements', 'storeVersion', 'openStore'].map((name) => ({ name, rtype: 'promise' })) });
  }
  const PGP = platform === 'android' ? C.registerPlugin('PlayGames') : null;

  // ---- Store rating card ---------------------------------------------------
  // Ratings push the game up in App Store / Google Play search. The game calls this after a
  // personal best; we ask at most once every 60 days, and the OS adds its own limit on top.
  window.askReview = () => {
    try {
      const P = platform === 'ios' ? GCP : PGP;
      if (!P) return false;
      const last = +localStorage.getItem('ss_rv') || 0;
      if (Date.now() - last < 60 * 864e5) return false;
      localStorage.setItem('ss_rv', String(Date.now()));
      P.requestReview().catch(() => {});
      return true;
    } catch (e) { return false; }
  };

  // ---- Product and leaderboard IDs (must match App Store Connect) ----------
  const PRE = 'com.slingandslide.game.';
  const PACK_IDS = PACKS.map((p) => PRE + 'gems' + p[0]); // gems80 … gems14000
  const STARTER_ID = PRE + 'starter';
  // Special deals: the ladder is in the game (DEALS). DEALX: what was sold until 1.3.1, for those who paid for one then. DSTEP: which step of the ladder a product is
  const DEAL_IDS = [...DEALS, ...DEALX].map((d) => PRE + d[0]), DSTEP = [...DEALS.map((d, k) => k), ...DEALX.map((d) => d[6])], dealOfId = (id) => id.slice(PRE.length);
  // The Premium Pass: one product for every month. The day of the purchase says which one it is for (bought before the first one begins: for that one)
  const PASS_ID = PRE + 'pass', passMonth = (tx) => { const t = Date.parse((tx && tx.purchaseDate) || ''); return t > 0 ? [psMon(t), PS_1].sort()[1] : ''; };
  const ONCE = [STARTER_ID, ...DEAL_IDS]; // the store sells these once per account; the diamond packs and the pass can be bought again
  const ALL_IDS = [...PACK_IDS, PASS_ID, ...ONCE], ON_SALE = ALL_IDS.slice(0, PACK_IDS.length + 2 + DEALS.length);
  const LB_ALL_TIME = 'best_distance';
  // every run posts its distance and its score to all-time, weekly and daily boards (no hourly boards)
  const LB_DISTANCE = ['best_distance', 'weekly_distance', 'daily_distance'];
  const LB_SCORE = ['best_score', 'weekly_score', 'daily_score'];

  // ---- Helpers -------------------------------------------------------------
  const say = (msg) => {
    try {
      smsg = msg;
      if (st === 'menu' || st === 'over') showMenu(lastMsg);
    } catch (_) {}
  };
  const errText = (e) => String((e && (e.message || e.errorMessage)) || e || 'Unknown error');

  // One question at a time. On Android the plugin has a single connection to Google Play, and every new call ends the one before it: a question asked during a purchase
  // would cut the purchase off from its answer. So every call to the store waits here until the one before it is through.
  let line = Promise.resolve();
  const SLOW = 'The store isn\u2019t answering.';
  const turn = (ask, ms = 25000) => {
    const p = line.then(() => (ms ? Promise.race([ask(), new Promise((_, no) => setTimeout(() => no(new Error(SLOW)), ms))]) : ask()));
    line = p.catch(() => {});
    return p;
  };

  // Transaction IDs already credited, so a purchase can never be granted twice
  // (e.g. if the app closes between paying and finishing the transaction).
  const seen = () => (save.iapTx = Array.isArray(save.iapTx) ? save.iapTx : []);
  const remember = (txId) => {
    if (!txId) return;
    const list = seen();
    list.push(String(txId));
    if (list.length > 200) list.splice(0, list.length - 200);
  };

  let got = 0; // how many purchases were handed over since the start
  function grant(productId, txId, tx) {
    if (txId && seen().includes(String(txId))) return false;
    const i = PACK_IDS.indexOf(productId);
    let msg = null;
    if (i >= 0) {
      save.gems += PACKS[i][0];
      msg = '+' + PACKS[i][0].toLocaleString() + ' 💎';
    } else if (productId === STARTER_ID) {
      if (!save.st1) {
        save.gems += 200;
        save.coins += 10000;
        save.st1 = true;
        msg = 'Starter Pack: +200 💎 +10,000 🪙';
      }
    } else if (DEAL_IDS.includes(productId)) {
      const k = DSTEP[DEAL_IDS.indexOf(productId)];
      if (k >= (save.dn | 0)) dealGive(dealOfId(productId)); // draws it, keeps it and shows it (after a run, if one is going on). A step this save has already had is never given twice
    } else if (productId === PASS_ID) {
      passGive('pass' + passMonth(tx));
    } else {
      return false; // unknown product: leave the transaction alone
    }
    remember(txId); got++;
    try { fxOk = 1; } catch (_) {}
    persist();
    if (msg) say(msg);
    return true;
  }

  async function finish(tx) {
    if (!tx || !tx.transactionId) return;
    try {
      if (platform === 'ios') {
        await turn(() => NP.finishTransaction({ transactionId: tx.transactionId }));
      } else if (tx.purchaseToken) {
        // Google Play: diamond packs are consumed so they can be bought again;
        // the Starter Pack and the Special deals are acknowledged instead: once per account.
        await turn(() => NP[ONCE.includes(tx.productIdentifier) ? 'acknowledgePurchase' : 'consumePurchase']({ purchaseToken: tx.purchaseToken }));
      }
    } catch (_) {}
  }

  // ---- Haptics (iOS Taptic Engine / Android vibration) -----------------------
  // The game calls hap(kind); this maps each kind to the phone's own haptic patterns.
  {
    const HP = C.registerPlugin('Haptics');
    const imp = (style) => HP.impact({ style }).catch(() => {});
    const note = (type) => HP.notification({ type }).catch(() => {});
    const seq = (styles, gap) => styles.forEach((st, i) => setTimeout(() => imp(st), i * gap));
    // Android: the plugin's impacts are 43-60 ms buzzes, which feel mushy and blur together during
    // the slingshot ticks and the rocket's pulses. Short one-shot pulses feel like iPhone taps.
    if (platform === 'android') {
      const vib = (ms) => HP.vibrate({ duration: ms }).catch(() => {});
      const pat = (ms, gap) => ms.forEach((m, i) => setTimeout(() => vib(m), i * gap));
      const MS = { tick: 8, light: 14, medium: 24, heavy: 40 };
      window.HAPTIC = (k, n) => {
        if (MS[k]) return vib(MS[k]);
        switch (k) {
          case 'success': return pat([18, 30], 90);
          case 'warning': return pat([30, 30], 110);
          case 'error': return pat([40, 40, 60], 100);
          case 'buzz': return pat([14, 14, 24], 110);
          case 'rumble': { // n heavy hits, plus a longer rumble once it gets serious
            const c = Math.max(1, Math.min(8, n | 0));
            pat(Array(c).fill(40), 120);
            if (c >= 3) setTimeout(() => vib(Math.min(700, 120 * c)), 120 * c);
            return;
          }
        }
      };
    } else
    window.HAPTIC = (k, n) => {
      switch (k) {
        case 'tick': case 'light': return imp('LIGHT');
        case 'medium': return imp('MEDIUM');
        case 'heavy': return imp('HEAVY');
        case 'success': return note('SUCCESS');
        case 'warning': return note('WARNING');
        case 'error': return note('ERROR');
        case 'buzz': return seq(['LIGHT', 'LIGHT', 'MEDIUM'], 110);
        case 'rumble': { // n heavy hits, plus a longer rumble once it gets serious
          const c = Math.max(1, Math.min(8, n | 0));
          seq(Array(c).fill('HEAVY'), 120);
          if (c >= 3) HP.vibrate({ duration: Math.min(700, 120 * c) }).catch(() => {});
          return;
        }
      }
    };
  }

  // ---- App version (shown at the bottom of Settings) ---------------------
  C.registerPlugin('App').getInfo()
    .then((i) => { window.APP_VER = i.version + ' (' + i.build + ')'; try { if (setOpen) renderSet(); } catch (_) {} })
    .catch(() => {});

  // ---- Pause when the phone takes over -------------------------------------
  // A call, Control Centre, the app switcher: the page itself is not told about these, because it stays visible underneath.
  // gamePause() only does something during a run.
  C.registerPlugin('App').addListener('appStateChange', (s) => { try { if (s && s.isActive === false) gamePause(); } catch (_) {} }).catch(() => {});

  // ---- Links into the game --------------------------------------------------
  // slingandslide://slide-off is behind the Open button of an event in the App Store: it shows this month's ranking (rankOpen in index.html).
  // The app is also told when the link itself started it. Anybody can make such links, so this one address is the only one that does anything.
  C.registerPlugin('App').addListener('appUrlOpen', (e) => { try { if (/^slingandslide:\/\/slide-off\/?$/i.test(String((e && e.url) || ''))) rankOpen(); } catch (_) {} }).catch(() => {});

  // ---- Android back button -------------------------------------------------
  // Registering a listener stops Capacitor's default (which closes the app).
  // Back closes whatever is on top, pauses a run, and only leaves the app from
  // the main garage screen, where it minimises like a normal Android game.
  if (platform === 'android') {
    const AppP = C.registerPlugin('App');
    const $ = (id) => document.getElementById(id);
    window.onBack = () => {
      try {
        const rs = $('rsum');
        if ($('udm')) { AppP.minimizeApp().catch(() => AppP.exitApp()); return; }
        if ($('wnm')) { wnClose(); return; }
        if (rs) { if (!rs.classList.contains('out')) { rs.classList.add('out'); setTimeout(() => rs.remove(), 300); } return; }
        if ($('gm')) { gmClose(); return; }
        if ($('lbm')) { lbHide(); return; }
        if (setOpen) { toggleSet(); return; }
        if (st === 'run') { if (gPause) gameResume(); else gamePause(); return; }
        if (st === 'idle') { enterMenu(''); return; }
        if (st === 'menu') {
          if (tab !== 'garage') { setTab('garage'); return; }
          AppP.minimizeApp().catch(() => AppP.exitApp());
        }
        // countdown, power-up pick and crash animation: ignore back
      } catch (_) {}
    };
    AppP.addListener('backButton', () => window.onBack()).catch(() => {});
  }

  // ---- In-app purchases ----------------------------------------------------
  const IAP = (window.IAP = { native: true, ready: false, busy: false, starterPrice: null, deals: {}, passPrice: '' });

  NP.configure({ autoFinishTransactions: false }).catch(() => {});

  // Purchases completed outside the buy button arrive here: Ask to Buy, a payment that came through later (cash), the app was closed in the middle of one.
  const arrived = async (tx) => {
    if (!tx || !ALL_IDS.includes(tx.productIdentifier) || tx.revocationDate) return;
    grant(tx.productIdentifier, tx.transactionId, tx);
    await finish(tx);
  };
  NP.addListener('transactionUpdated', arrived).catch(() => {});
  // Google Play never tells us, and the App Store may tell before this page listens. So the game also asks: what is paid for, but not handed over yet?
  const recover = () => turn(() => NP.getUnfinishedTransactions()).then(async (r) => { for (const tx of (r && r.transactions) || []) await arrived(tx); }).catch(() => {});

  // Show the store's real, localised prices (e.g. "A$1.49") instead of the
  // placeholder dollar prices in the game.
  const prices = () => turn(() => NP.getProducts({ productIdentifiers: ON_SALE, productType: 'inapp' }))
    .then(({ products }) => {
      // the same prices as numbers, for the sign on the deals (dealWorth): only if the store tells all of them, in one currency
      const num = (p) => (p && p.price > 0 && p.currencyCode ? +p.price : 0), cur = new Set((products || []).map((p) => p.currencyCode));
      PKV = PACK_IDS.map((id) => (cur.size === 1 ? num((products || []).find((p) => p.identifier === id)) : 0));
      DV = Object.fromEntries((products || []).filter((p) => DEAL_IDS.includes(p.identifier)).map((p) => [dealOfId(p.identifier), num(p)]));
      if (cur.size === 1) { const c = [...cur][0]; IAP.money = (v) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(v); } catch (_) { return c + ' ' + v.toFixed(2); } }; }
      for (const p of products || []) {
        const i = PACK_IDS.indexOf(p.identifier);
        if (i >= 0 && p.priceString) PACKS[i][1] = p.priceString;
        if (p.identifier === STARTER_ID && p.priceString) IAP.starterPrice = p.priceString;
        if (p.identifier === PASS_ID && p.priceString) IAP.passPrice = p.priceString; // without a price there is only the free side
        const k = DEAL_IDS.indexOf(p.identifier);
        if (k >= 0 && p.priceString) IAP.deals[dealOfId(p.identifier)] = p.priceString; // without a price there is no Deals button
      }
      IAP.ready = !!(products && products.length);
      try { if (st === 'menu' && (tab === 'shop' || tab === 'garage')) showMenu(lastMsg); } catch (_) {}
    })
    .catch(() => {});

  // The country of the player's store account (two letters on Android, three on iOS). In some countries the prize machine is switched off (setCC in index.html).
  const country = () => turn(() => NP.getStorefront()).then((s) => setCC(s && s.countryCode), () => {});

  // At the start, and whenever the player comes back to the game: prices (if there was no connection before), the country (it can be changed in the phone's settings), and
  // what was paid for in the meantime. During a purchase nothing is asked. If its answer hasn't come 15 seconds after the player is back, it isn't coming any more (lost)
  let lost = null, backT = 0;
  const ask = () => { if (!IAP.ready) prices(); country(); recover(); };
  ask();
  C.registerPlugin('App').addListener('appStateChange', (s) => {
    clearTimeout(backT);
    if (!s || !s.isActive) return;
    if (IAP.busy) backT = setTimeout(() => { if (lost) lost(); }, 15000); else ask();
  }).catch(() => {});

  const bought = async (now) => ((await turn(() => NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: now }))).purchases || []).filter((t) => t && !t.revocationDate);
  const owned = async () => (await bought(true)).map((t) => t.productIdentifier);
  const owns = (id) => owned().then((l) => l.includes(id), () => false);

  // tell: where a problem is shown (the Shop's own line, unless a window says otherwise)
  IAP.buy = async (productId, tell = say) => {
    if (IAP.busy) return;
    IAP.busy = true;
    let gone = 0;
    try {
      const tx = await turn(() => {
        const answer = NP.purchaseProduct({
          productIdentifier: productId,
          productType: 'inapp',
          quantity: 1,
          isConsumable: !ONCE.includes(productId),
          autoAcknowledgePurchases: false,
        });
        answer.then((t) => { if (gone) arrived(t); }, () => {}); // it did come after all
        return Promise.race([answer, new Promise((_, no) => { lost = () => { gone = 1; no(new Error(SLOW)); }; })]);
      }, 0);
      if (tx && tx.productIdentifier) {
        grant(tx.productIdentifier, tx.transactionId, tx);
        await finish(tx);
      }
    } catch (e) {
      const m = errText(e);
      if (/cancel/i.test(m + ' ' + ((e && e.code) || ''))) return; // (Google Play says it in the code only)
      if (/pending/i.test(m)) { tell('Your payment is on its way. You get everything as soon as it arrives.'); return; }
      const n = got; await recover(); if (got > n) return; // it was paid for after all, now or an earlier time
      // this deal was bought before with this account, but this save doesn't know it (a new phone, or progress was reset): it is given, nothing is charged
      const k = DSTEP[DEAL_IDS.indexOf(productId)]; if (k >= (save.dn | 0) && (await owns(productId))) { dealGive(dealOfId(productId)); return; }
      tell('Purchase didn’t go through: ' + m);
    } finally {
      lost = null;
      IAP.busy = false;
    }
  };

  // The months of the Premium Pass that this account has paid for and this save doesn't know (a new phone, or progress was reset). Only the App Store remembers them: there
  // the pass is a non-renewing subscription, as Apple wants it for battle passes. The same order as when they were bought: a second one in the same month was for the next one
  const passes = async () => {
    const S = new Set(), day = (t) => Date.parse(t.purchaseDate) || 0;
    for (const t of (await bought(false)).filter((t) => t.productIdentifier === PASS_ID && day(t)).sort((a, b) => day(a) - day(b))) { let m = passMonth(t); while (S.has(m)) m = psNext(m); S.add(m); }
    return [...S];
  };

  // Apple requires a way to restore what can be restored (the Starter Pack, the Special deals, and the Premium Pass).
  IAP.restore = async () => {
    if (IAP.busy) return;
    IAP.busy = true;
    say('Restoring purchases…');
    try {
      await turn(() => NP.restorePurchases());
      await recover();
      const have = await owned(), back = [], pass = platform === 'ios' ? await passes() : [];
      if (have.includes(STARTER_ID) && !save.st1) {
        save.st1 = true;
        persist();
        back.push('Starter Pack');
      }
      DEAL_IDS.map((id, i) => [id, DSTEP[i]]).sort((a, b) => a[1] - b[1]).forEach(([id, k]) => { if (!have.includes(id) || k < (save.dn | 0)) return; dealGive(dealOfId(id)); back.push(dealAll(dealOf(dealOfId(id)))); });
      const more = pass.filter((m) => PS_M[m] && !psPaid(m)).sort(); // (a month that is over gives its first look back, the running one all of Premium)
      if (more.length) { for (const m of more) passGive('pass' + m); back.push('Premium Pass'); }
      say(back.length ? back.join(' and ') + ' restored' : pass.length || ONCE.some((id) => have.includes(id)) ? 'Purchases are up to date' : 'Nothing to restore');
    } catch (e) {
      say('Restore failed: ' + errText(e));
    } finally {
      IAP.busy = false;
    }
  };

  // Route the shop's buttons to the real store.
  window.testBuy = (i) => IAP.buy(PACK_IDS[i]);
  window.buyStarter = () => { if (!save.st1) IAP.buy(STARTER_ID); };
  IAP.buyDeal = () => IAP.buy(PRE + dealId(), (m) => { if (document.getElementById('lbm')) dealShow(m); else say(m); });
  IAP.buyPass = () => IAP.buy(PASS_ID, (m) => { if (document.getElementById('lbm')) psShow(1, m); else say(m); });
  try { if (st === 'menu') showMenu(lastMsg); } catch (_) {} // the page was drawn before it knew that real prices are coming

  const offline = () => { try { return !!offPlay; } catch (_) { return false; } };

  // ---- Game Center leaderboards (iOS) --------------------------------------
  const GC = (window.GC = { ok: false });
  if (GCP) {
    const submit = (score, ids) => {
      if (!GC.ok || !(score > 0)) return;
      GCP.submitScore({ leaderboardIds: ids, score: Math.floor(score) }).catch(() => {});
    };

    window.GCP = GCP; // used by rankings.js
    // GC.info keeps Game Center's last answer (error text etc.) for the rankings screen.
    const authed = (r) => { const was = GC.ok; GC.info = r || null; GC.ok = !!(r && r.authenticated); dispatchEvent(new Event(GC.ok && !was ? 'gc-auth' : 'gc-state')); };
    // Never wait forever: if Game Center doesn't answer, say so (the rankings screen shows it with Try again).
    const NO_ANSWER = { authenticated: false, error: 'Game Center isn\u2019t answering. Close the game fully and open it again.' };
    const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
    // authenticate can rightly wait while Apple's sign-in screen is up, so ask status (always instant) before giving up
    const check = () => within(GCP.status(), 6000).then(authed).catch(() => { if (!GC.ok) authed(NO_ANSWER); });
    GC.retry = () => within(GCP.authenticate({ retry: true }), 15000).then(authed).catch((e) => (String(e && e.message) === 'timeout' ? check() : authed({ authenticated: false, error: String((e && e.message) || e) })));
    setTimeout(() => { if (!GC.info) check(); }, 12000);
    // Sign-in can finish after launch without telling us (or need the app on screen): check again when the game comes back.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !GC.ok) GCP.status().then(authed).catch(() => {}); });
    GCP.addListener('authChanged', authed).catch(() => {});
    GCP.authenticate()
      .then((r) => {
        authed(r);
        if (!GC.ok) setTimeout(() => { if (!GC.ok) GCP.status().then(authed).catch(() => {}); }, 4000);
        // Carry over the best distance and best score set before Game Center was signed in.
        if (GC.ok) { submit(save.best, [LB_ALL_TIME]); submit(save.bs, ['best_score']); }
      })
      .catch((e) => authed({ authenticated: false, error: String((e && e.message) || e) }));

    // Post every finished run; Game Center keeps each player's best.
    const origEnd = window.end;
    window.end = function () {
      let runDist = 0, runScore = 0;
      try { runDist = trip; runScore = score; } catch (_) {} // every metre of the run (road, clouds, Space); read first: end() resets it for the next run
      const r = origEnd.apply(this, arguments);
      if (offline()) return r; // outdated app, player chose Play offline: highscores not counted
      submit(runDist, LB_DISTANCE);
      submit(runScore, LB_SCORE);
      return r;
    };
    // The 🏆 button opens the game's Global Rankings (rankings.js), which has a
    // Game Center button for Apple's leaderboards.
  } else if (PGP) {
    // ---- Google Play Games (Android) ----------------------------------------
    // Only used to join Global Rankings with the player's Play Games name (no Play Games leaderboards).
    // A build without Play Games set up answers configured: false, and rankings stay view-only.
    const authed = (r) => { const was = GC.ok; GC.info = r || null; GC.ok = !!(r && r.authenticated); dispatchEvent(new Event(GC.ok && !was ? 'gc-auth' : 'gc-state')); };
    PGP.authenticate()
      .then((r) => {
        if (!r || !r.configured) return;
        window.GCP = { identity: () => PGP.identity() }; // used by rankings.js
        GC.retry = () => PGP.authenticate({ retry: true }).then(authed).catch((e) => authed({ authenticated: false, error: String((e && e.message) || e) }));
        document.addEventListener('visibilitychange', () => { if (!document.hidden && !GC.ok) PGP.status().then(authed).catch(() => {}); });
        authed(r);
      })
      .catch(() => {});
  }

  // ---- New version popup ---------------------------------------------------
  // Asks the store which version players can get now: iPhone reads the App Store's public listing, Android
  // asks Google Play itself. A newer one shows the update popup (updSet in index.html). It is remembered, so
  // the popup also shows with no internet; the game then offers Play offline (highscores not counted).
  {
    const P = GCP || PGP, KEY = 'ss_upd', AppV = C.registerPlugin('App');
    const cmp = (a, b) => { const x = String(a).split('.'), y = String(b).split('.'); for (let i = 0; i < 4; i++) { const n = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0); if (n) return n; } return 0; };
    const SETTLE = 3 * 36e5; // a new App Store version takes a while to reach every phone: wait 3 h before asking for it
    let me = null, last = 0;
    const newer = (u) => !!u && !!me && (platform === 'ios' ? !!u.v && cmp(u.v, me.version) > 0 : u.code > (parseInt(me.build, 10) || 0));
    const put = (u) => { try { if (u) localStorage.setItem(KEY, JSON.stringify(u)); else localStorage.removeItem(KEY); } catch (_) {} };
    const tell = (u) => { try { updSet(newer(u) ? { v: u.v || '', go: () => P.openStore().catch(() => {}) } : null); } catch (_) {} };
    const ask = async () => {
      last = Date.now();
      let r = null;
      try { r = await P.storeVersion(); } catch (_) { return; } // no internet: keep what we knew
      let u;
      if (platform === 'ios') { if (!r || !r.version) return; u = Date.now() - (+r.released || 0) < SETTLE ? null : { v: r.version }; }
      else { if (!r || typeof r.available !== 'boolean') return; u = r.available ? { code: +r.code || 0 } : null; }
      if (!newer(u)) u = null;
      put(u); tell(u);
    };
    AppV.getInfo().then((i) => {
      me = i;
      let u = null; try { u = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {}
      if (newer(u)) tell(u); else put(null);
      ask();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 18e5) ask(); });
    }).catch(() => {});
  }

  // ---- Achievements (Game Center / Google Play Games) --------------------------
  // The store achievements mirror the in-game Awards (ACH in index.html, store/achievements.json).
  // Each is unlocked when earned, and everything already earned is re-sent whenever the player signs in.
  // Play Games ids come from Play Console (scripts/play-achievements.mjs prints this map).
  const PG_ACH = {'h20':'CgkI9Oaj5dAMEAIQEA','h40':'CgkI9Oaj5dAMEAIQFA','h60':'CgkI9Oaj5dAMEAIQAw','h80':'CgkI9Oaj5dAMEAIQFg','h100':'CgkI9Oaj5dAMEAIQBw','v50':'CgkI9Oaj5dAMEAIQDA','v60':'CgkI9Oaj5dAMEAIQCg','v70':'CgkI9Oaj5dAMEAIQFw','v80':'CgkI9Oaj5dAMEAIQBA','v90':'CgkI9Oaj5dAMEAIQCQ','v100':'CgkI9Oaj5dAMEAIQCw','v150':'CgkI9Oaj5dAMEAIQBQ','v200':'CgkI9Oaj5dAMEAIQFQ','v250':'CgkI9Oaj5dAMEAIQEw','v300':'CgkI9Oaj5dAMEAIQDQ','v350':'CgkI9Oaj5dAMEAIQEg','v400':'CgkI9Oaj5dAMEAIQAg','v500':'CgkI9Oaj5dAMEAIQGA','asky':'CgkI9Oaj5dAMEAIQDg','a5':'CgkI9Oaj5dAMEAIQBg','a10':'CgkI9Oaj5dAMEAIQCA','a20':'CgkI9Oaj5dAMEAIQEQ','a35':'CgkI9Oaj5dAMEAIQDw','a50':'CgkI9Oaj5dAMEAIQGQ','a75':'CgkI9Oaj5dAMEAIQGg','a100':'CgkI9Oaj5dAMEAIQHA','a150':'CgkI9Oaj5dAMEAIQHg','a200':'CgkI9Oaj5dAMEAIQIQ','a500':'CgkI9Oaj5dAMEAIQIw','b10':'CgkI9Oaj5dAMEAIQJA','b100':'CgkI9Oaj5dAMEAIQJQ','b500':'CgkI9Oaj5dAMEAIQIg','m10':'CgkI9Oaj5dAMEAIQHQ','m100':'CgkI9Oaj5dAMEAIQHw','m500':'CgkI9Oaj5dAMEAIQGw','r5':'CgkI9Oaj5dAMEAIQIA','r25':'CgkI9Oaj5dAMEAIQLw','r100':'CgkI9Oaj5dAMEAIQLQ','u1':'CgkI9Oaj5dAMEAIQJw','u10':'CgkI9Oaj5dAMEAIQKA','u40':'CgkI9Oaj5dAMEAIQKQ','s1':'CgkI9Oaj5dAMEAIQMA','s25':'CgkI9Oaj5dAMEAIQLA','sb1':'CgkI9Oaj5dAMEAIQMQ','p5':'CgkI9Oaj5dAMEAIQKg','p10':'CgkI9Oaj5dAMEAIQJg','p16':'CgkI9Oaj5dAMEAIQLg','p25':'CgkI9Oaj5dAMEAIQKw'};
  const sendAch = (ids) => {
    if (!GC.ok || !ids || !ids.length) return;
    if (GCP) GCP.reportAchievements({ ids: ids.map((id) => 'ss_ach_' + id) }).catch(() => {});
    else if (PGP) { const pg = ids.map((id) => PG_ACH[id]).filter(Boolean); if (pg.length) PGP.unlockAchievements({ ids: pg }).catch(() => {}); }
  };
  const earned = () => { try { return ACH.filter((a) => achHave(a.id)).map((a) => a.id); } catch (_) { return []; } };
  addEventListener('gc-auth', () => sendAch(earned()));
  window.nativeAch = (id) => sendAch([id]);
  if (GCP || PGP) {
    window.nativeAchName = GCP ? 'Game Center' : 'Google Play Games';
    window.showNativeAch = () => { const P = GCP || PGP; if (GC.ok) P.showAchievements().catch(() => {}); };
  }
})();
