const L = require('./_lib');

// One shared study room. Messages are plain text (the page never renders them as HTML).
const KEY = 'chat:msgs', KEEP = 200, SHOW = 60, TTL = 24 * 3600e3, HIDE_AT = 3;

// Messages delete themselves after 24 hours: drop expired ones from the old end of the list.
async function expire() {
  const cutoff = Date.now() - TTL;
  for (let i = 0; i < 100; i++) {
    const last = await L.redis('LINDEX', KEY, -1);
    if (!last || JSON.parse(last).ts >= cutoff) break;
    await L.redis('RPOP', KEY);
  }
}
// Strip control characters and the invisible/direction-changing ones used to disguise text.
const clean = t => typeof t === 'string'
  ? t.replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩﻿]/g, '').replace(/\n{3,}/g, '\n\n').trim()
  : '';

module.exports = L.route(['GET', 'POST'], async req => {
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  const admin = await L.isAdmin(user);

  if (req.method === 'GET' && await L.overLimit('chatget:' + user, 40, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
  await expire();
  if (req.method === 'GET') {
    const raw = (await L.redis('LRANGE', KEY, 0, SHOW - 1)) || [];
    let msgs = raw.map(r => JSON.parse(r)).reverse();
    // Reports: a message reported by enough students is hidden for everyone until the admin decides.
    const rep = (await L.redis('HGETALL', 'chat:reports')) || [];
    const reports = {};
    for (let i = 0; i < rep.length; i += 2) reports[rep[i]] = JSON.parse(rep[i + 1]);
    const live = new Set(msgs.map(m => String(m.id)));
    for (const id of Object.keys(reports)) if (!live.has(id)) await L.redis('HDEL', 'chat:reports', id);
    msgs = msgs.map(m => {
      const by = reports[m.id] || [];
      const out = { ...m };
      if (by.includes(user)) out.mine = true;                 // you reported it: hidden for you
      if (by.length >= HIDE_AT) out.hidden = true;            // hidden for everyone
      if (admin && by.length) out.reports = by.length;
      return out;
    }).filter(m => admin || (!m.mine && !m.hidden) || m.u === user);
    const extra = admin ? { muted: (await L.redis('SMEMBERS', 'chat:muted')) || [] } : {};
    return { msgs, me: user, admin, pts: await L.pointsOf(msgs.map(m => m.u)), ...extra };
  }

  const b = L.body(req);
  if (b.action === 'unmute') {
    if (!admin) throw new L.HttpError(403, 'Only the admin can unmute people.');
    const u = L.cleanUsername(b.user);
    if (!u) throw new L.HttpError(400, 'Unknown student.');
    await L.redis('DEL', 'mute:' + u); await L.redis('SREM', 'chat:muted', u);
    return { ok: true };
  }
  if (b.action === 'report' || b.action === 'dismiss') {
    const id = Number(b.id);
    const raw = (await L.redis('LRANGE', KEY, 0, KEEP - 1)) || [];
    const hit = raw.find(r => JSON.parse(r).id === id);
    if (!hit) throw new L.HttpError(404, 'That message has already been removed.');
    if (b.action === 'dismiss') {
      if (!admin) throw new L.HttpError(403, 'Only the admin can dismiss reports.');
      await L.redis('HDEL', 'chat:reports', String(id));
      return { ok: true };
    }
    if (JSON.parse(hit).u === user) throw new L.HttpError(400, 'You can’t report your own message.');
    if (await L.overLimit('report:' + user, 20, 3600)) throw new L.HttpError(429, 'You’ve reported a lot of messages. Try again later.');
    const by = JSON.parse((await L.redis('HGET', 'chat:reports', String(id))) || '[]');
    if (!by.includes(user)) by.push(user);
    await L.redis('HSET', 'chat:reports', String(id), JSON.stringify(by.slice(0, 50)));
    return { ok: true };
  }
  if (b.action === 'delete' || b.action === 'mute') {
    const id = Number(b.id);
    const raw = (await L.redis('LRANGE', KEY, 0, KEEP - 1)) || [];
    const hit = raw.find(r => JSON.parse(r).id === id);
    if (!hit) throw new L.HttpError(404, 'That message has already been removed.');
    const m = JSON.parse(hit);
    if (b.action === 'mute') {
      if (!admin) throw new L.HttpError(403, 'Only the admin can mute people.');
      await L.redis('SET', 'mute:' + m.u, '1');
      await L.redis('SADD', 'chat:muted', m.u);
    } else if (m.u !== user && !admin) throw new L.HttpError(403, 'You can only delete your own messages.');
    // Muting also removes every message from that person still in the room.
    const gone = b.action === 'mute' ? raw.filter(r => JSON.parse(r).u === m.u) : [hit];
    for (const r of gone) { await L.redis('LREM', KEY, 0, r); await L.redis('HDEL', 'chat:reports', String(JSON.parse(r).id)); }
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
