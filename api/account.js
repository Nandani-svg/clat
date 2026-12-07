const L = require('./_lib');

// "Delete my account": removes the account, its progress, points, merit-list entry, chat messages and sessions.
module.exports = L.route(['POST'], async (req, res) => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  const b = L.body(req);
  if (b.action !== 'delete') throw new L.HttpError(400, 'Unknown action.');
  if (String(b.confirm || '').trim().toLowerCase() !== user) throw new L.HttpError(400, 'Type your username exactly to confirm.');
  if (await L.overLimit('acctdel:' + user, 5, 3600)) throw new L.HttpError(429, 'Too many attempts. Try again later.');

  const rec = await L.getUser(user);
  const raw = (await L.redis('LRANGE', 'chat:msgs', 0, -1)) || [];
  for (const r of raw) if (JSON.parse(r).u === user) await L.redis('LREM', 'chat:msgs', 0, r);
  await L.redis('ZREM', L.weekKey(), user);
  await L.redis('SREM', 'chat:muted', user);
  for (const k of ['user:', 'prog:', 'pts:', 'mute:']) await L.redis('DEL', k + user);
  if (rec && rec.g) { await L.redis('DEL', 'gsub:' + rec.g); await L.redis('DEL', 'gadmin:' + rec.g); }
  await L.endOtherSessions({ headers: {} }, user); // every device
  await L.endSession(req, res);
  await L.redis('DEL', 'usess:' + user);
  return { ok: true };
});
