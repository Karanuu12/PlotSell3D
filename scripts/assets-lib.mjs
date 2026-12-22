import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(root, 'source-assets');
export const HERO = path.join(SRC, 'Hero_section_image_horizontal.png');
export const MASKS_DIR = path.join(SRC, 'output_plots_fullcanvas');
export const GALLERY_DIR = path.join(SRC, 'Images');
export const OUT_PUBLIC = path.join(root, 'public', 'generated');
export const OUT_GEN = path.join(root, 'src', 'generated');

// Central highlight preset — regenerate all highlights by editing this + `npm run assets:build`.
export const HIGHLIGHT_PRESET = {
  brightness: 1.02, contrast: 1.02, saturation: 1.01,
  warmTint: [242, 199, 120], tintOpacity: 0.02,
  sharpenSigma: 0.5, cropPadding: 16, webpQuality: 90,
};
export const ID_MAP = { scale: 3, alphaThreshold: 160 }; // downsample factor, alpha threshold
export const DIM_BRIGHTNESS = 0.65; // selected plot stays bright, rest darkens 35% (client update spec)

export const hashFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 12);
export const plotIdFromFile = (f) => { const m = f.match(/plot_(\d+)\.png$/i); return m ? `plot-${m[1]}` : null; };
export const plotNumberFromFile = (f) => { const m = f.match(/plot_(\d+)\.png$/i); return m ? parseInt(m[1], 10) : null; };
export const listMasks = () => fs.existsSync(MASKS_DIR) ? fs.readdirSync(MASKS_DIR).filter(f => /^plot_\d+\.png$/i.test(f)).sort() : [];
export const listGallery = () => fs.existsSync(GALLERY_DIR) ? fs.readdirSync(GALLERY_DIR).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).sort() : [];

export async function inspectAssets() {
  const report = { generatedAt: new Date().toISOString(), hero: null, masks: [], gallery: [], errors: [], warnings: [] };
  if (!fs.existsSync(HERO)) report.errors.push(`Missing hero: ${path.relative(root, HERO)}`);
  else {
    const st = fs.statSync(HERO); const meta = await sharp(HERO).metadata();
    report.hero = { path: path.relative(root, HERO), width: meta.width, height: meta.height, format: meta.format, hasAlpha: meta.hasAlpha, bytes: st.size, hash: hashFile(HERO), aspect: +(meta.width / meta.height).toFixed(4) };
  }
  const files = listMasks();
  const seen = new Set();
  for (const f of files) {
    const id = plotIdFromFile(f);
    if (seen.has(id)) report.errors.push(`Duplicate plot id ${id} (${f})`);
    seen.add(id);
    const meta = await sharp(path.join(MASKS_DIR, f)).metadata();
    const ok = report.hero && meta.width === report.hero.width && meta.height === report.hero.height;
    if (!ok) report.errors.push(`Mask dimension mismatch ${f}: ${meta.width}x${meta.height} vs hero ${report.hero?.width}x${report.hero?.height}`);
    if (!meta.hasAlpha) report.errors.push(`Mask has no alpha: ${f}`);
    report.masks.push({ file: f, id, width: meta.width, height: meta.height, hasAlpha: meta.hasAlpha, bytes: fs.statSync(path.join(MASKS_DIR, f)).size });
  }
  for (const f of listGallery()) {
    const meta = await sharp(path.join(GALLERY_DIR, f)).metadata();
    report.gallery.push({ file: f, width: meta.width, height: meta.height, format: meta.format, bytes: fs.statSync(path.join(GALLERY_DIR, f)).size });
  }
  const expected = Array.from({ length: 103 }, (_, i) => `plot-${String(i + 1).padStart(3, '0')}`);
  for (const id of expected) if (!seen.has(id)) report.errors.push(`Missing mask for ${id}`);
  for (const id of seen) if (!expected.includes(id)) report.warnings.push(`Unexpected mask id ${id}`);
  return report;
}

/** Alpha bounds + centroid for one full-canvas mask (alpha >= 128). */
export async function maskGeometry(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let minX = w, minY = h, maxX = -1, maxY = -1, sx = 0, sy = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] >= 128) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; sx += x; sy += y; n++; }
  }
  return { width: w, height: h, bounds: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }, centroid: n ? { x: Math.round(sx / n), y: Math.round(sy / n) } : null, alphaPixels: n };
}
