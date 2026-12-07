const L = require('./_lib');

const WRONG = 'Wrong username or password.';

module.exports = L.route(['POST'], async (req, res) => {
  if (await L.overLimit('login-ip:' + L.clientIp(req), 30, 900)) throw new L.HttpError(429, 'Too many attempts. Wait 15 minutes and try again.');
  const b = L.body(req);
  const username = L.cleanUsername(b.username);
  const password = typeof b.password === 'string' && b.password.length <= 128 ? b.password : '';
  if (!username || !password) throw new L.HttpError(401, WRONG);

  // Count the attempt before checking the password, so many guesses sent at once can't all get through.
  if (await L.overLimit('login-user:' + username, 10, 900)) throw new L.HttpError(429, 'Too many wrong passwords for this account. Wait 15 minutes and try again.');

  const raw = await L.redis('GET', 'user:' + username);
  const rec = raw ? JSON.parse(raw) : null;
  const ok = await L.verifyPassword(password, rec ? rec.h : await L.dummyHash());
  if (!rec || !ok) throw new L.HttpError(401, WRONG);
  await L.redis('DEL', 'rl:login-user:' + username);
  await L.endSession(req, res); // never reuse a session from before login
  await L.createSession(res, username);
  return { user: username };
});
