const crypto = require('crypto');
const L = require('./_lib');

const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

// Step 2: Google sends the browser back here. Check the state, swap the code for an ID token
// directly with Google, and accept only a verified Google account.
module.exports = async (req, res) => {
  const fail = why => L.redirect(res, '/?signin=' + why);
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    L.addCookie(res, '__Host-clat_gs=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
    if (q.get('error')) return fail('cancelled');
    const state = q.get('state') || '', code = q.get('code') || '';
    const cookie = L.parseCookies(req)['__Host-clat_gs'] || '';
    if (!state || !code || state.length > 100 || state !== cookie) return fail('expired');
    const verifier = await L.redis('GET', 'gstate:' + state);
    await L.redis('DEL', 'gstate:' + state); // one use only
    if (!verifier) return fail('expired');

    const id = process.env.GOOGLE_CLIENT_ID;
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: id, client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: L.origin(req) + '/api/google-callback', grant_type: 'authorization_code', code_verifier: verifier }),
    });
    const tok = await r.json().catch(() => ({}));
    if (!r.ok || !tok.id_token) return fail('error');
    // The token came straight from Google over TLS, so its claims can be read directly (OpenID Connect §3.1.3.7).
    const claims = JSON.parse(Buffer.from(tok.id_token.split('.')[1] || '', 'base64url').toString('utf8'));
    if (!ISSUERS.includes(claims.iss) || claims.aud !== id || !(claims.exp * 1000 > Date.now()) || !claims.sub) return fail('error');
    if (claims.email_verified !== true) return fail('unverified');

    const sub = String(claims.sub);
    const ah = L.sha256('admin:' + String(claims.email || '').toLowerCase());
    if (L.adminHashes().includes(ah)) await L.redis('SET', 'gadmin:' + sub, ah);
    else await L.redis('DEL', 'gadmin:' + sub);
    const known = await L.redis('GET', 'gsub:' + sub);
    if (known && await L.getUser(known)) {
      await L.endSession(req, res);
      await L.createSession(res, known);
      return L.redirect(res, '/');
    }
    // New to the board: hold the verified Google identity briefly while they choose a username.
    const t = crypto.randomBytes(24).toString('base64url');
    await L.redis('SET', 'gpend:' + L.sha256(t), sub, 'EX', 900);
    L.addCookie(res, `__Host-clat_gp=${t}; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax`);
    L.redirect(res, '/?welcome=1');
  } catch (e) { console.error(e); fail('error'); }
};
