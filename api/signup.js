const L = require('./_lib');

module.exports = L.route(['POST'], async (req, res) => {
  if (await L.overLimit('signup:' + L.clientIp(req), 10, 3600)) throw new L.HttpError(429, 'Too many new accounts from here. Try again in an hour.');
  const b = L.body(req);
  const username = L.cleanUsername(b.username);
  if (!username) throw new L.HttpError(400, 'Usernames are 3–32 characters: letters, numbers, dot, dash or underscore.');
  const bad = L.checkPassword(b.password, username);
  if (bad) throw new L.HttpError(400, bad);
  const record = JSON.stringify({ h: await L.hashPassword(b.password), created: Date.now() });
  if ((await L.redis('SET', 'user:' + username, record, 'NX')) !== 'OK') throw new L.HttpError(409, 'That username is taken.');
  await L.endSession(req, res);
  await L.createSession(res, username);
  return { user: username };
});
