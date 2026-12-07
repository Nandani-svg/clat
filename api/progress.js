const L = require('./_lib');

// Only topic ids (E1, GS10…), watched-video keys (v:<11-char YouTube id>) and known maxim cards (m:<id>) are stored.
const KEY = /^(?:[A-Z]{1,3}\d{1,3}|v:[\w-]{11}|m:[a-z0-9-]{1,40})$/;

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
  // A topic may hold the day it was finished (days since 1970), shown on its DONE stamp.
  const isTopic = k => !k.startsWith('v:') && !k.startsWith('m:');
  const ok = (k, v) => v === true || (isTopic(k) && Number.isInteger(v) && v > 18000 && v < 40000);
  if (keys.length > 2000 || !keys.every(k => KEY.test(k) && ok(k, d[k]))) throw new L.HttpError(400, 'Invalid checklist.');
  const done = Object.fromEntries(keys.map(k => [k, d[k]]));
  const topics = o => Object.keys(o).filter(isTopic).length;
  const prevRaw = await L.redis('GET', 'prog:' + user);
  const delta = topics(done) - topics(prevRaw ? JSON.parse(prevRaw) : {});
  await L.redis('SET', 'prog:' + user, JSON.stringify(done));
  await L.redis('SET', 'pts:' + user, String(L.casePoints(done)));
  // Weekly leaderboard: topics finished minus topics un-finished, so ticking and unticking gains nothing.
  if (delta) {
    const wk = L.weekKey();
    await L.redis('ZINCRBY', wk, delta, user);
    await L.redis('EXPIRE', wk, 60 * 60 * 24 * 21);
  }
  return { ok: true };
});
