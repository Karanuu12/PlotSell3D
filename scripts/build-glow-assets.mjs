// Bake category overlays per plot from the original full-canvas masks:
// - recommended (yellow): hard 3px gold outline (dilated alpha minus alpha), brightened interior. No blur.
// - facing East/North/West/South (teal/blue/slate/copper): hard 3px outline in category colour.
// - sold/booked: greyscale darkened cutout.
// Writes public/generated/glow/<id>-<kind>.webp + src/generated/glow-manifest.json. Run after extract + derive-facing.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { root, MASKS_DIR, OUT_PUBLIC, OUT_GEN } from './assets-lib.mjs';

const plotsData = JSON.parse(fs.readFileSync(path.join(root, 'src/data/plots.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/manifest.json'), 'utf8'));
const geo = new Map(manifest.plots.map(p => [p.plotNumber, p]));
const COLORS = {
  recommended: [232, 184, 75],     // hard yellow-gold
  East: [20, 184, 166],            // teal
  North: [56, 150, 200],           // blue-teal
  West: [110, 130, 165],           // slate blue
  South: [198, 124, 60],           // copper
};
fs.mkdirSync(path.join(OUT_PUBLIC, 'glow'), { recursive: true });
const out = {};
const outline = (rgba, w, h, r) => { // dilated-alpha ring, hard edge
  const res = new Uint8ClampedArray(rgba.length);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rgba[(y * w + x) * 4 + 3] >= 128;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const a = rgba[i + 3];
    if (a >= 128) { // interior: brighten noticeably so the plot itself glows, not just its border
      res[i] = Math.min(255, rgba[i] * 1.22); res[i + 1] = Math.min(255, rgba[i + 1] * 1.22); res[i + 2] = Math.min(255, rgba[i + 2] * 1.22); res[i + 3] = a;
    } else {
      let near = false;
      for (let dy = -r; dy <= r && !near; dy++) for (let dx = -r; dx <= r; dx++) if (inside(x + dx, y + dy)) { near = true; break; }
      if (near) { res[i] = 255; res[i + 1] = 255; res[i + 2] = 255; res[i + 3] = 255; } // placeholder white -> tinted below by caller mask trick
    }
  }
  return res;
};
async function makeVariant(p, kind, color) {
  const g = geo.get(p.plotNumber);
  const pad = 4;
  const left = Math.max(0, g.bounds.x - pad), top = Math.max(0, g.bounds.y - pad);
  const exW = Math.min(2720, g.bounds.x + g.bounds.width + pad) - left, exH = Math.min(1530, g.bounds.y + g.bounds.height + pad) - top;
  const srcPath = path.join(MASKS_DIR, `plot_${String(p.plotNumber).padStart(3, '0')}.png`);
  const { data, info } = await sharp(srcPath).extract({ left, top, width: exW, height: exH }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const buf = new Uint8ClampedArray(data);
  if (kind === 'grey') {
    for (let i = 0; i < buf.length; i += 4) { if (!buf[i + 3]) continue; const l = Math.round((buf[i] + buf[i + 1] + buf[i + 2]) / 3); buf[i] = Math.round(buf[i] * 0.45 + l * 0.55); buf[i + 1] = Math.round(buf[i + 1] * 0.45 + l * 0.55); buf[i + 2] = Math.round(buf[i + 2] * 0.45 + l * 0.55); }
  } else {
    const ring = outline(buf, w, h, 2);
    for (let i = 0; i < buf.length; i += 4) {
      const wasWhite = ring[i] === 255 && ring[i + 1] === 255 && ring[i + 2] === 255 && buf[i + 3] < 128;
      if (wasWhite) { buf[i] = color[0]; buf[i + 1] = color[1]; buf[i + 2] = color[2]; buf[i + 3] = 255; }
      else if (buf[i + 3] >= 128) { buf[i] = ring[i]; buf[i + 1] = ring[i + 1]; buf[i + 2] = ring[i + 2]; }
    }
  }
  const file = `${p.id}-${kind}.webp`;
  await sharp(Buffer.from(buf), { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(OUT_PUBLIC, 'glow', file));
  return { url: `/generated/glow/${file}`, left, top, width: w, height: h };
}
for (const p of plotsData.plots) {
  const entry = {};
  if (p.availability === 'sold' || p.availability === 'reserved') entry.grey = await makeVariant(p, 'grey', COLORS.recommended);
  else if (p.recommended) entry.recommended = await makeVariant(p, 'recommended', COLORS.recommended);
  else if (p.facing && COLORS[p.facing]) entry[p.facing] = await makeVariant(p, p.facing, COLORS[p.facing]);
  if (Object.keys(entry).length) out[p.id] = entry;
}
fs.mkdirSync(OUT_GEN, { recursive: true });
fs.writeFileSync(path.join(OUT_GEN, 'glow-manifest.json'), JSON.stringify(out, null, 1));
const kinds = {}; for (const e of Object.values(out)) for (const k of Object.keys(e)) kinds[k] = (kinds[k] || 0) + 1;
console.log('glow assets', kinds, 'total plots', Object.keys(out).length);
