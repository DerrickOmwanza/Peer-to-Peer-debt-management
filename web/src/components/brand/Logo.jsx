/**
 * <Logo/> — the Amani mark ("Summit" v2: elegant monoline arch).
 *
 * A drawn "A": two gently curved legs meeting in a soft arch, a floating
 * crossbar, round caps. It suggests the letter without typing it.
 * Stroke-based (monoline) so it stays elegant at every size, and every
 * part is a separate path for animation (splash draw-in, loader, success).
 *
 * Variants:
 *   'gradient' — indigo→violet→cyan stroke (light surfaces)
 *   'white'    — white stroke (on the dusk scene / brand areas)
 *   'appIcon'  — white mark inside a rounded-square gradient tile (PWA/Capacitor)
 *   'brandRow' — mark + "MANI" wordmark (the mark IS the A — it completes the word)
 */

import { useId } from 'react';

export const MARK_PATHS = {
  left: 'M13.5 52 C18 38 24.5 20 32.5 11.5',
  right: 'M50.5 52 C46 38 39.5 20 31.5 11.5',
  bar: 'M20.5 40 L43.5 40',
};

export const MARK_PARTS = ['left', 'right', 'bar'];

/** Shared userSpaceOnUse gradient — one continuous sweep across all parts.
    Calm Teal spectrum: deep teal → accent #5ED6C1 → pale mint highlight.
    The mark now speaks the same accent language as the UI. */
export function MarkGradient({ id }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="10" y1="6" x2="54" y2="58">
      <stop offset="0" stopColor="#14B8A6" />
      <stop offset="0.55" stopColor="#5ED6C1" />
      <stop offset="1" stopColor="#A7F3EA" />
    </linearGradient>
  );
}

/** Stroke styling shared by every renderer of the mark. */
export const MARK_STROKE = {
  fill: 'none',
  strokeWidth: 6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export default function Logo({ variant = 'gradient', size = 34, className = '' }) {
  const gid = `amani-grad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const isWhite = variant === 'white' || variant === 'appIcon';
  const color = isWhite ? '#ffffff' : `url(#${gid})`;

  const mark = (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <MarkGradient id={gid} />
      </defs>
      {MARK_PARTS.map((part) => (
        <path key={part} d={MARK_PATHS[part]} style={{ ...MARK_STROKE, stroke: color }} />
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
          background: 'linear-gradient(135deg,#14B8A6 0%,#5ED6C1 55%,#A7F3EA 100%)',
        }}
      >
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" aria-hidden="true">
          {MARK_PARTS.map((part) => (
            <path key={part} d={MARK_PATHS[part]} style={{ ...MARK_STROKE, stroke: '#ffffff' }} />
          ))}
        </svg>
      </div>
    );
  }

  if (variant === 'brandRow') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {mark}
        <span
          className="font-semibold"
          style={{
            fontSize: size * 0.55,
            letterSpacing: '0.14em',
            color: '#ffffff',
            lineHeight: 1,
          }}
        >
          MANI
        </span>
      </div>
    );
  }

  return <div className={className}>{mark}</div>;
}
