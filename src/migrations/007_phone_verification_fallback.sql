-- Track phone ownership independently from email verification.
-- Signup completed through the earlier phone-code flow used pending_email,
-- while passwordless phone accounts use the @phone.amani placeholder address.
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;

UPDATE users
SET phone_verified_at = COALESCE(phone_verified_at, created_at, NOW())
WHERE phone_verified_at IS NULL
  AND (status = 'pending_email' OR email LIKE '%@phone.amani');
