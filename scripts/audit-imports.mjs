/**
 * Precise audit: find identifiers actually USED in code (JSX tags,
 * capitalized calls, motion.*) that are neither imported nor declared.
 *
 * Catches the "motion is not defined" class of bug — which Rollup ships
 * silently because it treats unresolved identifiers as globals.
 *
 * Method: strip comments and string/template literals first, then scan.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(root, 'web', 'src');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(jsx|js)$/.test(e.name)) out.push(p);
  }
  return out;
}

/** Remove /* … *​/, // … and '…' "…" `…` literals (good enough for JSX sources). */
function strip(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "''")
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/`(?:\\.|[^`\\])*`/g, '``');
}

const GLOBALS = new Set([
  'React', 'Component', 'Fragment',
  'String', 'Number', 'Boolean', 'Error', 'Promise', 'Object', 'Array',
  'Map', 'Set', 'Date', 'JSON', 'Math', 'RegExp',
  'Uint8Array', 'Uint16Array', 'ArrayBuffer', 'Uint8ClampedArray',
  'Intl', 'NumberFormat',
]);

let problems = 0;

for (const file of walk(srcRoot)) {
  const raw = fs.readFileSync(file, 'utf8');
  const src = strip(raw);

  const defined = new Set(GLOBALS);
  // import clause names (handle { a, b as c } and default/named)
  for (const m of src.matchAll(/import\s+([\s\S]*?)\s+from/g)) {
    const clause = m[1];
    for (const tok of clause.match(/[A-Za-z_$][\w$]*/g) || []) {
      if (tok !== 'as') defined.add(tok);
    }
    // 'as' aliases: the alias (after 'as') is what's defined
    for (const am of clause.matchAll(/\bas\s+([A-Za-z_$][\w$]*)/g)) defined.add(am[1]);
  }
  // declarations: const/let/var (incl. destructuring heads), function, class, params
  for (const m of src.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);
  for (const m of src.matchAll(/\b(?:const|let|var)\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const name = part.trim().split(/[:=]/)[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) defined.add(name);
    }
  }
  for (const m of src.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);
  for (const m of src.matchAll(/\bclass\s+([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);
  for (const m of src.matchAll(/\(([^()]*)\)\s*=>/g)) {
    for (const tok of m[1].match(/[A-Za-z_$][\w$]*/g) || []) defined.add(tok);
  }
  for (const m of src.matchAll(/\bfunction\s*[A-Za-z_$]*\s*\(([^()]*)\)/g)) {
    for (const tok of m[1].match(/[A-Za-z_$][\w$]*/g) || []) defined.add(tok);
  }
  for (const m of src.matchAll(/catch\s*\(\s*([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);
  for (const m of src.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Za-z_$][\w$]*)/g)) defined.add(m[1]);

  // Used names: JSX tags, capitalized calls, motion.*
  const used = new Map();
  const note = (name) => { if (name && /^[A-Z]/.test(name)) used.set(name, true); };
  for (const m of src.matchAll(/<([A-Z][A-Za-z0-9_$]*)/g)) note(m[1]);
  for (const m of src.matchAll(/\b([A-Z][A-Za-z0-9_$]*)\s*\(/g)) note(m[1]);
  if (/\bmotion\./.test(src)) note('motion');
  if (/\buse[A-Z]\w*\s*\(/.test(src)) {
    for (const m of src.matchAll(/\b(use[A-Z][A-Za-z0-9_$]*)\s*\(/g)) used.set(m[1], true);
  }

  const missing = [...used.keys()].filter((n) => !defined.has(n));
  const rel = path.relative(root, file);
  if (missing.length) {
    problems++;
    console.log(`UNDEFINED ${rel}: ${missing.join(', ')}`);
  }
}

if (!problems) console.log('CLEAN — every used identifier is imported or declared.');
else console.log(`\n${problems} file(s) with undefined identifiers.`);
process.exit(problems ? 1 : 0);
