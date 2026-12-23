/**
 * <AmaniBackground/> — "First Light"
 * ONE locked scene. Nothing else. Built in code (SVG + CSS, no images).
 *
 *  1. Base ink #07090F with a subtle indigo vignette toward the edges
 *  2. A soft bloom of light at the top center, breathing very slowly —
 *     light peeking over the edge of the screen, not a spotlight
 *  3. A dark globe rising from below: its lit limb (rim arc) crests just
 *     below the bloom, with a fainter second arc for depth
 *  4. A bottom shield so the lower half stays near-black — all text
 *     keeps ≥ 4.5:1 contrast, including "Privacy · Terms"
 *
 * Motion: transform + opacity only. Pauses when the tab is hidden.
 * Reduced motion / low-end devices: completely static.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

/** Locked scene geometry (tuned by eye — do not scatter these values). */
const SCENE = {
  bloomX: '50%', // bloom center (vw %)
  bloomY: '18%', // bloom center (vh %)
  bloomSize: 'min(52vw, 560px)',
  globeRadiusVw: 85, // globe radius; 170vw diameter, capped at 1900px
  globeCrestVh: 18, // where the lit limb crests
};

function isLowEndDevice() {
  try {
    const mem = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;
    return (mem != null && mem <= 4) || (cores != null && cores <= 4);
  } catch {
    return false;
  }
}

function usePageHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  return hidden;
}

export default function AmaniBackground({ className = '' }) {
  const reduce = useReducedMotion();
  const hidden = usePageHidden();
  const staticMode = reduce || isLowEndDevice();

  const R = `min(${SCENE.globeRadiusVw}vw, 950px)`;

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {/* 1. Base + indigo vignette toward the edges */}
      <div className="absolute inset-0 bg-ink" />
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(130% 100% at 50% 30%, transparent 52%, rgba(11,13,31,0.85) 100%)',
        }}
      />

      {/* 2. Light bloom — wrapper owns centering; motion only animates the inner layer */}
      <div
        className="absolute"
        style={{
          left: SCENE.bloomX,
          top: SCENE.bloomY,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <motion.div
          className="rounded-full"
          style={{
            width: SCENE.bloomSize,
            height: SCENE.bloomSize,
            background:
              'radial-gradient(circle, rgba(234,246,255,0.85) 0%, rgba(34,184,207,0.20) 30%, rgba(124,58,237,0.12) 52%, rgba(7,9,15,0) 70%)',
          }}
          animate={
            staticMode || hidden
              ? undefined
              : { opacity: [0.82, 1, 0.82], scale: [1, 1.03, 1] }
          }
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* 3. The globe — a dark world whose lit limb crests below the bloom */}
      <svg
        className="absolute"
        style={{
          top: `${SCENE.globeCrestVh}vh`,
          left: `calc(50% - ${R})`,
          width: `calc(${R} * 2)`,
          height: `calc(${R} * 2)`,
        }}
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="amani-globe" cx="0.5" cy="0" r="1">
            <stop offset="0" stopColor="#141B36" />
            <stop offset="0.5" stopColor="#0A0E1E" />
            <stop offset="1" stopColor="#07090F" />
          </radialGradient>
          <linearGradient id="amani-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgba(234,246,255,0.9)" />
            <stop offset="0.35" stopColor="rgba(34,184,207,0.45)" />
            <stop offset="1" stopColor="rgba(124,58,237,0)" />
          </linearGradient>
        </defs>
        {/* The world itself */}
        <circle cx="50" cy="50" r="49.4" fill="url(#amani-globe)" stroke="url(#amani-rim)" strokeWidth="0.45" />
        {/* A fainter second arc, slightly inside, for depth */}
        <circle cx="50" cy="50" r="47.6" fill="none" stroke="url(#amani-rim)" strokeWidth="0.18" opacity="0.4" />
      </svg>

      {/* 4. Bottom shield — lower half stays near-black (≥4.5:1 text contrast) */}
      <div
        className="absolute inset-x-0 bottom-0 h-[52%]"
        style={{ background: 'linear-gradient(to bottom, rgba(7,9,15,0) 0%, rgba(7,9,15,0.72) 45%, #07090F 100%)' }}
      />
    </div>
  );
}
