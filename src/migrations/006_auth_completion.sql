-- Migration: auth completion (Step A/B)
-- 1. Email verification + preferences on users
-- 2. DB-backed rate-limit hits (serverless-safe)

ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_preference VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS reminder_preference VARCHAR(20);

CREATE TABLE IF NOT EXISTS auth_rate_hits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  hit_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_rate_hits_key_time
  ON auth_rate_hits(key, hit_at);
