/**
 * Auth service — MOCK LAYER (per spec).
 *
 * Swap point: when the real Node/Express API is ready, replace the
 * bodies of login / sendCode / verifyCode with fetch() calls.
 * The UI never changes — only this file.
 *
 * Mock behaviour:
 *  - login(email, password)          → resolves if format valid (700ms)
 *  - sendCode(email)                 → resolves (700ms)
 *  - verifyCode(code)                → '123456' succeeds, anything else rejects
 */

import { AUTH_RULES } from '../lib/constants';

const USE_MOCK = true;
const MOCK_DELAY = 700;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function validateEmail(email) {
  return AUTH_RULES.emailPattern.test(String(email).trim());
}

export function validatePassword(password) {
  return String(password).length >= AUTH_RULES.passwordMinLength;
}

export async function login(email, password) {
  if (!validateEmail(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (!validatePassword(password)) {
    throw new Error(`Password must be at least ${AUTH_RULES.passwordMinLength} characters.`);
  }

  if (USE_MOCK) {
    await delay(MOCK_DELAY);
    return { email: String(email).trim(), nextStep: 'verify' };
  }

  // TODO (real API): POST {VITE_API_BASE_URL}/auth/login
  throw new Error('Real API not wired yet.');
}

export async function sendCode(email) {
  if (!validateEmail(email)) {
    throw new Error('Enter a valid email address.');
  }

  if (USE_MOCK) {
    await delay(MOCK_DELAY);
    return { sentTo: String(email).trim() };
  }

  // TODO (real API): POST /auth/send-code
  throw new Error('Real API not wired yet.');
}

export async function verifyCode(code) {
  if (USE_MOCK) {
    await delay(MOCK_DELAY);
    if (code === AUTH_RULES.mockSuccessCode) {
      return { verified: true };
    }
    throw new Error("That code isn't right.");
  }

  // TODO (real API): POST /auth/verify-code
  throw new Error('Real API not wired yet.');
}
