/**
 * Screen: SPLASH (under 2.4s, once per session on web / every cold start standalone)
 *
 *  0–300ms     gradient field fades in
 *  300–1100ms  Summit mark assembles — halves glide in from opposite corners,
 *              the bridge draws left→right, then the mark settles with a
 *              slight scale
 *  1000–1500ms the wordmark "Amani" rises in
 *  1400–2200ms three wave bands sweep in diagonally and settle into the exact
 *              position the login header occupies — the overlay then fades,
 *              and the real header (identical geometry) is revealed beneath
 *  2200ms      login buttons stagger in (LoginScreen handles the 40ms stagger)
 *
 *  Tap anywhere to skip. Reduced motion: a simple 300ms crossfade.
 */

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { SUMMIT_PATHS, SUMMIT_PARTS, SummitGradient } from '../../components/brand/Logo';
import { WAVE_LAYERS } from '../../components/auth/AuroraWave';
import { BRAND, SPLASH } from '../../lib/constants';

export default function SplashScreen({ onFinish }) {
  const reduce = useReducedMotion();
  const gid = `amani-splash-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const wgid = `${gid}-wave`;

  // Auto-finish at the end of the choreography
  useEffect(() => {
    const t = setTimeout(onFinish, SPLASH.total);
    return () => clearTimeout(t);
  }, [onFinish]);

  /* Reduced motion — simple 300ms crossfade of a static brand card */
  if (reduce) {
    return (
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        onClick={onFinish}
      >
        <div className="flex items-center gap-3">
          <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <SummitGradient id={gid} />
            </defs>
            {SUMMIT_PARTS.map((part) => (
              <path key={part} d={SUMMIT_PATHS[part]} fill={`url(#${gid})`} />
            ))}
          </svg>
          <span className="text-2xl font-semibold tracking-tight text-white">{BRAND.name}</span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 cursor-pointer bg-ink"
      onClick={onFinish}
      aria-hidden="true"
    >
      {/* 0–300ms — gradient field fades in */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: SPLASH.fieldIn, ease: 'easeOut' }}
        style={{
          background:
            'radial-gradient(80% 60% at 20% 10%, rgba(79,70,229,0.5), transparent 60%),' +
            'radial-gradient(70% 55% at 85% 30%, rgba(124,58,237,0.45), transparent 60%),' +
            'radial-gradient(60% 50% at 50% 95%, rgba(34,184,207,0.3), transparent 60%)',
        }}
      />

      {/* Centered mark + wordmark */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {/* 300–1100ms — the Summit assembles, then settles */}
        <motion.div
          style={{ transformBox: 'view-box' }}
          initial={{ scale: 0.96 }}
          animate={{ scale: [0.96, 1.04, 1] }}
          transition={{ delay: SPLASH.markSettle, duration: 0.35, ease: 'easeOut' }}
        >
          <svg width="118" height="118" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <SummitGradient id={gid} />
            </defs>
            {SUMMIT_PARTS.map((part, i) => {
              const fromLeft = i === 0;
              if (part === 'bar') {
                return (
                  <motion.path
                    key={part}
                    d={SUMMIT_PATHS[part]}
                    fill={`url(#${gid})`}
                    style={{ transformBox: 'view-box', transformOrigin: '21.8px 38px' }}
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    transition={{ delay: 0.85, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  />
                );
              }
              return (
                <motion.path
                  key={part}
                  d={SUMMIT_PATHS[part]}
                  fill={`url(#${gid})`}
                  initial={{ opacity: 0, x: fromLeft ? -36 : 36, y: 26 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: SPLASH.markIn, type: 'spring', stiffness: 200, damping: 22 }}
                />
              );
            })}
          </svg>
        </motion.div>

        {/* 1000–1500ms — wordmark rises */}
        <motion.span
          className="mt-4 font-semibold tracking-tight text-white"
          style={{ fontSize: 34 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: SPLASH.wordmarkIn, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {BRAND.name}
        </motion.span>
      </div>

      {/* 1400–2200ms — wave bands sweep in diagonally, settling at the bottom */}
      <div className="absolute inset-x-0 bottom-0 h-[45%]">
        <svg
          className="absolute bottom-0 left-[-20%] h-full w-[140%]"
          viewBox="0 0 1680 320"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={wgid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1680" y2="320">
              <stop offset="0" stopColor="#4F46E5" />
              <stop offset="0.5" stopColor="#7C3AED" />
              <stop offset="1" stopColor="#22B8CF" />
            </linearGradient>
          </defs>
          {WAVE_LAYERS.map((layer, i) => (
            <motion.path
              key={layer.className}
              d={layer.d}
              fill={`url(#${wgid})`}
              opacity={layer.opacity + 0.15}
              initial={{ x: -340, y: 130 }}
              animate={{ x: 0, y: 0 }}
              transition={{
                delay: SPLASH.waveSweep + i * SPLASH.waveStagger,
                duration: 0.8,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          ))}
        </svg>
      </div>
    </motion.div>
  );
}
