/**
 * AuthLayout — ONE page, no split, NO SCROLLING (fits exactly 100dvh).
 *
 * Structure (top → bottom):
 *   - Brand row (top-left, in the sky)
 *   - Visual zone: stars / horizon / streak / sun glint (top ~22% desktop, 18% mobile)
 *   - Form zone: starts ≥32px below the glow's lowest point, in the dark body.
 *     The offset is computed from the SAME LAYOUT constants the background
 *     uses — resize-proof by construction.
 *
 * Mobile: spare height is spread evenly between content groups.
 * Desktop: the form block is centered in the space below the horizon.
 * Keyboard open: scrolling unlocks (only then) and focused fields scroll
 * into view. Safe areas respected. Tap targets ≥44px.
 */

import { useEffect, useState } from 'react';
import AmaniBackground from '../brand/AmaniBackground';
import Logo from '../brand/Logo';
import useMediaQuery from '../../lib/useMediaQuery';
import { LAYOUT } from '../../lib/constants';

export default function AuthLayout({ children }) {
  const isDesktop = useMediaQuery(LAYOUT.desktopQuery);
  const horizonPct = isDesktop ? LAYOUT.horizon.desktop : LAYOUT.horizon.mobile;
  const flarePx = isDesktop ? LAYOUT.flare.desktop : LAYOUT.flare.mobile;

  /* Form top = horizon + glint offset + glow radius + clearance.
     Uses vh (height-relative) so it tracks the horizon exactly. */
  const formTop = `calc(${horizonPct}vh + ${LAYOUT.glowOffset + flarePx / 2 + LAYOUT.clearance}px)`;

  /* Keyboard detection via visualViewport: scrolling unlocks only while
     the keyboard is open, so the focused field can be scrolled into view. */
  const [kbOpen, setKbOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setKbOpen(vv.height < window.innerHeight * 0.75);
    vv.addEventListener('resize', onResize);
    onResize();
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      className="relative h-[100dvh] w-full bg-ink"
      style={{ overflowY: kbOpen ? 'auto' : 'hidden' }}
    >
      <AmaniBackground horizonPct={horizonPct} flarePx={flarePx} />

      {/* Brand — top-left corner; the mark acts as the A of "MANI" */}
      <div className="absolute left-5 top-5 z-20 sm:left-8 sm:top-7">
        <Logo variant="brandRow" size={34} />
      </div>

      {/* Form zone — directly on the dark body, no card, no overlap with light */}
      <main
        className="relative z-10 flex h-full flex-col px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8"
        style={{ paddingTop: formTop }}
      >
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col">{children}</div>
      </main>
    </div>
  );
}
