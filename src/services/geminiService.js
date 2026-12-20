/**
 * Google Gemini AI Service (FREE Alternative to AWS Nova)
 * Handles risk scoring and dispute analysis using Gemini Flash
 *
 * Free tier: 15 requests/min, 1,500 requests/day
 * Get API key: https://aistudio.google.com/apikey
 *
 * Fallback chain:
 *   1. Gemini API (if GEMINI_API_KEY is set and request succeeds)
 *   2. Local rule-based scoring (always works, no internet needed)
 */

const axios = require('axios');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT = 30000; // 30 seconds

/**
 * Internal: Call Gemini API with a prompt
 */
async function invokeGemini(prompt) {
  const response = await axios.post(
    `${GEMINI_BASE_URL}/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 500,
      },
    },
    {
      timeout: TIMEOUT,
      headers: { 'Content-Type': 'application/json' },
    }
  );

  const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  // Extract JSON from response (handles markdown code blocks)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON found in Gemini response');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Check if Gemini is configured
 */
function isConfigured() {
  return GEMINI_API_KEY && GEMINI_API_KEY.length > 10;
}

/* ============================================================
 * RISK SCORING
 * ============================================================ */

/**
 * Get borrower risk score using Gemini (free)
 * Falls back to local rule-based scoring on any failure
 */
async function getRiskScore(borrowerId, borrowerMetrics) {
  const { totalLoans = 0, defaultRate = 0, avgRepaymentDays = 30, loanFrequency = 0, disputeCount = 0 } = borrowerMetrics;

  // Try Gemini first
  if (isConfigured()) {
    try {
      const prompt = `You are a peer-to-peer lending risk assessment expert. Evaluate the following borrower for creditworthiness:

BORROWER METRICS:
- Total loans issued: ${totalLoans}
- Default rate: ${Number(defaultRate).toFixed(1)}%
- Average repayment time: ${avgRepaymentDays} days
- Loan frequency: ${loanFrequency} loans per quarter
- Disputes filed: ${disputeCount}

Based on these metrics, provide a risk assessment in the following JSON format:
{
  "riskScore": <integer 0-100>,
  "riskBand": "<Low|Medium|High>",
  "keyFactors": [<list of 3-5 key factors affecting risk>],
  "recommendation": "<Approve|Decline|Conditional>",
  "reasoning": "<2-3 sentence explanation>"
}

Respond ONLY with the JSON object, no additional text.`;

      console.log(`[Gemini] Requesting risk score for borrower ${borrowerId}...`);
      const result = await invokeGemini(prompt);
      console.log(`[Gemini] Risk score computed: ${result.riskScore} (${result.riskBand})`);

      return {
        success: true,
        riskScore: Number(result.riskScore),
        riskBand: result.riskBand,
        keyFactors: result.keyFactors || [],
        recommendation: result.recommendation,
        reasoning: result.reasoning,
        source: 'gemini',
      };
    } catch (err) {
      console.error('[Gemini] Risk score error:', err.message);
      console.log('[Gemini] Falling back to local rule-based scoring...');
    }
  }

  // FALLBACK: Local rule-based scoring (no internet / no API key needed)
  return localRiskScore(borrowerMetrics);
}

/**
 * Local rule-based risk scoring (deterministic, always works)
 * Mirrors the algorithm in src/routes/risk.js
 */
function localRiskScore(borrowerMetrics) {
  const { totalLoans = 0, defaultRate = 0, avgRepaymentDays = 30, loanFrequency = 0, disputeCount = 0 } = borrowerMetrics;

  let riskScore = 50;
  const factors = [];

  // Default rate impact
  if (defaultRate > 30) {
    riskScore += 30;
    factors.push('High default rate on previous loans');
  } else if (defaultRate > 10) {
    riskScore += 15;
    factors.push('Some defaults on previous loans');
  } else if (defaultRate === 0 && totalLoans > 0) {
    riskScore -= 15;
    factors.push('Perfect repayment history');
  }

  // Loan frequency impact
  if (loanFrequency >= 4) {
    riskScore -= 10;
    factors.push('Consistent loan activity');
  } else if (loanFrequency === 0) {
    riskScore += 10;
    factors.push('New borrower - no loan history');
  }

  // Repayment speed impact
  if (avgRepaymentDays > 60) {
    riskScore += 10;
    factors.push('Long repayment periods');
  } else if (avgRepaymentDays < 30) {
    riskScore -= 5;
    factors.push('Quick repayment periods');
  }

  // Dispute impact
  if (disputeCount > 2) {
    riskScore += 10;
    factors.push('Multiple disputes filed');
  } else if (disputeCount === 0 && totalLoans > 0) {
    riskScore -= 5;
    factors.push('No disputes on record');
  }

  riskScore = Math.max(0, Math.min(100, riskScore));

  let riskBand, recommendation;
  if (riskScore <= 33) {
    riskBand = 'Low';
    recommendation = 'Approve';
  } else if (riskScore <= 66) {
    riskBand = 'Medium';
    recommendation = 'Conditional';
  } else {
    riskBand = 'High';
    recommendation = 'Decline';
  }

  const reasoning = `Assessment based on ${totalLoans} loan(s) with ${Number(defaultRate).toFixed(1)}% default rate. Average repayment period: ${Number(avgRepaymentDays).toFixed(0)} days. ${factors.join(', ') || 'Insufficient history'}.`;

  return {
    success: true,
    riskScore,
    riskBand,
    keyFactors: factors.length ? factors : ['New borrower - limited history'],
    recommendation,
    reasoning,
    source: 'local-rules',
  };
}

/* ============================================================
 * DISPUTE ANALYSIS
 * ============================================================ */

/**
 * Analyze dispute using Gemini (free)
 * Falls back to neutral heuristic analysis on failure
 */
async function analyzeDispute(disputeData) {
  const { reason, evidence, loanAmount, borrowerName, lenderName } = disputeData;

  if (isConfigured()) {
    try {
      const evidenceText = typeof evidence === 'string' ? evidence : JSON.stringify(evidence);

      const prompt = `You are a peer-to-peer lending dispute resolution specialist. Analyze this dispute and suggest resolution:

LOAN DETAILS:
- Amount: Ksh ${loanAmount}
- Borrower: ${borrowerName}
- Lender: ${lenderName}

DISPUTE:
Reason: ${reason}
Evidence: ${evidenceText}

Provide your analysis in the following JSON format:
{
  "summary": "<1-2 sentence summary of the dispute>",
  "suggestion": "<specific resolution recommendation>",
  "confidence": <0-100 confidence in your suggestion>,
  "flags": [<any suspicious patterns or red flags detected>],
  "nextSteps": "<recommended next action>"
}

Respond ONLY with the JSON object, no additional text.`;

      console.log(`[Gemini] Analyzing dispute: "${reason.substring(0, 50)}..."`);
      const result = await invokeGemini(prompt);
      console.log(`[Gemini] Dispute analysis complete. Confidence: ${result.confidence}%`);

      return {
        success: true,
        summary: result.summary,
        suggestion: result.suggestion,
        confidence: result.confidence,
        flags: result.flags || [],
        nextSteps: result.nextSteps,
        source: 'gemini',
      };
    } catch (err) {
      console.error('[Gemini] Dispute analysis error:', err.message);
      console.log('[Gemini] Falling back to heuristic analysis...');
    }
  }

  // FALLBACK: Heuristic dispute analysis
  const lower = (reason || '').toLowerCase();
  const flags = [];

  if (lower.includes('delay') || lower.includes('late')) flags.push('Repayment delay reported');
  if (lower.includes('error') || lower.includes('technical')) flags.push('Claims technical issue');
  if (lower.includes('fraud') || lower.includes('scam')) flags.push('⚠️ Serious allegation - manual review recommended');
  if (flags.length === 0) flags.push('General disagreement on terms');

  return {
    success: true,
    summary: `Dispute regarding loan of Ksh ${loanAmount}: ${reason.substring(0, 100)}`,
    suggestion: 'Review repayment history for both parties; if borrower history is strong, grant a short grace period (3-5 days) before escalation.',
    confidence: 60,
    flags,
    nextSteps: 'Admin review recommended based on repayment history.',
    source: 'heuristic',
  };
}

/**
 * Health check - verify Gemini connectivity
 */
async function healthCheck() {
  if (!isConfigured()) {
    return {
      status: 'local-rules',
      note: 'GEMINI_API_KEY not set - using local rule-based scoring',
    };
  }

  try {
    const result = await getRiskScore('health-check', {
      totalLoans: 0,
      defaultRate: 0,
      avgRepaymentDays: 30,
      loanFrequency: 0,
      disputeCount: 0,
    });
    return {
      status: result.source === 'gemini' ? 'healthy' : 'local-rules',
      model: GEMINI_MODEL,
    };
  } catch (err) {
    return { status: 'error', error: err.message };
  }
}

module.exports = {
  getRiskScore,
  analyzeDispute,
  analyzeAgreement: async () => ({ success: false, source: 'not-implemented' }),
  healthCheck,
  localRiskScore,
  isConfigured,
};
