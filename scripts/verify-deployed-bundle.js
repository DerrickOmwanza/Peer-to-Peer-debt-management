/** Verify the deployed frontend bundle has the backend URL + passwordless routes baked in. */
const fs = require('fs');
const path = require('path');

const auth = JSON.parse(
  fs.readFileSync(path.join(process.env.APPDATA, 'com.vercel.cli', 'Data', 'auth.json'), 'utf8')
);
const H = { Authorization: 'Bearer ' + auth.token };

(async () => {
  // Latest production deployment of the frontend
  const projects = await (await fetch('https://api.vercel.com/v9/projects/p2p-debt-frontend', { headers: H })).json();
  const deps = await (
    await fetch(
      `https://api.vercel.com/v6/deployments?projectId=${projects.id}&target=production&limit=1`,
      { headers: H }
    )
  ).json();
  const dep = deps.deployments[0];
  console.log('Deployment:', dep.uid, '| state:', dep.readyState);

  // List files
  const files = await (await fetch(`https://api.vercel.com/v6/deployments/${dep.uid}/files`, { headers: H })).json();
  const index = files.find((f) => f.name === 'dist/index.html');
  if (!index) { console.error('dist/index.html not in deployment'); process.exit(1); }

  const read = async (uid) =>
    (await fetch(`https://api.vercel.com/v8/deployments/${dep.uid}/files/${uid}`, { headers: H })).text();

  const html = await read(index.uid);
  const bundleMatch = html.match(/\/assets\/index-[^"]+\.js/);
  console.log('Bundle:', bundleMatch ? bundleMatch[0] : 'NOT FOUND');
  if (!bundleMatch) process.exit(1);

  const bundle = files.find((f) => f.name === 'dist' + bundleMatch[0]);
  if (!bundle) { console.error('bundle file missing from deployment'); process.exit(1); }
  const js = await read(bundle.uid);

  console.log('API base baked in:', js.includes('p2p-debt-backend.vercel.app/api') ? 'YES ✅' : 'NO ❌');
  console.log('phone/start route:', js.includes('auth/phone/start') ? 'YES ✅' : 'NO ❌');
  console.log('verify route:     ', js.includes('auth/verify') ? 'YES ✅' : 'NO ❌');
  console.log('mock code 123456: ', js.includes('123456') ? 'STILL PRESENT (mock remnants)' : 'gone ✅');
})();
