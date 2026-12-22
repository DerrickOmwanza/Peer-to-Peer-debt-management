/**
 * Input — clean boxed field for the minimal form steps.
 *  - visible label above (accessible)
 *  - optional leading prefix chip (e.g. "+254")
 *  - inline error text below
 *  - 52px row height (44px+ tap target)
 */

export default function Input({
  label,
  type = 'text',
  value,
  onChange,
  error,
  prefix,
  inputMode,
  autoComplete,
  placeholder,
  autoFocus = false,
}) {
  return (
    <div className="w-full">
      <label htmlFor={`field-${label}`} className="mb-1.5 block text-[13px] font-medium text-panel-muted">
        {label}
      </label>
      <div
        className={`flex h-[52px] items-center gap-2.5 rounded-[14px] border bg-panel px-3.5 transition ${
          error
            ? 'border-danger'
            : 'border-panel-line focus-within:border-violet-core focus-within:ring-4 focus-within:ring-violet-core/10'
        }`}
      >
        {prefix && (
          <span className="shrink-0 rounded-lg bg-panel-chip px-2.5 py-1.5 text-sm font-semibold text-panel-ink">
            {prefix}
          </span>
        )}
        <input
          id={`field-${label}`}
          type={type}
          value={value}
          onChange={onChange}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-panel-ink outline-none placeholder:text-panel-muted/60"
          aria-invalid={!!error}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-[13px] text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
