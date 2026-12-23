/**
 * Biometrics service — Face ID now, fingerprint later. Same flow, same UI.
 *
 * REAL AUTHENTICATION MODEL (WebAuthn passkeys):
 *  - The device creates/scans biometrics internally. We NEVER see, capture
 *    or store face/fingerprint data — only a public key on the server.
 *  - Login = server-issued one-time challenge → device signs it →
 *    server verifies the signature. An animation alone never logs anyone in.
 *  - Users enable it AFTER a normal login. Password login stays the fallback.
 *
 * BACKEND STILL TO BUILD (Step 3b, before wiring into login):
 *  1. @simplewebauthn/server on the Node backend
 *  2. DB table: webauthn_credentials (user_id, credential_id, public_key,
 *     counter, transports, label, created_at)
 *  3. Endpoints: POST /auth/webauthn/register/options + /register/verify
 *     (authenticated — enrollment), POST /auth/webauthn/authenticate/options
 *     + /authenticate/verify (short-lived challenge, 5 min)
 *  4. RP_ID / origin config per environment (localhost dev, Vercel prod)
 *
 * Until then everything here is detection + UI scaffolding behind the
 * DEV preview route. Fingerprint later = same challenge flow, different
 * authenticator label — zero animation/state-machine rewrites.
 */

const BACKEND_READY = false;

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

/* ----------------------------------------------------------
 * Challenge flow — TODO (Step 3b backend)
 * ---------------------------------------------------------- */

export async function startBiometricLogin(/* kind */) {
  if (!BACKEND_READY) throw new Error('backend-not-ready');
  // 1. POST /auth/webauthn/authenticate/options → challenge + allowCredentials
  // 2. navigator.credentials.get({ publicKey })
  // 3. POST /auth/webauthn/authenticate/verify → { token, user }
  throw new Error('backend-not-ready');
}

export async function registerBiometric(/* kind, label */) {
  if (!BACKEND_READY) throw new Error('backend-not-ready');
  // Requires an authenticated session (enrollment after normal login):
  // 1. POST /auth/webauthn/register/options (Authorization: Bearer …)
  // 2. navigator.credentials.create({ publicKey })
  // 3. POST /auth/webauthn/register/verify
  throw new Error('backend-not-ready');
}
