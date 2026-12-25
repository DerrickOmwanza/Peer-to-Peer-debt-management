/**
 * BiometricSheet — centred overlay with a dimmed background; the chosen
 * engine (Face ID / Fingerprint, identical {start, stop} contract) runs
 * inside. Optional title (enrollment) and style chooser.
 *
 * Props:
 *   authFactory   () => Promise — resolves true only after server verification
 *   onDone        () => void    — verified → proceed
 *   onCancel      () => void    — Cancel / "Use password" → password flow
 *   speed         number        — animation clock multiplier (preview slow-mo)
 *   style         'face' | 'fingerprint'
 *   title         string        — e.g. 'Unlock faster with biometrics?'
 *   onStyleChange (style) => void — when provided, style pills are shown
 */

import { motion } from 'framer-motion';
import FaceIdScanner from './FaceIdScanner';
import FingerprintScanner from './FingerprintScanner';

export default function BiometricSheet({
  authFactory,
  onDone,
  onCancel,
  cancelLabel = 'Use password',
  speed = 1,
  style = 'face',
  title,
  onStyleChange,
}) {
  const Scanner = style === 'fingerprint' ? FingerprintScanner : FaceIdScanner;

  return (
    /* Card anchored in the upper half: the OS biometric sheet slides up
       from the bottom on mobile and must not cover the scanning card. */
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-start gap-4 bg-black/55 px-4 pt-[13vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
    >
      {title && (
        <p className="text-center text-[16px] font-medium text-[#F2F5F4]">{title}</p>
      )}

      {onStyleChange && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-2" role="group" aria-label="Animation style">
            {['face', 'fingerprint'].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={style === s}
                onClick={() => onStyleChange(s)}
                className={`h-9 cursor-pointer rounded-full px-4 text-[13px] font-medium transition ${
                  style === s
                    ? 'bg-accent text-accent-ink'
                    : 'border border-white/15 text-white/70 hover:border-white/30 hover:text-white'
                }`}
              >
                {s === 'face' ? 'Face style' : 'Fingerprint style'}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#8D9A9C]">Your device chooses how it verifies you.</p>
        </div>
      )}

      <Scanner
        key={style}
        active
        authFactory={authFactory}
        onDone={onDone}
        onCancel={onCancel}
        cancelLabel={cancelLabel}
        speed={speed}
      />
    </motion.div>
  );
}
