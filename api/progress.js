const L = require('./_lib');

// Only the board's real topics (E1, GS10…), lectures (v:<YouTube id>) and maxim cards (m:<id>) are accepted.
// The list is written by tools/build.js from the same data the page uses.
const IDS = require('./_ids.json');
const VALID = new Set([...IDS.topics, ...IDS.videos.map(v => 'v:' + v), ...IDS.maxims.map(m => 'm:' + m)]);

module.exports = L.route(['GET', 'PUT'], async req => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  if (req.method === 'GET') {
    if (await L.overLimit('progget:' + user, 60, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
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
  if (keys.length > VALID.size || !keys.every(k => VALID.has(k) && ok(k, d[k]))) throw new L.HttpError(400, 'Invalid checklist.');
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
