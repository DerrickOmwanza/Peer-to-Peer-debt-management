/**
 * Verification step: six-digit OTP, accessible countdown/resend, and an
 * explicit email fallback for signup when an accepted SMS never arrives.
 */

import { useEffect, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import OtpInput from '../../components/auth/OtpInput';
import { ArrowLeftIcon } from '../../components/ui/icons';
import { maskIdentity, startEmail, startPhone } from '../../services/authService';
import { AUTH_RULES, TIMING } from '../../lib/constants';

const SHAKE = { x: [0, -8, 8, -6, 6, -3, 3, 0] };

export default function CodeScreen({
  method,
  identity,
  errorCount = 0,
  devCode = null,
  skipInitialSend = false,
  signup = false,
  fallbackEmail = null,
  onFallbackEmail,
  onBack,
  onVerify,
}) {
  const reduce = useReducedMotion();
  const controls = useAnimationControls();
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(TIMING.resendSeconds);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState('');

  const send = async () => {
    setSending(true);
    setActionError('');
    try {
      const fn = method === 'phone' ? startPhone : startEmail;
      await fn(identity);
      setResendIn(TIMING.resendSeconds);
      return true;
    } catch (err) {
      setActionError(err.message || 'Could not send the code. Please try again.');
      return false;
    } finally {
      setSending(false);
    }
  };

  // Signup has already started delivery before transitioning here. Other
  // auth paths start delivery on mount as before.
  useEffect(() => {
    if (!skipInitialSend && errorCount === 0) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const handleResend = async () => {
    if (resendIn > 0 || sending) return;
    await send();
  };

  const handleEmailFallback = async () => {
    if (!fallbackEmail || sending) return;
    setSending(true);
    setActionError('');
    try {
      const delivery = await startEmail(fallbackEmail);
      onFallbackEmail?.(delivery);
    } catch (err) {
      setActionError(err.message || 'Could not send an email code. Please try again.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (code.length === AUTH_RULES.otpLength) {
      const timer = setTimeout(() => onVerify(code), 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [code, onVerify]);

  useEffect(() => {
    if (errorCount > 0) {
      setCode('');
      if (!reduce) controls.start(SHAKE);
    }
  }, [errorCount, controls, reduce]);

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

      <h1 className="text-[22px] font-semibold tracking-tight text-panel-ink">
        {method === 'phone' ? 'Check your phone' : 'Check your email'}
      </h1>
      <p className="mt-3 mb-6 text-[14px] text-panel-muted" aria-live="polite">
        Code sent to <span className="font-medium text-panel-ink">{maskIdentity(identity, method)}</span>
      </p>

      {signup && method === 'email' && (
        <p className="mb-5 rounded-xl border border-panel-line bg-panel-chip px-4 py-3 text-[13px] leading-relaxed text-panel-muted">
          Your email is verified when you enter this code. Your phone will stay unverified until you confirm it, so money features remain locked for now.
        </p>
      )}

      {devCode && (
        <p className="mb-5 rounded-xl border border-panel-line bg-panel-chip px-4 py-2.5 text-[13px] text-panel-muted">
          Pilot mode — your code: <span className="font-semibold text-panel-ink">{devCode}</span>
        </p>
      )}

      <motion.div animate={controls}>
        <OtpInput value={code} onChange={setCode} length={AUTH_RULES.otpLength} autoFocus />
      </motion.div>

      {errorCount > 0 && (
        <p className="mt-3 text-[13px] text-danger" role="alert">
          Wrong code. Try again.
        </p>
      )}
      {actionError && (
        <p className="mt-3 text-[13px] text-danger" role="alert">
          {actionError}
        </p>
      )}

      <div className="mt-7 flex flex-col items-center gap-3 text-center text-[13px] text-panel-muted" aria-live="polite">
        {resendIn > 0 ? (
          <span>
            Resend in <span className="font-medium text-panel-ink">{resendIn}s</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="cursor-pointer font-medium text-accent transition hover:brightness-125 disabled:cursor-wait disabled:opacity-60"
          >
            {sending ? 'Sending…' : 'Resend code'}
          </button>
        )}

        {fallbackEmail && resendIn <= 0 && (
          <button
            type="button"
            onClick={handleEmailFallback}
            disabled={sending}
            className="min-h-11 cursor-pointer rounded-full border border-panel-line px-5 font-medium text-panel-ink transition hover:border-accent hover:text-accent disabled:cursor-wait disabled:opacity-60"
          >
            {sending ? 'Sending…' : `Didn't get the SMS? Send by email`}
          </button>
        )}
      </div>
    </div>
  );
}
