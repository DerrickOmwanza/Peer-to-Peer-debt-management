/**
 * createFingerprintID — artwork ported from amani-fingerprint.html; the
 * start/timeline logic mirrors createFaceID's real-state flow (no fixed
 * minimum waits, honest failure copy, retry).
 *   face.start(authPromise) — resolves true / {status:'success'} ONLY after
 *                             server verification; {status:'failed', reason}
 *                             or a tagged rejection shows the failed state
 *   face.stop()             — cancel (also called by the card's buttons)
 * The card DOM (.fpd) is built into `host`; styles live in index.css.
 */
export function createFingerprintID(host, { onDone = () => {}, onCancel = () => {}, onRetry = () => {}, cancelLabel = 'Use password', speed = () => 1 } = {}) {
  host.innerHTML = '<div class="fpd"><canvas></canvas><p aria-live="polite"></p><button class="retry" style="display:none">Try again</button><button class="cancel">Cancel</button></div>';
  const card = host.firstChild, cv = card.querySelector('canvas'), label = card.querySelector('p'), btn = card.querySelector('.cancel'), retryBtn = card.querySelector('.retry');
  const g = cv.getContext('2d'), dpr = devicePixelRatio || 1;
  cv.width = cv.height = 280 * dpr;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, t) => a + (b - a) * t, P = Math.PI;

  // ---- generic print: nested loops with natural breaks, clipped to a thumb shape ----
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ridges = [];
  for (let k = 0; k < 13; k++) {
    const r = 4 + k * 6.3, pts = [], leg = 100;
    for (let i = 0; i <= 30; i++) pts.push([-r, leg * (1 - i / 30)]);
    for (let i = 1; i < 40; i++) { const a = P + P * i / 40; pts.push([r * Math.cos(a), r * 1.12 * Math.sin(a)]); }
    for (let i = 0; i <= 30; i++) pts.push([r, leg * i / 30]);
    let line = [], left = 25 + rnd() * 60;
    const flush = () => { if (line.length > 2) ridges.push(line); line = []; };
    for (const [px, py] of pts) {
      const x = 140 + px + py * py * .0022 + Math.sin(py * .05 + k * .7) * 2.2 + Math.sin(px * .11 + k) * 1.2;
      const y = 134 + py + Math.sin(px * .08 + k * 1.3) * 1.6;
      const inside = ((x - 140) / 66) ** 2 + ((y - 140) / 88) ** 2 < 1;
      if (inside && --left > 0) line.push([x, y]);
      else { flush(); if (left <= 0) left = 30 + rnd() * 70; }
    }
    flush();
  }

  function stroke(pts, color, w) {
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }
  // grow = how far ridges have spread from the core; curl = 0 print, 1 ring
  function print(color, alpha, grow, curl) {
    for (const line of ridges) {
      const shown = line.filter(([x, y]) => Math.hypot(x - 140, y - 134) < grow).map(([x, y]) => {
        const a = Math.atan2(y - 140, x - 140);
        return [mix(x, 140 + 82 * Math.cos(a), curl), mix(y, 140 + 82 * Math.sin(a), curl)];
      });
      stroke(shown, `rgba(${color},${alpha})`, 2.2);
    }
  }
  function corners(color, alpha) {
    g.strokeStyle = `rgba(${color},${alpha})`; g.lineWidth = 2.5;
    [[1,1,0],[-1,1,P/2],[-1,-1,P],[1,-1,P*1.5]].forEach(([sx, sy, a]) => {
      g.beginPath(); g.arc(140 + sx * 86, 140 + sy * 86, 34, a, a + P/2); g.stroke();
    });
  }

  // Honest copy per failure reason — we only know what the device/server told us.
  const FAIL_TEXT = {
    cancelled: 'Scan cancelled or timed out',
    timeout: 'Timed out — no scan detected',
    network: 'No connection — check your network',
    rejected: 'Verification failed — try again',
    unavailable: "Biometrics aren't set up on this device",
    unknown: 'Verification failed — try again',
  };
  const normalize = (v) =>
    v === true || v?.status === 'success'
      ? { status: 'success' }
      : { status: 'failed', reason: (v && v.reason) || 'unknown' };
  let raf, result, run = 0;
  function start(auth) {
    cancelAnimationFrame(raf);
    const id = ++run; result = null; let t = 0, last = performance.now(), end = null;
    Promise.resolve(auth).then(normalize, (e) => ({ status: 'failed', reason: (e && (e.reason || e.biometricReason)) || 'unknown' }))
      .then((o) => { if (id === run) result = o; });
    card.classList.add('on'); btn.textContent = 'Cancel'; btn.style.display = ''; retryBtn.style.display = 'none'; label.style.color = '';
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function draw(now) {
      t += Math.min(.05, Math.max(0, (now - last) / 1000)) * speed(); last = now;
      if (end === null && result !== null) end = t; // no minimum wait: react to the real result
      const e = end === null ? 0 : t - end, ok = result?.status === 'success' && end !== null, failed = end !== null && !ok;
      const color = failed ? '242,125,125' : '94,214,193';
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 280, 280);
      g.lineCap = g.lineJoin = 'round';
      const curl = ok ? (still ? 1 : ease(e / .5)) : 0;
      const grow = still || end !== null ? 200 : 110 * ease(t / .8);
      corners(color, 1 - curl);
      if (curl < 1) {
        print(color, failed ? .85 : still ? .9 : .28, grow, curl);
        if (!ok && !failed && !still && t > .8) {
          const y = 140 - 92 * Math.cos((t - .8) * 2.8);
          g.save(); g.beginPath(); g.rect(0, 0, 280, y); g.clip(); print(color, .95, grow, 0); g.restore();
          g.shadowColor = `rgb(${color})`; g.shadowBlur = 10;
          stroke([[62, y], [218, y]], 'rgb(205,255,244)', 1.5); g.shadowBlur = 0;
        }
        label.textContent = failed ? (FAIL_TEXT[result?.reason] || FAIL_TEXT.unknown) : ok ? 'Processing' : 'Scanning';
      } else {
        const tick = still ? 1 : ease((e - .55) / .35), spin = e * 4.5;
        stroke(Array.from({length: 65}, (_, i) => [140 + 82 * Math.cos(i * P / 32), 140 + 82 * Math.sin(i * P / 32)]), `rgba(${color},${mix(.3, 1, tick)})`, 4);
        if (tick < 1) { g.beginPath(); g.arc(140, 140, 82, spin, spin + 1.6); g.strokeStyle = `rgba(205,255,244,${1 - tick})`; g.lineWidth = 6; g.stroke(); }
        if (tick > 0) {
          const second = clamp(tick * 2 - 1), first = clamp(tick * 2);
          stroke([[105, 142], [mix(105, 130, first), mix(142, 167, first)], [mix(130, 178, second), mix(167, 115, second)]], `rgb(${color})`, 6);
        }
        label.textContent = tick > .5 ? 'Unlocked' : 'Processing';
        if (tick === 1) { btn.textContent = ''; retryBtn.style.display = 'none'; }
        if (e > (still ? .6 : 1.3)) { card.classList.remove('on'); onDone(); return; }
      }
      if (failed) { label.style.color = `rgb(${color})`; btn.textContent = cancelLabel; retryBtn.style.display = ''; return; }
      raf = requestAnimationFrame(draw);
    })(last);
  }
  function stop() { run++; cancelAnimationFrame(raf); card.classList.remove('on'); retryBtn.style.display = 'none'; }
  btn.onclick = () => { stop(); onCancel(); };
  retryBtn.onclick = () => { retryBtn.style.display = 'none'; onRetry(); };
  return {start, stop};
}
