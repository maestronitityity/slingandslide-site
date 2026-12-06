// Sling & Slide web shop API (Cloudflare Worker).
//
// The browser game never sees the Stripe key and never decides what a purchase is
// worth: prices and rewards live here. Flow:
//   POST /checkout {item, device}  -> Stripe Checkout session (card is only authorised)
//   POST /claim    {id, device}    -> checks the session, then
//        Australian card -> captures the payment and returns the reward
//        other card      -> cancels the authorisation (player is not charged)
// Because the money is only captured when the player's own game collects the reward,
// an abandoned or failed return never charges anyone (Stripe drops the hold).
// Claiming again with the same device returns the same reward, and the game
// ignores sessions it has already credited, so retries are safe.

import { Hub, verifyGoogle, gcCheck, verifyPlayGames } from './accounts.js';
export { Hub };

export const ITEMS = {
  p0: { name: '80 Diamonds', aud: 99, gems: 80, coins: 0 },
  p1: { name: '500 Diamonds', aud: 499, gems: 500, coins: 0 },
  p2: { name: '1,200 Diamonds', aud: 999, gems: 1200, coins: 0 },
  p3: { name: '3,000 Diamonds', aud: 1999, gems: 3000, coins: 0 },
  p4: { name: '6,500 Diamonds', aud: 4999, gems: 6500, coins: 0 },
  p5: { name: '14,000 Diamonds', aud: 9999, gems: 14000, coins: 0 },
  starter: { name: 'Starter Pack', aud: 299, gems: 200, coins: 10000, once: true },
};

const ALLOWED_ORIGINS = [
  'https://slingandslide.com',
  'https://www.slingandslide.com',
  'https://maestronitityity.github.io',
  'capacitor://localhost', // iPhone/iPad app
  'https://localhost', // Android app
];
const SITE = 'https://slingandslide.com/play/';
const COUNTRIES = ['AU'];
const DEVICE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

const modeOf = (key) => (/^(sk|rk)_live_/.test(key || '') ? 'live' : 'test');

function cors(origin, env) {
  const extra = (env.EXTRA_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = ALLOWED_ORIGINS.includes(origin) || extra.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

// Minimal Stripe REST client (form encoded, no SDK needed in a Worker).
function form(obj, prefix, out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

async function stripe(env, method, path, params) {
  const url = `https://api.stripe.com/v1/${path}`;
  const init = {
    method,
    headers: { Authorization: `Bearer ${env.STRIPE_KEY}`, 'Stripe-Version': '2024-06-20' },
  };
  let target = url;
  if (params && method === 'GET') target += `?${form(params)}`;
  else if (params) {
    init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    init.body = form(params).toString();
  }
  const r = await fetch(target, init);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error((body.error && body.error.message) || `Stripe ${r.status}`);
    e.stripe = body.error || {};
    e.status = r.status;
    throw e;
  }
  return body;
}

const reward = (itemId) => {
  const it = ITEMS[itemId];
  return { item: itemId, gems: it.gems, coins: it.coins, once: !!it.once, name: it.name };
};

async function checkout(req, env, h) {
  const b = await req.json().catch(() => ({}));
  const it = ITEMS[b.item];
  if (!it) return json({ error: 'unknown_item' }, 400, h);
  if (!DEVICE_RE.test(b.device || '')) return json({ error: 'bad_device' }, 400, h);
  const base = env.SITE_URL || SITE;
  const s = await stripe(env, 'POST', 'checkout/sessions', {
    mode: 'payment',
    payment_method_types: ['card'], // cards, Apple Pay and Google Pay
    line_items: { 0: { quantity: 1, price_data: { currency: 'aud', unit_amount: it.aud, product_data: { name: `Sling & Slide: ${it.name}` } } } },
    payment_intent_data: {
      capture_method: 'manual',
      description: `Sling & Slide web: ${it.name}`,
      metadata: { app: 'sling-web', item: b.item, device: b.device },
    },
    metadata: { app: 'sling-web', item: b.item, device: b.device },
    success_url: `${base}?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}?shop=cancel`,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    custom_text: { submit: { message: 'Australian cards only for now (you are not charged if your card is from elsewhere). Your items are added to the browser you are playing in.' } },
    locale: 'auto',
  });
  return json({ id: s.id, url: s.url }, 200, h);
}

async function claim(req, env, h) {
  const b = await req.json().catch(() => ({}));
  if (!SESSION_RE.test(b.id || '') || !DEVICE_RE.test(b.device || '')) return json({ error: 'bad_request' }, 400, h);
  let s;
  try {
    s = await stripe(env, 'GET', `checkout/sessions/${b.id}`, { 'expand[]': 'payment_intent.latest_charge' });
  } catch (e) {
    if (e.status === 404) return json({ state: 'gone' }, 200, h);
    throw e;
  }
  const md = s.metadata || {};
  if (md.app !== 'sling-web' || !ITEMS[md.item]) return json({ state: 'gone' }, 200, h);
  if (md.device !== b.device) return json({ state: 'other_device' }, 200, h);
  if (s.status === 'open') return json({ state: 'open' }, 200, h);
  if (s.status === 'expired') return json({ state: 'gone' }, 200, h);
  const pi = s.payment_intent;
  if (!pi || typeof pi !== 'object') return json({ state: 'gone' }, 200, h);

  if (pi.status === 'succeeded') return json({ state: 'paid', reward: reward(md.item) }, 200, h);
  if (pi.status === 'canceled') {
    return json({ state: pi.metadata && pi.metadata.reason === 'country' ? 'country' : 'gone' }, 200, h);
  }
  if (pi.status !== 'requires_capture') return json({ state: 'open' }, 200, h);

  const ch = pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
  const country = ch && ch.payment_method_details && ch.payment_method_details.card && ch.payment_method_details.card.country;
  if (!COUNTRIES.includes(country)) {
    await stripe(env, 'POST', `payment_intents/${pi.id}`, { metadata: { reason: 'country', card_country: country || 'unknown' } });
    await stripe(env, 'POST', `payment_intents/${pi.id}/cancel`, { cancellation_reason: 'abandoned' });
    return json({ state: 'country' }, 200, h);
  }
  let done;
  try {
    done = await stripe(env, 'POST', `payment_intents/${pi.id}/capture`, {});
  } catch (e) {
    // Two claims racing: the other one captured it first.
    const again = await stripe(env, 'GET', `payment_intents/${pi.id}`);
    if (again.status === 'succeeded') return json({ state: 'paid', reward: reward(md.item) }, 200, h);
    throw e;
  }
  if (done.status !== 'succeeded') return json({ state: 'open' }, 200, h);
  return json({ state: 'paid', reward: reward(md.item) }, 200, h);
}

// ---- accounts, cloud saves, rankings (stored in the Hub Durable Object) ----
const hub = (env) => env.HUB.get(env.HUB.idFromName('main'));
async function hubCall(env, op, extra) {
  const r = await hub(env).fetch('https://hub/', { method: 'POST', body: JSON.stringify({ op, ...extra }) });
  return { status: r.status, body: await r.json() };
}
const bearer = (req) => ((req.headers.get('Authorization') || '').match(/^Bearer ([0-9a-f]{64})$/) || [])[1] || null;

async function account(req, env, h, path) {
  if (!env.HUB) return json({ error: 'not_configured' }, 503, h);
  const m = req.method;
  if (m === 'GET' && path === '/lb') {
    const r = await hubCall(env, 'lb_get');
    return json(r.body, r.status, { ...h, 'Cache-Control': 'no-store' });
  }
  if (m === 'GET' && path === '/diag') {
    const r = await hubCall(env, 'diag_get');
    return json(r.body, r.status, { ...h, 'Cache-Control': 'no-store' });
  }
  // The app reports where Game Center sign-in got stuck on the phone (a short code, nothing personal)
  if (m === 'POST' && path === '/diag') {
    const b = await req.json().catch(() => ({}));
    const k = String(b.k || '').replace(/[^\w :.\-]/g, '').slice(0, 50);
    if (k) await hubCall(env, 'diag_note', { body: { k: 'app: ' + k } }).catch(() => {});
    return json({ ok: true }, 200, h);
  }
  // Feedback from the game: stored, then emailed to the game's inbox through FormSubmit (formsubmit.co;
  // the very first message triggers a one-time "activate" email to that inbox).
  // Resends stored messages that were not emailed yet (e.g. before the FormSubmit inbox was activated)
  if (m === 'POST' && path === '/feedback/retry') {
    const r = await hubCall(env, 'fb_unsent');
    const out = [];
    for (const it of (r.body.items || []).slice(0, 5)) out.push(await fbEmail(env, it));
    return json({ tried: out.length, results: out }, 200, h);
  }
  if (m === 'POST' && path === '/feedback') {
    const b = await req.json().catch(() => ({}));
    const msg = String(b.message || '').replace(/\r/g, '').trim().slice(0, 2000);
    if (msg.length < 2) return json({ error: 'empty' }, 400, h);
    const clean = (x, n) => String(x || '').replace(/[^\w .:@+()\-\/]/g, '').slice(0, n);
    const contact = String(b.contact || '').trim().slice(0, 120);
    const ipRaw = req.headers.get('CF-Connecting-IP') || '';
    const ip = ipRaw ? hex8(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fb:' + ipRaw))) : '';
    const rec = { ip, plat: clean(b.platform, 20), ver: clean(b.version, 30), msg, contact };
    const r = await hubCall(env, 'fb_add', { body: rec });
    if (r.status !== 200) return json(r.body, r.status, h);
    await fbEmail(env, { ...rec, t: r.body.t });
    return json({ ok: true }, 200, h);
  }
  if (m === 'POST' && path === '/auth/google') {
    if (!env.GOOGLE_CLIENT_ID) return json({ error: 'not_configured' }, 503, h);
    const b = await req.json().catch(() => ({}));
    const sub = await verifyGoogle(b.credential, env);
    if (!sub) return json({ error: 'bad_token' }, 401, h);
    const r = await hubCall(env, 'login', { sub });
    return json(r.body, r.status, h);
  }
  if (m === 'POST' && path === '/auth/google/redirect') {
    // Google's redirect sign-in (used by the home-screen app, where pop-ups are unreliable):
    // Google posts the token here as a form, and the player is sent back to the game
    // with a session token in the address fragment (never sent to any server).
    const back = (frag) => new Response(null, { status: 303, headers: { Location: (env.SITE_URL || SITE) + '#' + frag, 'Cache-Control': 'no-store' } });
    if (!env.GOOGLE_CLIENT_ID) return back('ss_signin=fail');
    const f = await req.formData().catch(() => null);
    const sub = f && (await verifyGoogle(f.get('credential'), env));
    if (!sub) return back('ss_signin=fail');
    const r = await hubCall(env, 'login', { sub });
    return r.body && r.body.token ? back('ss_tok=' + r.body.token) : back('ss_signin=fail');
  }
  if (m === 'POST' && path === '/auth/gamecenter') {
    const b = await req.json().catch(() => ({}));
    // The reason goes in the error text: the app shows it ("the rankings server said …").
    const v = await gcCheck(b, env).catch(() => ({ why: 'server' }));
    if (!v.sub) { await hubCall(env, 'diag_note', { body: { k: 'gamecenter refused: ' + v.why } }).catch(() => {}); return json({ error: 'bad_token: ' + v.why, why: v.why }, 401, h); }
    const r = await hubCall(env, 'login_gc', { sub: v.sub, body: { name: b.name } });
    await hubCall(env, 'diag_note', { body: { k: 'gamecenter joined' } }).catch(() => {});
    return json(r.body, r.status, h);
  }
  if (m === 'POST' && path === '/auth/playgames') {
    const b = await req.json().catch(() => ({}));
    const v = await verifyPlayGames(b, env).catch(() => null);
    if (!v) { await hubCall(env, 'diag_note', { body: { k: 'playgames refused' } }).catch(() => {}); return json({ error: env.PGS_CLIENT_SECRET ? 'bad_token' : 'not_set_up' }, 401, h); }
    const r = await hubCall(env, 'login_gc', { sub: v.sub, body: { name: v.name } });
    return json(r.body, r.status, h);
  }
  const tok = bearer(req);
  if (!tok) return json({ error: 'signed_out' }, 401, h);
  const body = m === 'GET' ? null : await req.json().catch(() => ({}));
  const op = { 'GET /me': 'me', 'POST /signout': 'signout', 'POST /me/nick': 'nick', 'POST /me/delete': 'delete',
    'GET /save': 'save_get', 'PUT /save': 'save_put', 'POST /lb': 'lb_set' }[m + ' ' + path];
  if (!op) return json({ error: 'not_found' }, 404, h);
  const r = await hubCall(env, op, { tok, body });
  return json(r.body, r.status, h);
}
// Emails one stored feedback message via FormSubmit; records FormSubmit's answer (success or its reason) in /diag.
async function fbEmail(env, rec) {
  let why = '';
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    const e = await fetch('https://formsubmit.co/ajax/' + (env.FEEDBACK_EMAIL || 'slingandslide@gmail.com'), {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://slingandslide.com', Referer: 'https://slingandslide.com/play/', 'User-Agent': 'Mozilla/5.0 (Sling & Slide feedback)' },
      body: JSON.stringify({ _subject: 'Sling & Slide feedback (' + (rec.plat || 'app') + ' ' + (rec.ver || '') + ')', _template: 'box', _captcha: 'false', Platform: rec.plat || '-', Version: rec.ver || '-', 'Reply to': rec.contact || '(not given)', Message: rec.msg }),
    });
    clearTimeout(tm);
    const txt = await e.text(); let ej = {}; try { ej = JSON.parse(txt); } catch (_) {}
    if (e.ok && String(ej.success) === 'true') { await hubCall(env, 'fb_sent', { body: { t: rec.t } }); why = 'sent'; }
    else why = 'HTTP ' + e.status + ' ' + String(ej.message || txt).replace(/\s+/g, ' ').slice(0, 140);
  } catch (err) { why = 'error ' + String(err && err.message || err).slice(0, 80); }
  await hubCall(env, 'diag_note', { body: { k: 'feedback email: ' + why } }).catch(() => {});
  return why;
}
const hex8 = (buf) => [...new Uint8Array(buf)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
const ACCOUNT_PATHS = ['/lb', '/diag', '/feedback', '/feedback/retry', '/auth/google', '/auth/google/redirect', '/auth/gamecenter', '/auth/playgames', '/me', '/me/nick', '/me/delete', '/signout', '/save'];

export default {
  async fetch(req, env) {
    const h = cors(req.headers.get('Origin') || '', env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const { pathname } = new URL(req.url);
    try {
      if (ACCOUNT_PATHS.includes(pathname)) return await account(req, env, h, pathname);
      if (!env.STRIPE_KEY) return json({ error: 'not_configured' }, 503, h);
      if (req.method === 'GET' && pathname === '/config') {
        const items = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, { aud: v.aud }]));
        return json({ mode: modeOf(env.STRIPE_KEY), currency: 'aud', countries: COUNTRIES, items, google: env.GOOGLE_CLIENT_ID || null, accounts: !!env.HUB }, 200, h);
      }
      if (req.method === 'POST' && pathname === '/checkout') return await checkout(req, env, h);
      if (req.method === 'POST' && pathname === '/claim') return await claim(req, env, h);
      return json({ error: 'not_found' }, 404, h);
    } catch (e) {
      console.log('shop error', pathname, e.status || '', e.message);
      return json({ error: 'server' }, 502, h);
    }
  },
};
