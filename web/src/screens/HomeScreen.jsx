/** Post-auth landing and phone-verification recovery for email-fallback signups. */

import { useEffect, useState } from 'react';
import Logo from '../components/brand/Logo';
import OtpInput from '../components/auth/OtpInput';
import api from '../services/api';
import { startPhone, verifyPhoneCode } from '../services/authService';

export default function HomeScreen() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendIn, setResendIn] = useState(0);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/users/profile');
      setProfile(data);
    } catch {
      setError('We could not load your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setInterval(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [resendIn]);

  const requestPhoneCode = async () => {
    if (codeSent && resendIn > 0) return;
    if (!profile?.phone_number) {
      setError('There is no phone number on this account. Contact support to add one securely.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await startPhone(profile.phone_number);
      setCodeSent(true);
      setCode('');
      setResendIn(40);
      setNotice('We sent a verification code by SMS. Enter it below to unlock money features.');
    } catch (err) {
      setError(err.message || 'We could not send a code to this phone number. Please try again later.');
    } finally {
      setBusy(false);
    }
  };

  const submitPhoneCode = async () => {
    if (code.length !== 6 || busy) return;
    setBusy(true);
    setError('');
    try {
      const updatedProfile = await verifyPhoneCode(code);
      setProfile(updatedProfile);
      setCodeSent(false);
      setCode('');
      setNotice('Phone verified. Your money features are now available.');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'That code could not be verified. Request a new one and try again.');
    } finally {
      setBusy(false);
    }
  };

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col items-center justify-center py-6">
      <Logo variant="appIcon" size={64} />
      <h1 className="mt-5 text-center text-[26px] font-semibold tracking-tight text-panel-ink">
        {loading ? 'Welcome to Amani' : `Welcome, ${firstName}`}
      </h1>
      <p className="mt-2 text-center text-[14px] leading-relaxed text-panel-muted">
        Money between people, handled in peace.
      </p>

      {loading ? (
        <p className="mt-8 text-[14px] text-panel-muted" role="status">Loading your account…</p>
      ) : error && !profile ? (
        <div className="mt-8 w-full text-center" role="alert">
          <p className="text-[14px] text-danger">{error}</p>
          <button type="button" onClick={loadProfile} className="mt-4 min-h-11 rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink">
            Try again
          </button>
        </div>
      ) : profile?.phone_verified_at ? (
        <section className="mt-8 w-full rounded-2xl border border-accent/30 bg-panel-chip p-5 text-center" aria-live="polite">
          <p className="text-[15px] font-semibold text-panel-ink">Your account is ready</p>
          <p className="mt-2 text-[13px] leading-relaxed text-panel-muted">
            Your phone number is verified. You can continue using Amani’s money features.
          </p>
        </section>
      ) : (
        <section className="mt-8 w-full rounded-2xl border border-panel-line bg-panel-chip p-5" aria-labelledby="phone-check-title">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent" aria-hidden="true">✓</span>
            <div>
              <h2 id="phone-check-title" className="text-[15px] font-semibold text-panel-ink">One more step: verify your phone</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-panel-muted">
                {profile?.phone_number
                  ? 'Your account is created, but money features stay locked until we confirm you control this phone number.'
                  : 'Add and verify a phone number before using money features.'}
              </p>
            </div>
          </div>

          {codeSent && (
            <div className="mt-5">
              <OtpInput value={code} onChange={setCode} length={6} autoFocus />
              <button
                type="button"
                onClick={submitPhoneCode}
                disabled={code.length !== 6 || busy}
                className="mt-4 min-h-12 w-full rounded-full bg-accent px-5 text-[14px] font-semibold text-accent-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Verifying…' : 'Verify phone'}
              </button>
              {resendIn > 0 ? (
                <p className="mt-3 text-center text-[12px] text-panel-muted" aria-live="polite">
                  You can request another code in {resendIn}s.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={requestPhoneCode}
                  disabled={busy}
                  className="mt-2 min-h-11 w-full rounded-full px-4 text-[13px] font-medium text-accent hover:brightness-125 disabled:opacity-50"
                >
                  Send another code
                </button>
              )}
            </div>
          )}

          {!codeSent && profile?.phone_number && (
            <button
              type="button"
              onClick={requestPhoneCode}
              disabled={busy}
              className="mt-5 min-h-12 w-full rounded-full bg-accent px-5 text-[14px] font-semibold text-accent-ink transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
            >
              {busy ? 'Sending code…' : 'Send phone verification code'}
            </button>
          )}

          {notice && <p className="mt-3 text-[13px] text-panel-muted" role="status">{notice}</p>}
          {error && <p className="mt-3 text-[13px] text-danger" role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
