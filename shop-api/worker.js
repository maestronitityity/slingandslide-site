// Sling & Slide web shop API (Cloudflare Worker).
//
// The browser game never sees the Stripe key and never decides what a purchase is
// worth: prices and rewards live here. Flow:
//   POST /checkout {item, device}  -> Stripe Checkout session
//   POST /claim    {id, device}    -> checks the session and returns the reward
// There are two checkouts, because other countries want sales tax from a seller's first sale:
//   Australia: we sell. The card is only authorised, and /claim captures the payment when the
//     player's own game collects the reward, so an abandoned return never charges anyone. Only
//     Australian cards: for any other card /claim cancels the authorisation (nothing is charged).
//   Elsewhere: Stripe's Link sells ("Managed Payments", sold through Link). It works out, collects
//     and pays the tax for 3.5% extra, and takes any card. Stripe charges right away here (it can't
//     hold these payments), so the game keeps asking until it has the reward.
// Claiming again with the same device returns the same reward, and the game
// ignores sessions it has already credited, so retries are safe.
//
// guard.js holds what keeps the server usable and fair (request limits, impossible results, names);
// tool.py runs the private tools (what is waiting, show, hide, rename, health).

import { Hub, verifyGoogle, gcCheck, verifyPlayGames } from './accounts.js';
import { visitor, tooMany, adminOk } from './guard.js';
export { Hub };

export const ITEMS = {
  p0: { name: '80 Diamonds', aud: 99, gems: 80, coins: 0 },
  p1: { name: '500 Diamonds', aud: 499, gems: 500, coins: 0 },
  p2: { name: '1,200 Diamonds', aud: 999, gems: 1200, coins: 0 },
  p3: { name: '3,000 Diamonds', aud: 1999, gems: 3000, coins: 0 },
  p4: { name: '6,500 Diamonds', aud: 4999, gems: 6500, coins: 0 },
  p5: { name: '14,000 Diamonds', aud: 9999, gems: 14000, coins: 0 },
  starter: { name: 'Starter Pack', aud: 299, gems: 200, coins: 10000, once: true },
  // Special deals: surprise Legendaries, then surprise Mythics, characters or rides the player doesn't have yet. Each step is a product of its own.
  // The game knows which one is due and how many it holds, draws them, and shows the odds before anybody pays (DEALS in the game).
  ...Object.fromEntries([['legend', 100, 'Surprise Legendary'], ['legend2', 300, '2 Surprise Legendaries'], ['mythic', 500, 'Surprise Mythic'], ['mythic2', 800, '2 Surprise Mythics'], ['mythic3', 1500, '2 More Surprise Mythics'], ['mythic4', 2500, 'Another 2 Surprise Mythics']].map(([id, aud, name]) => [id, { name, aud, gems: 0, coins: 0, deal: 1, not: ['BR', 'BE'] }])),
};

const ALLOWED_ORIGINS = [
  'https://slingandslide.com',
  'https://www.slingandslide.com',
  'capacitor://localhost', // iPhone/iPad app
  'https://localhost', // Android app
];
const SITE = 'https://slingandslide.com/play/';
const COUNTRIES = ['AU'];
// Australia with its islands, and the countries where Managed Payments takes care of the tax
// (docs.stripe.com/payments/managed-payments/tax-compliance, December 2026). In a country on neither
// list the tax would be ours to register and pay, so there only Australian cards are taken.
const HOME = ['AU', 'NF', 'CX', 'CC'];
const TAXED = ('CM EG GH KE NG UG ZA ZM ZW AM AU AZ BN GE HK ID IL IN JP KG KR KW KZ LA MO MY NP NZ PH QA SA SG TH TJ TR TW VN ' +
  'AL BY CH GB GI IS LI MD NO RS UA AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK BB BM KY MX VG CA US').split(' ');
// Where the visitor's connection is (Cloudflare knows it; nothing is stored): 'home', 'world' (covered, or unknown) or 'none'
const zoneOf = (req) => {
  const c = (req.cf && req.cf.country) || '';
  return HOME.includes(c) ? 'home' : TAXED.includes(c) || c === 'XX' || !/^[A-Z]{2}$/.test(c) ? 'world' : 'none';
};
const DEVICE_RE = /^[A-Za-z0-9_-]{16,64}$/;
const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;

const modeOf = (key) => (/^(sk|rk)_live_/.test(key || '') ? 'live' : 'test');

const knownOrigin = (origin, env) => ALLOWED_ORIGINS.includes(origin) || (env.EXTRA_ORIGINS || '').split(',').some((s) => s.trim() && s.trim() === origin);
function cors(origin, env) {
  return {
    'Access-Control-Allow-Origin': knownOrigin(origin, env) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });

// Reads what was sent, up to a size that fits its purpose
const TOO_BIG = new Error('too_big');
async function readText(req, max) {
  if (Number(req.headers.get('Content-Length')) > max) throw TOO_BIG;
  if (!req.body) return '';
  const rd = req.body.getReader(), dec = new TextDecoder();
  for (let n = 0, s = ''; ; ) {
    const { done, value } = await rd.read();
    if (done) return s + dec.decode();
    if ((n += value.length) > max) { rd.cancel().catch(() => {}); throw TOO_BIG; }
    s += dec.decode(value, { stream: true });
  }
}
async function readJson(req, max = 16e3) {
  const t = await readText(req, max);
  try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; }
}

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

async function stripe(env, method, path, params, version = '2024-06-20') {
  const url = `https://api.stripe.com/v1/${path}`;
  const init = {
    method,
    headers: { Authorization: `Bearer ${env.STRIPE_KEY}`, 'Stripe-Version': version },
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
  return { item: itemId, gems: it.gems, coins: it.coins, once: !!it.once, name: it.name, ...(it.deal ? { deal: 1 } : {}) };
};

// Paid surprises are banned in Brazil and in Belgium: not offered and not sold there
const banned = (req, it) => !!it.not && it.not.includes((req.cf && req.cf.country) || '');

async function checkout(req, env, h) {
  const b = await readJson(req);
  const it = Object.hasOwn(ITEMS, b.item) && ITEMS[b.item];
  if (!it || banned(req, it)) return json({ error: 'unknown_item' }, 400, h);
  if (!DEVICE_RE.test(b.device || '')) return json({ error: 'bad_device' }, 400, h);
  const base = env.SITE_URL || SITE, zone = zoneOf(req);
  // b.world: somebody in Australia whose card is from another country (the game asks for it after such a card was turned down)
  const world = zone === 'world' || (zone === 'home' && b.world === true);
  const metadata = { app: 'sling-web', item: b.item, device: b.device }, about = `Sling & Slide web: ${it.name}`;
  const price = { currency: 'aud', unit_amount: it.aud, product_data: { name: `Sling & Slide: ${it.name}` } };
  const common = {
    mode: 'payment',
    metadata,
    success_url: `${base}?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}?shop=cancel`,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    locale: 'auto',
  };
  const s = world
    ? await stripe(env, 'POST', 'checkout/sessions', {
        ...common,
        managed_payments: { enabled: true },
        // the price stays the same everywhere: the buyer's sales tax is inside it. The tax code is the one Stripe's guide uses for game coins.
        line_items: { 0: { quantity: 1, price_data: { ...price, tax_behavior: 'inclusive', product_data: { ...price.product_data, tax_code: 'txcd_10201000' } } } },
        payment_intent_data: { description: about, metadata },
      }, '2026-04-22.dahlia')
    : await stripe(env, 'POST', 'checkout/sessions', {
        ...common,
        payment_method_types: ['card'], // cards, Apple Pay and Google Pay
        line_items: { 0: { quantity: 1, price_data: price } },
        payment_intent_data: { capture_method: 'manual', description: about, metadata },
        custom_text: { submit: { message: `This checkout is for Australian cards. A card from another country is not charged${zone === 'home' ? ', and the game then offers another checkout for it' : ''}. Your items are added to the browser you are playing in.` } },
      });
  return json({ id: s.id, url: s.url }, 200, h);
}

async function claim(req, env, h) {
  const b = await readJson(req);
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
  const pi = s.payment_intent && typeof s.payment_intent === 'object' ? s.payment_intent : null;
  const ch = pi && pi.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
  if (ch && ch.refunded) return json({ state: 'gone' }, 200, h);
  if (s.payment_status === 'paid' || (pi && pi.status === 'succeeded')) return json({ state: 'paid', reward: reward(md.item) }, 200, h);
  if (!pi) return json({ state: 'gone' }, 200, h);
  const refused = { state: 'country', world: zoneOf(req) === 'home' }; // world: the other checkout takes this card
  if (pi.status === 'canceled') return json(pi.metadata && pi.metadata.reason === 'country' ? refused : { state: 'gone' }, 200, h);
  // still on its way (some ways to pay take a while): the game keeps it and asks again
  if (pi.status !== 'requires_capture') return json({ state: 'open', wait: pi.status === 'processing' }, 200, h);

  const country = ch && ch.payment_method_details && ch.payment_method_details.card && ch.payment_method_details.card.country;
  if (!COUNTRIES.includes(country)) {
    await stripe(env, 'POST', `payment_intents/${pi.id}`, { metadata: { reason: 'country', card_country: country || 'unknown' } });
    await stripe(env, 'POST', `payment_intents/${pi.id}/cancel`, { cancellation_reason: 'abandoned' });
    return json(refused, 200, h);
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

let lbSeen = { t: 0, body: null };
async function account(req, env, ctx, h, path) {
  if (!env.HUB) return json({ error: 'not_configured' }, 503, h);
  const m = req.method;
  if (m === 'GET' && path === '/lb') {
    if (Date.now() - lbSeen.t > 5000) { // many players asking at once share one answer
      const r = await hubCall(env, 'lb_get');
      if (r.status !== 200) return json(r.body, r.status, h);
      lbSeen = { t: Date.now(), body: r.body };
    }
    return json(lbSeen.body, 200, h);
  }
  // The private tools (tool.py): signed requests only, everybody else sees "not found"
  if (m === 'POST' && path === '/admin') {
    const raw = await readText(req, 2e3);
    if (!(await adminOk(req, env, raw))) return json({ error: 'not_found' }, 404, h);
    const b = JSON.parse(raw);
    if (b.op === 'resend') { // feedback that couldn't be emailed yet
      const out = [];
      for (const it of (await hubCall(env, 'fb_unsent')).body.items.slice(0, 5)) out.push(await fbEmail(env, it));
      return json({ tried: out.length, results: out }, 200, h);
    }
    const op = { health: 'diag_get', waiting: 'waiting', show: 'show', hide: 'hide', rename: 'rename' }[b.op];
    if (!op) return json({ error: 'bad_op' }, 400, h);
    const r = await hubCall(env, op, { body: { id: b.id } });
    lbSeen.t = 0;
    return json(r.body, r.status, h);
  }
  // Feedback from the game: stored, then sent to the game's Google Form, which emails slingandslide@gmail.com.
  if (m === 'POST' && path === '/feedback') {
    const b = await readJson(req);
    const msg = String(b.message || '').replace(/\r/g, '').trim().slice(0, 2000);
    if (msg.length < 2) return json({ error: 'empty' }, 400, h);
    const clean = (x, n) => String(x || '').replace(/[^\w .:@+()\-\/]/g, '').slice(0, n);
    const contact = String(b.contact || '').trim().slice(0, 120);
    // the sender's mark: can't be turned back into an address, and is cleared after ten minutes
    const ip = hex8(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fb:' + env.STRIPE_KEY + ':' + visitor(req))));
    const rec = { ip, plat: clean(b.platform, 20), ver: clean(b.version, 30), msg, contact };
    const r = await hubCall(env, 'fb_add', { body: rec });
    if (r.status !== 200) return json(r.body, r.status, h);
    await fbEmail(env, { ...rec, t: r.body.t });
    return json({ ok: true }, 200, h);
  }
  if (m === 'POST' && path === '/auth/google') {
    if (!env.GOOGLE_CLIENT_ID) return json({ error: 'not_configured' }, 503, h);
    const b = await readJson(req);
    const g = await verifyGoogle(b.credential, env);
    if (!g) return json({ error: 'bad_token' }, 401, h);
    const r = await hubCall(env, 'login', { sub: g.sub });
    return json(r.body, r.status, h);
  }
  if (m === 'POST' && path === '/auth/google/redirect') {
    // Google's redirect sign-in (used by the home-screen app, where pop-ups are unreliable):
    // Google posts the token here as a form, and the player is sent back to the game
    // with a session token in the address fragment (never sent to any server). ss_n is the mark the
    // browser gave Google when it started: the game only accepts a sign-in that carries its own.
    if (!env.GOOGLE_CLIENT_ID) return back(env, 'ss_signin=fail');
    const g = await verifyGoogle(new URLSearchParams(await readText(req, 16e3)).get('credential'), env);
    if (!g) return back(env, 'ss_signin=fail');
    const r = await hubCall(env, 'login', { sub: g.sub });
    return back(env, r.body && r.body.token ? 'ss_tok=' + r.body.token + '&ss_n=' + g.nonce : 'ss_signin=fail');
  }
  if (m === 'POST' && path === '/auth/gamecenter') {
    const b = await readJson(req);
    // The reason goes in the error text: the app shows it ("the rankings server said …").
    const v = await gcCheck(b).catch(() => ({ why: 'server' }));
    if (!v.sub) { await hubCall(env, 'diag_note', { body: { k: 'gamecenter refused: ' + v.why } }).catch(() => {}); return json({ error: 'bad_token: ' + v.why, why: v.why }, 401, h); }
    const r = await hubCall(env, 'login_gc', { sub: v.sub, body: { name: b.name } });
    await hubCall(env, 'diag_note', { body: { k: 'gamecenter joined' } }).catch(() => {});
    return json(r.body, r.status, h);
  }
  if (m === 'POST' && path === '/auth/playgames') {
    const b = await readJson(req);
    const v = await verifyPlayGames(b, env).catch(() => null);
    if (!v) { await hubCall(env, 'diag_note', { body: { k: 'playgames refused' } }).catch(() => {}); return json({ error: env.PGS_CLIENT_SECRET ? 'bad_token' : 'not_set_up' }, 401, h); }
    const r = await hubCall(env, 'login_gc', { sub: v.sub, body: { name: v.name } });
    return json(r.body, r.status, h);
  }
  const tok = bearer(req);
  if (!tok) return json({ error: 'signed_out' }, 401, h);
  const body = m === 'GET' ? null : await readJson(req, path === '/save' ? 7e5 : 16e3);
  const op = { 'GET /me': 'me', 'POST /signout': 'signout', 'POST /me/nick': 'nick', 'POST /me/delete': 'delete',
    'GET /save': 'save_get', 'PUT /save': 'save_put', 'POST /lb': 'lb_set' }[m + ' ' + path];
  if (!op) return json({ error: 'not_found' }, 404, h);
  const r = await hubCall(env, op, { tok, body }), { note, ...out } = r.body;
  if (op === 'lb_set' || op === 'delete') lbSeen.t = 0;
  if (note) ctx.waitUntil(fbEmail(env, { plat: 'rankings', msg: `A result is waiting: the rankings show it once someone has looked at it.\n\nPlayer: ${note.id}\nDistance: ${note.b} m\nPoints: ${note.s}\nHeight: ${note.h} m\nReason: ${note.why}\n\nAsk Claude to check it, or open the website's project on GitHub, Actions, "Rankings tools", Run workflow, and choose "show" or "hide" with the player's code above.` }));
  return json(out, r.status, h);
}
const back = (env, frag) => new Response(null, { status: 303, headers: { Location: (env.SITE_URL || SITE) + '#' + frag, 'Cache-Control': 'no-store' } });
// Sends one stored feedback message to the game's private Google Form (owned by slingandslide@gmail.com,
// which has "email notifications for new responses" on); records the result for the health check.
// The form's address stands nowhere in public, so that nobody can write into it directly: the secret
// FEEDBACK_FORM holds the form's pre-filled link, exactly as Google Forms gives it. Without it messages are only kept.
async function fbEmail(env, rec) {
  const form = String(env.FEEDBACK_FORM || '').match(/^(https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+)\/viewform\?.*?\b(entry\.\d+)=/);
  let why = 'no form set';
  if (form) try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
    const text = rec.msg + '\n\n---\nReply to: ' + (rec.contact || '(not given)') + '\nPlatform: ' + (rec.plat || '-') + '\nVersion: ' + (rec.ver || '-');
    const e = await fetch(form[1] + '/formResponse', {
      method: 'POST', signal: ctl.signal, redirect: 'follow',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ [form[2]]: text }).toString(),
    });
    clearTimeout(tm);
    const txt = await e.text();
    if (e.ok && !/freebirdFormviewerViewItemsItemErrorMessage|is a required question/i.test(txt)) { await hubCall(env, 'fb_sent', { body: { t: rec.t } }); why = 'sent'; }
    else why = 'HTTP ' + e.status + ' ' + txt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 140);
  } catch (err) { why = 'error ' + String(err && err.message || err).slice(0, 80); }
  await hubCall(env, 'diag_note', { body: { k: 'feedback email: ' + why } }).catch(() => {});
  return why;
}
const hex8 = (buf) => [...new Uint8Array(buf)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
const ACCOUNT_PATHS = ['/lb', '/admin', '/feedback', '/auth/google', '/auth/google/redirect', '/auth/gamecenter', '/auth/playgames', '/me', '/me/nick', '/me/delete', '/signout', '/save'];

// How often one visitor may ask (the numbers per minute are in wrangler.toml). A game that is told to wait simply
// tries again a little later. RL_ALL counts everything; these have their own, stricter count; the rest that reaches
// the database shares RL_HUB.
const LIMITS = { '/checkout': 'RL_FEW', '/feedback': 'RL_FEW', '/claim': 'RL_SOME', '/admin': 'RL_SOME', '/auth/google': 'RL_SOME', '/auth/google/redirect': 'RL_SOME', '/auth/gamecenter': 'RL_SOME', '/auth/playgames': 'RL_SOME' };

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '', h = cors(origin, env), m = req.method;
    if (m === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const { pathname } = new URL(req.url), who = visitor(req), own = LIMITS[pathname], redirect = pathname === '/auth/google/redirect';
    try {
      const free = m === 'GET' && (pathname === '/lb' || pathname === '/config'); // answered without the database
      if ((await tooMany(env, 'RL_ALL', who)) || (!free && (await tooMany(env, own || 'RL_HUB', own ? who + pathname : who)))) {
        return redirect ? back(env, 'ss_signin=fail') : json({ error: 'too_many' }, 429, { ...h, 'Retry-After': '60' });
      }
      // Other websites can't act through a visitor's browser (Google's sign-in page is the one that may)
      if (m !== 'GET' && origin && !redirect && !knownOrigin(origin, env)) return json({ error: 'bad_origin' }, 403, h);
      if (ACCOUNT_PATHS.includes(pathname)) return await account(req, env, ctx, h, pathname);
      if (!env.STRIPE_KEY) return json({ error: 'not_configured' }, 503, h);
      if (m === 'GET' && pathname === '/config') {
        const items = Object.fromEntries(Object.entries(ITEMS).filter(([, v]) => !banned(req, v)).map(([k, v]) => [k, { aud: v.aud }]));
        return json({ mode: modeOf(env.STRIPE_KEY), currency: 'aud', countries: COUNTRIES, zone: zoneOf(req), items, google: env.GOOGLE_CLIENT_ID || null, accounts: !!env.HUB }, 200, h);
      }
      if (m === 'POST' && pathname === '/checkout') return await checkout(req, env, h);
      if (m === 'POST' && pathname === '/claim') return await claim(req, env, h);
      return json({ error: 'not_found' }, 404, h);
    } catch (e) {
      if (e !== TOO_BIG) console.log('shop error', pathname, e.status || '', e.message);
      if (redirect) return back(env, 'ss_signin=fail'); // (this one is a page the player is looking at)
      return e === TOO_BIG ? json({ error: 'too_big' }, 413, h) : json({ error: 'server' }, 502, h);
    }
  },
};
