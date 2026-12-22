/**
 * AuroraWave — the brand's animated signature.
 *
 * 3 layered SVG wave paths sharing one violet→indigo→cyan gradient,
 * each drifting at a different speed (CSS keyframes in index.css)
 * for a parallax "breathing" effect. Pure SVG + CSS: no canvas, no libs.
 *
 * Fills its parent container (height comes from the layout).
 */

/** The three wave geometries — shared with the splash (Step 2c). */
export const WAVE_LAYERS = [
  {
    d: 'M-120,140 C180,40 480,240 780,140 C1080,40 1380,240 1800,140 L1800,320 L-120,320 Z',
    opacity: 0.14,
    className: 'wave-layer-1',
  },
  {
    d: 'M-120,190 C180,90 480,290 780,190 C1080,90 1380,290 1800,190 L1800,320 L-120,320 Z',
    opacity: 0.22,
    className: 'wave-layer-2',
  },
  {
    d: 'M-120,240 C180,150 480,320 780,240 C1080,150 1380,320 1800,240 L1800,320 L-120,320 Z',
    opacity: 0.34,
    className: 'wave-layer-3',
  },
];

export default function AuroraWave({ className = '' }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {/* Soft aurora blobs (CSS blurred radials, slow pulse) */}
      <div
        className="aurora-blob absolute -top-1/4 left-[-10%] h-[70%] w-[60%] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(closest-side, rgba(79,70,229,0.45), transparent)' }}
      />
      <div
        className="aurora-blob absolute top-[10%] right-[-15%] h-[80%] w-[65%] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(closest-side, rgba(124,58,237,0.4), transparent)',
          animationDelay: '-4s',
        }}
      />
      <div
        className="aurora-blob absolute bottom-[-20%] left-[20%] h-[60%] w-[55%] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(closest-side, rgba(34,211,238,0.28), transparent)',
          animationDelay: '-8s',
        }}
      />

      {/* 3-layer wave. Paths span x: -120→1800 so a 90px drift never exposes edges. */}
      <svg
        className="absolute bottom-0 left-0 h-[72%] w-full"
        viewBox="0 0 1680 320"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="auroraWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#22B8CF" />
          </linearGradient>
        </defs>

        {WAVE_LAYERS.map((layer) => (
          <path
            key={layer.className}
            className={layer.className}
            d={layer.d}
            fill="url(#auroraWave)"
            opacity={layer.opacity}
          />
        ))}
      </svg>
    </div>
  );
}
