/**
 * Screen: SPLASH (under 2.4s, once per session on web / every cold start standalone)
 *
 *  0–300ms     dusk field fades in
 *  300–1100ms  the Summit draws itself — left leg, right leg (pathLength),
 *              then the floating crossbar; the mark settles with a slight scale
 *  1000–1500ms "MANI" rises in (the mark completes the word)
 *  1400–2200ms the sea's surface bands sweep in diagonally and settle into
 *              the position the login scene occupies — the overlay fades,
 *              revealing the real OceanDusk scene beneath
 *
 *  Tap anywhere to skip. Reduced motion: a simple 300ms crossfade.
 */

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { MARK_PATHS, MARK_PARTS, MarkGradient, MARK_STROKE } from '../../components/brand/Logo';
import { WAVE_LAYERS } from '../../components/brand/OceanDusk';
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
        <div className="flex items-center gap-2">
          <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <MarkGradient id={gid} />
            </defs>
            {MARK_PARTS.map((part) => (
              <path
                key={part}
                d={MARK_PATHS[part]}
                style={{ ...MARK_STROKE, stroke: `url(#${gid})` }}
              />
            ))}
          </svg>
          <span className="text-2xl font-semibold tracking-[0.14em] text-white">MANI</span>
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
      {/* 0–300ms — dusk field fades in */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: SPLASH.fieldIn, ease: 'easeOut' }}
        style={{
          background:
            'linear-gradient(to bottom, #07090F 0%, #101538 30%, #33255C 55%, #6B3F72 74%, #A85A6E 88%, #E0855F 100%)',
        }}
      />

      {/* Centered mark + wordmark */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {/* 300–1100ms — the Summit draws itself, then settles */}
        <motion.div
          initial={{ scale: 0.96 }}
          animate={{ scale: [0.96, 1.04, 1] }}
          transition={{ delay: SPLASH.markSettle, duration: 0.35, ease: 'easeOut' }}
        >
          <svg width="118" height="118" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <MarkGradient id={gid} />
            </defs>
            {MARK_PARTS.map((part, i) => {
              const delay = SPLASH.markIn + i * 0.22;
              return (
                <motion.path
                  key={part}
                  d={MARK_PATHS[part]}
                  style={{
                    ...MARK_STROKE,
                    stroke: `url(#${gid})`,
                    transformBox: 'view-box',
                    transformOrigin: '32px 32px',
                  }}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              );
            })}
          </svg>
        </motion.div>

        {/* 1000–1500ms — wordmark rises */}
        <motion.span
          className="mt-4 font-semibold tracking-[0.14em] text-white"
          style={{ fontSize: 30 }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: SPLASH.wordmarkIn, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          MANI
        </motion.span>
      </div>

      {/* 1400–2200ms — the sea sweeps in diagonally and settles */}
      <div className="absolute inset-x-0 bottom-0 h-[52%]">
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
              key={layer.key}
              d={layer.d}
              fill={`url(#${wgid})`}
              opacity={layer.opacity}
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
