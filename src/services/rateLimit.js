/**
 * DB-backed rate limiter (serverless-safe — no in-memory state).
 * checkRate(key, limit, windowSec):
 *   counts hits for `key` inside the window; if already at/over the limit
 *   returns true (blocked); otherwise records a hit and returns false.
 */
const pool = require('../config/database');

async function rateLimited(key, limit, windowSec) {
  const count = (
    await pool.query(
      `SELECT COUNT(*)::int AS n FROM auth_rate_hits
       WHERE key = $1 AND hit_at > NOW() - ($2 || ' seconds')::interval`,
      [key, windowSec]
    )
  ).rows[0].n;

  if (count >= limit) return true;

  await pool.query('INSERT INTO auth_rate_hits (key) VALUES ($1)', [key]);
  // opportunistic cleanup of stale hits for this key
  pool
    .query(`DELETE FROM auth_rate_hits WHERE key = $1 AND hit_at < NOW() - INTERVAL '1 hour'`, [key])
    .catch(() => {});
  return false;
}

module.exports = { rateLimited };
