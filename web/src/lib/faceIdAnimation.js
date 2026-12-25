/**
 * createFaceID — artwork ported from amani-faceid.html; the start/timeline
 * logic is reworked to follow the real auth state (no fixed minimum waits,
 * honest failure copy, retry).
 *
 * Usage:
 *   const face = createFaceID(host, { onDone, onCancel, onRetry, cancelLabel, speed });
 *   face.start(authPromise); // resolves true / {status:'success'} ONLY after
 *                            // server verification; {status:'failed', reason}
 *                            // or a tagged rejection shows the failed state
 *   face.stop();             // cancel (also called by the card's buttons)
 *
 * States: waiting (scanning loop, unbounded) → success (~1s) → onDone, or
 * failed (Try again / cancelLabel) with a reason-specific message.
 * The card DOM (.fid) is built into `host`; styles live in index.css.
 */
export function createFaceID(host, { onDone = () => {}, onCancel = () => {}, onRetry = () => {}, cancelLabel = 'Use password', speed = () => 1 } = {}) {
  host.innerHTML = '<div class="fid"><canvas></canvas><p aria-live="polite"></p><button class="retry" style="display:none">Try again</button><button class="cancel">Cancel</button></div>';
  const card = host.firstChild, cv = card.querySelector('canvas'), label = card.querySelector('p'), btn = card.querySelector('.cancel'), retryBtn = card.querySelector('.retry');
  const g = cv.getContext('2d'), dpr = devicePixelRatio || 1;
  cv.width = cv.height = 280 * dpr;
  const TEAL = '94,214,193', RED = '242,125,125', INK = '205,255,244';
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, t) => a + (b - a) * t, bell = (d, s) => Math.exp(-d * d / (s * s));

  // ---- 3D face mask ----
  const W = [[-1.12,.12],[-1.02,.45],[-.82,.68],[-.5,.79],[-.1,.8],[.25,.75],[.55,.65],[.8,.5],[1,.32],[1.12,.1]];
  const width = y => { let i = 1; while (i < W.length - 1 && y > W[i][0]) i++; const [a, p] = W[i-1], [b, q] = W[i]; return mix(p, q, clamp((y - a) / (b - a))); };
  function depth(x, y) {
    const u = x / width(y);
    let z = .6 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - .2 * y * y);
    z += .3 * bell(x, .09 + .05 * clamp(y * 3)) * ease((y + .32) / .5) * (1 - ease((y - .2) / .14)); // nose
    z -= .11 * bell(Math.abs(x) - .33, .16) * bell(y + .22, .11);   // eye sockets
    z += .06 * bell(Math.abs(x) - .32, .25) * bell(y + .4, .07);    // brow ridge
    z += .08 * bell(x, .2) * bell(y - .55, .08);                    // lips
    z += .08 * bell(x, .22) * bell(y - .96, .1);                    // chin
    return z;
  }
  const rows = [], pts = [], tris = [];
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  for (let r = 0; r <= 30; r++) {
    const y = -1.12 + 2.24 * r / 30, n = Math.max(5, Math.round(width(y) * 32)), row = [];
    for (let i = 0; i <= n; i++) {
      const edge = i === 0 || i === n;
      const u = -1 + 2 * i / n + (edge ? 0 : rnd() * 1.1 / n), yy = y + (edge ? 0 : rnd() * .035);
      const x = u * width(yy);
      row.push(pts.length); pts.push({x, y: yy, z: depth(x, yy), u});
    }
    rows.push(row);
  }
  for (let r = 1; r < rows.length; r++) {
    const a = rows[r-1], b = rows[r]; let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      if (j >= b.length - 1 || (i < a.length - 1 && pts[a[i+1]].u < pts[b[j+1]].u)) tris.push([a[i], a[++i], b[j]]);
      else tris.push([a[i], b[j], b[++j]]);
    }
  }

  // ---- line features, each paired with the simple glyph it grows from ----
  const sample = (p, n = 48) => Array.from({length: n}, (_, k) => {
    const s = k / (n - 1) * (p.length - 1), i = Math.min(Math.floor(s), p.length - 2), t = s - i;
    return [mix(p[i][0], p[i+1][0], t), mix(p[i][1], p[i+1][1], t)];
  });
  const arc = (cx, cy, rx, ry, a, b) => sample(Array.from({length: 25}, (_, k) => { const t = mix(a, b, k / 24); return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }));
  const P = Math.PI, F = [];
  const add = (shape, glyph) => F.push({to: shape, from: glyph && sample(glyph)});
  for (const s of [-1, 1]) {
    const eyeGlyph = [[s*.3,-.34],[s*.3,-.12]];
    add(arc(s*.33, -.33, .24, .1, 1.15*P, 1.85*P), eyeGlyph);      // brow
    add(arc(s*.33, -.17, .17, .11, 1.13*P, 1.87*P), eyeGlyph);     // upper lid
    add(arc(s*.33, -.27, .17, .11, .13*P, .87*P), eyeGlyph);       // lower lid
    add(arc(s*.33, -.215, .035, .035, 0, 2*P), eyeGlyph);          // pupil
  }
  add(sample([[.02,-.3],[.03,0],[.05,.2],[.11,.27],[.04,.31],[-.08,.28]]), [[.03,-.27],[.03,.17],[-.09,.17]]);
  const smile = [[-.3,.45],[-.15,.62],[0,.66],[.15,.62],[.3,.45]];
  add(sample([[-.28,.55],[-.12,.47],[-.03,.49],[0,.5],[.03,.49],[.12,.47],[.28,.55]]), smile);
  add(sample([[-.28,.55],[0,.56],[.28,.55]]), smile);
  add(sample([[-.28,.55],[-.14,.66],[0,.68],[.14,.66],[.28,.55]]), smile);
  const rim = []; for (let k = 0; k <= 20; k++) { const y = -1.12 + 2.24 * k / 20; rim.push([width(y), y]); }
  add(sample([...rim, ...rim.slice().reverse().map(([x, y]) => [-x, y]), rim[0]], 90));

  // ---- projection; "ball" curls the face into a sphere ----
  let yaw = 0, ball = 0;
  function proj(x, y, z) {
    if (ball) {
      const lon = x / width(y) * 1.5, lat = y / 1.12 * 1.45, R = .8;
      x = mix(x, R * Math.cos(lat) * Math.sin(lon), ball); y = mix(y, R * Math.sin(lat), ball); z = mix(z, R * Math.cos(lat) * Math.cos(lon), ball);
    }
    z -= .25;
    const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = z * Math.cos(yaw) - x * Math.sin(yaw), f = 4.2 / (4.2 - Z);
    return [140 + X * 92 * f, 140 + y * 92 * f, Z];
  }
  function path(list, color, w) {
    g.beginPath(); list.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }
  function mesh(color, reveal, alpha) {
    const q = pts.map(p => proj(p.x, p.y, p.z)), bins = [[], [], [], []];
    for (const t of tris) {
      if (pts[t[0]].y > reveal) continue;
      const z = (q[t[0]][2] + q[t[1]][2] + q[t[2]][2]) / 3;
      bins[Math.floor(clamp((z + .5) / .95) * 3.99)].push(t);
    }
    bins.forEach((bin, k) => {
      g.beginPath();
      for (const [a, b, c] of bin) { g.moveTo(q[a][0], q[a][1]); g.lineTo(q[b][0], q[b][1]); g.lineTo(q[c][0], q[c][1]); g.closePath(); }
      g.fillStyle = `rgba(${color},${(.015 + k * .022) * alpha})`; g.fill();
      g.strokeStyle = `rgba(${color},${(.07 + k * .08) * alpha})`; g.lineWidth = .5; g.stroke();
    });
    g.fillStyle = `rgba(${color},${.55 * alpha})`;
    pts.forEach((p, i) => { if (p.y <= reveal && q[i][2] > -.2) g.fillRect(q[i][0] - .6, q[i][1] - .6, 1.2, 1.2); });
  }
  function features(morph, color, alpha) {
    g.lineCap = g.lineJoin = 'round';
    for (const f of F) {
      if (!f.from && !morph) continue;
      const line = f.to.map(([x, y], i) => {
        const gx = f.from ? mix(f.from[i][0], x, morph) : x, gy = f.from ? mix(f.from[i][1], y, morph) : y;
        return proj(gx, gy, mix(.3, depth(gx, gy) + .02, morph));
      });
      path(line, `rgba(${color},${alpha * (f.from ? 1 : morph * .6)})`, mix(3.2, 1.3, morph));
    }
  }
  // rounded corner brackets (close = 0) that become a ring (close = 1)
  function frame(color, close) {
    g.strokeStyle = `rgb(${color})`; g.lineWidth = 2.5 + close; g.lineCap = 'round';
    const h = mix(120, 82, close), r = mix(34, 82, close), c = h - r, tail = mix(12, 0, close), extra = close * .02;
    [[1,1,0],[-1,1,P/2],[-1,-1,P],[1,-1,P*1.5]].forEach(([sx, sy, a]) => {
      g.beginPath(); g.arc(140 + sx * c, 140 + sy * c, r, a - extra, a + P/2 + extra); g.stroke();
      if (tail > 1) for (const [ang, dir] of [[a, -1], [a + P/2, 1]]) {
        const x = 140 + sx * c + r * Math.cos(ang), y = 140 + sy * c + r * Math.sin(ang);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.sin(ang) * dir * tail, y + Math.cos(ang) * dir * tail); g.stroke();
      }
    });
  }
  function orb(t, tick) {
    const glow = g.createRadialGradient(165, 120, 5, 140, 140, 80);
    glow.addColorStop(0, `rgba(${TEAL},.3)`); glow.addColorStop(1, `rgba(${TEAL},0)`);
    g.globalAlpha = 1 - tick; g.fillStyle = glow; g.beginPath(); g.arc(140, 140, 80, 0, 7); g.fill(); g.globalAlpha = 1;
    const turn = Math.cos(t * 3.2);
    const meridian = sample(Array.from({length: 25}, (_, k) => { const a = -P/2 + P * k / 24; return [140 + 82 * turn * Math.cos(a), 140 + 82 * Math.sin(a)]; }));
    const mark = sample([[105,142],[130,167],[178,115]]);
    path(meridian.map((p, i) => [mix(p[0], mark[i][0], tick), mix(p[1], mark[i][1], tick)]), `rgb(${TEAL})`, 2 + 4 * tick);
  }

  // ---- timeline ----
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
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 280, 280);
      ball = ok && end !== null ? ease(e / .45) : 0;
      yaw = still ? 0 : .55 * Math.sin((t - 1.4) * 2.4) * ease((t - 1.4) / .4) * (failed ? 1 - ease(e / .4) : 1);
      const color = failed ? RED : TEAL;
      if (ok && end !== null && (still || e > .45)) {
        const tick = still ? 1 : ease((e - .45) / .35);
        frame(TEAL, 1); orb(e, tick); label.textContent = tick > .5 ? 'Unlocked' : 'Processing';
        if (tick === 1) { btn.textContent = ''; retryBtn.style.display = 'none'; }
        if (e > (still ? .6 : 1.15)) { card.classList.remove('on'); onDone(); return; }
      } else {
        const morph = still ? 1 : ease((t - .4) / .6);
        const reveal = still || failed ? 2 : mix(-1.2, 1.2, clamp((t - 1) / .4));
        if (t > 1) mesh(color, reveal, 1);
        features(morph, failed ? RED : INK, 1 - ball);
        if (!still && !ball && !failed && t > 1) {
          const y = t < 1.4 ? reveal : .9 * Math.cos((t - 1.4) * 3);
          const line = []; for (let k = -20; k <= 20; k++) { const x = width(y) * k / 20; line.push(proj(x, y, depth(x, y) + .03)); }
          g.shadowColor = `rgb(${INK})`; g.shadowBlur = 8; path(line, `rgb(${INK})`, 1.5); g.shadowBlur = 0;
        }
        frame(color, ball);
        label.textContent = failed ? (FAIL_TEXT[result?.reason] || FAIL_TEXT.unknown) : ball ? 'Processing' : t > .7 ? 'Scanning' : '';
        if (failed) { label.style.color = `rgb(${RED})`; btn.textContent = cancelLabel; retryBtn.style.display = ''; return; }
      }
      raf = requestAnimationFrame(draw);
    })(last);
  }
  function stop() { run++; cancelAnimationFrame(raf); card.classList.remove('on'); retryBtn.style.display = 'none'; }
  btn.onclick = () => { stop(); onCancel(); };
  retryBtn.onclick = () => { retryBtn.style.display = 'none'; onRetry(); };
  return {start, stop};
}
