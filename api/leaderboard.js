const L = require('./_lib');

// Top students by topics finished since Monday (Indian time). Only signed-in students can see it.
module.exports = L.route(['GET'], async req => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  if (await L.overLimit('lbget:' + user, 30, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
  const wk = L.weekKey();
  const flat = (await L.redis('ZREVRANGE', wk, 0, 9, 'WITHSCORES')) || [];
  const top = [];
  for (let i = 0; i < flat.length; i += 2) if (+flat[i + 1] > 0) top.push({ u: flat[i], n: +flat[i + 1] });
  const n = +(await L.redis('ZSCORE', wk, user)) || 0;
  const rank = n > 0 ? (await L.redis('ZREVRANK', wk, user)) + 1 : null;
  return { top, me: { u: user, n, rank }, pts: await L.pointsOf([user, ...top.map(t => t.u)]) };
});
