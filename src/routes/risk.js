const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { getRiskScore } = require('../services/geminiService');

// Get current user's risk score
router.get('/score', verifyToken, async (req, res) => {
  try {
    const borrowerId = req.user.id;

    // Check if score already exists and is recent (expires after 30 days)
    const cachedScore = await pool.query(
      `SELECT * FROM borrower_risk_scores 
       WHERE borrower_id = $1 
       AND calculated_at > CURRENT_TIMESTAMP - INTERVAL '30 days'
       ORDER BY calculated_at DESC LIMIT 1`,
      [borrowerId]
    );

    if (cachedScore.rows.length > 0) {
      const score = cachedScore.rows[0];
      return res.json({
        risk_score: score.risk_score,
        risk_band: score.risk_band,
        key_factors: score.key_factors,
        recommendation: score.recommendation,
        reasoning: score.reasoning,
        calculated_at: score.calculated_at,
        expires_at: score.expires_at,
        source: 'cached'
      });
    }

    // Query borrower metrics
    const metricsQuery = await pool.query(
      `SELECT 
        COUNT(*) as total_loans,
        COALESCE(SUM(CASE WHEN status = 'defaulted' THEN 1 ELSE 0 END)::float / 
          NULLIF(COUNT(*), 0) * 100, 0) as default_rate,
        COALESCE(AVG(EXTRACT(DAY FROM repayment_start_date - created_at)), 30) as avg_repayment_days,
        COUNT(DISTINCT DATE_TRUNC('quarter', created_at)) as loan_frequency
       FROM loans WHERE borrower_id = $1`,
      [borrowerId]
    );

    const rawMetrics = metricsQuery.rows[0];
    const metrics = {
      total_loans: Number(rawMetrics.total_loans) || 0,
      default_rate: parseFloat(rawMetrics.default_rate) || 0,
      avg_repayment_days: parseFloat(rawMetrics.avg_repayment_days) || 30,
      loan_frequency: Number(rawMetrics.loan_frequency) || 0,
    };

    // AI risk scoring via Gemini (free) with local rule-based fallback
    const riskResult = await getRiskScore(borrowerId, {
      totalLoans: metrics.total_loans,
      defaultRate: metrics.default_rate,
      avgRepaymentDays: metrics.avg_repayment_days,
      loanFrequency: metrics.loan_frequency,
      disputeCount: 0, // disputes table may not exist for this user yet
    });

    const riskScore = riskResult.riskScore;
    const riskBand = riskResult.riskBand;
    const recommendation = riskResult.recommendation;
    const factors = riskResult.keyFactors || [];
    const reasoning = riskResult.reasoning;

    // Save to database (upsert to handle unique constraint)
    const insertQuery = await pool.query(
      `INSERT INTO borrower_risk_scores 
       (borrower_id, risk_score, risk_band, key_factors, recommendation, reasoning) 
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (borrower_id) DO UPDATE SET
         risk_score = $2, risk_band = $3, key_factors = $4,
         recommendation = $5, reasoning = $6,
         calculated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [borrowerId, riskScore, riskBand, JSON.stringify(factors), recommendation, reasoning]
    );

    const savedScore = insertQuery.rows[0];

    res.json({
      risk_score: savedScore.risk_score,
      risk_band: savedScore.risk_band,
      key_factors: savedScore.key_factors,
      recommendation: savedScore.recommendation,
      reasoning: savedScore.reasoning,
      calculated_at: savedScore.calculated_at,
      expires_at: savedScore.expires_at,
      source: riskResult.source
    });
  } catch (err) {
    console.error('[Risk Score Error]:', err);
    res.status(500).json({ error: 'Failed to fetch risk score' });
  }
});

module.exports = router;
