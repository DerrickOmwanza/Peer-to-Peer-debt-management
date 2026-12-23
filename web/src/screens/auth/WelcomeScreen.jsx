/**
 * Screen: WELCOME — first visit only.
 * Minimal: lockup, promise, Sign up / Log in. Returning users with an
 * enrolled passkey (or a previous visit) land on Login instead.
 */

import Logo from '../../components/brand/Logo';
import Button from '../../components/ui/Button';

export default function WelcomeScreen({ onSignup, onLogin }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center text-center">
      <Logo variant="lockup" size={56} />
      <p className="mt-5 max-w-[300px] text-[14px] leading-relaxed text-panel-muted">
        Money between people, handled in peace.
      </p>

      <div className="mt-10 w-full space-y-3">
        <Button type="button" onClick={onSignup}>
          Sign up
        </Button>
        <button
          type="button"
          onClick={onLogin}
          className="flex w-full cursor-pointer items-center justify-center rounded-[14px] border border-panel-line bg-white/[0.04] font-medium text-panel-ink transition hover:border-accent/60"
          style={{ height: 'var(--amani-btn-h, 48px)', fontSize: 'var(--amani-input-font, 15px)' }}
        >
          Log in
        </button>
      </div>

      <p className="mt-8 text-[11px] text-panel-muted">
        <a href="#privacy" className="transition-colors hover:text-panel-ink">
          Privacy
        </a>
        <span className="mx-1.5">·</span>
        <a href="#terms" className="transition-colors hover:text-panel-ink">
          Terms
        </a>
      </p>
    </div>
  );
}
