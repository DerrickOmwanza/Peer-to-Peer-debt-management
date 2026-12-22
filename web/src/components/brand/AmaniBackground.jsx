/**
 * <AmaniBackground/> — "First Light"
 * A calm dark scene with a glimpse of light entering from the top.
 * Built in code (SVG + CSS only, no image files). Used behind the
 * splash, login and code screens.
 *
 * ============================================================
 * LOCKED SETTINGS — tune by eye in /bg-lab, then paste here.
 * ============================================================ */
export const BG_SETTINGS = {
  variant: 'orb', // 'orb' | 'dawn' | 'beam' | 'aurora'
  lightX: 50, // % — bloom center, viewport width
  lightY: 20, // % — bloom center, viewport height
  intensity: 1, // bloom strength multiplier (0.4 – 1.4)
  arcCurvature: 62, // orb/dawn arc curvature (0 flat – 100 round)
  tintHue: 0, // tint shift in degrees (-30 – 30)
  grain: 4, // grain overlay opacity %
};

/* ============================================================ */

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';

/** Low-end devices render the scene static (no loops at all). */
function isLowEndDevice() {
  try {
    const mem = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;
    return (mem != null && mem <= 4) || (cores != null && cores <= 4);
  } catch {
    return false;
  }
}

/** Pause CSS loops when the tab is hidden. framer loops stall on their own. */
function usePageHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  return hidden;
}

/** Deterministic dust specks (stable across renders). */
function makeDust(n) {
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: n }, () => ({
    x: +(rand() * 100).toFixed(2),
    y: +(rand() * 62).toFixed(2), // concentrate in the upper 62%
    s: +(1 + rand() * 1.6).toFixed(2),
    o: +(0.12 + rand() * 0.3).toFixed(2),
    tw: rand() > 0.72, // a few twinkle
    d: +(rand() * 5).toFixed(2),
  }));
}
const DUST = makeDust(44);

/** Grain — static SVG feTurbulence as a data URI (kills gradient banding). */
const GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Tint helper — shifts the cyan/violet stops by hue degrees (simplified). */
function tint(hex, deg) {
  if (!deg) return hex;
  // small rotation around the violet-cyan pair; approximate by mixing stops
  const warm = deg < 0 ? '#8B5CF6' : '#22B8CF';
  return warm; // lab tunes visually; keep simple + predictable
}

export default function AmaniBackground({ settings = {}, className = '' }) {
  const cfg = { ...BG_SETTINGS, ...settings };
  const reduce = useReducedMotion();
  const hidden = usePageHidden();
  const staticMode = reduce || isLowEndDevice();
  const [cx, setCx] = useState(null); // viewport px (client-only)
  const [cy, setCy] = useState(null);

  useEffect(() => {
    const measure = () => {
      setCx(window.innerWidth);
      setCy(window.innerHeight);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const bloom = (
    /* Plain wrapper owns the centering translate — motion only animates
       opacity/scale on the inner layer (never a transform conflict). */
    <div
      className="absolute"
      style={{ left: `${cfg.lightX}%`, top: `${cfg.lightY}%`, transform: 'translate(-50%, -50%)' }}
    >
      <motion.div
        className="rounded-full"
        style={{
          width: 'min(52vw, 560px)',
          height: 'min(52vw, 560px)',
          background:
            'radial-gradient(circle, rgba(234,246,255,0.85) 0%, rgba(34,184,207,0.20) 30%, rgba(124,58,237,0.12) 52%, rgba(7,9,15,0) 70%)',
        }}
        animate={
          staticMode
            ? undefined
            : { opacity: [0.7 * cfg.intensity, 1 * cfg.intensity, 0.7 * cfg.intensity], scale: [1, 1.05, 1] }
        }
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );

  /* --- Rim arcs (orb / dawn) --- */
  const curvature = 30 + cfg.arcCurvature * 1.1; // radius in vw
  const rimSvg = (withGlobeFill, rimOpacity = 1) => (
    <svg
      className="absolute"
      style={{
        top: `${cfg.lightY}vh`,
        left: `calc(${cfg.lightX}vw - min(${curvature}vw, 950px))`,
        width: `min(${curvature * 2}vw, 1900px)`,
        height: `min(${curvature * 2}vw, 1900px)`,
      }}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`rim-${cfg.variant}-${withGlobeFill}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(234,246,255,0.9)" />
          <stop offset="0.35" stopColor="rgba(34,184,207,0.45)" />
          <stop offset="1" stopColor="rgba(124,58,237,0)" />
        </linearGradient>
        {withGlobeFill && (
          <radialGradient id={`globe-${cfg.variant}`} cx="0.5" cy="0" r="1">
            <stop offset="0" stopColor="#12172E" />
            <stop offset="0.5" stopColor="#0B0E1F" />
            <stop offset="1" stopColor="#07090F" />
          </radialGradient>
        )}
      </defs>
      <circle
        cx="50"
        cy="50"
        r="49.4"
        fill={withGlobeFill ? `url(#globe-${cfg.variant})` : 'none'}
        stroke={`url(#rim-${cfg.variant}-${withGlobeFill})`}
        strokeWidth={withGlobeFill ? 0.45 : 0.3}
      />
      {/* second, fainter arc slightly lower for depth */}
      <circle
        cx="50"
        cy="50"
        r="47.6"
        fill="none"
        stroke={`url(#rim-${cfg.variant}-${withGlobeFill})`}
        strokeWidth="0.18"
        opacity="0.4"
      />
    </svg>
  );

  /* --- Shimmer: a faint light travelling along the orb rim (transform only) --- */
  const shimmer = (() => {
    if (staticMode || cfg.variant !== 'orb') return null;
    const amp = 49.4;
    const pts = [-38, -19, 0, 19, 38].map((a) => ({
      x: 50 + amp * Math.sin((a * Math.PI) / 180),
      y: 50 - amp * Math.cos((a * Math.PI) / 180),
    }));
    return (
      <svg
        className="absolute"
        style={{
          top: `${cfg.lightY}vh`,
          left: `calc(${cfg.lightX}vw - min(${curvature}vw, 950px))`,
          width: `min(${curvature * 2}vw, 1900px)`,
          height: `min(${curvature * 2}vw, 1900px)`,
          overflow: 'visible',
        }}
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <motion.circle
          r="0.5"
          fill="#EAF6FF"
          initial={{ x: pts[0].x, y: pts[0].y, opacity: 0 }}
          animate={{
            x: pts.map((p) => p.x),
            y: pts.map((p) => p.y),
            opacity: [0, 0.9, 0.9, 0],
          }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear', delay: 2.5 }}
        />
      </svg>
    );
  })();

  /* --- Beam variant --- */
  const beam = cfg.variant === 'beam' && (
    <>
      <motion.div
        className="absolute"
        style={{
          top: '-12%',
          left: '-14%',
          width: '72vw',
          height: '130vh',
          transform: 'rotate(26deg)',
          transformOrigin: 'top left',
          clipPath: 'polygon(0 0, 100% 0, 42% 100%, 0 74%)',
          background:
            'linear-gradient(200deg, rgba(234,246,255,0.30) 0%, rgba(34,184,207,0.10) 38%, rgba(124,58,237,0.05) 58%, transparent 78%)',
        }}
        animate={staticMode ? undefined : { opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div
        className="absolute"
        style={{
          top: '-8%',
          left: '2%',
          width: '3px',
          height: '105vh',
          transform: 'rotate(26deg)',
          transformOrigin: 'top left',
          background: 'linear-gradient(to bottom, rgba(234,246,255,0.65), rgba(34,184,207,0.25) 45%, transparent 80%)',
        }}
      />
    </>
  );

  /* --- Aurora variant --- */
  const aurora = cfg.variant === 'aurora' && (
    <svg
      className="absolute inset-x-0 top-0 h-[40vh] w-full"
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      style={{ filter: 'blur(14px)' }}
      aria-hidden="true"
    >
      <motion.path
        d="M-5,16 C20,8 38,22 55,13 C72,5 88,18 105,11"
        fill="none"
        stroke="rgba(124,58,237,0.22)"
        strokeWidth="4"
        animate={staticMode ? undefined : { opacity: [0.5, 1, 0.5], y: [0, 2, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M-5,21 C22,14 40,27 58,18 C75,10 90,23 105,16"
        fill="none"
        stroke="rgba(34,184,207,0.18)"
        strokeWidth="3"
        animate={staticMode ? undefined : { opacity: [1, 0.5, 1], y: [0, -2, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
      />
      {/* small bright point on the band */}
      <motion.circle
        cx={cfg.lightX * 0.9}
        cy="14"
        r="0.55"
        fill="#EAF6FF"
        animate={staticMode ? undefined : { opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
    </svg>
  );

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${hidden ? 'bg-paused' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* 1. Base + subtle indigo vignette toward the edges */}
      <div className="absolute inset-0 bg-ink" />
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(130% 100% at 50% 30%, transparent 52%, rgba(11,13,31,0.85) 100%)',
        }}
      />

      {/* 2–3. Light + arcs per variant */}
      {(cfg.variant === 'orb' || cfg.variant === 'dawn') && (
        <>
          {bloom}
          {rimSvg(cfg.variant === 'orb')}
          {shimmer}
        </>
      )}
      {beam}
      {aurora}

      {/* 4. Dust — static specks, a few twinkling */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {DUST.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.s * 0.22}
            fill="#E8ECFF"
            opacity={s.o}
            className={s.tw && !staticMode ? 'star' : ''}
            style={s.tw && !staticMode ? { animationDelay: `${s.d}s` } : undefined}
          />
        ))}
      </svg>

      {/* 5. Grain — static noise, ~4% (kills gradient banding) */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: GRAIN_URI, opacity: cfg.grain / 100 }}
      />

      {/* 6. Bottom shield — lower half stays near-black for 4.5:1+ contrast */}
      <div
        className="absolute inset-x-0 bottom-0 h-[52%]"
        style={{ background: 'linear-gradient(to bottom, rgba(7,9,15,0) 0%, rgba(7,9,15,0.72) 45%, #07090F 100%)' }}
      />
    </div>
  );
}
