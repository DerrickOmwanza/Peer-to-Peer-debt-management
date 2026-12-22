/** Diagnostic: dump Vercel project + latest deployment settings. */
const fs = require('fs');
const path = require('path');

const auth = JSON.parse(
  fs.readFileSync(path.join(process.env.APPDATA, 'com.vercel.cli', 'Data', 'auth.json'), 'utf8')
);
const H = { Authorization: 'Bearer ' + auth.token };

(async () => {
  // 1. All projects in scope
  const pr = await fetch('https://api.vercel.com/v9/projects?limit=20', { headers: H });
  const pj = await pr.json();
  console.log('=== PROJECTS ===');
  for (const p of pj.projects || []) {
    console.log(
      `- ${p.name} | rootDir=${JSON.stringify(p.rootDirectory)} | framework=${p.framework} | linkedRepo=${JSON.stringify(p.linkedRepo || null)}`
    );
  }

  // 2. Frontend project detail
  const fr = await fetch('https://api.vercel.com/v9/projects/p2p-debt-frontend', { headers: H });
  const fj = await fr.json();
  console.log('\n=== p2p-debt-frontend detail ===');
  console.log(
    JSON.stringify(
      {
        rootDirectory: fj.rootDirectory,
        framework: fj.framework,
        buildCommand: fj.buildCommand,
        installCommand: fj.installCommand,
        outputDirectory: fj.outputDirectory,
        nodeVersion: fj.nodeVersion,
        gitFingerprintEnabled: fj.gitFingerprintEnabled,
        autoExposeSystemEnvs: fj.autoExposeSystemEnvs,
      },
      null,
      2
    )
  );

  // 3. Its Git repo linkage
  const gr = await fetch('https://api.vercel.com/v9/projects/p2p-debt-frontend/link', { headers: H });
  console.log('\n=== git link status', gr.status, '===');
  if (gr.ok) console.log(JSON.stringify(await gr.json(), null, 2).slice(0, 600));

  // 4. Latest deployment of this project (the failing git one)
  const dr = await fetch(
    'https://api.vercel.com/v6/deployments?projectId=' + fj.id + '&limit=3&target=production',
    { headers: H }
  );
  const dj = await dr.json();
  console.log('\n=== latest deployments ===');
  for (const d of dj.deployments || []) {
    console.log(`- ${d.uid} | state=${d.readyState} | createdAt=${new Date(d.createdAt).toISOString()} | meta=${JSON.stringify(d.meta)}`);
  }
})();
