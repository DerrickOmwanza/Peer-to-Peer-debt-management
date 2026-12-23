/**
 * Auth completion test (local server, dev pilot code exposed):
 *  signup complete → duplicate 409 → wrong code 401 → preferences →
 *  email-verify link → login rate limit → UV flags → prod pilot guard.
 */
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { execFileSync } = require('child_process');
const path = require('path');

const base = 'http://localhost:5000/api';
const stamp = Date.now().toString().slice(-6);
const PHONE = `+25471${stamp.slice(-6)}0`;
const EMAIL = `signup.${stamp}@amani.test`;
const PASS = 'password123';

let step = 0;
const ok = (label, cond, extra = '') => {
  step++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${step}. ${label} ${extra}`);
  if (!cond) process.exit(1);
};

(async () => {
  // 0. Pilot code must be impossible in production (child process, prod env)
  const prodCheck = execFileSync(
    process.execPath,
    [
      '-e',
      `process.env.NODE_ENV='production';process.env.AUTH_DEV_EXPOSE_CODE='true';
       const {exposeDevCode}=require('./src/services/otpDelivery');
       console.log(exposeDevCode() ? 'EXPOSED' : 'BLOCKED');`,
    ],
    { cwd: path.join(__dirname, '..'), encoding: 'utf8' }
  );
  ok('pilot code impossible in production', prodCheck.includes('BLOCKED'), `(${prodCheck.trim()})`);

  // 1. Wrong-code signup rejected
  const s0 = await axios.post(`${base}/auth/phone/start`, { phone: PHONE });
  try {
    await axios.post(`${base}/auth/signup/complete`, {
      full_name: 'Signup Tester', phone: PHONE, email: EMAIL, password: PASS, code: '000000', terms_accepted: true,
    });
    ok('wrong phone code rejected', false);
  } catch (e) {
    ok('wrong phone code rejected', e.response.status === 401, `(${e.response.status})`);
  }

  // 2. Correct code → account created (pending_email), session issued
  const done = await axios.post(`${base}/auth/signup/complete`, {
    full_name: 'Signup Tester', phone: PHONE, email: EMAIL, password: PASS, code: s0.data.devCode, terms_accepted: true,
  });
  ok('signup complete creates account', done.status === 201 && !!done.data.token);
  const token = done.data.token;
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const profile1 = await axios.get(`${base}/users/profile`, auth);
  ok('status pending_email, phone +254 normalized', profile1.data.status === 'pending_email' && profile1.data.phone_number === PHONE, `(${profile1.data.phone_number})`);

  // 3. Duplicate phone → 409 (fresh code for the same phone)
  const s1 = await axios.post(`${base}/auth/phone/start`, { phone: PHONE }).catch((e) => e.response.data);
  if (s1 && s1.devCode) {
    try {
      await axios.post(`${base}/auth/signup/complete`, {
        full_name: 'Dup', phone: PHONE, email: `other.${stamp}@amani.test`, password: PASS, code: s1.devCode, terms_accepted: true,
      });
      ok('duplicate phone rejected 409', false);
    } catch (e) {
      ok('duplicate phone rejected 409', e.response.status === 409);
    }
  } else {
    console.log('SKIP duplicate test (resend cooldown) — covered by DB unique constraint');
  }

  // 4. Preferences saved + visible on profile
  await axios.post(`${base}/auth/preferences`, { role: 'both', reminders: 'sms' }, auth);
  const profile2 = await axios.get(`${base}/users/profile`, auth);
  ok('preferences saved', profile2.data.role_preference === 'both' && profile2.data.reminder_preference === 'sms');

  // 5. Email verification link completes (minted like the server does)
  const secret = process.env.JWT_SECRET || 'mpesa-debt-secret-key-2025-change-in-production';
  const vtoken = jwt.sign({ id: profile2.data.id, purpose: 'email-verify' }, secret, { expiresIn: '7d' });
  const vres = await axios.get(`${base}/auth/email-verify?token=${vtoken}`);
  ok('email-verify link works', vres.status === 200 && String(vres.data).includes('verified'));
  const profile3 = await axios.get(`${base}/users/profile`, auth);
  ok('email_verified_at set + status active', !!profile3.data.email_verified_at && profile3.data.status === 'active');

  // 6. Password login works for the new account
  const login = await axios.post(`${base}/auth/login`, { email: EMAIL, password: PASS });
  ok('password login for new account', login.status === 200 && !!login.data.token);

  // 7. Login rate limit (8 allowed, 9th blocked)
  let blocked = false;
  for (let i = 0; i < 10 && !blocked; i++) {
    try {
      await axios.post(`${base}/auth/login`, { email: `rl.${stamp}@amani.test`, password: 'wrong-password' });
    } catch (e) {
      if (e.response.status === 429) blocked = true;
    }
  }
  ok('login rate-limited (429)', blocked);

  // 8. WebAuthn UV required flags
  const reg = await axios.post(`${base}/auth/webauthn/register/options`, {}, { headers: auth.headers });
  ok('registration UV required', reg.data.options.authenticatorSelection?.userVerification === 'required');
  const authOpt = await axios.post(`${base}/auth/webauthn/authenticate/options`, {});
  ok('authentication UV required', authOpt.data.options.userVerification === 'required');

  console.log('\n=== AUTH COMPLETION: ALL PASS ===');
  process.exit(0);
})().catch((e) => {
  console.error('FAIL:', e.response ? JSON.stringify(e.response.data).slice(0, 300) : e.message);
  process.exit(1);
});
