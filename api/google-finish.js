const L = require('./_lib');

// Step 3 for someone new: choose the public username that goes with their Google account.
module.exports = L.route(['POST'], async (req, res) => {
  const t = L.parseCookies(req)['__Host-clat_gp'] || '';
  const sub = t && t.length <= 100 ? await L.redis('GET', 'gpend:' + L.sha256(t)) : null;
  if (!sub) throw new L.HttpError(401, 'Your Google sign-in timed out. Continue with Google again.');
  if (await L.overLimit('gfinish:' + L.clientIp(req), 20, 900)) throw new L.HttpError(429, 'Too many attempts. Wait 15 minutes and try again.');
  const b = L.body(req);
  const username = L.cleanUsername(b.username);
  const bad = L.usernameProblem(username);
  if (bad) throw new L.HttpError(400, bad);
  if (await L.redis('GET', 'gsub:' + sub)) throw new L.HttpError(409, 'This Google account already has a username. Continue with Google again.');
  if (await L.redis('SET', 'user:' + username, JSON.stringify({ g: sub, created: Date.now() }), 'NX') !== 'OK') throw new L.HttpError(409, 'That username is taken. Try another.');
  if (await L.redis('SET', 'gsub:' + sub, username, 'NX') !== 'OK') throw new L.HttpError(409, 'This Google account already has a username. Continue with Google again.');
  await L.redis('DEL', 'gpend:' + L.sha256(t));
  L.addCookie(res, '__Host-clat_gp=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
  await L.endSession(req, res);
  await L.createSession(res, username);
  return { user: username };
});
