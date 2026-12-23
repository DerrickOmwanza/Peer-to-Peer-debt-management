/**
 * FaceIdScanner — biometric scan animation, matched to the reference sequence.
 *
 * Rendered on <canvas> with REAL 3D projection (points/triangles defined in
 * 3D, rotated around Y, perspective-divided) — never a skewed flat image.
 * No camera, no capture: this is a generic graphic, not the user's face.
 *
 * Sequence (preview timeline; real login maps phases to server verdict):
 *   0.0–0.4s  corner brackets + simple glyph (eye strokes, nose, smile)
 *   0.4–1.0s  glyph MORPHS (vertex lerp, no cross-fade) into the detailed
 *             line face: oval head, brows, eyes with pupils, nose, lips
 *   1.0–1.4s  a light line sweeps down; behind it the flat face becomes a
 *             3D triangular wireframe head with soft teal fill
 *   1.4–3.0s  the head turns left/right with perspective; scan line oscillates
 *   processing  head curls into a sphere; brackets bend into the ring;
 *             the sphere rotates and a meridian line sweeps across it
 *   success   the meridian bends into a tick; ring pulses once
 *   failed    mesh breaks apart gently in the error colour
 *
 * Phases come from the parent (real flow): scanning → processing → success|failed.
 * Processing begins when the device check returns; success only after the
 * server confirms. `speed` (preview slow-motion) scales the internal clock.
 * Reduced motion: one static frame. 60fps: transform/opacity-style canvas work only.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

const TEAL = '#5ED6C1';
const TEAL_DEEP = '#14B8A6';
const ERROR = '#F27D7D';
const CX = 100;
const CY = 112;
const RING_R = 88;
const FOCAL = 330;

/* ---------------- helpers ---------------- */

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

/* ---------------- 3D head mesh (ellipsoid, front hemisphere) ---------------- */

function buildHead() {
  const ROWS = 9;
  const COLS = 11;
  const pts = []; // {x,y,z} local 3D, y down-positive, z toward viewer
  for (let r = 0; r < ROWS; r++) {
    const phi = 0.28 + (r / (ROWS - 1)) * 1.95; // forehead → chin
    for (let c = 0; c < COLS; c++) {
      const th = -1.15 + (c / (COLS - 1)) * 2.3;
      const sp = Math.sin(phi);
      pts.push({
        x: 64 * sp * Math.sin(th),
        y: -86 * Math.cos(phi),
        z: 54 * sp * Math.cos(th),
        row: r,
      });
    }
  }
  const idx = (r, c) => r * COLS + c;
  const tris = [];
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = idx(r, c), b = idx(r, c + 1), d = idx(r + 1, c), e = idx(r + 1, c + 1);
      tris.push({ v: [a, b, d], row: r });
      tris.push({ v: [b, e, d], row: r });
    }
  }
  tris.forEach((t, i) => {
    t.dx = (((i * 37) % 25) - 12) * 1.6;
    t.dy = (((i * 53) % 25) - 12) * 1.6;
  });
  return { pts, tris };
}

/* Project a 3D point with Y-rotation + perspective. */
function project(p, rotY) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const x = p.x * cos + p.z * sin;
  const z = -p.x * sin + p.z * cos;
  const s = FOCAL / (FOCAL - z);
  return { x: CX + x * s, y: CY + p.y * s, z };
}

/* ---------------- 2D glyph → line-face morph features ---------------- */

const ELLIPSE = (cx, cy, rx, ry, n) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

/* Each feature: same vertex count in glyph and face states (true morph). */
const FEATURES = [
  { glyph: ELLIPSE(100, 112, 7, 5, 14), face: ELLIPSE(100, 112, 50, 66, 14) }, // head oval
  { glyph: [[76, 98], [84, 94], [92, 98]], face: [[72, 88], [84, 84], [96, 89]] }, // brow L
  { glyph: [[108, 98], [116, 94], [124, 98]], face: [[104, 89], [116, 84], [128, 88]] }, // brow R
  { glyph: [[74, 104], [79, 100], [84, 99], [89, 100], [94, 104], [89, 107], [84, 108], [74, 104]], face: [[72, 104], [79, 99], [84, 98], [89, 99], [96, 104], [89, 109], [84, 110], [72, 104]] }, // eye L
  { glyph: [[106, 104], [111, 100], [116, 99], [121, 100], [126, 104], [121, 107], [116, 108], [106, 104]], face: [[104, 104], [111, 99], [116, 98], [121, 99], [128, 104], [121, 109], [116, 110], [104, 104]] }, // eye R
  { glyph: [[100, 108], [98, 120], [103, 123]], face: [[100, 102], [96, 124], [104, 128]] }, // nose
  { glyph: [[84, 134], [92, 140], [100, 143], [108, 140], [116, 134]], face: [[84, 138], [92, 143], [100, 145], [108, 143], [116, 138]] }, // lips
  { glyph: [[92, 139], [100, 141], [108, 139]], face: [[88, 140], [100, 142], [112, 140]] }, // lip line
];

/* Tick path (for the meridian bend) — resampled to 14 points. */
const TICK_PTS = (() => {
  const raw = [[76, 118], [94, 134], [124, 98]];
  const pts = [];
  let total = 0;
  const segs = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const [x1, y1] = raw[i];
    const [x2, y2] = raw[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    segs.push({ x1, y1, x2, y2, len });
    total += len;
  }
  for (let i = 0; i < 14; i++) {
    let d = (i / 13) * total;
    for (const s of segs) {
      if (d <= s.len) {
        const t = s.len ? d / s.len : 0;
        pts.push([s.x1 + (s.x2 - s.x1) * t, s.y1 + (s.y2 - s.y1) * t]);
        break;
      }
      d -= s.len;
    }
  }
  return pts;
})();

/* ---------------- component ---------------- */

export default function FaceIdScanner({ phase = 'scanning', speed = 1 }) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const mesh = useMemo(buildHead, []);

  const phaseRef = useRef(phase);
  const speedRef = useRef(speed);
  const vtRef = useRef(0); // virtual clock (seconds, speed-scaled)
  const stampsRef = useRef({ processing: null, success: null, failed: null });

  phaseRef.current = phase;
  speedRef.current = speed;

  /* Record phase transition times on the virtual clock. */
  useEffect(() => {
    const s = stampsRef.current;
    if (phase === 'scanning') stampsRef.current = { processing: null, success: null, failed: null };
    else if (s[phase] == null) s[phase] = vtRef.current;
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    /* Rotation at the moment processing began (continuity into sphere spin). */
    let rotAtProcessing = 0;

    const draw = (t, ph, stamps, force = null) => {
      /* ---- timeline values ---- */
      const morphT = smooth((t - 0.4) / 0.6);
      const revealT = clamp01((t - 1.0) / 0.4);
      let rotY;
      if (force?.rotY != null) rotY = force.rotY;
      else if (ph === 'processing' || ph === 'success') {
        const p0 = stamps.processing ?? t;
        rotY = rotAtProcessing + (t - p0) * 0.85;
      } else if (t < 1.4) rotY = 0;
      else rotY = 0.42 * Math.sin((t - 1.4) * 1.9 /* turn L/R */);

      const curlT = smooth((t - (stamps.processing ?? 1e9)) / 0.4);
      const bendT = smooth((t - (stamps.success ?? 1e9) - 0.1) / 0.4);
      const scatterT = easeOut((t - (stamps.failed ?? 1e9)) / 0.7);
      const failed = ph === 'failed';
      const success = ph === 'success';
      const curl = force?.curl ?? curlT;

      /* scan line height */
      let scanY;
      if (t < 1.0) scanY = 20;
      else if (revealT < 1) scanY = lerp(24, 176, revealT);
      else scanY = 100 + 74 * Math.sin((t - 1.4) * 2.2);

      /* ---- 3D positions: head → (curl) → sphere ---- */
      const projected = mesh.pts.map((p) => {
        let x = p.x, y = p.y, z = p.z;
        if (curl > 0) {
          const len = Math.hypot(x, y, z) || 1;
          const R = 60;
          x = lerp(x, (x / len) * R, curl);
          y = lerp(y, (y / len) * R, curl);
          z = lerp(z, (z / len) * R, curl);
        }
        return project({ x, y, z }, rotY);
      });

      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, 200, 220);

      const line = failed ? '#F27D7D' : TEAL;

      /* ---- corner brackets → bend into the ring as curl progresses ---- */
      const grow = easeOut(clamp01(t / 0.4));
      const halfW = lerp(38, 78, morphT) * (0.6 + 0.4 * grow);
      const halfH = lerp(38, 86, morphT) * (0.6 + 0.4 * grow);
      const corners = [
        { cx: CX - halfW, cy: CY - halfH, sx: -1, sy: -1 },
        { cx: CX + halfW, cy: CY - halfH, sx: 1, sy: -1 },
        { cx: CX - halfW, cy: CY + halfH, sx: -1, sy: 1 },
        { cx: CX + halfW, cy: CY + halfH, sx: 1, sy: 1 },
      ];
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (const c of corners) {
        const L = 22;
        const pts = [
          [c.cx + c.sx * L, c.cy],
          [c.cx, c.cy],
          [c.cx, c.cy + c.sy * L],
        ];
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          let px = x, py = y;
          if (curl > 0) {
            const dx = x - CX, dy = y - CY;
            const len = Math.hypot(dx, dy) || 1;
            px = lerp(px, CX + (dx / len) * RING_R, curl);
            py = lerp(py, CY + (dy / len) * RING_R, curl);
          }
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = line;
        ctx.globalAlpha = (failed ? 0.35 : 0.95) * (1 - curl * 0.55) * grow;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      /* ---- mesh (revealed above the scan line) ---- */
      const drawMesh = (clipBottom) => {
        ctx.save();
        if (clipBottom != null) {
          ctx.beginPath();
          ctx.rect(0, 0, 200, clipBottom);
          ctx.clip();
        }
        for (const tri of mesh.tris) {
          const [a, b, d] = tri.v.map((i) => projected[i]);
          const avgY = (a.y + b.y + d.y) / 3;
          const avgZ = (a.z + b.z + d.z) / 3;
          const nearScan = Math.abs(avgY - scanY) < 16 && revealT >= 1 && ph === 'scanning';
          const shade = Math.max(0, Math.min(1, (avgZ + 55) / 110));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          ctx.fillStyle = failed
            ? 'rgba(242,125,125,0.07)'
            : `rgba(94,214,193,${0.05 + 0.13 * shade + (nearScan ? 0.18 : 0)})`;
          ctx.fill();
          ctx.strokeStyle = line;
          ctx.globalAlpha = (0.14 + 0.62 * shade + (nearScan ? 0.3 : 0)) * (1 - scatterT * 0.4);
          ctx.lineWidth = 0.7;
          if (failed) {
            ctx.save();
            ctx.translate(tri.dx * scatterT, tri.dy * scatterT);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        /* glowing points */
        for (const p of projected) {
          const shade = Math.max(0, Math.min(1, (p.z + 55) / 110));
          ctx.fillStyle = line;
          ctx.globalAlpha = (0.25 + 0.7 * shade) * (1 - scatterT);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      };

      /* ---- line face / glyph morph (below the scan line while revealing) ---- */
      const drawFeatures = (clipTop) => {
        ctx.save();
        if (clipTop != null) {
          ctx.beginPath();
          ctx.rect(0, clipTop, 200, 220 - clipTop);
          ctx.clip();
        }
        const featAlpha = failed ? 0 : (revealT >= 1 ? 0.55 : 1) * (1 - curl) * (t < 0.4 ? clamp01(t / 0.25) : 1);
        if (featAlpha > 0.01) {
          ctx.strokeStyle = line;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalAlpha = featAlpha;
          for (const f of FEATURES) {
            ctx.beginPath();
            f.face.forEach((fp, i) => {
              const gp = f.glyph[i];
              const x = lerp(gp[0], fp[0], morphT);
              const y = lerp(gp[1], fp[1], morphT);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.stroke();
          }
          /* pupils fade in late in the morph */
          const pupilA = featAlpha * smooth((morphT - 0.6) / 0.4);
          if (pupilA > 0.01) {
            ctx.fillStyle = line;
            ctx.globalAlpha = pupilA;
            for (const px of [84, 116]) {
              ctx.beginPath();
              ctx.arc(px, 104, 2.4, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
      };

      if (ph !== 'processing' && ph !== 'success') {
        if (revealT < 1 && t >= 0.4) {
          drawMesh(scanY + 2);
          drawFeatures(scanY);
        } else {
          drawMesh(null);
          drawFeatures(null);
        }
      } else {
        drawMesh(null); // sphere mesh under the meridian
      }

      /* ---- scan beam (scanning only) ---- */
      if (ph === 'scanning' && t >= 0.9) {
        const grad = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 14);
        grad.addColorStop(0, 'rgba(94,214,193,0)');
        grad.addColorStop(0.5, 'rgba(94,214,193,0.5)');
        grad.addColorStop(1, 'rgba(94,214,193,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(14, scanY - 14, 172, 28);
        ctx.fillStyle = 'rgba(234,246,255,0.85)';
        ctx.fillRect(14, scanY - 0.75, 172, 1.5);
      }

      /* ---- ring (curls in from brackets) ---- */
      if (curl > 0.02 && !failed) {
        const pulse = success ? 1 + 0.05 * Math.sin(Math.min(1, bendT) * Math.PI) : 1;
        ctx.beginPath();
        ctx.arc(CX, CY, RING_R * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = TEAL;
        ctx.lineWidth = 3;
        ctx.globalAlpha = curl * 0.95;
        ctx.setLineDash([]);
        ctx.stroke();
        ctx.globalAlpha = curl * 0.3;
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      /* ---- meridian → tick (processing / success) ---- */
      if (ph === 'processing' || ph === 'success') {
        const p0 = stamps.processing ?? t;
        const thetaM = -0.6 + (t - p0) * 0.9;
        const merPts = [];
        for (let k = 0; k < 14; k++) {
          const phi = (k / 13) * Math.PI * 2;
          const sp = Math.sin(phi);
          const p3 = { x: 60 * sp * Math.sin(thetaM), y: -60 * Math.cos(phi), z: 60 * sp * Math.cos(thetaM) };
          merPts.push(project(p3, rotY));
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (success) {
          /* meridian points bend into the tick path */
          ctx.beginPath();
          merPts.forEach((p, i) => {
            const tp = TICK_PTS[i];
            const x = lerp(p.x, tp[0], bendT);
            const y = lerp(p.y, tp[1], bendT);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.strokeStyle = TEAL;
          ctx.lineWidth = lerp(2.5, 5, bendT);
          ctx.globalAlpha = 1;
          ctx.stroke();
        } else {
          ctx.beginPath();
          merPts.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.strokeStyle = TEAL;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.9;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    };

    if (reduce) {
      const ph = phaseRef.current;
      draw(2.0, ph, stampsRef.current, {
        rotY: 0,
        curl: ph === 'processing' || ph === 'success' ? 1 : 0,
      });
      return undefined;
    }

    let raf;
    let last = performance.now();
    /* rotY continuity capture for processing spin */
    const tick = (now) => {
      const dt = Math.min(100, now - last) / 1000;
      last = now;
      vtRef.current += dt * speedRef.current;
      const t = vtRef.current;
      const ph = phaseRef.current;
      const stamps = stampsRef.current;
      if (ph === 'processing' && stamps.processing != null && rotAtProcessing === 0) {
        rotAtProcessing = t >= 1.4 ? 0.42 * Math.sin((stamps.processing - 1.4) * 1.9) : 0;
      }
      if (ph === 'scanning') rotAtProcessing = 0;
      draw(t, ph, stamps);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mesh, reduce]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={440}
      className="h-auto w-full"
      style={{ aspectRatio: '200 / 220' }}
      role="img"
      aria-label="Face scan"
    />
  );
}
