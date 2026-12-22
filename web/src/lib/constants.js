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
  splashBudget: 2400, // reserved for Step 2c splash
};

export const AUTH_RULES = {
  // Kenyan numbers: 07XX…, 01XX…, 7XX…, 2547XX…, +2547XX…
  phonePattern: /^(?:\+?254|0)?([17]\d{8})$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  otpLength: 6,
  mockSuccessCode: '123456', // mock layer only
};

export const LAST_USED_KEY = 'amani.lastMethod';
