const L = require('./_lib');

// Live numbers for the signed-out front page. Totals only, never names. Recounted at most every five minutes.
module.exports = L.route(['GET'], async req => {
  if (await L.overLimit('stats:' + L.sha256(L.clientIp(req)), 30, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
  const cached = await L.redis('GET', 'stat:cache');
  if (cached) return JSON.parse(cached);
  let students = 0, cursor = '0', rounds = 0;
  do {
    const [next, keys] = await L.redis('SCAN', cursor, 'MATCH', 'user:*', 'COUNT', 1000);
    students += keys.length; cursor = String(next);
  } while (cursor !== '0' && ++rounds < 50);
  const msgs = +(await L.redis('LLEN', 'chat:msgs')) || 0;
  const flat = (await L.redis('ZRANGE', L.weekKey(), 0, -1, 'WITHSCORES')) || [];
  let topics = 0;
  for (let i = 1; i < flat.length; i += 2) topics += Math.max(0, +flat[i] || 0);
  const out = { students, msgs, topics };
  await L.redis('SET', 'stat:cache', JSON.stringify(out), 'EX', 300);
  return out;
});
