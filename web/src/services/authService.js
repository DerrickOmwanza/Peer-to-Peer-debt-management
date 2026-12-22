/**
 * AMANI auth service — MOCK LAYER.
 *
 * Passwordless: phone / email / OAuth. No passwords anywhere.
 *
 * Swap point: replace the bodies of startPhone / startEmail / verifyCode /
 * oauth with the real Node/Express endpoints. The UI never changes.
 *
 * Planned real endpoints (Step 3):
 *   startPhone  → POST /auth/phone/start   { phone }
 *   startEmail  → POST /auth/email/start   { email }
 *   verifyCode  → POST /auth/verify        { identity, code } → { token, user }
 *   oauth       → provider redirect flow
 *
 * Mock behaviour: 700ms latency; code "123456" verifies, anything else fails.
 */

import { AUTH_RULES, TIMING } from '../lib/constants';

const USE_MOCK = true;

function delay(ms = TIMING.mockDelay) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Normalize a Kenyan phone number to +2547XXXXXXXX / +2541XXXXXXXX, or null. */
export function normalizePhone(raw) {
  const cleaned = String(raw).replace(/[\s\-()]/g, '');
  const match = cleaned.match(AUTH_RULES.phonePattern);
  return match ? `+254${match[1]}` : null;
}

export function validateEmail(email) {
  return AUTH_RULES.emailPattern.test(String(email).trim());
}

/** Short, human display form: "+254 ••• ••• 678" / "j•••@gmail.com". */
export function maskIdentity(identity, method) {
  if (method === 'phone') {
    const digits = String(identity).replace(/\D/g, '');
    return `+254 ••• ••• ${digits.slice(-3)}`;
  }
  const [user, domain] = String(identity).split('@');
  return `${user.slice(0, 1)}•••@${domain}`;
}

/* ----------------------------------------------------------
 * Flow methods
 * ---------------------------------------------------------- */

export async function startPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Enter a valid Kenyan phone number.');
  if (USE_MOCK) {
    await delay();
    return { identity: normalized };
  }
  throw new Error('Real API not wired yet.'); // TODO Step 3
}

export async function startEmail(email) {
  if (!validateEmail(email)) throw new Error('Enter a valid email address.');
  if (USE_MOCK) {
    await delay();
    return { identity: String(email).trim() };
  }
  throw new Error('Real API not wired yet.'); // TODO Step 3
}

export async function verifyCode(code) {
  if (USE_MOCK) {
    await delay();
    if (String(code) === AUTH_RULES.mockSuccessCode) return { verified: true };
    throw new Error('Wrong code. Try again.');
  }
  throw new Error('Real API not wired yet.'); // TODO Step 3
}

export async function oauth(provider) {
  if (USE_MOCK) {
    await delay();
    return { provider, verified: true };
  }
  throw new Error('Real OAuth not wired yet.'); // TODO Step 3
}

/**
 * Session check — runs in parallel with the splash.
 * Resolves { user } when a valid session exists, null when signed out.
 * The splash skips straight to home when this resolves with a user.
 */
export async function getSession() {
  if (USE_MOCK) {
    await delay(150);
    return null; // no persistent session yet — Step 3 wires the JWT
  }
  throw new Error('Real API not wired yet.'); // TODO Step 3
}
