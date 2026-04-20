/**
 * Auth Middleware
 * Validates userId from header or query param.
 * Extend this with JWT when adding real authentication.
 */

function requireUserId(req, res, next) {
  const userId = req.headers['x-user-id'] || req.query.userId || req.body?.userId;
  if (!userId) {
    return res.status(401).json({ error: 'x-user-id header required' });
  }
  req.userId = userId;
  next();
}

module.exports = { requireUserId };
