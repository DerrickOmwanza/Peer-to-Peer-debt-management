/**
 * AuthLayout — ONE page, no split. The horizon scene fills the whole
 * viewport; the brand (mark completing "MANI") sits in the top-left corner;
 * the form content sits directly on the dark planet body (no card).
 * Every breakpoint shares this structure — only spacing changes.
 * 100dvh + safe areas + no horizontal scroll.
 */

import AmaniBackground from '../brand/AmaniBackground';
import Logo from '../brand/Logo';

export default function AuthLayout({ children }) {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-ink">
      <AmaniBackground />

      {/* Brand — top-left corner; the mark acts as the A of "MANI" */}
      <div className="absolute left-5 top-5 z-20 sm:left-8 sm:top-7">
        <Logo variant="brandRow" size={34} />
      </div>

      {/* Form content sits directly on the planet's dark body — no card.
          Vertically centered; the horizon + glint stay visible above it. */}
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-28 sm:px-6">
        <div className="w-full max-w-[420px]">{children}</div>
      </div>
    </div>
  );
}
