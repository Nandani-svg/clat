const L = require('./_lib');

module.exports = L.route(['GET'], async req => {
  L.storage();
  const user = await L.currentUser(req);
  if (!user) throw new L.HttpError(401, 'Not signed in.');
  return { user };
});
