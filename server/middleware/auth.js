const jwt = require('jsonwebtoken');

// Reads the token. Sets req.ownerId always, and req.shopId only if a shop was chosen.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.ownerId) return res.status(401).json({ message: 'Please log in' });
    req.ownerId = payload.ownerId;
    if (payload.shopId) req.shopId = payload.shopId;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Please log in' });
  }
}

// For routes that work inside one shop (customers, entries, dashboard)
function requireShop(req, res, next) {
  if (!req.shopId) return res.status(400).json({ message: 'Choose a shop first' });
  next();
}

module.exports = { requireAuth, requireShop };

