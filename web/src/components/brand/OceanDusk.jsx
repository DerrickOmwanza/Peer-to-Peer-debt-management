/**
 * OceanDusk — the page backdrop: a calm sunset across the sea, with a
 * starfield above (the "outside the galaxy" note) rendered entirely in
 * CSS + SVG. No image assets, no pellets, theme-stable, animates gently.
 *
 * Layout contract: sky occupies the top 34dvh, sea fills the rest —
 * the horizon therefore sits at a stable fraction on every screen.
 *
 * Exports WAVE_LAYERS (the sea's three surface bands) for the splash,
 * which sweeps them in diagonally before the login screen settles.
 */

/** The sea's three surface bands — shared with the splash. */
export const WAVE_LAYERS = [
  {
    d: 'M-120,140 C180,40 480,240 780,140 C1080,40 1380,240 1800,140 L1800,320 L-120,320 Z',
    opacity: 0.16,
    key: 'band-1',
  },
  {
    d: 'M-120,190 C180,90 480,290 780,190 C1080,90 1380,290 1800,190 L1800,320 L-120,320 Z',
    opacity: 0.26,
    key: 'band-2',
  },
  {
    d: 'M-120,240 C180,150 480,320 780,240 C1080,150 1380,320 1800,240 L1800,320 L-120,320 Z',
    opacity: 0.4,
    key: 'band-3',
  },
];

/** Deterministic pseudo-random star positions (stable across renders). */
function makeStars(n) {
  let seed = 42;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: n }, () => ({
    x: +(rand() * 100).toFixed(2),
    y: +(rand() * 88).toFixed(2),
    r: +(0.6 + rand() * 1.1).toFixed(2),
    o: +(0.25 + rand() * 0.6).toFixed(2),
    d: +(rand() * 4).toFixed(2),
  }));
}

const STARS = makeStars(42);

export default function OceanDusk() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* ============ SKY — top 34% ============ */}
      <div
        className="absolute inset-x-0 top-0 h-[34dvh]"
        style={{
          background:
            'linear-gradient(to bottom, #07090F 0%, #101538 30%, #33255C 55%, #6B3F72 74%, #A85A6E 88%, #E0855F 100%)',
        }}
      >
        {/* Starfield with a gentle twinkle */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#E8ECFF"
              opacity={s.o}
              className="star"
              style={{ animationDelay: `${s.d}s` }}
            />
          ))}
        </svg>

        {/* Galaxy haze */}
        <div
          className="absolute left-[-10%] top-[8%] h-[55%] w-[55%] rounded-full blur-3xl"
          style={{ background: 'radial-gradient(closest-side, rgba(124,58,237,0.32), transparent)' }}
        />
        <div
          className="absolute right-[-12%] top-[2%] h-[60%] w-[50%] rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(closest-side, rgba(34,184,207,0.16), transparent)',
            animationDelay: '-5s',
          }}
        />

        {/* Sun bloom + sun disc on the horizon */}
        <div
          className="absolute bottom-[-46px] left-1/2 h-[150px] w-[150px] -translate-x-1/2 rounded-full blur-md"
          style={{
            background: 'radial-gradient(closest-side, rgba(255,222,173,0.55), rgba(245,166,91,0.25) 55%, transparent)',
          }}
        />
        <div
          className="absolute bottom-[-26px] left-1/2 h-[56px] w-[56px] -translate-x-1/2 rounded-full"
          style={{
            background: 'radial-gradient(circle, #FFF3DC 0%, #FFD9A0 45%, rgba(245,166,91,0.85) 75%, rgba(245,166,91,0) 100%)',
          }}
        />
      </div>

      {/* Horizon line */}
      <div
        className="absolute inset-x-0 top-[34dvh] h-px"
        style={{ background: 'linear-gradient(to right, transparent, rgba(255,222,173,0.55), transparent)' }}
      />

      {/* ============ SEA — the rest ============ */}
      <div
        className="absolute inset-x-0 bottom-0 top-[34dvh]"
        style={{
          background: 'linear-gradient(to bottom, #14203F 0%, #0E1730 35%, #0A101F 70%, #07090F 100%)',
        }}
      >
        {/* Warm reflection column beneath the sun */}
        <div
          className="absolute bottom-0 left-1/2 h-full w-44 -translate-x-1/2 blur-[6px]"
          style={{
            background:
              'linear-gradient(to bottom, rgba(255,213,150,0.4), rgba(245,166,91,0.18) 40%, transparent 85%)',
          }}
        />

        {/* Shimmer streaks — alternating warm / cyan, drifting softly */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {[
            { y: 6, x: 34, w: 30, c: 'rgba(255,213,150,0.5)', d: '0s' },
            { y: 12, x: 42, w: 20, c: 'rgba(34,184,207,0.4)', d: '-2s' },
            { y: 19, x: 28, w: 42, c: 'rgba(255,213,150,0.32)', d: '-1s' },
            { y: 27, x: 44, w: 26, c: 'rgba(124,58,237,0.35)', d: '-3s' },
            { y: 36, x: 30, w: 46, c: 'rgba(255,213,150,0.24)', d: '-2.5s' },
            { y: 46, x: 38, w: 34, c: 'rgba(34,184,207,0.28)', d: '-1.5s' },
            { y: 57, x: 24, w: 56, c: 'rgba(255,213,150,0.18)', d: '-0.5s' },
            { y: 70, x: 36, w: 40, c: 'rgba(124,58,237,0.22)', d: '-3.5s' },
            { y: 84, x: 20, w: 66, c: 'rgba(255,213,150,0.12)', d: '-2s' },
          ].map((s, i) => (
            <rect
              key={i}
              x={s.x}
              y={s.y}
              width={s.w}
              height={0.9}
              rx={0.45}
              fill={s.c}
              className="shimmer"
              style={{ animationDelay: s.d }}
            />
          ))}
        </svg>

        {/* Distant swells — deep, slow */}
        <div
          className="absolute inset-x-0 top-[18%] h-px"
          style={{ background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.12), transparent)' }}
        />
        <div
          className="absolute inset-x-0 top-[42%] h-px"
          style={{ background: 'linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent)' }}
        />
      </div>
    </div>
  );
}
