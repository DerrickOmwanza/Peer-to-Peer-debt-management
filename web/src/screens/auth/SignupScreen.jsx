/**
 * Screen: SIGN UP — full name, phone, email, password, confirm password,
 * Terms/Privacy consent. Submitting sends a one-time code to the PHONE;
 * the account is created (server-side) only after that code verifies
 * (App → /auth/signup/complete). Compact by design: fits iPhone SE
 * (375×667) below the horizon with no scroll and no crowding.
 */

import { useState } from 'react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { ArrowLeftIcon, MailIcon, PadlockIcon, PersonIcon, PhoneIcon } from '../../components/ui/icons';
import { normalizePhone, startPhone, validateEmail } from '../../services/authService';

export default function SignupScreen({ onBack, onCodeSent }) {
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', password: '', confirm: '' });
  const [consent, setConsent] = useState(false);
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
    const normalizedPhone = normalizePhone(form.phone);
    if (!form.full_name.trim()) errors.full_name = 'Enter your full name.';
    if (!normalizedPhone) errors.phone = 'Enter a valid Kenyan phone number.';
    if (!validateEmail(form.email)) errors.email = 'Enter a valid email address.';
    if (form.password.length < 8) errors.password = 'At least 8 characters.';
    if (!errors.password && form.confirm !== form.password) errors.confirm = "Passwords don't match.";
    if (!consent) errors.consent = 'Please accept the Terms and Privacy Policy.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const { identity, devCode } = await startPhone(normalizedPhone);
      onCodeSent(
        {
          full_name: form.full_name.trim(),
          phone: identity,
          email: form.email.trim(),
          password: form.password,
        },
        devCode
      );
    } catch (err) {
      setFormError(err.response?.data?.error || err.message);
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
        className="-ml-2 mb-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-panel-muted transition-colors hover:bg-panel-chip hover:text-panel-ink"
      >
        <ArrowLeftIcon />
      </button>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
        <Input
          label="Full name"
          type="text"
          value={form.full_name}
          onChange={set('full_name')}
          error={fieldErrors.full_name}
          icon={<PersonIcon />}
          autoComplete="name"
          placeholder="Jane Doe"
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
        <Input
          label="Confirm password"
          type="password"
          value={form.confirm}
          onChange={set('confirm')}
          error={fieldErrors.confirm}
          icon={<PadlockIcon />}
          eye
          autoComplete="new-password"
          placeholder="••••••••"
        />

        <label className="mt-1 flex cursor-pointer items-start gap-2.5 text-[12px] leading-snug text-panel-muted">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              setFieldErrors((prev) => ({ ...prev, consent: '' }));
            }}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
            style={{ accentColor: '#5ED6C1' }}
            aria-label="Accept Terms and Privacy Policy"
          />
          <span>
            I agree to the <a href="#terms" className="text-panel-ink underline-offset-2 hover:underline">Terms</a> and{' '}
            <a href="#privacy" className="text-panel-ink underline-offset-2 hover:underline">Privacy Policy</a>
          </span>
        </label>
        {fieldErrors.consent && (
          <p className="text-[12px] text-danger" role="alert">
            {fieldErrors.consent}
          </p>
        )}

        {formError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">
            {formError}
          </p>
        )}

        <div className="pt-2">
          <Button type="submit" state={loading ? 'loading' : 'idle'}>
            {loading ? 'Sending code' : 'Create account'}
          </Button>
        </div>
      </form>

      <p className="mt-4 text-center text-panel-muted" style={{ fontSize: 'var(--amani-sub-font, 14px)' }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer font-semibold text-panel-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
