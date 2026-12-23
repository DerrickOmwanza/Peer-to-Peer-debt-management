/**
 * Screen: SIGN UP — create the account, then authorize by email code.
 * Same scene, same card, back arrow returns to login.
 */

import { useState } from 'react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { ArrowLeftIcon, MailIcon, PadlockIcon, PhoneIcon } from '../../components/ui/icons';
import { registerUser, startEmail } from '../../services/authService';

export default function SignupScreen({ onBack, onRegistered }) {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = {};
    if (!form.full_name.trim()) errors.full_name = 'Enter your name.';
    if (!form.phone.trim()) errors.phone = 'Enter your phone number.';
    if (!form.email.trim()) errors.email = 'Enter your email.';
    if (form.password.length < 8) errors.password = 'At least 8 characters.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await registerUser(form);
      // Account created — authorize the email with a code (same as login).
      const { devCode } = await startEmail(form.email.trim());
      onRegistered(form.email.trim(), devCode);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="-ml-2 mb-5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-panel-muted transition-colors hover:bg-panel-chip hover:text-panel-ink"
      >
        <ArrowLeftIcon />
      </button>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <Input
          label="Full name"
          type="text"
          value={form.full_name}
          onChange={set('full_name')}
          error={fieldErrors.full_name}
          autoComplete="name"
          placeholder="Jane Doe"
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={set('email')}
          error={fieldErrors.email}
          icon={<MailIcon />}
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
        />
        <Input
          label="Phone"
          type="tel"
          value={form.phone}
          onChange={set('phone')}
          error={fieldErrors.phone}
          icon={<PhoneIcon />}
          prefix="+254"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="712 345 678"
        />
        <Input
          label="Password"
          type="password"
          value={form.password}
          onChange={set('password')}
          error={fieldErrors.password}
          hint="8+ characters"
          icon={<PadlockIcon />}
          eye
          autoComplete="new-password"
          placeholder="••••••••"
        />

        {formError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">
            {formError}
          </p>
        )}

        <div className="pt-1">
          <Button type="submit" state={loading ? 'loading' : 'idle'}>
            {loading ? 'Creating account' : 'Create account'}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-panel-muted" style={{ fontSize: 'var(--amani-sub-font, 14px)' }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer font-semibold text-panel-ink underline-offset-4 transition-colors hover:text-violet-core hover:underline"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
