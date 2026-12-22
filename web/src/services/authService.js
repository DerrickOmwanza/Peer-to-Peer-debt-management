/**
 * AMANI auth service — LIVE (Step 3).
 * Passwordless: phone / email / OAuth. No passwords anywhere.
 *
 *   startPhone  → POST /auth/phone/start  → SMS code (Africa's Talking)
 *   startEmail  → POST /auth/email/start  → email code (nodemailer)
 *   verifyCode  → POST /auth/verify       → { token, user } (sign-in OR sign-up)
 *   oauth       → STUB (providers arrive after the pilot)
 *   getSession  → GET  /auth/session      → { user | null } (splash skip)
 *
 * Session persistence: 'amani.token' + 'amani.user' in localStorage
 * (try/catch-guarded — private mode and Capacitor WebViews can restrict it).
 *
 * Pilot note: with AUTH_DEV_EXPOSE_CODE=true the start responses include a
 * devCode so the flow is testable without SMS/email credentials. Remove the
 * flag before real users.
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

/* ----------------------------------------------------------
 * Flow methods
 * ---------------------------------------------------------- */

export async function startPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error('Enter a valid Kenyan phone number.');
  const { data } = await api.post('/auth/phone/start', { phone: normalized });
  return { identity: normalized, devCode: data.devCode };
}

export async function startEmail(email) {
  if (!validateEmail(email)) throw new Error('Enter a valid email address.');
  const identity = String(email).trim();
  const { data } = await api.post('/auth/email/start', { email: identity });
  return { identity, devCode: data.devCode };
}

export async function verifyCode(identity, method, code) {
  const { data } = await api.post('/auth/verify', { identity, method, code });
  try {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {
    /* storage unavailable — session lives for the tab only */
  }
  return { verified: true, user: data.user };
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
