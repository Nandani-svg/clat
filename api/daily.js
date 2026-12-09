const L = require('./_lib');

// Today's case on the front page: how many visitors answered it, and how many got it right.
// Public and anonymous. Each visitor (by hashed IP) is counted once a day; nothing personal is stored.
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const counts = async key => {
  const [t, r] = (await L.redis('HMGET', key, 't', 'r')) || [];
  return { total: +t || 0, right: +r || 0 };
};

module.exports = L.route(['GET', 'POST'], async req => {
  const ip = L.sha256('daily:' + L.clientIp(req));
  if (await L.overLimit('daily:' + ip, 30, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
  const day = today(), key = 'daily:' + day;
  if (req.method === 'POST') {
    const b = L.body(req);
    if (typeof b.correct !== 'boolean') throw new L.HttpError(400, 'Invalid answer.');
    // Count one answer per visitor per day.
    if (await L.redis('SET', 'dseen:' + day + ':' + ip, 1, 'EX', 90000, 'NX') === 'OK') {
      await L.redis('HINCRBY', key, 't', 1);
      if (b.correct) await L.redis('HINCRBY', key, 'r', 1);
      await L.redis('EXPIRE', key, 3 * 86400);
    }
  }
  return { day, ...(await counts(key)) };
});
