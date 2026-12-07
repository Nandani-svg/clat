// Shared helpers for the account API. Files starting with "_" are not exposed as routes by Vercel.
const crypto = require('crypto');

const COOKIE = '__Host-clat_sid';
const SESSION_TTL = 60 * 60 * 24 * 30; // 30 days
// Passwords attackers try first; rejected at sign-up.
const COMMON = new Set(['password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwertyuiop',
  'qwerty123', 'iloveyou', '11111111', '00000000', 'abcd1234', 'abc12345', 'letmein1', 'welcome1', 'sunshine',
  'princess', 'football', 'baseball', 'superman', 'trustno1', 'passw0rd', 'p@ssw0rd', 'india123', 'clat2027', 'clat2028']);
const SCRYPT = { N: 16384, r: 8, p: 1, len: 32 };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Upstash Redis over REST. Vercel's Upstash integration sets KV_REST_API_*; a direct Upstash setup sets UPSTASH_REDIS_REST_*.
function storage() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new HttpError(503, 'Accounts are not set up on this site yet.');
  return { url, token };
}

async function redis(...cmd) {
  const { url, token } = storage();
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('storage error: ' + (j.error || r.status));
  return j.result;
}

const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

function scrypt(password, salt, o = SCRYPT) {
  return new Promise((res, rej) =>
    crypto.scrypt(password.normalize('NFKC'), salt, o.len, { N: o.N, r: o.r, p: o.p, maxmem: 64 * 1024 * 1024 },
      (e, k) => (e ? rej(e) : res(k))));
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$');
}

async function verifyPassword(password, stored) {
  const [alg, N, r, p, salt, key] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const want = Buffer.from(key, 'base64');
  const got = await scrypt(password, Buffer.from(salt, 'base64'), { N: +N, r: +r, p: +p, len: want.length });
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

// A fixed hash to check against when the username does not exist, so a miss takes as long as a wrong password.
const dummy = hashPassword(crypto.randomBytes(16).toString('hex'));
const dummyHash = () => dummy;

function cleanUsername(u) {
  if (typeof u !== 'string') return null;
  u = u.trim().toLowerCase();
  return /^[a-z0-9_.-]{3,32}$/.test(u) ? u : null;
}

function checkPassword(p, username) {
  if (typeof p !== 'string' || p.length < 8) return 'Use a password of at least 8 characters.';
  if (p.length > 128) return 'Use a password of at most 128 characters.';
  if (username && p.toLowerCase().includes(username)) return 'Your password can’t contain your username.';
  if (COMMON.has(p.toLowerCase()) || /^(.)\1+$/.test(p)) return 'That password is too easy to guess. Pick another.';
  return null;
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

// Responses may set several cookies, so cookies are appended rather than replaced.
function addCookie(res, c) {
  const prev = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c);
}
function redirect(res, to) { res.statusCode = 302; res.setHeader('Location', to); res.setHeader('Cache-Control', 'no-store'); res.end(); }
const origin = req => (process.env.PUBLIC_ORIGIN || `${String(req.headers['x-forwarded-proto'] || 'https').split(',')[0]}://${req.headers.host}`).replace(/\/$/, '');

async function createSession(res, username) {
  const token = crypto.randomBytes(32).toString('base64url');
  await redis('SET', 'sess:' + sha256(token), username, 'EX', SESSION_TTL);
  await redis('SADD', 'usess:' + username, sha256(token)); // lets every session for a user be ended at once
  addCookie(res, sessionCookie(token, SESSION_TTL));
}

// Ends every session for a user except the one making the request (if any).
async function endOtherSessions(req, username) {
  const token = parseCookies(req)[COOKIE];
  const keep = token && token.length <= 100 ? sha256(token) : null;
  const all = (await redis('SMEMBERS', 'usess:' + username)) || [];
  for (const h of all) if (h !== keep) { await redis('DEL', 'sess:' + h); await redis('SREM', 'usess:' + username, h); }
}

async function getUser(username) { const raw = await redis('GET', 'user:' + username); return raw ? JSON.parse(raw) : null; }
async function putUser(username, rec) { await redis('SET', 'user:' + username, JSON.stringify(rec)); }

async function currentUser(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token || token.length > 100) return null;
  return (await redis('GET', 'sess:' + sha256(token))) || null;
}

async function endSession(req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token && token.length <= 100) {
    const h = sha256(token), u = await redis('GET', 'sess:' + h);
    await redis('DEL', 'sess:' + h);
    if (u) await redis('SREM', 'usess:' + u, h);
  }
  addCookie(res, sessionCookie('', 0));
}

function clientIp(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
}

// Fixed-window counter. Returns true once `limit` is passed within `windowSec`.
// The key is created with its expiry in one command (SET NX EX) and INCR keeps that expiry, so a counter
// can never be left without one; INCR is atomic, so parallel requests can't slip past the limit.
async function overLimit(key, limit, windowSec) {
  await redis('SET', 'rl:' + key, 0, 'EX', windowSec, 'NX');
  return (await redis('INCR', 'rl:' + key)) > limit;
}

// Rejects anything that is not a same-origin JSON request, which blocks cross-site request forgery.
function guard(req, methods) {
  if (!methods.includes(req.method)) throw new HttpError(405, 'Method not allowed.');
  if (req.method === 'GET') return;
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') throw new HttpError(403, 'Cross-site request refused.');
  const origin = req.headers.origin;
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { host = null; }
    if (host !== req.headers.host) throw new HttpError(403, 'Cross-site request refused.');
  }
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415, 'Send JSON.');
}

function body(req) {
  let b;
  try { b = req.body; } catch { throw new HttpError(400, 'Invalid JSON.'); }
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { throw new HttpError(400, 'Invalid JSON.'); } }
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new HttpError(400, 'Invalid request.');
  return b;
}

// Wraps a handler: no caching, uniform JSON errors, and no internal details leaked to the client.
const route = (methods, fn) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    guard(req, methods);
    const out = await fn(req, res);
    res.status(200).json(out || { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return res.status(e.status).json({ error: e.message, ...(e.pending ? { pending: true } : {}) });
    console.error(e);
    res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
};

// Leaderboard key for the current week. Weeks start on Monday, Indian time.
function weekKey(now = Date.now()) {
  const t = new Date(now + 5.5 * 3600e3);
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return 'lb:' + t.toISOString().slice(0, 10);
}

// Case points behind the advocate ranks: 10 per finished topic, 2 per watched lecture, 3 per known maxim.
function casePoints(done) {
  let p = 0;
  for (const k of Object.keys(done || {})) p += k.startsWith('v:') ? 2 : k.startsWith('m:') ? 3 : 10;
  return p;
}

// Points for a set of users, read from the stored totals; anyone saved before ranks existed is worked out once.
async function pointsOf(users) {
  const list = [...new Set(users)];
  if (!list.length) return {};
  const vals = (await redis('MGET', ...list.map(u => 'pts:' + u))) || [];
  const out = {};
  for (let i = 0; i < list.length; i++) {
    let v = vals[i];
    if (v === null || v === undefined) {
      const raw = await redis('GET', 'prog:' + list[i]);
      v = casePoints(raw ? JSON.parse(raw) : {});
      await redis('SET', 'pts:' + list[i], String(v));
    }
    out[list[i]] = +v;
  }
  return out;
}

const isAdmin = user => String(process.env.ADMIN_USERS || '').toLowerCase().split(',').map(s => s.trim()).includes(user);

module.exports = {
  weekKey, isAdmin, casePoints, pointsOf,
  HttpError, storage, redis, hashPassword, verifyPassword, dummyHash, cleanUsername, checkPassword,
  createSession, currentUser, endSession, endOtherSessions, getUser, putUser, addCookie, parseCookies, redirect, origin, sha256, clientIp, overLimit, body, route,
};
