const L = require('./_lib');

module.exports = L.route(['GET'], async req => {
  L.storage();
  if (await L.overLimit('me:' + L.clientIp(req), 120, 60)) throw new L.HttpError(429, 'Too many requests. Wait a moment.');
  const user = await L.currentUser(req);
  if (!user) {
    // Signed in with Google but no username chosen yet: the page shows the "choose a username" step.
    const t = L.parseCookies(req)['__Host-clat_gp'] || '';
    const pending = t && t.length <= 100 && await L.redis('GET', 'gpend:' + L.sha256(t));
    throw Object.assign(new L.HttpError(401, 'Not signed in.'), { pending: !!pending });
  }
  return { user };
});
