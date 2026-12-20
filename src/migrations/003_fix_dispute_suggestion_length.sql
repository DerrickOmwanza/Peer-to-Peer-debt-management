-- Migration: Allow longer AI-generated dispute suggestions
-- Real LLM output can exceed VARCHAR(255); TEXT has no practical limit.
-- The dispute_queue view depends on this column, so it must be dropped
-- and recreated around the ALTER.

DROP VIEW IF EXISTS dispute_queue;

ALTER TABLE disputes ALTER COLUMN nova_suggestion TYPE TEXT;

CREATE OR REPLACE VIEW dispute_queue AS
SELECT
  d.id,
  d.loan_id,
  u_borrower.full_name as borrower_name,
  u_lender.full_name as lender_name,
  l.principal_amount,
  d.reason,
  d.nova_summary,
  d.nova_suggestion,
  d.nova_confidence,
  d.status,
  d.created_at,
  EXTRACT(DAY FROM CURRENT_TIMESTAMP - d.created_at) as days_open
FROM disputes d
JOIN users u_borrower ON d.borrower_id = u_borrower.id
JOIN users u_lender ON d.lender_id = u_lender.id
JOIN loans l ON d.loan_id = l.id
ORDER BY d.created_at DESC;
