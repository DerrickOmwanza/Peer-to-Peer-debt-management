/**
 * Screen: LOGIN
 * Email + password → code to the linked mail → authorized.
 * Below the button: divider "or continue with" → method ICONS
 * (phone = passwordless code, Google, Apple) → "New here? Sign up".
 */

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { AppleIcon, GoogleIcon, MailIcon, PadlockIcon, PhoneIcon } from '../../components/ui/icons';
import { loginWithPassword, startEmail } from '../../services/authService';
import { isAppleDevice } from '../../lib/device';
import { MOTION } from '../../lib/constants';

export default function LoginScreen({ entranceDelay = 0, onLogin, onOAuth, onPhone, onSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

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

  const methods = [
    { id: 'phone', label: 'Continue with phone', Icon: PhoneIcon, oauth: false },
    { id: 'google', label: 'Continue with Google', Icon: GoogleIcon, oauth: true },
    ...(isAppleDevice()
      ? [{ id: 'apple', label: 'Continue with Apple', Icon: AppleIcon, oauth: true }]
      : []),
  ];

  const reduce = useReducedMotion();

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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

        {formError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">
            {formError}
          </p>
        )}

        <div className="pt-1">
          <Button type="submit" state={loading ? 'loading' : 'idle'}>
            {loading ? 'Signing in' : 'Log in'}
          </Button>
        </div>
      </form>

      {/* Divider */}
      <div className="mt-7 flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-panel-line" />
        <span className="text-[12px] text-panel-muted">or continue with</span>
        <span className="h-px flex-1 bg-panel-line" />
      </div>

      {/* Method icons — stagger in after the splash (2200ms) */}
      <div className="mt-5 flex items-center justify-center gap-4">
        {methods.map(({ id, label, Icon, oauth }, i) => (
          <motion.div
            key={id}
            initial={reduce || entranceDelay === 0 ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: entranceDelay + i * MOTION.buttonStagger, duration: 0.3 }}
          >
            <button
              type="button"
              aria-label={label}
              title={id === 'phone' ? label : `${label.replace('Continue with ', '')} — coming soon`}
              onClick={() => (oauth ? onOAuth(id) : onPhone())}
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-panel-line bg-panel/50 text-panel-ink backdrop-blur transition hover:-translate-y-0.5 hover:border-violet-core/50"
            >
              <Icon />
            </button>
          </motion.div>
        ))}
      </div>

      <p className="mt-7 text-center text-[14px] text-panel-muted">
        New here?{' '}
        <button
          type="button"
          onClick={onSignup}
          className="cursor-pointer font-semibold text-panel-ink underline-offset-4 transition-colors hover:text-violet-core hover:underline"
        >
          Sign up
        </button>
      </p>
    </div>
  );
}
