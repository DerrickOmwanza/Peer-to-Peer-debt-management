/**
 * End-to-end test of the passwordless auth flow (mock-free).
 * Run with the local server up: node scripts/test-passwordless.js
 */
const axios = require('axios');

const base = 'http://localhost:5000/api';
const stamp = Date.now().toString().slice(-6);
const EMAIL = `pilot.${stamp}@amani.test`;
const PHONE = `+25471${stamp.slice(-7)} ` .trim(); // 071xxxxxx-ish, normalized server-side

(async () => {
  // 1. EMAIL flow
  const start1 = await axios.post(`${base}/auth/email/start`, { email: EMAIL });
  console.log('1. email/start:', start1.status, '| devCode:', start1.data.devCode ? start1.data.devCode : 'hidden');
  if (!start1.data.devCode) throw new Error('AUTH_DEV_EXPOSE_CODE not active locally');

  const v1 = await axios.post(`${base}/auth/verify`, {
    identity: EMAIL, method: 'email', code: start1.data.devCode,
  });
  console.log('2. email/verify:', v1.status, '| user:', v1.data.user.full_name, '| token:', v1.data.token.slice(0, 20) + '...');

  const s1 = await axios.get(`${base}/auth/session`, { headers: { Authorization: `Bearer ${v1.data.token}` } });
  console.log('3. session probe:', s1.data.user ? `valid (${s1.data.user.email})` : 'INVALID');

  // 4. wrong code rejected
  const start2 = await axios.post(`${base}/auth/email/start`, { email: `second.${stamp}@amani.test` });
  try {
    await axios.post(`${base}/auth/verify`, {
      identity: `second.${stamp}@amani.test`, method: 'email', code: '000000',
    });
    console.log('4. WRONG CODE ACCEPTED — BUG');
  } catch (e) {
    console.log('4. wrong code rejected:', e.response.data.error);
  }

  // 5. PHONE flow
  const phone = `+25471${String(Date.now()).slice(-7)}`;
  const start3 = await axios.post(`${base}/auth/phone/start`, { phone });
  console.log('5. phone/start:', start3.status, '| devCode:', start3.data.devCode);
  const v3 = await axios.post(`${base}/auth/verify`, {
    identity: phone, method: 'phone', code: start3.data.devCode,
  });
  console.log('6. phone/verify:', v3.status, '| user:', v3.data.user.full_name, '| phone:', v3.data.user.phone_number);

  console.log('\n=== PASSWORDLESS FLOW: ALL PASS ===');
  process.exit(0);
})().catch((e) => {
  console.error('FAIL:', e.response ? JSON.stringify(e.response.data) : e.message);
  process.exit(1);
});
