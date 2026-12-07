const L = require('./_lib');

module.exports = L.route(['POST'], async (req, res) => {
  await L.endSession(req, res);
});
