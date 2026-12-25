const jwt = require('jsonwebtoken');
const pool = require('../config/database');

function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
      return res.status(401).json({ error: 'No authorization header' });
    }
    
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

async function requireVerifiedPhone(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT phone_verified_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(401).json({ error: 'Account not found.' });
    if (!result.rows[0].phone_verified_at) {
      return res.status(403).json({
        code: 'PHONE_VERIFICATION_REQUIRED',
        error: 'Verify your phone number before using money features.',
      });
    }
    return next();
  } catch (err) {
    console.error('[auth/phone-gate]', err);
    return res.status(500).json({ error: 'Could not verify account status.' });
  }
}

module.exports = { verifyToken, requireVerifiedPhone };
