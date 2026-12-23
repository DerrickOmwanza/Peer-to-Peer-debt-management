/**
 * FaceIdScanner — animated biometric scan (SVG, teal on dark, 60fps).
 *
 * Sequence (driven by the `phase` prop):
 *   scanning    1) four corner brackets fly inward and snap
 *               2) a 3D head mesh (triangles + glowing points) draws itself
 *                  from the forehead down, turning slightly (depth)
 *               3) a soft light beam sweeps down/up over the mesh; a thin
 *                  segmented ring rotates around it
 *   processing  mesh points stream into a glowing ring
 *   success     ring pulses once, a tick draws itself
 *   failed      mesh breaks apart gently in the error colour
 *
 * The head is a GENERIC graphic — never the user's face. No camera, no
 * image capture. Transform/opacity only; reduced motion = static mesh.
 * Fingerprint later reuses this sheet with a different glyph layer.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useId, useMemo } from 'react';

const TEAL = '#5ED6C1';
const ERROR = '#F27D7D';
const CX = 100;
const CY = 112;
const RING_R = 88;

/** Deterministic head mesh: ellipsoid front hemisphere, triangulated. */
function buildMesh() {
  const ROWS = 9;
  const COLS = 11;
  const points = [];
  for (let r = 0; r < ROWS; r++) {
    const phi = 0.28 + (r / (ROWS - 1)) * 1.95; // forehead → chin
    for (let c = 0; c < COLS; c++) {
      const th = -1.15 + (c / (COLS - 1)) * 2.3; // left ←→ right
      const sp = Math.sin(phi);
      points.push({
        x: CX + 64 * sp * Math.sin(th),
        y: CY - 86 * Math.cos(phi),
        z: sp * Math.cos(th), // depth: front-center brightest
        row: r,
      });
    }
  }
  const idx = (r, c) => r * COLS + c;
  const triangles = [];
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = points[idx(r, c)];
      const b = points[idx(r, c + 1)];
      const d = points[idx(r + 1, c)];
      const e = points[idx(r + 1, c + 1)];
      const avg = (a.z + b.z + d.z + e.z) / 4;
      const P = (p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      triangles.push({ d: `M${P(a)} L${P(b)} L${P(d)} Z`, row: r, depth: avg });
      triangles.push({ d: `M${P(b)} L${P(e)} L${P(d)} Z`, row: r, depth: avg });
    }
  }
  triangles.forEach((t, i) => {
    t.dx = (((i * 37) % 25) - 12) * 1.5;
    t.dy = (((i * 53) % 25) - 12) * 1.5;
  });
  return { points, triangles };
}

const BRACKETS = [
  { d: 'M18 54 V26 H46', dx: -26, dy: -26 },
  { d: 'M182 54 V26 H154', dx: 26, dy: -26 },
  { d: 'M18 166 V194 H46', dx: -26, dy: 26 },
  { d: 'M182 166 V194 H154', dx: 26, dy: 26 },
];

export default function FaceIdScanner({ phase = 'scanning' }) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const mesh = useMemo(buildMesh, []);

  const failed = phase === 'failed';
  const processing = phase === 'processing';
  const success = phase === 'success';
  const scanning = phase === 'scanning';

  const stroke = failed ? ERROR : TEAL;

  /* Reduced motion: one calm static frame. */
  if (reduce) {
    return (
      <svg viewBox="0 0 200 220" className="h-auto w-full" role="img" aria-label="Face scan">
        {mesh.triangles.map((t, i) => (
          <path
            key={i}
            d={t.d}
            fill="none"
            stroke={success ? TEAL : failed ? ERROR : TEAL}
            strokeWidth="0.7"
            opacity={0.15 + 0.6 * Math.max(0, t.depth)}
          />
        ))}
        <circle cx={CX} cy={CY} r={RING_R} fill="none" stroke={TEAL} strokeWidth="1.5" opacity="0.35" />
        {success && (
          <path d="M80 118 L96 134 L126 100" fill="none" stroke={TEAL} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    );
  }

  const streamSources = [5, 17, 29, 41, 53, 65, 77, 89].map((i) => mesh.points[i]);

  return (
    <svg viewBox="0 0 200 220" className="h-auto w-full" role="img" aria-label="Face scan">
      <defs>
        <linearGradient id={`beam-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(94,214,193,0)" />
          <stop offset="0.5" stopColor="rgba(94,214,193,0.5)" />
          <stop offset="1" stopColor="rgba(94,214,193,0)" />
        </linearGradient>
        <filter id={`soft-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id={`head-${uid}`}>
          <ellipse cx={CX} cy={CY} rx="78" ry="98" />
        </clipPath>
      </defs>

      {/* 1 · Lock-on brackets fly in and snap */}
      {BRACKETS.map((b, i) => (
        <motion.path
          key={i}
          d={b.d}
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
          initial={{ x: b.dx, y: b.dy, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24, delay: i * 0.05 }}
        />
      ))}

      {/* Segmented ring rotating around the head (scanning) */}
      {scanning && (
        <motion.g
          style={{ transformBox: 'view-box', transformOrigin: '100px 112px' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
        >
          <circle cx={CX} cy={CY} r={RING_R} fill="none" stroke={TEAL} strokeWidth="2" strokeDasharray="10 15" opacity="0.65" />
        </motion.g>
      )}

      {/* 2 · Head mesh — draws from forehead down, turns slightly */}
      <motion.g
        style={{ transformBox: 'view-box', transformOrigin: '100px 112px' }}
        animate={scanning ? { scaleX: [1, 0.94, 1.02, 1] } : { scaleX: 1 }}
        transition={{ duration: 2.6, ease: 'easeInOut' }}
        opacity={processing ? 0.45 : 1}
      >
        <g clipPath={`url(#head-${uid})`}>
          {mesh.triangles.map((t, i) => (
            <motion.path
              key={i}
              d={t.d}
              fill="none"
              strokeWidth="0.7"
              initial={{ opacity: 0 }}
              animate={{
                opacity: failed ? 0 : 0.15 + 0.6 * Math.max(0, t.depth),
                x: failed ? t.dx : 0,
                y: failed ? t.dy : 0,
                stroke: failed ? ERROR : TEAL,
              }}
              transition={{
                opacity: { delay: failed ? 0 : 0.25 + t.row * 0.07, duration: failed ? 0.7 : 0.3 },
                x: { duration: 0.7, ease: 'easeOut' },
                y: { duration: 0.7, ease: 'easeOut' },
                stroke: { duration: 0.3 },
              }}
            />
          ))}
          {mesh.points.map((p, i) => (
            <motion.circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="1.6"
              initial={{ opacity: 0 }}
              animate={{ opacity: failed ? 0 : 0.25 + 0.7 * Math.max(0, p.z) }}
              transition={{ delay: 0.25 + p.row * 0.07, duration: 0.3 }}
              fill={failed ? ERROR : TEAL}
            />
          ))}

          {/* 3 · Scan beam sweeps down and up, brightening what it crosses */}
          {scanning && (
            <motion.rect
              x="16"
              width="168"
              height="20"
              fill={`url(#beam-${uid})`}
              filter={`url(#soft-${uid})`}
              initial={{ attrY: 28 }}
              animate={{ attrY: [28, 172, 28] }}
              transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut', delay: 0.85 }}
            />
          )}
        </g>
      </motion.g>

      {/* 4 · Processing: mesh points stream into the glowing ring */}
      {(processing || success) && (
        <>
          <motion.circle
            cx={CX}
            cy={CY}
            r={RING_R}
            fill="none"
            stroke={TEAL}
            strokeWidth="3"
            initial={{ opacity: 0 }}
            animate={{ opacity: success ? 0.9 : 0.75 }}
            transition={{ duration: 0.3 }}
          />
          <circle cx={CX} cy={CY} r={RING_R} fill="none" stroke={TEAL} strokeWidth="7" opacity="0.25" filter={`url(#soft-${uid})`} />
          {processing &&
            streamSources.map((p, i) => {
              const ang = ((-90 + i * 45) * Math.PI) / 180;
              const tx = CX + RING_R * Math.cos(ang);
              const ty = CY + RING_R * Math.sin(ang);
              return (
                <motion.circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="2.3"
                  fill={TEAL}
                  initial={{ x: 0, y: 0, opacity: 0 }}
                  animate={{ x: tx - p.x, y: ty - p.y, opacity: [0, 1, 1, 0] }}
                  transition={{ delay: i * 0.05, duration: 0.55, ease: 'easeIn' }}
                />
              );
            })}
        </>
      )}

      {/* 5 · Success: ring pulses once, tick draws itself */}
      {success && (
        <>
          <motion.circle
            cx={CX}
            cy={CY}
            r={RING_R}
            fill="none"
            stroke={TEAL}
            strokeWidth="3"
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            initial={{ scale: 0.94, opacity: 0.9 }}
            animate={{ scale: [0.94, 1.05, 1], opacity: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
          <motion.path
            d="M80 118 L96 134 L126 100"
            fill="none"
            stroke={TEAL}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.35, ease: 'easeOut' }}
          />
        </>
      )}
    </svg>
  );
}
