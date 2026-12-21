/**
 * Input — underline-style field with:
 *  - leading icon
 *  - floating label (rises on focus / when filled)
 *  - focus line that grows from the left (gradient)
 *  - optional show/hide eye toggle (password)
 *  - inline error text (aria-live handled by parent form region)
 *
 * Tap target: 48px row height.
 */

import { useId, useState } from 'react';

export default function Input({
  label,
  type = 'text',
  value,
  onChange,
  error,
  icon,
  autoComplete,
  inputMode,
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);

  const isPassword = type === 'password';
  const effectiveType = isPassword && show ? 'text' : type;
  const floated = focused || String(value).length > 0;

  return (
    <div className="w-full">
      <div
        className={`relative flex h-12 items-center gap-3 border-b transition-colors ${
          error ? 'border-danger/70' : focused ? 'border-line-strong' : 'border-line'
        }`}
      >
        {/* Leading icon */}
        {icon && <span className="shrink-0 text-faint">{icon}</span>}

        {/* Floating label + field */}
        <div className="relative h-full flex-1">
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-0 transition-all duration-200 ${
              floated
                ? 'top-0 text-[11px] font-medium tracking-wide text-lo'
                : 'top-1/2 -translate-y-1/2 text-[15px] text-faint'
            }`}
          >
            {label}
          </label>
          <input
            id={id}
            type={effectiveType}
            value={value}
            onChange={onChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete={autoComplete}
            inputMode={inputMode}
            className="h-full w-full border-0 bg-transparent pt-4 text-[15px] text-hi outline-none placeholder-transparent"
            aria-invalid={!!error}
          />
        </div>

        {/* Eye toggle (password only) — 44px target */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors hover:text-hi"
          >
            <EyeIcon off={show} />
          </button>
        )}

        {/* Focus line — grows from the left */}
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-0 h-[2px] origin-left rounded-full transition-transform duration-300 ${
            error ? 'bg-danger' : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-400'
          } ${focused ? 'w-full scale-x-100' : 'w-full scale-x-0'}`}
        />
      </div>

      {/* Inline error */}
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function EyeIcon({ off }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.6" />
      {off && (
        <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

/* --- Shared inline icons (16–20px, stroke-based) --- */

export function MailIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="m4 7.5 8 5.5 8-5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="10" width="15" height="10" rx="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
