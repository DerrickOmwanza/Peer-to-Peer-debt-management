-- Migration: WebAuthn passkeys (Face ID / fingerprint enrollment)
-- Stores PUBLIC KEYS only. Biometric data never leaves the device and
-- is never stored by us. Challenges are one-time, 5-minute TTL.

CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE,      -- base64url
  public_key TEXT NOT NULL,                -- base64url of the COSE public key
  counter BIGINT NOT NULL DEFAULT 0,       -- signature counter (clone detection)
  transports JSONB NOT NULL DEFAULT '[]',
  label VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user
  ON webauthn_credentials(user_id);

CREATE TABLE IF NOT EXISTS webauthn_challenges (
  key TEXT PRIMARY KEY,                    -- 'reg:<userId>' | 'login'
  challenge TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
