// Generate amenity cutouts from the hero using traced polygons in src/data/amenities.json.
// Also renders an overlay preview to generated-assets/amenity-overlay.jpg for visual verification.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { root, HERO, OUT_PUBLIC } from './assets-lib.mjs';

const amenities = JSON.parse(fs.readFileSync(path.join(root, 'src/data/amenities.json'), 'utf8'));
fs.mkdirSync(path.join(OUT_PUBLIC, 'amenities'), { recursive: true });
for (const a of amenities) {
  if (!a.polygon?.length) { console.warn(`no polygon for ${a.id}`); continue; }
  const xs = a.polygon.map(p => p[0]), ys = a.polygon.map(p => p[1]);
  const pad = 24;
  const left = Math.max(0, Math.min(...xs) - pad), top = Math.max(0, Math.min(...ys) - pad);
  const right = Math.min(2720, Math.max(...xs) + pad), bottom = Math.min(1530, Math.max(...ys) + pad);
  const w = right - left, h = bottom - top;
  const points = a.polygon.map(p => `${p[0] - left},${p[1] - top}`).join(' ');
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><polygon points="${points}" fill="white"/></svg>`);
  const enhanced = await sharp(HERO).extract({ left, top, width: w, height: h })
    .modulate({ brightness: 1.04, saturation: 1.05 }).png().toBuffer();
  const out = path.join(OUT_PUBLIC, 'amenities', `${a.id}.webp`);
  await sharp(enhanced).composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 90, alphaQuality: 100 }).toFile(out);
  a.crop = { left, top, width: w, height: h };
  a.cutout = `/generated/amenities/${a.id}.webp`;
  const cx = a.polygon.reduce((s, p) => s + p[0], 0) / a.polygon.length;
  const cy = a.polygon.reduce((s, p) => s + p[1], 0) / a.polygon.length;
  a.centroid = { x: Math.round(cx), y: Math.round(cy) };
  console.log(a.id, `crop ${left},${top} ${w}x${h}`);
}
fs.writeFileSync(path.join(root, 'src/data/amenities.json'), JSON.stringify(amenities, null, 1));
// Overlay preview
const polys = amenities.filter(a => a.polygon).map((a, i) => {
  const pts = a.polygon.map(p => p.join(',')).join(' ');
  const colors = ['#FF3B30', '#FF9500', '#34C759'];
  return `<polygon points="${pts}" fill="${colors[i]}" fill-opacity="0.35" stroke="${colors[i]}" stroke-width="6"/><text x="${a.centroid.x}" y="${a.centroid.y}" font-size="42" fill="white" stroke="black" stroke-width="2" text-anchor="middle">${a.id}</text>`;
}).join('');
const overlay = Buffer.from(`<svg width="2720" height="1530">${polys}</svg>`);
fs.mkdirSync(path.join(root, 'generated-assets'), { recursive: true });
await sharp(HERO).resize({ width: 1600 }).composite([{ input: await sharp(overlay).resize({ width: 1600 }).png().toBuffer(), top: 0, left: 0 }]).jpeg({ quality: 85 }).toFile(path.join(root, 'generated-assets/amenity-overlay.jpg'));
console.log('preview: generated-assets/amenity-overlay.jpg');
