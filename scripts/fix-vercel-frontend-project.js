/**
 * One-off fix: point the p2p-debt-frontend Vercel project at web/
 * and set its framework to Vite (was: repo root + CRA from early linking).
 * Uses the token the Vercel CLI already stores locally.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const candidates = [
  path.join(process.env.APPDATA || '', 'com.vercel.cli', 'Data', 'auth.json'),
  path.join(process.env.LOCALAPPDATA || '', 'com.vercel.cli', 'auth.json'),
  path.join(os.homedir(), '.local', 'share', 'com.vercel.cli', 'auth.json'),
  path.join(os.homedir(), '.vercel', 'auth.json'),
];

let token = null;
for (const p of candidates) {
  try {
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (j.token) {
      token = j.token;
      console.log('CLI token found:', p);
      break;
    }
  } catch {}
}
if (!token) {
  console.error('No Vercel CLI token found - set Root Directory via dashboard instead.');
  process.exit(1);
}

(async () => {
  const res = await fetch('https://api.vercel.com/v9/projects/p2p-debt-frontend', {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ framework: 'vite', rootDirectory: 'web' }),
  });
  const data = await res.json().catch(() => ({}));
  console.log('PATCH status:', res.status);
  if (!res.ok) {
    console.error('Failed:', JSON.stringify(data).slice(0, 400));
    process.exit(1);
  }
  console.log('rootDirectory =', data.rootDirectory);
  console.log('framework     =', data.framework);
  console.log('Fixed. Git pushes under web/ will now build the frontend correctly.');
})();
