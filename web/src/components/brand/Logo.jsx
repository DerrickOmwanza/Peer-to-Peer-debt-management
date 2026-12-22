/**
 * <Logo/> — the Amani mark ("Summit": the mirrored-halves A).
 *
 * Single swappable component. The three parts (left half, right half,
 * crossbar) are separate paths so they can be animated individually
 * (splash assembly, loader breathing, success settle).
 *
 * Variants:
 *   'gradient' — indigo→violet→cyan mark (used on white/light surfaces)
 *   'white'    — white mark (used on the gradient brand area)
 *   'appIcon'  — white mark inside a rounded-square gradient tile (PWA/Capacitor)
 *   'lockup'   — mark + "Amani" wordmark (Sora 600)
 *
 * The path geometry lives in SUMMIT_PATHS so Loader / SuccessBadge / Splash
 * can animate the exact same shapes without duplicating coordinates.
 */

import { useId } from 'react';
import { BRAND } from '../../lib/constants';

export const SUMMIT_PATHS = {
  left: 'M9 52 L26.5 10 L33 10 L15.5 52 Z',
  right: 'M57 52 L39.5 10 L33 10 L50.5 52 Z',
  bar: 'M21.8 35 L43 35 L44.3 41 L20.5 41 Z',
};

export const SUMMIT_PARTS = ['left', 'right', 'bar'];

/** Shared userSpaceOnUse gradient — one continuous sweep across all parts. */
export function SummitGradient({ id }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="10" y1="6" x2="54" y2="58">
      <stop offset="0" stopColor="#4F46E5" />
      <stop offset="0.55" stopColor="#7C3AED" />
      <stop offset="1" stopColor="#22B8CF" />
    </linearGradient>
  );
}

export default function Logo({ variant = 'gradient', size = 40, wordmark = false, className = '' }) {
  const gid = `amani-grad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const isWhite = variant === 'white' || variant === 'appIcon';

  const mark = (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <SummitGradient id={gid} />
      </defs>
      {SUMMIT_PARTS.map((part) => (
        <path key={part} d={SUMMIT_PATHS[part]} fill={isWhite ? '#ffffff' : `url(#${gid})`} />
      ))}
    </svg>
  );

  if (variant === 'appIcon') {
    return (
      <div
        className={`flex items-center justify-center rounded-[24%] ${className}`}
        style={{
          width: size,
          height: size,
          background: 'linear-gradient(135deg,#4F46E5 0%,#7C3AED 55%,#22B8CF 100%)',
        }}
      >
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" aria-hidden="true">
          {SUMMIT_PARTS.map((part) => (
            <path key={part} d={SUMMIT_PATHS[part]} fill="#ffffff" />
          ))}
        </svg>
      </div>
    );
  }

  if (variant === 'lockup' || wordmark) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        {mark}
        <span
          className="font-semibold tracking-tight"
          style={{
            fontSize: size * 0.66,
            color: isWhite ? '#ffffff' : 'var(--color-panel-ink)',
            lineHeight: 1,
          }}
        >
          {BRAND.name}
        </span>
      </div>
    );
  }

  return <div className={className}>{mark}</div>;
}
