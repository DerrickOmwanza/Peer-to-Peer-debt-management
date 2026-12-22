/**
 * AuthLayout — the single responsive wrapper for every auth screen.
 * Same components, same flow — only the layout changes:
 *
 *  Phone  (<640)   wave header takes the top ~38%; white sheet (rounded top)
 *                  holds the content. Everything fits above the fold on 375×667.
 *  Tablet (640–1023) centered card (max 520px) over a full-bleed gradient wave;
 *                  logo always visible; internal scroll in short landscape.
 *  Desktop (≥1024) 50/50 split — left: full-height gradient wave brand panel
 *                  with the large logo + wordmark (waves stay inside the panel);
 *                  right: white/ink form panel, content centered, max 400px.
 *  Wide (≥2560)    content capped.
 *
 * Theme: form panel is white by default, ink surface in dark mode
 * (prefers-color-scheme). The brand area is always deep ink + gradient.
 */

import AuroraWave from './AuroraWave';
import Logo from '../brand/Logo';
import usePrefersDark from '../../lib/usePrefersDark';

export default function AuthLayout({ children }) {
  const dark = usePrefersDark();

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-ink">
      {/* ================= PHONE ================= */}
      <div className="flex min-h-[100dvh] flex-col sm:hidden">
        <div className="relative h-[38dvh] min-h-[235px]">
          <AuroraWave />
          <div className="relative z-10 flex h-full items-center px-6 pt-[max(1rem,env(safe-area-inset-top))]">
            <Logo variant="white" wordmark size={38} />
          </div>
        </div>

        {/* White sheet with rounded top edge */}
        <div className="relative -mt-7 flex-1 rounded-t-[26px] bg-panel px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-7">
          <div className="mx-auto w-full max-w-[420px]">{children}</div>
        </div>
      </div>

      {/* ================= TABLET ================= */}
      <div className="relative hidden min-h-[100dvh] items-center justify-center p-6 sm:flex lg:hidden">
        <AuroraWave className="opacity-90" />
        <div
          className="relative z-10 max-h-[calc(100dvh-3rem)] w-full max-w-[520px] overflow-y-auto rounded-[22px] border border-panel-line bg-panel"
          style={{ boxShadow: '0 24px 70px rgba(7,9,15,.35)' }}
        >
          <div className="flex items-center px-7 pb-1 pt-7">
            <Logo variant={dark ? 'white' : 'gradient'} wordmark size={34} />
          </div>
          <div className="px-7 pb-8 pt-4">{children}</div>
        </div>
      </div>

      {/* ================= DESKTOP ================= */}
      <div className="relative mx-auto hidden min-h-[100dvh] w-full max-w-[2560px] lg:grid lg:grid-cols-2">
        {/* Brand panel — waves never cross the divider */}
        <div className="relative hidden overflow-hidden lg:block">
          <AuroraWave />
          <div className="relative z-10 flex h-full flex-col justify-center p-14">
            <Logo variant="white" wordmark size={64} />
          </div>
        </div>

        {/* Form panel — white / ink */}
        <div className="flex items-center justify-center bg-panel px-8 py-12">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
