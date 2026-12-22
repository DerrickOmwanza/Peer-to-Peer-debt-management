-- Migration: passwordless auth (Amani)
-- 1. verification_codes — hashed 6-digit codes with expiry, attempt limits
-- 2. users.phone_number / password_hash become nullable
--    (phone users have no password; email users have no phone yet)

CREATE TABLE IF NOT EXISTS verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity VARCHAR(255) NOT NULL,          -- normalized: +2547XXXXXXXX or email
  method VARCHAR(10) NOT NULL,             -- 'phone' | 'email'
  code_hash VARCHAR(64) NOT NULL,          -- sha256 of the 6-digit code
  attempts INT NOT NULL DEFAULT 0,
  consumed_at TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_verification_codes_identity
  ON verification_codes(identity, method, created_at);

ALTER TABLE users ALTER COLUMN phone_number DROP NOT NULL;
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
