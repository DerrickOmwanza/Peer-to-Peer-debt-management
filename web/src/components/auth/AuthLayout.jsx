/**
 * AuthLayout — the single responsive wrapper for every auth screen.
 *
 * Same components, same flow — only the layout changes:
 *
 *  Mobile  (<640px)   full-screen column: wave header ~40% + rounded sheet below
 *  Tablet  (640–1023) centered glass card (max-w 520px), wave = card header ~30%
 *  Desktop (>=1024)   50/50 split: left brand panel (wave, big headline), right form
 *  Wide    (>=1920)   content capped so nothing stretches
 *
 * Handles: 100dvh, safe-area insets, overflow lock, aurora background.
 */

import { motion } from 'framer-motion';
import AuroraWave from './AuroraWave';
import { BRAND, MOTION } from '../../lib/constants';

/* Small inline logo mark — gradient rounded square with a "flow" glyph */
function LogoMark({ size = 36 }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl"
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #22D3EE 100%)',
      }}
      aria-hidden="true"
    >
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 16c2.5 0 2.5-8 5-8s2.5 8 5 8 2.5-8 5-8"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function AuthLayout({ headline, tagline, children }) {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-bg">
      {/* ---- MOBILE & TABLET: aurora behind everything ---- */}
      <div className="absolute inset-0 hidden sm:block">
        <AuroraWave className="opacity-70" />
      </div>

      {/* ================= DESKTOP: 50/50 split ================= */}
      <div className="relative mx-auto hidden min-h-[100dvh] w-full max-w-[2560px] lg:grid lg:grid-cols-2">
        {/* Left — full-height brand panel */}
        <div className="relative hidden overflow-hidden lg:block">
          <AuroraWave />
          <div className="relative z-10 flex h-full flex-col justify-between p-12">
            <div className="flex items-center gap-3">
              <LogoMark />
              <span className="text-lg font-semibold tracking-tight text-hi">{BRAND.name}</span>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={MOTION.spring}
            >
              <h1 className="max-w-md text-[clamp(2.25rem,3.5vw,3.5rem)] font-semibold leading-[1.08] tracking-tight text-hi">
                {headline}
              </h1>
              <p className="mt-4 max-w-sm text-lg text-lo">{tagline}</p>
            </motion.div>
            <p className="text-sm text-faint">
              Secure peer-to-peer lending · Automatic M-PESA repayment
            </p>
          </div>
        </div>

        {/* Right — vertically centered form column */}
        <div className="relative flex items-center justify-center px-8 py-12">
          <div className="w-full max-w-[420px]">
            {/* Mobile-style header hidden on desktop; headline lives left */}
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <LogoMark size={32} />
              <span className="font-semibold text-hi">{BRAND.name}</span>
            </div>
            <div className="mb-10 lg:hidden">
              <h1 className="text-3xl font-semibold tracking-tight text-hi">{headline}</h1>
              <p className="mt-2 text-lo">{tagline}</p>
            </div>
            {children}
          </div>
        </div>
      </div>

      {/* ============ MOBILE + TABLET (stacked layouts) ============ */}
      <div className="relative flex min-h-[100dvh] flex-col lg:hidden">
        {/* Wave header — ~40% viewport on mobile */}
        <div className="relative h-[38dvh] min-h-[240px] sm:hidden">
          <AuroraWave />
          <div className="relative z-10 flex items-center gap-3 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <LogoMark size={32} />
            <span className="font-semibold text-hi">{BRAND.name}</span>
          </div>
        </div>

        {/* Sheet — rounded top edge, overlaps the wave */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={MOTION.spring}
          className="glass relative -mt-8 flex-1 rounded-t-[28px] px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8"
        >
          <div className="mx-auto w-full max-w-[520px]">
            <h1 className="text-[clamp(1.75rem,6vw,2.25rem)] font-semibold tracking-tight text-hi">
              {headline}
            </h1>
            <p className="mt-2 text-lo">{tagline}</p>
            <div className="mt-8">{children}</div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
