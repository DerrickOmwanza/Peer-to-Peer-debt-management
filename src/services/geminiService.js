/**
 * Multi-Provider FREE AI Service
 * Risk scoring & dispute analysis with automatic provider fallback:
 *
 *   1. Google Gemini  (if GEMINI_API_KEY set)   - blocked on some networks
 *   2. Groq Llama 3.3 (if GROQ_API_KEY set)     - free, fast, wide availability
 *   3. Local rules    (always)                  - zero config, works offline
 *
 * Get free keys:
 *   Gemini: https://aistudio.google.com/apikey        (1,500 req/day)
 *   Groq:   https://console.groq.com/keys             (14,400 req/day)
 */

const axios = require('axios');

const TIMEOUT = 30000; // 30 seconds

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

/* ============================================================
 * Provider adapters - each returns parsed JSON or throws
 * ============================================================ */

function extractJson(text) {
  const match = String(text).match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON found in AI response');
  return JSON.parse(match[0]);
}

async function invokeGemini(prompt) {
  const res = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 500 },
    },
    { timeout: TIMEOUT, headers: { 'Content-Type': 'application/json' } }
  );
  const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return extractJson(text);
}

async function invokeGroq(prompt) {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 500,
    },
    { timeout: TIMEOUT, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_API_KEY}` } }
  );
  const text = res.data?.choices?.[0]?.message?.content || '';
  return extractJson(text);
}

/**
 * Run prompt through the provider chain until one succeeds.
 * Returns { data, provider }
 */
async function invokeAI(prompt) {
  const providers = [];
  if (GEMINI_API_KEY && GEMINI_API_KEY.length > 10) providers.push({ name: 'gemini', fn: invokeGemini });
  if (GROQ_API_KEY && GROQ_API_KEY.length > 10) providers.push({ name: 'groq', fn: invokeGroq });

  let lastErr = null;
  for (const p of providers) {
    try {
      const data = await p.fn(prompt);
      return { data, provider: p.name };
    } catch (err) {
      lastErr = err;
      console.warn(`[AI] Provider "${p.name}" failed: ${err.message} - trying next...`);
    }
  }
  if (lastErr) throw lastErr;
  throw new Error('No AI provider configured (set GEMINI_API_KEY or GROQ_API_KEY)');
}

function isConfigured() {
  return (GEMINI_API_KEY && GEMINI_API_KEY.length > 10) || (GROQ_API_KEY && GROQ_API_KEY.length > 10);
}

/* ============================================================
 * RISK SCORING
 * ============================================================ */

async function getRiskScore(borrowerId, borrowerMetrics) {
  const { totalLoans = 0, defaultRate = 0, avgRepaymentDays = 30, loanFrequency = 0, disputeCount = 0 } = borrowerMetrics;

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

IMPORTANT SCALE SEMANTICS:
- riskScore measures DEFAULT RISK: 0 = zero risk (safest borrower), 100 = maximum risk (likely to default).
- riskBand must be derived from riskScore: Low = 0-33, Medium = 34-66, High = 67-100.
- A borrower with no defaults, early repayments, and no disputes should score near 0-25.

Respond ONLY with the JSON object, no additional text.`;

      console.log(`[AI] Requesting risk score for borrower ${borrowerId}...`);
      const { data: result, provider } = await invokeAI(prompt);

      // Normalize: enforce scale semantics regardless of model interpretation
      let score = Math.max(0, Math.min(100, Math.round(Number(result.riskScore) || 0)));
      const band = score <= 33 ? 'Low' : score <= 66 ? 'Medium' : 'High';
      let recommendation = ['Approve', 'Decline', 'Conditional'].includes(result.recommendation)
        ? result.recommendation
        : band === 'Low' ? 'Approve' : band === 'Medium' ? 'Conditional' : 'Decline';

      console.log(`[AI] Risk score via ${provider}: ${score} (${band})`);

      return {
        success: true,
        riskScore: score,
        riskBand: band,
        keyFactors: result.keyFactors || [],
        recommendation,
        reasoning: result.reasoning,
        source: provider,
      };
    } catch (err) {
      console.error('[AI] All providers failed:', err.message);
      console.log('[AI] Falling back to local rule-based scoring...');
    }
  }

  return localRiskScore(borrowerMetrics);
}

/**
 * Local rule-based risk scoring (deterministic, always works)
 */
function localRiskScore(borrowerMetrics) {
  const { totalLoans = 0, defaultRate = 0, avgRepaymentDays = 30, loanFrequency = 0, disputeCount = 0 } = borrowerMetrics;

  let riskScore = 50;
  const factors = [];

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

  if (loanFrequency >= 4) {
    riskScore -= 10;
    factors.push('Consistent loan activity');
  } else if (loanFrequency === 0) {
    riskScore += 10;
    factors.push('New borrower - no loan history');
  }

  if (avgRepaymentDays > 60) {
    riskScore += 10;
    factors.push('Long repayment periods');
  } else if (avgRepaymentDays < 30) {
    riskScore -= 5;
    factors.push('Quick repayment periods');
  }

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

      console.log(`[AI] Analyzing dispute: "${String(reason).substring(0, 50)}..."`);
      const { data: result, provider } = await invokeAI(prompt);
      console.log(`[AI] Dispute analysis via ${provider}. Confidence: ${result.confidence}%`);

      return {
        success: true,
        summary: result.summary,
        suggestion: result.suggestion,
        confidence: result.confidence,
        flags: result.flags || [],
        nextSteps: result.nextSteps,
        source: provider,
      };
    } catch (err) {
      console.error('[AI] Dispute analysis providers failed:', err.message);
      console.log('[AI] Falling back to heuristic analysis...');
    }
  }

  // FALLBACK: Heuristic dispute analysis
  const lower = (reason || '').toLowerCase();
  const flags = [];

  if (lower.includes('delay') || lower.includes('late')) flags.push('Repayment delay reported');
  if (lower.includes('error') || lower.includes('technical')) flags.push('Claims technical issue');
  if (lower.includes('job') || lower.includes('unemploy')) flags.push('Borrower cites loss of income');
  if (lower.includes('fraud') || lower.includes('scam')) flags.push('⚠️ Serious allegation - manual review recommended');
  if (flags.length === 0) flags.push('General disagreement on terms');

  return {
    success: true,
    summary: `Dispute regarding loan of Ksh ${loanAmount}: ${String(reason).substring(0, 100)}`,
    suggestion: 'Review repayment history for both parties; if borrower history is strong, grant a short grace period (3-5 days) before escalation.',
    confidence: 60,
    flags,
    nextSteps: 'Admin review recommended based on repayment history.',
    source: 'heuristic',
  };
}

/**
 * Health check - reports which provider is active
 */
async function healthCheck() {
  if (!isConfigured()) {
    return { status: 'local-rules', note: 'No AI keys set - using local rule-based scoring' };
  }

  try {
    const result = await getRiskScore('health-check', {
      totalLoans: 0, defaultRate: 0, avgRepaymentDays: 30, loanFrequency: 0, disputeCount: 0,
    });
    return {
      status: result.source,
      note: result.source === 'local-rules' ? 'Providers unreachable - used fallback' : `Live via ${result.source}`,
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
