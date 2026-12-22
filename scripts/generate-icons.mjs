/**
 * Generates every Amani icon from the Summit mark:
 *   public/icons/icon-192.png        regular PWA icon
 *   public/icons/icon-512.png        regular PWA icon
 *   public/icons/maskable-512.png    maskable (mark well inside the safe zone)
 *   public/apple-touch-icon.png      180px, full-bleed square (iOS rounds it)
 *
 * Usage: npm run icons   (from web/)  → node ../scripts/generate-icons.mjs
 */
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'web', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const SUMMIT = [
  'M9 52 L26.5 10 L33 10 L15.5 52 Z',
  'M57 52 L39.5 10 L33 10 L50.5 52 Z',
  'M21.8 35 L43 35 L44.3 41 L20.5 41 Z',
];

/** Full-bleed gradient tile + white Summit mark, centered at `scale`. */
function iconSvg({ size = 512, scale = 0.72, rounded = 0 }) {
  const rx = rounded ? Math.round(size * 0.225) : 0;
  const paths = SUMMIT.map((d) => `<path d="${d}" fill="#ffffff"/>`).join('');
  // mark center in the 64-box is (33, 31.4)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4F46E5"/>
      <stop offset="0.55" stop-color="#7C3AED"/>
      <stop offset="1" stop-color="#22B8CF"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${rx}" fill="url(#g)"/>
  <g transform="translate(${size / 2} ${size / 2}) scale(${(size / 64) * scale}) translate(-33 -31.4)">${paths}</g>
</svg>`;
}

const targets = [
  { file: 'icon-192.png', size: 192, scale: 0.8 },
  { file: 'icon-512.png', size: 512, scale: 0.8 },
  { file: 'maskable-512.png', size: 512, scale: 0.55 }, // safe zone: content ≤ 80% circle
  { file: '../apple-touch-icon.png', size: 180, scale: 0.74 },
];

for (const t of targets) {
  const svg = Buffer.from(iconSvg({ size: t.size, scale: t.scale }));
  const out = path.join(outDir, t.file);
  await sharp(svg).png().toFile(out);
  console.log('OK', path.relative(root, out));
}

console.log('Icons generated.');
