/**
 * AuthLayout — ONE page, no split, NO SCROLLING (fits exactly 100dvh).
 *
 * Structure (top → bottom):
 *   - Brand row (top-left, in the sky)
 *   - Visual zone: stars / horizon / streak / sun glint
 *   - Form zone: starts ≥32px below the glow's lowest point, in the dark body.
 *     Horizon, glow and form offset all derive from computeAuthLayout(w,h)
 *     via the same LAYOUT constants — they can never overlap at any size.
 *
 * Scrolling is unlocked ONLY when the phone keyboard is open or on short
 * landscape screens. Safe areas respected. Tap targets ≥44px.
 */

import { useEffect, useState } from 'react';
import AmaniBackground from '../brand/AmaniBackground';
import Logo from '../brand/Logo';
import useWindowSize from '../../lib/useWindowSize';
import { LAYOUT, computeAuthLayout } from '../../lib/constants';

export default function AuthLayout({ children, signupMode = false, scrollable = false }) {
  const { w, h } = useWindowSize();
  const m = computeAuthLayout(w, h);

  /* Sign-up screens: horizon peak clamped to 18–22% with a smaller sun glow,
     so the taller two-step form keeps clear dark space. Same shared math. */
  const horizonPct = signupMode ? Math.min(m.horizonPct, 22) : m.horizonPct;
  const flarePx = signupMode ? Math.round(m.flarePx * 0.7) : m.flarePx;

  /* Form top = horizon + glint offset + glow radius + clearance.
     Uses vh (height-relative) so it tracks the horizon exactly. */
  const formTop = `calc(${horizonPct}vh + ${LAYOUT.glowOffset + flarePx / 2 + LAYOUT.clearance}px)`;

  /* Keyboard detection via visualViewport. */
  const [kbOpen, setKbOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setKbOpen(vv.height < window.innerHeight * 0.75);
    vv.addEventListener('resize', onResize);
    onResize();
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const allowScroll = scrollable || kbOpen || m.shortLandscape;

  /* Design tokens for the whole auth flow (desktop/SE = today's exact sizes). */
  const vars = {
    '--amani-field-h': `${m.fieldH}px`,
    '--amani-btn-h': `${m.btnH}px`,
    '--amani-icon': `${m.iconPx}px`,
    '--amani-gap-field': `${m.gapField}px`,
    '--amani-gap-md': `${m.gapMd}px`,
    '--amani-gap-secta': `${m.gapSectA}px`,
    '--amani-gap-sectb': `${m.gapSectB}px`,
    '--amani-input-font': `${m.inputFont}px`,
    '--amani-sub-font': `${m.subFont}px`,
    '--amani-legal-font': `${m.legalFont}px`,
  };

  return (
    <div
      className="relative h-[100dvh] w-full bg-ink"
      style={{ ...vars, overflowY: allowScroll ? 'auto' : 'hidden' }}
    >
      <AmaniBackground horizonPct={horizonPct} flarePx={flarePx} />

      {/* Brand — top-left corner; the mark acts as the A of "MANI" */}
      <div className="absolute left-5 top-5 z-20 sm:left-8 sm:top-7">
        <Logo variant="brandRow" size={m.logoPx} />
      </div>

      {/* Form zone — directly on the dark body, no card, no overlap with light */}
      <main
        className="relative z-10 flex h-full flex-col px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8"
        style={{ paddingTop: formTop }}
      >
        <div className="mx-auto flex w-full flex-col flex-1" style={{ maxWidth: m.colW }}>
          {children}
        </div>
      </main>
    </div>
  );
}
