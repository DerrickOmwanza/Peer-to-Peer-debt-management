/**
 * Screen: LOGIN — ONE column, consistent gaps (never split by space-between
 * except on short phones ≤700px tall, which keep the proven SE distribution).
 *
 * Order (top → bottom, all inside the dark zone):
 *   1. method ICONS (phone / Google / Apple)
 *   2. "or continue with" divider
 *   3. Email field · Password field · Forgot password?
 *   4. Log in button
 *   5. "New here? Sign up"
 *   6. Privacy · Terms (tiny, lowest)
 *
 * Sizes come from CSS variables set by AuthLayout (computeAuthLayout):
 * desktop & iPhone SE = today's exact sizes; tablets scale up; taller
 * phones grow gaps/heights a little (never >32px). Email + password proves
 * the account; a code to the linked mail authorizes the session.
 */

import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { AppleIcon, GoogleIcon, MailIcon, PadlockIcon, PhoneIcon } from '../../components/ui/icons';
import { loginWithPassword, startEmail, validateEmail } from '../../services/authService';
import { isAppleDevice } from '../../lib/device';
import useWindowSize from '../../lib/useWindowSize';
import { LAST_USED_KEY, MOTION, computeAuthLayout } from '../../lib/constants';

function readLastUsed() {
  try {
    return localStorage.getItem(LAST_USED_KEY);
  } catch {
    return null;
  }
}

export default function LoginScreen({ onLogin, onOAuth, onPhone, onSignup, onForgot }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const reduce = useReducedMotion();
  const lastUsed = useMemo(readLastUsed, []);

  const { w, h } = useWindowSize();
  const m = computeAuthLayout(w, h);
  const rootJustify = m.spreadShort
    ? 'justify-between' // short phones (incl. SE): proven distribution
    : 'justify-start lg:justify-center'; // else: top-anchored column / desktop centered

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = {};
    if (!email.trim()) errors.email = 'Enter your email.';
    if (!password) errors.password = 'Enter your password.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await loginWithPassword(email, password);
      // Credentials proven — the email code is the authorization step.
      // A 429 (resend cooldown) is fine: the previous code is still valid.
      const { devCode } = await startEmail(email);
      onLogin(email.trim(), devCode);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* Forgot password → email code sign-in (backend verifies by email;
     no password needed once the code checks out). */
  const handleForgot = async () => {
    setFormError('');
    if (!validateEmail(email)) {
      setFieldErrors((prev) => ({ ...prev, email: 'Enter your email to receive a code.' }));
      return;
    }
    setLoading(true);
    try {
      const { devCode } = await startEmail(email.trim());
      onForgot(email.trim(), devCode);
    } catch (err) {
      setFormError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const methods = [
    { id: 'phone', label: 'Continue with phone', Icon: PhoneIcon, oauth: false },
    { id: 'google', label: 'Continue with Google', Icon: GoogleIcon, oauth: true },
    ...(isAppleDevice()
      ? [{ id: 'apple', label: 'Continue with Apple', Icon: AppleIcon, oauth: true }]
      : []),
  ];

  return (
    <div className={`flex h-full w-full flex-col ${rootJustify}`}>
      {/* 1 — method icons */}
      <div className="flex items-center justify-center gap-4">
        {methods.map(({ id, label, Icon, oauth }, i) => (
          <motion.div
            key={id}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * MOTION.buttonStagger, duration: 0.3 }}
          >
            <button
              type="button"
              aria-label={label}
              title={id === 'phone' ? label : `${label.replace('Continue with ', '')} — coming soon`}
              onClick={() => (oauth ? onOAuth(id) : onPhone())}
              className="relative flex cursor-pointer items-center justify-center rounded-full border border-panel-line bg-white/[0.04] text-panel-ink backdrop-blur transition hover:-translate-y-0.5 hover:border-violet-core/50"
              style={{ width: 'var(--amani-icon, 48px)', height: 'var(--amani-icon, 48px)' }}
            >
              <Icon />
              {lastUsed === id && (
                <span
                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-cyan-core ring-2 ring-ink"
                  aria-hidden="true"
                />
              )}
            </button>
          </motion.div>
        ))}
      </div>

      {/* 2–4 — divider, fields, forgot, button (one consistent column) */}
      <div style={{ marginTop: 'var(--amani-gap-secta)' }}>
        <div className="flex items-center gap-4" aria-hidden="true">
          <span className="h-px flex-1 bg-panel-line" />
          <span className="text-panel-muted" style={{ fontSize: 'var(--amani-legal-font, 12px)' }}>
            or continue with
          </span>
          <span className="h-px flex-1 bg-panel-line" />
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col"
          style={{ marginTop: 'var(--amani-gap-md)', gap: 'var(--amani-gap-field)' }}
        >
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            icon={<MailIcon />}
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            icon={<PadlockIcon />}
            eye
            autoComplete="current-password"
            placeholder="••••••••"
          />

          <div className="flex items-center justify-end" style={{ minHeight: 20 }}>
            <button
              type="button"
              onClick={handleForgot}
              className="cursor-pointer text-panel-muted transition-colors hover:text-violet-core"
              style={{ fontSize: 'var(--amani-sub-font, 13px)' }}
            >
              Forgot password?
            </button>
          </div>

          {formError && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">
              {formError}
            </p>
          )}

          <Button type="submit" state={loading ? 'loading' : 'idle'}>
            {loading ? 'Signing in' : 'Log in'}
          </Button>
        </form>
      </div>

      {/* 5–6 — lowest section: sign up, then the tiny legal line */}
      <div style={{ marginTop: 'var(--amani-gap-sectb)' }}>
        <p className="text-center text-panel-muted" style={{ fontSize: 'var(--amani-sub-font, 14px)' }}>
          New here?{' '}
          <button
            type="button"
            onClick={onSignup}
            className="cursor-pointer font-semibold text-panel-ink underline-offset-4 transition-colors hover:text-violet-core hover:underline"
          >
            Sign up
          </button>
        </p>

        <p className="mt-3 text-center text-panel-muted" style={{ fontSize: 'var(--amani-legal-font, 11px)' }}>
          <a href="#privacy" className="transition-colors hover:text-panel-ink">
            Privacy
          </a>
          <span className="mx-1.5">·</span>
          <a href="#terms" className="transition-colors hover:text-panel-ink">
            Terms
          </a>
        </p>
      </div>
    </div>
  );
}
