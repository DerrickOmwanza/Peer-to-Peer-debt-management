/**
 * Button — the primary action.
 * - Indigo→violet gradient with a soft glow
 * - Press-scale (skipped when reduced motion)
 * - States: idle | loading (spinner) | success (checkmark)
 * - Min height 48px (44px+ tap target rule)
 */

import { motion, useReducedMotion } from 'framer-motion';
import { MOTION } from '../../lib/constants';

export default function Button({
  children,
  type = 'submit',
  disabled = false,
  state = 'idle', // 'idle' | 'loading' | 'success'
  full = true,
  onClick,
}) {
  const reduceMotion = useReducedMotion();
  const busy = state === 'loading';

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || busy}
      whileTap={reduceMotion ? undefined : { scale: MOTION.pressScale }}
      className={`relative inline-flex items-center justify-center rounded-[14px] font-semibold text-white transition-opacity ${
        full ? 'w-full' : ''
      } ${
        disabled || busy
          ? 'cursor-not-allowed opacity-70'
          : 'cursor-pointer hover:brightness-110'
      }`}
      style={{
        height: 'var(--amani-btn-h, 48px)',
        fontSize: 'var(--amani-input-font, 15px)',
        background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
        boxShadow: disabled || busy ? 'none' : '0 8px 28px rgba(124, 58, 237, 0.35)',
      }}
    >
      {state === 'loading' && <Spinner />}
      {state === 'success' && (
        <motion.svg
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 13l4 4L19 7"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      )}
      {state === 'idle' && children}
      {state === 'loading' && <span className="ml-3">{children}</span>}
    </motion.button>
  );
}

/* Small inline spinner (no default browser spinner) */
function Spinner() {
  return (
    <svg
      className="animate-spin"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
