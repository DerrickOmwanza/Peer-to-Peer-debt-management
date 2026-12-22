/**
 * Loader — "Checking your code".
 * The Summit logo parts gently breathe / orbit. No default spinner.
 * Reduced motion: a calm opacity pulse instead.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { MARK_PATHS, MARK_PARTS, MarkGradient, MARK_STROKE } from '../brand/Logo';

export default function Loader({ size = 88 }) {
  const reduce = useReducedMotion();
  const gid = `amani-loader-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="status" aria-label="Checking your code">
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
          animate={
            reduce
              ? { opacity: [0.55, 1, 0.55] }
              : { y: [0, -2.5, 0], rotate: [0, 2.5, -2.5, 0] }
          }
          transition={
            reduce
              ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }
              : { duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }
          }
        />
      ))}
    </svg>
  );
}
