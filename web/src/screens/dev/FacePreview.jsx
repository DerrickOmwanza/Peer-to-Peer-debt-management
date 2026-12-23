/**
 * DEV PREVIEW — /face-preview
 * Standalone review of the ported createFaceID animation (amani-faceid.html).
 * Tap anywhere to play/replay; slow-motion toggle only — no demo buttons.
 * The generic mesh is NOT the user's face; no camera is used.
 */

import { useCallback, useState } from 'react';
import AmaniBackground from '../../components/brand/AmaniBackground';
import FaceIdScanner from '../../components/auth/FaceIdScanner';
import useWindowSize from '../../lib/useWindowSize';
import { computeAuthLayout } from '../../lib/constants';

export default function FacePreview() {
  const [started, setStarted] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [runId, setRunId] = useState(0);

  const { w, h } = useWindowSize();
  const m = computeAuthLayout(w, h);
  const speed = slowMo ? 0.3 : 1;

  // Demo auth promise (real login passes the server-verified passkey promise)
  const authFactory = useCallback(
    () => new Promise((r) => setTimeout(() => r(true), 800)),
    []
  );

  const replay = useCallback(() => {
    setRunId((id) => id + 1);
    setStarted(true);
  }, []);

  const stop = useCallback(() => setStarted(false), []);

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-hidden bg-ink"
      onPointerDown={() => {
        if (!started) replay();
      }}
    >
      <AmaniBackground horizonPct={m.horizonPct} flarePx={m.flarePx} />
      <div className="absolute inset-0 bg-black/45" aria-hidden="true" />

      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4">
        {started ? (
          <FaceIdScanner
            key={runId}
            active
            authFactory={authFactory}
            onDone={stop}
            onCancel={stop}
            speed={speed}
          />
        ) : (
          <div className="text-center">
            <p className="text-[15px] font-medium text-[#F2F5F4]">Face ID preview</p>
            <p className="mt-2 text-[13px] text-[#8D9A9C]">Tap anywhere to play · generic mesh, no camera</p>
          </div>
        )}
      </div>

      {/* Slow-motion toggle (the only control) */}
      <div className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
        <button
          type="button"
          aria-pressed={slowMo}
          onClick={(e) => {
            e.stopPropagation();
            setSlowMo((v) => !v);
          }}
          className={`cursor-pointer rounded-full px-4 py-2 text-xs font-medium backdrop-blur-xl transition ${
            slowMo ? 'bg-accent text-accent-ink' : 'border border-white/10 bg-black/70 text-white hover:bg-black/90'
          }`}
        >
          Slow motion {slowMo ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  );
}
