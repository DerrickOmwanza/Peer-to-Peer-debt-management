const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { deliverCode, sendVerificationEmail } = require('../services/otpDelivery');
const { rateLimited } = require('../services/rateLimit');
const { verifyToken } = require('../middleware/auth');

/* ============================================================
   PASSWORDLESS AUTH (Amani)
   One flow: verify a code → sign in if the user exists,
   create the account if they don't.
   ============================================================ */

const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_S = 40;
const OTP_DAILY_LIMIT = 10;

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function otpTokenFor(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '24h' }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    phone_number: user.phone_number,
    full_name: user.full_name,
    email: user.email,
    wallet_balance: user.wallet_balance,
    phone_verified_at: user.phone_verified_at || null,
    email_verified_at: user.email_verified_at || null,
    status: user.status,
  };
}

/** Shared body validation for /phone/start and /email/start. */
async function startOtp(method, identity) {
  if (!identity) return { status: 400, body: { error: 'Missing identity' } };

  // Daily cap per identity
  const daily = await pool.query(
    `SELECT COUNT(*)::int AS n FROM verification_codes
     WHERE identity = $1 AND method = $2 AND created_at > NOW() - INTERVAL '24 hours'`,
    [identity, method]
  );
  if (daily.rows[0].n >= OTP_DAILY_LIMIT) {
    return { status: 429, body: { error: 'Too many codes requested today. Try again tomorrow.' } };
  }

  // Resend cooldown
  const recent = await pool.query(
    `SELECT created_at FROM verification_codes
     WHERE identity = $1 AND method = $2 AND consumed_at IS NULL
       AND created_at > NOW() - INTERVAL '40 seconds'
     ORDER BY created_at DESC LIMIT 1`,
    [identity, method]
  );
  if (recent.rows.length > 0) {
    return {
      status: 429,
      activeCode: true,
      body: { error: 'Wait a moment before requesting a new code.' },
    };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const inserted = await pool.query(
    `INSERT INTO verification_codes (identity, method, code_hash, expires_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')
     RETURNING id`,
    [identity, method, sha256(code)]
  );

  const delivery = await deliverCode(method, identity, code);
  if (!delivery.sent && !delivery.devCode) {
    // Do not leave a valid but undelivered code active, and never claim that
    // a provider accepted a message when delivery failed.
    await pool.query('UPDATE verification_codes SET consumed_at = NOW() WHERE id = $1', [inserted.rows[0].id]);
    return {
      status: 503,
      body: { error: 'We could not deliver your verification code. Please try again later.' },
    };
  }
  return { status: 200, body: { sent: delivery.sent, method, identity, devCode: delivery.devCode } };
}

/** POST /auth/phone/start — send an SMS code (Africa's Talking when configured). */
router.post('/phone/start', async (req, res) => {
  try {
    const { phone } = req.body;
    let identity = null;
    if (phone) {
      const normalized = String(phone).replace(/\D/g, '');
      identity = normalized.startsWith('0')
        ? `+254${normalized.substring(1)}`
        : normalized.startsWith('254')
          ? `+${normalized}`
          : `+${normalized}`;
      if (!/^\+254[17]\d{8}$/.test(identity)) identity = null;
    }
    if (!identity) return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });

    const result = await startOtp('phone', identity);
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[auth/phone/start]', err);
    res.status(500).json({ error: 'Could not send code' });
  }
});

/**
 * POST /auth/signup/start — try SMS first, then automatically fall back to
 * email if the SMS provider rejects the request. The client receives the
 * actual channel so verification cannot confuse email proof with phone proof.
 */
router.post('/signup/start', async (req, res) => {
  try {
    const { phone, email } = req.body;
    const normalizedPhone = normalizePhoneNumber(phone);
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^\+254[17]\d{8}$/.test(normalizedPhone || '')) {
      return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (await rateLimited(`signup-start:${req.ip}`, 5, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }

    const duplicate = (
      await pool.query(
        'SELECT phone_number, email FROM users WHERE phone_number = $1 OR LOWER(email) = $2',
        [normalizedPhone, cleanEmail]
      )
    ).rows[0];
    if (duplicate) {
      return res.status(409).json({
        error: duplicate.phone_number === normalizedPhone
          ? 'An account with this phone number already exists. Log in instead.'
          : 'An account with this email already exists. Log in instead.',
      });
    }

    const sms = await startOtp('phone', normalizedPhone);
    if (sms.status === 200) return res.status(200).json(sms.body);
    if (sms.activeCode) {
      return res.status(200).json({ sent: true, method: 'phone', identity: normalizedPhone });
    }
    if (sms.status !== 503) return res.status(sms.status).json(sms.body);

    const emailDelivery = await startOtp('email', cleanEmail);
    if (emailDelivery.status === 200 || emailDelivery.activeCode) {
      return res.status(200).json({
        sent: true,
        method: 'email',
        identity: cleanEmail,
        devCode: emailDelivery.body?.devCode,
        fallback: true,
        cooldown: Boolean(emailDelivery.activeCode),
        message: 'SMS could not be delivered, so we sent a code to your email. Your phone will remain unverified until you verify it.',
      });
    }
    if (emailDelivery.status !== 503) return res.status(emailDelivery.status).json(emailDelivery.body);
    return res.status(503).json({
      error: 'We could not deliver a code by SMS or email. Please try again later.',
    });
  } catch (err) {
    console.error('[auth/signup/start]', err);
    return res.status(500).json({ error: 'Could not start sign up verification' });
  }
});

/** POST /auth/email/start — send an email code (nodemailer when configured). */
router.post('/email/start', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Missing email' });
    const result = await startOtp('email', String(email).trim().toLowerCase());
    return res.status(result.status).json(result.body);
  } catch (err) {
    console.error('[auth/email/start]', err);
    res.status(500).json({ error: 'Could not send code' });
  }
});

/**
 * consumeOtp — shared one-time-code check (expiry, attempt cap, consume).
 * Used by /verify (sign-in) and /signup/complete (account activation).
 */
async function consumeOtp(identity, method, code) {
  const row = (
    await pool.query(
      `SELECT * FROM verification_codes
       WHERE identity = $1 AND method = $2 AND consumed_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [identity, method]
    )
  ).rows[0];

  if (!row) return { status: 400, error: 'Code expired. Request a new one.' };

  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    await pool.query('UPDATE verification_codes SET consumed_at = NOW() WHERE id = $1', [row.id]);
    return { status: 429, error: 'Too many attempts. Request a new code.' };
  }

  if (sha256(code) !== row.code_hash) {
    await pool.query('UPDATE verification_codes SET attempts = attempts + 1 WHERE id = $1', [row.id]);
    return { status: 401, error: 'Wrong code. Try again.' };
  }

  await pool.query('UPDATE verification_codes SET consumed_at = NOW() WHERE id = $1', [row.id]);
  return { ok: true };
}

/**
 * POST /auth/verify — { identity, method, code }
 * Verifies the code, signs in an existing user OR creates the account.
 * Returns the same { token, user } shape as /login.
 */
router.post('/verify', async (req, res) => {
  try {
    const { identity, method, code } = req.body;
    if (!identity || !method || !code) {
      return res.status(400).json({ error: 'Missing identity, method or code' });
    }

    const normalizedIdentity =
      method === 'phone' ? `+${String(identity).replace(/\D/g, '')}` : String(identity).trim().toLowerCase();

    if (await rateLimited(`verify:${normalizedIdentity}:${req.ip}`, 10, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }

    const otp = await consumeOtp(normalizedIdentity, method, code);
    if (!otp.ok) return res.status(otp.status).json({ error: otp.error });

    // Sign in if the user exists, create the account if they don't
    let user =
      method === 'phone'
        ? (await pool.query('SELECT * FROM users WHERE phone_number = $1', [normalizedIdentity])).rows[0]
        : (await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [normalizedIdentity])).rows[0];

    if (!user) {
      if (method === 'phone') {
        const placeholderEmail = `${normalizedIdentity.replace('+', '')}@phone.amani`;
        const name = `Amani ${normalizedIdentity.slice(-4)}`;
        user = (
          await pool.query(
            `INSERT INTO users (id, phone_number, full_name, email, wallet_balance, phone_verified_at, status)
             VALUES ($1, $2, $3, $4, 0, NOW(), 'active') RETURNING *`,
            [uuidv4(), normalizedIdentity, name, placeholderEmail]
          )
        ).rows[0];
      } else {
        const local = normalizedIdentity.split('@')[0].replace(/[._-]+/g, ' ').trim();
        const name = local
          ? local.replace(/\b\w/g, (c) => c.toUpperCase())
          : `Amani User`;
        user = (
          await pool.query(
            `INSERT INTO users (id, full_name, email, wallet_balance, email_verified_at, status)
             VALUES ($1, $2, $3, 0, NOW(), 'pending_phone') RETURNING *`,
            [uuidv4(), name, normalizedIdentity]
          )
        ).rows[0];
      }
    }

    if (method === 'phone') {
      user = (
        await pool.query(
          `UPDATE users
           SET phone_verified_at = COALESCE(phone_verified_at, NOW()),
               status = CASE WHEN email_verified_at IS NOT NULL OR email LIKE '%@phone.amani' THEN 'active' ELSE 'pending_email' END,
               updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [user.id]
        )
      ).rows[0];
    } else {
      user = (
        await pool.query(
          `UPDATE users
           SET email_verified_at = COALESCE(email_verified_at, NOW()),
               status = CASE WHEN phone_verified_at IS NOT NULL THEN 'active' ELSE COALESCE(status, 'pending_phone') END,
               updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [user.id]
        )
      ).rows[0];
    }

    res.json({
      message: 'Verified',
      token: otpTokenFor(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('[auth/verify]', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});

/**
 * POST /auth/signup/complete — phone-verified account activation.
 * Body: { full_name, phone, email, password, code, terms_accepted }
 * The phone one-time code is verified FIRST; only then is the account
 * created (password bcrypt-hashed, terms timestamped). An email
 * verification link is sent and can be completed later — the user can
 * sign in immediately because the PHONE is the verified identity.
 * One account per phone and per email (409 on duplicates).
 */
router.post('/signup/complete', async (req, res) => {
  try {
    const { full_name, phone, email, password, code, terms_accepted, verification_method = 'phone' } = req.body;

    if (!full_name?.trim() || !phone || !email || !password || !code) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (!['phone', 'email'].includes(verification_method)) {
      return res.status(400).json({ error: 'Invalid verification method.' });
    }
    if (terms_accepted !== true) {
      return res.status(400).json({ error: 'Please accept the Terms and Privacy Policy.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    if (!/^\+254[17]\d{8}$/.test(normalizedPhone)) {
      return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    if (await rateLimited(`signup:${normalizedPhone}:${req.ip}`, 5, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }

    const dup = (
      await pool.query('SELECT phone_number, email FROM users WHERE phone_number = $1 OR LOWER(email) = $2', [
        normalizedPhone,
        cleanEmail,
      ])
    ).rows[0];
    if (dup) {
      return res.status(409).json({
        error:
          dup.phone_number === normalizedPhone
            ? 'An account with this phone number already exists. Log in instead.'
            : 'An account with this email already exists. Log in instead.',
      });
    }

    const otpIdentity = verification_method === 'phone' ? normalizedPhone : cleanEmail;
    const otp = await consumeOtp(otpIdentity, verification_method, code);
    if (!otp.ok) return res.status(otp.status).json({ error: otp.error });

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = (
      await pool.query(
        `INSERT INTO users (
           id, phone_number, full_name, email, password_hash, wallet_balance,
           status, terms_accepted_at, phone_verified_at, email_verified_at
         ) VALUES (
           $1, $2, $3, $4, $5, 0, $6, NOW(), $7, $8
         ) RETURNING *`,
        [
          uuidv4(),
          normalizedPhone,
          full_name.trim(),
          cleanEmail,
          passwordHash,
          verification_method === 'phone' ? 'pending_email' : 'pending_phone',
          verification_method === 'phone' ? new Date() : null,
          verification_method === 'email' ? new Date() : null,
        ]
      )
    ).rows[0];

    let emailSent = true;
    if (verification_method === 'phone') {
      const base = `${req.protocol}://${req.get('host')}`;
      const verifyTokenEmail = jwt.sign(
        { id: user.id, purpose: 'email-verify' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '7d' }
      );
      emailSent = await sendVerificationEmail(
        cleanEmail,
        `${base}/api/auth/email-verify?token=${verifyTokenEmail}`
      );
    }

    res.status(201).json({
      message: 'Account created',
      token: otpTokenFor(user),
      user: publicUser(user),
      emailVerificationSent: emailSent,
      phoneVerified: verification_method === 'phone',
    });
  } catch (err) {
    console.error('[auth/signup/complete]', err);
    res.status(500).json({ error: 'Sign up failed' });
  }
});

/** POST /auth/phone/verify — verify the signed-in user's registered phone. */
router.post('/phone/verify', verifyToken, async (req, res) => {
  try {
    if (!/^\d{6}$/.test(String(req.body.code || ''))) {
      return res.status(400).json({ error: 'Enter the six-digit verification code.' });
    }
    const user = (await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (!user.phone_number) return res.status(400).json({ error: 'Add a phone number before verifying it.' });
    if (user.phone_verified_at) return res.json({ verified: true, user: publicUser(user) });
    if (await rateLimited(`phone-verify:${user.id}:${req.ip}`, 8, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }

    const otp = await consumeOtp(user.phone_number, 'phone', req.body.code);
    if (!otp.ok) return res.status(otp.status).json({ error: otp.error });

    const verifiedUser = (
      await pool.query(
        `UPDATE users
         SET phone_verified_at = NOW(),
             status = CASE WHEN email_verified_at IS NOT NULL OR email LIKE '%@phone.amani' THEN 'active' ELSE 'pending_email' END,
             updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [user.id]
      )
    ).rows[0];
    return res.json({ verified: true, user: publicUser(verifiedUser) });
  } catch (err) {
    console.error('[auth/phone/verify]', err);
    return res.status(500).json({ error: 'Could not verify phone number.' });
  }
});

/** GET /auth/email-verify?token=… — completes email verification (later is fine). */
router.get('/email-verify', async (req, res) => {
  const page = (title, body, ok) =>
    res.status(ok ? 200 : 400).type('html').send(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
        `<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#070608;color:#F2F5F4;font-family:system-ui,sans-serif">` +
        `<div style="text-align:center;padding:24px"><h1 style="font-size:20px;margin:0 0 8px">Amani</h1><p style="color:#8D9A9C;margin:0">${body}</p></div></body>`
    );

  try {
    const decoded = jwt.verify(req.query.token || '', process.env.JWT_SECRET || 'secret');
    if (decoded.purpose !== 'email-verify') throw new Error('bad purpose');
    await pool.query(
      `UPDATE users
       SET email_verified_at = NOW(),
           status = CASE WHEN phone_verified_at IS NOT NULL OR email LIKE '%@phone.amani' THEN 'active' ELSE 'pending_phone' END
       WHERE id = $1`,
      [decoded.id]
    );
    return page('ok', 'Your email is verified. You can close this tab and return to Amani.', true);
  } catch {
    return page('bad', 'This link is invalid or has expired. Sign in and request a new one.', false);
  }
});

/** POST /auth/email-verification/resend (auth) — send the verification link again. */
router.post('/email-verification/resend', verifyToken, async (req, res) => {
  try {
    const user = (await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.email_verified_at) return res.json({ alreadyVerified: true });

    const base = `${req.protocol}://${req.get('host')}`;
    const token = jwt.sign(
      { id: user.id, purpose: 'email-verify' },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );
    const sent = await sendVerificationEmail(user.email, `${base}/api/auth/email-verify?token=${token}`);
    res.json({ sent });
  } catch (err) {
    console.error('[auth/email-verification/resend]', err);
    res.status(500).json({ error: 'Could not resend verification email' });
  }
});

/** POST /auth/preferences (auth) — { role, reminders } from the sign-up questions. */
router.post('/preferences', verifyToken, async (req, res) => {
  try {
    const { role, reminders } = req.body;
    const roles = [null, 'lend', 'borrow', 'both'];
    const reminderOpts = [null, 'sms', 'email', 'none'];
    if (!roles.includes(role ?? null) || !reminderOpts.includes(reminders ?? null)) {
      return res.status(400).json({ error: 'Invalid preferences' });
    }
    await pool.query('UPDATE users SET role_preference = $1, reminder_preference = $2 WHERE id = $3', [
      role || null,
      reminders || null,
      req.user.id,
    ]);
    res.json({ saved: true });
  } catch (err) {
    console.error('[auth/preferences]', err);
    res.status(500).json({ error: 'Could not save preferences' });
  }
});

/**
 * GET /auth/session — optional-token session probe for the splash.
 * Always 200: { user } when the token is valid, { user: null } otherwise.
 */
router.get('/session', async (req, res) => {
  try {
    const header = req.headers['authorization'] || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : header;
    if (!token) return res.json({ user: null });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = (await pool.query('SELECT * FROM users WHERE id = $1', [decoded.id])).rows[0];
    if (!user) return res.json({ user: null });

    res.json({ user: publicUser(user) });
  } catch {
    res.json({ user: null });
  }
});

// Normalize phone number format — stored WITH the + prefix so the
// passwordless OTP flow (which keys users by +254XXXXXXXXX) matches.
function normalizePhoneNumber(phone) {
  if (!phone) return phone;

  // Remove spaces and special characters except digits
  let normalized = phone.replace(/\D/g, '');

  // If starts with 0, replace with 254
  if (normalized.startsWith('0')) {
    normalized = '254' + normalized.substring(1);
  }
  // If doesn't start with 254, add it
  else if (!normalized.startsWith('254')) {
    normalized = '254' + normalized;
  }

  return '+' + normalized;
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { phone_number, full_name, email, password } = req.body;
    
    // Validate input
    if (!phone_number || !full_name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Normalize phone number
    const normalizedPhone = normalizePhoneNumber(phone_number);
    
    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR phone_number = $2',
      [email, normalizedPhone]
    );
    
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = await pool.query(
      `INSERT INTO users (id, phone_number, full_name, email, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, phone_number, full_name, email, created_at`,
      [uuidv4(), normalizedPhone, full_name, email, hashedPassword]
    );
    
    res.status(201).json({
      message: 'User registered successfully',
      user: user.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    if (await rateLimited(`login:${String(email).trim().toLowerCase()}:${req.ip}`, 8, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }
    
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (user.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Passwordless accounts (created via phone/email OTP) have no password —
    // they sign in through the code flow instead.
    if (!user.rows[0].password_hash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.rows[0].password_hash);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: user.rows[0].id, email: user.rows[0].email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.rows[0].id,
        phone_number: user.rows[0].phone_number,
        full_name: user.rows[0].full_name,
        email: user.rows[0].email,
        wallet_balance: user.rows[0].wallet_balance
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
