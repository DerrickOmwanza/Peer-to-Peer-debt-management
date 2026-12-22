/**
 * Sets backend environment variables on Vercel (production) from local .env.
 * Uses spawnSync with exact stdin (no trailing newline) to avoid the
 * PowerShell pipe bug that bakes \r\n into values.
 *
 * Usage: node scripts/set-vercel-env.js
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Parse .env - strip inline comments, trim values
const map = {};
const envPath = path.join(__dirname, '..', '.env');
for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const m = trimmed.match(/^([^=]+)=(.*)$/);
  if (!m) continue;
  let val = m[2];
  const hashIdx = val.indexOf(' #');
  if (hashIdx >= 0) val = val.substring(0, hashIdx);
  map[m[1].trim()] = val.trim();
}

const keys = [
  'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
  'JWT_SECRET',
  'GEMINI_API_KEY', 'GEMINI_MODEL',
  'GROQ_API_KEY', 'GROQ_MODEL',
  'EMAIL_SERVICE', 'EMAIL_USER', 'EMAIL_PASSWORD',
  'TRANSACTION_THRESHOLD',
  'AUTH_DEV_EXPOSE_CODE',
];

function run(args, input) {
  const r = spawnSync('vercel', args, {
    input: input || undefined,
    encoding: 'utf8',
    shell: true,
  });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

let failures = 0;
for (const k of keys) {
  const v = map[k];
  if (!v) { console.log(`SKIP ${k} (not set in .env)`); continue; }

  // Remove existing (idempotent re-runs)
  const rm = run(['env', 'rm', k, 'production', '--yes']);
  const rmNote = rm.code === 0 ? '(replaced)' : '(new)';

  const add = run(['env', 'add', k, 'production'], v);
  if (add.code === 0) {
    console.log(`OK   ${k} ${rmNote}`);
  } else {
    failures++;
    console.log(`FAIL ${k}: ${add.out.split('\n')[0]}`);
  }
}

console.log(failures ? `\n${failures} failure(s).` : '\nAll variables set cleanly (no trailing newlines).');
process.exit(failures ? 1 : 0);
