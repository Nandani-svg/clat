const L = require('./_lib');

// Step 3 for someone new: choose a username, or bring an older password account onto this Google account.
module.exports = L.route(['POST'], async (req, res) => {
  const t = L.parseCookies(req)['__Host-clat_gp'] || '';
  const sub = t && t.length <= 100 ? await L.redis('GET', 'gpend:' + L.sha256(t)) : null;
  if (!sub) throw new L.HttpError(401, 'Your Google sign-in timed out. Continue with Google again.');
  if (await L.overLimit('gfinish:' + L.clientIp(req), 20, 900)) throw new L.HttpError(429, 'Too many attempts. Wait 15 minutes and try again.');
  const b = L.body(req);
  const username = L.cleanUsername(b.username);
  if (!username) throw new L.HttpError(400, 'Usernames are 3–32 characters: letters, numbers, dot, dash or underscore.');
  if (await L.redis('GET', 'gsub:' + sub)) throw new L.HttpError(409, 'This Google account already has a username. Continue with Google again.');

  if (b.action === 'link') {
    if (await L.overLimit('glink:' + username, 5, 3600)) throw new L.HttpError(429, 'Too many attempts for this account. Try again in an hour.');
    const rec = await L.getUser(username);
    const pw = typeof b.password === 'string' && b.password.length <= 128 ? b.password : '';
    const ok = await L.verifyPassword(pw, rec && rec.h ? rec.h : await L.dummyHash());
    if (!rec || !rec.h || !ok) throw new L.HttpError(401, 'That username and password don’t match an older account.');
    delete rec.h; delete rec.rc; rec.g = sub; // passwords are never used again
    await L.putUser(username, rec);
  } else {
    if (await L.redis('SET', 'user:' + username, JSON.stringify({ g: sub, created: Date.now() }), 'NX') !== 'OK') throw new L.HttpError(409, 'That username is taken. Try another.');
  }
  if (await L.redis('SET', 'gsub:' + sub, username, 'NX') !== 'OK') throw new L.HttpError(409, 'This Google account already has a username. Continue with Google again.');
  await L.redis('DEL', 'gpend:' + L.sha256(t));
  L.addCookie(res, '__Host-clat_gp=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax');
  await L.endOtherSessions({ headers: {} }, username);
  await L.endSession(req, res);
  await L.createSession(res, username);
  return { user: username };
});
