/**
 * SuccessBadge — the Summit parts settle into the mark, then a
 * self-drawing checkmark completes inside the A. Reduced motion: fade in.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { MARK_PATHS, MARK_PARTS, MarkGradient, MARK_STROKE } from '../brand/Logo';
import { MOTION } from '../../lib/constants';

export default function SuccessBadge({ size = 96 }) {
  const reduce = useReducedMotion();
  const gid = `amani-success-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Verified">
      <defs>
        <MarkGradient id={gid} />
      </defs>

      {/* Parts settle into the mark */}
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
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.14, y: -4 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          transition={{ ...MOTION.spring, delay: i * 0.06 }}
        />
      ))}

      {/* Self-drawing checkmark inside the A */}
      <motion.path
        d="M23 46 L29 51.5 L41 43"
        fill="none"
        stroke="#22B8CF"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.45, ease: 'easeOut' }}
      />
    </svg>
  );
}
