/**
 * BiometricSheet — the dark glass card for biometric sign-in.
 * Shared shell for Face ID now and Fingerprint later (kind prop);
 * the native system prompt always appears on its own — this card never
 * imitates or covers it.
 *
 * phases: scanning | processing | success | failed
 */

import { motion } from 'framer-motion';
import FaceIdScanner from './FaceIdScanner';
import { biometricLabel } from '../../services/biometrics';

const STATUS_TEXT = {
  scanning: 'Scanning',
  processing: 'Processing',
  success: 'Unlocked',
  failed: 'Not recognised',
};

export default function BiometricSheet({ kind = 'face', phase, speed = 1, onCancel, onRetry, onUsePassword, fallbackLabel = 'Use password' }) {
  const failed = phase === 'failed';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="w-[min(92vw,360px)] rounded-[24px] border border-white/10 bg-[#10171A]/90 p-6 backdrop-blur-xl"
      style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.55)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`${biometricLabel(kind)} sign in`}
    >
      <p className="text-center text-[12px] font-medium uppercase tracking-[0.22em] text-[#8D9A9C]">
        {biometricLabel(kind)}
      </p>

      <div className="mx-auto mt-2 w-[210px]">
        <FaceIdScanner phase={phase} speed={speed} />
      </div>

      <p
        className={`mt-2 text-center text-[14px] ${failed ? 'text-[#F27D7D]' : 'text-[#F2F5F4]'}`}
        aria-live="polite"
      >
        {STATUS_TEXT[phase]}
      </p>

      {/* Footer actions */}
      <div className="mt-4 flex items-center justify-center">
        {(phase === 'scanning' || phase === 'processing') && (
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-full px-5 py-2 text-[14px] text-[#8D9A9C] transition-colors hover:text-white"
          >
            Cancel
          </button>
        )}

        {failed && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="h-11 cursor-pointer rounded-full bg-accent px-6 text-[14px] font-semibold text-accent-ink transition hover:brightness-110"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onUsePassword}
              className="h-11 cursor-pointer rounded-full border border-white/15 px-6 text-[14px] font-medium text-white transition hover:border-white/30"
            >
              {fallbackLabel}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
