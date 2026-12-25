/**
 * AMANI auth service — LIVE (Step 3).
 *
 * Login page: email + password → verified by a code sent to the linked mail.
 * Phone icon: passwordless — code straight to the phone (M-PESA mental model).
 * Sign-up tries SMS first and falls back to email when SMS is rejected. Email
 * proof creates a phone-limited account until phone ownership is confirmed.
 *
 * Endpoints used by this flow:
 *   POST /auth/login         { email, password }        → { user } (credentials check)
 *   POST /auth/signup/start  { phone, email }            → selected OTP channel
 *   POST /auth/signup/complete { profile, code, method } → { token, user }
 *   POST /auth/phone/start   { phone }                   → SMS code
 *   POST /auth/email/start   { email }                   → email code
 *   POST /auth/verify        { identity, method, code }  → { token, user }
 *   POST /auth/phone/verify  { code }                    → verified profile
 *   GET  /auth/session                                   → { user | null }
 *
 * Session persistence: 'amani.token' + 'amani.user' in localStorage
 * (try/catch-guarded). The token is only stored AFTER the code verifies —
 * the password alone never creates a session.
 *
 * Pilot note: with AUTH_DEV_EXPOSE_CODE=true the start responses include a
 * devCode (shown as a small chip) so the flow is testable without
 * SMS/email credentials. Remove the flag before real users.
 */

import api from './api';
import { AUTH_RULES } from '../lib/constants';

const TOKEN_KEY = 'amani.token';
const USER_KEY = 'amani.user';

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

/** Persist the session (called after OTP verify AND after passkey verify). */
export function storeSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem('amani.visited', '1'); // returning-user routing
  } catch {
    /* storage unavailable — session lives for the tab only */
  }
}

/**
 * Complete sign-up after the selected verification code is proven.
 * Phone verification enables money features; email fallback creates a
 * signed-in but phone-limited account until the user verifies their phone.
 */
export async function completeSignup({ full_name, phone, email, password, code, verification_method = 'phone' }) {
  const { data } = await api.post('/auth/signup/complete', {
    full_name,
    phone,
    email,
    password,
    code,
    verification_method,
    terms_accepted: true,
  });
  storeSession(data.token, data.user);
  return data.user;
}

/** Save the two sign-up preference answers (role, reminders). */
export async function setPreferences(prefs) {
  const { data } = await api.post('/auth/preferences', prefs);
  return data;
}

export function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = localStorage.getItem(USER_KEY);
    return token && user ? { token, user: JSON.parse(user) } : null;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

function friendlyError(err, fallback) {
  const status = err.response?.status;
  if (status === 401) return 'Invalid email or password.';
  return err.response?.data?.error || fallback;
}

/* ----------------------------------------------------------
 * Credentials (login + sign-up)
 * ---------------------------------------------------------- */

/** Prove the email+password pair. Does NOT create a session — the
    email code does that (the OTP is the authorization step). */
export async function loginWithPassword(email, password) {
  try {
    const { data } = await api.post('/auth/login', { email: email.trim(), password });
    return data.user;
  } catch (err) {
    throw new Error(friendlyError(err, 'Could not sign you in.'));
  }
}

/** Create the account. Does NOT create a session — the email code does. */
export async function registerUser({ full_name, phone, email, password }) {
  const phoneNormalized = normalizePhone(phone);
  if (!phoneNormalized) throw new Error('Enter a valid Kenyan phone number.');
  if (!validateEmail(email)) throw new Error('Enter a valid email address.');
  if (String(password).length < 8) throw new Error('Password must be at least 8 characters.');

  try {
    const { data } = await api.post('/auth/register', {
      phone_number: phoneNormalized,
      full_name: full_name.trim(),
      email: email.trim(),
      password,
    });
    return data.user;
  } catch (err) {
    if (err.response?.status === 400 && /exists/i.test(err.response?.data?.error || '')) {
      throw new Error('An account with that email or phone already exists. Sign in instead.');
    }
    throw new Error(friendlyError(err, 'Could not create your account.'));
  }
}

/* ----------------------------------------------------------
 * Code steps (shared by every flow)
 * ---------------------------------------------------------- */

export async function startSignup(phone, email) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Enter a valid Kenyan phone number.');
  if (!validateEmail(email)) throw new Error('Enter a valid email address.');
  try {
    const { data } = await api.post('/auth/signup/start', {
      phone: normalized,
      email: String(email).trim().toLowerCase(),
    });
    return {
      method: data.method,
      identity: data.identity,
      devCode: data.devCode,
      fallback: Boolean(data.fallback),
    };
  } catch (err) {
    // No response = the request never reached the server (wrong host,
    // backend unreachable, or no network). Say so instead of a long hang.
    if (!err.response) throw new Error('Could not reach the server. Check your connection and try again.');
    throw new Error(err.response?.data?.error || 'Could not start sign up verification.');
  }
}

export async function startPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Enter a valid Kenyan phone number.');
  try {
    const { data } = await api.post('/auth/phone/start', { phone: normalized });
    return { method: 'phone', identity: normalized, devCode: data.devCode };
  } catch (err) {
    throw new Error(err.response?.data?.error || 'Could not send the SMS code. Please try again later.');
  }
}

export async function startEmail(email) {
  if (!validateEmail(email)) throw new Error('Enter a valid email address.');
  const identity = String(email).trim().toLowerCase();
  try {
    const { data } = await api.post('/auth/email/start', { email: identity });
    return { method: 'email', identity, devCode: data.devCode };
  } catch (err) {
    // Resend cooldown (429): the previous code is still valid — continue quietly.
    if (err.response?.status === 429) return { method: 'email', identity, devCode: null, cooldown: true };
    throw new Error(err.response?.data?.error || 'Could not send the code.');
  }
}

export async function verifyCode(identity, method, code) {
  const { data } = await api.post('/auth/verify', { identity, method, code });
  storeSession(data.token, data.user);
  return { verified: true, user: data.user };
}

export async function verifyPhoneCode(code) {
  const { data } = await api.post('/auth/phone/verify', { code });
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {
    /* session still remains valid in memory */
  }
  return data.user;
}

export async function oauth(provider) {
  // STUB — real Google/Apple OAuth arrives after the pilot
  // (Google: free consent screen; Apple: requires a paid developer account).
  await new Promise((r) => setTimeout(r, 700));
  return { provider, verified: true };
}

/** Splash parallel check — resolves { user } | null. Always resolves. */
export async function getSession() {
  const stored = getStoredSession();
  if (!stored) return null;
  try {
    const { data } = await api.get('/auth/session');
    return data.user ? { user: data.user } : null;
  } catch {
    return null;
  }
}
