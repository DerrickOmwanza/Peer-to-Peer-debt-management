/**
 * Screen: CODE
 * 6 OTP boxes (auto-advance, paste, backspace) + auto-submit on the 6th digit.
 * "Resend in 30s" countdown → tappable "Resend". Back arrow top-left.
 * Error state (passed via errorCount): boxes shake, clear, refocus first box,
 * one short red line — "Wrong code. Try again."
 */

import { useEffect, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import OtpInput from '../../components/auth/OtpInput';
import { ArrowLeftIcon } from '../../components/ui/icons';
import { maskIdentity, startEmail, startPhone } from '../../services/authService';
import { AUTH_RULES, TIMING } from '../../lib/constants';

const SHAKE = { x: [0, -8, 8, -6, 6, -3, 3, 0] };

export default function CodeScreen({ method, identity, errorCount = 0, devCode = null, onBack, onVerify }) {
  const reduce = useReducedMotion();
  const controls = useAnimationControls();
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(TIMING.resendSeconds);

  const send = () => {
    const fn = method === 'phone' ? startPhone : startEmail;
    fn(identity).catch(() => {}); // real API surfaces errors here in Step 3
  };

  // "Send" on first mount (error remounts skip the resend — the code is still valid)
  useEffect(() => {
    if (errorCount === 0) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown → tappable Resend
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const handleResend = () => {
    if (resendIn > 0) return;
    send();
    setResendIn(TIMING.resendSeconds);
  };

  // Auto-submit when the 6th digit lands
  useEffect(() => {
    if (code.length === AUTH_RULES.otpLength) {
      const t = setTimeout(() => onVerify(code), 120);
      return () => clearTimeout(t);
    }
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Error arrival: shake the boxes, clear them, refocus the first box
  useEffect(() => {
    if (errorCount > 0) {
      setCode('');
      if (!reduce) controls.start(SHAKE);
    }
  }, [errorCount]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="-ml-2 mb-6 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-panel-muted transition-colors hover:bg-panel-chip hover:text-panel-ink"
      >
        <ArrowLeftIcon />
      </button>

      <p className="mb-6 text-[14px] text-panel-muted" aria-live="polite">
        Code sent to <span className="font-medium text-panel-ink">{maskIdentity(identity, method)}</span>
      </p>

      {/* PILOT MODE ONLY — appears when AUTH_DEV_EXPOSE_CODE=true on the API */}
      {devCode && (
        <p className="mb-5 rounded-xl border border-panel-line bg-panel-chip px-4 py-2.5 text-[13px] text-panel-muted">
          Pilot mode — your code: <span className="font-semibold text-panel-ink">{devCode}</span>
        </p>
      )}

      <motion.div animate={controls}>
        <OtpInput value={code} onChange={setCode} length={AUTH_RULES.otpLength} autoFocus />
      </motion.div>

      {/* Error line — one short sentence, announced to screen readers */}
      {errorCount > 0 && (
        <p className="mt-3 text-[13px] text-danger" role="alert">
          Wrong code. Try again.
        </p>
      )}

      <div className="mt-7 text-center text-[13px] text-panel-muted" aria-live="polite">
        {resendIn > 0 ? (
          <span>
            Resend in <span className="font-medium text-panel-ink">{resendIn}s</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            className="cursor-pointer font-medium text-violet-core transition-colors hover:text-indigo-core"
          >
            Resend code
          </button>
        )}
      </div>
    </div>
  );
}
