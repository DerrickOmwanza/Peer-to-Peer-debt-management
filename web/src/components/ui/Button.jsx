/**
 * Button — the primary action.
 * - Solid Calm Teal (#5ED6C1) with dark text — calm, no gradient, no glow
 * - Press-scale (skipped when reduced motion)
 * - States: idle | loading (spinner) | success (checkmark)
 * - Height from --amani-btn-h (48px desktop/phone baseline, grows on tablet)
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
      className={`relative inline-flex items-center justify-center rounded-[14px] font-semibold transition-opacity ${
        full ? 'w-full' : ''
      } ${
        disabled || busy
          ? 'cursor-not-allowed opacity-70'
          : 'cursor-pointer hover:brightness-110'
      }`}
      style={{
        height: 'var(--amani-btn-h, 48px)',
        fontSize: 'var(--amani-input-font, 15px)',
        background: 'var(--color-accent)',
        color: 'var(--color-accent-ink)',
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
            stroke="#06211C"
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
      <circle cx="12" cy="12" r="9" stroke="rgba(6,33,28,0.25)" strokeWidth="3" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="#06211C"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
