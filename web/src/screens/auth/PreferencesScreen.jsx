/**
 * Screen: PREFERENCES — two skippable questions after sign-up + biometric
 * offer, saved for the dashboard:
 *   1. "Lend, borrow, or both?"
 *   2. "How should we remind you?"
 * Either can be skipped entirely; answers POST to /auth/preferences.
 */

import { useState } from 'react';
import Button from '../../components/ui/Button';
import { setPreferences } from '../../services/authService';

const ROLE_OPTIONS = [
  { value: 'lend', label: 'Lend' },
  { value: 'borrow', label: 'Borrow' },
  { value: 'both', label: 'Both' },
];

const REMINDER_OPTIONS = [
  { value: 'sms', label: 'Text message' },
  { value: 'email', label: 'Email' },
  { value: 'none', label: 'No reminders' },
];

function OptionRow({ options, value, onChange }) {
  return (
    <div className="space-y-2.5" role="radiogroup">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`flex w-full cursor-pointer items-center justify-between rounded-[14px] border px-4 font-medium transition ${
              selected
                ? 'border-accent bg-accent/10 text-panel-ink'
                : 'border-panel-line bg-white/[0.03] text-panel-muted hover:border-white/25 hover:text-panel-ink'
            }`}
            style={{ height: 'var(--amani-btn-h, 48px)', fontSize: 'var(--amani-sub-font, 14px)' }}
          >
            {o.label}
            {selected && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 13l4 4L19 7" stroke="#5ED6C1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function PreferencesScreen({ onDone }) {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState(null);
  const [reminders, setReminders] = useState(null);
  const [saving, setSaving] = useState(false);

  const saveAndFinish = async () => {
    setSaving(true);
    try {
      await setPreferences({ role, reminders });
    } catch {
      /* best-effort — the dashboard can ask again later */
    }
    onDone();
  };

  return (
    <div className="flex w-full flex-col">
      {step === 1 ? (
        <>
          <h2 className="text-[20px] font-semibold tracking-tight text-panel-ink">Lend, borrow, or both?</h2>
          <div className="mt-5">
            <OptionRow options={ROLE_OPTIONS} value={role} onChange={setRole} />
          </div>
          <div className="mt-6">
            <Button type="button" state={role ? 'idle' : 'idle'} onClick={() => setStep(2)}>
              Continue
            </Button>
          </div>
        </>
      ) : (
        <>
          <h2 className="text-[20px] font-semibold tracking-tight text-panel-ink">How should we remind you?</h2>
          <div className="mt-5">
            <OptionRow options={REMINDER_OPTIONS} value={reminders} onChange={setReminders} />
          </div>
          <div className="mt-6">
            <Button type="button" state={saving ? 'loading' : 'idle'} onClick={saveAndFinish}>
              {saving ? 'Saving' : 'Continue'}
            </Button>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={onDone}
        className="mt-4 cursor-pointer self-center text-[13px] text-panel-muted transition-colors hover:text-accent"
      >
        Skip for now
      </button>
    </div>
  );
}
