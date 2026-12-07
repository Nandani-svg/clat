const L = require('./_lib');

// Only topic ids (E1, GS10…) and watched-video keys (v:<11-char YouTube id>) are stored.
const KEY = /^(?:[A-Z]{1,3}\d{1,3}|v:[\w-]{11})$/;

module.exports = L.route(['GET', 'PUT'], async req => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  if (req.method === 'GET') {
    const raw = await L.redis('GET', 'prog:' + user);
    return { done: raw ? JSON.parse(raw) : null };
  }
  if (await L.overLimit('save:' + user, 300, 300)) throw new L.HttpError(429, 'Saving too often. Wait a moment.');
  const d = L.body(req).done;
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new L.HttpError(400, 'Invalid checklist.');
  const keys = Object.keys(d);
  if (keys.length > 2000 || !keys.every(k => KEY.test(k) && d[k] === true)) throw new L.HttpError(400, 'Invalid checklist.');
  const done = Object.fromEntries(keys.map(k => [k, true]));
  await L.redis('SET', 'prog:' + user, JSON.stringify(done));
  return { ok: true };
});
