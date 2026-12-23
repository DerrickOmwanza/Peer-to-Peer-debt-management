/**
 * Generates every Amani icon from the Summit mark (monoline v2):
 *   public/icons/icon-192.png        regular PWA icon
 *   public/icons/icon-512.png        regular PWA icon
 *   public/icons/maskable-512.png    maskable (mark well inside the safe zone)
 *   public/apple-touch-icon.png      180px, full-bleed square (iOS rounds it)
 *
 * Usage: node scripts/generate-icons.mjs
 */
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'web', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const MARK = [
  'M13.5 52 C18 38 24.5 20 32.5 11.5',
  'M50.5 52 C46 38 39.5 20 31.5 11.5',
  'M20.5 40 L43.5 40',
];

/** Full-bleed gradient tile + white monoline mark, centered at `scale`. */
function iconSvg({ size = 512, scale = 0.72 }) {
  const paths = MARK.map(
    (d) =>
      `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14B8A6"/>
      <stop offset="0.55" stop-color="#5ED6C1"/>
      <stop offset="1" stop-color="#A7F3EA"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#g)"/>
  <g transform="translate(${size / 2} ${size / 2}) scale(${(size / 64) * scale}) translate(-32 -32)">${paths}</g>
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
