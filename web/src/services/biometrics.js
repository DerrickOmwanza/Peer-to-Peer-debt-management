/**
 * Biometrics service — LIVE passkey flow (Face ID now, fingerprint later).
 *
 * Real authentication, WebAuthn end-to-end:
 *  - Enrollment: after a normal login, the device creates a passkey
 *    (Face ID / fingerprint prompt is the OS's own — we never see it).
 *    Only the PUBLIC key is stored on the server. No biometric data
 *    ever leaves the device; there is no camera capture.
 *  - Login: server sends a one-time challenge → device signs it with
 *    the enrolled key → server verifies → JWT session. An animation
 *    alone never logs anyone in.
 *  - Password/OTP login remains the permanent fallback.
 *  - Button visibility: a device shows "Continue with Face ID" only when
 *    it has a platform authenticator AND this browser enrolled before
 *    (local flag set at enrollment time).
 *
 * Fingerprint later = same challenge flow + sheet; only the label and
 * the OS prompt differ.
 */

import api from './api';
import { storeSession } from './authService';

/* ---------------- base64url helpers ---------------- */

const b64urlEncode = (buf) => {
  const bytes = new Uint8Array(buf);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const b64urlDecode = (str) => {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob((str + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer;
};

/* ---------------- detection ---------------- */

/** What does this device/browser support? (WebAuthn can't distinguish
    face vs fingerprint — the platform authenticator decides internally.) */
export async function detectBiometric() {
  const supported =
    typeof window !== 'undefined' && 'PublicKeyCredential' in window;
  let platform = false;
  if (supported) {
    try {
      platform = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platform = false;
    }
  }
  return { passkeysSupported: supported, platformAuthenticator: platform };
}

/** Apple devices get the "Face ID" label; elsewhere the same flow is the
    device's fingerprint/face unlock (Android). */
export function biometricLabel(kind = 'face') {
  const apple = /iPhone|iPad|Mac/i.test(navigator.userAgent || '');
  if (kind === 'face') return apple ? 'Face ID' : 'Face unlock';
  return 'Fingerprint';
}

/** Chosen animation style ('face' | 'fingerprint'), persisted per device. */
export function getBioStyle() {
  try {
    return localStorage.getItem('amani.bioStyle') === 'fingerprint' ? 'fingerprint' : 'face';
  } catch {
    return 'face';
  }
}

export function setBioStyle(style) {
  try {
    localStorage.setItem('amani.bioStyle', style);
  } catch {
    /* ignore */
  }
}

/** Has THIS browser enrolled a passkey for this kind before? */
export function hasEnrolledOnDevice(kind = 'face') {
  try {
    return localStorage.getItem(`amani.bioEnrolled.${kind}`) === '1';
  } catch {
    return false;
  }
}

function setEnrolledOnDevice(kind) {
  try {
    localStorage.setItem(`amani.bioEnrolled.${kind}`, '1');
  } catch {
    /* ignore */
  }
}

/* ---------------- encode device responses ---------------- */

function encodeAssertion(a) {
  return {
    id: a.id,
    rawId: b64urlEncode(a.rawId),
    type: a.type,
    response: {
      clientDataJSON: b64urlEncode(a.response.clientDataJSON),
      authenticatorData: b64urlEncode(a.response.authenticatorData),
      signature: b64urlEncode(a.response.signature),
      userHandle: a.response.userHandle ? b64urlEncode(a.response.userHandle) : null,
    },
  };
}

function encodeAttestation(a) {
  return {
    id: a.id,
    rawId: b64urlEncode(a.rawId),
    type: a.type,
    response: {
      clientDataJSON: b64urlEncode(a.response.clientDataJSON),
      attestationObject: b64urlEncode(a.response.attestationObject),
      transports: a.response.getTransports ? a.response.getTransports() : undefined,
    },
  };
}

/* ---------------- error reasons (honest failure copy) ---------------- */

/** Tag any failure with a reason the UI can phrase honestly: cancelled |
    unavailable | network | rejected. WebAuthn collapses user-cancel and
    prompt timeout into NotAllowedError, so 'cancelled' copy covers both
    ("cancelled or timed out") — never claim a face wasn't recognised. */
function tagBiometricError(err) {
  const e = err instanceof Error ? err : new Error(String(err || 'Biometric failed'));
  if (!e.biometricReason) {
    if (e.name === 'NotAllowedError') e.biometricReason = 'cancelled';
    else if (e.name === 'InvalidStateError' || e.name === 'NotSupportedError' || e.name === 'SecurityError') {
      e.biometricReason = 'unavailable';
    } else if (e.response) e.biometricReason = 'rejected';
    else e.biometricReason = 'network';
  }
  return e;
}

function unavailableError(message) {
  const e = new Error(message);
  e.name = 'NotSupportedError';
  e.biometricReason = 'unavailable';
  return e;
}

/* ---------------- challenge prefetch ----------------
   Strict browsers want credentials.get/create called inside (or a tick
   after) the tap gesture; an awaited network round-trip breaks that.
   Prefetching the one-time challenge (5-minute server TTL) keeps the
   device prompt within a tick of the tap. The cache is consumed on use,
   so retries always get a fresh challenge. */
const OPTIONS_TTL_MS = 4 * 60 * 1000;
const optionsCache = { auth: null, register: null };

function prefetchOptions(kind) {
  const cached = optionsCache[kind];
  if (cached && Date.now() - cached.at < OPTIONS_TTL_MS) return cached.promise;
  const path = kind === 'auth' ? '/auth/webauthn/authenticate/options' : '/auth/webauthn/register/options';
  const entry = { at: Date.now(), promise: null };
  entry.promise = api
    .post(path, {}, { timeout: 15000 })
    .then((r) => r.data)
    .catch((err) => {
      if (optionsCache[kind] === entry) optionsCache[kind] = null;
      throw tagBiometricError(err);
    });
  optionsCache[kind] = entry;
  return entry.promise;
}

/** Prefetch the login challenge (when Unlock appears / after a failed attempt). */
export function prefetchAuthOptions() {
  return prefetchOptions('auth');
}

/** Prefetch the enrollment challenge (before opening the enroll sheet). */
export function prefetchRegisterOptions() {
  return prefetchOptions('register');
}

function takeOptions(kind) {
  const cached = optionsCache[kind];
  if (cached) {
    optionsCache[kind] = null; // consume: every attempt uses its own challenge
    if (Date.now() - cached.at < OPTIONS_TTL_MS) return cached.promise;
  }
  return prefetchOptions(kind);
}

/* ---------------- flows ---------------- */

/** Sign in with the enrolled passkey. Resolves { user }; stores the session.
    Throws a tagged error (err.biometricReason) on failure. */
export async function startBiometricLogin(kind = 'face') {
  try {
    if (!('PublicKeyCredential' in window)) throw unavailableError('Passkeys are not supported on this device.');
    const data = await takeOptions('auth');
    const o = data.options;

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: b64urlDecode(o.challenge),
        rpId: o.rpId,
        timeout: o.timeout || 60000,
        userVerification: o.userVerification || 'preferred',
        allowCredentials: (o.allowCredentials || []).map((c) => ({
          id: b64urlDecode(c.id),
          type: c.type,
          transports: c.transports,
        })),
      },
    });

    const { data: res } = await api.post(
      '/auth/webauthn/authenticate/verify',
      { response: encodeAssertion(assertion) },
      { timeout: 15000 }
    );
    storeSession(res.token, res.user);
    return res.user;
  } catch (err) {
    throw tagBiometricError(err);
  }
}

/** Enroll this device's passkey (must be signed in).
    Throws a tagged error (err.biometricReason) on failure. */
export async function registerBiometric(kind = 'face', label) {
  try {
    if (!('PublicKeyCredential' in window)) throw unavailableError('Passkeys are not supported on this device.');
    const data = await takeOptions('register');
    const o = data.options;

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: b64urlDecode(o.challenge),
        rp: o.rp,
        user: {
          id: b64urlDecode(o.user.id),
          name: o.user.name,
          displayName: o.user.displayName,
        },
        pubKeyCredParams: o.pubKeyCredParams,
        timeout: o.timeout || 60000,
        attestation: o.attestation || 'none',
        authenticatorSelection: o.authenticatorSelection,
        excludeCredentials: (o.excludeCredentials || []).map((c) => ({
          id: b64urlDecode(c.id),
          type: c.type,
          transports: c.transports,
        })),
      },
    });

    const { data: res } = await api.post(
      '/auth/webauthn/register/verify',
      { response: encodeAttestation(credential), label: label || biometricLabel(kind) },
      { timeout: 15000 }
    );
    setEnrolledOnDevice(kind);
    return res;
  } catch (err) {
    throw tagBiometricError(err);
  }
}
