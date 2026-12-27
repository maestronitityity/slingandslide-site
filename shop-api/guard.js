// Keeps the shop and rankings server usable and fair:
//   visitor / tooMany   how often one visitor may ask (the counting is Cloudflare's, nothing about it is stored here)
//   unfair              which results wait for a look before the rankings show them
//   shownName           names that come from Game Center and Play Games
//   adminOk             the private tools (tool.py, run from this project's Actions) sign every request

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');

// ---- how often ---------------------------------------------------------------
export function visitor(req) {
  const ip = req.headers.get('CF-Connecting-IP') || '';
  if (!ip.includes(':')) return ip || 'none';
  // IPv6: every household and phone gets a whole block of addresses, so its first four groups count as one visitor
  const [a, b] = ip.split('::'), A = a ? a.split(':') : [], B = b ? b.split(':') : [];
  const g = b === undefined ? A : [...A, ...Array(Math.max(0, 8 - A.length - B.length)).fill('0'), ...B];
  return g.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':');
}
// A limiter that is missing or fails never locks players out.
export async function tooMany(env, limiter, key) {
  const l = env[limiter];
  if (!l || !l.limit) return false;
  try { return !(await l.limit({ key })).success; } catch (_) { return false; }
}

// ---- fair results ------------------------------------------------------------
// About ten times the best of December 2026 (145 km, 437,537 points, 396 m).
export const CAP = { b: 1.5e6, s: 5e6, h: 5e3 };
const FLOOR = { b: 3e5, s: 1e6, h: 800 }; // no result below this waits for being a record
const TOP_SPEED = 600; // metres per second: the game never goes faster
// o: the new entry · was: the one the rankings show for this player (or null) · best: the best results at the start of the day
export function unfair(o, was, best, now) {
  const K = ['b', 's', 'h'], up = (c) => o[c] > ((was && was[c]) || 0); // what the rankings already show isn't questioned again
  if (K.some((c) => up(c) && o[c] > CAP[c])) return 'limit';
  if (K.some((c) => up(c) && o[c] > Math.max(FLOOR[c], 2 * ((best && best[c]) || 0)))) return 'record';
  if (up('s') && o.s > 25 * o.b + 1e5) return 'points';
  if (was && o.b - was.b > TOP_SPEED * ((now - was.t) / 1000 + 180)) return 'speed';
  return '';
}

// ---- names from Game Center and Play Games -------------------------------------
// The app passes a Game Center name on and Apple's proof doesn't cover it, so clear cases are replaced here. The list is shorter
// than the one for nicknames chosen on the website: nobody can pick again, and many real names contain rude syllables.
const INSIDE = ['fuck', 'bitch', 'nigger', 'nigga', 'faggot', 'whore', 'hitler', 'vagina', 'dildo', 'wanker', 'asshole', 'arsehole', 'blowjob', 'handjob', 'masturbat', 'bullshit', 'shithead'];
const ALONE = ['shit', 'cunt', 'cunts', 'slut', 'sluts', 'nazi', 'nazis', 'porn', 'pedo', 'paedo', 'rape', 'rapist', 'fag', 'fags', 'kkk', 'penis', 'pussy', 'tits', 'jizz', 'twat', 'fuk', 'retard'];
const POSING = ['admin', 'administrator', 'moderator', 'official', 'slingandslide', 'slingslide', 'support', 'staff', 'developer', 'system'];
const TWINS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', 'к': 'k', 'т': 't' };
export const plainName = (pid) => 'Player ' + String(parseInt(String(pid || '').slice(-6), 16) % 10000 || 0).padStart(4, '0');
export function shownName(name, pid) {
  const s = [...String(name || '').normalize('NFKD').toLowerCase()].map((c) => TWINS[c] || c).join('').replace(/[\u0300-\u036f]/g, '');
  const flat = s.replace(/[^a-z]/g, ''), words = s.split(/[^a-z]+/).filter(Boolean);
  const bad = INSIDE.some((w) => flat.includes(w)) || words.some((w) => ALONE.includes(w)) || ALONE.includes(flat) || POSING.includes(flat) || /https?:|www\.|\.(com|net|org|io|gg)\b/i.test(String(name));
  return bad ? plainName(pid) : name;
}

// ---- the private tools ----------------------------------------------------------
// Signed with a key made from the one secret that only this server and this project's Actions have (the Stripe key can't be
// worked out from it), for this very request and for five minutes.
export async function adminOk(req, env, body) {
  const secret = env.STRIPE_KEY || '';
  const m = (req.headers.get('Authorization') || '').match(/^Admin (\d{13})\.([0-9a-f]{64})$/);
  if (secret.length < 24 || !m || Math.abs(Date.now() - Number(m[1])) > 3e5) return false;
  const k = await crypto.subtle.importKey('raw', enc.encode('sling-admin-v1|' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', k, enc.encode(m[1] + '\n' + body)));
  let d = 0; for (let i = 0; i < 64; i++) d |= want.charCodeAt(i) ^ m[2].charCodeAt(i);
  return d === 0;
}
