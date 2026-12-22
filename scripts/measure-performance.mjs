import fs from 'node:fs';
import path from 'node:path';
import { root, OUT_PUBLIC } from './assets-lib.mjs';
const man = JSON.parse(fs.readFileSync(path.join(root, 'src/generated/manifest.json'), 'utf8'));
const sum = (files) => files.reduce((a, f) => a + (fs.existsSync(f) ? fs.statSync(f).size : 0), 0);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const heroFiles = man.hero.srcset.map(s => path.join(root, 'public', s.url));
const maskFiles = man.plots.map(p => path.join(root, 'public', p.enhancedAsset));
const decodedMaskBytes = man.plots.reduce((a, p) => a + p.crop.width * p.crop.height * 4, 0); // RGBA decoded estimate
const report = {
  generatedAt: new Date().toISOString(),
  heroWebp: Object.fromEntries(man.hero.srcset.map(s => [s.width, kb(fs.statSync(path.join(root, 'public', s.url)).size)])),
  heroAvif: man.hero.avif ? kb(sum([path.join(root, 'public', man.hero.avif)])) : null,
  idMap: { bytes: man.idMap.bytes, dimensions: `${man.idMap.width}x${man.idMap.height}`, note: 'Uint8Array, 1 byte/pixel at 1/3 resolution' },
  masks: { count: man.plots.length, totalCompressed: kb(sum(maskFiles)), averageCompressed: kb(sum(maskFiles) / maskFiles.length), estimatedDecodedIfAllLoaded: kb(decodedMaskBytes), note: 'Decoded size is an estimate (crop W×H×4); only the active cutout is rendered, crops keep phone memory bounded.' },
  galleryVariants: man.gallery.length * 3,
  labNote: 'Run Playwright (npm run test:e2e) and Lighthouse against a production build on a throttled mid-range profile for LCP/INP; do not treat lab simulation as field INP.',
};
fs.mkdirSync(path.join(root, 'perf'), { recursive: true });
fs.writeFileSync(path.join(root, 'perf', 'asset-sizes.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
