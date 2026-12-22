/**
 * OtpInput — 6 code boxes.
 *  auto-advance on typing · backspace returns to previous box · paste fills all
 *  inputMode numeric · one-time-code autocomplete · glowing active box
 *  48×56px boxes (44px+ tap targets)
 */

import { useRef, useState } from 'react';

export default function OtpInput({ value, onChange, length = 6, autoFocus = true }) {
  const refs = useRef([]);
  const [active, setActive] = useState(0);

  // The code is a dense digit string — boxes are positions within it.
  const commit = (next) => onChange(next.slice(0, length));

  const handleChange = (i, raw) => {
    const chars = raw.replace(/\D/g, '');
    if (!chars) return;
    if (chars.length > 1) {
      // multi-char (autofill / SMS code) — fill forward from box i
      const merged = (value.slice(0, i) + chars).slice(0, length);
      commit(merged);
      refs.current[Math.min(merged.length, length - 1)]?.focus();
      return;
    }
    const next = (value.slice(0, i) + chars + value.slice(i + 1)).slice(0, length);
    commit(next);
    if (i < length - 1) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace') {
      if (value[i]) {
        commit(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        commit(value.slice(0, i - 1) + value.slice(i));
        refs.current[i - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs.current[i - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && i < length - 1) {
      refs.current[i + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (i, e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    commit(pasted);
    refs.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div className="flex justify-between gap-2 sm:gap-3" role="group" aria-label="Verification code">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={value[i] || ''}
          onFocus={() => setActive(i)}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={(e) => handlePaste(i, e)}
          aria-label={`Digit ${i + 1}`}
          className={`h-14 w-full max-w-[56px] flex-1 rounded-[14px] border bg-panel text-center text-xl font-semibold text-panel-ink outline-none transition ${
            active === i
              ? 'border-violet-core shadow-[0_0_0_4px_rgba(124,58,237,0.15)]'
              : 'border-panel-line'
          }`}
        />
      ))}
    </div>
  );
}
