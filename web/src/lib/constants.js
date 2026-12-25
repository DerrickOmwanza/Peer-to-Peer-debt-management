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
  desktopQuery: '(min-width: 1200px)',
  horizon: { mobile: 18, desktop: 22 }, // % of viewport height
  flare: { mobile: 56, desktop: 72 }, // sun glow diameter px
  glowOffset: 8, // glint center sits this far below the horizon line
  clearance: 32, // px of dark space between glow bottom and first content
};

/**
 * computeAuthLayout(w, h) — every auth-screen metric from viewport size.
 *  Desktop (≥1024w) : EXACTLY today's values (22% horizon, 420px column).
 *  iPhone SE (375×667): EXACTLY today's values (18% horizon, base sizes) —
 *    short phones keep the proven spread distribution.
 *  Taller phones: horizon sinks (18% → 35% cap), gaps/heights grow a little
 *    (gaps ≤32px) — spare height goes to the sky, never between content rows.
 *  Tablets (≥600w portrait): whole design scales up (60% column ≤560px,
 *    60–68px fields, 19px text, 64px icons, larger logo).
 *  Short landscape: compact sizes; scrolling allowed there only.
 */
export function computeAuthLayout(w, h) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  if (w >= 1200) { // laptop/desktop (tablets 600–1199w portrait scale up below)
    return {
      desktop: true, tablet: false, shortLandscape: false, spreadShort: false,
      horizonPct: 22, flarePx: 72, colW: 420,
      fieldH: 50, btnH: 48, iconPx: 48,
      gapField: 12, gapMd: 16, gapSectA: 20, gapSectB: 20,
      inputFont: 15, subFont: 14, legalFont: 11, logoPx: 34,
    };
  }

  const tablet = w >= 600 && h >= w;
  const shortLandscape = h < 520 && w > h;

  if (tablet && !shortLandscape) {
    const fieldH = Math.round(clamp(64 + (h - 1024) / 80, 64, 68));
    const iconPx = 64;
    const gapField = 16, gapMd = 24, gapSectA = 24, gapSectB = 28;
    const flarePx = 64;
    // Estimate the column height, then place the horizon so ~12% of the
    // screen remains below Privacy/Terms.
    const est = iconPx + gapSectA + 18 + gapMd + fieldH * 2 + gapField + 20 + gapField + fieldH + gapSectB + 48;
    const overhead = LAYOUT.glowOffset + flarePx / 2 + LAYOUT.clearance;
    const horizonPx = clamp(0.3 * h, 0.88 * h - est - overhead, 0.52 * h);
    return {
      desktop: false, tablet: true, shortLandscape: false, spreadShort: false,
      horizonPct: +(horizonPx / h * 100).toFixed(1), flarePx,
      colW: Math.min(560, Math.round(w * 0.6)),
      fieldH, btnH: fieldH, iconPx,
      gapField, gapMd, gapSectA, gapSectB,
      inputFont: 19, subFont: 16, legalFont: 13, logoPx: 44,
    };
  }

  if (shortLandscape) {
    return {
      desktop: false, tablet: false, shortLandscape: true, spreadShort: false,
      horizonPct: 18, flarePx: 56, colW: 420,
      fieldH: 46, btnH: 46, iconPx: 44,
      gapField: 8, gapMd: 12, gapSectA: 12, gapSectB: 16,
      inputFont: 16, subFont: 14, legalFont: 11, logoPx: 34, // 16px = no iOS focus-zoom
    };
  }

  // Phones: SE baseline at h≤667; taller screens grow horizon + sizes a little.
  const t = clamp((h - 667) / 300, 0, 1);
  const horizonPct = h <= 667 ? 18 : Math.min(35, 18 + (h - 667) * 0.085);
  return {
    desktop: false, tablet: false, shortLandscape: false,
    spreadShort: h <= 700, // short phones keep today's proven distribution
    horizonPct: +horizonPct.toFixed(1), flarePx: 56, colW: 420,
    fieldH: 56, btnH: 56, iconPx: Math.round(48 + 8 * t), // phones: 56px controls
    gapField: Math.round(12 + 8 * t), gapMd: Math.round(16 + 8 * t),
    gapSectA: Math.round(16 + 8 * t), gapSectB: Math.round(20 + 8 * t),
    inputFont: 16, subFont: 14, legalFont: 11, logoPx: 34, // 16px = no iOS focus-zoom
  };
}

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
  resendSeconds: 40, // matches the backend's OTP resend cooldown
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
