const L = require('./_lib');

// One shared study room. Messages are plain text (the page never renders them as HTML).
const KEY = 'chat:msgs', KEEP = 200, SHOW = 60;
// Strip control characters and the invisible/direction-changing ones used to disguise text.
const clean = t => typeof t === 'string'
  ? t.replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g, '').replace(/\n{3,}/g, '\n\n').trim()
  : '';

module.exports = L.route(['GET', 'POST'], async req => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  const admin = L.isAdmin(user);

  if (req.method === 'GET') {
    const raw = (await L.redis('LRANGE', KEY, 0, SHOW - 1)) || [];
    const msgs = raw.map(r => JSON.parse(r)).reverse();
    return { msgs, me: user, admin, pts: await L.pointsOf(msgs.map(m => m.u)) };
  }

  const b = L.body(req);
  if (b.action === 'delete' || b.action === 'mute') {
    const id = Number(b.id);
    const raw = (await L.redis('LRANGE', KEY, 0, KEEP - 1)) || [];
    const hit = raw.find(r => JSON.parse(r).id === id);
    if (!hit) throw new L.HttpError(404, 'That message has already been removed.');
    const m = JSON.parse(hit);
    if (b.action === 'mute') {
      if (!admin) throw new L.HttpError(403, 'Only the admin can mute people.');
      await L.redis('SET', 'mute:' + m.u, '1');
    } else if (m.u !== user && !admin) throw new L.HttpError(403, 'You can only delete your own messages.');
    // Muting also removes every message from that person still in the room.
    const gone = b.action === 'mute' ? raw.filter(r => JSON.parse(r).u === m.u) : [hit];
    for (const r of gone) await L.redis('LREM', KEY, 0, r);
    return { ok: true };
  }

  if (await L.redis('GET', 'mute:' + user)) throw new L.HttpError(403, 'You’ve been muted in the study room.');
  if (await L.overLimit('chat:' + user, 5, 30)) throw new L.HttpError(429, 'You’re sending messages too fast. Wait a few seconds.');
  if (await L.overLimit('chatday:' + user, 300, 86400)) throw new L.HttpError(429, 'You’ve hit today’s message limit. Try again tomorrow.');
  const text = clean(b.text);
  if (!text) throw new L.HttpError(400, 'Write a message first.');
  if (text.length > 500) throw new L.HttpError(400, 'Keep messages under 500 characters.');
  const msg = { id: await L.redis('INCR', 'chat:seq'), u: user, t: text, ts: Date.now() };
  await L.redis('LPUSH', KEY, JSON.stringify(msg));
  await L.redis('LTRIM', KEY, 0, KEEP - 1);
  return { msg };
});
