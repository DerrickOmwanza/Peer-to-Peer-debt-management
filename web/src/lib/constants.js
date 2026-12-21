/**
 * Central constants — breakpoints & motion values.
 * Tweak here; every component reads from this file.
 */

export const BREAKPOINTS = {
  mobileMax: 639, // < 640px
  tabletMax: 1023, // 640–1023px
  desktopMin: 1024, // >= 1024px
  wideMin: 1920, // cap content width
};

export const MOTION = {
  duration: {
    fast: 0.2,
    base: 0.35,
    slow: 0.6,
  },
  spring: {
    type: 'spring',
    stiffness: 320,
    damping: 28,
  },
  screen: {
    // slide-in from the right (used between auth steps)
    initial: { opacity: 0, x: 32 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  pressScale: 0.97, // button press effect
};

export const BRAND = {
  name: 'P2P Debt',
  tagline: 'Pick up right where you left off.',
};

export const AUTH_RULES = {
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  passwordMinLength: 8,
  otpLength: 6,
  otpResendSeconds: 30,
  mockSuccessCode: '123456', // mock layer only
};
