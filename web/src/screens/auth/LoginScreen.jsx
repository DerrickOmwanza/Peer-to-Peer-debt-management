/**
 * Screen 1: LOGIN
 *
 * - "Welcome back" + tagline (lives in the desktop brand panel via AuthLayout)
 * - Underline inputs: email + password (eye toggle), inline validation
 * - "Forgot password?" → sends a reset code (mock) with state feedback
 * - Gradient primary button: idle → loading → success
 * - Social row (mock: coming-soon note) + "New here? Sign up" footer
 *
 * Step 1 scope: after successful mock login the button flips to a success
 * state and announces next step — navigation into the OTP flow lands in Step 2.
 */

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import AuthLayout from '../../components/auth/AuthLayout';
import Button from '../../components/ui/Button';
import Input, { MailIcon, LockIcon } from '../../components/ui/Input';
import SocialRow from '../../components/auth/SocialRow';
import { login, sendCode, validateEmail, validatePassword } from '../../services/authService';
import { AUTH_RULES, BRAND, MOTION } from '../../lib/constants';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [buttonState, setButtonState] = useState('idle'); // idle | loading | success
  const [sentTo, setSentTo] = useState('');
  const [forgotState, setForgotState] = useState('idle'); // idle | sending | sent
  const [socialNote, setSocialNote] = useState('');
  const reduceMotion = useReducedMotion();

  const clearFieldError = (key) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));

  /* ---- Submit: validate → mock login (700ms) → success state ---- */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = {};
    if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
    if (!validatePassword(password))
      errors.password = `At least ${AUTH_RULES.passwordMinLength} characters.`;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setButtonState('loading');
      const result = await login(email, password);
      setButtonState('success');
      setSentTo(result.email);
      // Step 2 will navigate to the OTP verification flow here.
    } catch (err) {
      setButtonState('idle');
      setFormError(err.message);
    }
  };

  /* ---- Forgot password: fire-and-feedback (mock) ---- */
  const handleForgot = async () => {
    if (forgotState !== 'idle') return;
    if (!validateEmail(email)) {
      setFieldErrors((prev) => ({ ...prev, email: 'Enter your email first, then tap reset.' }));
      return;
    }
    try {
      setForgotState('sending');
      await sendCode(email);
      setForgotState('sent');
    } catch {
      setForgotState('idle');
    }
  };

  const handleSocial = (provider) => {
    setSocialNote(`${provider} sign-in is coming soon.`);
    setTimeout(() => setSocialNote(''), 2500);
  };

  return (
    <AuthLayout headline="Welcome back" tagline={BRAND.tagline}>
      <motion.form
        onSubmit={handleSubmit}
        noValidate
        initial={reduceMotion ? false : MOTION.screen.initial}
        animate={MOTION.screen.animate}
        transition={MOTION.screen.transition}
        className="w-full"
      >
        {/* Live region for form-level feedback */}
        <div aria-live="polite">
          {formError && (
            <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
              {formError}
            </p>
          )}
          {buttonState === 'success' && sentTo && (
            <p className="mb-4 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-[13px] text-success">
              Signed in as {sentTo}. Verification flow lands in the next build.
            </p>
          )}
          {socialNote && (
            <p className="mb-4 rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-lo">
              {socialNote}
            </p>
          )}
        </div>

        <div className="space-y-6">
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            error={fieldErrors.email}
            icon={<MailIcon />}
            autoComplete="email"
            inputMode="email"
          />

          <div>
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              error={fieldErrors.password}
              icon={<LockIcon />}
              autoComplete="current-password"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={handleForgot}
                className="cursor-pointer text-[13px] text-lo transition-colors hover:text-cyan-core"
              >
                {forgotState === 'sending' && 'Sending code…'}
                {forgotState === 'sent' && 'Code sent ✓'}
                {forgotState === 'idle' && 'Forgot password?'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <Button state={buttonState}>
            {buttonState === 'loading' ? 'Logging in' : 'Log in'}
          </Button>
        </div>

        <div className="mt-8">
          <SocialRow onSelect={handleSocial} />
        </div>

        <p className="mt-8 text-center text-[14px] text-lo">
          New here?{' '}
          <a href="#signup" className="font-medium text-hi underline-offset-4 hover:underline">
            Sign up
          </a>
        </p>
      </motion.form>
    </AuthLayout>
  );
}
