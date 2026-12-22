/**
 * Screen: SPLASH — "First Light" (under 2.4s, once per session on web /
 * every cold start standalone). Renders as an OVERLAY on top of the login
 * so its ending melts into the real page with no layout jump.
 *
 *  0–300ms     black → ink base
 *  300–1000ms  the bloom ignites at the top; the rim arc draws itself
 *              (stroke-dashoffset)
 *  900–1500ms  the logo mark assembles just below the arc; the wordmark
 *              "MANI" rises in
 *  1500–2200ms the lockup settles into its login position (top-left) as the
 *              overlay fades — login's own brand row is already beneath it
 *  2200ms      the login buttons stagger in (LoginScreen entranceDelay)
 *
 *  Tap anywhere to skip. Reduced motion: a 300ms crossfade.
 */

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { MARK_PATHS, MARK_PARTS, MarkGradient, MARK_STROKE } from '../../components/brand/Logo';
import { BRAND, SPLASH } from '../../lib/constants';

export default function SplashScreen({ onFinish }) {
  const reduce = useReducedMotion();
  const gid = `amani-splash-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // Auto-finish at the end of the choreography
  useEffect(() => {
    const t = setTimeout(onFinish, SPLASH.total);
    return () => clearTimeout(t);
  }, [onFinish]);

  /* Reduced motion — 300ms crossfade of a static brand card */
  if (reduce) {
    return (
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onFinish}
      >
        <div className="flex items-center gap-2">
          <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <MarkGradient id={gid} />
            </defs>
            {MARK_PARTS.map((part) => (
              <path key={part} d={MARK_PATHS[part]} style={{ ...MARK_STROKE, stroke: `url(#${gid})` }} />
            ))}
          </svg>
          <span className="text-2xl font-semibold tracking-[0.14em] text-white">MANI</span>
        </div>
      </motion.div>
    );
  }

  /* Settle target: the login brand row (top-left corner) */
  const dx = 37 - window.innerWidth / 2;
  const dy = 37 - window.innerHeight * 0.055;

  return (
    <motion.div
      className="fixed inset-0 z-50 cursor-pointer bg-ink"
      onClick={onFinish}
      aria-hidden="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      {/* 0–300ms — black → ink base */}
      <motion.div
        className="absolute inset-0 bg-ink"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: SPLASH.baseIn, ease: 'easeOut' }}
      />

      {/* The bloom ignites (drawn by AmaniBackground geometry, re-created here) */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: '50%',
          top: '20%',
          width: 'min(52vw, 560px)',
          height: 'min(52vw, 560px)',
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(circle, rgba(234,246,255,0.85) 0%, rgba(34,184,207,0.20) 30%, rgba(124,58,237,0.12) 52%, rgba(7,9,15,0) 70%)',
        }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: SPLASH.ignite, duration: 0.7, ease: 'easeOut' }}
      />

      {/* 300–1000ms — the rim arc draws itself (stroke-dashoffset) */}
      <svg
        className="absolute"
        style={{ top: 0, left: 0, width: '100%', height: '55vh' }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gid}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgba(234,246,255,0.9)" />
            <stop offset="0.4" stopColor="rgba(34,184,207,0.45)" />
            <stop offset="1" stopColor="rgba(124,58,237,0)" />
          </linearGradient>
        </defs>
        <motion.path
          d="M-2,14 Q50,2 102,14"
          fill="none"
          stroke={`url(#${gid}-rim)`}
          strokeWidth="0.35"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: SPLASH.ignite, duration: SPLASH.arcDraw, ease: 'easeInOut' }}
        />
      </svg>

      {/* 900–1500ms — mark assembles just below the arc; 1500–2200ms — settles
          into the login position (top-left) as the overlay fades beneath it */}
      <motion.div
        className="absolute flex flex-col items-center"
        style={{ left: '50%', top: '38%', x: '-50%', y: '-50%' }}
        initial={{ opacity: 0, y: 14 }}
        animate={{
          opacity: [0, 1, 1, 1],
          x: ['-50%', '-50%', `${dx}px`],
          y: ['-50%', '-50%', `${dy}px`],
          scale: [1, 1, 0.34],
        }}
        transition={{
          opacity: { times: [0, 0.38, 0.62, 1], duration: 2.2 },
          x: { delay: SPLASH.settle, duration: SPLASH.settleDuration, ease: [0.22, 1, 0.36, 1] },
          y: { delay: SPLASH.settle, duration: SPLASH.settleDuration, ease: [0.22, 1, 0.36, 1] },
          scale: { delay: SPLASH.settle, duration: SPLASH.settleDuration, ease: [0.22, 1, 0.36, 1] },
        }}
      >
        <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
          <defs>
            <MarkGradient id={`${gid}-mark`} />
          </defs>
          {MARK_PARTS.map((part, i) => (
            <motion.path
              key={part}
              d={MARK_PATHS[part]}
              style={{
                ...MARK_STROKE,
                stroke: `url(#${gid}-mark)`,
                transformBox: 'view-box',
                transformOrigin: '32px 32px',
              }}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: SPLASH.markIn + i * 0.16, duration: 0.4, ease: 'easeOut' }}
            />
          ))}
        </svg>
        <motion.span
          className="mt-3 font-semibold tracking-[0.14em] text-white"
          style={{ fontSize: 22 }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: SPLASH.wordmarkIn, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          MANI
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
