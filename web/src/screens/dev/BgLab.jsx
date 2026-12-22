/**
 * DEV TOOL — /bg-lab
 * Full-screen AmaniBackground with live controls. Tune by eye, hit
 * "Copy settings", then paste the JSON into BG_SETTINGS at the top of
 * AmaniBackground.jsx to lock the values.
 *
 * Not linked anywhere in the UI; reachable at /bg-lab on any deployment.
 */

import { useState } from 'react';
import AmaniBackground, { BG_SETTINGS } from '../../components/brand/AmaniBackground';

const DEFAULTS = { ...BG_SETTINGS };

export default function BgLab() {
  const [cfg, setCfg] = useState(DEFAULTS);
  const [copied, setCopied] = useState(false);

  const set = (key) => (e) => setCfg((c) => ({ ...c, [key]: Number(e.target.value) }));

  const copy = async () => {
    const json = JSON.stringify(cfg, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy the settings:', json);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-ink">
      <AmaniBackground settings={cfg} />

      {/* Control panel */}
      <div className="fixed bottom-4 left-1/2 z-50 w-[min(94vw,560px)] -translate-x-1/2 rounded-2xl border border-white/10 bg-black/70 p-4 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
            Amani Background Lab
          </span>
          <button
            type="button"
            onClick={copy}
            className="cursor-pointer rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white transition hover:bg-white/20"
          >
            {copied ? 'Copied ✓' : 'Copy settings'}
          </button>
        </div>

        {/* Variant switch */}
        <div className="mb-3 flex gap-2">
          {['orb', 'dawn', 'beam', 'aurora'].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setCfg((c) => ({ ...c, variant: v }))}
              className={`flex-1 cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                cfg.variant === v ? 'bg-violet-600 text-white' : 'bg-white/5 text-white/60 hover:bg-white/10'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] text-white/70">
          <Slider label={`lightX ${cfg.lightX}%`} min={0} max={100} value={cfg.lightX} onChange={set('lightX')} />
          <Slider label={`lightY ${cfg.lightY}%`} min={0} max={55} value={cfg.lightY} onChange={set('lightY')} />
          <Slider label={`intensity ${cfg.intensity}`} min={0.4} max={1.4} step={0.05} value={cfg.intensity} onChange={set('intensity')} />
          <Slider label={`arc ${cfg.arcCurvature}`} min={0} max={100} value={cfg.arcCurvature} onChange={set('arcCurvature')} />
          <Slider label={`grain ${cfg.grain}%`} min={0} max={8} value={cfg.grain} onChange={set('grain')} />
          <Slider label={`tint ${cfg.tintHue}°`} min={-30} max={30} value={cfg.tintHue} onChange={set('tintHue')} />
        </div>

        <button
          type="button"
          onClick={() => setCfg(DEFAULTS)}
          className="mt-3 w-full cursor-pointer rounded-lg bg-white/5 py-1.5 text-xs text-white/60 transition hover:bg-white/10"
        >
          Reset to locked defaults
        </button>
      </div>
    </div>
  );
}

function Slider({ label, min, max, step = 1, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-0.5 block">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-violet-500"
      />
    </label>
  );
}
