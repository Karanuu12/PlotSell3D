import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { root, SRC, HERO, MASKS_DIR, GALLERY_DIR, OUT_PUBLIC, OUT_GEN, HIGHLIGHT_PRESET as P, ID_MAP, DIM_BRIGHTNESS, hashFile, plotIdFromFile, plotNumberFromFile, listMasks, listGallery, inspectAssets, maskGeometry } from './assets-lib.mjs';

const report = await inspectAssets();
if (report.errors.length) { console.error(report.errors.join('\n')); process.exit(1); }
const { width: W, height: H } = report.hero;
const heroHash = report.hero.hash;
fs.mkdirSync(OUT_PUBLIC, { recursive: true }); fs.mkdirSync(OUT_GEN, { recursive: true });
fs.mkdirSync(path.join(OUT_PUBLIC, 'masks'), { recursive: true });
fs.mkdirSync(path.join(OUT_PUBLIC, 'gallery'), { recursive: true });

const rel = (p) => '/generated/' + path.relative(OUT_PUBLIC, p).split(path.sep).join('/');

// Hero derivatives (responsive widths) + AVIF + blurred placeholder
const heroWidths = [828, 1242, 1656, 2208, 2720];
const heroSrcset = [];
for (const w of heroWidths) {
  const out = path.join(OUT_PUBLIC, `masterplan-${heroHash}-${w}.webp`);
  if (!fs.existsSync(out)) await sharp(HERO).resize({ width: w }).webp({ quality: 86 }).toFile(out);
  heroSrcset.push({ width: w, url: rel(out) });
}
const heroAvif = path.join(OUT_PUBLIC, `masterplan-${heroHash}.avif`);
if (!fs.existsSync(heroAvif)) { try { await sharp(HERO).resize({ width: 2208 }).avif({ quality: 60 }).toFile(heroAvif); } catch { /* AVIF optional */ } }
const placeholderBuf = await sharp(HERO).resize({ width: 32 }).webp({ quality: 40 }).toBuffer();
const placeholder = fs.existsSync(heroAvif) ? 'data:image/webp;base64,' + placeholderBuf.toString('base64') : 'data:image/webp;base64,' + placeholderBuf.toString('base64');
console.log(`hero ${W}x${H} hash=${heroHash}`);

// Enhanced cropped masks + geometry + offline ID map (downsampled, alpha>=threshold)
const mapW = Math.ceil(W / ID_MAP.scale), mapH = Math.ceil(H / ID_MAP.scale);
const idmap = new Uint8Array(mapW * mapH);
let overlaps = 0;
const plots = [];
for (const f of listMasks()) {
  const id = plotIdFromFile(f); const num = plotNumberFromFile(f);
  const file = path.join(MASKS_DIR, f);
  const g = await maskGeometry(file);
  const pad = P.cropPadding;
  const left = Math.max(0, g.bounds.x - pad), top = Math.max(0, g.bounds.y - pad);
  const right = Math.min(W, g.bounds.x + g.bounds.width + pad), bottom = Math.min(H, g.bounds.y + g.bounds.height + pad);
  const cw = right - left, ch = bottom - top;
  const mh = hashFile(file);
  const presetHash = (await import('node:crypto')).createHash('sha256').update(JSON.stringify(P)).digest('hex').slice(0, 6);
  const out = path.join(OUT_PUBLIC, 'masks', `${id}-${mh}-p${presetHash}.webp`);
  if (!fs.existsSync(out)) {
    // Pixel-level enhancement on the cropped RGBA buffer so transparency is preserved exactly:
    // brightness, contrast (around 128), saturation (around luma), warm tint blend where alpha>0.
    const { data, info } = await sharp(file).extract({ left, top, width: cw, height: ch }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const o = (v) => Math.max(0, Math.min(255, Math.round(v)));
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      let r = data[i], gg = data[i + 1], b = data[i + 2];
      const apply = (c) => o(((o((c - 128) * P.contrast + 128)) * P.brightness));
      r = apply(r); gg = apply(gg); b = apply(b);
      const luma = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
      r = o(luma + (r - luma) * P.saturation); gg = o(luma + (gg - luma) * P.saturation); b = o(luma + (b - luma) * P.saturation);
      const t = P.tintOpacity;
      data[i] = o(r * (1 - t) + P.warmTint[0] * t); data[i + 1] = o(gg * (1 - t) + P.warmTint[1] * t); data[i + 2] = o(b * (1 - t) + P.warmTint[2] * t);
    }
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).sharpen({ sigma: P.sharpenSigma }).webp({ quality: P.webpQuality, alphaQuality: 100 }).toFile(out);
  }
  // ID map from the ORIGINAL alpha (authoritative geometry), downsampled.
  const small = await sharp(file).resize({ width: mapW, height: mapH, fit: 'fill' }).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < mapW * mapH; i++) {
    if (small[i * 4 + 3] >= ID_MAP.alphaThreshold) { if (idmap[i] !== 0 && idmap[i] !== num) overlaps++; idmap[i] = num; }
  }
  plots.push({ id, plotNumber: num, index: num, sourceFile: f, sourceHash: mh, enhancedAsset: rel(out),
    crop: { left, top, width: cw, height: ch }, bounds: g.bounds, centroid: g.centroid, alphaPixels: g.alphaPixels });
  process.stdout.write(`\r${id} `);
}
console.log(`\nidmap ${mapW}x${mapH} overlaps=${overlaps} plots=${plots.length}`);
const idmapPath = path.join(OUT_PUBLIC, `idmap-${heroHash}-s${ID_MAP.scale}.bin`);
fs.writeFileSync(idmapPath, Buffer.from(idmap.buffer));

// Gallery derivatives (exclude 1.LAYOUT.png — incompatible garden-plan geometry, not a plot view)
const gallery = [];
for (const f of listGallery()) {
  if (/^1\.LAYOUT/i.test(f)) continue;
  const src = path.join(GALLERY_DIR, f); const gh = hashFile(src);
  const slug = f.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  const variants = {};
  for (const w of [828, 1400, 1920]) {
    const out = path.join(OUT_PUBLIC, 'gallery', `${slug}-${gh}-${w}.webp`);
    if (!fs.existsSync(out)) await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
    variants[w] = rel(out);
  }
  gallery.push({ imageId: `img-${slug}`, file: f, title: f.replace(/^\d+\./, '').replace(/\.[^.]+$/, ''), variants, type: 'render', verificationStatus: 'unverified', associatedPlotIds: [], x: null, y: null, caption: null });
}

const manifest = {
  generatedAt: new Date().toISOString(), heroHash, hero: { width: W, height: H, aspect: +(W / H).toFixed(4), srcset: heroSrcset, avif: fs.existsSync(heroAvif) ? rel(heroAvif) : null, placeholder },
  idMap: { url: rel(idmapPath), width: mapW, height: mapH, scale: ID_MAP.scale, alphaThreshold: ID_MAP.alphaThreshold, bytes: idmapPath ? fs.statSync(idmapPath).size : 0, overlaps, bytesPerPixel: 1 },
  highlightPreset: P, dimBrightness: DIM_BRIGHTNESS, plots, gallery,
  excludedGallery: listGallery().filter(f => /^1\.LAYOUT/i.test(f)).map(f => ({ file: f, reason: 'Garden layout plan (3844x1804) with different geometry — incompatible with masterplan masks; not used as a plot gallery image.' })),
};
fs.writeFileSync(path.join(OUT_GEN, 'manifest.json'), JSON.stringify(manifest, null, 1));
fs.writeFileSync(path.join(OUT_PUBLIC, 'manifest.json'), JSON.stringify(manifest, null, 1));
fs.writeFileSync(path.join(root, 'generated-assets-report.json'), JSON.stringify(report, null, 1));
console.log(`manifest: ${plots.length} plots, ${gallery.length} gallery images, hero=${heroHash}`);
