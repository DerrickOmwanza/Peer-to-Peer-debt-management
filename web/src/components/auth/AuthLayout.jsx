/**
 * AuthLayout — ONE page, no split. The sunset-ocean scene fills the whole
 * viewport; the brand (mark completing "MANI") sits in the top-left corner;
 * the form floats on a centered frosted card. Every breakpoint shares this
 * structure — only spacing changes. 100dvh + safe areas + no horizontal scroll.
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

      {/* Frosted form card, vertically centered */}
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4 pb-10 pt-24 sm:px-6 sm:pt-28">
        <div
          className="w-full max-w-[420px] rounded-[20px] border border-white/10 bg-panel/[0.97] p-6 backdrop-blur-xl sm:p-8"
          style={{ boxShadow: '0 24px 60px rgba(7, 9, 15, 0.45)' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
