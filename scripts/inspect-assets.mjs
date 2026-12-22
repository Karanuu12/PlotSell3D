import { inspectAssets, root } from './assets-lib.mjs';
const r = await inspectAssets();
console.log(JSON.stringify({ hero: r.hero, masks: r.masks.length, mismatches: r.masks.filter(m => r.hero && (m.width !== r.hero.width || m.height !== r.hero.height)), gallery: r.gallery, errors: r.errors, warnings: r.warnings }, null, 2));
