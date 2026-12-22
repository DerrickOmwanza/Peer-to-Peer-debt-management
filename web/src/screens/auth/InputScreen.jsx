/**
 * Screen: INPUT (phone / email)
 * One field + Continue. Inline validation. Minimal copy.
 * The code is "sent" when Continue is tapped (mock fires instantly;
 * the real API call happens here in Step 3).
 */

import { useState } from 'react';
import { ArrowLeftIcon } from '../../components/ui/icons';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { normalizePhone, startEmail, startPhone, validateEmail } from '../../services/authService';
import { AUTH_RULES } from '../../lib/constants';

export default function InputScreen({ method, onBack, onSubmit }) {
  const isPhone = method === 'phone';
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    let identity = null;
    let pilotCode = null;
    setLoading(true);
    try {
      if (isPhone) {
        identity = normalizePhone(value);
        if (!identity) throw new Error('Enter a valid Kenyan phone number.');
        const res = await startPhone(identity);
        pilotCode = res.devCode;
      } else {
        if (!validateEmail(value)) throw new Error('Enter a valid email address.');
        identity = value.trim();
        const res = await startEmail(identity);
        pilotCode = res.devCode;
      }
      onSubmit(identity, pilotCode);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="-ml-2 mb-6 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-panel-muted transition-colors hover:bg-panel-chip hover:text-panel-ink"
      >
        <ArrowLeftIcon />
      </button>

      <div className="mb-6">
        <Input
          label={isPhone ? 'Phone number' : 'Email address'}
          type={isPhone ? 'tel' : 'email'}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          error={error}
          prefix={isPhone ? '+254' : undefined}
          inputMode={isPhone ? 'tel' : 'email'}
          autoComplete={isPhone ? 'tel-national' : 'email'}
          placeholder={isPhone ? '712 345 678' : 'you@example.com'}
          autoFocus
        />
      </div>

      <Button type="submit" state={loading ? 'loading' : 'idle'}>
        Continue
      </Button>
    </form>
  );
}
