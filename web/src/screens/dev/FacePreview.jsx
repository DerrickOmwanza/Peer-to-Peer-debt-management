/**
 * DEV PREVIEW — /face-preview
 * Standalone Face ID animation review (before wiring into login).
 * The generic mesh is NOT the user's face; no camera is used.
 * Real passkey auth arrives with the Step 3b backend (see biometrics.js).
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AmaniBackground from '../../components/brand/AmaniBackground';
import BiometricSheet from '../../components/auth/BiometricSheet';
import useWindowSize from '../../lib/useWindowSize';
import { detectBiometric } from '../../services/biometrics';
import { computeAuthLayout } from '../../lib/constants';

export default function FacePreview() {
  const [phase, setPhase] = useState('idle'); // idle | scanning | processing | success | failed
  const [info, setInfo] = useState('Checking this device…');
  const timers = useRef([]);

  const { w, h } = useWindowSize();
  const m = computeAuthLayout(w, h);

  useEffect(() => {
    detectBiometric().then((r) =>
      setInfo(
        `Passkeys: ${r.passkeysSupported ? 'supported' : 'NOT supported'} · ` +
          `Platform authenticator (Face ID / fingerprint): ${r.platformAuthenticator ? 'available' : 'not available'}`
      )
    );
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const start = () => {
    clearTimers();
    setPhase('scanning');
    timers.current.push(setTimeout(() => setPhase('processing'), 1700));
    timers.current.push(setTimeout(() => setPhase('success'), 2400));
  };

  const simulateFailure = () => {
    clearTimers();
    setPhase('processing');
    timers.current.push(setTimeout(() => setPhase('failed'), 500));
  };

  const cancel = () => {
    clearTimers();
    setPhase('idle');
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-ink">
      <AmaniBackground horizonPct={m.horizonPct} flarePx={m.flarePx} />
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />

      <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10">
        <AnimatePresence mode="wait">
          {phase === 'idle' ? (
            <div
              key="idle"
              className="w-[min(92vw,360px)] rounded-[24px] border border-white/10 bg-[#10171A]/90 p-8 text-center backdrop-blur-xl"
            >
              <p className="text-[15px] font-medium text-[#F2F5F4]">Face ID preview</p>
              <p className="mt-2 text-[13px] leading-relaxed text-[#8D9A9C]">
                Generic mesh graphic — not your face, no camera. Real passkey verification
                arrives with the backend (Step 3b).
              </p>
              <button
                type="button"
                onClick={start}
                className="mt-6 h-12 w-full cursor-pointer rounded-full bg-accent text-[15px] font-semibold text-accent-ink transition hover:brightness-110"
              >
                Start scan
              </button>
              <p className="mt-5 text-[11px] leading-relaxed text-[#8D9A9C]">{info}</p>
            </div>
          ) : (
            <BiometricSheet
              key="sheet"
              kind="face"
              phase={phase}
              onCancel={cancel}
              onRetry={start}
              onUsePassword={cancel}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Dev controls */}
      <div className="fixed bottom-4 left-1/2 z-20 flex w-[min(94vw,560px)] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/70 px-4 py-3 backdrop-blur-xl">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
          Face ID Preview
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={start}
            className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Replay success
          </button>
          <button
            type="button"
            onClick={simulateFailure}
            className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Simulate failure
          </button>
          <button
            type="button"
            onClick={cancel}
            className="cursor-pointer rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
