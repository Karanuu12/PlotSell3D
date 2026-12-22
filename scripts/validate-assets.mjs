import fs from 'node:fs';
import path from 'node:path';
import { inspectAssets, root } from './assets-lib.mjs';
const r = await inspectAssets();
let genOk = true;
const manPath = path.join(root, 'src/generated/manifest.json');
if (!fs.existsSync(manPath)) { console.error('FAIL manifest missing — run npm run assets:build'); genOk = false; }
else {
  const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  if (man.heroHash !== r.hero?.hash) { console.error('FAIL manifest hero hash != source hero hash (geometry may have changed)'); genOk = false; }
  if (man.plots.length !== r.masks.length) { console.error(`FAIL manifest plots ${man.plots.length} != source masks ${r.masks.length}`); genOk = false; }
  for (const p of man.plots) { const f = path.join(root, 'public', p.enhancedAsset); if (!fs.existsSync(f)) { console.error('FAIL missing derivative', p.enhancedAsset); genOk = false; } }
  console.log(`manifest: plots=${man.plots.length} idmap=${man.idMap.width}x${man.idMap.height} overlaps=${man.idMap.overlaps} dim=${man.dimBrightness}`);
}
console.log(`hero ${r.hero?.width}x${r.hero?.height} masks=${r.masks.length} gallery=${r.gallery.length}`);
if (r.errors.length) console.error(r.errors.join('\n'));
if (r.warnings.length) console.warn(r.warnings.join('\n'));
console.log(genOk && !r.errors.length ? 'VALIDATION OK' : 'VALIDATION FAILED');
process.exit(genOk && !r.errors.length ? 0 : 1);
