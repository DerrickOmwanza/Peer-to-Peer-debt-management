/**
 * Screen: SPLASH — its own full window (under 2.4s, once per session on web /
 * every cold start standalone). The app opens HERE first: a dark horizon
 * screen where the brand is born, then hands over to login.
 *
 * Choreography — ONE motion story:
 *   0.3s   the Summit draws itself (legs + floating crossbar, pathLength)
 *   1.3s   the finished mark rotates 180° like a coin settling — the mark
 *          is mirror-symmetric, so it lands exactly as it started
 *   1.35s  "MANI" spans out letter by letter beside it → AMANI
 *   1.95s  the whole lockup glides to the top-left corner and shrinks to
 *          header size as this screen fades — login's identical brand row
 *          is at the same spot, so the handover is seamless
 *
 * Tap anywhere to skip. Reduced motion: a 300ms crossfade.
 *
 * UNITS RULE (hard-won): centering translates live on plain wrapper divs;
 * framer animates only px / unitless values on inner elements.
 */

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { MARK_PATHS, MARK_PARTS, MarkGradient, MARK_STROKE } from '../../components/brand/Logo';
import AmaniBackground from '../../components/brand/AmaniBackground';
import useWindowSize from '../../lib/useWindowSize';
import { BRAND, SPLASH, computeAuthLayout } from '../../lib/constants';

/* Header lockup geometry (AuthLayout brandRow): mark 34px, pads 20px (top-left,
   mobile) / 32px + 28px (sm+). The splash lockup is the same lockup at 84px,
   so the settle scale is 34/84 and the target is the header lockup's center. */
const HEADER = { padMobile: 20, padSmX: 32, padSmY: 28 };

function settleTarget(m) {
  const sm = window.innerWidth >= 640;
  const padL = sm ? HEADER.padSmX : HEADER.padMobile;
  const padT = sm ? HEADER.padSmY : HEADER.padMobile;
  const scale = m.logoPx / 84;

  // Measure the REAL lockup width (mark 84 + gap 18 + "MANI" at 44px Sora
  // with 0.14em tracking) so the settled lockup lands exactly on the
  // login brand row — no approximate offsets, no visible jump.
  let lockupW = 220 * scale;
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = '600 44px Sora';
    const ls = 0.14 * 44;
    lockupW = (84 + 18 + ctx.measureText('MANI').width + ls * 4) * scale;
  } catch {
    /* fallback width above */
  }

  const targetX = padL + lockupW / 2;
  const targetY = padT + m.logoPx / 2;
  return {
    dx: targetX - window.innerWidth / 2,
    dy: targetY - window.innerHeight * 0.38,
    scale,
  };
}

export default function SplashScreen({ onFinish }) {
  const reduce = useReducedMotion();
  const { w, h } = useWindowSize();
  const m = computeAuthLayout(w, h);
  const gid = `amani-splash-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const target = settleTarget(m);

  // Auto-finish at the end of the choreography
  useEffect(() => {
    const t = setTimeout(onFinish, SPLASH.total);
    return () => clearTimeout(t);
  }, [onFinish]);

  /* Reduced motion — 300ms crossfade of a static lockup */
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
        <div className="flex items-center gap-[18px]">
          <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <MarkGradient id={gid} />
            </defs>
            {MARK_PARTS.map((part) => (
              <path key={part} d={MARK_PATHS[part]} style={{ ...MARK_STROKE, stroke: `url(#${gid})` }} />
            ))}
          </svg>
          <span className="font-semibold tracking-[0.14em] text-white" style={{ fontSize: 44 }}>
            MANI
          </span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 cursor-pointer overflow-hidden bg-ink"
      onClick={onFinish}
      aria-hidden="true"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
    >
      {/* The splash's own window: the horizon scene lives here too */}
      <AmaniBackground horizonPct={m.horizonPct} flarePx={m.flarePx} />

      {/* Black reveals the scene (0–300ms) */}
      <motion.div
        className="absolute inset-0"
        style={{ background: '#000000' }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: SPLASH.baseIn, ease: 'easeOut' }}
      />

      {/* Stage: wrapper centers (plain div); inner motion animates px/scale only.
          No extra glow layer — the splash scene IS the login scene (same
          AmaniBackground, same metrics), so the handover has no hue shift. */}
      <div
        className="absolute"
        style={{ left: '50%', top: '38%', transform: 'translate(-50%, -50%)' }}
      >
        <motion.div
          className="flex items-center gap-[18px]"
          initial={{ x: 0, y: 0, scale: 1 }}
          animate={{ x: target.dx, y: target.dy, scale: target.scale }}
          transition={{
            delay: SPLASH.settle,
            duration: SPLASH.settleDuration,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {/* The mark: draws itself, then rotates 180° like a coin settling */}
          <motion.div
            style={{ transformPerspective: 700 }}
            initial={{ rotateY: 0, scale: 1 }}
            animate={{ rotateY: 180, scale: [1, 1.06, 1] }}
            transition={{
              rotateY: { delay: SPLASH.rotateStart, duration: SPLASH.rotateDur, ease: [0.22, 1, 0.36, 1] },
              scale: { delay: SPLASH.rotateStart, duration: SPLASH.rotateDur, ease: 'easeOut' },
            }}
          >
            <svg width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
              <defs>
                <MarkGradient id={gid} />
              </defs>
              {MARK_PARTS.map((part, i) => (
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
                  transition={{ delay: SPLASH.markIn + i * 0.16, duration: 0.4, ease: 'easeOut' }}
                />
              ))}
            </svg>
          </motion.div>

          {/* MANI spans out, letter by letter */}
          <span className="font-semibold tracking-[0.14em] text-white" style={{ fontSize: 44, lineHeight: 1 }}>
            {'MANI'.split('').map((ch, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: SPLASH.wordmarkIn + i * 0.09, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                {ch}
              </motion.span>
            ))}
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}
