/**
 * Screen: SIGN UP — two steps, one column, no example text anywhere.
 *   Step 1 "Create your account": Full name · Phone number · Email address → Continue
 *   Step 2 "Set your password": Password · Confirm password · Terms consent → Create account
 * Then the existing phone-code screen verifies ownership before the
 * account is activated (App → /auth/signup/complete).
 * Back preserves everything typed. "1 of 2" indicator top-right.
 * Compact by design — fits iPhone SE (375×667) below the horizon.
 */

import { useState } from 'react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { ArrowLeftIcon, MailIcon, PadlockIcon, PersonIcon, PhoneIcon } from '../../components/ui/icons';
import { normalizePhone, startSignup, validateEmail } from '../../services/authService';

export default function SignupScreen({ onBack, onCodeSent }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', password: '', confirm: '' });
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  /* Step 1 → validate details, advance (nothing sent yet) */
  const handleContinue = (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.full_name.trim()) errors.full_name = 'Enter your full name.';
    if (!normalizePhone(form.phone)) errors.phone = 'Enter a valid Kenyan phone number.';
    if (!validateEmail(form.email)) errors.email = 'Enter a valid email address.';
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) setStep(2);
  };

  /* Step 2 → password + consent, then send the phone code */
  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = {};
    if (form.password.length < 8) errors.password = 'At least 8 characters.';
    if (!errors.password && form.confirm !== form.password) errors.confirm = "Passwords don't match.";
    if (!consent) errors.consent = 'Please accept the Terms and Privacy Policy.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const normalizedPhone = normalizePhone(form.phone);
    setLoading(true);
    try {
      const delivery = await startSignup(normalizedPhone, form.email);
      onCodeSent(
        {
          full_name: form.full_name.trim(),
          phone: normalizedPhone,
          email: form.email.trim().toLowerCase(),
          password: form.password,
        },
        delivery
      );
    } catch (err) {
      setFormError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      {/* Header: back arrow + step indicator */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={step === 2 ? () => setStep(1) : onBack}
          aria-label="Back"
          className="-ml-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-panel-muted transition-colors hover:bg-panel-chip hover:text-panel-ink"
        >
          <ArrowLeftIcon />
        </button>
        <span className="text-[12px] text-panel-muted">{step} of 2</span>
      </div>

      <h1 className="mt-2 text-[22px] font-semibold tracking-tight text-panel-ink">
        {step === 1 ? 'Create your account' : 'Set your password'}
      </h1>

      {step === 1 ? (
        <form onSubmit={handleContinue} noValidate className="mt-5 flex flex-col gap-3">
          <Input
            label="Full name"
            type="text"
            value={form.full_name}
            onChange={set('full_name')}
            error={fieldErrors.full_name}
            icon={<PersonIcon />}
            autoComplete="name"
            autoFocus
          />
          <Input
            label="Phone number"
            type="tel"
            value={form.phone}
            onChange={set('phone')}
            error={fieldErrors.phone}
            icon={<PhoneIcon />}
            prefix="+254"
            inputMode="tel"
            autoComplete="tel-national"
          />
          <Input
            label="Email address"
            type="email"
            value={form.email}
            onChange={set('email')}
            error={fieldErrors.email}
            icon={<MailIcon />}
            autoComplete="email"
            inputMode="email"
          />
          <div className="pt-1">
            <Button type="submit">Continue</Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleCreate} noValidate className="mt-5 flex flex-col gap-3">
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={set('password')}
            error={fieldErrors.password}
            hint="At least 8 characters"
            icon={<PadlockIcon />}
            eye
            autoComplete="new-password"
            autoFocus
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
          />

          <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-snug text-panel-muted">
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
                I agree to the{' '}
                <a href="#terms" className="text-panel-ink underline-offset-2 hover:underline">
                  Terms
                </a>{' '}
                and{' '}
                <a href="#privacy" className="text-panel-ink underline-offset-2 hover:underline">
                  Privacy Policy
                </a>
              </span>
            </label>
            {fieldErrors.consent && (
              <p className="mt-1.5 text-[12px] text-danger" role="alert">
                {fieldErrors.consent}
              </p>
            )}
          </div>

          {formError && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">
              {formError}
            </p>
          )}

          <div className="pt-1">
            <Button type="submit" state={loading ? 'loading' : 'idle'}>
              {loading ? 'Sending code' : 'Create account'}
            </Button>
          </div>
        </form>
      )}

      <p className="mt-5 text-center text-panel-muted" style={{ fontSize: 'var(--amani-sub-font, 14px)' }}>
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
