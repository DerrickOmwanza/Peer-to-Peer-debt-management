/**
 * WebAuthn passkey routes (Face ID / fingerprint).
 *
 *  POST /register/options      (auth)  → enrollment challenge
 *  POST /register/verify       (auth)  → store the device's public key
 *  POST /authenticate/options  (public)→ login challenge (discoverable)
 *  POST /authenticate/verify   (public)→ verify signature → JWT session
 *  GET  /status                (auth)  → enrolled credentials for the user
 *  DELETE /:credentialId       (auth)  → revoke one device credential
 *
 * Security model: the biometric never leaves the device. The server only
 * ever stores the PUBLIC KEY and checks signatures against a one-time,
 * 5-minute challenge. Password/OTP login remains the fallback.
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { rateLimited } = require('../services/rateLimit');

const RP_NAME = 'Amani';

/** RP ID + expected origin derived from the request's Origin header. */
function rpFromRequest(req) {
  const origin =
    req.headers.origin ||
    `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
  return { origin, rpID: new URL(origin).hostname };
}

/** Uint8Array|string → base64url string for storage. */
function toB64url(value) {
  if (typeof value === 'string') return value;
  return Buffer.from(value).toString('base64url');
}

async function saveChallenge(key, challenge) {
  await pool.query(
    `INSERT INTO webauthn_challenges (key, challenge, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '5 minutes')
     ON CONFLICT (key) DO UPDATE SET challenge = EXCLUDED.challenge, expires_at = EXCLUDED.expires_at`,
    [key, challenge]
  );
}

async function takeChallenge(key) {
  const r = await pool.query(
    `DELETE FROM webauthn_challenges WHERE key = $1 AND expires_at > NOW() RETURNING challenge`,
    [key]
  );
  return r.rows[0] ? r.rows[0].challenge : null;
}

function issueToken(user) {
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
  };
}

/* ---------------- Enrollment (requires login) ---------------- */

router.post('/register/options', verifyToken, async (req, res) => {
  try {
    const user = (await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { rpID } = rpFromRequest(req);
    const existing = await pool.query(
      'SELECT credential_id, transports FROM webauthn_credentials WHERE user_id = $1',
      [user.id]
    );

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID,
      userName: user.email || user.phone_number || user.id,
      userID: Buffer.from(user.id.replace(/-/g, ''), 'hex'),
      attestationType: 'none',
      authenticatorSelection: {
        authenticatorAttachment: 'platform', // built-in Face ID / fingerprint
        residentKey: 'preferred',
        userVerification: 'required',
      },
      excludeCredentials: existing.rows.map((c) => ({
        id: c.credential_id,
        type: 'public-key',
        transports: c.transports || [],
      })),
    });

    await saveChallenge(`reg:${user.id}`, options.challenge);
    res.json({ options });
  } catch (err) {
    console.error('[webauthn/register/options]', err);
    res.status(500).json({ error: 'Could not start enrollment' });
  }
});

router.post('/register/verify', verifyToken, async (req, res) => {
  try {
    const { response, label } = req.body;
    const challenge = await takeChallenge(`reg:${req.user.id}`);
    if (!challenge) return res.status(400).json({ error: 'Challenge expired. Try again.' });

    const { origin, rpID } = rpFromRequest(req);
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ error: 'Enrollment verification failed.' });
    }

    const info = verification.registrationInfo;
    await pool.query(
      `INSERT INTO webauthn_credentials (user_id, credential_id, public_key, counter, transports, label)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (credential_id) DO UPDATE SET public_key = EXCLUDED.public_key, counter = EXCLUDED.counter`,
      [
        req.user.id,
        toB64url(info.credentialID),
        toB64url(info.credentialPublicKey),
        info.counter || 0,
        JSON.stringify(response?.response?.transports || info.transports || []),
        label || 'This device',
      ]
    );

    res.json({ enrolled: true, credentialId: toB64url(info.credentialID) });
  } catch (err) {
    console.error('[webauthn/register/verify]', err);
    res.status(400).json({ error: 'Enrollment failed' });
  }
});

/* ---------------- Login (public, challenge-based) ---------------- */

router.post('/authenticate/options', async (req, res) => {
  try {
    const { rpID } = rpFromRequest(req);
    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: 'required',
      // allowCredentials omitted → discoverable credentials (any enrolled
      // account on this device can sign in; server identifies the user).
    });
    await saveChallenge('login', options.challenge);
    res.json({ options });
  } catch (err) {
    console.error('[webauthn/authenticate/options]', err);
    res.status(500).json({ error: 'Could not start sign-in' });
  }
});

router.post('/authenticate/verify', async (req, res) => {
  try {
    if (await rateLimited(`wa:${req.ip}`, 10, 300)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    }
    const { response } = req.body;
    const challenge = await takeChallenge('login');
    if (!challenge) return res.status(400).json({ error: 'Challenge expired. Try again.' });

    const cred = (
      await pool.query('SELECT * FROM webauthn_credentials WHERE credential_id = $1', [response.id])
    ).rows[0];
    if (!cred) return res.status(401).json({ error: 'Unknown credential on this device.' });

    const { origin, rpID } = rpFromRequest(req);
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: cred.credential_id,
        publicKey: Buffer.from(cred.public_key, 'base64url'),
        counter: Number(cred.counter),
      },
      requireUserVerification: true,
    });

    if (!verification.verified) {
      return res.status(401).json({ error: 'Verification failed.' });
    }

    await pool.query(
      'UPDATE webauthn_credentials SET counter = $1, last_used_at = NOW() WHERE id = $2',
      [verification.authenticationInfo.newCounter, cred.id]
    );

    const user = (await pool.query('SELECT * FROM users WHERE id = $1', [cred.user_id])).rows[0];
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });

    res.json({ message: 'Verified', token: issueToken(user), user: publicUser(user) });
  } catch (err) {
    console.error('[webauthn/authenticate/verify]', err);
    res.status(401).json({ error: 'Verification failed' });
  }
});

/* ---------------- Status / revoke ---------------- */

router.get('/status', verifyToken, async (req, res) => {
  try {
    const rows = (
      await pool.query(
        'SELECT credential_id, label, created_at, last_used_at FROM webauthn_credentials WHERE user_id = $1 ORDER BY created_at DESC',
        [req.user.id]
      )
    ).rows;
    res.json({ enrolled: rows.length > 0, credentials: rows });
  } catch (err) {
    console.error('[webauthn/status]', err);
    res.status(500).json({ error: 'Could not fetch status' });
  }
});

router.delete('/:credentialId', verifyToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM webauthn_credentials WHERE credential_id = $1 AND user_id = $2', [
      req.params.credentialId,
      req.user.id,
    ]);
    res.json({ deleted: true });
  } catch (err) {
    console.error('[webauthn/delete]', err);
    res.status(500).json({ error: 'Could not revoke credential' });
  }
});

module.exports = router;
