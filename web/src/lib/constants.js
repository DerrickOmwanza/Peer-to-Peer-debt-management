/**
 * AMANI — central constants.
 * Breakpoints, motion values and auth timings live here so they can be
 * tweaked from one place.
 */

export const BREAKPOINTS = {
  mobileMax: 639, // < 640px
  tabletMax: 1023, // 640–1023px
  desktopMin: 1024, // >= 1024px
  wideMax: 2560, // content cap
};

/**
 * AUTH LAYOUT — the horizon and the form are positioned from THE SAME values
 * so they can never overlap at any screen size:
 *   formTop = horizon(% of height) + glowBottom + clearance
 *   glowBottom = glowOffset (glint sits below horizon) + flareRadius
 */
export const LAYOUT = {
  desktopQuery: '(min-width: 1024px)',
  horizon: { mobile: 18, desktop: 22 }, // % of viewport height
  flare: { mobile: 56, desktop: 72 }, // sun glow diameter px
  glowOffset: 8, // glint center sits this far below the horizon line
  clearance: 32, // px of dark space between glow bottom and first content
};

export const BRAND = {
  name: 'Amani',
  promise: 'Money between people, handled in peace.',
};

export const MOTION = {
  duration: { fast: 0.2, base: 0.35, slow: 0.6 },
  spring: { type: 'spring', stiffness: 320, damping: 28 },
  pressScale: 0.97,
  buttonStagger: 0.04, // login buttons stagger 40ms apart
  step: {
    // slide transition between auth steps
    initial: { opacity: 0, x: 28 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -18 },
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

export const TIMING = {
  mockDelay: 700, // mock authService latency
  resendSeconds: 30, // OTP resend countdown
  successHold: 1000, // success screen → auto-continue
};

/**
 * Splash choreography (seconds) — total under 2.4s. One continuous story:
 *  0.00–0.30  black reveals the ink base
 *  0.30       dawn glow fades in behind the stage
 *  0.55–1.0   the Summit draws itself (legs + floating crossbar)
 *  1.30–1.85  the finished mark rotates 180° (coin settle; mark is symmetric)
 *  1.35–1.7   "MANI" spans out letter by letter → AMANI
 *  1.95–2.40  the lockup glides to the top-left login position as the
 *              overlay fades (login is mounted beneath — no layout jump)
 *  2.20       login controls stagger in (40ms apart, handled by LoginScreen)
 */
export const SPLASH = {
  baseIn: 0.3,
  ignite: 0.3,
  markIn: 0.55,
  rotateStart: 1.3,
  rotateDur: 0.55,
  wordmarkIn: 1.35,
  settle: 1.95,
  settleDuration: 0.45,
  total: 2400,
};

export const AUTH_RULES = {
  // Kenyan numbers: 07XX…, 01XX…, 7XX…, 2547XX…, +2547XX…
  phonePattern: /^(?:\+?254|0)?([17]\d{8})$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  otpLength: 6,
  mockSuccessCode: '123456', // mock layer only
};

export const LAST_USED_KEY = 'amani.lastMethod';
