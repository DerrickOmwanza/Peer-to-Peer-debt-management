/**
 * Loader — "Checking your code".
 * The Summit logo parts gently breathe / orbit. No default spinner.
 * Reduced motion: a calm opacity pulse instead.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { SUMMIT_PATHS, SUMMIT_PARTS, SummitGradient } from '../brand/Logo';

export default function Loader({ size = 88 }) {
  const reduce = useReducedMotion();
  const gid = `amani-loader-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="status" aria-label="Checking your code">
      <defs>
        <SummitGradient id={gid} />
      </defs>
      {SUMMIT_PARTS.map((part, i) => (
        <motion.path
          key={part}
          d={SUMMIT_PATHS[part]}
          fill={`url(#${gid})`}
          style={{ transformBox: 'view-box', transformOrigin: '32px 32px' }}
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
