/**
 * MethodButton — one sign-in method row.
 *  variant 'primary' → filled indigo→violet gradient with soft glow (phone)
 *  variant 'quiet'   → bordered row on the form panel (Google / Apple / email)
 *  lastUsed          → small "Last used" badge on the right
 * Tap target: 52px.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { MOTION } from '../../lib/constants';

export default function MethodButton({ icon, label, onClick, variant = 'quiet', lastUsed = false, disabled = false }) {
  const reduce = useReducedMotion();
  const primary = variant === 'primary';

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileTap={reduce ? undefined : { scale: MOTION.pressScale }}
      className={`relative flex h-[52px] w-full cursor-pointer items-center gap-3 rounded-[14px] px-4 text-[15px] font-medium transition ${
        primary ? 'text-white hover:brightness-110' : 'text-panel-ink hover:bg-panel-chip'
      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
      style={
        primary
          ? {
              background: 'linear-gradient(135deg,#4F46E5 0%,#7C3AED 100%)',
              boxShadow: '0 8px 24px rgba(124,58,237,.28)',
            }
          : { border: '1px solid var(--color-panel-line)' }
      }
    >
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>

      {lastUsed && (
        <span
          className={`ml-auto rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
            primary ? 'border border-white/40 text-white/90' : 'border border-panel-line text-panel-muted'
          }`}
        >
          Last used
        </span>
      )}
    </motion.button>
  );
}
