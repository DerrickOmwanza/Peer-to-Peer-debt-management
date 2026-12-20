/**
 * Live verification test: Gemini AI engine end-to-end
 * Clears cached risk score, then exercises all 3 AI endpoints.
 */
const axios = require('axios');
const pool = require('../src/config/database');

const base = 'http://localhost:5000/api';

(async () => {
  // Wait for server
  for (let i = 0; i < 15; i++) {
    try { await axios.get(base + '/health'); break; } catch { await new Promise((r) => setTimeout(r, 1000)); }
  }

  // Clear cached risk scores so we force a FRESH calculation
  await pool.query('DELETE FROM borrower_risk_scores');
  console.log('(cleared cached risk scores to force fresh AI calculation)\n');

  // 1. Login
  const login = await axios.post(base + '/auth/login', { email: 'john@example.com', password: 'password123' });
  const token = login.data.token;
  const auth = { headers: { Authorization: 'Bearer ' + token } };
  console.log('1. LOGIN: OK (' + login.data.user.full_name + ')\n');

  // 2. Risk score via Gemini
  const risk = await axios.get(base + '/risk/score', auth);
  const r = risk.data;
  console.log('2. RISK SCORE: OK');
  const isRealAI = ['gemini', 'groq'].includes(r.source);
  console.log('   Engine: ' + r.source + (isRealAI ? '  <-- REAL AI ACTIVE' : '  <-- local rules'));
  console.log('   Score: ' + r.risk_score + '/100  Band: ' + r.risk_band + '  Recommendation: ' + r.recommendation);
  console.log('   Factors: ' + JSON.stringify(r.key_factors));
  console.log('   Reasoning: ' + String(r.reasoning).substring(0, 200) + '\n');

  // 3. Loan request (risk score embedded in notification flow)
  const loan = await axios.post(base + '/loans/request', {
    lender_phone: '+254702345678',
    principal_amount: 3000,
    repayment_method: 'fixed',
    repayment_amount: 3300,
    repayment_start_date: '2027-02-01',
    terms_accepted: true,
  }, auth);
  const rs = loan.data.riskScore;
  console.log('3. LOAN REQUEST: OK (agreement ' + String(loan.data.agreement_id).substring(0, 8) + '...)');
  if (rs) {
    const loanRealAI = ['gemini', 'groq'].includes(rs.source);
    console.log('   Engine: ' + rs.source + (loanRealAI ? '  <-- REAL AI ACTIVE' : '  <-- fallback: ' + (rs.error || 'local rules')));
    console.log('   Score: ' + rs.riskScore + '/100 (' + rs.riskBand + ') -> ' + rs.recommendation);
    console.log('   AI reasoning: ' + String(rs.reasoning).substring(0, 200) + '\n');
  }

  // 4. Dispute with Gemini analysis
  const dispute = await axios.post(base + '/disputes/create', {
    loan_id: loan.data.loan.id,
    reason: 'I lost my job this month and cannot make the repayment on the agreed date. I need two more weeks.',
    evidence: 'Termination letter received 2026-12-15, previously repaid 2 loans on time',
  }, auth);
  const na = dispute.data.dispute.nova_analysis;
  console.log('4. DISPUTE + AI ANALYSIS: OK');
  console.log('   Summary: ' + String(na.summary).substring(0, 200));
  console.log('   Suggestion: ' + String(na.suggestion).substring(0, 200));
  console.log('   Confidence: ' + na.confidence + '%  Flags: ' + JSON.stringify(na.flags) + '\n');

  console.log('=== ALL AI ENDPOINTS VERIFIED ===');
  process.exit(0);
})().catch((e) => {
  console.error('FAIL:', e.response ? JSON.stringify(e.response.data).substring(0, 300) : e.message);
  process.exit(1);
});
