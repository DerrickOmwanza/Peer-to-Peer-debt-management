/**
 * Input — the Amani field (used by login AND sign-up, identical style).
 *  - label sits CENTRED inside the empty field, floats up small
 *    (uppercase micro-label) on focus or when filled — no top-right tags
 *  - leading icon; optional quiet "+254" prefix with a thin divider
 *  - show/hide eye toggle (password) — keeps its own focus ring
 *  - hint shows ONLY while focused (errors always show, under the field)
 *  - height/font-size from AuthLayout CSS variables (per breakpoint)
 *  - the inner <input> never draws its own outline/border/shadow — the
 *    wrapper's :focus-within border is the single focus indicator
 *    (global CSS: .amani-field-input)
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
  autoFocus = false,
  inputRef,
}) {
  const id = `amani-${label.replace(/\s+/g, '-').toLowerCase()}`;
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);

  const isPassword = eye;
  const effectiveType = isPassword ? (show ? 'text' : 'password') : type;
  const floated = focused || String(value).length > 0;

  return (
    <div className="w-full">
      <div
        className={`relative flex rounded-[14px] border bg-panel/40 px-4 transition ${
          error
            ? 'border-danger'
            : 'border-panel-line focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(94,214,193,0.12)]'
        }`}
        style={{ height: 'var(--amani-field-h, 50px)' }}
      >
        <div className="flex flex-1 items-center gap-3 self-stretch">
          {icon && <span className="shrink-0 text-panel-muted">{icon}</span>}
          {prefix && (
            <>
              <span
                className="shrink-0 font-medium text-panel-muted"
                style={{ fontSize: 'var(--amani-input-font, 15px)' }}
              >
                {prefix}
              </span>
              <span className="h-5 w-px shrink-0 bg-panel-line" aria-hidden="true" />
            </>
          )}

          <div className="relative h-full min-w-0 flex-1">
            {/* Floating label: centred when empty, small on top when floated */}
            <label
              htmlFor={id}
              className="pointer-events-none absolute left-0 transition-all duration-200"
              style={{
                top: floated ? '5px' : '50%',
                transform: floated ? 'translateY(0)' : 'translateY(-50%)',
                fontSize: floated ? '10px' : 'var(--amani-input-font, 15px)',
                letterSpacing: floated ? '0.14em' : '0em',
                textTransform: floated ? 'uppercase' : 'none',
                color: error ? 'var(--color-danger)' : 'var(--color-panel-muted)',
              }}
            >
              {label}
            </label>

            <input
              ref={inputRef}
              id={id}
              type={effectiveType}
              value={value}
              onChange={onChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              inputMode={inputMode}
              autoComplete={autoComplete}
              autoFocus={autoFocus}
              className="amani-field-input h-full w-full min-w-0 flex-1 border-none bg-transparent leading-none text-panel-ink shadow-none outline-none transition-[padding-top] duration-200"
              style={{
                fontSize: 'var(--amani-input-font, 15px)',
                paddingTop: floated ? '15px' : '0px',
              }}
              aria-invalid={!!error}
            />
          </div>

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
      ) : hint && focused ? (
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
