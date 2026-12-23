/**
 * <AmaniBackground/> — "Amani Horizon"
 * A calm dark scene drawn entirely in code (no image files):
 *   - near-black sky with faint stars near the top
 *   - a planet much wider than the screen: only its gentle lit curve shows
 *   - a thin warm edge + soft glow fading into a dark body below
 *   - a sun glint: bright dot + thin horizontal streak, right of centre
 *
 * Tune by changing HORIZON_TOP (horizon height; the glint follows it)
 * and SUN_LEFT (glint position). Static scene — no animation loops,
 * which keeps it buttery on low-end Android and in the standalone app.
 */

const HORIZON_TOP = '32%'; // planet crest height (glint tracks this + 8px)
const SUN_LEFT = '68%'; // sun glint horizontal position

/** Deterministic starfield (same sky every load) — file-faithful LCG. */
function makeStars(n) {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => ({
    x: +(rand() * 1440).toFixed(1),
    y: +(rand() * 320).toFixed(1), // top 80% of the 400-tall sky band
    r: +(0.5 + rand() * 1.1).toFixed(2),
    o: +(0.15 + rand() * 0.55).toFixed(2),
  }));
}
const STARS = makeStars(110);

export default function AmaniBackground({ className = '' }) {
  const planetMask =
    'linear-gradient(90deg, transparent calc(50% - 60vw), #000 50%, transparent calc(50% + 60vw))';

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {/* Base — near-black sky */}
      <div className="absolute inset-0" style={{ background: '#070608' }} />

      {/* 1. Stars — only in the top band */}
      <svg
        className="absolute inset-x-0 top-0 h-[38dvh] w-full"
        viewBox="0 0 1440 400"
        preserveAspectRatio="xMidYMin slice"
      >
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" opacity={s.o} />
        ))}
      </svg>

      {/* 2 + 3. Planet: huge circle, lit top edge, dark body; rim fades at screen edges */}
      <div
        className="absolute rounded-full"
        style={{
          width: 'max(190vw, 700px)',
          height: 'max(190vw, 700px)',
          left: 'calc(50% - max(190vw, 700px) / 2)',
          top: HORIZON_TOP,
          background: 'radial-gradient(circle at 50% 0, #2a211d 0, #100d0f 14%, #070608 32%)',
          boxShadow:
            'inset 0 2px 1px rgba(255,236,214,.75), inset 0 14px 24px -6px rgba(214,170,135,.45), 0 -2px 8px rgba(255,226,196,.55), 0 -18px 60px rgba(190,145,115,.30)',
          WebkitMask: planetMask,
          mask: planetMask,
        }}
      />

      {/* 4. Sun glint: thin horizontal streak + soft flare dot */}
      <div
        className="absolute"
        style={{
          left: SUN_LEFT,
          top: `calc(${HORIZON_TOP} + 8px)`,
          transform: 'translate(-50%, -50%)',
          width: '70%',
          height: '1.5px',
          background: 'linear-gradient(90deg, transparent, rgba(255,230,205,.6), transparent)',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          left: SUN_LEFT,
          top: `calc(${HORIZON_TOP} + 8px)`,
          transform: 'translate(-50%, -50%)',
          width: '90px',
          height: '90px',
          background:
            'radial-gradient(circle, #fff 0, #fff 4%, rgba(255,225,195,.5) 14%, transparent 65%)',
        }}
      />
    </div>
  );
}
