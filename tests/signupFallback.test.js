const crypto = require('crypto');
const express = require('express');
const request = require('supertest');

jest.mock('../src/config/database', () => ({ query: jest.fn() }));
jest.mock('../src/services/rateLimit', () => ({ rateLimited: jest.fn() }));
jest.mock('../src/services/otpDelivery', () => ({
  deliverCode: jest.fn(),
  sendVerificationEmail: jest.fn(),
}));

const pool = require('../src/config/database');
const { rateLimited } = require('../src/services/rateLimit');
const { deliverCode, sendVerificationEmail } = require('../src/services/otpDelivery');
// tests/setup.js installs fake timers globally, and bcryptjs captures
// setImmediate at load time. Restore real timers before the auth route
// (which loads bcryptjs) is required, or password hashing never completes.
jest.useRealTimers();
const authRoutes = require('../src/routes/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

beforeEach(() => {
  pool.query.mockReset().mockImplementation(async (sql) => {
    if (sql.includes('SELECT phone_number, email FROM users')) return { rows: [] };
    if (sql.includes('COUNT(*)::int AS n FROM verification_codes')) return { rows: [{ n: 0 }] };
    if (sql.includes('SELECT created_at FROM verification_codes')) return { rows: [] };
    if (sql.includes('INSERT INTO verification_codes')) return { rows: [{ id: 'otp-row' }] };
    if (sql.includes('SELECT * FROM verification_codes')) {
      return {
        rows: [{
          id: 'otp-row',
          attempts: 0,
          code_hash: crypto.createHash('sha256').update('123456').digest('hex'),
        }],
      };
    }
    if (sql.includes('INSERT INTO users')) {
      return {
        rows: [{
          id: 'user-id',
          phone_number: '+254712345678',
          full_name: 'Amani Test',
          email: 'person@example.com',
          wallet_balance: 0,
          status: 'pending_phone',
          phone_verified_at: null,
          email_verified_at: new Date('2026-01-01T00:00:00Z'),
        }],
      };
    }
    return { rows: [] };
  });
  rateLimited.mockResolvedValue(false);
  deliverCode.mockReset();
  sendVerificationEmail.mockReset().mockResolvedValue(true);
});

test('signup automatically delivers email OTP when SMS is rejected', async () => {
  deliverCode
    .mockResolvedValueOnce({ sent: false, reason: 'sms-rejected' })
    .mockResolvedValueOnce({ sent: true });

  const response = await request(app)
    .post('/api/auth/signup/start')
    .send({ phone: '+254712345678', email: 'person@example.com' });

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({
    method: 'email',
    identity: 'person@example.com',
    fallback: true,
  });
  expect(deliverCode.mock.calls.map(([method]) => method)).toEqual(['phone', 'email']);
});

test('successful SMS signup starts on phone without sending a second email code', async () => {
  deliverCode.mockResolvedValueOnce({ sent: true });

  const response = await request(app)
    .post('/api/auth/signup/start')
    .send({ phone: '+254712345678', email: 'person@example.com' });

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({ method: 'phone', identity: '+254712345678' });
  expect(deliverCode).toHaveBeenCalledTimes(1);
});

test('email-fallback signup completes with phone still unverified', async () => {
  const response = await request(app)
    .post('/api/auth/signup/complete')
    .send({
      full_name: 'Amani Test',
      phone: '+254712345678',
      email: 'person@example.com',
      password: 'a-secure-test-password',
      code: '123456',
      verification_method: 'email',
      terms_accepted: true,
    });

  expect(response.status).toBe(201);
  expect(response.body.phoneVerified).toBe(false);
  expect(response.body.user.phone_verified_at).toBeNull();
  expect(response.body.user.email_verified_at).toBeTruthy();
  expect(sendVerificationEmail).not.toHaveBeenCalled();

  const userInsert = pool.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO users'));
  expect(userInsert[1]).toContain('pending_phone');
  expect(userInsert[1][6]).toBeNull();
  expect(userInsert[1][7]).toBeInstanceOf(Date);
});
