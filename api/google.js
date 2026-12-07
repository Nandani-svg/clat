const crypto = require('crypto');
const L = require('./_lib');

// Step 1 of "Continue with Google": send the browser to Google with a one-time state and a PKCE challenge.
module.exports = async (req, res) => {
  try {
    if (req.method !== 'GET') { res.statusCode = 405; return res.end(); }
    const id = process.env.GOOGLE_CLIENT_ID;
    if (!id || !process.env.GOOGLE_CLIENT_SECRET) return L.redirect(res, '/?signin=unavailable');
    if (await L.overLimit('gstart:' + L.clientIp(req), 30, 600)) return L.redirect(res, '/?signin=busy');
    const state = crypto.randomBytes(24).toString('base64url');
    const verifier = crypto.randomBytes(48).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    await L.redis('SET', 'gstate:' + state, verifier, 'EX', 600);
    // Lax, because Google sends the browser back with a top-level GET from another site.
    L.addCookie(res, `__Host-clat_gs=${state}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    u.search = new URLSearchParams({
      client_id: id, redirect_uri: L.origin(req) + '/api/google-callback', response_type: 'code',
      scope: 'openid email', state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
    });
    L.redirect(res, u.toString());
  } catch (e) { console.error(e); L.redirect(res, '/?signin=error'); }
};
