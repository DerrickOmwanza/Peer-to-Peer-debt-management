/**
 * Input — the Amani field:
 *  - leading icon (vertically centered on the entry line)
 *  - small label pinned to the top-right of the box
 *  - the entry line beneath
 *  - optional show/hide eye toggle (password)
 *  - optional leading prefix chip (e.g. "+254")
 *  - inline error below
 *  Row height 64px — 44px+ tap targets throughout.
 */

import { useState } from 'react';

export default function Input({
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  icon,
  prefix,
  eye = false,
  inputMode,
  autoComplete,
  placeholder,
  autoFocus = false,
}) {
  const id = `amani-${label.replace(/\s+/g, '-').toLowerCase()}`;
  const [show, setShow] = useState(false);
  const effectiveType = eye ? (show ? 'text' : 'password') : type;

  return (
    <div className="w-full">
      <div
        className={`relative flex rounded-[14px] border bg-panel/40 px-4 transition ${
          error
            ? 'border-danger'
            : 'border-panel-line focus-within:border-violet-core focus-within:ring-4 focus-within:ring-violet-core/10'
        }`}
        style={{ height: 'var(--amani-field-h, 50px)' }}
      >
        {/* Small label — top-right of the box */}
        <span className="absolute right-4 top-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-panel-muted">
          {label}
        </span>

        <div className="flex flex-1 items-center gap-3 self-stretch pt-3">
          {icon && <span className="shrink-0 text-panel-muted">{icon}</span>}
          {prefix && (
            <span className="shrink-0 rounded-lg bg-panel-chip px-2 py-0.5 text-sm font-semibold text-panel-ink">
              {prefix}
            </span>
          )}
          <input
            id={id}
            type={effectiveType}
            value={value}
            onChange={onChange}
            onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' })}
            inputMode={inputMode}
            autoComplete={autoComplete}
            placeholder={placeholder}
            autoFocus={autoFocus}
            className="h-full w-full min-w-0 flex-1 bg-transparent leading-none text-panel-ink outline-none placeholder:text-panel-muted/50"
            style={{ fontSize: 'var(--amani-input-font, 15px)' }}
            aria-invalid={!!error}
          />
          {eye && (
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-panel-muted transition-colors hover:text-panel-ink"
            >
              <EyeIcon off={show} />
            </button>
          )}
        </div>
      </div>

      {error ? (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-panel-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function EyeIcon({ off }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.6" />
      {off && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}
